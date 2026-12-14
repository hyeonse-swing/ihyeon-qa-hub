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

  assert.equal(CONTRACT_PRESETS.length, 3);
  const belPreset = CONTRACT_PRESETS.find((p) => p.id === 'bel-export')!;
  const pairPreset = CONTRACT_PRESETS.find((p) => p.id === 'flow-qa-pair')!;
  const invalidPreset = CONTRACT_PRESETS.find((p) => p.id === 'invalid-sample')!;

  assert.equal(validateContractJson(belPreset.primaryJson, 'en').valid, true);
  assert.equal(
    validateContractPair(pairPreset.primaryJson, pairPreset.secondaryJson ?? '', 'en').valid,
    true,
  );
  const invalidRes = validateContractJson(invalidPreset.primaryJson, 'en');
  assert.equal(invalidRes.valid, false);
  assert.ok(invalidRes.errors.length >= 3);
});
