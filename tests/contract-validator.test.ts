import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTRACT_PRESETS,
  DEFAULT_JOURNEY_CLIP_BUDGET_BYTES,
  validateContractJson,
  validateContractPair,
} from '../src/lib/contract-validator.ts';

const VALID_SHA256 = '9c41f7b8e10d4a2b6f3c8e5d1a904f7b2c6e8d013579bdf02468ace13579a73e';

test('validates Browser Error Log v1 export in EN and KO with metadata and BOM safety', () => {
  const payload = JSON.stringify({
    schemaVersion: 1,
    events: [
      {
        project: 'return-desk',
        eventId: 'evt_ret2421_503',
        type: 'network',
        message: 'POST /api/returns/RET-2421/approve failed (503)',
        timestamp: '2026-12-14T01:30:00.000Z',
        page: '/returns/RET-2421',
      },
    ],
  });

  const en = validateContractJson(payload, 'en');
  assert.equal(en.valid, true);
  assert.equal(en.contractKind, 'browser-error-log-export');
  assert.equal(en.packageName, '@ihyeon/browser-error-log-protocol');
  assert.equal(en.metadata.project, 'return-desk');
  assert.equal(en.metadata.eventId, 'evt_ret2421_503');
  assert.equal(en.metadata.eventCount, 1);
  assert.equal(en.errors.length, 0);
  assert.equal(en.warnings.length, 0);
  assert.match(en.nextCommand ?? '', /@ihyeon\/error-to-test analyze/);

  const koWithBom = validateContractJson(`\uFEFF${payload}`, 'ko');
  assert.equal(koWithBom.valid, true);
  assert.equal(koWithBom.warnings.some((w) => w.code === 'UTF8_BOM_STRIPPED'), true);
  assert.match(koWithBom.summary, /검증 통과/);
});

test('flags invalid Browser Error Log v1 export fields and sensitive data warnings', () => {
  const payload = JSON.stringify({
    schemaVersion: '1',
    events: [
      {
        project: '',
        eventId: 'evt_1',
        type: 'weird-custom-type',
        message: 'Boom',
        timestamp: 'not-a-date',
        page: '/checkout',
        cookies: 'session=abc',
      },
    ],
  });

  const res = validateContractJson(payload, 'en');
  assert.equal(res.valid, false);
  assert.equal(res.contractKind, 'browser-error-log-export');
  const codes = new Set(res.errors.map((e) => e.code));
  assert.ok(codes.has('SCHEMA_VERSION_TYPE'));
  assert.ok(codes.has('MISSING_PROJECT'));
  assert.ok(codes.has('INVALID_TIMESTAMP'));
  const warnCodes = new Set(res.warnings.map((w) => w.code));
  assert.ok(warnCodes.has('UNKNOWN_EVENT_TYPE'));
  assert.ok(warnCodes.has('SENSITIVE_FIELDS_PRESENT'));
  assert.equal(res.nextCommand, null);
});

test('validates Error to Test profile-1 and warns on review-gate gaps', () => {
  const validProfile = JSON.stringify({
    schemaVersion: 'error-to-test/profile-1',
    name: 'Return Desk profile',
    scenarios: [
      {
        id: 'ret-2421-approve',
        match: { pagePath: '/returns/RET-2421', messageIncludes: '503' },
        requirement: 'Approve updates status to Approved',
        expectedSource: 'Return Desk spec',
        setupConfirmed: true,
        steps: [
          { type: 'open', path: '/returns/RET-2421' },
          { type: 'assertText', expected: 'Approved' },
        ],
      },
    ],
  });

  const ok = validateContractJson(validProfile, 'en');
  assert.equal(ok.valid, true);
  assert.equal(ok.contractKind, 'error-to-test-profile');
  assert.equal(ok.metadata.scenarioCount, 1);
  assert.equal(ok.metadata.stepCount, 2);
  assert.equal(ok.warnings.length, 0);
  assert.match(ok.nextCommand ?? '', /--profile profile\.json/);

  const incompleteProfile = JSON.stringify({
    schemaVersion: 'error-to-test/profile-1',
    scenarios: [
      {
        id: 'dup-id',
        match: {},
        steps: [{ type: 'open', path: '/' }],
      },
      {
        id: 'dup-id',
        match: { pagePath: '/' },
        steps: [],
      },
    ],
  });

  const bad = validateContractJson(incompleteProfile, 'ko');
  assert.equal(bad.valid, false);
  const errCodes = new Set(bad.errors.map((e) => e.code));
  assert.ok(errCodes.has('INVALID_SCENARIO_MATCH'));
  assert.ok(errCodes.has('DUPLICATE_SCENARIO_ID'));
  assert.ok(errCodes.has('INVALID_SCENARIO_STEPS'));
  const warnCodes = new Set(bad.warnings.map((w) => w.code));
  assert.ok(warnCodes.has('NO_ASSERTION_STEP'));
  assert.ok(warnCodes.has('MISSING_EXPECTED_SOURCE'));
  assert.ok(warnCodes.has('SETUP_NOT_CONFIRMED'));
});

test('validates Flow QA suite-1 contract and detects duplicate or missing fields', () => {
  const suite = JSON.stringify({
    schemaVersion: 'flow-qa/suite-1',
    id: 'checkout-suite',
    cases: [
      {
        id: 'TC-001',
        steps: [
          { type: 'open', path: '/checkout' },
          { type: 'assertText', expected: 'Confirmed' },
        ],
      },
    ],
  });

  const ok = validateContractJson(suite, 'en');
  assert.equal(ok.valid, true);
  assert.equal(ok.contractKind, 'flow-qa-suite');
  assert.equal(ok.metadata.suiteId, 'checkout-suite');
  assert.equal(ok.metadata.caseCount, 1);
  assert.deepEqual(ok.metadata.caseIds, ['TC-001']);
  assert.match(ok.nextCommand ?? '', /@ihyeon\/flow-qa validate/);

  const badSuite = JSON.stringify({
    schemaVersion: 'flow-qa/suite-1',
    id: '',
    cases: [
      { id: 'TC-001', steps: [{}] },
      { id: 'TC-001', steps: [] },
    ],
  });
  const bad = validateContractJson(badSuite, 'en');
  assert.equal(bad.valid, false);
  const codes = new Set(bad.errors.map((e) => e.code));
  assert.ok(codes.has('MISSING_SUITE_ID'));
  assert.ok(codes.has('INVALID_SUITE_STEP'));
  assert.ok(codes.has('DUPLICATE_CASE_ID'));
  assert.ok(codes.has('INVALID_CASE_STEPS'));
});

test('validates Flow QA report-1 including 64-hex SHA-256 suiteHash and case statuses', () => {
  const report = JSON.stringify({
    schemaVersion: 'flow-qa/report-1',
    runId: 'run-001',
    suiteHash: VALID_SHA256,
    cases: [
      { id: 'TC-001', status: 'passed' },
      { id: 'TC-002', status: 'failed' },
      { id: 'TC-003', status: 'unrun' },
    ],
  });

  const ok = validateContractJson(report, 'en');
  assert.equal(ok.valid, true);
  assert.equal(ok.contractKind, 'flow-qa-report');
  assert.equal(ok.metadata.runId, 'run-001');
  assert.equal(ok.metadata.suiteHash, VALID_SHA256);
  assert.equal(ok.metadata.passedCount, 1);
  assert.equal(ok.metadata.failedCount, 1);
  assert.equal(ok.metadata.otherStatusCount, 1);
  assert.equal(ok.warnings.some((w) => w.code === 'REPORT_HAS_FAILURES'), true);
  assert.equal(ok.warnings.some((w) => w.code === 'REPORT_HAS_UNRUN_CASES'), true);
  assert.match(ok.nextCommand ?? '', /@ihyeon\/demo-video replay .*--case TC-001/);

  const badHashReport = JSON.stringify({
    schemaVersion: 'flow-qa/report-1',
    runId: 'run-002',
    suiteHash: VALID_SHA256.toUpperCase(),
    cases: [{ id: 'TC-001', status: 'unknown-status' }],
  });
  const bad = validateContractJson(badHashReport, 'en');
  assert.equal(bad.valid, false);
  const codes = new Set(bad.errors.map((e) => e.code));
  assert.ok(codes.has('INVALID_SUITE_HASH'));
  assert.ok(codes.has('INVALID_CASE_STATUS'));
});

test('validates Flow QA journey-report-1 including embedded clip budget checks', () => {
  const okJourney = JSON.stringify({
    schemaVersion: 'flow-qa/journey-report-1',
    journeyId: 'journey-web-to-mobile',
    steps: [
      {
        id: 'web-create-return',
        target: 'web-admin',
        status: 'passed',
        clip: {
          mimeType: 'video/mp4',
          bytes: 2 * 1024 * 1024,
        },
      },
      {
        id: 'mobile-verify-receipt',
        target: 'ios-sim',
        status: 'passed',
        clip: {
          mimeType: 'video/mp4',
          base64: 'AAAA'.repeat(100), // 300 bytes
        },
      },
    ],
  });

  const ok = validateContractJson(okJourney, 'en');
  assert.equal(ok.valid, true);
  assert.equal(ok.contractKind, 'flow-qa-journey-report');
  assert.equal(ok.metadata.journeyId, 'journey-web-to-mobile');
  assert.deepEqual(ok.metadata.targets, ['web-admin', 'ios-sim']);
  assert.equal(ok.metadata.embeddedClipCount, 2);
  assert.equal(ok.metadata.embeddedClipBytes, 2 * 1024 * 1024 + 300);
  assert.equal(ok.metadata.clipBudgetBytes, DEFAULT_JOURNEY_CLIP_BUDGET_BYTES);
  assert.match(ok.nextCommand ?? '', /@ihyeon\/demo-video replay/);

  const nearBudget = JSON.stringify({
    schemaVersion: 'flow-qa/journey-report-1',
    journeyId: 'journey-near',
    clipBudgetBytes: 1000,
    steps: [
      {
        id: 'step-1',
        target: 'web',
        status: 'passed',
        clip: { mimeType: 'video/mp4', bytes: 850 },
      },
    ],
  });
  const near = validateContractJson(nearBudget, 'ko');
  assert.equal(near.valid, true);
  assert.equal(near.warnings.some((w) => w.code === 'CLIP_BUDGET_NEAR_LIMIT'), true);

  const overBudget = JSON.stringify({
    schemaVersion: 'flow-qa/journey-report-1',
    journeyId: 'journey-over',
    clipBudgetBytes: 1024,
    steps: [
      {
        id: 'step-1',
        target: 'web',
        status: 'passed',
        clip: { mimeType: 'image/png', bytes: 700 },
      },
      {
        id: 'step-2',
        target: 'mobile',
        status: 'passed',
        clip: { mimeType: 'video/mp4', bytes: 600 },
      },
    ],
  });
  const over = validateContractJson(overBudget, 'en');
  assert.equal(over.valid, false);
  assert.equal(over.errors.some((e) => e.code === 'CLIP_BUDGET_EXCEEDED'), true);
  assert.equal(over.warnings.some((w) => w.code === 'UNEXPECTED_CLIP_MIME'), true);
});

test('cross-contract pair check validates suite.json + qa-report.json in either order and catches mismatches', () => {
  const suite = JSON.stringify({
    schemaVersion: 'flow-qa/suite-1',
    id: 'suite-a',
    cases: [
      { id: 'TC-1', steps: [{ type: 'open', path: '/' }, { type: 'assertText', expected: 'OK' }] },
      { id: 'TC-2', steps: [{ type: 'open', path: '/2' }, { type: 'assertText', expected: 'OK' }] },
    ],
  });
  const matchingReport = JSON.stringify({
    schemaVersion: 'flow-qa/report-1',
    runId: 'run-1',
    suiteId: 'suite-a',
    suiteHash: VALID_SHA256,
    cases: [
      { id: 'TC-1', status: 'passed' },
      { id: 'TC-2', status: 'passed' },
    ],
  });

  // Reverse order (report first, suite second) must work identically
  const okPair = validateContractPair(matchingReport, suite, 'en');
  assert.equal(okPair.valid, true);
  assert.equal(okPair.pairKind, 'suite-and-report');
  assert.deepEqual(okPair.matchedIds.sort(), ['TC-1', 'TC-2']);
  assert.match(okPair.nextCommand ?? '', /demo-video replay/);

  const mismatchedReport = JSON.stringify({
    schemaVersion: 'flow-qa/report-1',
    runId: 'run-2',
    suiteId: 'suite-other',
    suiteHash: VALID_SHA256,
    cases: [
      { id: 'TC-1', status: 'passed' },
      { id: 'TC-999', status: 'passed' },
    ],
  });

  const badPair = validateContractPair(suite, mismatchedReport, 'ko');
  assert.equal(badPair.valid, false);
  const codes = new Set(badPair.errors.map((e) => e.code));
  assert.ok(codes.has('PAIR_CASE_MISSING_IN_REPORT'));
  assert.ok(codes.has('PAIR_ORPHAN_REPORT_CASE'));
  assert.ok(codes.has('PAIR_SUITE_ID_MISMATCH'));
});

test('cross-contract pair check validates errors.json + { project, eventId } reference lookup', () => {
  const exportJson = JSON.stringify({
    schemaVersion: 1,
    events: [
      {
        project: 'return-desk',
        eventId: 'evt_ret2421_503',
        type: 'network',
        message: '503 error',
        timestamp: '2026-12-14T01:30:00.000Z',
        page: '/returns/RET-2421',
      },
    ],
  });

  const matchingRef = JSON.stringify({ project: 'return-desk', eventId: 'evt_ret2421_503' });
  const ok = validateContractPair(exportJson, matchingRef, 'en');
  assert.equal(ok.valid, true);
  assert.equal(ok.pairKind, 'export-and-reference');
  assert.deepEqual(ok.matchedIds, ['return-desk/evt_ret2421_503']);
  assert.match(ok.nextCommand ?? '', /error-to-test trace/);

  const wrongProjectRef = JSON.stringify({ project: 'other-app', eventId: 'evt_ret2421_503' });
  const projectMismatch = validateContractPair(exportJson, wrongProjectRef, 'en');
  assert.equal(projectMismatch.valid, false);
  assert.equal(projectMismatch.errors[0]?.code, 'PAIR_PROJECT_MISMATCH');

  const missingRef = JSON.stringify({ project: 'return-desk', eventId: 'evt_missing' });
  const notFound = validateContractPair(exportJson, missingRef, 'ko');
  assert.equal(notFound.valid, false);
  assert.equal(notFound.errors[0]?.code, 'PAIR_EVENT_NOT_FOUND');
});

test('cross-contract pair check validates errors.json + error-to-test profile-1 matching', () => {
  const exportJson = JSON.stringify({
    schemaVersion: 1,
    events: [
      {
        project: 'return-desk',
        eventId: 'evt_ret2421_503',
        type: 'network',
        message: 'POST /api/returns/RET-2421/approve failed (503)',
        timestamp: '2026-12-14T01:30:00.000Z',
        page: '/returns/RET-2421',
      },
    ],
  });
  const matchingProfile = JSON.stringify({
    schemaVersion: 'error-to-test/profile-1',
    scenarios: [
      {
        id: 'approve-503',
        match: { pagePath: '/returns/RET-2421', messageIncludes: '503' },
        requirement: 'Approve works',
        expectedSource: 'Spec',
        setupConfirmed: true,
        steps: [{ type: 'assertText', expected: 'Approved' }],
      },
    ],
  });

  const ok = validateContractPair(exportJson, matchingProfile, 'en');
  assert.equal(ok.valid, true);
  assert.equal(ok.pairKind, 'export-and-profile');
  assert.deepEqual(ok.matchedIds, ['approve-503']);

  const nonMatchingProfile = JSON.stringify({
    schemaVersion: 'error-to-test/profile-1',
    scenarios: [
      {
        id: 'unrelated',
        match: { pagePath: '/billing' },
        requirement: 'Billing works',
        expectedSource: 'Spec',
        setupConfirmed: true,
        steps: [{ type: 'assertText', expected: 'Paid' }],
      },
    ],
  });

  const miss = validateContractPair(exportJson, nonMatchingProfile, 'en');
  assert.equal(miss.valid, false);
  assert.equal(miss.errors.some((e) => e.code === 'PAIR_ZERO_PROFILE_MATCHES'), true);
});

test('handles malformed JSON, non-object roots, unknown schemas, unsupported pairs, and built-in presets', () => {
  assert.equal(validateContractJson('   ', 'en').errors[0]?.code, 'EMPTY_INPUT');
  assert.equal(validateContractJson('{ invalid', 'en').errors[0]?.code, 'INVALID_JSON');
  assert.equal(validateContractJson('[1, 2, 3]', 'ko').errors[0]?.code, 'ROOT_NOT_OBJECT');
  assert.equal(
    validateContractJson('{"schemaVersion": "unknown/99"}', 'en').errors[0]?.code,
    'UNKNOWN_SCHEMA',
  );

  const unsupportedPair = validateContractPair(
    JSON.stringify({
      schemaVersion: 'flow-qa/suite-1',
      id: 's1',
      cases: [{ id: 'c1', steps: [{ type: 'assertText' }] }],
    }),
    JSON.stringify({
      schemaVersion: 'flow-qa/suite-1',
      id: 's2',
      cases: [{ id: 'c2', steps: [{ type: 'assertText' }] }],
    }),
    'en',
  );
  assert.equal(unsupportedPair.valid, false);
  assert.equal(unsupportedPair.pairKind, 'unsupported');
  assert.equal(unsupportedPair.errors[0]?.code, 'UNSUPPORTED_PAIR');

  assert.equal(CONTRACT_PRESETS.length, 7);
  const belPreset = CONTRACT_PRESETS.find((p) => p.id === 'bel-export')!;
  const pairPreset = CONTRACT_PRESETS.find((p) => p.id === 'flow-qa-pair')!;
  const perfReportPreset = CONTRACT_PRESETS.find((p) => p.id === 'perf-report')!;
  const perfBudgetPreset = CONTRACT_PRESETS.find((p) => p.id === 'perf-budget')!;
  const perfPairPreset = CONTRACT_PRESETS.find((p) => p.id === 'perf-report-budget-pair')!;
  const webviewPreset = CONTRACT_PRESETS.find((p) => p.id === 'webview-timeline')!;
  const invalidPreset = CONTRACT_PRESETS.find((p) => p.id === 'invalid-sample')!;

  for (const preset of CONTRACT_PRESETS) {
    assert.ok(preset.label.ko.trim().length > 0);
    assert.ok(preset.label.en.trim().length > 0);
    assert.ok(preset.description.ko.trim().length > 0);
    assert.ok(preset.description.en.trim().length > 0);
  }

  assert.equal(validateContractJson(belPreset.primaryJson, 'en').valid, true);
  assert.equal(
    validateContractPair(pairPreset.primaryJson, pairPreset.secondaryJson ?? '', 'en').valid,
    true,
  );
  const perfReportRes = validateContractJson(perfReportPreset.primaryJson, 'en');
  assert.equal(perfReportRes.valid, true);
  assert.equal(perfReportRes.contractKind, 'perf-median/report-1');
  assert.equal(perfReportRes.warnings.length, 0);

  const perfBudgetRes = validateContractJson(perfBudgetPreset.primaryJson, 'ko');
  assert.equal(perfBudgetRes.valid, true);
  assert.equal(perfBudgetRes.contractKind, 'perf-median/budget-1');

  const perfPairRes = validateContractPair(
    perfPairPreset.primaryJson,
    perfPairPreset.secondaryJson ?? '',
    'en',
  );
  assert.equal(perfPairRes.valid, true);
  assert.equal(perfPairRes.pairKind, 'perf-report+budget');

  const webviewRes = validateContractJson(webviewPreset.primaryJson, 'ko');
  assert.equal(webviewRes.valid, true);
  assert.equal(webviewRes.contractKind, 'webview-bridge-mock/timeline-1');
  assert.equal(webviewRes.warnings.length, 0);

  const invalidRes = validateContractJson(invalidPreset.primaryJson, 'en');
  assert.equal(invalidRes.valid, false);
  assert.ok(invalidRes.errors.length >= 3);
});

function makePerfReport(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 'perf-median/report-1',
    toolVersion: '0.1.2',
    measuredAt: '2026-12-18T03:00:00.000Z',
    url: 'http://127.0.0.1:4173/',
    path: '/',
    preset: 'desktop',
    runsRequested: 3,
    warmupRuns: 1,
    environment: {
      preset: 'desktop',
      path: '/',
      fingerprint: VALID_SHA256,
    },
    runs: [{ index: 1 }, { index: 2 }, { index: 3 }],
    summary: {
      scores: {
        performance: { count: 3, median: 94 },
        accessibility: { count: 3, median: 98 },
      },
      vitals: {
        fcpMs: { count: 3, median: 500 },
        lcpMs: { count: 3, median: 1100 },
        tbtMs: { count: 3, median: 40 },
        cls: { count: 3, median: 0.01 },
        speedIndexMs: { count: 3, median: 850 },
      },
      transferBytes: {
        total: { count: 3, median: 204800 }, // 200 KB
        script: { count: 3, median: 61440 }, // 60 KB
      },
    },
    ...overrides,
  };
}

test('validates perf-median/report-1 in EN and KO, warns on low run counts, and rejects invalid reports', () => {
  const validEn = validateContractJson(JSON.stringify(makePerfReport()), 'en');
  assert.equal(validEn.valid, true);
  assert.equal(validEn.contractKind, 'perf-median/report-1');
  assert.equal(validEn.packageName, '@ihyeon/perf-median');
  assert.equal(validEn.metadata.perfPreset, 'desktop');
  assert.equal(validEn.metadata.perfPath, '/');
  assert.equal(validEn.metadata.envFingerprint, VALID_SHA256);
  assert.equal(validEn.metadata.runCount, 3);
  assert.equal(validEn.metadata.perfScoreMedian, 94);
  assert.equal(validEn.metadata.lcpMedianMs, 1100);
  assert.equal(validEn.metadata.totalTransferBytes, 204800);
  assert.equal(validEn.warnings.length, 0);
  assert.match(validEn.nextCommand ?? '', /@ihyeon\/perf-median compare/);

  const lowRunsKo = validateContractJson(
    JSON.stringify(makePerfReport({ runs: [{ index: 1 }, { index: 2 }] })),
    'ko',
  );
  assert.equal(lowRunsKo.valid, true);
  assert.equal(lowRunsKo.warnings.some((w) => w.code === 'LOW_RUN_COUNT'), true);
  assert.match(lowRunsKo.summary, /검증 통과/);

  const invalidReport = validateContractJson(
    JSON.stringify({
      schemaVersion: 'perf-median/report-1',
      runs: [],
      environment: {
        preset: 'tablet',
        path: '',
        fingerprint: '',
      },
      summary: {
        scores: { performance: { median: 120 } },
        vitals: {
          fcpMs: { median: -1 },
          lcpMs: { median: 'fast' },
          tbtMs: {},
          cls: { median: -0.02 },
          speedIndexMs: { median: null },
        },
        transferBytes: {
          total: { median: -50 },
          script: { median: 'large' },
        },
      },
    }),
    'en',
  );
  assert.equal(invalidReport.valid, false);
  assert.equal(invalidReport.contractKind, 'perf-median/report-1');
  const errCodes = new Set(invalidReport.errors.map((e) => e.code));
  assert.ok(errCodes.has('PERF_RUNS_REQUIRED'));
  assert.ok(errCodes.has('INVALID_PERF_PRESET'));
  assert.ok(errCodes.has('MISSING_PERF_PATH'));
  assert.ok(errCodes.has('MISSING_ENV_FINGERPRINT'));
  assert.ok(errCodes.has('INVALID_PERF_SCORE_MEDIAN'));
  assert.ok(errCodes.has('INVALID_PERF_VITAL_MEDIAN'));
  assert.ok(errCodes.has('INVALID_PERF_TRANSFER_MEDIAN'));
  assert.equal(invalidReport.nextCommand, null);
});

test('validates perf-median/budget-1 in EN and KO, warns on empty budget, and rejects invalid thresholds', () => {
  const validBudget = JSON.stringify({
    schemaVersion: 'perf-median/budget-1',
    minPerformanceScore: 90,
    maxLcpMs: 1800,
    maxFcpMs: 1000,
    maxTbtMs: 150,
    maxCls: 0.05,
    maxSpeedIndexMs: 1600,
    maxTotalBytes: 300000,
    maxScriptBytes: 100000,
    maxTotalTransferKB: 300,
    maxScriptTransferKB: 100,
    maxLcpRegressionMs: 200,
    maxScoreDrop: 5,
  });
  const okEn = validateContractJson(validBudget, 'en');
  assert.equal(okEn.valid, true);
  assert.equal(okEn.contractKind, 'perf-median/budget-1');
  assert.equal(okEn.packageName, '@ihyeon/perf-median');
  assert.equal(okEn.metadata.thresholdCount, 12);
  assert.equal(okEn.warnings.length, 0);
  assert.match(okEn.nextCommand ?? '', /--budget/);

  const emptyKo = validateContractJson(
    JSON.stringify({ schemaVersion: 'perf-median/budget-1' }),
    'ko',
  );
  assert.equal(emptyKo.valid, true);
  assert.equal(emptyKo.warnings.some((w) => w.code === 'EMPTY_BUDGET_THRESHOLDS'), true);
  assert.match(emptyKo.summary, /검증 통과/);

  const invalidBudgetKo = validateContractJson(
    JSON.stringify({
      schemaVersion: 'perf-median/budget-1',
      minPerformanceScore: 105,
      maxLcpMs: -50,
      maxTotalBytes: '200000',
      maxScoreDrop: -2,
      maxCustomMetricMs: -1,
    }),
    'ko',
  );
  assert.equal(invalidBudgetKo.valid, false);
  assert.equal(invalidBudgetKo.errors.length, 5);
  assert.ok(invalidBudgetKo.errors.every((e) => e.code === 'INVALID_BUDGET_THRESHOLD'));
  assert.match(invalidBudgetKo.summary, /오류가 발견/);
});

test('validates webview-bridge-mock/timeline-1 in EN and KO, warns on errors/evictions, and rejects invalid entries', () => {
  const cleanTimeline = JSON.stringify({
    schemaVersion: 'webview-bridge-mock/timeline-1',
    activeScenario: 'checkout-flow',
    maxTimelineEntries: 100,
    totalRecorded: 3,
    evictedCount: 0,
    entries: [
      {
        seq: 1,
        adapter: 'ios-webkit',
        channel: 'requestPayment',
        direction: 'web->native',
        status: 'ok',
        timestamp: '2026-12-18T03:00:00.000Z',
      },
      {
        seq: 2,
        adapter: 'android-interface',
        channel: 'getDeviceInfo',
        direction: 'web->native',
      },
      {
        seq: 3,
        adapter: 'rn-webview',
        channel: 'onAuthResult',
        direction: 'native->web',
      },
    ],
  });

  const okEn = validateContractJson(cleanTimeline, 'en');
  assert.equal(okEn.valid, true);
  assert.equal(okEn.contractKind, 'webview-bridge-mock/timeline-1');
  assert.equal(okEn.packageName, '@ihyeon/webview-bridge-mock');
  assert.equal(okEn.metadata.entryCount, 3);
  assert.equal(okEn.metadata.activeScenario, 'checkout-flow');
  assert.equal(okEn.metadata.evictedCount, 0);
  assert.deepEqual(okEn.metadata.adapters, ['ios-webkit', 'android-interface', 'rn-webview']);
  assert.equal(okEn.warnings.length, 0);

  const warnedKo = validateContractJson(
    JSON.stringify({
      schemaVersion: 'webview-bridge-mock/timeline-1',
      maxTimelineEntries: 50,
      totalRecorded: 55,
      evictedCount: 5,
      entries: [
        {
          seq: 51,
          adapter: 'ios-webkit',
          channel: 'requestPayment',
          direction: 'web->native',
          status: 'error',
          error: 'User cancelled payment',
        },
        {
          seq: 52,
          adapter: 'native-reply',
          channel: 'native:paymentResult',
          direction: 'native->web',
          status: 'ok',
        },
      ],
    }),
    'ko',
  );
  assert.equal(warnedKo.valid, true);
  assert.equal(warnedKo.metadata.errorEntryCount, 1);
  assert.equal(warnedKo.warnings.some((w) => w.code === 'TIMELINE_ENTRIES_EVICTED'), true);
  assert.equal(warnedKo.warnings.some((w) => w.code === 'TIMELINE_ENTRY_ERROR'), true);
  assert.match(warnedKo.summary, /검증 통과/);

  const badTimeline = validateContractJson(
    JSON.stringify({
      schemaVersion: 'webview-bridge-mock/timeline-1',
      maxTimelineEntries: 0,
      totalRecorded: -1,
      evictedCount: -3,
      entries: [
        {
          seq: -1,
          adapter: 'flutter-channel',
          channel: '',
          direction: 'sideways',
          status: 'pending',
          timestamp: 'bad-ts',
        },
        {
          seq: 2,
          adapter: 'native-reply',
          channel: 'requestPayment',
          direction: 'web->native',
        },
      ],
    }),
    'en',
  );
  assert.equal(badTimeline.valid, false);
  const codes = new Set(badTimeline.errors.map((e) => e.code));
  assert.ok(codes.has('INVALID_MAX_TIMELINE_ENTRIES'));
  assert.ok(codes.has('INVALID_TOTAL_RECORDED'));
  assert.ok(codes.has('INVALID_EVICTED_COUNT'));
  assert.ok(codes.has('INVALID_ENTRY_SEQ'));
  assert.ok(codes.has('INVALID_BRIDGE_ADAPTER'));
  assert.ok(codes.has('MISSING_ENTRY_CHANNEL'));
  assert.ok(codes.has('INVALID_ENTRY_DIRECTION'));
  assert.ok(codes.has('INVALID_ENTRY_STATUS'));
  assert.ok(codes.has('INVALID_ENTRY_TIMESTAMP'));
});

test('cross-contract pair check perf-report+budget evaluates thresholds in either order with KO & EN diagnostics', () => {
  const reportJson = JSON.stringify(makePerfReport());
  const passingBudgetJson = JSON.stringify({
    schemaVersion: 'perf-median/budget-1',
    minPerformanceScore: 90,
    maxFcpMs: 800,
    maxLcpMs: 1500,
    maxTbtMs: 100,
    maxCls: 0.05,
    maxSpeedIndexMs: 1200,
    maxTotalBytes: 250000,
    maxScriptBytes: 80000,
    maxTotalTransferKB: 250,
    maxScriptTransferKB: 80,
    maxLcpRegressionMs: 200,
  });

  // Order 1: report + budget (EN)
  const passOrder1 = validateContractPair(reportJson, passingBudgetJson, 'en');
  assert.equal(passOrder1.valid, true);
  assert.equal(passOrder1.pairKind, 'perf-report+budget');
  assert.equal(passOrder1.errors.length, 0);
  assert.ok(passOrder1.matchedIds.includes('minPerformanceScore'));
  assert.ok(passOrder1.matchedIds.includes('maxLcpMs'));
  assert.ok(passOrder1.matchedIds.includes('maxTotalBytes'));
  assert.ok(passOrder1.matchedIds.includes('maxScriptBytes'));
  assert.ok(passOrder1.matchedIds.includes('maxTotalTransferKB'));
  assert.equal(
    passOrder1.warnings.some((w) => w.code === 'PAIR_DELTA_THRESHOLDS_SKIPPED'),
    true,
  );
  assert.match(passOrder1.nextCommand ?? '', /@ihyeon\/perf-median compare/);

  // Order 2: budget + report (KO)
  const passOrder2 = validateContractPair(passingBudgetJson, reportJson, 'ko');
  assert.equal(passOrder2.valid, true);
  assert.equal(passOrder2.pairKind, 'perf-report+budget');
  assert.match(passOrder2.summary, /예산 검증 통과/);

  // Failing budget in both orders & locales
  const strictBudgetJson = JSON.stringify({
    schemaVersion: 'perf-median/budget-1',
    minPerformanceScore: 98,
    maxFcpMs: 400,
    maxLcpMs: 900,
    maxTbtMs: 20,
    maxCls: 0.005,
    maxSpeedIndexMs: 700,
    maxTotalBytes: 150000,
    maxScriptBytes: 50000,
  });

  const failEn = validateContractPair(reportJson, strictBudgetJson, 'en');
  assert.equal(failEn.valid, false);
  assert.equal(failEn.pairKind, 'perf-report+budget');
  assert.equal(failEn.errors.length, 8);
  assert.ok(failEn.errors.every((e) => e.code === 'PAIR_BUDGET_VIOLATION'));
  assert.equal(failEn.nextCommand, null);

  const failKoReversed = validateContractPair(strictBudgetJson, reportJson, 'ko');
  assert.equal(failKoReversed.valid, false);
  assert.equal(failKoReversed.pairKind, 'perf-report+budget');
  assert.equal(failKoReversed.errors.length, 8);
  assert.match(failKoReversed.summary, /예산 검증 실패/);
  assert.ok(failKoReversed.errors.some((e) => e.path === 'budget.json$.minPerformanceScore'));
  assert.ok(failKoReversed.errors.some((e) => e.path === 'budget.json$.maxTotalBytes'));
  assert.ok(failKoReversed.errors.some((e) => e.path === 'budget.json$.maxScriptBytes'));
});
