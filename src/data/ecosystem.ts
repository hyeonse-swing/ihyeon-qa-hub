export type Locale = 'ko' | 'en';

export type PackageId =
  | 'protocol'
  | 'sdk'
  | 'react'
  | 'error-to-test'
  | 'flow-qa'
  | 'return-review-console';

export type StageId = 'capture' | 'triage' | 'verify' | 'reference';

export interface PackageInfo {
  id: PackageId;
  name: string;
  shortName: string;
  version: string;
  stage: StageId;
  runtime: { ko: string; en: string };
  nodeRange: string;
  moduleFormat: string;
  directDeps: string[];
  peerDeps: string[];
  cliBin: string | null;
  contract: { ko: string; en: string };
  role: { ko: string; en: string };
  summary: { ko: string; en: string };
  compatibilityNotes: { ko: string; en: string };
  skillPath: string | null;
  npmUrl: string;
  repoUrl: string;
  sampleCommand: string;
  statusLabel: { ko: string; en: string };
}

export interface PipelineStage {
  id: StageId;
  stepNumber: number;
  title: { ko: string; en: string };
  headline: { ko: string; en: string };
  packages: PackageId[];
  description: { ko: string; en: string };
  handoffKey: string;
  inputLabel: { ko: string; en: string };
  outputLabel: { ko: string; en: string };
  command: string;
  artifactTitle: string;
  artifactCode: string;
  gateNote: { ko: string; en: string };
}

export interface ContractRule {
  id: string;
  title: { ko: string; en: string };
  packages: string;
  summary: { ko: string; en: string };
  guarantee: { ko: string; en: string };
  snippet: string;
}

export interface LoopStep {
  step: number;
  title: { ko: string; en: string };
  packages: string;
  detail: { ko: string; en: string };
  command: string;
  outcome: { ko: string; en: string };
  tone: 'neutral' | 'fail' | 'pass';
}

export const PACKAGES: PackageInfo[] = [
  {
    id: 'protocol',
    name: '@ihyeon/browser-error-log-protocol',
    shortName: 'browser-error-log-protocol',
    version: '0.2.33',
    stage: 'capture',
    runtime: { ko: '브라우저 · Node.js 공통', en: 'Browser · Node.js shared' },
    nodeRange: 'Any ESM / CJS',
    moduleFormat: 'ESM + CJS + d.ts',
    directDeps: [],
    peerDeps: [],
    cliBin: null,
    contract: {
      ko: '이벤트 스키마 v1 · project/eventId 참조 계약',
      en: 'Event schema v1 · project/eventId reference contract',
    },
    role: {
      ko: '공유 이벤트 계약',
      en: 'Shared event contract',
    },
    summary: {
      ko: 'SDK, 자체 수집기, 뷰어와 Error to Test가 같은 구조로 브라우저 오류를 주고받도록 버전이 부여된 이벤트와 쿼리 타입을 정의합니다.',
      en: 'Defines versioned event and query types so the SDK, collector, viewer and Error to Test exchange browser errors under one contract.',
    },
    compatibilityNotes: {
      ko: '@ihyeon/browser-error-log 설치 시 자동 포함됩니다. 커스텀 백엔드나 수집기만 직접 구현할 때 단독으로 설치합니다.',
      en: 'Installed automatically with @ihyeon/browser-error-log. Install directly when implementing a custom collector backend.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/browser-error-log-protocol',
    repoUrl: 'https://github.com/hyeonse-swing/browser-error-log',
    sampleCommand: 'npm install @ihyeon/browser-error-log-protocol',
    statusLabel: { ko: '호환 기준 v1', en: 'Schema v1' },
  },
  {
    id: 'sdk',
    name: '@ihyeon/browser-error-log',
    shortName: 'browser-error-log',
    version: '0.2.33',
    stage: 'capture',
    runtime: { ko: '브라우저 (프레임워크 무관)', en: 'Browser (framework agnostic)' },
    nodeRange: 'Browser ESM / CJS',
    moduleFormat: 'ESM + CJS + d.ts',
    directDeps: ['@ihyeon/browser-error-log-protocol'],
    peerDeps: [],
    cliBin: null,
    contract: {
      ko: '수집 모드(minimal/standard/detailed) · 전송 큐 상한 · 참조 반환',
      en: 'Collection presets (minimal/standard/detailed) · bounded queue · reference return',
    },
    role: {
      ko: '브라우저 오류 SDK',
      en: 'Browser error SDK',
    },
    summary: {
      ko: '런타임 오류, 리소스 실패, 수동 기록을 자체 수집기로 전송하고 문의나 테스트 조회에 바로 쓸 수 있는 project와 eventId를 반환합니다.',
      en: 'Sends runtime errors, resource failures and manual captures to a collector you control, returning project and eventId for downstream lookup.',
    },
    compatibilityNotes: {
      ko: '요청 본문, 헤더, 쿠키는 자동 수집하지 않습니다. 수집기 v0.2.x 및 Error to Test v0.5.x와 이벤트 v1 형식으로 호환됩니다.',
      en: 'Omits request bodies, headers and cookies by default. Compatible with collector v0.2.x and Error to Test v0.5.x via event schema v1.',
    },
    skillPath: 'skills/browser-error-log/SKILL.md',
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/browser-error-log',
    repoUrl: 'https://github.com/hyeonse-swing/browser-error-log',
    sampleCommand: 'npm install @ihyeon/browser-error-log',
    statusLabel: { ko: '자동 의존 protocol', en: 'Bundles protocol' },
  },
  {
    id: 'react',
    name: '@ihyeon/browser-error-log-react',
    shortName: 'browser-error-log-react',
    version: '0.2.33',
    stage: 'capture',
    runtime: { ko: 'React 18 · 19 브라우저 앱', en: 'React 18 · 19 browser apps' },
    nodeRange: 'React >=18 <20',
    moduleFormat: 'ESM + CJS + d.ts',
    directDeps: ['@ihyeon/browser-error-log'],
    peerDeps: ['react >=18 <20'],
    cliBin: null,
    contract: {
      ko: 'ErrorBoundary 콜백 · 컴포넌트 스택 소스맵 좌표 전달',
      en: 'ErrorBoundary callback · component stack source map frames',
    },
    role: {
      ko: 'React 오류 경계 어댑터',
      en: 'React Error Boundary adapter',
    },
    summary: {
      ko: 'React 렌더 트리의 예외를 포착해 컴포넌트 스택과 함께 기록하고, 콜백으로 project와 eventId를 넘겨 화면 안내나 테스트 추적에 연결합니다.',
      en: 'Captures React render exceptions with component stacks and passes project and eventId to callbacks for fallback UI or test tracing.',
    },
    compatibilityNotes: {
      ko: 'peerDependencies로 react >=18 <20을 요구하며 @ihyeon/browser-error-log에 직접 의존합니다. 동일 마이너 버전(0.2.33)으로 맞춰 사용합니다.',
      en: 'Requires peer dependency react >=18 <20 and depends directly on @ihyeon/browser-error-log. Keep aligned on the same 0.2.33 release.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/browser-error-log-react',
    repoUrl: 'https://github.com/hyeonse-swing/browser-error-log',
    sampleCommand: 'npm install @ihyeon/browser-error-log @ihyeon/browser-error-log-react',
    statusLabel: { ko: 'React 18·19 지원', en: 'React 18 & 19' },
  },
  {
    id: 'error-to-test',
    name: '@ihyeon/error-to-test',
    shortName: 'error-to-test',
    version: '0.5.13',
    stage: 'triage',
    runtime: { ko: 'Node.js CLI · 로컬 검토 UI · JS API', en: 'Node.js CLI · Local review UI · JS API' },
    nodeRange: '^22.23.5 || ^24.22.3 || >=26.13.1',
    moduleFormat: 'ESM + CLI',
    directDeps: [],
    peerDeps: [],
    cliBin: 'error-to-test',
    contract: {
      ko: 'UTF-8 · SHA-256 원본 해시 · 검토 게이트 · Flow QA 스위트 출력',
      en: 'UTF-8 · SHA-256 byte hashes · review gate · Flow QA suite output',
    },
    role: {
      ko: '회귀 테스트 후보 생성기',
      en: 'Regression test candidate generator',
    },
    summary: {
      ko: 'Browser Error Log 내보내기, JSONL, 텍스트 제보를 묶어 회귀 TC 후보를 만들고 로컬 검토 UI에서 기대 동작을 확정한 뒤 Flow QA 작업 공간을 준비합니다.',
      en: 'Groups Browser Error Log exports, JSONL or pasted reports into regression test candidates, then prepares Flow QA workspaces after human review.',
    },
    compatibilityNotes: {
      ko: '런타임 의존성이 0개이며 외부 모델 호출 없이 로컬에서 동작합니다. Flow QA 실행 결과를 다시 연결해 원본 오류 묶음과 대조합니다.',
      en: 'Zero runtime dependencies and fully local without model calls. Links Flow QA execution reports back to the original error groups.',
    },
    skillPath: 'skills/error-to-test/SKILL.md',
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/error-to-test',
    repoUrl: 'https://github.com/hyeonse-swing/error-to-test',
    sampleCommand: 'npx @ihyeon/error-to-test review ./initial-analysis --input errors.json --out ./review-1',
    statusLabel: { ko: '외부 의존 0개', en: 'Zero deps' },
  },
  {
    id: 'flow-qa',
    name: '@ihyeon/flow-qa',
    shortName: 'flow-qa',
    version: '0.12.0',
    stage: 'verify',
    runtime: { ko: 'Node.js CLI · 127.0.0.1 웹 UI · Playwright', en: 'Node.js CLI · 127.0.0.1 Web UI · Playwright' },
    nodeRange: '^22.23.5 || ^24.22.3 || >=26.13.1',
    moduleFormat: 'ESM + CLI',
    directDeps: ['playwright', 'zod', 'e2e', '@e2e-dev/web', '@e2e-dev/mobile', 'agent-device', 'ai'],
    peerDeps: [],
    cliBin: 'flow-qa',
    contract: {
      ko: '원본 해시 검증 · 명시적 assertion · 단계 비교(compare) · 재실행(rerun)',
      en: 'Source hash check · explicit assertions · step diff (compare) · linked rerun',
    },
    role: {
      ko: '로컬 QA 실행 · 비교 엔진',
      en: 'Local QA runner & comparison engine',
    },
    summary: {
      ko: '검토가 끝난 테스트 케이스만 실제 브라우저나 모바일 대상으로 실행하고, 두 실행 보고서에서 마지막 공통 성공 단계와 첫 분기 단계를 정확히 짚어줍니다.',
      en: 'Executes reviewed cases in real browsers or mobile targets and pinpoints the last shared passing step and first diverging step across runs.',
    },
    compatibilityNotes: {
      ko: 'Error to Test와 동일한 Node 보안 패치 기준(^22.23.5 || ^24.22.3 || >=26.13.1)을 사용합니다. 고정 단계는 AI API 키 없이 실행됩니다.',
      en: 'Shares the same Node security baseline (^22.23.5 || ^24.22.3 || >=26.13.1) as Error to Test. Fixed steps run with zero API keys.',
    },
    skillPath: 'skills/flow-qa/SKILL.md',
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/flow-qa',
    repoUrl: 'https://github.com/hyeonse-swing/flow-qa',
    sampleCommand: 'npx @ihyeon/flow-qa ui --demo',
    statusLabel: { ko: '브라우저 · 모바일', en: 'Web & Mobile' },
  },
  {
    id: 'return-review-console',
    name: '@ihyeon/return-review-console',
    shortName: 'return-review-console',
    version: '0.4.0',
    stage: 'reference',
    runtime: { ko: '로컬 SQLite 콘솔 · 정적 웹 데모', en: 'Local SQLite console · Static web demo' },
    nodeRange: '>=22.13.0',
    moduleFormat: 'ESM + CLI',
    directDeps: [],
    peerDeps: [],
    cliBin: 'return-review-console',
    contract: {
      ko: 'qa:pr 통합 파이프라인 · 실패(exit 2) 및 복구(exit 0) 게이트',
      en: 'qa:pr end-to-end pipeline · fail (exit 2) and recovery (exit 0) gate',
    },
    role: {
      ko: '통합 검증 참조 앱',
      en: 'End-to-end reference console',
    },
    summary: {
      ko: '합성 반품 RET-2421의 승인 장애(503)와 복구 시나리오를 통해 나머지 5개 패키지가 CI에서 한 번에 맞물려 동작하는지 증명하는 실행형 콘솔입니다.',
      en: 'Proves the entire five-package chain in CI by reproducing a synthetic 503 approval outage on RET-2421, generating a case and verifying recovery.',
    },
    compatibilityNotes: {
      ko: '로컬 콘솔 실행은 런타임 의존성이 없으며, 저장소의 npm run qa:pr 스크립트가 Browser Error Log, Error to Test, Flow QA를 순서대로 연결합니다.',
      en: 'Zero runtime dependencies when run as a local console. Its repository qa:pr script chains Browser Error Log, Error to Test and Flow QA.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/return-review-console',
    repoUrl: 'https://github.com/hyeonse-swing/return-review-console',
    sampleCommand: 'npx @ihyeon/return-review-console',
    statusLabel: { ko: 'CI 통합 실증', en: 'CI Reference' },
  },
];

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'capture',
    stepNumber: 1,
    title: { ko: '1. 오류 수집', en: '1. Capture error' },
    headline: {
      ko: '브라우저 예외를 수집하고 프로젝트·이벤트 참조를 발급합니다',
      en: 'Capture browser failures and mint a project and event reference',
    },
    packages: ['protocol', 'sdk', 'react'],
    description: {
      ko: '브라우저 SDK와 React Error Boundary가 protocol v1 스키마로 오류와 직전 맥락을 로컬 SQLite 수집기에 기록합니다. 수집된 이벤트는 project와 eventId 쌍으로 고정되어 다음 도구에서 정확히 찾을 수 있습니다.',
      en: 'The browser SDK and React Error Boundary emit schema v1 records to a self-hosted SQLite collector. Each accepted event yields a stable project and eventId reference for downstream tools.',
    },
    handoffKey: '{ "project": "return-desk", "eventId": "evt_ret2421_503" }',
    inputLabel: { ko: '브라우저 런타임 · React 경계 · 503 응답', en: 'Browser runtime · React boundary · 503 failure' },
    outputLabel: { ko: 'Protocol v1 JSON 내보내기 · 오류 참조', en: 'Protocol v1 JSON export · Error reference' },
    command: 'MICRO_PROJECTS=return-desk MICRO_ALLOWED_ORIGINS=http://127.0.0.1:4173 npm run start:micro',
    artifactTitle: 'captured-event.json · schemaVersion 1',
    artifactCode: `{
  "schemaVersion": 1,
  "project": "return-desk",
  "eventId": "evt_ret2421_503",
  "release": "0.4.0",
  "environment": "qa-pr",
  "type": "network",
  "message": "POST /api/returns/RET-2421/approve failed (503)",
  "page": "/returns/RET-2421"
}`,
    gateNote: {
      ko: '민감한 요청 본문, 헤더, 쿠키는 자동 수집에서 제외됩니다.',
      en: 'Request bodies, headers and cookies stay excluded from automatic capture.',
    },
  },
  {
    id: 'triage',
    stepNumber: 2,
    title: { ko: '2. 회귀 후보 생성', en: '2. Build regression draft' },
    headline: {
      ko: '원본 바이트 해시를 검증하고 사람 검토를 거쳐 TC를 확정합니다',
      en: 'Verify input byte hashes and confirm expected behavior before execution',
    },
    packages: ['error-to-test'],
    description: {
      ko: 'Error to Test가 수집된 JSON과 오류 참조를 받아 반복 오류 묶음을 만들고, 재현 조건이나 기대 동작 출처가 빠진 항목은 질문으로 차단합니다. 로컬 검토 화면에서 근거를 확정해야 Flow QA 작업 공간이 열립니다.',
      en: 'Error to Test hashes every input file, groups matching records by error reference, and blocks candidates missing reproduction steps or expected-behavior sources until reviewed locally.',
    },
    handoffKey: 'cases/error-to-test.json + provenance.json (SHA-256)',
    inputLabel: { ko: 'captured.json · { project, eventId } 참조', en: 'captured.json · { project, eventId } reference' },
    outputLabel: { ko: '검토 완료 번들 · Flow QA 작업 공간', en: 'Reviewed bundle · Flow QA workspace' },
    command: 'error-to-test review ./initial-analysis --input captured.json --out ./reviewed',
    artifactTitle: 'provenance.json · review gate',
    artifactCode: `{
  "source": {
    "schemaVersion": "error-to-test/inputs-1",
    "sha256": "9c41f7b8e10d...a73e"
  },
  "lookup": { "project": "return-desk", "eventId": "evt_ret2421_503" },
  "coverage": { "reviewReady": 1, "blocked": 0, "unselected": 0 },
  "readiness": "ready"
}`,
    gateNote: {
      ko: '오류 로그만으로 정상 동작을 추측하지 않으며, 미해결 질문이 남으면 준비 단계에서 멈춥니다.',
      en: 'Never guesses expected behavior from an error log alone. Open questions keep readiness blocked.',
    },
  },
  {
    id: 'verify',
    stepNumber: 3,
    title: { ko: '3. QA 실행 · 비교', en: '3. Run & compare QA' },
    headline: {
      ko: '실제 브라우저에서 실패와 복구를 검증하고 첫 분기 단계를 비교합니다',
      en: 'Run reviewed cases in real browsers and pinpoint the first diverging step',
    },
    packages: ['flow-qa'],
    description: {
      ko: 'Flow QA는 검토된 스위트 해시와 명시적 assertion을 검사한 뒤 브라우저를 실행합니다. 실패 케이스만 원본 실행에 연결해 재실행하고, flow-qa compare로 두 보고서에서 어느 단계부터 결과가 갈렸는지 확인합니다.',
      en: 'Flow QA verifies the reviewed suite hash and explicit assertions before driving Chromium. Failed cases rerun linked to the original run, and flow-qa compare marks the exact step where outcomes diverge.',
    },
    handoffKey: '.flowqa/runs/<run-id>/report.json -> error-to-test link',
    inputLabel: { ko: '검토된 Flow QA 스위트 · 대상 URL', en: 'Reviewed Flow QA suite · Target URL' },
    outputLabel: { ko: '단계별 증거 리포트 · 원본 오류 역연결', en: 'Step-level report · Back-link to error group' },
    command: 'flow-qa compare .flowqa/runs/run-fail .flowqa/runs/run-recovered --workspace ./workspace --lang ko',
    artifactTitle: 'flow-qa compare · step diff',
    artifactCode: `Case: RET-2421-approve-recovery
  1. Open /returns/RET-2421    PASS -> PASS
  2. Click approve action      PASS -> PASS (shared)
  3. Assert "승인 완료"         FAIL -> PASS (changed)

Gate exit: faulted = 2, recovered = 0`,
    gateNote: {
      ko: '누락되거나 실행되지 않은 케이스는 통과로 처리되지 않으며, 대상별 실행 이력을 분리해 기록합니다.',
      en: 'Omitted or unrun cases never count as passes, and results stay isolated per target identity.',
    },
  },
  {
    id: 'reference',
    stepNumber: 4,
    title: { ko: '4. 통합 실증', en: '4. Full CI reference' },
    headline: {
      ko: '단일 명령으로 장애 재현부터 복구 통과까지 6개 패키지 호환을 확인합니다',
      en: 'Validate all six packages together from fault injection to recovery in one command',
    },
    packages: ['return-review-console', 'sdk', 'error-to-test', 'flow-qa'],
    description: {
      ko: 'Return Desk는 로컬 SQLite 반품 콘솔에 QA 전용 503 장애를 켜고 끄며 전체 루프를 자동 검증합니다. 새 패키지 버전 조합을 도입할 때 호환 기준 템플릿으로 그대로 옮겨 쓸 수 있습니다.',
      en: 'Return Desk toggles a QA-only 503 outage on its local SQLite approval API to prove the entire chain in CI. Copy its qa/ scripts and workflow as a compatibility template for your own app.',
    },
    handoffKey: 'qa/.runs/pr-*/summary.json + event-trace.json',
    inputLabel: { ko: '로컬 앱 서버 · 합성 데이터 RET-2421', en: 'Local app server · Synthetic fixture RET-2421' },
    outputLabel: { ko: 'summary.json · event-trace.json 아티팩트', en: 'summary.json · event-trace.json artifacts' },
    command: 'npm run qa:pr',
    artifactTitle: 'qa/.runs/pr-latest/event-trace.json',
    artifactCode: `{
  "capturedErrorRef": { "project": "return-desk", "eventId": "evt_ret2421_503" },
  "reviewedCaseId": "case-ret-2421-approve",
  "faultedRun": { "exitCode": 2, "status": "failed" },
  "recoveredRun": { "exitCode": 0, "status": "passed" },
  "suiteHashMatched": true
}`,
    gateNote: {
      ko: '실패 실행이 코드 2를, 복구 실행이 코드 0을 반환해야만 전체 호환 검증이 통과합니다.',
      en: 'The end-to-end check passes only when the faulted gate exits 2 and the recovered gate exits 0.',
    },
  },
];

export const CONTRACT_RULES: ContractRule[] = [
  {
    id: 'event-v1',
    title: {
      ko: '버전드 이벤트 프로토콜 v1',
      en: 'Versioned event protocol v1',
    },
    packages: 'protocol 0.2.33 · sdk 0.2.33 · react 0.2.33 · error-to-test 0.5.13',
    summary: {
      ko: '수집 측 3개 패키지와 분석 도구가 schemaVersion 1과 { project, eventId } 참조 쌍을 공유합니다. UI나 수집 백엔드를 교체해도 오류 추적 키가 흔들리지 않습니다.',
      en: 'All three capture packages and the analyzer share schemaVersion 1 and the { project, eventId } reference pair, keeping traceability stable even if you replace the collector.',
    },
    guarantee: {
      ko: '네트워크 상태 0이나 리소스 오류도 임의로 HTTP 코드로 치환하지 않고 원형을 보존합니다.',
      en: 'Opaque network status 0 and resource errors stay intact without being rewritten into guessed HTTP statuses.',
    },
    snippet: '{ "project": "return-desk", "eventId": "evt_ret2421_503" }',
  },
  {
    id: 'byte-integrity',
    title: {
      ko: '원본 바이트 무결성과 다중 파일 검증',
      en: 'Raw byte integrity across multiple files',
    },
    packages: 'error-to-test 0.5.13 · flow-qa 0.12.0',
    summary: {
      ko: '분석 입력 파일 최대 50개(합산 10 MiB)를 UTF-8로 엄격 검사하고 입력 순서별 SHA-256을 provenance.json에 기록합니다. Flow QA는 실행 전 이 해시와 스위트 정의가 바뀌지 않았는지 다시 대조합니다.',
      en: 'Validates up to 50 input files (10 MiB total) as strict UTF-8 and records ordered SHA-256 digests in provenance.json. Flow QA verifies those hashes before running any case.',
    },
    guarantee: {
      ko: '같은 ID에 다른 본문이 충돌하거나 BOM·인코딩이 손상된 파일은 분석 전 단계에서 거부합니다.',
      en: 'Conflicting records sharing an ID or malformed UTF-8 sequences are rejected before candidate creation.',
    },
    snippet: 'error-to-test verify ./reviewed --input morning.json --input afternoon.json',
  },
  {
    id: 'human-gate',
    title: {
      ko: '모르는 것은 차단하는 사람 검토 게이트',
      en: 'Human review gate that blocks unknowns',
    },
    packages: 'error-to-test 0.5.13 · flow-qa 0.12.0',
    summary: {
      ko: '재현 절차나 정상 기대 동작의 출처가 비어 있으면 후보를 blocked 상태로 두고 실행을 막습니다. 관측된 모든 오류 묶음을 unselected, blocked, review-ready로 분류해 누락된 범위를 숨기지 않습니다.',
      en: 'Candidates lacking reproduction steps or an expected-behavior source remain blocked. Every observed group stays visible as unselected, blocked or review-ready.',
    },
    guarantee: {
      ko: '미실행 케이스나 외부 에이전트 관찰은 러너 통과 기록으로 합산하지 않습니다.',
      en: 'Unrun cases and external agent observations are never merged into certified runner passes.',
    },
    snippet: 'error-to-test coverage ./reviewed --input captured.json',
  },
  {
    id: 'step-diff',
    title: {
      ko: '단계별 분기 비교와 원본 연결 재실행',
      en: 'Step-level divergence and linked reruns',
    },
    packages: 'flow-qa 0.12.0 · return-review-console 0.4.0',
    summary: {
      ko: '실패·오류 케이스만 원래 대상에 다시 실행하면 새 보고서에 원본 실행 ID가 기록됩니다. 이후 compare 명령이 마지막으로 함께 통과한 단계와 처음 달라진 단계를 바로 출력합니다.',
      en: 'Rerunning failed cases links the new report to the original run ID. Running compare immediately highlights the last shared passing step and the first differing step.',
    },
    guarantee: {
      ko: '정규화된 대상 식별값의 SHA-256 지문으로 실행 대상을 분리해 다른 환경의 통과 기록이 현재 실패를 가리지 않습니다.',
      en: 'Normalized target SHA-256 fingerprints separate environments so a pass on one target cannot mask a failure on another.',
    },
    snippet: 'flow-qa rerun .flowqa/runs/<run-id> --workspace ./workspace --lang ko',
  },
];

export const LOOP_STEPS: LoopStep[] = [
  {
    step: 1,
    title: { ko: '합성 반품 콘솔에 503 장애 주입', en: 'Inject a 503 outage in Return Desk' },
    packages: '@ihyeon/return-review-console · @ihyeon/browser-error-log · @ihyeon/browser-error-log-react',
    detail: {
      ko: '로컬 포트로 Return Desk 서버를 띄우고 QA 전용 장애 스위치를 켭니다. 브라우저에서 반품 RET-2421 승인을 누르면 SDK와 React 경계가 실패 이벤트와 직전 맥락을 로컬 수집기로 전송합니다.',
      en: 'Start the local Return Desk server with its QA fault switch enabled. Approving return RET-2421 triggers the SDK and React boundary to deliver the failure context to the local collector.',
    },
    command: 'npm run qa:pr # starts local app + collector with fault mode on',
    outcome: { ko: '오류 참조 { project: "return-desk", eventId } 확보', en: 'Captured reference { project: "return-desk", eventId }' },
    tone: 'neutral',
  },
  {
    step: 2,
    title: { ko: 'Protocol v1 이벤트 내보내기', en: 'Export Protocol v1 event record' },
    packages: '@ihyeon/browser-error-log-protocol · @ihyeon/browser-error-log',
    detail: {
      ko: 'SQLite 수집기에 저장된 배치에서 503 이벤트를 원본 DB 변경 없이 크기 제한을 둔 JSON으로 추출합니다. 릴리스 소스맵이 등록되어 있으면 원본 코드 줄까지 함께 확인합니다.',
      en: 'Export the stored 503 event from SQLite as bounded JSON without mutating the source database. Registered release source maps resolve frames back to original lines.',
    },
    command: 'npm run export:logs -- --project return-desk --out qa/.runs/captured.json',
    outcome: { ko: 'schemaVersion 1 JSON 아티팩트 생성', en: 'Schema v1 JSON artifact written' },
    tone: 'neutral',
  },
  {
    step: 3,
    title: { ko: '오류 참조로 그룹 조회 및 회귀 케이스 준비', en: 'Look up group and prepare regression case' },
    packages: '@ihyeon/error-to-test',
    detail: {
      ko: '추출한 JSON과 확인된 승인 요구사항 프로필로 회귀 TC를 만들고, review 화면 또는 CLI에서 질문이 없는 ready 상태를 확인한 뒤 Flow QA 작업 공간을 생성합니다.',
      en: 'Analyze the export with the confirmed approval profile, verify zero open questions in the review UI or CLI, and emit a ready Flow QA workspace.',
    },
    command: 'error-to-test analyze --input captured.json --profile qa/profile.json --out qa/.runs/reviewed',
    outcome: { ko: '원본 SHA-256 검증 및 Flow QA 스위트 준비 완료', en: 'SHA-256 verified and Flow QA suite ready' },
    tone: 'neutral',
  },
  {
    step: 4,
    title: { ko: '장애 상태에서 실패 게이트 검증', en: 'Confirm failure gate under outage' },
    packages: '@ihyeon/flow-qa',
    detail: {
      ko: '장애가 유지된 상태에서 --require-pass 옵션으로 케이스를 실행합니다. 승인 완료 확인 단계가 의도대로 실패하고 종료 코드 2를 반환해야 테스트가 실제 결함을 잡아낸다는 근거가 됩니다.',
      en: 'Run the reviewed case with --require-pass while the 503 fault stays active. The approval assertion must fail and return exit code 2 to prove the test detects the regression.',
    },
    command: 'flow-qa run --workspace qa/.runs/workspace --require-pass',
    outcome: { ko: '종료 코드 2 · 3단계 승인 확인 실패 기록', en: 'Exit code 2 · Step 3 approval check failed as expected' },
    tone: 'fail',
  },
  {
    step: 5,
    title: { ko: '복구 후 원본 연결 재실행과 단계 비교', en: 'Linked rerun after recovery and step diff' },
    packages: '@ihyeon/flow-qa · @ihyeon/error-to-test',
    detail: {
      ko: '장애 스위치를 끄고 실패한 실행을 원본에 연결해 재실행합니다. 종료 코드 0 통과 결과를 flow-qa compare로 대조하고, Error to Test의 원본 오류 묶음에 최종 복구 근거로 역연결합니다.',
      en: 'Disable the fault switch and rerun the failed case linked to the first run. Compare both runs for the step-level transition to exit code 0, then link the result back to the source error group.',
    },
    command: 'flow-qa rerun .flowqa/runs/run-faulted --workspace qa/.runs/workspace --require-pass',
    outcome: { ko: '종료 코드 0 · 3단계 복구 통과 및 원본 오류 역연결 완료', en: 'Exit code 0 · Step 3 recovered and linked to source error' },
    tone: 'pass',
  },
];

export const UI_COPY = {
  ko: {
    brand: '@ihyeon QA Suite',
    nav: {
      pipeline: '호환 파이프라인',
      builder: '구성 빌더',
      matrix: '패키지 매트릭스',
      contracts: '공유 계약',
      walkthrough: '통합 검증',
    },
    hero: {
      title: '브라우저 오류에서 회귀 검증까지 하나의 호환 루프로',
      subtitle:
        '여섯 개의 @ihyeon npm 패키지는 각각 독립적으로 사용할 수 있으며, 원할 때 같은 이벤트 계약과 해시 검증으로 수집부터 회귀 검증까지 이어집니다.',
      cta: '호환 구성 만들기',
    },
    stage: {
      diagramTitle: '패키지 데이터 흐름',
      inputHeading: '받는 입력',
      outputHeading: '남기는 출력',
      handoffHeading: '연결 키',
      commandHeading: '실행 명령',
      copy: '복사',
      copied: '복사됨',
    },
    builder: {
      heading: '단독 사용 또는 필요한 단계만 조합하기',
      intro:
        '모든 패키지는 단독으로 동작합니다. 필요한 도구만 켜고 끄면 독립 실행이나 선택적 연계에 맞는 버전, Node.js 기준, 설치 명령과 연결 예시를 계산합니다.',
      frameworkLabel: '오류 수집 SDK 환경',
      frameworkOptions: {
        none: '사용 안 함 (QA 도구만 단독 사용)',
        vanilla: 'Vanilla · 일반 웹',
        react: 'React 18 · 19',
      },
      collectorLabel: '수집 백엔드 방식',
      collectorOptions: {
        selfHosted: '자체 SQLite 수집기',
        custom: '커스텀 백엔드 (Protocol 계약)',
      },
      qaModulesLabel: '독립 · 연계할 QA 패키지',
      qaOptions: {
        errorToTest: 'Error to Test · 회귀 TC 후보 생성 (텍스트·JSONL 단독 가능)',
        flowQa: 'Flow QA · 로컬 브라우저 실행 및 비교 (단독 가능)',
        returnConsole: 'Return Desk · 통합 CI 참조 콘솔 (단독 가능)',
      },
      pmLabel: '패키지 매니저',
      compatSummary: '호환성 점검 결과',
      nodeRequirement: '권장 Node.js 런타임',
      peerRequirement: '프레임워크 조건',
      selectedPackages: '선택된 @ihyeon 패키지',
      autoIncluded: '자동 의존',
      installHeading: '설치 명령어',
      wiringHeading: '최소 시작 · 연결 예시',
      aiSkillsHeading: 'AI 에이전트 스킬 복사',
      emptySelection: '최소 한 개 이상의 패키지를 선택해 주세요.',
    },
    matrix: {
      heading: '여섯 개 npm 패키지 호환성 매트릭스',
      intro:
        '각 패키지의 최신 공개 버전, 런타임 요구 사항과 공유 계약을 한 표에서 확인합니다. 행을 선택하면 의존 관계와 CLI, 내장 스킬 경로가 열립니다.',
      filterLabel: '단계 필터',
      filters: {
        all: '전체 6종',
        capture: '수집 (3)',
        triage: '후보 생성 (1)',
        verify: '실행 · 비교 (1)',
        reference: '통합 검증 (1)',
      },
      columns: {
        pkg: '패키지',
        version: '최신 버전',
        runtime: '실행 환경 · 요구 버전',
        contract: '호환 계약',
        state: '구성 상태',
      },
      inspector: {
        role: '역할',
        format: '모듈 형식',
        deps: '직접 의존성',
        peers: 'Peer 의존성',
        cli: 'CLI 바이너리',
        skill: '내장 AI 스킬',
        notes: '호환성 참고',
        none: '없음',
        npmLink: 'npm 패키지 보기',
        githubLink: 'GitHub 저장소',
      },
    },
    contracts: {
      heading: '패키지 버전이 달라도 이어지는 네 가지 호환 계약',
      intro:
        '개별 패키지가 독립적으로 업데이트되어도 전체 QA 루프가 깨지지 않도록 데이터 스키마, 바이트 해시, 검토 게이트와 비교 규칙을 고정했습니다.',
    },
    walkthrough: {
      heading: 'Return Desk에서 검증한 다섯 단계 통합 루프',
      intro:
        '실제 CI에서 503 승인 장애를 만들고 복구하기까지 여섯 개 패키지가 어떤 순서로 핸드오프하는지 따라가 보세요.',
      outcomeLabel: '검증 결과',
    },
    footer: {
      title: '@ihyeon QA Suite',
      note: 'MIT 라이선스 · 로컬 퍼스트 브라우저 오류 추적 및 회귀 QA 생태계',
      portfolio: '포트폴리오 (hyeonse.dev)',
      githubProfile: 'GitHub (@hyeonse-swing)',
      npmOrg: 'npm (@ihyeon)',
    },
  },
  en: {
    brand: '@ihyeon QA Suite',
    nav: {
      pipeline: 'Pipeline',
      builder: 'Stack builder',
      matrix: 'Matrix',
      contracts: 'Contracts',
      walkthrough: 'CI loop',
    },
    hero: {
      title: 'One compatible loop from browser error to regression proof',
      subtitle:
        'Every @ihyeon npm package works independently on its own, and connects cleanly through shared event schemas and SHA-256 review gates whenever you pair them.',
      cta: 'Build compatible stack',
    },
    stage: {
      diagramTitle: 'Package data flow',
      inputHeading: 'Input',
      outputHeading: 'Output',
      handoffHeading: 'Handoff key',
      commandHeading: 'Command',
      copy: 'Copy',
      copied: 'Copied',
    },
    builder: {
      heading: 'Use any package standalone, or combine only what you need',
      intro:
        'Every package runs independently with no lock-in. Toggle individual tools to calculate exact versions, Node.js baselines, install commands and standalone or linked setup.',
      frameworkLabel: 'Browser error SDK setup',
      frameworkOptions: {
        none: 'None (use QA tools standalone)',
        vanilla: 'Vanilla · Any web app',
        react: 'React 18 · 19',
      },
      collectorLabel: 'Collection backend',
      collectorOptions: {
        selfHosted: 'Self-hosted SQLite collector',
        custom: 'Custom backend (Protocol contract)',
      },
      qaModulesLabel: 'Standalone or paired QA tools',
      qaOptions: {
        errorToTest: 'Error to Test · Regression candidate generator (works on pasted text/JSONL alone)',
        flowQa: 'Flow QA · Local browser runner and diff (works standalone)',
        returnConsole: 'Return Desk · End-to-end CI reference (works standalone)',
      },
      pmLabel: 'Package manager',
      compatSummary: 'Compatibility check',
      nodeRequirement: 'Required Node.js baseline',
      peerRequirement: 'Framework constraint',
      selectedPackages: 'Selected @ihyeon packages',
      autoIncluded: 'Auto dependency',
      installHeading: 'Install command',
      wiringHeading: 'Minimal standalone or linked setup',
      aiSkillsHeading: 'Copy bundled AI skills',
      emptySelection: 'Select at least one package to generate a setup.',
    },
    matrix: {
      heading: 'Six-package compatibility matrix',
      intro:
        'Inspect current npm versions, runtime baselines and shared contracts in one table. Select any row to inspect dependencies, CLI binaries and bundled skill paths.',
      filterLabel: 'Stage filter',
      filters: {
        all: 'All 6 packages',
        capture: 'Capture (3)',
        triage: 'Triage (1)',
        verify: 'Verify (1)',
        reference: 'Reference (1)',
      },
      columns: {
        pkg: 'Package',
        version: 'Latest',
        runtime: 'Runtime · Engines',
        contract: 'Shared contract',
        state: 'Status',
      },
      inspector: {
        role: 'Role',
        format: 'Module format',
        deps: 'Direct dependencies',
        peers: 'Peer dependencies',
        cli: 'CLI binary',
        skill: 'Bundled AI skill',
        notes: 'Compatibility notes',
        none: 'None',
        npmLink: 'View on npm',
        githubLink: 'GitHub repository',
      },
    },
    contracts: {
      heading: 'Four contracts that keep independent releases compatible',
      intro:
        'Each package releases on its own cadence while staying interoperable through a versioned event protocol, byte-hash verification, review gates and step-level diffs.',
    },
    walkthrough: {
      heading: 'Five-step loop verified in Return Desk CI',
      intro:
        'Follow how all six packages hand off artifacts from a controlled 503 approval fault to a verified recovery rerun.',
      outcomeLabel: 'Observed outcome',
    },
    footer: {
      title: '@ihyeon QA Suite',
      note: 'MIT licensed · Local-first browser error tracking and regression QA ecosystem',
      portfolio: 'Portfolio (hyeonse.dev)',
      githubProfile: 'GitHub (@hyeonse-swing)',
      npmOrg: 'npm (@ihyeon)',
    },
  },
} as const;
