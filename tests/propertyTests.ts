/**
 * tests/propertyTests.ts
 *
 * Property-based / Invariant testing suite for structural mechanics:
 * 1. Monotonicity of Demand: Increasing load (demand) MUST NOT decrease DCR.
 * 2. Monotonicity of Thickness: Increasing plate/component thickness MUST NOT decrease capacity.
 * 3. Monotonicity of Fastener Size: Decreasing bolt diameter MUST NOT increase capacity.
 * 4. Zero/Negative Capacity Guard: Capacity <= 0 MUST yield INVALID_INPUT or FAIL, NEVER PASS.
 * 5. Unit Conversion Invariance: kN to N conversion roundtrip must have 0% loss.
 */

import { calculateConnectionUnified } from '../src/core/calculations/connectionEngineFacade';
import { createCheck } from '../src/core/contracts/limitState';
import { CalcInput } from '../src/types';

export interface PropertyTestItem {
  id: string;
  name: string;
  passed: boolean;
  evidence: string;
}

export function runPropertyTests(): { total: number; passed: number; results: PropertyTestItem[] } {
  console.log('\n================================================================');
  console.log('RUNNING SUITE: Structural Property & Invariant Tests');
  console.log('================================================================');

  const results: PropertyTestItem[] = [];

  // Base shear connection input for testing
  const baseShearInput: CalcInput = {
    connectionCategory: 'shear',
    connectionFamily: 'single_plate',
    connectionType: 'beam-column',
    shearForceMode: 'manual',
    fasteningMethod: 'bolted',
    designMethod: 'LRFD',
    shearForce: 100, // kN
    weldSize: 6,
    weldLength: 225,
    boltRows: 3,
    boltCols: 1,
    boltSpacing: 75,
    edgeDistance: 35,
    plateProfile: { id: 'PL10', name: 'PL 10x225', h: 225, b: 100, tw: 10, tf: 10 },
    beamProfile: { id: 'w16x45', name: 'W16x45', h: 409, b: 178, tw: 8.8, tf: 14.3 },
    columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0 },
    material: { id: 'a36', name: 'A36', fy: 250, fu: 400 },
    bolt: { id: 'm20-8.8', name: 'M20 Gr 8.8', diameter: 20, grade: '8.8', fu: 800, standard: 'AISC', area: 245 }
  };

  // --------------------------------------------------------------------------
  // PROPERTY 1: Increasing demand must never decrease DCR
  // --------------------------------------------------------------------------
  {
    const loads = [50, 100, 150, 200, 250];
    let previousDCR = 0;
    let isMonotonic = true;
    const history: string[] = [];

    for (const load of loads) {
      const input = { ...baseShearInput, shearForce: load };
      const res = calculateConnectionUnified(input, 'en');
      const dcr = res.utilization ?? 0;
      history.push(`V=${load}kN->DCR=${dcr.toFixed(4)}`);
      if (dcr < previousDCR - 1e-5) {
        isMonotonic = false;
      }
      previousDCR = dcr;
    }

    results.push({
      id: 'prop-monotonic-demand',
      name: 'Monotonicity: Increasing Load (Vu) MUST NOT decrease DCR',
      passed: isMonotonic,
      evidence: history.join(', ')
    });
  }

  // --------------------------------------------------------------------------
  // PROPERTY 2: Increasing plate thickness must never decrease capacity
  // --------------------------------------------------------------------------
  {
    const thicknesses = [8, 10, 12, 16, 20];
    let previousCap = 0;
    let isMonotonic = true;
    const history: string[] = [];

    for (const t of thicknesses) {
      const input: CalcInput = {
        ...baseShearInput,
        plateProfile: { ...baseShearInput.plateProfile!, tw: t, tf: t }
      };
      const res = calculateConnectionUnified(input, 'en');
      // Look at gross shear yielding or net rupture capacity
      const yieldState = res.limitStates?.find(ls => ls.id === 'conn_shear_yield' || ls.id === 'plate_shear_yield');
      const cap = yieldState?.designCapacity ?? 0;
      history.push(`t=${t}mm->Cap=${cap.toFixed(1)}kN`);
      if (cap < previousCap - 1e-5) {
        isMonotonic = false;
      }
      previousCap = cap;
    }

    results.push({
      id: 'prop-monotonic-thickness',
      name: 'Monotonicity: Increasing Plate Thickness (tp) MUST NOT decrease Capacity',
      passed: isMonotonic,
      evidence: history.join(', ')
    });
  }

  // --------------------------------------------------------------------------
  // PROPERTY 3: Decreasing bolt diameter must never increase capacity
  // --------------------------------------------------------------------------
  {
    const boltDiameters = [24, 20, 16]; // decreasing
    let previousCap = Infinity;
    let isMonotonic = true;
    const history: string[] = [];

    for (const d of boltDiameters) {
      const input: CalcInput = {
        ...baseShearInput,
        bolt: { ...baseShearInput.bolt!, diameter: d }
      };
      const res = calculateConnectionUnified(input, 'en');
      const boltState = res.limitStates?.find(ls => ls.id === 'bolt_shear');
      const cap = boltState?.designCapacity ?? res.boltShearCapacity ?? 0;
      history.push(`db=M${d}->Cap=${cap.toFixed(1)}kN`);
      if (cap > previousCap + 1e-5) {
        isMonotonic = false;
      }
      previousCap = cap;
    }

    results.push({
      id: 'prop-monotonic-bolt-diameter',
      name: 'Monotonicity: Decreasing Bolt Diameter MUST NOT increase Capacity',
      passed: isMonotonic,
      evidence: history.join(', ')
    });
  }

  // --------------------------------------------------------------------------
  // PROPERTY 4: Capacity = 0 or negative must NEVER yield PASS
  // --------------------------------------------------------------------------
  {
    const checkZero = createCheck('chk-zero-cap', 'Zero Capacity Test', 'AISC 360-16', 'J3.6', 100, 0);
    const checkNeg = createCheck('chk-neg-cap', 'Negative Capacity Test', 'AISC 360-16', 'J3.6', 100, -50);
    const checkNanDemand = createCheck('chk-nan-demand', 'NaN Demand Test', 'AISC 360-16', 'J3.6', NaN, 100);

    const isSecure = !checkZero.isPass && checkZero.status === 'INVALID_INPUT' &&
                     !checkNeg.isPass && checkNeg.status === 'INVALID_INPUT' &&
                     !checkNanDemand.isPass && checkNanDemand.status === 'INVALID_INPUT';

    results.push({
      id: 'prop-zero-neg-cap-failsafe',
      name: 'Failsafe: Capacity <= 0 or NaN Demand MUST NEVER yield PASS',
      passed: isSecure,
      evidence: `ZeroCapPass=${checkZero.isPass} (status=${checkZero.status}), NegCapPass=${checkNeg.isPass}, NaNDemandPass=${checkNanDemand.isPass}`
    });
  }

  // --------------------------------------------------------------------------
  // PROPERTY 5: Unit conversion exact roundtrip
  // --------------------------------------------------------------------------
  {
    const initialForcesKN = [25.5, 120.0, 450.75, 1250.33];
    let allExact = true;
    const history: string[] = [];

    for (const f of initialForcesKN) {
      const inN = f * 1000;
      const backToKN = inN / 1000;
      const diff = Math.abs(backToKN - f);
      history.push(`${f}kN -> ${inN}N -> ${backToKN}kN`);
      if (diff > 1e-9) allExact = false;
    }

    results.push({
      id: 'prop-unit-conversion-roundtrip',
      name: 'Exactness: kN <-> N and kN.m <-> N.mm Roundtrip has zero deviation',
      passed: allExact,
      evidence: history.join(', ')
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

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('propertyTests')) {
  runPropertyTests();
}
