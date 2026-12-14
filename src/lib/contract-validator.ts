import type { Locale } from '../data/ecosystem.ts';

export type ContractKind =
  | 'browser-error-log-export'
  | 'error-to-test-profile'
  | 'flow-qa-suite'
  | 'flow-qa-report'
  | 'flow-qa-journey-report'
  | 'error-event-reference'
  | 'unknown';

export type PairCheckKind =
  | 'suite-and-report'
  | 'export-and-reference'
  | 'export-and-profile'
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

export type SamplePresetId = 'bel-export' | 'flow-qa-pair' | 'invalid-sample';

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
              '지원 형식: schemaVersion 1 (events[]), "error-to-test/profile-1", "flow-qa/suite-1", "flow-qa/report-1", "flow-qa/journey-report-1" 또는 { project, eventId } 참조.',
              'Supported schemas: schemaVersion 1 (events[]), "error-to-test/profile-1", "flow-qa/suite-1", "flow-qa/report-1", "flow-qa/journey-report-1", or { project, eventId } reference.',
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

  // Unsupported pair combination
  pairErrors.push({
    code: 'UNSUPPORTED_PAIR',
    path: '$',
    message: msg(
      locale,
      '지원되는 쌍 조합은 (1) flow-qa/suite-1 + flow-qa/report-1, (2) Browser Error Log v1 + { project, eventId } 참조, (3) Browser Error Log v1 + error-to-test/profile-1입니다.',
      'Supported pairs are: (1) flow-qa/suite-1 + flow-qa/report-1, (2) Browser Error Log v1 + { project, eventId } reference, or (3) Browser Error Log v1 + error-to-test/profile-1.',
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
