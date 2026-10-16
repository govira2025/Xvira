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
import { generateCalculationProvenance } from '../src/core/calculations/provenanceGenerator';
import { sha256Hex } from '../src/utils/cryptoHash';
import { convertForce, convertStress, convertMoment } from '../src/utils/engineeringUnits';
import { generateDigitalVerificationStamp } from '../src/core/security/digitalStamp';
import { calculateConnectionUnified } from '../src/core/calculations/connectionEngineFacade';
import { isSafeSvg } from '../src/utils/security';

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

  // 1. Strict False-Pass Boundary Checks (Stage 1 requirements)
  {
    const c09999 = createCheck('t1', 'DCR 0.9999', 'AISC', 'J', 99.99, 100);
    const c10000 = createCheck('t2', 'DCR 1.0000', 'AISC', 'J', 100.0, 100);
    const c1000001 = createCheck('t3', 'DCR 1.000001', 'AISC', 'J', 100.0001, 100);
    const c10001 = createCheck('t4', 'DCR 1.0001', 'AISC', 'J', 100.01, 100);
    const cInf = createCheck('t5', 'Demand Infinity', 'AISC', 'J', Infinity, 100);
    const cZeroCap = createCheck('t6', 'Capacity 0', 'AISC', 'J', 100, 0);

    const boundaryPassed = 
      c09999.isPass === true &&
      c10000.isPass === true &&
      c1000001.isPass === false &&
      c10001.isPass === false &&
      cInf.isPass === false && cInf.status === 'INVALID_INPUT' &&
      cZeroCap.isPass === false && cZeroCap.status === 'INVALID_INPUT';

    results.push({
      id: 'unit-strict-dcr-boundaries',
      name: 'Stage 1 Boundary: Raw unrounded DCR strictly > 1.0 never passes',
      passed: boundaryPassed,
      evidence: `0.9999(pass=${c09999.isPass}), 1.0000(pass=${c10000.isPass}), 1.000001(pass=${c1000001.isPass}), 1.0001(pass=${c10001.isPass}), Inf(status=${cInf.status}), ZeroCap(status=${cZeroCap.status})`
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

    // Case B: Both Designer and Checker present with licenses -> 'APPROVED & SAFE'
    const stampWithBoth = generateDigitalVerificationStamp(
      {
        engineerName: 'مهندس رضایی',
        licenseNumber: 'ENG-12345',
        checkerName: 'مهندس کریمی',
        reviewerLicense: 'REV-98765'
      } as any,
      mockCalcResult,
      '2024-05-01',
      'APPROVED'
    );

    const dualSignoffPassed =
      stampWithoutChecker.status === 'REVIEW REQUIRED' &&
      stampWithoutChecker.isSafe === false &&
      stampWithBoth.status === 'APPROVED & SAFE' &&
      stampWithBoth.isSafe === true;

    results.push({
      id: 'unit-dual-signoff-c06',
      name: 'Stage 8 Audit C-06: 4-Eyes Principle mandates independent licensed checker for APPROVED & SAFE',
      passed: dualSignoffPassed,
      evidence: `WithoutCheckerStatus=${stampWithoutChecker.status}, WithCheckerStatus=${stampWithBoth.status}`
    });
  }

  // 8. Fail-Closed Unknown Category (Audit Finding C-03)
  {
    const unknownInput = {
      connectionCategory: 'non_existent_category_xyz'
    } as any;

    const facadeResult = calculateConnectionUnified(unknownInput, 'fa');
    const failClosedPassed = facadeResult.isPass === false && facadeResult.status === 'INVALID_INPUT';

    results.push({
      id: 'unit-fail-closed-category-c03',
      name: 'Stage 9 Audit C-03: Unknown Connection Category fails closed with structured invalid result',
      passed: failClosedPassed,
      evidence: `Status=${facadeResult.status}, isPass=${facadeResult.isPass}, Error=${(facadeResult as any).summaryFa || (facadeResult as any).notes?.[0] || (facadeResult as any).criticalFailureMode || 'OK'}`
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

    const c01Passed = missingLoadCaught && negativeLoadCaught;

    results.push({
      id: 'unit-mandatory-loads-c01-c02',
      name: 'Stage 10 Audit C-01 & C-02: Enforce mandatory loads, reject negative demand, avoid silent defaulting',
      passed: c01Passed,
      evidence: `MissingLoadCaught=${missingLoadCaught}, NegativeLoadCaught=${negativeLoadCaught}`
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
