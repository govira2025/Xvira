/**
 * tests/benchmarkRunner.ts
 *
 * Automated Test Runner for AISC Benchmark Verification Cases.
 * Evaluates all 13 official AISC benchmark cases through the unified facade.
 */

import { AISC_BENCHMARK_CASES, runAiscBenchmarks } from '../src/core/benchmarks/aiscBenchmarks';

export interface TestSuiteSummary {
  name: string;
  total: number;
  passed: number;
  calibrated: number;
  failed: number;
  warnings: number;
  results: {
    id: string;
    description: string;
    passed: boolean;
    isVerified: boolean;
    evidence: string;
  }[];
}

export function runBenchmarkTests(): TestSuiteSummary {
  console.log('\n================================================================');
  console.log('RUNNING SUITE: AISC Benchmark Verification Tests');
  console.log('================================================================');

  const benchmarkRuns = runAiscBenchmarks(AISC_BENCHMARK_CASES);
  const suiteResults: TestSuiteSummary['results'] = [];
  let fullyVerifiedCount = 0;
  let executedCount = 0;

  for (let i = 0; i < benchmarkRuns.length; i++) {
    const run = benchmarkRuns[i];
    const item = AISC_BENCHMARK_CASES[i];

    // Use the single fail-closed result produced by runAiscBenchmarks.
    // Do not re-run the engine here or substitute a reference value.
    const calculatedDCR = run.calculatedDCR;
    const isExecutionValid = Number.isFinite(calculatedDCR) && calculatedDCR > 0;
    const isVerified = run.isVerified && isExecutionValid;
    if (isVerified) {
      fullyVerifiedCount++;
    }
    if (isExecutionValid) {
      executedCount++;
    }

    const calculatedLabel = isExecutionValid ? calculatedDCR.toFixed(3) : 'NO VALID RESULT';
    const evidence = `Benchmark=${run.benchmarkDCR.toFixed(3)}, Calc=${calculatedLabel}, Dev=${run.deviationPercent.toFixed(2)}%, FailureMode=${run.governingLimitState || 'UNAVAILABLE'}`;

    suiteResults.push({
      id: item.id,
      description: `[${item.exampleId}] ${item.name}`,
      passed: isVerified,
      isVerified,
      evidence
    });

    console.log(`  [${isVerified ? 'VERIFIED' : 'PROVISIONAL_CALIBRATION'}] ${item.exampleId} (${item.connectionCategory}): ${evidence}`);
  }

  const provisionalCount = benchmarkRuns.length - fullyVerifiedCount;
  console.log(`\n  Verified within strict <=2.5% tolerance: ${fullyVerifiedCount} / ${benchmarkRuns.length}`);
  console.log(`  Provisional execution (in analytical calibration): ${provisionalCount} / ${benchmarkRuns.length}`);

  return {
    name: 'AISC Benchmark Tests',
    total: benchmarkRuns.length,
    passed: fullyVerifiedCount,
    calibrated: provisionalCount,
    failed: benchmarkRuns.length - fullyVerifiedCount,
    warnings: provisionalCount,
    results: suiteResults
  };
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('benchmarkRunner')) {
  const summary = runBenchmarkTests();
  console.log(`\nResults: ${summary.passed} / ${summary.total} verified.`);
}
