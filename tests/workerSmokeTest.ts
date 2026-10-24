/**
 * tests/workerSmokeTest.ts
 *
 * Cloudflare Workers Runtime Smoke Test:
 * Tests the worker entry point (src/worker.ts) using the Fetch API standard,
 * verifying request handling, CORS, database queries via env bindings, and error handling.
 */

import worker, { Env } from '../src/worker';

export async function runWorkerSmokeTest(): Promise<{ passed: boolean; message: string; details: any[] }> {
  console.log('\n================================================================');
  console.log('RUNNING: Cloudflare Workers Runtime Smoke Test');
  console.log('================================================================');

  const testEnv: Env = {
    DATABASE_URL: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_kJcYlwp14ICK@ep-lively-lab-b2ybvljk-pooler.c-6.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
    ENVIRONMENT: 'test',
    ALLOWED_ORIGINS: 'https://xvira.pro,http://localhost:3000',
    ASSETS: {
      fetch: async (req: Request) => new Response('Mock SPA index.html', { status: 200, headers: { 'Content-Type': 'text/html' } })
    }
  };

  const dummyCtx = {
    waitUntil: (p: Promise<any>) => {},
    passThroughOnException: () => {}
  };

  const checks: { name: string; passed: boolean; evidence: string }[] = [];

  // Check 1: CORS Preflight
  {
    const req = new Request('https://xvira.pro/api/projects', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://xvira.pro',
        'Access-Control-Request-Method': 'POST'
      }
    });
    const res = await worker.fetch(req, testEnv, dummyCtx);
    const corsPassed = res.status === 204 && res.headers.get('Access-Control-Allow-Origin') === 'https://xvira.pro';
    checks.push({
      name: '1. OPTIONS CORS Preflight',
      passed: corsPassed,
      evidence: `Status=${res.status}, AllowOrigin=${res.headers.get('Access-Control-Allow-Origin')}`
    });
  }

  // Check 2: Unauthorized API access
  {
    const req = new Request('https://xvira.pro/api/projects', {
      method: 'GET',
      headers: { 'Origin': 'https://xvira.pro' }
    });
    const res = await worker.fetch(req, testEnv, dummyCtx);
    const unauthPassed = res.status === 401;
    checks.push({
      name: '2. Unauthenticated GET /api/projects Rejection',
      passed: unauthPassed,
      evidence: `Status=${res.status}`
    });
  }

  // Check 3: Invalid Verification Hash validation
  {
    const req = new Request('https://xvira.pro/api/verify?hash=MALICIOUS_INJECTION', {
      method: 'GET'
    });
    const res = await worker.fetch(req, testEnv, dummyCtx);
    const invalidHashPassed = res.status === 400 || res.status === 404;
    checks.push({
      name: '3. Malformed Verification Hash Guard',
      passed: invalidHashPassed,
      evidence: `Status=${res.status}`
    });
  }

  // Check 4: Authoritative DB Verification Query via Worker
  {
    const req = new Request('https://xvira.pro/api/verify?hash=XVIRA-VERIFIED-2026-NONEXIST', {
      method: 'GET'
    });
    const res = await worker.fetch(req, testEnv, dummyCtx);
    const json = await res.json().catch(() => ({}));
    const notFoundPassed = res.status === 404 && json.status === 'NOT_FOUND';
    checks.push({
      name: '4. Non-Existent Verification Record DB Query',
      passed: notFoundPassed,
      evidence: `Status=${res.status}, DBStatus=${json.status}`
    });
  }

  // Check 5: SPA Static Asset fallback
  {
    const req = new Request('https://xvira.pro/app', {
      method: 'GET'
    });
    const res = await worker.fetch(req, testEnv, dummyCtx);
    const assetPassed = res.status === 200;
    checks.push({
      name: '5. ASSETS Binding Fallback (SPA)',
      passed: assetPassed,
      evidence: `Status=${res.status}`
    });
  }

  let allPassed = true;
  for (const c of checks) {
    if (!c.passed) allPassed = false;
    console.log(`  [${c.passed ? 'PASS' : 'FAIL'}] ${c.name}`);
    console.log(`    Evidence: ${c.evidence}`);
  }

  if (allPassed) {
    console.log('\nSUCCESS: All Cloudflare Worker Runtime Smoke Tests PASSED.');
  } else {
    console.error('\nFAILED: One or more Cloudflare Worker Runtime Smoke Tests failed.');
  }

  return { passed: allPassed, message: allPassed ? 'All checks passed' : 'Smoke test failures', details: checks };
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.includes('workerSmokeTest')) {
  runWorkerSmokeTest().then(r => {
    process.exit(r.passed ? 0 : 1);
  });
}
