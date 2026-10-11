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
