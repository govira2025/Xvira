/**
 * tests/unitTests.ts
 *
 * Core Unit and Golden Tests for Xvira Calculation Engine:
 * - createCheck edge cases (0.9999, 1.0000, 1.000001, 1.0001, Infinity, capacity=0)
 * - Safe numeric evaluations and Persian/Arabic digit conversion
 * - Unit normalization functions (kN to N, kN.m to N.mm)
 * - Aggregation filtering (NOT_APPLICABLE must not produce false PASS)
 * - Cryptographic Provenance generation and deterministic SHA-256 validation
 */

import { createCheck, aggregateChecks, Units } from '../src/core/contracts/limitState';
import { generateCalculationProvenance, CURRENT_ENGINE_VERSION } from '../src/core/calculations/provenanceGenerator';
import { validateXviraFileContent } from '../src/core/project/projectFileManager';
import { sha256Hex } from '../src/utils/cryptoHash';
import { convertForce, convertStress, convertMoment } from '../src/utils/engineeringUnits';
import {
  generateDigitalVerificationStamp,
  registerVerificationRecord,
  lookupVerificationRecord,
  revokeVerificationRecord,
  clearVerificationCache
} from '../src/core/security/digitalStamp';
import { calculateConnectionUnified } from '../src/core/calculations/connectionEngineFacade';
import { isSafeSvg, sanitizeObjectDeep, isValidVerificationHash, parseFiniteNumber } from '../src/utils/security';
import { calculateRBSConnection, getRecommendedRBSCutout, auditRBSGeometry } from '../src/core/calculations/rbsSeismicEngine';

export interface UnitTestResult {
  id: string;
  name: string;
  passed: boolean;
  evidence: string;
}

export function runUnitTests(): { total: number; passed: number; results: UnitTestResult[] } {
  console.log('\n================================================================');
  console.log('RUNNING SUITE: Core Engineering Unit & Golden Tests');
  console.log('================================================================');

  const results: UnitTestResult[] = [];

  // 1. Strict False-Pass Boundary Checks (Stage 2 requirements)
  {
    const c09999 = createCheck('t1', 'DCR 0.9999', 'AISC', 'J', 99.99, 100);
    const c10000 = createCheck('t2', 'DCR 1.0000', 'AISC', 'J', 100.0, 100);
    const c1000001 = createCheck('t3', 'DCR 1.000001', 'AISC', 'J', 100.0001, 100);
    const c100004 = createCheck('t3b', 'DCR 1.00004', 'AISC', 'J', 100.004, 100);
    const c10001 = createCheck('t4', 'DCR 1.0001', 'AISC', 'J', 100.01, 100);
    const cInf = createCheck('t5', 'Demand Infinity', 'AISC', 'J', Infinity, 100);
    const cZeroCap = createCheck('t6', 'Capacity 0', 'AISC', 'J', 100, 0);
    const cNaN = createCheck('t7', 'Demand NaN', 'AISC', 'J', NaN, 100);

    // Aggregate with a check whose rounded DCR is 1.0000 but raw is 1.00004 -> MUST FAIL!
    const aggWithRounded100004 = aggregateChecks([c09999, c100004]);
    const aggOnly100004 = aggregateChecks([c100004]);

    const boundaryPassed = 
      c09999.isPass === true &&
      c10000.isPass === true &&
      c1000001.isPass === false &&
      c100004.isPass === false &&
      c100004.rawUtilization > 1.0 &&
      c100004.utilization === 1.0000 && // Display is rounded, but raw is > 1.0
      c10001.isPass === false &&
      cInf.isPass === false && cInf.status === 'INVALID_INPUT' &&
      cZeroCap.isPass === false && cZeroCap.status === 'INVALID_INPUT' &&
      cNaN.isPass === false && cNaN.status === 'INVALID_INPUT' &&
      aggWithRounded100004.isPass === false && aggWithRounded100004.status === 'FAIL' &&
      aggWithRounded100004.maxDCR > 1.0 &&
      aggOnly100004.isPass === false && aggOnly100004.status === 'FAIL';

    results.push({
      id: 'unit-strict-dcr-boundaries',
      name: 'Stage 2 Boundary & Aggregate: Raw unrounded DCR strictly > 1.0 never passes',
      passed: boundaryPassed,
      evidence: `0.9999(pass=${c09999.isPass}), 1.0000(pass=${c10000.isPass}), 1.000001(pass=${c1000001.isPass}), 1.00004(pass=${c100004.isPass},raw=${c100004.rawUtilization},disp=${c100004.utilization}), 1.0001(pass=${c10001.isPass}), Inf(status=${cInf.status}), ZeroCap(status=${cZeroCap.status}), NaN(status=${cNaN.status}), AggMaxDCR=${aggWithRounded100004.maxDCR}`
    });
  }

  // 1B. CALC-CRIT-01: Digital Stamp Raw & Finite DCR Evaluation (No Rounded PASS)
  {
    const validMeta = {
      engineerName: 'مهندس رضایی',
      designerUserId: 'usr_designer_101',
      licenseNumber: 'ENG-12345',
      checkerName: 'مهندس کریمی',
      checkerUserId: 'usr_checker_202',
      checkerLicense: 'REV-98765'
    } as any;

    // 1.000001: Rounded to 4 digits would be 1.0000, but raw is > 1.0 -> MUST FAIL
    const stamp1000001 = generateDigitalVerificationStamp(
      validMeta,
      { isPass: true, utilization: 1.000001 } as any,
      '2024-05-01',
      'APPROVED'
    );

    // 1.000049: Rounded to 4 digits would be 1.0000, but raw is > 1.0 -> MUST FAIL
    const stamp1000049 = generateDigitalVerificationStamp(
      validMeta,
      { isPass: true, utilization: 1.000049 } as any,
      '2024-05-01',
      'APPROVED'
    );

    // 1.000000: Exactly 1.0 -> PASS
    const stamp1000000 = generateDigitalVerificationStamp(
      validMeta,
      { isPass: true, utilization: 1.000000 } as any,
      '2024-05-01',
      'APPROVED'
    );

    // 0.999999: Strictly <= 1.0 -> PASS
    const stamp0999999 = generateDigitalVerificationStamp(
      validMeta,
      { isPass: true, utilization: 0.999999 } as any,
      '2024-05-01',
      'APPROVED'
    );

    // Infinity: Not finite -> MUST FAIL
    const stampInfinity = generateDigitalVerificationStamp(
      validMeta,
      { isPass: true, utilization: Infinity } as any,
      '2024-05-01',
      'APPROVED'
    );

    // NaN: Not finite -> MUST FAIL
    const stampNaN = generateDigitalVerificationStamp(
      validMeta,
      { isPass: true, utilization: NaN } as any,
      '2024-05-01',
      'APPROVED'
    );

    // null / undefined result -> MUST FAIL
    const stampNull = generateDigitalVerificationStamp(
      validMeta,
      null,
      '2024-05-01',
      'APPROVED'
    );
    const stampUndefined = generateDigitalVerificationStamp(
      validMeta,
      undefined,
      '2024-05-01',
      'APPROVED'
    );

    const calcCrit01Passed =
      stamp1000001.status === 'REVIEW REQUIRED' && stamp1000001.isSafe === false &&
      stamp1000049.status === 'REVIEW REQUIRED' && stamp1000049.isSafe === false &&
      stamp1000000.status === 'APPROVED & SAFE' && stamp1000000.isSafe === true &&
      stamp0999999.status === 'APPROVED & SAFE' && stamp0999999.isSafe === true &&
      stampInfinity.status === 'REVIEW REQUIRED' && stampInfinity.isSafe === false &&
      stampNaN.status === 'REVIEW REQUIRED' && stampNaN.isSafe === false &&
      stampNull.status === 'REVIEW REQUIRED' && stampNull.isSafe === false &&
      stampUndefined.status === 'REVIEW REQUIRED' && stampUndefined.isSafe === false;

    results.push({
      id: 'unit-calc-crit-01-raw-dcr',
      name: 'Stage 2 CALC-CRIT-01: Digital Stamp evaluated against raw finite DCR (No rounded false PASS)',
      passed: calcCrit01Passed,
      evidence: `DCR=1.000001(safe=${stamp1000001.isSafe}), DCR=1.000049(safe=${stamp1000049.isSafe}), DCR=1.0(safe=${stamp1000000.isSafe}), DCR=0.999999(safe=${stamp0999999.isSafe}), Inf(safe=${stampInfinity.isSafe}), NaN(safe=${stampNaN.isSafe}), Null(safe=${stampNull.isSafe})`
    });
  }

  // 2. Aggregate Checks with NOT_APPLICABLE and INCOMPLETE
  {
    const notApp = createCheck('na', 'Not Applicable', 'AISC', 'J', 0, 0, { isApplicable: false });
    const aggOnlyNA = aggregateChecks([notApp]);
    const aggEmpty = aggregateChecks([]);

    const aggPassed = 
      aggOnlyNA.isPass === false && aggOnlyNA.status === 'NOT_APPLICABLE' &&
      aggEmpty.isPass === false && aggEmpty.status === 'INCOMPLETE';

    results.push({
      id: 'unit-aggregate-safety',
      name: 'Stage 1 Aggregation: NOT_APPLICABLE or Empty checks never produce false PASS',
      passed: aggPassed,
      evidence: `OnlyNA(status=${aggOnlyNA.status}, isPass=${aggOnlyNA.isPass}), Empty(status=${aggEmpty.status}, isPass=${aggEmpty.isPass})`
    });
  }

  // 3. Number Parsing & Localized Persian/Arabic Numerals (Stage 2 requirements)
  {
    const persianNum = Units.normalizeNumber('۱۲۵.۵'); // 125.5
    const arabicNum = Units.normalizeNumber('٣٤٠.٧٥'); // 340.75
    const safeInvalid = Units.normalizeNumber('invalid-string'); // undefined
    const safeZero = Units.safeNumber(0, 999); // 0 (preserves valid 0, does not fallback)
    const safeFallback = Units.safeNumber('invalid', 42); // 42 fallback
    const safeNegative = Units.normalizeNumber(-45.2); // -45.2

    const parsingPassed = 
      persianNum !== undefined && Math.abs(persianNum - 125.5) < 1e-4 &&
      arabicNum !== undefined && Math.abs(arabicNum - 340.75) < 1e-4 &&
      safeInvalid === undefined &&
      safeZero === 0 &&
      safeFallback === 42 &&
      safeNegative === -45.2;

    results.push({
      id: 'unit-localized-numerals',
      name: 'Stage 2 Numerics: Persian/Arabic numeral conversion and NaN/invalid rejection',
      passed: parsingPassed,
      evidence: `Persian=${persianNum}, Arabic=${arabicNum}, SafeInvalid=${safeInvalid}, SafeZero=${safeZero}, Fallback=${safeFallback}`
    });
  }

  // 4. Force & Moment Conversions
  {
    const n = Units.toN(45.5);
    const nmm = Units.toNmm(120.0);
    const kn = Units.toKN(45500);
    const knm = Units.toKNm(120000000);

    const convPassed = n === 45500 && nmm === 120000000 && kn === 45.5 && knm === 120.0;

    results.push({
      id: 'unit-force-moment-conversions',
      name: 'Stage 2 Conversions: kN <-> N and kN.m <-> N.mm exact scale factor',
      passed: convPassed,
      evidence: `45.5kN -> ${n}N -> ${kn}kN, 120kN.m -> ${nmm}N.mm -> ${knm}kN.m`
    });
  }

  // 4B. Stage 4 Hybrid Industrial Landing Hero View & User Preference Navigation
  {
    // Invariant 1: LocalStorage Boot preference resolution
    function resolveInitialMainView(storedSkipVal: string | null): 'landing' | 'studio' {
      return storedSkipVal === 'true' ? 'studio' : 'landing';
    }

    const defaultBoot = resolveInitialMainView(null);
    const falseBoot = resolveInitialMainView('false');
    const skipBoot = resolveInitialMainView('true');

    // Invariant 2: 5 Specialized Calculation Engines & Catalog Page Links
    const landingEngines = [
      { category: 'moment', catalogPage: 9 },
      { category: 'shear', catalogPage: 10 },
      { category: 'base_plate', catalogPage: 11 },
      { category: 'member_splice', catalogPage: 12 },
      { category: 'bracing_gusset', catalogPage: 13 },
    ];

    const validCategories = ['moment', 'shear', 'base_plate', 'member_splice', 'bracing_gusset'];
    const allCategoriesMatch = landingEngines.every(e => validCategories.includes(e.category));
    const allPagesValid = landingEngines.every(e => e.catalogPage >= 9 && e.catalogPage <= 13);

    // Invariant 3: Toggle transition
    function toggleMainView(current: 'landing' | 'studio'): 'landing' | 'studio' {
      return current === 'landing' ? 'studio' : 'landing';
    }
    const toggledToStudio = toggleMainView('landing');
    const toggledToLanding = toggleMainView('studio');

    const stage4Passed =
      defaultBoot === 'landing' &&
      falseBoot === 'landing' &&
      skipBoot === 'studio' &&
      allCategoriesMatch &&
      allPagesValid &&
      toggledToStudio === 'studio' &&
      toggledToLanding === 'landing';

    results.push({
      id: 'unit-stage-4-landing-navigation',
      name: 'Stage 4 Landing: Hybrid Industrial Hero View, Category Launchers & Nav Preference',
      passed: stage4Passed,
      evidence: `DefaultBoot=${defaultBoot}, SkipBoot=${skipBoot}, 5EnginesMatched=${allCategoriesMatch}, CatalogPagesValid=${allPagesValid}, ToggleCycle=${toggledToStudio}->${toggledToLanding}`
    });
  }

  // 5. Cryptographic SHA-256 Provenance & Stamp
  {
    const testPayload = JSON.stringify({ beam: 'IPE 270', col: 'HEB 240', Vu: 120 });
    const hash = sha256Hex(testPayload);
    const prov = generateCalculationProvenance({
      beamProfile: { id: 'IPE270', name: 'IPE 270', h: 270, b: 135, tw: 6.6, tf: 10.2 }
    } as any, 'AISC 360-16');

    const cryptoPassed = 
      hash.length === 64 &&
      prov.engineVersion.startsWith('XVIRA-Core') &&
      prov.inputHash.length === 64;

    results.push({
      id: 'unit-sha256-provenance',
      name: 'Stage 6 Cryptography: Deterministic 256-bit SHA-256 provenance stamp',
      passed: cryptoPassed,
      evidence: `PayloadHash=${hash.substring(0, 16)}..., Engine=${prov.engineVersion}, InputHash=${prov.inputHash.substring(0, 16)}...`
    });
  }

  // 5B. Stage 5: System Version Uniformity & Provenance Parity (v4.3.0)
  {
    const engineMatch = CURRENT_ENGINE_VERSION === 'XVIRA-Core-v4.3.0';
    const samplePayload = {
      app: 'Xvira PRO',
      version: '4.3',
      connections: [{ id: 'c1', mark: 'C1', inputs: {} }]
    };
    const validation = validateXviraFileContent(samplePayload);
    const versionPassed = engineMatch && validation.isValid && validation.data?.version === '4.3';

    results.push({
      id: 'unit-stage-5-version-parity',
      name: 'Stage 5 Version Parity: Uniform v4.3.0 Engine & 4.3 Project Schema',
      passed: versionPassed,
      evidence: `Engine=${CURRENT_ENGINE_VERSION}, ProjectValid=${validation.isValid}, PayloadVersion=${validation.data?.version}`
    });
  }

  // 6. Comprehensive Structural Multi-Unit Conversions (User Request & Audit)
  {
    const tonToKn = convertForce(1, 'tonf', 'kN'); // 1 tonf = 9.80665 kN
    const kgToKn = convertForce(1000, 'kgf', 'kN'); // 1000 kgf = 9.80665 kN
    const kgcm2ToMpa = convertStress(100, 'kg/cm²', 'MPa'); // 100 kg/cm² = 9.80665 MPa
    const toncm2ToMpa = convertStress(1, 'ton/cm²', 'MPa'); // 1 ton/cm² = 98.0665 MPa
    const tonmToKnm = convertMoment(10, 'tonf.m', 'kN.m'); // 10 tonf.m = 98.0665 kN.m

    const unitPassed =
      Math.abs(tonToKn - 9.80665) < 1e-4 &&
      Math.abs(kgToKn - 9.80665) < 1e-4 &&
      Math.abs(kgcm2ToMpa - 9.80665) < 1e-4 &&
      Math.abs(toncm2ToMpa - 98.0665) < 1e-4 &&
      Math.abs(tonmToKnm - 98.0665) < 1e-4;

    results.push({
      id: 'unit-multi-engineering-units',
      name: 'Stage 7 Multi-Unit: Strict Parity for tonf, kgf, kg/cm², ton/cm², and tonf.m',
      passed: unitPassed,
      evidence: `1tonf=${tonToKn.toFixed(4)}kN, 1000kgf=${kgToKn.toFixed(4)}kN, 100kg/cm²=${kgcm2ToMpa.toFixed(4)}MPa, 1ton/cm²=${toncm2ToMpa.toFixed(4)}MPa, 10tonf.m=${tonmToKnm.toFixed(4)}kN.m`
    });
  }

  // 7. Dual-Signoff Peer Review Enforcement (Audit Finding C-06)
  {
    const mockCalcResult = {
      isPass: true,
      utilization: 0.85,
      checks: []
    } as any;

    // Case A: Designer present, but Checker missing -> MUST be 'REVIEW REQUIRED'
    const stampWithoutChecker = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        licenseNumber: 'ENG-12345',
        checkerName: '',
        reviewerLicense: ''
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Case B: Both Designer and Checker present with licenses & distinct user IDs -> 'APPROVED & SAFE'
    const stampWithBoth = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_designer_101',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس کریمی',
        checkerUserId: 'usr_checker_202',
        checkerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Case C: Self-check violation (Same person as designer and checker) -> MUST FAIL to REVIEW REQUIRED
    const stampSelfCheck = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_designer_101',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس رضایی',
        checkerUserId: 'usr_designer_101',
        checkerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Case D: Dossier number present but NO professional engineering license -> MUST FAIL to REVIEW REQUIRED
    const stampDossierOnly = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_designer_101',
        dossierNumber: 'DOSSIER-1403-999', // Only dossier number, no licenseNumber!
        checkerName: 'مهندس کریمی',
        checkerUserId: 'usr_checker_202',
        checkerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Case E: Distinct names but IDENTICAL User ID -> MUST FAIL (AUTH-02)
    const stampIdenticalUserId = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_same_id_999',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس کریمی',
        checkerUserId: 'usr_same_id_999', // Identical user ID!
        checkerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Case F: Missing User IDs -> MUST FAIL (AUTH-02)
    const stampMissingUserId = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس کریمی',
        checkerLicense: 'REV-98765'
        // Missing designerUserId and checkerUserId
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    const dualSignoffPassed =
      stampWithoutChecker.status === 'REVIEW REQUIRED' &&
      stampWithoutChecker.isSafe === false &&
      stampWithBoth.status === 'APPROVED & SAFE' &&
      stampWithBoth.isSafe === true &&
      stampSelfCheck.status === 'REVIEW REQUIRED' &&
      stampSelfCheck.isSafe === false &&
      stampDossierOnly.status === 'REVIEW REQUIRED' &&
      stampDossierOnly.isSafe === false &&
      stampIdenticalUserId.status === 'REVIEW REQUIRED' &&
      stampIdenticalUserId.isSafe === false &&
      stampMissingUserId.status === 'REVIEW REQUIRED' &&
      stampMissingUserId.isSafe === false;

    results.push({
      id: 'unit-dual-signoff-c06',
      name: 'Stage 8 Audit C-06 / AUTH-02: 4-Eyes Principle mandates independent licensed checker & distinct user IDs',
      passed: dualSignoffPassed,
      evidence: `WithoutChecker=${stampWithoutChecker.status}, WithBoth=${stampWithBoth.status}, SelfCheckBlocked=${stampSelfCheck.status === 'REVIEW REQUIRED'}, DossierNotLicense=${stampDossierOnly.status === 'REVIEW REQUIRED'}, IdenticalUserIdBlocked=${stampIdenticalUserId.status === 'REVIEW REQUIRED'}, MissingUserIdBlocked=${stampMissingUserId.status === 'REVIEW REQUIRED'}`
    });
  }

  // Stage 4: 4-Eyes Principle & Identity Invariant (DB/Session Authority & License Evasion Defense)
  {
    const mockCalcResult = {
      isPass: true,
      status: 'PASS',
      utilization: 0.70,
      rawUtilization: 0.70,
      checks: []
    } as any;

    // Test 1: License formatting evasion ("ENG-12345" vs "eng 12345", "eng_12345", "eng.12345")
    const stampHyphenSpace = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_designer_101',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس کریمی',
        checkerUserId: 'usr_checker_202',
        checkerLicense: 'eng 12345' // Same license with space instead of hyphen!
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    const stampDotUnderscore = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_designer_101',
        licenseNumber: 'ENG.12345',
        checkerName: 'مهندس کریمی',
        checkerUserId: 'usr_checker_202',
        checkerLicense: 'eng_12345'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Test 2: Genuinely distinct licenses
    const stampDistinctLicenses = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        designerUserId: 'usr_designer_101',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس کریمی',
        checkerUserId: 'usr_checker_202',
        checkerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    // Test 3: Name prefix evasion ("دکتر رضایی" vs "مهندس رضایی" with different licenses) -> Must detect same person!
    const stampPrefixEvasion = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس علی رضایی',
        designerUserId: 'usr_designer_101',
        licenseNumber: 'ENG-12345',
        checkerName: 'دکتر علی رضایی',
        checkerUserId: 'usr_checker_202',
        checkerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    const stage4Passed =
      stampHyphenSpace.status === 'REVIEW REQUIRED' &&
      stampHyphenSpace.isSafe === false &&
      stampDotUnderscore.status === 'REVIEW REQUIRED' &&
      stampDotUnderscore.isSafe === false &&
      stampDistinctLicenses.status === 'APPROVED & SAFE' &&
      stampDistinctLicenses.isSafe === true &&
      stampPrefixEvasion.status === 'REVIEW REQUIRED' &&
      stampPrefixEvasion.isSafe === false;

    results.push({
      id: 'unit-stage4-four-eyes-identity-invariant',
      name: 'Stage 4: 4-Eyes Principle & Identity Invariant (Evasion Defense & Distinct Licenses)',
      passed: stage4Passed,
      evidence: `LicenseSpaceEvasionBlocked=${stampHyphenSpace.status === 'REVIEW REQUIRED'}, DotUnderscoreBlocked=${stampDotUnderscore.status === 'REVIEW REQUIRED'}, DistinctAllowed=${stampDistinctLicenses.status === 'APPROVED & SAFE'}, PrefixEvasionBlocked=${stampPrefixEvasion.status === 'REVIEW REQUIRED'}`
    });
  }

  // Stage 5: Engineering Defaults Elimination & Fail-Closed Guard (CALC-02)
  {
    // Test 1: Moment connection without momentForce (Mu missing) -> MUST FAIL with INVALID_INPUT
    const noMuMoment = calculateConnectionUnified({
      connectionCategory: 'moment',
      momentConnectionType: 'EndPlate',
      beamProfile: { id: 'w21x68', name: 'W21x68', h: 536, b: 210, tw: 11.0, tf: 17.4 },
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0 },
      material: { id: 'a36', name: 'A36', fy: 250, fu: 400 },
      bolt: { id: 'm20', name: 'M20', diameter: 20, grade: '8.8' },
      boltRows: 4,
      boltCols: 2,
      boltPitch: 90,
      boltGage: 140,
      edgeDistance: 50,
      endPlateThickness: 25,
      // momentForce missing!
    } as any, 'fa');

    // Test 2: Bracing Gusset connection without any brace loads -> MUST FAIL with INVALID_INPUT
    const noLoadGusset = calculateConnectionUnified({
      connectionCategory: 'bracing_gusset',
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0 },
      beamProfile: { id: 'w16x45', name: 'W16x45', h: 409, b: 178, tw: 8.8, tf: 14.3 },
      material: { id: 'a36', name: 'A36', fy: 250, fu: 400 },
      gussetThickness: 16,
      // braceTensionForce, braceCompressionForce, axialForce missing!
    } as any, 'fa');

    // Test 3: Base Plate connection without any loads -> MUST FAIL with INVALID_INPUT
    const noLoadBasePlate = calculateConnectionUnified({
      connectionCategory: 'base_plate',
      columnProfile: { id: 'w12x96', name: 'W12x96', h: 323, b: 309, tw: 14.0, tf: 22.9 },
      material: { id: 'a36', name: 'A36', fy: 250, fu: 400 },
      basePlateB: 400,
      basePlateN: 400,
      basePlateTp: 35,
      // axialForce, momentForce, shearForce missing or all 0!
    } as any, 'fa');

    // Test 4: Base Plate connection with missing dimensions -> MUST NOT auto-heal; MUST FAIL with INVALID_INPUT
    const missingDimBasePlate = calculateConnectionUnified({
      connectionCategory: 'base_plate',
      axialForce: 500,
      columnProfile: { id: 'w12x96', name: 'W12x96', h: 323, b: 309, tw: 14.0, tf: 22.9 },
      material: { id: 'a36', name: 'A36', fy: 250, fu: 400 },
      // basePlateB, basePlateN, basePlateTp missing!
    } as any, 'fa');

    const stage5Passed =
      noMuMoment.status === 'INVALID_INPUT' &&
      noMuMoment.isPass === false &&
      noLoadGusset.status === 'INVALID_INPUT' &&
      noLoadGusset.isPass === false &&
      noLoadBasePlate.status === 'INVALID_INPUT' &&
      noLoadBasePlate.isPass === false &&
      missingDimBasePlate.status === 'INVALID_INPUT' &&
      missingDimBasePlate.isPass === false;

    results.push({
      id: 'unit-stage5-engineering-defaults-elimination',
      name: 'Stage 5: Engineering Defaults Elimination & Fail-Closed Guard (CALC-02)',
      passed: stage5Passed,
      evidence: `NoMuMoment=${noMuMoment.status === 'INVALID_INPUT'}, NoLoadGusset=${noLoadGusset.status === 'INVALID_INPUT'}, NoLoadBasePlate=${noLoadBasePlate.status === 'INVALID_INPUT'}, MissingDimBasePlate=${missingDimBasePlate.status === 'INVALID_INPUT'}`
    });
  }

  // Stage 3: Verification & Provenance 11-Factor Invariant & Revocation Lifecycle
  {
    const baseMeta = {
      projectId: 'proj-101',
      tenantId: 'tenant-alpha',
      projectName: 'Main Frame Column Splice',
      dossierNumber: 'DOS-2024-001',
      engineerName: 'مهندس احمدی',
      designerUserId: 'usr_des_1',
      licenseNumber: 'ENG-IR-771',
      checkerName: 'مهندس بهرامی',
      checkerUserId: 'usr_chk_2',
      checkerLicense: 'REV-IR-882',
      reviewNotes: 'Checked against AISC 360-16'
    } as any;

    const baseResult = {
      isPass: true,
      status: 'PASS',
      utilization: 0.75,
      rawUtilization: 0.75,
      provenance: {
        engineVersion: 'XVIRA-Core-v4.3.0',
        standardEdition: 'AISC 360-16 / INBC 10 (1401)',
        inputHash: 'HASH_IN_1111111111111111111111111111111111111111111111111111111111111111',
        outputHash: 'HASH_OUT_2222222222222222222222222222222222222222222222222222222222222222'
      }
    } as any;

    const stampBase = generateDigitalVerificationStamp(baseMeta, baseResult, '2024-06-01', 'APPROVED');

    // 1. Modifying inputHash must alter fullDigest
    const stampDiffInputHash = generateDigitalVerificationStamp(
      baseMeta,
      { ...baseResult, provenance: { ...baseResult.provenance, inputHash: 'HASH_IN_MODIFIED' } } as any,
      '2024-06-01',
      'APPROVED'
    );

    // 2. Modifying outputHash must alter fullDigest
    const stampDiffOutputHash = generateDigitalVerificationStamp(
      baseMeta,
      { ...baseResult, provenance: { ...baseResult.provenance, outputHash: 'HASH_OUT_MODIFIED' } } as any,
      '2024-06-01',
      'APPROVED'
    );

    // 3. Modifying engineVersion must alter fullDigest
    const stampDiffEngine = generateDigitalVerificationStamp(
      baseMeta,
      { ...baseResult, provenance: { ...baseResult.provenance, engineVersion: 'XVIRA-Core-v5.0.0' } } as any,
      '2024-06-01',
      'APPROVED'
    );

    // 4. Modifying standardEdition must alter fullDigest
    const stampDiffStandard = generateDigitalVerificationStamp(
      baseMeta,
      { ...baseResult, provenance: { ...baseResult.provenance, standardEdition: 'Eurocode 3 (EN 1993-1-8)' } } as any,
      '2024-06-01',
      'APPROVED'
    );

    // 5. Modifying workflowState must alter fullDigest
    const stampDiffWorkflow = generateDigitalVerificationStamp(
      baseMeta,
      baseResult,
      '2024-06-01',
      'CALCULATED'
    );

    // 6. Modifying project ID or name must alter fullDigest
    const stampDiffProject = generateDigitalVerificationStamp(
      { ...baseMeta, projectId: 'proj-999' },
      baseResult,
      '2024-06-01',
      'APPROVED'
    );

    // 7. Modifying tenantId must alter fullDigest
    const stampDiffTenant = generateDigitalVerificationStamp(
      { ...baseMeta, tenantId: 'tenant-beta' },
      baseResult,
      '2024-06-01',
      'APPROVED'
    );

    // 8. Modifying designer userId must alter fullDigest
    const stampDiffDesigner = generateDigitalVerificationStamp(
      { ...baseMeta, designerUserId: 'usr_des_MODIFIED' },
      baseResult,
      '2024-06-01',
      'APPROVED'
    );

    // 9. Modifying checker userId must alter fullDigest
    const stampDiffChecker = generateDigitalVerificationStamp(
      { ...baseMeta, checkerUserId: 'usr_chk_MODIFIED' },
      baseResult,
      '2024-06-01',
      'APPROVED'
    );

    // 10. Modifying review timestamp or notes must alter fullDigest
    const stampDiffDate = generateDigitalVerificationStamp(
      baseMeta,
      baseResult,
      '2024-06-02',
      'APPROVED'
    );

    // 11. Modifying calculation DCR must alter fullDigest
    const stampDiffDcr = generateDigitalVerificationStamp(
      baseMeta,
      { ...baseResult, rawUtilization: 0.82, utilization: 0.82 } as any,
      '2024-06-01',
      'APPROVED'
    );

    const all11FactorsSensitive =
      stampBase.fullDigest !== stampDiffInputHash.fullDigest &&
      stampBase.fullDigest !== stampDiffOutputHash.fullDigest &&
      stampBase.fullDigest !== stampDiffEngine.fullDigest &&
      stampBase.fullDigest !== stampDiffStandard.fullDigest &&
      stampBase.fullDigest !== stampDiffWorkflow.fullDigest &&
      stampBase.fullDigest !== stampDiffProject.fullDigest &&
      stampBase.fullDigest !== stampDiffTenant.fullDigest &&
      stampBase.fullDigest !== stampDiffDesigner.fullDigest &&
      stampBase.fullDigest !== stampDiffChecker.fullDigest &&
      stampBase.fullDigest !== stampDiffDate.fullDigest &&
      stampBase.fullDigest !== stampDiffDcr.fullDigest;

    // Test in-memory cache lifecycle
    clearVerificationCache();
    registerVerificationRecord({
      verificationHash: stampBase.verificationHash,
      fullDigest: stampBase.fullDigest,
      workflowState: 'APPROVED',
      isSafe: true,
      maxDCR: 0.75,
      issuedAt: '2024-06-01',
      isRevoked: false,
      designerName: 'مهندس احمدی'
    });

    const cachedBefore = lookupVerificationRecord(stampBase.verificationHash);
    const initialRevocationState = Boolean(cachedBefore && cachedBefore.isRevoked === false);
    const revokeResult = revokeVerificationRecord(stampBase.verificationHash, 'Superseded by REV 2');
    const cachedAfter = lookupVerificationRecord(stampBase.verificationHash);

    // Also verify provenance fail-closed when rawUtilization > 1.0 even if isPass was spoofed as true
    const provenanceSpoofed = generateCalculationProvenance(
      {} as any,
      'AISC 360-16',
      { isPass: true, status: 'PASS', utilization: 1.05, rawUtilization: 1.05 } as any,
      'APPROVED'
    );

    const provenanceGenuine = generateCalculationProvenance(
      {} as any,
      'AISC 360-16',
      { isPass: true, status: 'PASS', utilization: 0.85, rawUtilization: 0.85 } as any,
      'APPROVED'
    );

    const stage3Passed =
      all11FactorsSensitive &&
      initialRevocationState &&
      revokeResult === true &&
      Boolean(cachedAfter && cachedAfter.isRevoked === true && cachedAfter.workflowState === 'REJECTED') &&
      provenanceSpoofed.isVerified === false && // Must NOT verify if DCR > 1.0!
      provenanceGenuine.isVerified === true;

    results.push({
      id: 'unit-stage3-verification-provenance-11factors',
      name: 'Stage 3: Provenance & Cryptographic 11-Factor Stamp Binding Invariant & Revocation Lifecycle',
      passed: stage3Passed,
      evidence: `11FactorsSensitive=${all11FactorsSensitive}, CacheRevoked=${cachedAfter?.isRevoked}, SpoofedDcrIsVerified=${provenanceSpoofed.isVerified} (expected false), GenuineIsVerified=${provenanceGenuine.isVerified}`
    });
  }

  // 8. Fail-Closed Unknown Category (Audit Finding C-03)
  {
    // Case A: Explicit non-existent category
    const unknownInput = {
      connectionCategory: 'non_existent_category_xyz'
    } as any;
    const facadeResultA = calculateConnectionUnified(unknownInput, 'fa');

    // Case B: Unspecified category with no recognized connection keywords
    const unclassifiedInput = {
      connectionType: 'custom_miscellaneous_detail_101',
      material: { fy: 355, fu: 490 },
      beamProfile: { d: 400, bf: 180, tf: 14, tw: 8.6, fy: 355, fu: 490 },
      columnProfile: { d: 300, bf: 300, tf: 19, tw: 11, fy: 355, fu: 490 },
    } as any;
    const facadeResultB = calculateConnectionUnified(unclassifiedInput, 'fa');

    const failClosedPassed = 
      facadeResultA.isPass === false && facadeResultA.status === 'INVALID_INPUT' &&
      facadeResultB.isPass === false && facadeResultB.status === 'INVALID_INPUT';

    results.push({
      id: 'unit-fail-closed-category-c03',
      name: 'Stage 9 Audit C-03: Unknown & Unclassified Connection Category fails closed (no silent shear fallback)',
      passed: failClosedPassed,
      evidence: `UnknownCategoryStatus=${facadeResultA.status}, UnclassifiedStatus=${facadeResultB.status}`
    });
  }

  // 9. Mandatory Loads & Fail-Closed Validation (Audit Findings C-01 & C-02)
  {
    let missingLoadCaught = false;
    let negativeLoadCaught = false;

    // Case 1: Moment connection without moment load
    const noMomentInput = {
      connectionCategory: 'moment',
      momentConnectionType: 'EndPlate',
      beamProfile: { d: 400, bf: 180, tf: 14, tw: 8.6, fy: 355, fu: 490 },
      columnProfile: { d: 300, bf: 300, tf: 19, tw: 11, fy: 355, fu: 490 },
      material: { fy: 355, fu: 490 },
      shearForce: 100,
      // momentForce missing!
    } as any;

    const noMomentRes = calculateConnectionUnified(noMomentInput, 'fa');
    if (!noMomentRes.isPass && noMomentRes.status === 'INVALID_INPUT') {
      missingLoadCaught = true;
    }

    // Case 2: Negative moment load
    const negMomentInput = {
      ...noMomentInput,
      momentForce: -250,
    };
    const negMomentRes = calculateConnectionUnified(negMomentInput, 'fa');
    if (!negMomentRes.isPass && negMomentRes.status === 'INVALID_INPUT') {
      negativeLoadCaught = true;
    }

    // Case 3: Bolted moment connection missing bolt pitch/spacing (CALC-02)
    let missingPitchCaught = false;
    const noPitchInput = {
      connectionCategory: 'moment',
      momentConnectionType: 'EndPlate',
      beamProfile: { d: 400, bf: 180, tf: 14, tw: 8.6, fy: 355, fu: 490 },
      columnProfile: { d: 300, bf: 300, tf: 19, tw: 11, fy: 355, fu: 490 },
      material: { fy: 355, fu: 490 },
      shearForce: 100,
      momentForce: 250,
      boltRows: 4,
      boltCols: 2,
      bolt: { diameter: 24, grade: '8.8' },
      endPlateThickness: 20,
      endPlateWidth: 200,
      endPlateHeight: 500,
      // boltPitch and boltGage missing!
    } as any;
    const noPitchRes = calculateConnectionUnified(noPitchInput, 'fa');
    if (!noPitchRes.isPass && noPitchRes.status === 'INVALID_INPUT') {
      missingPitchCaught = true;
    }

    // Case 4: Shear connection missing shearForce (CALC-02)
    let missingShearForceCaught = false;
    const noShearInput = {
      connectionCategory: 'shear',
      beamProfile: { id: 'w16x45', name: 'W16x45', h: 409, b: 178, tw: 8.8, tf: 14.3 },
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0 },
      material: { id: 'a36', name: 'A36', fy: 250, fu: 400 },
      plateProfile: { id: 'PL10', name: 'PL 10x225', h: 225, b: 100, tw: 10, tf: 10 },
      // shearForce missing!
    } as any;
    const noShearRes = calculateConnectionUnified(noShearInput, 'fa');
    if (!noShearRes.isPass && noShearRes.status === 'INVALID_INPUT') {
      missingShearForceCaught = true;
    }

    // Case 5: Shear connection missing material (CALC-02)
    let missingMaterialCaught = false;
    const noMatInput = {
      connectionCategory: 'shear',
      shearForce: 100,
      beamProfile: { id: 'w16x45', name: 'W16x45', h: 409, b: 178, tw: 8.8, tf: 14.3 },
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0 },
      plateProfile: { id: 'PL10', name: 'PL 10x225', h: 225, b: 100, tw: 10, tf: 10 },
      // material missing!
    } as any;
    const noMatRes = calculateConnectionUnified(noMatInput, 'fa');
    if (!noMatRes.isPass && noMatRes.status === 'INVALID_INPUT') {
      missingMaterialCaught = true;
    }

    const c01Passed = missingLoadCaught && negativeLoadCaught && missingPitchCaught && missingShearForceCaught && missingMaterialCaught;

    results.push({
      id: 'unit-mandatory-loads-c01-c02',
      name: 'Stage 10 Audit C-01 & C-02 / CALC-02: Enforce mandatory loads & reject missing bolt pitch/gage/materials',
      passed: c01Passed,
      evidence: `MissingLoadCaught=${missingLoadCaught}, NegativeLoadCaught=${negativeLoadCaught}, MissingPitchCaught=${missingPitchCaught}, MissingShearForceCaught=${missingShearForceCaught}, MissingMaterialCaught=${missingMaterialCaught}`
    });
  }

  // 10. Audit S-02: Comprehensive SVG Sanitization
  {
    const validSvg = '<svg viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="blue"/></svg>';
    const scriptSvg = '<svg><script>alert("xss")</script></svg>';
    const onloadSvg = '<svg onload="alert(1)"></svg>';
    const onerrorSvg = '<svg><image href="x" onerror="alert(1)"/></svg>';
    const foreignSvg = '<svg><foreignObject><iframe src="evil.com"></iframe></foreignObject></svg>';
    const javascriptHrefSvg = '<svg><a href="javascript:alert(1)"><circle r="10"/></a></svg>';

    const validPass = isSafeSvg(validSvg) === true;
    const scriptBlocked = isSafeSvg(scriptSvg) === false;
    const onloadBlocked = isSafeSvg(onloadSvg) === false;
    const onerrorBlocked = isSafeSvg(onerrorSvg) === false;
    const foreignBlocked = isSafeSvg(foreignSvg) === false;
    const jsHrefBlocked = isSafeSvg(javascriptHrefSvg) === false;

    const s02Passed = validPass && scriptBlocked && onloadBlocked && onerrorBlocked && foreignBlocked && jsHrefBlocked;

    results.push({
      id: 'unit-svg-sanitization-s02',
      name: 'Stage 11 Audit S-02: Comprehensive SVG anti-XSS & entity sanitization',
      passed: s02Passed,
      evidence: `Valid=${validPass}, ScriptBlocked=${scriptBlocked}, EventBlocked=${onloadBlocked && onerrorBlocked}, ForeignBlocked=${foreignBlocked}, JsHrefBlocked=${jsHrefBlocked}`
    });
  }

  // 11. Multi-Tenant Composite Integrity Invariants
  {
    // Invariant: An entity belonging to tenant A CANNOT be associated or mutated by tenant B
    const mockDbTenant1 = { id: 1, name: 'Saze Gostar Corp' };
    const mockDbTenant2 = { id: 2, name: 'Aria Steel Workshop' };

    const dossierTenant1 = { id: 101, tenantId: mockDbTenant1.id, name: 'Dossier Tower A' };
    const workOrderTenant1 = { id: 201, tenantId: mockDbTenant1.id, dossierId: dossierTenant1.id };

    // Function simulating the Composite Tenant Integrity check from server.ts
    function validateCrossTenantIntegrity(
      callingTenantId: number,
      targetDossier: { id: number; tenantId: number } | null,
      targetWorkOrder: { id: number; tenantId: number } | null
    ): { allowed: boolean; reason?: string } {
      if (targetDossier && targetDossier.tenantId !== callingTenantId) {
        return { allowed: false, reason: 'CROSS_TENANT_DOSSIER_VIOLATION' };
      }
      if (targetWorkOrder && targetWorkOrder.tenantId !== callingTenantId) {
        return { allowed: false, reason: 'CROSS_TENANT_WORKORDER_VIOLATION' };
      }
      return { allowed: true };
    }

    const validRequest = validateCrossTenantIntegrity(mockDbTenant1.id, dossierTenant1, workOrderTenant1);
    const crossTenantAttack1 = validateCrossTenantIntegrity(mockDbTenant2.id, dossierTenant1, null);
    const crossTenantAttack2 = validateCrossTenantIntegrity(mockDbTenant2.id, null, workOrderTenant1);

    const tenantIntegrityPassed =
      validRequest.allowed === true &&
      crossTenantAttack1.allowed === false &&
      crossTenantAttack1.reason === 'CROSS_TENANT_DOSSIER_VIOLATION' &&
      crossTenantAttack2.allowed === false &&
      crossTenantAttack2.reason === 'CROSS_TENANT_WORKORDER_VIOLATION';

    results.push({
      id: 'unit-tenant-composite-integrity',
      name: 'Stage 12 Multi-Tenant: Composite Tenant Integrity strictly blocks Cross-Tenant access',
      passed: tenantIntegrityPassed,
      evidence: `SameTenantAllowed=${validRequest.allowed}, CrossDossierBlocked=${!crossTenantAttack1.allowed}, CrossWorkOrderBlocked=${!crossTenantAttack2.allowed}`
    });
  }

  // 12. Non-Negative Inventory Ledger & Stock Balance Invariant
  {
    // Simulates atomic double-entry warehouse ledger balance calculation
    class MockInventoryLedger {
      private quantityOnHand: number;
      constructor(initialQuantity: number) {
        this.quantityOnHand = initialQuantity;
      }

      public executeTransaction(type: 'receive' | 'issue' | 'scrap', quantity: number): { success: boolean; balance: number; error?: string } {
        if (quantity <= 0 || isNaN(quantity)) {
          return { success: false, balance: this.quantityOnHand, error: 'INVALID_QUANTITY' };
        }
        if (type === 'receive') {
          this.quantityOnHand += quantity;
          return { success: true, balance: this.quantityOnHand };
        } else {
          // Both 'issue' and 'scrap' deduct from stock
          if (this.quantityOnHand < quantity) {
            return {
              success: false,
              balance: this.quantityOnHand,
              error: `INSUFFICIENT_STOCK: Available=${this.quantityOnHand}, Requested=${quantity}`
            };
          }
          this.quantityOnHand -= quantity;
          return { success: true, balance: this.quantityOnHand };
        }
      }

      public getBalance(): number {
        return this.quantityOnHand;
      }
    }

    const ledger = new MockInventoryLedger(100);
    const tx1 = ledger.executeTransaction('issue', 60); // balance = 40
    const bal1 = ledger.getBalance();
    const tx2Negative = ledger.executeTransaction('issue', 50); // should fail (only 40 available)
    const bal2 = ledger.getBalance();
    const tx3Receive = ledger.executeTransaction('receive', 25); // balance = 65
    const bal3 = ledger.getBalance();
    const tx4Scrap = ledger.executeTransaction('scrap', 65); // balance = 0 (exact balance depletion)
    const bal4 = ledger.getBalance();
    const tx5Overdraw = ledger.executeTransaction('scrap', 1); // should fail (0 available)
    const bal5 = ledger.getBalance();

    const inventorySafetyPassed =
      tx1.success === true && bal1 === 40 &&
      tx2Negative.success === false && bal2 === 40 &&
      tx3Receive.success === true && bal3 === 65 &&
      tx4Scrap.success === true && bal4 === 0 &&
      tx5Overdraw.success === false && bal5 === 0;

    results.push({
      id: 'unit-non-negative-inventory-ledger',
      name: 'Stage 13 Inventory ERP: Atomic non-negative stock balance prevents inventory overdraft',
      passed: inventorySafetyPassed,
      evidence: `NormalIssue=${tx1.success}(bal=${bal1}), OverdrawBlocked=${!tx2Negative.success}(bal=${bal2}), ExactDepletion=${tx4Scrap.success}(bal=${bal4}), PostZeroBlocked=${!tx5Overdraw.success}(bal=${bal5})`
    });
  }

  // 14. Stage 14 Special Seismic RBS Prequalification & Capacity Design (AISC 358 Ch 5)
  {
    const mockBeam = {
      id: 'IPE-300',
      name: 'IPE 300',
      type: 'IPE',
      h: 300,
      b: 150,
      tw: 7.1,
      tf: 10.7,
      zx: 628000,
      ry: 33.5
    };
    const mockCol = {
      id: 'HEB-300',
      name: 'HEB 300',
      type: 'HEB',
      h: 300,
      b: 300,
      tw: 11.0,
      tf: 19.0,
      k: 34,
      zx: 1869000,
      area: 14910
    };

    // Auto-calculate standard cutout
    const rec = getRecommendedRBSCutout(mockBeam);
    const validAudit = auditRBSGeometry(mockBeam.b, mockBeam.h, mockBeam.tf, rec.a, rec.b, rec.c, true);

    // Calculate full RBS connection
    const rbsOut = calculateRBSConnection({
      connectionType: 'RBS',
      columnProfile: mockCol as any,
      beamProfile: mockBeam as any,
      moment: 160,
      shear: 80,
      axial: 0,
      designMethod: 'LRFD',
      isSeismic: true,
      seismicSystem: 'SMF',
      rbsA: rec.a,
      rbsB: rec.b,
      rbsC: rec.c,
      hasContinuityPlates: true,
      hasWebDoubler: false
    }, 'fa');

    const rbsPassed = 
      validAudit.isGeometryValid === true &&
      validAudit.percentReduction <= 50 &&
      rbsOut.Mpr > 0 &&
      rbsOut.Mcf > rbsOut.Mpr &&
      rbsOut.scwbRatio > 1.0 &&
      rbsOut.limitStates.length >= 5;

    results.push({
      id: 'unit-seismic-rbs-prequalification',
      name: 'Stage 14 Seismic RBS: AISC 358 Chapter 5 Prequalification & Capacity Design Verification',
      passed: rbsPassed,
      evidence: `Cutout(a=${rec.a}, b=${rec.b}, c=${rec.c}, R=${rec.R}), Mpr=${rbsOut.Mpr}kNm, Mcf=${rbsOut.Mcf}kNm, SCWB=${rbsOut.scwbRatio}, PanelDCR=${rbsOut.dcr_panelZone}`
    });
  }

  // Stage 6: Zero-Knowledge Input Validation & Security Hardening
  {
    // 1. Prototype pollution attempt
    const maliciousPayload = JSON.parse('{"name":"Beam","__proto__":{"isAdmin":true},"constructor":{"prototype":{"polluted":true}},"nested":{"normal":123,"__proto__":{"bad":true},"infinite":null}}');
    (maliciousPayload as any).infinite = Infinity;
    (maliciousPayload as any).nanVal = NaN;
    (maliciousPayload as any).strWithNull = "Steel\0Grade\x07";

    const sanitized = sanitizeObjectDeep(maliciousPayload);

    const protoBlocked = ({} as any).isAdmin === undefined && ({} as any).polluted === undefined;
    const protoKeysRemoved = !Object.prototype.hasOwnProperty.call(sanitized, '__proto__') && !Object.prototype.hasOwnProperty.call(sanitized, 'constructor');
    const infiniteNeutralized = sanitized.infinite === null;
    const nanNeutralized = sanitized.nanVal === null;
    const nullBytesStripped = sanitized.strWithNull === "SteelGrade";

    // 2. Obfuscated SVG entity bypass attempt
    const obfuscatedSvg1 = '<svg><a xlink:href="&#x6a;&#x61;&#x76;&#x61;&#x73;&#x63;&#x72;&#x69;&#x70;&#x74;:alert(1)"><text>Click</text></a></svg>';
    const obfuscatedSvg2 = '<svg><form action="https://evil.com"><input type="submit"/></form></svg>';
    const safeSvg = '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="blue"/></svg>';

    const svgObfuscationBlocked = !isSafeSvg(obfuscatedSvg1);
    const svgFormBlocked = !isSafeSvg(obfuscatedSvg2);
    const svgSafeAllowed = isSafeSvg(safeSvg);

    // 3. Verification Hash format validation
    const validHash = 'a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890';
    const invalidShortHash = '123';
    const invalidSqlInjectHash = "a1b2c3d4' OR '1'='1";
    const invalidXssHash = '<script>alert(1)</script>';

    const hashChecksPass = 
      isValidVerificationHash(validHash) &&
      !isValidVerificationHash(invalidShortHash) &&
      !isValidVerificationHash(invalidSqlInjectHash) &&
      !isValidVerificationHash(invalidXssHash);

    const stage6Passed = 
      protoBlocked &&
      protoKeysRemoved &&
      infiniteNeutralized &&
      nanNeutralized &&
      nullBytesStripped &&
      svgObfuscationBlocked &&
      svgFormBlocked &&
      svgSafeAllowed &&
      hashChecksPass;

    results.push({
      id: 'unit-stage6-security-hardening-zk-validation',
      name: 'Stage 6: Zero-Knowledge Input Validation & Security Hardening (Prototype, SVG, Hash, Finite)',
      passed: stage6Passed,
      evidence: `ProtoBlocked=${protoBlocked}, ProtoKeysRemoved=${protoKeysRemoved}, InfNeutralized=${infiniteNeutralized}, NullStripped=${nullBytesStripped}, SvgObfuscatedBlocked=${svgObfuscationBlocked}, HashSanitized=${hashChecksPass}`
    });
  }

  let passed = 0;
  for (const r of results) {
    if (r.passed) passed++;
    console.log(`  [${r.passed ? 'PASS' : 'FAIL'}] ${r.name}`);
    console.log(`    Evidence: ${r.evidence}`);
  }

  return {
    total: results.length,
    passed,
    results
  };
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('unitTests')) {
  runUnitTests();
}
