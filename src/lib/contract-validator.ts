import type { Locale } from '../data/ecosystem.ts';

export type ContractKind =
  | 'browser-error-log-export'
  | 'error-to-test-profile'
  | 'flow-qa-suite'
  | 'flow-qa-report'
  | 'flow-qa-journey-report'
  | 'error-event-reference'
  | 'perf-median/report-1'
  | 'perf-median/budget-1'
  | 'webview-bridge-mock/timeline-1'
  | 'a11y-gate/report-1'
  | 'a11y-gate/baseline-1'
  | 'unknown';

export type PairCheckKind =
  | 'suite-and-report'
  | 'export-and-reference'
  | 'export-and-profile'
  | 'perf-report+budget'
  | 'a11y-report+baseline'
  | 'unsupported';

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
}

export interface ContractMetadata {
  schemaVersion?: string;
  project?: string;
  projects?: string[];
  eventId?: string;
  eventIds?: string[];
  eventCount?: number;
  profileName?: string;
  scenarioCount?: number;
  scenarioIds?: string[];
  suiteId?: string;
  runId?: string;
  suiteHash?: string;
  journeyId?: string;
  caseCount?: number;
  caseIds?: string[];
  passedCount?: number;
  failedCount?: number;
  otherStatusCount?: number;
  stepCount?: number;
  targets?: string[];
  embeddedClipCount?: number;
  embeddedClipBytes?: number;
  clipBudgetBytes?: number;
  perfPreset?: string;
  perfPath?: string;
  envFingerprint?: string;
  runCount?: number;
  perfScoreMedian?: number;
  lcpMedianMs?: number;
  totalTransferBytes?: number;
  thresholdCount?: number;
  entryCount?: number;
  adapters?: string[];
  activeScenario?: string;
  evictedCount?: number;
  errorEntryCount?: number;
  a11yOrigin?: string;
  a11yRoutes?: string[];
  a11yThemes?: string[];
  a11yViewports?: string[];
  a11yAxeVersion?: string;
  a11yTotalTargets?: number;
  a11yViolationCount?: number;
  a11yCriticalCount?: number;
  a11ySeriousCount?: number;
  a11yBaselineEntries?: number;
  a11yWaiverCount?: number;
  a11yExpiredWaiverCount?: number;
}

export interface ContractValidationResult {
  valid: boolean;
  contractKind: ContractKind;
  contractLabel: string;
  packageName: string | null;
  summary: string;
  metadata: ContractMetadata;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  nextCommand: string | null;
}

export interface PairValidationResult {
  valid: boolean;
  pairKind: PairCheckKind;
  pairLabel: string;
  summary: string;
  primary: ContractValidationResult;
  secondary: ContractValidationResult;
  matchedIds: string[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  nextCommand: string | null;
}

export type SamplePresetId =
  | 'bel-export'
  | 'flow-qa-pair'
  | 'perf-report'
  | 'perf-budget'
  | 'perf-report-budget-pair'
  | 'webview-timeline'
  | 'a11y-report'
  | 'a11y-baseline'
  | 'a11y-report-baseline-pair'
  | 'invalid-sample';

export interface SamplePreset {
  id: SamplePresetId;
  mode: 'single' | 'pair';
  label: { ko: string; en: string };
  description: { ko: string; en: string };
  primaryJson: string;
  secondaryJson?: string;
}

export const DEFAULT_JOURNEY_CLIP_BUDGET_BYTES = 20 * 1024 * 1024; // 20 MiB
const SHA256_HEX_RE = /^[a-f0-9]{64}$/;
const KNOWN_BEL_EVENT_TYPES = new Set([
  'javascript',
  'unhandledrejection',
  'console',
  'network',
  'resource',
  'react',
  'manual',
  'custom',
]);
const VALID_CASE_STATUSES = new Set(['passed', 'failed', 'skipped', 'error', 'blocked', 'unrun']);
const VALID_JOURNEY_STEP_STATUSES = new Set([
  'passed',
  'failed',
  'skipped',
  'error',
  'blocked',
  'unrun',
]);
const VALID_PERF_PRESETS = new Set(['mobile', 'desktop']);
const VALID_BRIDGE_ADAPTERS = new Set(['ios-webkit', 'android-interface', 'rn-webview']);
const VALID_BRIDGE_DIRECTIONS = new Set(['web->native', 'native->web']);
const VALID_BRIDGE_STATUSES = new Set(['ok', 'error']);
const VALID_A11Y_THEMES = new Set(['light', 'dark']);
const VALID_A11Y_IMPACTS = new Set(['minor', 'moderate', 'serious', 'critical', 'unknown']);
const A11Y_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

const BUDGET_SCORE_MIN_KEYS = [
  'minPerformanceScore',
  'minAccessibilityScore',
  'minBestPracticesScore',
] as const;

const BUDGET_SCORE_DROP_KEYS = ['maxPerformanceDrop'] as const;

const BUDGET_NON_NEGATIVE_KEYS = [
  'maxFcpMs',
  'maxLcpMs',
  'maxTbtMs',
  'maxCls',
  'maxSpeedIndexMs',
  'maxTotalTransferKB',
  'maxScriptTransferKB',
  'maxStylesheetTransferKB',
  'maxFontTransferKB',
  'maxImageTransferKB',
  'maxMediaTransferKB',
  'maxFcpDeltaMs',
  'maxLcpDeltaMs',
  'maxTbtDeltaMs',
  'maxClsDelta',
  'maxTotalTransferDeltaKB',
  'maxScriptTransferDeltaKB',
  'maxImageTransferDeltaKB',
] as const;

const BUDGET_DELTA_KEYS = new Set<string>([
  'maxPerformanceDrop',
  'maxFcpDeltaMs',
  'maxLcpDeltaMs',
  'maxTbtDeltaMs',
  'maxClsDelta',
  'maxTotalTransferDeltaKB',
  'maxScriptTransferDeltaKB',
  'maxImageTransferDeltaKB',
]);

const KNOWN_BUDGET_KEYS = new Set<string>([
  ...BUDGET_SCORE_MIN_KEYS,
  ...BUDGET_SCORE_DROP_KEYS,
  ...BUDGET_NON_NEGATIVE_KEYS,
]);

const LEGACY_BUDGET_KEYS = new Map<string, { replacement: string; bytes?: true }>([
  ['maxScoreDrop', { replacement: 'maxPerformanceDrop' }],
  ['maxLcpRegressionMs', { replacement: 'maxLcpDeltaMs' }],
  ['maxTotalBytes', { replacement: 'maxTotalTransferKB', bytes: true }],
  ['maxScriptBytes', { replacement: 'maxScriptTransferKB', bytes: true }],
  ['maxStylesheetBytes', { replacement: 'maxStylesheetTransferKB', bytes: true }],
  ['maxFontBytes', { replacement: 'maxFontTransferKB', bytes: true }],
  ['maxImageBytes', { replacement: 'maxImageTransferKB', bytes: true }],
  ['maxMediaBytes', { replacement: 'maxMediaTransferKB', bytes: true }],
]);

type PlainObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is PlainObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function msg(locale: Locale, ko: string, en: string): string {
  return locale === 'ko' ? ko : en;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function estimateBase64Bytes(input: string): number {
  const commaIdx = input.indexOf(',');
  const payload =
    input.startsWith('data:') && commaIdx !== -1 ? input.slice(commaIdx + 1) : input;
  const cleaned = payload.replace(/\s+/g, '');
  if (!cleaned) return 0;
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
}

function isValidTimestamp(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0;
  }
  if (isNonEmptyString(value)) {
    return !Number.isNaN(Date.parse(value));
  }
  return false;
}

function getContractLabel(kind: ContractKind, locale: Locale): string {
  switch (kind) {
    case 'browser-error-log-export':
      return msg(locale, 'Browser Error Log 내보내기 (v1)', 'Browser Error Log Export (v1)');
    case 'error-to-test-profile':
      return msg(locale, 'Error to Test 프로필 (profile-1)', 'Error to Test Profile (profile-1)');
    case 'flow-qa-suite':
      return msg(locale, 'Flow QA 스위트 (suite-1)', 'Flow QA Suite (suite-1)');
    case 'flow-qa-report':
      return msg(locale, 'Flow QA 실행 보고서 (report-1)', 'Flow QA Report (report-1)');
    case 'flow-qa-journey-report':
      return msg(
        locale,
        'Flow QA 여정 보고서 (journey-report-1)',
        'Flow QA Journey Report (journey-report-1)',
      );
    case 'error-event-reference':
      return msg(locale, '오류 이벤트 참조 ({ project, eventId })', 'Error Event Reference ({ project, eventId })');
    case 'perf-median/report-1':
      return msg(locale, 'Perf Median 측정 보고서 (report-1)', 'Perf Median Report (report-1)');
    case 'perf-median/budget-1':
      return msg(locale, 'Perf Median 성능 예산 (budget-1)', 'Perf Median Budget (budget-1)');
    case 'webview-bridge-mock/timeline-1':
      return msg(
        locale,
        'WebView 브리지 타임라인 (timeline-1)',
        'WebView Bridge Timeline (timeline-1)',
      );
    case 'a11y-gate/report-1':
      return msg(locale, 'A11y Gate 스캔 보고서 (report-1)', 'A11y Gate Scan Report (report-1)');
    case 'a11y-gate/baseline-1':
      return msg(locale, 'A11y Gate 기준선 (baseline-1)', 'A11y Gate Baseline (baseline-1)');
    case 'unknown':
      return msg(locale, '알 수 없는 JSON 계약', 'Unknown JSON Contract');
  }
}

function getPackageName(kind: ContractKind): string | null {
  switch (kind) {
    case 'browser-error-log-export':
    case 'error-event-reference':
      return '@ihyeon/browser-error-log-protocol';
    case 'error-to-test-profile':
      return '@ihyeon/error-to-test';
    case 'flow-qa-suite':
    case 'flow-qa-report':
    case 'flow-qa-journey-report':
      return '@ihyeon/flow-qa';
    case 'perf-median/report-1':
    case 'perf-median/budget-1':
      return '@ihyeon/perf-median';
    case 'webview-bridge-mock/timeline-1':
      return '@ihyeon/webview-bridge-mock';
    case 'a11y-gate/report-1':
    case 'a11y-gate/baseline-1':
      return '@ihyeon/a11y-gate';
    case 'unknown':
      return null;
  }
}

function detectContractKind(data: PlainObject): ContractKind {
  const schemaVersion = data.schemaVersion;
  if (schemaVersion === 1 || schemaVersion === '1') {
    if ('events' in data || isNonEmptyString(data.eventId)) {
      return 'browser-error-log-export';
    }
  }
  if (schemaVersion === 'error-to-test/profile-1') {
    return 'error-to-test-profile';
  }
  if (schemaVersion === 'flow-qa/suite-1') {
    return 'flow-qa-suite';
  }
  if (schemaVersion === 'flow-qa/report-1') {
    return 'flow-qa-report';
  }
  if (schemaVersion === 'flow-qa/journey-report-1') {
    return 'flow-qa-journey-report';
  }
  if (schemaVersion === 'perf-median/report-1') {
    return 'perf-median/report-1';
  }
  if (schemaVersion === 'perf-median/budget-1') {
    return 'perf-median/budget-1';
  }
  if (schemaVersion === 'webview-bridge-mock/timeline-1') {
    return 'webview-bridge-mock/timeline-1';
  }
  if (schemaVersion === 'a11y-gate/report-1') {
    return 'a11y-gate/report-1';
  }
  if (schemaVersion === 'a11y-gate/baseline-1') {
    return 'a11y-gate/baseline-1';
  }
  if (
    schemaVersion === undefined &&
    'project' in data &&
    'eventId' in data &&
    !('events' in data) &&
    !('cases' in data) &&
    !('scenarios' in data)
  ) {
    return 'error-event-reference';
  }
  return 'unknown';
}

function parseJsonSafe(
  raw: string,
  locale: Locale,
): { ok: true; data: PlainObject; hadBom: boolean } | { ok: false; error: ValidationIssue } {
  const hadBom = raw.startsWith('\uFEFF');
  const stripped = hadBom ? raw.slice(1) : raw;
  if (!stripped.trim()) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        path: '$',
        message: msg(locale, 'JSON 입력이 비어 있습니다.', 'JSON input is empty.'),
      },
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripped);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: {
        code: 'INVALID_JSON',
        path: '$',
        message: msg(
          locale,
          `유효한 JSON 형식이 아닙니다: ${detail}`,
          `Invalid JSON syntax: ${detail}`,
        ),
      },
    };
  }
  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: {
        code: 'ROOT_NOT_OBJECT',
        path: '$',
        message: msg(
          locale,
          '최상위 JSON 값은 객체({ ... })여야 합니다.',
          'Root JSON value must be an object ({ ... }).',
        ),
      },
    };
  }
  return { ok: true, data: parsed, hadBom };
}

function validateBrowserErrorLogExport(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: String(data.schemaVersion) };

  if (data.schemaVersion !== 1) {
    errors.push({
      code: 'SCHEMA_VERSION_TYPE',
      path: '$.schemaVersion',
      message: msg(
        locale,
        'schemaVersion은 문자열이 아닌 숫자 1이어야 합니다.',
        'schemaVersion must be the number 1 (not a string).',
      ),
    });
  }

  if (!Array.isArray(data.events)) {
    errors.push({
      code: 'EVENTS_NOT_ARRAY',
      path: '$.events',
      message: msg(
        locale,
        'events 배열이 필요합니다.',
        'An events array is required for a Browser Error Log v1 export.',
      ),
    });
  } else {
    metadata.eventCount = data.events.length;
    if (data.events.length === 0) {
      warnings.push({
        code: 'EMPTY_EVENTS',
        path: '$.events',
        message: msg(
          locale,
          'events 배열이 비어 있습니다. 회귀 분석을 위해 최소 1개 이상의 이벤트가 필요합니다.',
          'events array is empty; at least one event is needed for regression analysis.',
        ),
      });
    }

    const projects = new Set<string>();
    const eventIds: string[] = [];
    const seenPairs = new Set<string>();

    data.events.forEach((entry, index) => {
      const basePath = `$.events[${index}]`;
      if (!isPlainObject(entry)) {
        errors.push({
          code: 'EVENT_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 이벤트는 객체여야 합니다.', 'Each event must be an object.'),
        });
        return;
      }

      const requiredStringFields = ['project', 'eventId', 'type', 'message', 'page'] as const;
      for (const field of requiredStringFields) {
        if (!isNonEmptyString(entry[field])) {
          errors.push({
            code: `MISSING_${field.toUpperCase()}`,
            path: `${basePath}.${field}`,
            message: msg(
              locale,
              `필수 문자열 필드 "${field}"가 비어 있거나 누락되었습니다.`,
              `Required non-empty string field "${field}" is missing.`,
            ),
          });
        }
      }

      if (!isValidTimestamp(entry.timestamp)) {
        errors.push({
          code: 'INVALID_TIMESTAMP',
          path: `${basePath}.timestamp`,
          message: msg(
            locale,
            'timestamp는 유효한 ISO-8601 문자열 또는 양수 epoch 밀리초여야 합니다.',
            'timestamp must be a valid ISO-8601 string or positive epoch milliseconds.',
          ),
        });
      }

      if (isNonEmptyString(entry.type) && !KNOWN_BEL_EVENT_TYPES.has(entry.type)) {
        warnings.push({
          code: 'UNKNOWN_EVENT_TYPE',
          path: `${basePath}.type`,
          message: msg(
            locale,
            `표준 프로토콜 이벤트 타입이 아닙니다("${entry.type}").`,
            `Unrecognized protocol event type "${entry.type}".`,
          ),
        });
      }

      if ('headers' in entry || 'cookies' in entry || 'requestBody' in entry) {
        warnings.push({
          code: 'SENSITIVE_FIELDS_PRESENT',
          path: basePath,
          message: msg(
            locale,
            'headers/cookies/requestBody 필드가 포함되어 있습니다. 민감 정보 유출 여부를 확인하세요.',
            'Event contains headers/cookies/requestBody fields; verify no sensitive data is exposed.',
          ),
        });
      }

      if (isNonEmptyString(entry.project)) {
        projects.add(entry.project);
      }
      if (isNonEmptyString(entry.eventId)) {
        eventIds.push(entry.eventId);
      }
      if (isNonEmptyString(entry.project) && isNonEmptyString(entry.eventId)) {
        const pairKey = `${entry.project}::${entry.eventId}`;
        if (seenPairs.has(pairKey)) {
          warnings.push({
            code: 'DUPLICATE_EVENT_REF',
            path: basePath,
            message: msg(
              locale,
              `중복된 { project, eventId } 참조입니다: ${entry.project} / ${entry.eventId}`,
              `Duplicate { project, eventId } reference: ${entry.project} / ${entry.eventId}`,
            ),
          });
        }
        seenPairs.add(pairKey);
      }
    });

    if (projects.size > 0) {
      metadata.projects = [...projects];
      metadata.project = metadata.projects[0];
    }
    if (eventIds.length > 0) {
      metadata.eventIds = eventIds;
      metadata.eventId = eventIds[0];
    }
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'browser-error-log-export',
    contractLabel: getContractLabel('browser-error-log-export', locale),
    packageName: getPackageName('browser-error-log-export'),
    summary: valid
      ? msg(
          locale,
          `Protocol v1 내보내기 검증 통과 (${metadata.eventCount ?? 0}개 이벤트).`,
          `Valid Protocol v1 export (${metadata.eventCount ?? 0} event${metadata.eventCount === 1 ? '' : 's'}).`,
        )
      : msg(
          locale,
          `Protocol v1 내보내기에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Protocol v1 export.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx @ihyeon/error-to-test analyze --input errors.json --out .qa/analysis'
      : null,
  };
}

function validateErrorToTestProfile(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'error-to-test/profile-1' };

  if (isNonEmptyString(data.name)) {
    metadata.profileName = data.name;
  }

  if (!Array.isArray(data.scenarios) || data.scenarios.length === 0) {
    errors.push({
      code: 'SCENARIOS_REQUIRED',
      path: '$.scenarios',
      message: msg(
        locale,
        'scenarios는 1개 이상의 시나리오를 담은 배열이어야 합니다.',
        'scenarios must be a non-empty array.',
      ),
    });
  } else {
    const scenarioIds: string[] = [];
    const seenIds = new Set<string>();
    let totalSteps = 0;

    data.scenarios.forEach((scenario, index) => {
      const basePath = `$.scenarios[${index}]`;
      if (!isPlainObject(scenario)) {
        errors.push({
          code: 'SCENARIO_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 시나리오는 객체여야 합니다.', 'Each scenario must be an object.'),
        });
        return;
      }

      if (!isNonEmptyString(scenario.id)) {
        errors.push({
          code: 'MISSING_SCENARIO_ID',
          path: `${basePath}.id`,
          message: msg(
            locale,
            '시나리오 id(비어 있지 않은 문자열)가 필요합니다.',
            'Scenario id (non-empty string) is required.',
          ),
        });
      } else {
        if (seenIds.has(scenario.id)) {
          errors.push({
            code: 'DUPLICATE_SCENARIO_ID',
            path: `${basePath}.id`,
            message: msg(
              locale,
              `중복된 시나리오 id입니다: "${scenario.id}"`,
              `Duplicate scenario id: "${scenario.id}".`,
            ),
          });
        }
        seenIds.add(scenario.id);
        scenarioIds.push(scenario.id);
      }

      if (!isPlainObject(scenario.match) || Object.keys(scenario.match).length === 0) {
        errors.push({
          code: 'INVALID_SCENARIO_MATCH',
          path: `${basePath}.match`,
          message: msg(
            locale,
            'match는 최소 1개 이상의 조건(pagePath, messageIncludes 등)을 포함한 객체여야 합니다.',
            'match must be a non-empty object (e.g. pagePath, messageIncludes).',
          ),
        });
      }

      if (!Array.isArray(scenario.steps) || scenario.steps.length === 0) {
        errors.push({
          code: 'INVALID_SCENARIO_STEPS',
          path: `${basePath}.steps`,
          message: msg(
            locale,
            'steps는 최소 1개 이상의 단계를 담은 배열이어야 합니다.',
            'steps must be a non-empty array.',
          ),
        });
      } else {
        totalSteps += scenario.steps.length;
        let hasAssertion = false;
        scenario.steps.forEach((step, stepIdx) => {
          const stepPath = `${basePath}.steps[${stepIdx}]`;
          if (!isPlainObject(step) || !isNonEmptyString(step.type)) {
            errors.push({
              code: 'INVALID_STEP',
              path: stepPath,
              message: msg(
                locale,
                '각 단계는 비어 있지 않은 문자열 type을 가진 객체여야 합니다.',
                'Each step must be an object with a non-empty string "type".',
              ),
            });
            return;
          }
          if (/assert|expect|check/i.test(step.type)) {
            hasAssertion = true;
          }
        });
        if (!hasAssertion) {
          warnings.push({
            code: 'NO_ASSERTION_STEP',
            path: `${basePath}.steps`,
            message: msg(
              locale,
              'assertion 단계가 감지되지 않았습니다. 회귀 검출을 위해 명시적 assert 단계를 추가하세요.',
              'No assertion step detected; add an explicit assert step to detect regressions.',
            ),
          });
        }
      }

      if (!isNonEmptyString(scenario.requirement) || !isNonEmptyString(scenario.expectedSource)) {
        warnings.push({
          code: 'MISSING_EXPECTED_SOURCE',
          path: basePath,
          message: msg(
            locale,
            'requirement 또는 expectedSource가 비어 있어 사람 검토 게이트에서 차단될 수 있습니다.',
            'Missing requirement or expectedSource; candidate may remain blocked at the review gate.',
          ),
        });
      }

      if (scenario.setupConfirmed !== true) {
        warnings.push({
          code: 'SETUP_NOT_CONFIRMED',
          path: `${basePath}.setupConfirmed`,
          message: msg(
            locale,
            'setupConfirmed가 true가 아닙니다. 실행 전 사전 조건 확인이 필요할 수 있습니다.',
            'setupConfirmed is not true; preconditions may need confirmation before running.',
          ),
        });
      }
    });

    metadata.scenarioCount = data.scenarios.length;
    metadata.scenarioIds = scenarioIds;
    metadata.stepCount = totalSteps;
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'error-to-test-profile',
    contractLabel: getContractLabel('error-to-test-profile', locale),
    packageName: getPackageName('error-to-test-profile'),
    summary: valid
      ? msg(
          locale,
          `Error to Test 프로필 검증 통과 (${metadata.scenarioCount ?? 0}개 시나리오, ${metadata.stepCount ?? 0}단계).`,
          `Valid Error to Test profile (${metadata.scenarioCount ?? 0} scenario${metadata.scenarioCount === 1 ? '' : 's'}, ${metadata.stepCount ?? 0} steps).`,
        )
      : msg(
          locale,
          `Error to Test 프로필에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Error to Test profile.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx @ihyeon/error-to-test analyze --input errors.json --profile profile.json --out .qa/analysis'
      : null,
  };
}

function validateFlowQaSuite(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'flow-qa/suite-1' };

  if (!isNonEmptyString(data.id)) {
    errors.push({
      code: 'MISSING_SUITE_ID',
      path: '$.id',
      message: msg(
        locale,
        '스위트 id(비어 있지 않은 문자열)가 필요합니다.',
        'Suite id (non-empty string) is required.',
      ),
    });
  } else {
    metadata.suiteId = data.id;
  }

  if (!Array.isArray(data.cases) || data.cases.length === 0) {
    errors.push({
      code: 'CASES_REQUIRED',
      path: '$.cases',
      message: msg(
        locale,
        'cases는 최소 1개 이상의 테스트 케이스를 담은 배열이어야 합니다.',
        'cases must be a non-empty array.',
      ),
    });
  } else {
    const caseIds: string[] = [];
    const seenIds = new Set<string>();
    let totalSteps = 0;

    data.cases.forEach((tc, index) => {
      const basePath = `$.cases[${index}]`;
      if (!isPlainObject(tc)) {
        errors.push({
          code: 'CASE_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 케이스는 객체여야 합니다.', 'Each case must be an object.'),
        });
        return;
      }

      if (!isNonEmptyString(tc.id)) {
        errors.push({
          code: 'MISSING_CASE_ID',
          path: `${basePath}.id`,
          message: msg(
            locale,
            '케이스 id(비어 있지 않은 문자열)가 필요합니다.',
            'Case id (non-empty string) is required.',
          ),
        });
      } else {
        if (seenIds.has(tc.id)) {
          errors.push({
            code: 'DUPLICATE_CASE_ID',
            path: `${basePath}.id`,
            message: msg(
              locale,
              `중복된 케이스 id입니다: "${tc.id}"`,
              `Duplicate case id: "${tc.id}".`,
            ),
          });
        }
        seenIds.add(tc.id);
        caseIds.push(tc.id);
      }

      if (!Array.isArray(tc.steps) || tc.steps.length === 0) {
        errors.push({
          code: 'INVALID_CASE_STEPS',
          path: `${basePath}.steps`,
          message: msg(
            locale,
            '케이스 steps는 1개 이상의 단계를 담은 배열이어야 합니다.',
            'Case steps must be a non-empty array.',
          ),
        });
      } else {
        totalSteps += tc.steps.length;
        let hasAssertion = false;
        tc.steps.forEach((step, stepIdx) => {
          const stepPath = `${basePath}.steps[${stepIdx}]`;
          if (
            !isPlainObject(step) ||
            (!isNonEmptyString(step.type) && !isNonEmptyString(step.action))
          ) {
            errors.push({
              code: 'INVALID_SUITE_STEP',
              path: stepPath,
              message: msg(
                locale,
                '각 단계는 문자열 type 또는 action 필드를 가진 객체여야 합니다.',
                'Each step must be an object with a non-empty string "type" or "action".',
              ),
            });
            return;
          }
          const kindStr = String(step.type ?? step.action ?? '');
          if (/assert|expect|check/i.test(kindStr)) {
            hasAssertion = true;
          }
        });
        if (!hasAssertion) {
          warnings.push({
            code: 'CASE_NO_ASSERTION',
            path: `${basePath}.steps`,
            message: msg(
              locale,
              `케이스 "${isNonEmptyString(tc.id) ? tc.id : `#${index}`}"에 명시적 assertion 단계가 없습니다.`,
              `Case "${isNonEmptyString(tc.id) ? tc.id : `#${index}`}" has no explicit assertion step.`,
            ),
          });
        }
      }
    });

    metadata.caseCount = data.cases.length;
    metadata.caseIds = caseIds;
    metadata.stepCount = totalSteps;
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'flow-qa-suite',
    contractLabel: getContractLabel('flow-qa-suite', locale),
    packageName: getPackageName('flow-qa-suite'),
    summary: valid
      ? msg(
          locale,
          `Flow QA 스위트 검증 통과 (${metadata.caseCount ?? 0}개 케이스, ${metadata.stepCount ?? 0}단계).`,
          `Valid Flow QA suite (${metadata.caseCount ?? 0} case${metadata.caseCount === 1 ? '' : 's'}, ${metadata.stepCount ?? 0} steps).`,
        )
      : msg(
          locale,
          `Flow QA 스위트에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Flow QA suite.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx @ihyeon/flow-qa validate ./suite.json && npx @ihyeon/flow-qa run ./suite.json --require-pass'
      : null,
  };
}

function validateFlowQaReport(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'flow-qa/report-1' };

  if (!isNonEmptyString(data.runId)) {
    errors.push({
      code: 'MISSING_RUN_ID',
      path: '$.runId',
      message: msg(
        locale,
        'runId(비어 있지 않은 문자열)가 필요합니다.',
        'runId (non-empty string) is required.',
      ),
    });
  } else {
    metadata.runId = data.runId;
  }

  if (isNonEmptyString(data.suiteId)) {
    metadata.suiteId = data.suiteId;
  }

  if (!isNonEmptyString(data.suiteHash)) {
    errors.push({
      code: 'MISSING_SUITE_HASH',
      path: '$.suiteHash',
      message: msg(
        locale,
        'suiteHash(64자리 소문자 16진수 SHA-256)가 필요합니다.',
        'suiteHash (64-character lowercase hex SHA-256) is required.',
      ),
    });
  } else {
    metadata.suiteHash = data.suiteHash;
    if (!SHA256_HEX_RE.test(data.suiteHash)) {
      errors.push({
        code: 'INVALID_SUITE_HASH',
        path: '$.suiteHash',
        message: msg(
          locale,
          'suiteHash는 정확히 64자리 소문자 16진수([a-f0-9]{64}) SHA-256이어야 합니다.',
          'suiteHash must be a 64-character lowercase hex SHA-256 digest (/^[a-f0-9]{64}$/).',
        ),
      });
    }
  }

  if (!Array.isArray(data.cases) || data.cases.length === 0) {
    errors.push({
      code: 'REPORT_CASES_REQUIRED',
      path: '$.cases',
      message: msg(
        locale,
        'cases는 최소 1개 이상의 실행 결과를 담은 배열이어야 합니다.',
        'cases must be a non-empty array of case results.',
      ),
    });
  } else {
    const caseIds: string[] = [];
    const seenIds = new Set<string>();
    let passedCount = 0;
    let failedCount = 0;
    let otherStatusCount = 0;

    data.cases.forEach((entry, index) => {
      const basePath = `$.cases[${index}]`;
      if (!isPlainObject(entry)) {
        errors.push({
          code: 'REPORT_CASE_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 케이스 결과는 객체여야 합니다.', 'Each case result must be an object.'),
        });
        return;
      }

      const cid = isNonEmptyString(entry.id)
        ? entry.id
        : isNonEmptyString(entry.caseId)
          ? entry.caseId
          : null;

      if (!cid) {
        errors.push({
          code: 'MISSING_REPORT_CASE_ID',
          path: `${basePath}.id`,
          message: msg(
            locale,
            '케이스 결과에 비어 있지 않은 id가 필요합니다.',
            'Case result requires a non-empty string "id".',
          ),
        });
      } else {
        if (seenIds.has(cid)) {
          errors.push({
            code: 'DUPLICATE_REPORT_CASE_ID',
            path: `${basePath}.id`,
            message: msg(
              locale,
              `보고서에 중복된 케이스 id가 있습니다: "${cid}"`,
              `Duplicate case id in report: "${cid}".`,
            ),
          });
        }
        seenIds.add(cid);
        caseIds.push(cid);
      }

      if (!isNonEmptyString(entry.status) || !VALID_CASE_STATUSES.has(entry.status)) {
        errors.push({
          code: 'INVALID_CASE_STATUS',
          path: `${basePath}.status`,
          message: msg(
            locale,
            `유효하지 않은 케이스 상태입니다. 허용값: ${[...VALID_CASE_STATUSES].join(', ')}`,
            `Invalid case status. Expected one of: ${[...VALID_CASE_STATUSES].join(', ')}.`,
          ),
        });
      } else if (entry.status === 'passed') {
        passedCount += 1;
      } else if (entry.status === 'failed' || entry.status === 'error') {
        failedCount += 1;
      } else {
        otherStatusCount += 1;
      }
    });

    metadata.caseCount = data.cases.length;
    metadata.caseIds = caseIds;
    metadata.passedCount = passedCount;
    metadata.failedCount = failedCount;
    metadata.otherStatusCount = otherStatusCount;

    if (failedCount > 0) {
      warnings.push({
        code: 'REPORT_HAS_FAILURES',
        path: '$.cases',
        message: msg(
          locale,
          `실패 케이스가 ${failedCount}건 있습니다. Demo Video 리플레이 시 실패 지점 자막 MP4와 함께 종료 코드 2를 반환합니다.`,
          `${failedCount} failed case${failedCount === 1 ? '' : 's'} present; Demo Video replay will emit a failed-step MP4 with exit code 2.`,
        ),
      });
    }

    if (otherStatusCount > 0) {
      warnings.push({
        code: 'REPORT_HAS_UNRUN_CASES',
        path: '$.cases',
        message: msg(
          locale,
          `미실행/건너뜀/차단 케이스가 ${otherStatusCount}건 있습니다. 미실행 케이스는 통과로 합산되지 않습니다.`,
          `${otherStatusCount} skipped/blocked/unrun case${otherStatusCount === 1 ? '' : 's'} present; unrun cases never count as passes.`,
        ),
      });
    }
  }

  const valid = errors.length === 0;
  const firstCase = metadata.caseIds?.[0] ?? 'TC-001';
  return {
    valid,
    contractKind: 'flow-qa-report',
    contractLabel: getContractLabel('flow-qa-report', locale),
    packageName: getPackageName('flow-qa-report'),
    summary: valid
      ? msg(
          locale,
          `Flow QA 보고서 검증 통과 (통과 ${metadata.passedCount ?? 0} · 실패 ${metadata.failedCount ?? 0} · 기타 ${metadata.otherStatusCount ?? 0}).`,
          `Valid Flow QA report (${metadata.passedCount ?? 0} passed · ${metadata.failedCount ?? 0} failed · ${metadata.otherStatusCount ?? 0} other).`,
        )
      : msg(
          locale,
          `Flow QA 보고서에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Flow QA report.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? `npx @ihyeon/demo-video replay ./saved-run --case ${firstCase} --out ./demo.mp4 --dry-run`
      : null,
  };
}

function measureEmbeddedClip(
  clip: unknown,
  path: string,
  locale: Locale,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): number {
  if (typeof clip === 'string') {
    const bytes = estimateBase64Bytes(clip);
    if (bytes === 0) {
      warnings.push({
        code: 'EMPTY_CLIP_DATA',
        path,
        message: msg(locale, '임베디드 클립 데이터가 비어 있습니다.', 'Embedded clip payload is empty.'),
      });
    }
    return bytes;
  }

  if (!isPlainObject(clip)) {
    errors.push({
      code: 'INVALID_CLIP_FORMAT',
      path,
      message: msg(
        locale,
        '임베디드 클립은 객체 또는 base64/data URL 문자열이어야 합니다.',
        'Embedded clip must be an object or base64/data URL string.',
      ),
    });
    return 0;
  }

  if (isNonEmptyString(clip.mimeType) && !clip.mimeType.startsWith('video/')) {
    warnings.push({
      code: 'UNEXPECTED_CLIP_MIME',
      path: `${path}.mimeType`,
      message: msg(
        locale,
        `비디오 MIME 타입이 아닙니다("${clip.mimeType}").`,
        `Expected a video/* mimeType, got "${clip.mimeType}".`,
      ),
    });
  }

  const explicitBytes =
    typeof clip.bytes === 'number'
      ? clip.bytes
      : typeof clip.sizeBytes === 'number'
        ? clip.sizeBytes
        : null;

  if (explicitBytes !== null) {
    if (!Number.isFinite(explicitBytes) || explicitBytes < 0) {
      errors.push({
        code: 'INVALID_CLIP_BYTES',
        path: `${path}.bytes`,
        message: msg(
          locale,
          '클립 바이트 크기는 0 이상의 유한한 숫자여야 합니다.',
          'Clip byte size must be a non-negative finite number.',
        ),
      });
      return 0;
    }
    return explicitBytes;
  }

  const encoded =
    typeof clip.base64 === 'string'
      ? clip.base64
      : typeof clip.dataUrl === 'string'
        ? clip.dataUrl
        : typeof clip.data === 'string'
          ? clip.data
          : null;

  if (encoded !== null) {
    return estimateBase64Bytes(encoded);
  }

  warnings.push({
    code: 'CLIP_SIZE_UNKNOWN',
    path,
    message: msg(
      locale,
      '클립 객체에 bytes/sizeBytes 또는 base64/dataUrl 필드가 없어 용량을 계산할 수 없습니다.',
      'Clip object lacks bytes/sizeBytes or base64/dataUrl; unable to calculate payload size.',
    ),
  });
  return 0;
}

function validateFlowQaJourneyReport(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const budgetBytes =
    typeof data.clipBudgetBytes === 'number' &&
    Number.isFinite(data.clipBudgetBytes) &&
    data.clipBudgetBytes > 0
      ? data.clipBudgetBytes
      : DEFAULT_JOURNEY_CLIP_BUDGET_BYTES;

  const metadata: ContractMetadata = {
    schemaVersion: 'flow-qa/journey-report-1',
    clipBudgetBytes: budgetBytes,
  };

  if (
    'clipBudgetBytes' in data &&
    (typeof data.clipBudgetBytes !== 'number' ||
      !Number.isFinite(data.clipBudgetBytes) ||
      data.clipBudgetBytes <= 0)
  ) {
    errors.push({
      code: 'INVALID_CLIP_BUDGET',
      path: '$.clipBudgetBytes',
      message: msg(
        locale,
        'clipBudgetBytes는 0보다 큰 유한한 숫자여야 합니다.',
        'clipBudgetBytes must be a positive finite number.',
      ),
    });
  }

  if (!isNonEmptyString(data.journeyId)) {
    errors.push({
      code: 'MISSING_JOURNEY_ID',
      path: '$.journeyId',
      message: msg(
        locale,
        'journeyId(비어 있지 않은 문자열)가 필요합니다.',
        'journeyId (non-empty string) is required.',
      ),
    });
  } else {
    metadata.journeyId = data.journeyId;
  }

  let embeddedClipCount = 0;
  let embeddedClipBytes = 0;

  if (!Array.isArray(data.steps) || data.steps.length === 0) {
    errors.push({
      code: 'JOURNEY_STEPS_REQUIRED',
      path: '$.steps',
      message: msg(
        locale,
        'steps는 최소 1개 이상의 여정 단계를 담은 배열이어야 합니다.',
        'steps must be a non-empty array of journey steps.',
      ),
    });
  } else {
    const targets = new Set<string>();
    let passedCount = 0;
    let failedCount = 0;
    let otherStatusCount = 0;

    data.steps.forEach((step, index) => {
      const basePath = `$.steps[${index}]`;
      if (!isPlainObject(step)) {
        errors.push({
          code: 'JOURNEY_STEP_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 여정 단계는 객체여야 합니다.', 'Each journey step must be an object.'),
        });
        return;
      }

      if (!isNonEmptyString(step.id) && !isNonEmptyString(step.name)) {
        errors.push({
          code: 'MISSING_JOURNEY_STEP_ID',
          path: `${basePath}.id`,
          message: msg(
            locale,
            '여정 단계에는 비어 있지 않은 id 또는 name이 필요합니다.',
            'Journey step requires a non-empty string "id" or "name".',
          ),
        });
      }

      if (!isNonEmptyString(step.status) || !VALID_JOURNEY_STEP_STATUSES.has(step.status)) {
        errors.push({
          code: 'INVALID_JOURNEY_STEP_STATUS',
          path: `${basePath}.status`,
          message: msg(
            locale,
            `유효하지 않은 여정 단계 상태입니다. 허용값: ${[...VALID_JOURNEY_STEP_STATUSES].join(', ')}`,
            `Invalid journey step status. Expected one of: ${[...VALID_JOURNEY_STEP_STATUSES].join(', ')}.`,
          ),
        });
      } else if (step.status === 'passed') {
        passedCount += 1;
      } else if (step.status === 'failed' || step.status === 'error') {
        failedCount += 1;
      } else {
        otherStatusCount += 1;
      }

      if (isNonEmptyString(step.target)) {
        targets.add(step.target);
      }

      const clipCandidate =
        'clip' in step
          ? { value: step.clip, path: `${basePath}.clip` }
          : 'embeddedClip' in step
            ? { value: step.embeddedClip, path: `${basePath}.embeddedClip` }
            : 'recording' in step
              ? { value: step.recording, path: `${basePath}.recording` }
              : null;

      if (clipCandidate && clipCandidate.value !== null && clipCandidate.value !== undefined) {
        embeddedClipCount += 1;
        embeddedClipBytes += measureEmbeddedClip(
          clipCandidate.value,
          clipCandidate.path,
          locale,
          errors,
          warnings,
        );
      } else if (typeof step.clipBytes === 'number') {
        if (!Number.isFinite(step.clipBytes) || step.clipBytes < 0) {
          errors.push({
            code: 'INVALID_CLIP_BYTES',
            path: `${basePath}.clipBytes`,
            message: msg(
              locale,
              'clipBytes는 0 이상의 유한한 숫자여야 합니다.',
              'clipBytes must be a non-negative finite number.',
            ),
          });
        } else {
          embeddedClipCount += 1;
          embeddedClipBytes += step.clipBytes;
        }
      }
    });

    metadata.stepCount = data.steps.length;
    metadata.passedCount = passedCount;
    metadata.failedCount = failedCount;
    metadata.otherStatusCount = otherStatusCount;
    if (targets.size > 0) {
      metadata.targets = [...targets];
    } else {
      warnings.push({
        code: 'MISSING_JOURNEY_TARGETS',
        path: '$.steps',
        message: msg(
          locale,
          '여정 단계에 target 식별자가 없습니다. 크로스 환경 격리를 위해 각 단계의 target을 기록하는 것이 좋습니다.',
          'No target identifiers recorded on steps; include target per step for cross-environment isolation.',
        ),
      });
    }

    if (failedCount > 0 || otherStatusCount > 0) {
      warnings.push({
        code: 'JOURNEY_INCOMPLETE_OR_FAILED',
        path: '$.steps',
        message: msg(
          locale,
          `실패(${failedCount}) 또는 미실행(${otherStatusCount}) 여정 단계가 포함되어 있습니다.`,
          `Journey includes failed (${failedCount}) or unrun/skipped (${otherStatusCount}) phases.`,
        ),
      });
    }
  }

  if (Array.isArray(data.clips)) {
    data.clips.forEach((clip, idx) => {
      embeddedClipCount += 1;
      embeddedClipBytes += measureEmbeddedClip(
        clip,
        `$.clips[${idx}]`,
        locale,
        errors,
        warnings,
      );
    });
  }

  metadata.embeddedClipCount = embeddedClipCount;
  metadata.embeddedClipBytes = embeddedClipBytes;

  if (embeddedClipBytes > budgetBytes) {
    errors.push({
      code: 'CLIP_BUDGET_EXCEEDED',
      path: '$.steps',
      message: msg(
        locale,
        `임베디드 클립 총 용량(${formatBytes(embeddedClipBytes)})이 예산(${formatBytes(budgetBytes)})을 초과했습니다.`,
        `Total embedded clip payload (${formatBytes(embeddedClipBytes)}) exceeds budget (${formatBytes(budgetBytes)}).`,
      ),
    });
  } else if (embeddedClipBytes > 0 && embeddedClipBytes >= budgetBytes * 0.8) {
    warnings.push({
      code: 'CLIP_BUDGET_NEAR_LIMIT',
      path: '$.steps',
      message: msg(
        locale,
        `임베디드 클립 총 용량(${formatBytes(embeddedClipBytes)})이 예산(${formatBytes(budgetBytes)})의 80% 이상입니다.`,
        `Embedded clip payload (${formatBytes(embeddedClipBytes)}) is at or above 80% of budget (${formatBytes(budgetBytes)}).`,
      ),
    });
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'flow-qa-journey-report',
    contractLabel: getContractLabel('flow-qa-journey-report', locale),
    packageName: getPackageName('flow-qa-journey-report'),
    summary: valid
      ? msg(
          locale,
          `Flow QA 여정 보고서 검증 통과 (${metadata.stepCount ?? 0}단계, 임베디드 클립 ${embeddedClipCount}개 · ${formatBytes(embeddedClipBytes)}).`,
          `Valid Flow QA journey report (${metadata.stepCount ?? 0} steps, ${embeddedClipCount} clip${embeddedClipCount === 1 ? '' : 's'} · ${formatBytes(embeddedClipBytes)}).`,
        )
      : msg(
          locale,
          `Flow QA 여정 보고서에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Flow QA journey report.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx @ihyeon/demo-video replay ./saved-journey --out ./journey.mp4 --dry-run'
      : null,
  };
}

function validateErrorEventReference(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = {};

  if (!isNonEmptyString(data.project)) {
    errors.push({
      code: 'MISSING_REF_PROJECT',
      path: '$.project',
      message: msg(
        locale,
        '오류 참조에는 비어 있지 않은 문자열 project가 필요합니다.',
        'Error reference requires a non-empty string "project".',
      ),
    });
  } else {
    metadata.project = data.project;
  }

  if (!isNonEmptyString(data.eventId)) {
    errors.push({
      code: 'MISSING_REF_EVENT_ID',
      path: '$.eventId',
      message: msg(
        locale,
        '오류 참조에는 비어 있지 않은 문자열 eventId가 필요합니다.',
        'Error reference requires a non-empty string "eventId".',
      ),
    });
  } else {
    metadata.eventId = data.eventId;
  }

  const valid = errors.length === 0;
  const serializedRef = valid
    ? JSON.stringify({ project: metadata.project, eventId: metadata.eventId })
    : '{"project":"...","eventId":"..."}';

  return {
    valid,
    contractKind: 'error-event-reference',
    contractLabel: getContractLabel('error-event-reference', locale),
    packageName: getPackageName('error-event-reference'),
    summary: valid
      ? msg(
          locale,
          `유효한 오류 이벤트 참조입니다 (${metadata.project} / ${metadata.eventId}).`,
          `Valid error event reference (${metadata.project} / ${metadata.eventId}).`,
        )
      : msg(
          locale,
          `오류 이벤트 참조에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in error event reference.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? `npx @ihyeon/error-to-test trace ./analysis --reference '${serializedRef}' --format json`
      : null,
  };
}

function readMedianNumber(container: unknown): number | null {
  if (!isPlainObject(container)) return null;
  const median = container.median;
  return typeof median === 'number' && Number.isFinite(median) ? median : null;
}

function roundToDecimals(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function validatePerfMedianReport(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'perf-median/report-1' };

  if (!Array.isArray(data.runs) || data.runs.length === 0) {
    errors.push({
      code: 'PERF_RUNS_REQUIRED',
      path: '$.runs',
      message: msg(
        locale,
        'runs는 1개 이상의 측정 샘플을 담은 배열이어야 합니다.',
        'runs must be a non-empty array of measurement samples.',
      ),
    });
  } else {
    metadata.runCount = data.runs.length;
    data.runs.forEach((run, idx) => {
      if (!isPlainObject(run)) {
        errors.push({
          code: 'PERF_RUN_NOT_OBJECT',
          path: `$.runs[${idx}]`,
          message: msg(
            locale,
            '각 측정 샘플(runs 항목)은 객체여야 합니다.',
            'Each run sample must be an object.',
          ),
        });
      } else if (isPlainObject(run.vitals)) {
        for (const key of ['fcpMs', 'lcpMs']) {
          const value = run.vitals[key];
          if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
            errors.push({
              code: 'INVALID_PERF_RUN_PAINT',
              path: `$.runs[${idx}].vitals.${key}`,
              message: msg(locale, `${key} 측정값은 0보다 커야 합니다.`, `${key} must be a positive measured time.`),
            });
          }
        }
      }
    });

    if (data.runs.length < 3) {
      warnings.push({
        code: 'LOW_RUN_COUNT',
        path: '$.runs',
        message: msg(
          locale,
          `측정 횟수가 ${data.runs.length}회입니다. 안정적인 중앙값(median) 산출을 위해 최소 3회 이상(--runs 3+) 실행을 권장합니다.`,
          `Only ${data.runs.length} run${data.runs.length === 1 ? '' : 's'} recorded; at least 3 runs (--runs 3+) are recommended for median stability.`,
        ),
      });
    }
  }

  if (!isPlainObject(data.environment)) {
    errors.push({
      code: 'MISSING_PERF_ENVIRONMENT',
      path: '$.environment',
      message: msg(
        locale,
        'environment 객체(preset, path, fingerprint 포함)가 필요합니다.',
        'environment object (with preset, path, and fingerprint) is required.',
      ),
    });
  } else {
    const env = data.environment;
    if (!isNonEmptyString(env.preset) || !VALID_PERF_PRESETS.has(env.preset)) {
      errors.push({
        code: 'INVALID_PERF_PRESET',
        path: '$.environment.preset',
        message: msg(
          locale,
          'environment.preset은 "mobile" 또는 "desktop"이어야 합니다.',
          'environment.preset must be either "mobile" or "desktop".',
        ),
      });
    } else {
      metadata.perfPreset = env.preset;
    }

    if (!isNonEmptyString(env.path)) {
      errors.push({
        code: 'MISSING_PERF_PATH',
        path: '$.environment.path',
        message: msg(
          locale,
          'environment.path(비어 있지 않은 문자열)가 필요합니다.',
          'environment.path (non-empty string) is required.',
        ),
      });
    } else {
      metadata.perfPath = env.path;
    }

    if (!isNonEmptyString(env.fingerprint)) {
      errors.push({
        code: 'MISSING_ENV_FINGERPRINT',
        path: '$.environment.fingerprint',
        message: msg(
          locale,
          'environment.fingerprint(비어 있지 않은 환경 지문 문자열)가 필요합니다.',
          'environment.fingerprint (non-empty string) is required.',
        ),
      });
    } else {
      metadata.envFingerprint = env.fingerprint;
    }
  }

  if (!isPlainObject(data.summary)) {
    errors.push({
      code: 'MISSING_PERF_SUMMARY',
      path: '$.summary',
      message: msg(
        locale,
        'summary 객체(scores, vitals, transferBytes 중앙값 포함)가 필요합니다.',
        'summary object (containing scores, vitals, and transferBytes medians) is required.',
      ),
    });
  } else {
    const summary = data.summary;

    const scores = isPlainObject(summary.scores) ? summary.scores : null;
    const perfScoreMedian = scores ? readMedianNumber(scores.performance) : null;
    if (perfScoreMedian === null || perfScoreMedian < 0 || perfScoreMedian > 100) {
      errors.push({
        code: 'INVALID_PERF_SCORE_MEDIAN',
        path: '$.summary.scores.performance.median',
        message: msg(
          locale,
          'summary.scores.performance.median은 0~100 범위의 유한한 숫자여야 합니다.',
          'summary.scores.performance.median must be a finite number between 0 and 100.',
        ),
      });
    } else {
      metadata.perfScoreMedian = perfScoreMedian;
    }

    if (!isPlainObject(summary.vitals)) {
      errors.push({
        code: 'MISSING_PERF_VITALS',
        path: '$.summary.vitals',
        message: msg(
          locale,
          'summary.vitals 객체(fcpMs, lcpMs, tbtMs, cls, speedIndexMs)가 필요합니다.',
          'summary.vitals object (fcpMs, lcpMs, tbtMs, cls, speedIndexMs) is required.',
        ),
      });
    } else {
      const vitalKeys = ['fcpMs', 'lcpMs', 'tbtMs', 'cls', 'speedIndexMs'] as const;
      for (const key of vitalKeys) {
        const medianVal = readMedianNumber(summary.vitals[key]);
        const paint = key === 'fcpMs' || key === 'lcpMs';
        if (medianVal === null || medianVal < 0 || (paint && medianVal === 0)) {
          errors.push({
            code: 'INVALID_PERF_VITAL_MEDIAN',
            path: `$.summary.vitals.${key}.median`,
            message: msg(
              locale,
              `summary.vitals.${key}.median은 0 ${paint ? '초과' : '이상'}의 유한한 숫자여야 합니다.`,
              `summary.vitals.${key}.median must be a ${paint ? 'positive' : 'non-negative'} finite number.`,
            ),
          });
        } else if (key === 'lcpMs') {
          metadata.lcpMedianMs = medianVal;
        }
      }
    }

    if (!isPlainObject(summary.transferBytes)) {
      errors.push({
        code: 'MISSING_PERF_TRANSFER_BYTES',
        path: '$.summary.transferBytes',
        message: msg(
          locale,
          'summary.transferBytes 객체(total.median 포함)가 필요합니다.',
          'summary.transferBytes object (including total.median) is required.',
        ),
      });
    } else {
      const totalMedian = readMedianNumber(summary.transferBytes.total);
      if (totalMedian === null || totalMedian < 0) {
        errors.push({
          code: 'INVALID_PERF_TRANSFER_MEDIAN',
          path: '$.summary.transferBytes.total.median',
          message: msg(
            locale,
            'summary.transferBytes.total.median은 0 이상의 유한한 숫자여야 합니다.',
            'summary.transferBytes.total.median must be a non-negative finite number.',
          ),
        });
      } else {
        metadata.totalTransferBytes = totalMedian;
      }

      if (
        'script' in summary.transferBytes &&
        summary.transferBytes.script !== undefined &&
        summary.transferBytes.script !== null
      ) {
        const scriptMedian = readMedianNumber(summary.transferBytes.script);
        if (scriptMedian === null || scriptMedian < 0) {
          errors.push({
            code: 'INVALID_PERF_TRANSFER_MEDIAN',
            path: '$.summary.transferBytes.script.median',
            message: msg(
              locale,
              'summary.transferBytes.script.median은 0 이상의 유한한 숫자여야 합니다.',
              'summary.transferBytes.script.median must be a non-negative finite number.',
            ),
          });
        }
      }
    }
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'perf-median/report-1',
    contractLabel: getContractLabel('perf-median/report-1', locale),
    packageName: getPackageName('perf-median/report-1'),
    summary: valid
      ? msg(
          locale,
          `Perf Median 보고서 검증 통과 (${metadata.runCount ?? 0}회 측정 · 성능 중앙값 ${metadata.perfScoreMedian ?? 0}점 · LCP ${metadata.lcpMedianMs ?? 0}ms).`,
          `Valid Perf Median report (${metadata.runCount ?? 0} run${metadata.runCount === 1 ? '' : 's'} · median score ${metadata.perfScoreMedian ?? 0} · LCP ${metadata.lcpMedianMs ?? 0}ms).`,
        )
      : msg(
          locale,
          `Perf Median 보고서에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Perf Median report.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx @ihyeon/perf-median compare ./baseline.json ./current.json --budget ./budget.json --format md'
      : null,
  };
}

function validatePerfMedianBudget(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'perf-median/budget-1' };

  let thresholdCount = 0;
  let totalThresholdFields = 0;

  const validateScoreRangeKey = (key: string) => {
    if (!(key in data) || data[key] === undefined) return;
    totalThresholdFields += 1;
    const val = data[key];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 100) {
      errors.push({
        code: 'INVALID_BUDGET_THRESHOLD',
        path: `$.${key}`,
        message: msg(
          locale,
          `예산 임계값 "${key}"는 0~100 범위의 유한한 숫자여야 합니다.`,
          `Budget threshold "${key}" must be a finite number between 0 and 100.`,
        ),
      });
    } else {
      thresholdCount += 1;
    }
  };

  const validateNonNegativeKey = (key: string) => {
    if (!(key in data) || data[key] === undefined) return;
    totalThresholdFields += 1;
    const val = data[key];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
      errors.push({
        code: 'INVALID_BUDGET_THRESHOLD',
        path: `$.${key}`,
        message: msg(
          locale,
          `예산 임계값 "${key}"는 0 이상의 유한한 숫자여야 합니다.`,
          `Budget threshold "${key}" must be a non-negative finite number.`,
        ),
      });
    } else {
      thresholdCount += 1;
    }
  };

  for (const key of BUDGET_SCORE_MIN_KEYS) {
    validateScoreRangeKey(key);
  }
  for (const key of BUDGET_SCORE_DROP_KEYS) {
    validateScoreRangeKey(key);
  }
  for (const key of BUDGET_NON_NEGATIVE_KEYS) {
    validateNonNegativeKey(key);
  }

  for (const key of Object.keys(data)) {
    if (key === 'schemaVersion' || KNOWN_BUDGET_KEYS.has(key)) continue;
    const legacy = LEGACY_BUDGET_KEYS.get(key);
    const replacement = legacy?.replacement ??
      [...KNOWN_BUDGET_KEYS].find((known) => known.toLowerCase() === key.toLowerCase());
    const hint = replacement
      ? legacy?.bytes
        ? msg(
            locale,
            ` "${replacement}"에 바이트 값을 1024로 나눈 KB 단위의 값을 입력하세요.`,
            ` Use "${replacement}" with the limit in KB (divide bytes by 1024).`,
          )
        : msg(locale, ` "${replacement}"를 사용하세요.`, ` Use "${replacement}".`)
      : '';
    errors.push({
      code: 'UNKNOWN_BUDGET_KEY',
      path: `$.${key}`,
      message: msg(locale, `지원하지 않는 예산 키 "${key}"입니다.`, `Unknown budget key "${key}".`) + hint,
    });
  }

  metadata.thresholdCount = thresholdCount;

  if (totalThresholdFields === 0 && errors.length === 0) {
    warnings.push({
      code: 'EMPTY_BUDGET_THRESHOLDS',
      path: '$',
      message: msg(
        locale,
        '설정된 예산 임계값이 없습니다. minPerformanceScore, maxLcpMs 등의 숫자 임계값을 추가하세요.',
        'No budget thresholds are defined; add numeric thresholds such as minPerformanceScore or maxLcpMs.',
      ),
    });
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'perf-median/budget-1',
    contractLabel: getContractLabel('perf-median/budget-1', locale),
    packageName: getPackageName('perf-median/budget-1'),
    summary: valid
      ? msg(
          locale,
          `Perf Median 예산 검증 통과 (${thresholdCount}개 임계값 정의).`,
          `Valid Perf Median budget (${thresholdCount} threshold${thresholdCount === 1 ? '' : 's'} configured).`,
        )
      : msg(
          locale,
          `Perf Median 예산에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in Perf Median budget.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx @ihyeon/perf-median compare ./baseline.json ./current.json --budget ./budget.json'
      : null,
  };
}

function validateWebviewBridgeTimeline(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'webview-bridge-mock/timeline-1' };

  if (isNonEmptyString(data.activeScenario)) {
    metadata.activeScenario = data.activeScenario;
  }

  if ('maxTimelineEntries' in data && data.maxTimelineEntries !== undefined) {
    if (
      typeof data.maxTimelineEntries !== 'number' ||
      !Number.isInteger(data.maxTimelineEntries) ||
      data.maxTimelineEntries <= 0
    ) {
      errors.push({
        code: 'INVALID_MAX_TIMELINE_ENTRIES',
        path: '$.maxTimelineEntries',
        message: msg(
          locale,
          'maxTimelineEntries는 1 이상의 정수여야 합니다.',
          'maxTimelineEntries must be a positive integer.',
        ),
      });
    }
  }

  if ('totalRecorded' in data && data.totalRecorded !== undefined) {
    if (
      typeof data.totalRecorded !== 'number' ||
      !Number.isInteger(data.totalRecorded) ||
      data.totalRecorded < 0
    ) {
      errors.push({
        code: 'INVALID_TOTAL_RECORDED',
        path: '$.totalRecorded',
        message: msg(
          locale,
          'totalRecorded는 0 이상의 정수여야 합니다.',
          'totalRecorded must be a non-negative integer.',
        ),
      });
    }
  }

  if ('evictedCount' in data && data.evictedCount !== undefined) {
    if (
      typeof data.evictedCount !== 'number' ||
      !Number.isInteger(data.evictedCount) ||
      data.evictedCount < 0
    ) {
      errors.push({
        code: 'INVALID_EVICTED_COUNT',
        path: '$.evictedCount',
        message: msg(
          locale,
          'evictedCount는 0 이상의 정수여야 합니다.',
          'evictedCount must be a non-negative integer.',
        ),
      });
    } else {
      metadata.evictedCount = data.evictedCount;
      if (data.evictedCount > 0) {
        warnings.push({
          code: 'TIMELINE_ENTRIES_EVICTED',
          path: '$.evictedCount',
          message: msg(
            locale,
            `타임라인 버퍼 한도로 인해 오래된 항목 ${data.evictedCount}건이 제거되었습니다. maxTimelineEntries 확대를 검토하세요.`,
            `${data.evictedCount} older timeline entr${data.evictedCount === 1 ? 'y was' : 'ies were'} evicted due to buffer limits; consider raising maxTimelineEntries.`,
          ),
        });
      }
    }
  }

  if (!Array.isArray(data.entries)) {
    errors.push({
      code: 'TIMELINE_ENTRIES_NOT_ARRAY',
      path: '$.entries',
      message: msg(
        locale,
        'entries 배열이 필요합니다.',
        'An entries array is required for webview-bridge-mock/timeline-1.',
      ),
    });
  } else {
    metadata.entryCount = data.entries.length;
    if (data.entries.length === 0) {
      warnings.push({
        code: 'EMPTY_TIMELINE_ENTRIES',
        path: '$.entries',
        message: msg(
          locale,
          'entries 배열이 비어 있습니다. 기록된 웹뷰 브리지 호출이 없습니다.',
          'entries array is empty; no WebView bridge calls were recorded.',
        ),
      });
    }

    const adapters = new Set<string>();
    let errorEntryCount = 0;

    data.entries.forEach((entry, index) => {
      const basePath = `$.entries[${index}]`;
      if (!isPlainObject(entry)) {
        errors.push({
          code: 'TIMELINE_ENTRY_NOT_OBJECT',
          path: basePath,
          message: msg(
            locale,
            '각 타임라인 항목은 객체여야 합니다.',
            'Each timeline entry must be an object.',
          ),
        });
        return;
      }

      if (typeof entry.seq !== 'number' || !Number.isInteger(entry.seq) || entry.seq < 0) {
        errors.push({
          code: 'INVALID_ENTRY_SEQ',
          path: `${basePath}.seq`,
          message: msg(
            locale,
            'seq는 0 이상의 정수여야 합니다.',
            'seq must be a non-negative integer.',
          ),
        });
      }

      const validDirection =
        isNonEmptyString(entry.direction) && VALID_BRIDGE_DIRECTIONS.has(entry.direction);
      if (!validDirection) {
        errors.push({
          code: 'INVALID_ENTRY_DIRECTION',
          path: `${basePath}.direction`,
          message: msg(
            locale,
            'direction은 "web->native" 또는 "native->web"이어야 합니다.',
            'direction must be "web->native" or "native->web".',
          ),
        });
      }

      const isValidAdapter =
        isNonEmptyString(entry.adapter) &&
        (VALID_BRIDGE_ADAPTERS.has(entry.adapter) ||
          (entry.adapter === 'native-reply' && entry.direction === 'native->web'));
      if (!isValidAdapter) {
        errors.push({
          code: 'INVALID_BRIDGE_ADAPTER',
          path: `${basePath}.adapter`,
          message: msg(
            locale,
            'adapter는 "ios-webkit", "android-interface", "rn-webview" (또는 native->web 응답 시 "native-reply") 중 하나여야 합니다.',
            'adapter must be "ios-webkit", "android-interface", "rn-webview" (or "native-reply" for native->web replies).',
          ),
        });
      } else if (isNonEmptyString(entry.adapter)) {
        adapters.add(entry.adapter);
      }

      if (!isNonEmptyString(entry.channel)) {
        errors.push({
          code: 'MISSING_ENTRY_CHANNEL',
          path: `${basePath}.channel`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 channel이 필요합니다.',
            'Required non-empty string field "channel" is missing.',
          ),
        });
      }

      if (
        'status' in entry &&
        entry.status !== undefined &&
        (!isNonEmptyString(entry.status) || !VALID_BRIDGE_STATUSES.has(entry.status))
      ) {
        errors.push({
          code: 'INVALID_ENTRY_STATUS',
          path: `${basePath}.status`,
          message: msg(
            locale,
            'status는 "ok" 또는 "error"여야 합니다.',
            'status must be "ok" or "error".',
          ),
        });
      }

      if (
        'timestamp' in entry &&
        entry.timestamp !== undefined &&
        !isValidTimestamp(entry.timestamp)
      ) {
        errors.push({
          code: 'INVALID_ENTRY_TIMESTAMP',
          path: `${basePath}.timestamp`,
          message: msg(
            locale,
            'timestamp는 유효한 ISO-8601 문자열 또는 양수 epoch 밀리초여야 합니다.',
            'timestamp must be a valid ISO-8601 string or positive epoch milliseconds.',
          ),
        });
      }

      if (isNonEmptyString(entry.error) || entry.status === 'error') {
        errorEntryCount += 1;
        const channelLabel = isNonEmptyString(entry.channel) ? entry.channel : `#${index}`;
        const detail = isNonEmptyString(entry.error) ? `: ${entry.error}` : '';
        warnings.push({
          code: 'TIMELINE_ENTRY_ERROR',
          path: `${basePath}.error`,
          message: msg(
            locale,
            `브리지 호출 "${channelLabel}"에서 오류가 기록되었습니다${detail}`,
            `Bridge call "${channelLabel}" recorded an error${detail}`,
          ),
        });
      }
    });

    if (adapters.size > 0) {
      metadata.adapters = [...adapters];
    }
    if (errorEntryCount > 0) {
      metadata.errorEntryCount = errorEntryCount;
    }
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'webview-bridge-mock/timeline-1',
    contractLabel: getContractLabel('webview-bridge-mock/timeline-1', locale),
    packageName: getPackageName('webview-bridge-mock/timeline-1'),
    summary: valid
      ? msg(
          locale,
          `WebView 브리지 타임라인 검증 통과 (${metadata.entryCount ?? 0}개 항목${metadata.errorEntryCount ? ` · 오류 ${metadata.errorEntryCount}건` : ''}).`,
          `Valid WebView bridge timeline (${metadata.entryCount ?? 0} entr${metadata.entryCount === 1 ? 'y' : 'ies'}${metadata.errorEntryCount ? ` · ${metadata.errorEntryCount} error${metadata.errorEntryCount === 1 ? '' : 's'}` : ''}).`,
        )
      : msg(
          locale,
          `WebView 브리지 타임라인에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in WebView bridge timeline.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid ? 'npm install -D @ihyeon/webview-bridge-mock' : null,
  };
}

function a11yTargetKey(item: PlainObject): string | null {
  const { route, theme, viewport } = item;
  if (!isNonEmptyString(route) || typeof theme !== 'string' || !VALID_A11Y_THEMES.has(theme) || !isNonEmptyString(viewport)) return null;
  const { width, height } = item;
  if (typeof width !== 'number' || !Number.isInteger(width) || width <= 0 ||
      typeof height !== 'number' || !Number.isInteger(height) || height <= 0) return null;
  return JSON.stringify([route, theme, viewport, width, height]);
}

function parseA11yExpirationMs(expiresAt: string): number | null {
  const trimmed = expiresAt.trim();
  if (!trimmed) return null;
  const isoCandidate = A11Y_DATE_ONLY_RE.test(trimmed) ? `${trimmed}T23:59:59.999Z` : trimmed;
  const parsed = Date.parse(isoCandidate);
  return Number.isNaN(parsed) ? null : parsed;
}

function matchesA11yWaiver(violation: PlainObject, waiver: PlainObject): boolean {
  if (isNonEmptyString(waiver.fingerprint) && violation.fingerprint !== waiver.fingerprint.trim()) {
    return false;
  }
  if (isNonEmptyString(waiver.ruleId) && violation.ruleId !== waiver.ruleId.trim()) {
    return false;
  }
  if (isNonEmptyString(waiver.route) && violation.route !== waiver.route.trim()) {
    return false;
  }
  if (isNonEmptyString(waiver.selector)) {
    const selector = waiver.selector.trim();
    const target = Array.isArray(violation.target)
      ? violation.target.filter((item): item is string => typeof item === 'string')
      : [];
    const joined = target.join(' >> ');
    const matched =
      target.some((sel) => sel === selector || sel.includes(selector)) || joined.includes(selector);
    if (!matched) return false;
  }
  return true;
}

function validateA11yReport(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'a11y-gate/report-1' };

  if (!isValidTimestamp(data.generatedAt)) {
    errors.push({
      code: 'INVALID_A11Y_GENERATED_AT',
      path: '$.generatedAt',
      message: msg(
        locale,
        'generatedAt은 유효한 ISO-8601 타임스탬프여야 합니다.',
        'generatedAt must be a valid ISO-8601 timestamp.',
      ),
    });
  }

  if (!isNonEmptyString(data.origin)) {
    errors.push({
      code: 'MISSING_A11Y_ORIGIN',
      path: '$.origin',
      message: msg(
        locale,
        '검사 대상 origin(비어 있지 않은 문자열)이 필요합니다.',
        'Required non-empty string field "origin" is missing.',
      ),
    });
  } else {
    metadata.a11yOrigin = data.origin;
  }

  if (isNonEmptyString(data.axeVersion)) {
    metadata.a11yAxeVersion = data.axeVersion;
  }

  if ('routes' in data && data.routes !== undefined) {
    if (
      !Array.isArray(data.routes) ||
      data.routes.some((route) => !isNonEmptyString(route))
    ) {
      errors.push({
        code: 'INVALID_A11Y_ROUTES',
        path: '$.routes',
        message: msg(
          locale,
          'routes는 비어 있지 않은 문자열 배열이어야 합니다.',
          'routes must be an array of non-empty strings.',
        ),
      });
    } else {
      metadata.a11yRoutes = data.routes as string[];
    }
  }

  if ('themes' in data && data.themes !== undefined) {
    if (
      !Array.isArray(data.themes) ||
      data.themes.length === 0 ||
      data.themes.some((theme) => !isNonEmptyString(theme) || !VALID_A11Y_THEMES.has(theme))
    ) {
      errors.push({
        code: 'INVALID_A11Y_THEMES',
        path: '$.themes',
        message: msg(
          locale,
          'themes는 "light" 또는 "dark"만 포함하는 비어 있지 않은 배열이어야 합니다.',
          'themes must be a non-empty array containing only "light" or "dark".',
        ),
      });
    } else {
      metadata.a11yThemes = data.themes as string[];
    }
  }

  if ('viewports' in data && data.viewports !== undefined) {
    if (!Array.isArray(data.viewports)) {
      errors.push({
        code: 'INVALID_A11Y_VIEWPORTS',
        path: '$.viewports',
        message: msg(
          locale,
          'viewports는 { name, width, height } 객체 배열이어야 합니다.',
          'viewports must be an array of { name, width, height } objects.',
        ),
      });
    } else {
      const vpNames: string[] = [];
      data.viewports.forEach((vp, idx) => {
        if (
          !isPlainObject(vp) ||
          !isNonEmptyString(vp.name) ||
          typeof vp.width !== 'number' ||
          !Number.isFinite(vp.width) ||
          vp.width <= 0 ||
          typeof vp.height !== 'number' ||
          !Number.isFinite(vp.height) ||
          vp.height <= 0
        ) {
          errors.push({
            code: 'INVALID_A11Y_VIEWPORTS',
            path: `$.viewports[${idx}]`,
            message: msg(
              locale,
              '각 뷰포트는 비어 있지 않은 name과 양수 width/height를 가져야 합니다.',
              'Each viewport must have a non-empty name and positive width/height.',
            ),
          });
        } else {
          vpNames.push(vp.name);
        }
      });
      if (vpNames.length > 0) {
        metadata.a11yViewports = vpNames;
      }
    }
  }

  if ('targets' in data && data.targets !== undefined) {
    if (!Array.isArray(data.targets)) {
      errors.push({
        code: 'INVALID_A11Y_TARGETS',
        path: '$.targets',
        message: msg(
          locale,
          'targets는 스캔 대상 객체 배열이어야 합니다.',
          'targets must be an array of scan target objects.',
        ),
      });
    } else {
      metadata.a11yTotalTargets = data.targets.length;
      data.targets.forEach((target, idx) => {
        if (
          !isPlainObject(target) ||
          !isNonEmptyString(target.route) ||
          !isNonEmptyString(target.theme) ||
          !VALID_A11Y_THEMES.has(target.theme) ||
          !isNonEmptyString(target.viewport) ||
          (target.evaluatedRules !== undefined && (!Array.isArray(target.evaluatedRules) || !target.evaluatedRules.every(isNonEmptyString)))
        ) {
          errors.push({
            code: 'INVALID_A11Y_TARGETS',
            path: `$.targets[${idx}]`,
            message: msg(
              locale,
              '각 스캔 대상은 route, theme("light"|"dark"), viewport를 포함해야 합니다.',
              'Each scan target must include route, theme ("light"|"dark"), and viewport.',
            ),
          });
        }
      });
    }
  }

  if (!Array.isArray(data.violations)) {
    errors.push({
      code: 'A11Y_VIOLATIONS_NOT_ARRAY',
      path: '$.violations',
      message: msg(
        locale,
        'violations 배열이 필요합니다.',
        'A violations array is required for a11y-gate/report-1.',
      ),
    });
  } else {
    metadata.a11yViolationCount = data.violations.length;
    let criticalCount = 0;
    let seriousCount = 0;

    data.violations.forEach((violation, idx) => {
      const basePath = `$.violations[${idx}]`;
      if (!isPlainObject(violation)) {
        errors.push({
          code: 'A11Y_VIOLATION_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 위반 항목은 객체여야 합니다.', 'Each violation must be an object.'),
        });
        return;
      }
      if (!isNonEmptyString(violation.fingerprint)) {
        errors.push({
          code: 'MISSING_A11Y_FINGERPRINT',
          path: `${basePath}.fingerprint`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 fingerprint가 필요합니다.',
            'Required non-empty string field "fingerprint" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(violation.route)) {
        errors.push({
          code: 'MISSING_A11Y_ROUTE',
          path: `${basePath}.route`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 route가 필요합니다.',
            'Required non-empty string field "route" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(violation.theme) || !VALID_A11Y_THEMES.has(violation.theme)) {
        errors.push({
          code: 'INVALID_A11Y_THEME',
          path: `${basePath}.theme`,
          message: msg(
            locale,
            'theme은 "light" 또는 "dark"여야 합니다.',
            'theme must be "light" or "dark".',
          ),
        });
      }
      if (!isNonEmptyString(violation.viewport)) {
        errors.push({
          code: 'MISSING_A11Y_VIEWPORT',
          path: `${basePath}.viewport`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 viewport가 필요합니다.',
            'Required non-empty string field "viewport" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(violation.ruleId)) {
        errors.push({
          code: 'MISSING_A11Y_RULE_ID',
          path: `${basePath}.ruleId`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 ruleId가 필요합니다.',
            'Required non-empty string field "ruleId" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(violation.impact) || !VALID_A11Y_IMPACTS.has(violation.impact)) {
        errors.push({
          code: 'INVALID_A11Y_IMPACT',
          path: `${basePath}.impact`,
          message: msg(
            locale,
            'impact는 minor, moderate, serious, critical, unknown 중 하나여야 합니다.',
            'impact must be one of minor, moderate, serious, critical, or unknown.',
          ),
        });
      } else {
        if (violation.impact === 'critical') criticalCount += 1;
        if (violation.impact === 'serious') seriousCount += 1;
      }
      if (
        !Array.isArray(violation.target) ||
        violation.target.some((sel) => typeof sel !== 'string')
      ) {
        errors.push({
          code: 'INVALID_A11Y_TARGET',
          path: `${basePath}.target`,
          message: msg(
            locale,
            'target은 CSS 셀렉터 문자열 배열(string[])이어야 합니다.',
            'target must be an array of CSS selector strings (string[]).',
          ),
        });
      }
    });

    if (criticalCount > 0) metadata.a11yCriticalCount = criticalCount;
    if (seriousCount > 0) metadata.a11ySeriousCount = seriousCount;

    if (data.violations.length > 0) {
      warnings.push({
        code: 'A11Y_VIOLATIONS_PRESENT',
        path: '$.violations',
        message: msg(
          locale,
          `접근성 위반 ${data.violations.length}건이 감지되었습니다${criticalCount || seriousCount ? ` (critical ${criticalCount} · serious ${seriousCount})` : ''}. 기준선(baseline-1)과 쌍 검사로 신규 회귀 여부를 확인하세요.`,
          `${data.violations.length} accessibility violation${data.violations.length === 1 ? '' : 's'} detected${criticalCount || seriousCount ? ` (${criticalCount} critical, ${seriousCount} serious)` : ''}. Pair with a baseline-1 file to check for new regressions.`,
        ),
      });
    }
  }

  if (isPlainObject(data.summary)) {
    if (
      metadata.a11yTotalTargets === undefined &&
      typeof data.summary.totalTargets === 'number' &&
      Number.isInteger(data.summary.totalTargets) &&
      data.summary.totalTargets >= 0
    ) {
      metadata.a11yTotalTargets = data.summary.totalTargets;
    }
    if (
      Array.isArray(data.violations) &&
      typeof data.summary.totalViolations === 'number' &&
      data.summary.totalViolations !== data.violations.length
    ) {
      warnings.push({
        code: 'A11Y_SUMMARY_MISMATCH',
        path: '$.summary.totalViolations',
        message: msg(
          locale,
          `summary.totalViolations(${data.summary.totalViolations})가 실제 violations.length(${data.violations.length})와 다릅니다.`,
          `summary.totalViolations (${data.summary.totalViolations}) does not match violations.length (${data.violations.length}).`,
        ),
      });
    }
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'a11y-gate/report-1',
    contractLabel: getContractLabel('a11y-gate/report-1', locale),
    packageName: getPackageName('a11y-gate/report-1'),
    summary: valid
      ? msg(
          locale,
          `A11y Gate 보고서 검증 통과 (타겟 ${metadata.a11yTotalTargets ?? 0}개 · 위반 ${metadata.a11yViolationCount ?? 0}건).`,
          `Valid A11y Gate report (${metadata.a11yTotalTargets ?? 0} target${metadata.a11yTotalTargets === 1 ? '' : 's'}, ${metadata.a11yViolationCount ?? 0} violation${metadata.a11yViolationCount === 1 ? '' : 's'}).`,
        )
      : msg(
          locale,
          `A11y Gate 보고서에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in A11y Gate report.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx -y @ihyeon/a11y-gate compare ./a11y-baseline.json ./a11y-report.json --format md'
      : null,
  };
}

function validateA11yBaseline(
  data: PlainObject,
  locale: Locale,
  warnings: ValidationIssue[],
): ContractValidationResult {
  const errors: ValidationIssue[] = [];
  const metadata: ContractMetadata = { schemaVersion: 'a11y-gate/baseline-1' };

  if (!isValidTimestamp(data.generatedAt)) {
    errors.push({
      code: 'INVALID_A11Y_GENERATED_AT',
      path: '$.generatedAt',
      message: msg(
        locale,
        'generatedAt은 유효한 ISO-8601 타임스탬프여야 합니다.',
        'generatedAt must be a valid ISO-8601 timestamp.',
      ),
    });
  }

  if (!Array.isArray(data.entries)) {
    errors.push({
      code: 'A11Y_BASELINE_ENTRIES_NOT_ARRAY',
      path: '$.entries',
      message: msg(
        locale,
        'entries 배열이 필요합니다.',
        'An entries array is required for a11y-gate/baseline-1.',
      ),
    });
  } else {
    metadata.a11yBaselineEntries = data.entries.length;
    const seenFingerprints = new Set<string>();

    data.entries.forEach((entry, idx) => {
      const basePath = `$.entries[${idx}]`;
      if (!isPlainObject(entry)) {
        errors.push({
          code: 'A11Y_BASELINE_ENTRY_NOT_OBJECT',
          path: basePath,
          message: msg(locale, '각 기준선 항목은 객체여야 합니다.', 'Each baseline entry must be an object.'),
        });
        return;
      }
      if (!isNonEmptyString(entry.fingerprint)) {
        errors.push({
          code: 'MISSING_A11Y_FINGERPRINT',
          path: `${basePath}.fingerprint`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 fingerprint가 필요합니다.',
            'Required non-empty string field "fingerprint" is missing.',
          ),
        });
      } else {
        if (seenFingerprints.has(entry.fingerprint)) {
          warnings.push({
            code: 'DUPLICATE_A11Y_FINGERPRINT',
            path: `${basePath}.fingerprint`,
            message: msg(
              locale,
              `중복된 기준선 fingerprint입니다: "${entry.fingerprint}"`,
              `Duplicate baseline fingerprint: "${entry.fingerprint}".`,
            ),
          });
        }
        seenFingerprints.add(entry.fingerprint);
      }
      if (!isNonEmptyString(entry.route)) {
        errors.push({
          code: 'MISSING_A11Y_ROUTE',
          path: `${basePath}.route`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 route가 필요합니다.',
            'Required non-empty string field "route" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(entry.theme) || !VALID_A11Y_THEMES.has(entry.theme)) {
        errors.push({
          code: 'INVALID_A11Y_THEME',
          path: `${basePath}.theme`,
          message: msg(
            locale,
            'theme은 "light" 또는 "dark"여야 합니다.',
            'theme must be "light" or "dark".',
          ),
        });
      }
      if (!isNonEmptyString(entry.viewport)) {
        errors.push({
          code: 'MISSING_A11Y_VIEWPORT',
          path: `${basePath}.viewport`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 viewport가 필요합니다.',
            'Required non-empty string field "viewport" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(entry.ruleId)) {
        errors.push({
          code: 'MISSING_A11Y_RULE_ID',
          path: `${basePath}.ruleId`,
          message: msg(
            locale,
            '비어 있지 않은 문자열 ruleId가 필요합니다.',
            'Required non-empty string field "ruleId" is missing.',
          ),
        });
      }
      if (!isNonEmptyString(entry.impact) || !VALID_A11Y_IMPACTS.has(entry.impact)) {
        errors.push({
          code: 'INVALID_A11Y_IMPACT',
          path: `${basePath}.impact`,
          message: msg(
            locale,
            'impact는 minor, moderate, serious, critical, unknown 중 하나여야 합니다.',
            'impact must be one of minor, moderate, serious, critical, or unknown.',
          ),
        });
      }
      if (!Array.isArray(entry.target) || entry.target.some((sel) => typeof sel !== 'string')) {
        errors.push({
          code: 'INVALID_A11Y_TARGET',
          path: `${basePath}.target`,
          message: msg(
            locale,
            'target은 CSS 셀렉터 문자열 배열(string[])이어야 합니다.',
            'target must be an array of CSS selector strings (string[]).',
          ),
        });
      }
    });
  }

  let expiredWaiverCount = 0;
  if ('waivers' in data && data.waivers !== undefined) {
    if (!Array.isArray(data.waivers)) {
      errors.push({
        code: 'INVALID_A11Y_WAIVERS',
        path: '$.waivers',
        message: msg(
          locale,
          'waivers는 면제 객체 배열이어야 합니다.',
          'waivers must be an array of waiver objects.',
        ),
      });
    } else {
      metadata.a11yWaiverCount = data.waivers.length;
      const nowMs = Date.now();

      data.waivers.forEach((waiver, idx) => {
        const basePath = `$.waivers[${idx}]`;
        if (!isPlainObject(waiver)) {
          errors.push({
            code: 'A11Y_WAIVER_NOT_OBJECT',
            path: basePath,
            message: msg(locale, '각 면제(waiver) 항목은 객체여야 합니다.', 'Each waiver must be an object.'),
          });
          return;
        }
        if (!isNonEmptyString(waiver.reason)) {
          errors.push({
            code: 'MISSING_A11Y_WAIVER_REASON',
            path: `${basePath}.reason`,
            message: msg(
              locale,
              '면제 사유 reason(비어 있지 않은 문자열)이 필요합니다.',
              'Required non-empty string field "reason" is missing.',
            ),
          });
        }
        const hasMatcher =
          isNonEmptyString(waiver.fingerprint) ||
          isNonEmptyString(waiver.ruleId) ||
          isNonEmptyString(waiver.route) ||
          isNonEmptyString(waiver.selector);
        if (!hasMatcher) {
          errors.push({
            code: 'MISSING_A11Y_WAIVER_MATCHER',
            path: basePath,
            message: msg(
              locale,
              '면제 항목에는 fingerprint, ruleId, route, selector 중 최소 1개 이상의 매처가 필요합니다.',
              'Each waiver must specify at least one matcher (fingerprint, ruleId, route, or selector).',
            ),
          });
        }
        if ('expiresAt' in waiver && waiver.expiresAt !== undefined) {
          const parsedMs = isNonEmptyString(waiver.expiresAt)
            ? parseA11yExpirationMs(waiver.expiresAt)
            : null;
          if (parsedMs === null) {
            errors.push({
              code: 'INVALID_A11Y_WAIVER_EXPIRES_AT',
              path: `${basePath}.expiresAt`,
              message: msg(
                locale,
                'expiresAt은 유효한 YYYY-MM-DD 또는 ISO-8601 날짜 문자열이어야 합니다.',
                'expiresAt must be a valid YYYY-MM-DD or ISO-8601 date string.',
              ),
            });
          } else if (parsedMs < nowMs) {
            expiredWaiverCount += 1;
            const waiverLabel = isNonEmptyString(waiver.id)
              ? waiver.id
              : isNonEmptyString(waiver.ruleId)
                ? waiver.ruleId
                : `#${idx}`;
            warnings.push({
              code: 'A11Y_WAIVER_EXPIRED',
              path: `${basePath}.expiresAt`,
              message: msg(
                locale,
                `면제 "${waiverLabel}"의 만료일(${waiver.expiresAt})이 지났습니다. 기본 게이트 정책에서는 만료된 waiver가 실패를 유발합니다.`,
                `Waiver "${waiverLabel}" expired on ${waiver.expiresAt}; expired waivers fail the default regression gate.`,
              ),
            });
          }
        }
      });
    }
  } else {
    metadata.a11yWaiverCount = 0;
  }

  if (expiredWaiverCount > 0) {
    metadata.a11yExpiredWaiverCount = expiredWaiverCount;
  }

  const valid = errors.length === 0;
  return {
    valid,
    contractKind: 'a11y-gate/baseline-1',
    contractLabel: getContractLabel('a11y-gate/baseline-1', locale),
    packageName: getPackageName('a11y-gate/baseline-1'),
    summary: valid
      ? msg(
          locale,
          `A11y Gate 기준선 검증 통과 (기준선 ${metadata.a11yBaselineEntries ?? 0}건 · 면제 ${metadata.a11yWaiverCount ?? 0}건${expiredWaiverCount > 0 ? ` · 만료 ${expiredWaiverCount}건` : ''}).`,
          `Valid A11y Gate baseline (${metadata.a11yBaselineEntries ?? 0} entr${metadata.a11yBaselineEntries === 1 ? 'y' : 'ies'}, ${metadata.a11yWaiverCount ?? 0} waiver${metadata.a11yWaiverCount === 1 ? '' : 's'}${expiredWaiverCount > 0 ? `, ${expiredWaiverCount} expired` : ''}).`,
        )
      : msg(
          locale,
          `A11y Gate 기준선에서 ${errors.length}개 오류가 발견되었습니다.`,
          `Found ${errors.length} validation error${errors.length === 1 ? '' : 's'} in A11y Gate baseline.`,
        ),
    metadata,
    errors,
    warnings,
    nextCommand: valid
      ? 'npx -y @ihyeon/a11y-gate scan --serve dist --baseline ./a11y-baseline.json --themes light,dark --viewports desktop,mobile'
      : null,
  };
}

export function validateContractJson(raw: string, locale: Locale): ContractValidationResult {
  const parsed = parseJsonSafe(raw, locale);
  if (!parsed.ok) {
    return {
      valid: false,
      contractKind: 'unknown',
      contractLabel: getContractLabel('unknown', locale),
      packageName: null,
      summary: parsed.error.message,
      metadata: {},
      errors: [parsed.error],
      warnings: [],
      nextCommand: null,
    };
  }

  const warnings: ValidationIssue[] = [];
  if (parsed.hadBom) {
    warnings.push({
      code: 'UTF8_BOM_STRIPPED',
      path: '$',
      message: msg(
        locale,
        'UTF-8 BOM(\\uFEFF)이 감지되어 BOM 안전 규칙에 따라 제거 후 검사했습니다.',
        'UTF-8 BOM (\\uFEFF) was detected and stripped safely before validation.',
      ),
    });
  }

  const kind = detectContractKind(parsed.data);
  switch (kind) {
    case 'browser-error-log-export':
      return validateBrowserErrorLogExport(parsed.data, locale, warnings);
    case 'error-to-test-profile':
      return validateErrorToTestProfile(parsed.data, locale, warnings);
    case 'flow-qa-suite':
      return validateFlowQaSuite(parsed.data, locale, warnings);
    case 'flow-qa-report':
      return validateFlowQaReport(parsed.data, locale, warnings);
    case 'flow-qa-journey-report':
      return validateFlowQaJourneyReport(parsed.data, locale, warnings);
    case 'error-event-reference':
      return validateErrorEventReference(parsed.data, locale, warnings);
    case 'perf-median/report-1':
      return validatePerfMedianReport(parsed.data, locale, warnings);
    case 'perf-median/budget-1':
      return validatePerfMedianBudget(parsed.data, locale, warnings);
    case 'webview-bridge-mock/timeline-1':
      return validateWebviewBridgeTimeline(parsed.data, locale, warnings);
    case 'a11y-gate/report-1':
      return validateA11yReport(parsed.data, locale, warnings);
    case 'a11y-gate/baseline-1':
      return validateA11yBaseline(parsed.data, locale, warnings);
    case 'unknown':
      return {
        valid: false,
        contractKind: 'unknown',
        contractLabel: getContractLabel('unknown', locale),
        packageName: null,
        summary: msg(
          locale,
          '지원되는 @ihyeon 계약 형식을 자동 감지하지 못했습니다.',
          'Could not auto-detect a supported @ihyeon contract schema.',
        ),
        metadata: isNonEmptyString(parsed.data.schemaVersion) || typeof parsed.data.schemaVersion === 'number'
          ? { schemaVersion: String(parsed.data.schemaVersion) }
          : {},
        errors: [
          {
            code: 'UNKNOWN_SCHEMA',
            path: '$.schemaVersion',
            message: msg(
              locale,
              '지원 형식: schemaVersion 1 (events[]), "error-to-test/profile-1", "flow-qa/suite-1", "flow-qa/report-1", "flow-qa/journey-report-1", "perf-median/report-1", "perf-median/budget-1", "webview-bridge-mock/timeline-1", "a11y-gate/report-1", "a11y-gate/baseline-1" 또는 { project, eventId } 참조.',
              'Supported schemas: schemaVersion 1 (events[]), "error-to-test/profile-1", "flow-qa/suite-1", "flow-qa/report-1", "flow-qa/journey-report-1", "perf-median/report-1", "perf-median/budget-1", "webview-bridge-mock/timeline-1", "a11y-gate/report-1", "a11y-gate/baseline-1", or { project, eventId } reference.',
            ),
          },
        ],
        warnings,
        nextCommand: null,
      };
  }
}

function getPairLabel(pairKind: PairCheckKind, locale: Locale): string {
  switch (pairKind) {
    case 'suite-and-report':
      return msg(
        locale,
        'Flow QA 2파일 쌍 검사 (suite.json + qa-report.json)',
        'Flow QA Two-File Pair Check (suite.json + qa-report.json)',
      );
    case 'export-and-reference':
      return msg(
        locale,
        '오류 내보내기 ↔ 이벤트 참조 조회 (errors.json + reference)',
        'Error Export ↔ Event Reference Lookup (errors.json + reference)',
      );
    case 'export-and-profile':
      return msg(
        locale,
        '오류 내보내기 ↔ 프로필 매칭 검사 (errors.json + profile.json)',
        'Error Export ↔ Profile Match Check (errors.json + profile.json)',
      );
    case 'perf-report+budget':
      return msg(
        locale,
        'Perf Median 보고서 ↔ 예산 검사 (report.json + budget.json)',
        'Perf Median Report ↔ Budget Check (report.json + budget.json)',
      );
    case 'a11y-report+baseline':
      return msg(
        locale,
        'A11y Gate 보고서 ↔ 기준선 비교 (report.json + baseline.json)',
        'A11y Gate Report ↔ Baseline Check (report.json + baseline.json)',
      );
    case 'unsupported':
      return msg(locale, '지원되지 않는 계약 쌍 조합', 'Unsupported Contract Pair');
  }
}

function doesProfileMatchEvent(match: PlainObject, event: PlainObject): boolean {
  if (isNonEmptyString(match.project) && event.project !== match.project) {
    return false;
  }
  if (isNonEmptyString(match.eventId) && event.eventId !== match.eventId) {
    return false;
  }
  if (isNonEmptyString(match.type) && event.type !== match.type) {
    return false;
  }
  if (isNonEmptyString(match.pagePath)) {
    const page = typeof event.page === 'string' ? event.page : '';
    if (!page.includes(match.pagePath)) return false;
  }
  if (isNonEmptyString(match.messageIncludes)) {
    const message = typeof event.message === 'string' ? event.message : '';
    if (!message.includes(match.messageIncludes)) return false;
  }
  return true;
}

export function validateContractPair(
  primaryRaw: string,
  secondaryRaw: string,
  locale: Locale,
): PairValidationResult {
  const primary = validateContractJson(primaryRaw, locale);
  const secondary = validateContractJson(secondaryRaw, locale);
  const pairErrors: ValidationIssue[] = [];
  const pairWarnings: ValidationIssue[] = [];
  const matchedIds: string[] = [];

  const kinds = new Set<ContractKind>([primary.contractKind, secondary.contractKind]);

  // 1. Flow QA suite.json + qa-report.json
  if (kinds.has('flow-qa-suite') && kinds.has('flow-qa-report')) {
    const suiteRes = primary.contractKind === 'flow-qa-suite' ? primary : secondary;
    const reportRes = primary.contractKind === 'flow-qa-report' ? primary : secondary;

    const suiteIds = new Set(suiteRes.metadata.caseIds ?? []);
    const reportIds = new Set(reportRes.metadata.caseIds ?? []);

    for (const id of suiteIds) {
      if (reportIds.has(id)) {
        matchedIds.push(id);
      } else {
        pairErrors.push({
          code: 'PAIR_CASE_MISSING_IN_REPORT',
          path: 'qa-report.json$.cases',
          message: msg(
            locale,
            `스위트 케이스 "${id}"가 qa-report.json에 누락되었습니다. 미실행 케이스는 통과로 처리되지 않습니다.`,
            `Suite case "${id}" is missing from qa-report.json. Omitted cases never count as passes.`,
          ),
        });
      }
    }

    for (const id of reportIds) {
      if (!suiteIds.has(id)) {
        pairErrors.push({
          code: 'PAIR_ORPHAN_REPORT_CASE',
          path: 'qa-report.json$.cases',
          message: msg(
            locale,
            `qa-report.json의 케이스 "${id}"가 suite.json에 존재하지 않습니다.`,
            `Report case "${id}" does not exist in suite.json.`,
          ),
        });
      }
    }

    if (
      suiteRes.metadata.suiteId &&
      reportRes.metadata.suiteId &&
      suiteRes.metadata.suiteId !== reportRes.metadata.suiteId
    ) {
      pairErrors.push({
        code: 'PAIR_SUITE_ID_MISMATCH',
        path: 'qa-report.json$.suiteId',
        message: msg(
          locale,
          `suiteId 불일치: suite.json("${suiteRes.metadata.suiteId}") ≠ qa-report.json("${reportRes.metadata.suiteId}").`,
          `suiteId mismatch: suite.json ("${suiteRes.metadata.suiteId}") != qa-report.json ("${reportRes.metadata.suiteId}").`,
        ),
      });
    }

    if (reportRes.metadata.suiteHash && SHA256_HEX_RE.test(reportRes.metadata.suiteHash)) {
      pairWarnings.push({
        code: 'PAIR_HASH_DISK_REMINDER',
        path: 'qa-report.json$.suiteHash',
        message: msg(
          locale,
          'suiteHash 형식(64-hex SHA-256)과 케이스 ID 매핑을 확인했습니다. 디스크 원본 바이트 일치 여부는 demo-video replay --dry-run에서 최종 검증됩니다.',
          'Verified 64-hex SHA-256 suiteHash format and case ID alignment. Exact on-disk byte hashing is verified by demo-video replay --dry-run.',
        ),
      });
    }

    const valid = primary.valid && secondary.valid && pairErrors.length === 0;
    const firstCase = matchedIds[0] ?? suiteRes.metadata.caseIds?.[0] ?? 'TC-001';
    return {
      valid,
      pairKind: 'suite-and-report',
      pairLabel: getPairLabel('suite-and-report', locale),
      summary: valid
        ? msg(
            locale,
            `2파일 쌍 검증 통과 (${matchedIds.length}개 케이스 ID 일치).`,
            `Two-file pair valid (${matchedIds.length} matching case ID${matchedIds.length === 1 ? '' : 's'}).`,
          )
        : msg(
            locale,
            `2파일 쌍 검증 실패 (교차 오류 ${pairErrors.length}건 · 개별 오류 ${primary.errors.length + secondary.errors.length}건).`,
            `Two-file pair failed (${pairErrors.length} cross-contract error${pairErrors.length === 1 ? '' : 's'}, ${primary.errors.length + secondary.errors.length} schema error${primary.errors.length + secondary.errors.length === 1 ? '' : 's'}).`,
          ),
      primary,
      secondary,
      matchedIds,
      errors: pairErrors,
      warnings: pairWarnings,
      nextCommand: valid
        ? `npx @ihyeon/demo-video replay ./saved-run --case ${firstCase} --out ./demo.mp4 --dry-run`
        : null,
    };
  }

  // 2. Browser Error Log export + Event reference
  if (kinds.has('browser-error-log-export') && kinds.has('error-event-reference')) {
    const exportRaw = primary.contractKind === 'browser-error-log-export' ? primaryRaw : secondaryRaw;
    const refRes = primary.contractKind === 'error-event-reference' ? primary : secondary;

    const parsedExport = parseJsonSafe(exportRaw, locale);
    const refProject = refRes.metadata.project;
    const refEventId = refRes.metadata.eventId;

    if (parsedExport.ok && Array.isArray(parsedExport.data.events) && refProject && refEventId) {
      const events = parsedExport.data.events.filter(isPlainObject);
      const exactMatch = events.find(
        (ev) => ev.project === refProject && ev.eventId === refEventId,
      );
      if (exactMatch) {
        matchedIds.push(`${refProject}/${refEventId}`);
      } else {
        const sameEventOtherProject = events.find((ev) => ev.eventId === refEventId);
        if (sameEventOtherProject && isNonEmptyString(sameEventOtherProject.project)) {
          pairErrors.push({
            code: 'PAIR_PROJECT_MISMATCH',
            path: 'reference$.project',
            message: msg(
              locale,
              `eventId "${refEventId}"는 찾았지만 project가 다릅니다 (참조: "${refProject}", 내보내기: "${sameEventOtherProject.project}").`,
              `Found eventId "${refEventId}", but project mismatches (reference: "${refProject}", export: "${sameEventOtherProject.project}").`,
            ),
          });
        } else {
          pairErrors.push({
            code: 'PAIR_EVENT_NOT_FOUND',
            path: 'reference$.eventId',
            message: msg(
              locale,
              `내보내기 이벤트에서 { project: "${refProject}", eventId: "${refEventId}" }를 찾지 못했습니다.`,
              `Could not find { project: "${refProject}", eventId: "${refEventId}" } in the exported events.`,
            ),
          });
        }
      }
    }

    const valid = primary.valid && secondary.valid && pairErrors.length === 0;
    const refJson =
      refProject && refEventId
        ? JSON.stringify({ project: refProject, eventId: refEventId })
        : '{"project":"...","eventId":"..."}';

    return {
      valid,
      pairKind: 'export-and-reference',
      pairLabel: getPairLabel('export-and-reference', locale),
      summary: valid
        ? msg(
            locale,
            `오류 참조 조회 일치: ${refProject} / ${refEventId}`,
            `Error reference lookup matched: ${refProject} / ${refEventId}`,
          )
        : msg(
            locale,
            `오류 참조 조회 실패 (교차 오류 ${pairErrors.length}건 · 개별 오류 ${primary.errors.length + secondary.errors.length}건).`,
            `Error reference lookup failed (${pairErrors.length} cross-contract error${pairErrors.length === 1 ? '' : 's'}, ${primary.errors.length + secondary.errors.length} schema error${primary.errors.length + secondary.errors.length === 1 ? '' : 's'}).`,
          ),
      primary,
      secondary,
      matchedIds,
      errors: pairErrors,
      warnings: pairWarnings,
      nextCommand: valid
        ? `npx @ihyeon/error-to-test trace ./analysis --reference '${refJson}' --format json`
        : null,
    };
  }

  // 3. Browser Error Log export + Error to Test profile
  if (kinds.has('browser-error-log-export') && kinds.has('error-to-test-profile')) {
    const exportRaw = primary.contractKind === 'browser-error-log-export' ? primaryRaw : secondaryRaw;
    const profileRaw = primary.contractKind === 'error-to-test-profile' ? primaryRaw : secondaryRaw;

    const parsedExport = parseJsonSafe(exportRaw, locale);
    const parsedProfile = parseJsonSafe(profileRaw, locale);

    if (
      parsedExport.ok &&
      parsedProfile.ok &&
      Array.isArray(parsedExport.data.events) &&
      Array.isArray(parsedProfile.data.scenarios)
    ) {
      const events = parsedExport.data.events.filter(isPlainObject);
      const scenarios = parsedProfile.data.scenarios.filter(isPlainObject);

      for (const scenario of scenarios) {
        const scenarioId = isNonEmptyString(scenario.id) ? scenario.id : 'unknown';
        const matchObj = isPlainObject(scenario.match) ? scenario.match : null;
        if (!matchObj) continue;
        const hits = events.filter((ev) => doesProfileMatchEvent(matchObj, ev));
        if (hits.length > 0) {
          matchedIds.push(scenarioId);
        } else {
          pairWarnings.push({
            code: 'PAIR_SCENARIO_NO_MATCH',
            path: `profile.json$.scenarios[${scenarioId}]`,
            message: msg(
              locale,
              `시나리오 "${scenarioId}"의 match 조건에 일치하는 이벤트가 내보내기 JSON에 없습니다.`,
              `Scenario "${scenarioId}" match rules hit 0 events in the exported error log.`,
            ),
          });
        }
      }

      if (matchedIds.length === 0 && scenarios.length > 0) {
        pairErrors.push({
          code: 'PAIR_ZERO_PROFILE_MATCHES',
          path: 'profile.json$.scenarios',
          message: msg(
            locale,
            '프로필의 어떤 시나리오도 내보내기 JSON의 이벤트와 일치하지 않았습니다.',
            'No scenario in the profile matched any event in the error log export.',
          ),
        });
      }
    }

    const valid = primary.valid && secondary.valid && pairErrors.length === 0;
    return {
      valid,
      pairKind: 'export-and-profile',
      pairLabel: getPairLabel('export-and-profile', locale),
      summary: valid
        ? msg(
            locale,
            `내보내기 ↔ 프로필 매칭 통과 (${matchedIds.length}개 시나리오 일치).`,
            `Export ↔ profile check passed (${matchedIds.length} matching scenario${matchedIds.length === 1 ? '' : 's'}).`,
          )
        : msg(
            locale,
            `내보내기 ↔ 프로필 매칭 실패 (교차 오류 ${pairErrors.length}건 · 개별 오류 ${primary.errors.length + secondary.errors.length}건).`,
            `Export ↔ profile check failed (${pairErrors.length} cross-contract error${pairErrors.length === 1 ? '' : 's'}, ${primary.errors.length + secondary.errors.length} schema error${primary.errors.length + secondary.errors.length === 1 ? '' : 's'}).`,
          ),
      primary,
      secondary,
      matchedIds,
      errors: pairErrors,
      warnings: pairWarnings,
      nextCommand: valid
        ? 'npx @ihyeon/error-to-test analyze --input errors.json --profile profile.json --out .qa/analysis'
        : null,
    };
  }

  // 4. Perf Median report-1 + budget-1
  if (kinds.has('perf-median/report-1') && kinds.has('perf-median/budget-1')) {
    const reportRaw = primary.contractKind === 'perf-median/report-1' ? primaryRaw : secondaryRaw;
    const budgetIsPrimary = primary.contractKind === 'perf-median/budget-1';
    const budgetRaw = budgetIsPrimary ? primaryRaw : secondaryRaw;
    const budgetResult = budgetIsPrimary ? primary : secondary;

    const parsedReport = parseJsonSafe(reportRaw, locale);
    const parsedBudget = parseJsonSafe(budgetRaw, locale);

    if (budgetResult.valid && parsedReport.ok && parsedBudget.ok && isPlainObject(parsedReport.data.summary)) {
      const summary = parsedReport.data.summary;
      const budget = parsedBudget.data;
      const scores = isPlainObject(summary.scores) ? summary.scores : null;
      const vitals = isPlainObject(summary.vitals) ? summary.vitals : null;
      const transfer = isPlainObject(summary.transferBytes) ? summary.transferBytes : null;

      const missingMetric = (field: string) => {
        pairErrors.push({
          code: 'PAIR_BUDGET_UNMEASURED',
          path: `budget.json$.${field}`,
          message: msg(locale,
            `${field} 기준을 확인할 측정값이 없습니다. 해당 지표를 다시 측정하세요.`,
            `Cannot evaluate ${field} because the metric was not measured.`),
        });
      };
      const checkMin = (field: string, actual: number | null, unit: string) => {
        const limit = budget[field];
        if (typeof limit !== 'number' || !Number.isFinite(limit)) return;
        if (actual === null) return missingMetric(field);
        if (actual < limit) {
          pairErrors.push({
            code: 'PAIR_BUDGET_VIOLATION',
            path: `budget.json$.${field}`,
            message: msg(
              locale,
              `${field} 예산 위반: 보고서 중앙값(${actual}${unit})이 최소 기준(${limit}${unit})보다 낮습니다.`,
              `${field} budget violation: report median (${actual}${unit}) is below minimum (${limit}${unit}).`,
            ),
          });
        } else {
          matchedIds.push(field);
        }
      };

      const checkMax = (field: string, actual: number | null, unit: string) => {
        const limit = budget[field];
        if (typeof limit !== 'number' || !Number.isFinite(limit)) return;
        if (actual === null) return missingMetric(field);
        if (actual > limit) {
          pairErrors.push({
            code: 'PAIR_BUDGET_VIOLATION',
            path: `budget.json$.${field}`,
            message: msg(
              locale,
              `${field} 예산 초과: 보고서 중앙값(${actual}${unit})이 상한(${limit}${unit})을 넘었습니다.`,
              `${field} budget exceeded: report median (${actual}${unit}) exceeds limit (${limit}${unit}).`,
            ),
          });
        } else {
          matchedIds.push(field);
        }
      };

      // Scores
      checkMin('minPerformanceScore', scores ? readMedianNumber(scores.performance) : null, ' pts');
      checkMin('minAccessibilityScore', scores ? readMedianNumber(scores.accessibility) : null, ' pts');
      checkMin('minBestPracticesScore', scores ? readMedianNumber(scores.bestPractices) : null, ' pts');

      // Vitals
      checkMax('maxFcpMs', vitals ? readMedianNumber(vitals.fcpMs) : null, ' ms');
      checkMax('maxLcpMs', vitals ? readMedianNumber(vitals.lcpMs) : null, ' ms');
      checkMax('maxTbtMs', vitals ? readMedianNumber(vitals.tbtMs) : null, ' ms');
      checkMax('maxCls', vitals ? readMedianNumber(vitals.cls) : null, '');
      checkMax('maxSpeedIndexMs', vitals ? readMedianNumber(vitals.speedIndexMs) : null, ' ms');

      // Transfer bytes (KB thresholds from perf-median/budget-1)
      const transferKbChecks = [
        ['maxTotalTransferKB', 'total'],
        ['maxScriptTransferKB', 'script'],
        ['maxStylesheetTransferKB', 'stylesheet'],
        ['maxFontTransferKB', 'font'],
        ['maxImageTransferKB', 'image'],
        ['maxMediaTransferKB', 'media'],
      ] as const;
      for (const [budgetField, transferKey] of transferKbChecks) {
        const actualBytes = transfer ? readMedianNumber(transfer[transferKey]) : null;
        const actualKb = actualBytes !== null ? roundToDecimals(actualBytes / 1024, 2) : null;
        checkMax(budgetField, actualKb, ' KB');
      }

      const presentDeltaKeys = Object.keys(budget).filter(
        (k) => BUDGET_DELTA_KEYS.has(k) && budget[k] !== undefined,
      );
      if (presentDeltaKeys.length > 0) {
        pairWarnings.push({
          code: 'PAIR_DELTA_THRESHOLDS_SKIPPED',
          path: 'budget.json$',
          message: msg(
            locale,
            `회귀 변화량 임계값(${presentDeltaKeys.join(', ')})은 기준선+현재 2개 보고서를 비교하는 perf-median compare에서 평가됩니다.`,
            `Regression delta threshold${presentDeltaKeys.length === 1 ? '' : 's'} (${presentDeltaKeys.join(', ')}) require comparing baseline and current reports with perf-median compare.`,
          ),
        });
      }
    }

    const valid = primary.valid && secondary.valid && pairErrors.length === 0;
    return {
      valid,
      pairKind: 'perf-report+budget',
      pairLabel: getPairLabel('perf-report+budget', locale),
      summary: valid
        ? msg(
            locale,
            `성능 예산 검증 통과 (${matchedIds.length}개 절대 임계값 충족).`,
            `Performance budget check passed (${matchedIds.length} absolute threshold${matchedIds.length === 1 ? '' : 's'} satisfied).`,
          )
        : msg(
            locale,
            `성능 예산 검증 실패 (예산 위반 ${pairErrors.length}건 · 개별 오류 ${primary.errors.length + secondary.errors.length}건).`,
            `Performance budget check failed (${pairErrors.length} budget violation${pairErrors.length === 1 ? '' : 's'}, ${primary.errors.length + secondary.errors.length} schema error${primary.errors.length + secondary.errors.length === 1 ? '' : 's'}).`,
          ),
      primary,
      secondary,
      matchedIds,
      errors: pairErrors,
      warnings: pairWarnings,
      nextCommand: valid
        ? 'npx @ihyeon/perf-median compare ./baseline.json ./current.json --budget ./budget.json --format html'
        : null,
    };
  }

  // 5. A11y Gate report-1 + baseline-1
  if (kinds.has('a11y-gate/report-1') && kinds.has('a11y-gate/baseline-1')) {
    const reportRaw = primary.contractKind === 'a11y-gate/report-1' ? primaryRaw : secondaryRaw;
    const baselineRaw = primary.contractKind === 'a11y-gate/baseline-1' ? primaryRaw : secondaryRaw;

    const parsedReport = parseJsonSafe(reportRaw, locale);
    const parsedBaseline = parseJsonSafe(baselineRaw, locale);

    let newViolationCount = 0;
    let persistedCount = 0;
    let waivedCount = 0;
    let resolvedCount = 0;
    let unscannedCount = 0;
    let expiredWaiverCount = 0;

    if (
      parsedReport.ok &&
      parsedBaseline.ok &&
      Array.isArray(parsedReport.data.violations) &&
      Array.isArray(parsedBaseline.data.entries)
    ) {
      const nowMs = Date.now();
      const dedupedViolations: PlainObject[] = [];
      const seenCurrent = new Set<string>();
      for (const rawViolation of parsedReport.data.violations) {
        if (!isPlainObject(rawViolation)) continue;
        const fp = isNonEmptyString(rawViolation.fingerprint) ? rawViolation.fingerprint : '';
        if (fp) {
          if (seenCurrent.has(fp)) continue;
          seenCurrent.add(fp);
        }
        dedupedViolations.push(rawViolation);
      }

      const allWaivers = Array.isArray(parsedBaseline.data.waivers)
        ? parsedBaseline.data.waivers.filter(isPlainObject)
        : [];
      const activeWaivers: PlainObject[] = [];

      allWaivers.forEach((waiver, idx) => {
        if (isNonEmptyString(waiver.expiresAt)) {
          const expiresMs = parseA11yExpirationMs(waiver.expiresAt);
          if (expiresMs !== null && expiresMs < nowMs) {
            expiredWaiverCount += 1;
            const matchedHits = dedupedViolations.filter((v) => matchesA11yWaiver(v, waiver)).length;
            const label = isNonEmptyString(waiver.id)
              ? waiver.id
              : isNonEmptyString(waiver.ruleId)
                ? waiver.ruleId
                : `#${idx}`;
            pairErrors.push({
              code: 'PAIR_A11Y_EXPIRED_WAIVER',
              path: `a11y-baseline.json$.waivers[${idx}].expiresAt`,
              message: msg(
                locale,
                `만료된 면제 "${label}" (만료일: ${waiver.expiresAt}, 일치 위반 ${matchedHits}건): 기준선 갱신 또는 접근성 수정이 필요합니다.`,
                `Expired waiver "${label}" (expired ${waiver.expiresAt}, matched ${matchedHits} current violation${matchedHits === 1 ? '' : 's'}): remediate or renew before merging.`,
              ),
            });
            return;
          }
        }
        activeWaivers.push(waiver);
      });

      const baselineEntries = parsedBaseline.data.entries.filter(isPlainObject);
      const baselineFingerprints = new Set<string>();
      for (const entry of baselineEntries) {
        if (isNonEmptyString(entry.fingerprint)) {
          baselineFingerprints.add(entry.fingerprint);
        }
      }

      dedupedViolations.forEach((violation, idx) => {
        const fp = isNonEmptyString(violation.fingerprint) ? violation.fingerprint : `v-${idx}`;
        const ruleId = isNonEmptyString(violation.ruleId) ? violation.ruleId : 'unknown-rule';
        const impact = isNonEmptyString(violation.impact) ? violation.impact : 'unknown';
        const route = isNonEmptyString(violation.route) ? violation.route : '/';
        const theme = isNonEmptyString(violation.theme) ? violation.theme : '?';
        const viewport = isNonEmptyString(violation.viewport) ? violation.viewport : '?';

        const matchedWaiver = activeWaivers.find((w) => matchesA11yWaiver(violation, w));
        if (matchedWaiver) {
          waivedCount += 1;
          const waiverTag = isNonEmptyString(matchedWaiver.id) ? matchedWaiver.id : ruleId;
          matchedIds.push(`waived:${waiverTag}`);
          return;
        }
        if (baselineFingerprints.has(fp)) {
          persistedCount += 1;
          matchedIds.push(`baseline:${fp}`);
          return;
        }
        newViolationCount += 1;
        pairErrors.push({
          code: 'PAIR_A11Y_NEW_VIOLATION',
          path: `a11y-report.json$.violations[${idx}]`,
          message: msg(
            locale,
            `신규 접근성 위반 [${impact}] ${ruleId} (${route} · ${theme}/${viewport}, fingerprint: ${fp}) — 기준선과 활성 면제에 없습니다.`,
            `New accessibility violation [${impact}] ${ruleId} (${route} · ${theme}/${viewport}, fingerprint: ${fp}) — not covered by baseline or active waivers.`,
          ),
        });
      });

      const evaluatedRules = new Map<string, Set<string>>();
      if (Array.isArray(parsedReport.data.targets)) {
        for (const target of parsedReport.data.targets) {
          if (!isPlainObject(target)) continue;
          const key = a11yTargetKey(target);
          if (key === null || !Array.isArray(target.evaluatedRules) || !target.evaluatedRules.every(isNonEmptyString)) continue;
          const rules = evaluatedRules.get(key) ?? new Set<string>();
          for (const rule of target.evaluatedRules) rules.add(rule);
          evaluatedRules.set(key, rules);
        }
      }
      for (const entry of baselineEntries) {
        if (!isNonEmptyString(entry.fingerprint) || seenCurrent.has(entry.fingerprint)) continue;
        const key = a11yTargetKey(entry);
        if (key !== null && isNonEmptyString(entry.ruleId) && evaluatedRules.get(key)?.has(entry.ruleId)) {
          resolvedCount += 1;
          matchedIds.push(`resolved:${entry.fingerprint}`);
        } else {
          unscannedCount += 1;
          matchedIds.push(`unscanned:${entry.fingerprint}`);
        }
      }

      if (matchedIds.length === 0 && pairErrors.length === 0) {
        matchedIds.push(
          msg(locale, '신규 위반 0건 · 만료 면제 0건', '0 new violations · 0 expired waivers'),
        );
      }
    }

    const valid = primary.valid && secondary.valid && pairErrors.length === 0;
    const coverageNote = unscannedCount
      ? msg(locale, ` · 미검사 ${unscannedCount}건`, `, ${unscannedCount} unscanned`)
      : '';
    return {
      valid,
      pairKind: 'a11y-report+baseline',
      pairLabel: getPairLabel('a11y-report+baseline', locale),
      summary: valid
        ? msg(
            locale,
            `접근성 회귀 게이트 통과 (신규 0건 · 기존 ${persistedCount}건 · 면제 ${waivedCount}건 · 해결 ${resolvedCount}건${coverageNote}).`,
            `Accessibility regression gate passed (0 new, ${persistedCount} persisted, ${waivedCount} waived, ${resolvedCount} resolved${coverageNote}).`,
          )
        : msg(
            locale,
            `접근성 회귀 게이트 실패 (신규 위반 ${newViolationCount}건 · 만료 면제 ${expiredWaiverCount}건 · 스키마 오류 ${primary.errors.length + secondary.errors.length}건${coverageNote}).`,
            `Accessibility regression gate failed (${newViolationCount} new violation${newViolationCount === 1 ? '' : 's'}, ${expiredWaiverCount} expired waiver${expiredWaiverCount === 1 ? '' : 's'}, ${primary.errors.length + secondary.errors.length} schema error${primary.errors.length + secondary.errors.length === 1 ? '' : 's'}${coverageNote}).`,
          ),
      primary,
      secondary,
      matchedIds,
      errors: pairErrors,
      warnings: pairWarnings,
      nextCommand: valid
        ? 'npx -y @ihyeon/a11y-gate compare ./a11y-baseline.json ./a11y-report.json --format html --out ./a11y-diff.html'
        : null,
    };
  }

  // Unsupported pair combination
  pairErrors.push({
    code: 'UNSUPPORTED_PAIR',
    path: '$',
    message: msg(
      locale,
      '지원되는 쌍 조합은 (1) flow-qa/suite-1 + flow-qa/report-1, (2) Browser Error Log v1 + { project, eventId } 참조, (3) Browser Error Log v1 + error-to-test/profile-1, (4) perf-median/report-1 + perf-median/budget-1, (5) a11y-gate/report-1 + a11y-gate/baseline-1입니다.',
      'Supported pairs are: (1) flow-qa/suite-1 + flow-qa/report-1, (2) Browser Error Log v1 + { project, eventId } reference, (3) Browser Error Log v1 + error-to-test/profile-1, (4) perf-median/report-1 + perf-median/budget-1, or (5) a11y-gate/report-1 + a11y-gate/baseline-1.',
    ),
  });

  return {
    valid: false,
    pairKind: 'unsupported',
    pairLabel: getPairLabel('unsupported', locale),
    summary: msg(
      locale,
      '두 JSON 간의 교차 검사 조합을 인식하지 못했습니다.',
      'These two JSON contracts do not form a supported cross-contract pair.',
    ),
    primary,
    secondary,
    matchedIds,
    errors: pairErrors,
    warnings: pairWarnings,
    nextCommand: null,
  };
}

const SAMPLE_PERF_REPORT_JSON = JSON.stringify(
  {
    schemaVersion: 'perf-median/report-1',
    toolVersion: '0.1.2',
    measuredAt: '2026-12-18T03:00:00.000Z',
    url: 'http://127.0.0.1:4173/',
    path: '/',
    preset: 'desktop',
    runsRequested: 3,
    warmupRuns: 1,
    environment: {
      os: 'darwin',
      arch: 'arm64',
      nodeVersion: 'v22.22.3',
      cpuCount: 10,
      browserVersion: 'Chrome/134.0.0.0',
      browserUserAgent: 'Mozilla/5.0 HeadlessChrome/134.0.0.0',
      lighthouseVersion: '12.4.0',
      preset: 'desktop',
      path: '/',
      fingerprint: '4e8c1f2b9a7d6c5e3f1a2b4c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e',
    },
    runs: [
      {
        index: 1,
        fetchedAt: '2026-12-18T03:00:01.000Z',
        scores: { performance: 96, accessibility: 100, bestPractices: 100, seo: 100 },
        vitals: { fcpMs: 420, lcpMs: 920, tbtMs: 25, cls: 0.004, speedIndexMs: 680 },
        transferBytes: { total: 148000, script: 52000, stylesheet: 18000, font: 42000, image: 24000, media: 0, document: 10000, other: 2000 },
      },
      {
        index: 2,
        fetchedAt: '2026-12-18T03:00:06.000Z',
        scores: { performance: 97, accessibility: 100, bestPractices: 100, seo: 100 },
        vitals: { fcpMs: 405, lcpMs: 890, tbtMs: 20, cls: 0.004, speedIndexMs: 650 },
        transferBytes: { total: 146500, script: 51500, stylesheet: 18000, font: 42000, image: 23000, media: 0, document: 10000, other: 2000 },
      },
      {
        index: 3,
        fetchedAt: '2026-12-18T03:00:11.000Z',
        scores: { performance: 95, accessibility: 100, bestPractices: 100, seo: 100 },
        vitals: { fcpMs: 435, lcpMs: 950, tbtMs: 30, cls: 0.006, speedIndexMs: 710 },
        transferBytes: { total: 149200, script: 52800, stylesheet: 18000, font: 42000, image: 24400, media: 0, document: 10000, other: 2000 },
      },
    ],
    summary: {
      scores: {
        performance: { count: 3, median: 96, min: 95, max: 97, p25: 95.5, p75: 96.5, iqr: 1 },
        accessibility: { count: 3, median: 100, min: 100, max: 100, p25: 100, p75: 100, iqr: 0 },
        bestPractices: { count: 3, median: 100, min: 100, max: 100, p25: 100, p75: 100, iqr: 0 },
        seo: { count: 3, median: 100, min: 100, max: 100, p25: 100, p75: 100, iqr: 0 },
      },
      vitals: {
        fcpMs: { count: 3, median: 420, min: 405, max: 435, p25: 412.5, p75: 427.5, iqr: 15 },
        lcpMs: { count: 3, median: 920, min: 890, max: 950, p25: 905, p75: 935, iqr: 30 },
        tbtMs: { count: 3, median: 25, min: 20, max: 30, p25: 22.5, p75: 27.5, iqr: 5 },
        cls: { count: 3, median: 0.004, min: 0.004, max: 0.006, p25: 0.004, p75: 0.005, iqr: 0.001 },
        speedIndexMs: { count: 3, median: 680, min: 650, max: 710, p25: 665, p75: 695, iqr: 30 },
      },
      transferBytes: {
        total: { count: 3, median: 148000, min: 146500, max: 149200, p25: 147250, p75: 148600, iqr: 1350 },
        script: { count: 3, median: 52000, min: 51500, max: 52800, p25: 51750, p75: 52400, iqr: 650 },
        stylesheet: { count: 3, median: 18000, min: 18000, max: 18000, p25: 18000, p75: 18000, iqr: 0 },
        font: { count: 3, median: 42000, min: 42000, max: 42000, p25: 42000, p75: 42000, iqr: 0 },
        image: { count: 3, median: 24000, min: 23000, max: 24400, p25: 23500, p75: 24200, iqr: 700 },
        media: { count: 3, median: 0, min: 0, max: 0, p25: 0, p75: 0, iqr: 0 },
        document: { count: 3, median: 10000, min: 10000, max: 10000, p25: 10000, p75: 10000, iqr: 0 },
        other: { count: 3, median: 2000, min: 2000, max: 2000, p25: 2000, p75: 2000, iqr: 0 },
      },
    },
  },
  null,
  2,
);

const SAMPLE_PERF_BUDGET_JSON = JSON.stringify(
  {
    schemaVersion: 'perf-median/budget-1',
    minPerformanceScore: 90,
    maxFcpMs: 1200,
    maxLcpMs: 1800,
    maxTbtMs: 150,
    maxCls: 0.05,
    maxSpeedIndexMs: 1500,
    maxTotalTransferKB: 250,
    maxScriptTransferKB: 100,
  },
  null,
  2,
);

const SAMPLE_WEBVIEW_TIMELINE_JSON = JSON.stringify(
  {
    schemaVersion: 'webview-bridge-mock/timeline-1',
    exportedAt: '2026-12-18T03:05:00.000Z',
    safeArea: { top: 59, right: 0, bottom: 34, left: 0 },
    activeScenario: 'payment-success',
    maxTimelineEntries: 200,
    totalRecorded: 2,
    evictedCount: 0,
    entries: [
      {
        id: 'evt-1',
        seq: 1,
        timestamp: '2026-12-18T03:04:58.120Z',
        direction: 'web->native',
        adapter: 'ios-webkit',
        channel: 'requestPayment',
        payload: { orderId: 'ORD-2421', amount: 12000 },
        matchedRuleId: 'payment-success-rule',
        status: 'ok',
      },
      {
        id: 'evt-2',
        seq: 2,
        timestamp: '2026-12-18T03:04:58.240Z',
        direction: 'native->web',
        adapter: 'native-reply',
        channel: 'native:paymentResult',
        payload: { status: 'succeeded', receiptId: 'rcpt_mock_001' },
        durationMs: 120,
        status: 'ok',
      },
    ],
  },
  null,
  2,
);

const SAMPLE_A11Y_REPORT_JSON = JSON.stringify(
  {
    schemaVersion: 'a11y-gate/report-1',
    generatedAt: '2026-12-21T02:00:00.000Z',
    toolVersion: '0.1.0',
    origin: 'http://127.0.0.1:4173',
    routes: ['/'],
    themes: ['light', 'dark'],
    viewports: [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile', width: 390, height: 844 },
    ],
    tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    axeVersion: '4.14.1',
    targets: [
      {
        route: '/',
        url: 'http://127.0.0.1:4173/',
        theme: 'light',
        viewport: 'desktop',
        width: 1280,
        height: 800,
        violationCount: 0,
        passesCount: 38,
        incompleteCount: 0,
        durationMs: 210,
      },
      {
        route: '/',
        url: 'http://127.0.0.1:4173/',
        theme: 'light',
        viewport: 'mobile',
        width: 390,
        height: 844,
        violationCount: 0,
        passesCount: 38,
        incompleteCount: 0,
        durationMs: 195,
      },
      {
        route: '/',
        url: 'http://127.0.0.1:4173/',
        theme: 'dark',
        viewport: 'desktop',
        width: 1280,
        height: 800,
        violationCount: 0,
        passesCount: 38,
        incompleteCount: 0,
        durationMs: 205,
      },
      {
        route: '/',
        url: 'http://127.0.0.1:4173/',
        theme: 'dark',
        viewport: 'mobile',
        width: 390,
        height: 844,
        violationCount: 0,
        passesCount: 38,
        incompleteCount: 0,
        durationMs: 190,
      },
    ],
    summary: {
      totalTargets: 4,
      totalViolations: 0,
      byImpact: { critical: 0, serious: 0, moderate: 0, minor: 0, unknown: 0 },
      byTheme: { light: 0, dark: 0 },
    },
    violations: [],
  },
  null,
  2,
);

const SAMPLE_A11Y_BASELINE_JSON = JSON.stringify(
  {
    schemaVersion: 'a11y-gate/baseline-1',
    generatedAt: '2026-12-20T09:00:00.000Z',
    entries: [
      {
        fingerprint: 'a4f91c2e7b08d513',
        route: '/legacy-banner',
        theme: 'dark',
        viewport: 'mobile',
        ruleId: 'color-contrast',
        impact: 'serious',
        target: ['.promo-banner > .caption'],
        reason: 'Tracked for Q1 design token migration',
      },
    ],
    waivers: [
      {
        id: 'waiver-third-party-embed',
        ruleId: 'frame-title',
        route: '/checkout',
        selector: 'iframe.payment-widget',
        reason: 'Waiting for upstream PSP iframe title attribute release',
        expiresAt: '2099-12-31',
      },
    ],
  },
  null,
  2,
);

export const CONTRACT_PRESETS: readonly SamplePreset[] = [
  {
    id: 'bel-export',
    mode: 'single',
    label: {
      ko: 'Browser Error Log v1 샘플',
      en: 'Browser Error Log v1 sample',
    },
    description: {
      ko: '합성 Return Desk 503 이벤트가 포함된 Protocol v1 내보내기 JSON',
      en: 'Protocol v1 export with a synthetic Return Desk 503 event',
    },
    primaryJson: JSON.stringify(
      {
        schemaVersion: 1,
        events: [
          {
            project: 'return-desk',
            eventId: 'evt_ret2421_503',
            type: 'network',
            message: 'POST /api/returns/RET-2421/approve failed (503)',
            timestamp: '2026-12-14T01:30:00.000Z',
            page: '/returns/RET-2421',
            environment: 'qa-pr',
            release: '0.4.6',
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: 'flow-qa-pair',
    mode: 'pair',
    label: {
      ko: 'Flow QA suite + report 쌍',
      en: 'Flow QA suite + report pair',
    },
    description: {
      ko: 'Demo Video 2파일 핸드오프(suite.json + qa-report.json) 교차 검증 샘플',
      en: 'Two-file Demo Video handoff (suite.json + qa-report.json) pair check',
    },
    primaryJson: JSON.stringify(
      {
        schemaVersion: 'flow-qa/suite-1',
        id: 'return-desk-approval-suite',
        cases: [
          {
            id: 'case-ret-2421-approve',
            title: 'Approve return RET-2421 after recovery',
            steps: [
              { type: 'open', path: '/returns/RET-2421' },
              {
                type: 'click',
                locator: { by: 'role', value: 'button', name: 'Approve' },
              },
              {
                type: 'assertText',
                locator: { by: 'role', value: 'status' },
                expected: 'Approved',
              },
            ],
          },
        ],
      },
      null,
      2,
    ),
    secondaryJson: JSON.stringify(
      {
        schemaVersion: 'flow-qa/report-1',
        runId: 'run-20261214-recovered',
        suiteId: 'return-desk-approval-suite',
        suiteHash: '9c41f7b8e10d4a2b6f3c8e5d1a904f7b2c6e8d013579bdf02468ace13579a73e',
        cases: [
          {
            id: 'case-ret-2421-approve',
            status: 'passed',
            durationMs: 1420,
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: 'perf-report',
    mode: 'single',
    label: {
      ko: 'Perf Median report-1',
      en: 'Perf Median report-1',
    },
    description: {
      ko: '3회 반복 측정 중앙값·바이탈·전송량·환경 지문이 담긴 perf-median/report-1 샘플',
      en: '3-run median perf-median/report-1 sample with vitals, transfer bytes and environment fingerprint',
    },
    primaryJson: SAMPLE_PERF_REPORT_JSON,
  },
  {
    id: 'perf-budget',
    mode: 'single',
    label: {
      ko: 'Perf Median budget-1',
      en: 'Perf Median budget-1',
    },
    description: {
      ko: '성능 점수·Core Web Vitals·전송량 상한이 정의된 perf-median/budget-1 샘플',
      en: 'perf-median/budget-1 sample defining score, Core Web Vitals and transfer ceilings',
    },
    primaryJson: SAMPLE_PERF_BUDGET_JSON,
  },
  {
    id: 'perf-report-budget-pair',
    mode: 'pair',
    label: {
      ko: 'Perf report + budget 쌍',
      en: 'Perf report + budget pair',
    },
    description: {
      ko: 'perf-median/report-1 중앙값을 perf-median/budget-1 절대 임계값과 교차 검증하는 샘플',
      en: 'Cross-contract pair evaluating perf-median/report-1 medians against perf-median/budget-1 thresholds',
    },
    primaryJson: SAMPLE_PERF_REPORT_JSON,
    secondaryJson: SAMPLE_PERF_BUDGET_JSON,
  },
  {
    id: 'webview-timeline',
    mode: 'single',
    label: {
      ko: 'WebView timeline-1',
      en: 'WebView timeline-1',
    },
    description: {
      ko: 'iOS WKWebView 결제 요청 및 네이티브 응답 왕복이 기록된 webview-bridge-mock/timeline-1 샘플',
      en: 'webview-bridge-mock/timeline-1 sample capturing an iOS WKWebView payment request and native reply',
    },
    primaryJson: SAMPLE_WEBVIEW_TIMELINE_JSON,
  },
  {
    id: 'a11y-report',
    mode: 'single',
    label: {
      ko: 'A11y Gate report-1',
      en: 'A11y Gate report-1',
    },
    description: {
      ko: 'Light/Dark × Desktop/Mobile 4개 매트릭스에서 WCAG 2.0/2.1 A/AA 위반 0건을 통과한 a11y-gate/report-1 샘플',
      en: 'Clean a11y-gate/report-1 sample passing WCAG 2.0/2.1 A/AA across 4 Light/Dark × Desktop/Mobile targets',
    },
    primaryJson: SAMPLE_A11Y_REPORT_JSON,
  },
  {
    id: 'a11y-baseline',
    mode: 'single',
    label: {
      ko: 'A11y Gate baseline-1',
      en: 'A11y Gate baseline-1',
    },
    description: {
      ko: '기존 위반 지문 항목과 만료 기한이 있는 활성 면제(waiver)가 포함된 a11y-gate/baseline-1 샘플',
      en: 'a11y-gate/baseline-1 sample with a tracked baseline entry and an active expiring waiver',
    },
    primaryJson: SAMPLE_A11Y_BASELINE_JSON,
  },
  {
    id: 'a11y-report-baseline-pair',
    mode: 'pair',
    label: {
      ko: 'A11y report + baseline 쌍',
      en: 'A11y report + baseline pair',
    },
    description: {
      ko: 'a11y-gate/report-1과 a11y-gate/baseline-1을 대조해 신규 위반·만료 면제·해결 항목을 검사하는 쌍 샘플',
      en: 'Cross-contract pair comparing a11y-gate/report-1 against a11y-gate/baseline-1 for new violations and expired waivers',
    },
    primaryJson: SAMPLE_A11Y_REPORT_JSON,
    secondaryJson: SAMPLE_A11Y_BASELINE_JSON,
  },
  {
    id: 'invalid-sample',
    mode: 'single',
    label: {
      ko: '오류 진단 데모 (잘못된 샘플)',
      en: 'Invalid sample (error demo)',
    },
    description: {
      ko: 'runId 누락, 잘못된 suiteHash, 허용되지 않은 status 오류를 시연',
      en: 'Demonstrates missing runId, malformed suiteHash and invalid case status',
    },
    primaryJson: JSON.stringify(
      {
        schemaVersion: 'flow-qa/report-1',
        runId: '',
        suiteHash: 'not-a-valid-sha256-digest',
        cases: [
          {
            id: 'case-ret-2421-approve',
            status: 'ok-ish',
          },
        ],
      },
      null,
      2,
    ),
  },
];
