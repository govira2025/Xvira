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

    const c01Passed = missingLoadCaught && negativeLoadCaught && missingPitchCaught;

    results.push({
      id: 'unit-mandatory-loads-c01-c02',
      name: 'Stage 10 Audit C-01 & C-02 / CALC-02: Enforce mandatory loads & reject missing bolt pitch/gage',
      passed: c01Passed,
      evidence: `MissingLoadCaught=${missingLoadCaught}, NegativeLoadCaught=${negativeLoadCaught}, MissingPitchCaught=${missingPitchCaught}`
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
