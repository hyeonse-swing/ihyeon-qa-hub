export type Locale = 'ko' | 'en';

export type PackageId =
  | 'protocol'
  | 'sdk'
  | 'react'
  | 'error-to-test'
  | 'flow-qa'
  | 'perf-median'
  | 'webview-bridge-mock'
  | 'webview-qa-shell'
  | 'a11y-gate'
  | 'demo-video'
  | 'return-review-console'
  | 'qa-mcp';

export type StageId = 'capture' | 'triage' | 'verify' | 'replay' | 'reference' | 'agent';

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
  viewerUrl?: string;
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

const WEBVIEW_QA_SHELL_VERSION = '0.1.10';
const WEBVIEW_QA_SHELL_INIT = `npx @ihyeon/webview-qa-shell@${WEBVIEW_QA_SHELL_VERSION} init qa-shell`;

export const WEBVIEW_QA_SHELL_SETUP = [
  WEBVIEW_QA_SHELL_INIT,
  'cd qa-shell',
  'pnpm install --frozen-lockfile',
  'pnpm run doctor',
].join('\n');

const RETURN_DESK_QA_RUN = [
  'git clone https://github.com/hyeonse-swing/return-review-console.git',
  'cd return-review-console',
  'npm ci',
  'npm run build',
  'npx --no-install flow-qa browser install',
  'npm run qa:pr',
].join('\n');

export const PACKAGES: PackageInfo[] = [
  {
    id: 'protocol',
    name: '@ihyeon/browser-error-log-protocol',
    shortName: 'browser-error-log-protocol',
    version: '0.2.53',
    stage: 'capture',
    runtime: { ko: '브라우저 · Node.js 공통', en: 'Browser · Node.js shared' },
    nodeRange: '>=18.0.0',
    moduleFormat: 'ESM + CJS + d.ts',
    directDeps: [],
    peerDeps: [],
    cliBin: null,
    contract: {
      ko: '이벤트 스키마 v1 · 수집기 배치 검증 · BOM 안전 참조 · isEventType',
      en: 'Event schema v1 · collector batch validation · BOM-safe references · isEventType',
    },
    role: {
      ko: '공유 이벤트 계약',
      en: 'Shared event contract',
    },
    summary: {
      ko: 'SDK, 자체 수집기, 뷰어와 Error to Test가 같은 구조로 브라우저 오류를 주고받도록 버전이 부여된 이벤트·배치 검증, BOM 안전 참조, isEventType 타입 가드와 쿼리 계약을 정의합니다.',
      en: 'Defines versioned event, collector batch validation, BOM-safe references, isEventType type guards and query contracts so the SDK, collector, viewer and Error to Test share one format.',
    },
    compatibilityNotes: {
      ko: '48.1 KiB unpacked, sideEffects: false로 트리셰이킹을 지원합니다. @ihyeon/browser-error-log 설치 시 자동 포함되며 커스텀 백엔드 배치 검증에 단독 설치할 수 있습니다.',
      en: '48.1 KiB unpacked with sideEffects: false for tree-shaking. Installed automatically with @ihyeon/browser-error-log, or standalone for custom collector batch validation.',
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
    version: '0.2.53',
    stage: 'capture',
    runtime: { ko: '브라우저 (프레임워크 무관)', en: 'Browser (framework agnostic)' },
    nodeRange: '>=18.0.0',
    moduleFormat: 'ESM + CJS + d.ts (+ ./lite)',
    directDeps: ['@ihyeon/browser-error-log-protocol'],
    peerDeps: [],
    cliBin: null,
    contract: {
      ko: '풀 SDK(16.0 KiB gzip) · ./lite(7.7 KiB gzip) · 오프라인 대기 보관(선택) · 참조 반환',
      en: 'Full SDK (16.0 KiB gzip) · ./lite (7.7 KiB gzip) · optional offline queue · reference return',
    },
    role: {
      ko: '브라우저 오류 SDK',
      en: 'Browser error SDK',
    },
    summary: {
      ko: '런타임 오류와 리소스 실패, 직접 기록한 오류를 자체 수집기로 보냅니다. 공개 뷰어는 내보낸 JSON과 소스맵을 서버에 올리지 않고 현재 탭에서 읽습니다.',
      en: 'Sends runtime errors, resource failures and manual reports to your own collector. The public viewer reads exported JSON and source maps in the current tab without uploading them.',
    },
    compatibilityNotes: {
      ko: 'ESM을 gzip으로 압축하면 전체판은 16.0 KiB, ./lite는 7.7 KiB입니다. sideEffects: false를 선언합니다. iOS 18.6 Simulator Safari와 Android 16 System WebView에서 검증했습니다(실기기 검증과 구분). 요청 본문·헤더·쿠키는 자동 수집하지 않습니다.',
      en: 'Gzipped ESM bundles measure 16.0 KiB for the full SDK and 7.7 KiB for ./lite. Both declare sideEffects: false. Verified on iOS 18.6 Simulator Safari and Android 16 System WebView (simulator/emulator, not physical devices). Omits request bodies, headers and cookies by default.',
    },
    skillPath: 'ai/skills/browser-error-log/SKILL.md',
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/browser-error-log',
    repoUrl: 'https://github.com/hyeonse-swing/browser-error-log',
    viewerUrl: 'https://logs.hyeonse.dev/',
    sampleCommand: 'npm install @ihyeon/browser-error-log',
    statusLabel: { ko: '자동 의존 protocol', en: 'Bundles protocol' },
  },
  {
    id: 'react',
    name: '@ihyeon/browser-error-log-react',
    shortName: 'browser-error-log-react',
    version: '0.2.53',
    stage: 'capture',
    runtime: { ko: 'React 18 · 19 브라우저 앱', en: 'React 18 · 19 browser apps' },
    nodeRange: '>=18.0.0',
    moduleFormat: 'ESM + CJS + d.ts',
    directDeps: ['@ihyeon/browser-error-log'],
    peerDeps: ['react >=18 <20'],
    cliBin: null,
    contract: {
      ko: '"use client" · ErrorBoundary 콜백 · resetKey 복구 · 참조 보존',
      en: '"use client" · ErrorBoundary callback · resetKey recovery · reference preserved',
    },
    role: {
      ko: 'React 오류 경계 어댑터',
      en: 'React Error Boundary adapter',
    },
    summary: {
      ko: 'React 렌더 트리의 예외를 컴포넌트 스택과 함께 기록하고, 선택형 복구 화면과 resetKey 초기화로 project·eventId 참조를 보존해 문의나 테스트 추적에 연결합니다.',
      en: 'Captures React render exceptions with component stacks, offering an optional recovery view and resetKey resets while preserving project and eventId references.',
    },
    compatibilityNotes: {
      ko: 'React와 React DOM은 같은 버전으로 맞추고 @ihyeon/browser-error-log 0.2.53을 함께 설치하세요. 0.2.52 검증에서는 Chromium·Firefox·WebKit에서 React와 React DOM이 18.3.1과 19.3.1로 각각 실행되는지 확인했습니다. 전체판과 경량판 모두에서 오류 대체 화면을 확인했습니다. 패키지에는 "use client" 지시문이 있습니다.',
      en: 'Use matching React and React DOM versions with @ihyeon/browser-error-log 0.2.53. With 0.2.52, we checked in Chromium, Firefox and WebKit that each test loaded the intended pair, 18.3.1 or 19.3.1. Both builds showed the fallback UI. The package includes the "use client" directive.',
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
    version: '0.5.29',
    stage: 'triage',
    runtime: { ko: 'Node.js CLI · 로컬 검토 UI · JS API', en: 'Node.js CLI · Local review UI · JS API' },
    nodeRange: '^22.13.0 || ^24.0.0 || >=26.0.0',
    moduleFormat: 'ESM + CJS + d.ts + CLI',
    directDeps: [],
    peerDeps: [],
    cliBin: 'error-to-test',
    contract: {
      ko: 'UTF-8 · SHA-256 원본 해시 · ESM/CJS/TS 4모드 · Flow QA 스위트 출력',
      en: 'UTF-8 · SHA-256 byte hashes · ESM/CJS/TS 4 modes · Flow QA suite output',
    },
    role: {
      ko: '회귀 테스트 후보 생성기',
      en: 'Regression test candidate generator',
    },
    summary: {
      ko: 'Browser Error Log 내보내기, JSONL, 텍스트 제보를 묶어 회귀 TC 후보를 만들고 로컬 검토 UI에서 초안을 저장하며 기대 동작 확정 후 Flow QA 작업 공간을 준비합니다.',
      en: 'Groups Browser Error Log exports, JSONL or pasted reports into regression test candidates, preserves in-progress review drafts and emits Flow QA workspaces.',
    },
    compatibilityNotes: {
      ko: '런타임 의존성이 없어 SDK 없이 텍스트나 JSONL로 시작할 수 있습니다. TypeScript 7.1.2에서 ESM과 CommonJS 타입을 확인했습니다. 제목은 정규화한 뒤 ID를 포함해 512바이트까지 허용합니다.',
      en: 'Start with text or JSONL without installing the SDK or any runtime dependencies. ESM and CommonJS types were checked with TypeScript 7.1.2. Normalized titles can use up to 512 bytes including the ID.',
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
    version: '0.16.6',
    stage: 'verify',
    runtime: { ko: 'Node.js CLI · 127.0.0.1 웹 UI · Playwright', en: 'Node.js CLI · 127.0.0.1 Web UI · Playwright' },
    nodeRange: '^22.22.3 || ^24.8.0 || >=26.0.0',
    moduleFormat: 'ESM + CJS + d.ts + CLI',
    directDeps: ['playwright', 'zod', 'e2e', '@e2e-dev/web'],
    peerDeps: ['@e2e-dev/mobile (optional)', 'agent-device (optional)', 'ai (optional)', '@ai-sdk/openai-compatible (optional)'],
    cliBin: 'flow-qa',
    contract: {
      ko: '원본 해시 검증 · compare/rerun · 크로스 환경 여정(journey --record) · 지연 로딩 CLI',
      en: 'Source hash check · compare/rerun · cross-environment journeys (journey --record) · lazy CLI',
    },
    role: {
      ko: '로컬 QA 실행 · 비교 · 여정 엔진',
      en: 'Local QA runner, diff & journey engine',
    },
    summary: {
      ko: '검토된 웹·모바일 케이스와 웹·앱을 오가는 크로스 환경 여정을 실행하고, compare·rerun 및 Demo Video로 넘길 suite.json과 qa-report.json을 저장합니다.',
      en: 'Runs reviewed web, mobile and cross-environment journeys, highlights step-level diffs with compare/rerun, and writes suite.json + qa-report.json for Demo Video.',
    },
    compatibilityNotes: {
      ko: '모바일과 AI 실행 패키지는 선택 사항입니다. Windows에서 설정 파일이 잠깐 잠기면 저장을 다시 시도합니다. 잠금이 계속되면 원본을 유지하고 오류를 알립니다. Windows의 Node 26에서 동시 저장을 포함한 테스트 193개가 통과했습니다. TypeScript 7.1.2로 ESM·CommonJS 타입을 확인했습니다.',
      en: 'Mobile and AI packages are optional. On Windows, Flow QA retries a save if the settings file is briefly locked. If the lock persists, it reports the error and keeps the original file. All 193 tests passed on Windows with Node 26, including concurrent saves. ESM and CommonJS types were checked with TypeScript 7.1.2.',
    },
    skillPath: 'skills/flow-qa/SKILL.md',
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/flow-qa',
    repoUrl: 'https://github.com/hyeonse-swing/flow-qa',
    sampleCommand: 'npx @ihyeon/flow-qa ui --demo',
    statusLabel: { ko: '웹 · 모바일 · 여정', en: 'Web · Mobile · Journey' },
  },
  {
    id: 'demo-video',
    name: '@ihyeon/demo-video',
    shortName: 'demo-video',
    version: '0.5.4',
    stage: 'replay',
    runtime: { ko: 'Node.js CLI · Playwright · FFmpeg · Codex 스킬 2종', en: 'Node.js CLI · Playwright · FFmpeg · 2 Codex skills' },
    nodeRange: '^22.13.0 || ^24.22.3 || >=26.13.1',
    moduleFormat: 'ESM + CJS + d.ts + CLI',
    directDeps: ['playwright'],
    peerDeps: [],
    cliBin: 'demo-video',
    contract: {
      ko: 'suite.json + qa-report.json 2파일 인터페이스 · 사전 컴파일 dist(tsx 제거) · 자막 MP4 (exit 0/2)',
      en: 'Two-file suite.json + qa-report.json interface · precompiled dist (no tsx) · captioned MP4 (exit 0/2)',
    },
    role: {
      ko: '자막 MP4 녹화 · QA 리플레이 도구',
      en: 'Captioned MP4 recorder & QA replay tool',
    },
    summary: {
      ko: 'GitHub PR, 웹 URL 또는 저장된 Flow QA 실행(단일 웹·크로스 환경 여정)을 Hyeonse Design System 자막 카드가 들어간 H.264 MP4 영상으로 녹화하고 Codex 스킬 2종을 설치합니다.',
      en: 'Records GitHub PRs, web URLs or saved Flow QA runs (single-web and cross-environment journeys) into captioned H.264 MP4s styled with HDS cards, plus two Codex skills.',
    },
    compatibilityNotes: {
      ko: 'Flow QA 없이도 실행할 수 있습니다. Flow QA의 합성 실행 기록을 재생해 1280×720 H.264 영상을 만들었습니다. MP4 출력에는 FFmpeg와 FFprobe가 필요합니다.',
      en: 'Runs standalone or with Flow QA. Replaying a synthetic Flow QA run produced a 1280 × 720 H.264 video. MP4 output requires FFmpeg and FFprobe.',
    },
    skillPath: 'skills/demo-video/SKILL.md, skills/demo-video-profile/SKILL.md',
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/demo-video',
    repoUrl: 'https://github.com/hyeonse-swing/demo-video',
    sampleCommand: 'npx @ihyeon/demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --dry-run',
    statusLabel: { ko: '자막 MP4 · 스킬 2종', en: 'MP4 · 2 Codex skills' },
  },
  {
    id: 'return-review-console',
    name: '@ihyeon/return-review-console',
    shortName: 'return-review-console',
    version: '0.4.10',
    stage: 'reference',
    runtime: { ko: '로컬 SQLite 콘솔 · 정적 웹 데모', en: 'Local SQLite console · Static web demo' },
    nodeRange: '>=22.13.0',
    moduleFormat: 'ESM + CJS + d.ts + CLI',
    directDeps: [],
    peerDeps: [],
    cliBin: 'return-review-console',
    contract: {
      ko: 'SQLite 백업·복원 검증 · 로케일 기반 EN/KO CLI · Node <22.13 조기 차단 · qa:pr 통합 파이프라인',
      en: 'Verified SQLite backup/restore · locale-based EN/KO CLI · Node <22.13 fail-fast guard · qa:pr pipeline',
    },
    role: {
      ko: '통합 검증 참조 앱',
      en: 'End-to-end reference console',
    },
    summary: {
      ko: '결정 이력과 영수증의 SQLite 백업·복원을 지원하는 로컬 반품 콘솔이자, 합성 503 장애·복구 시나리오로 QA 패키지 연계를 CI에서 실증하는 참조 앱입니다.',
      en: 'Local SQLite return console with validated backup and restore, plus a reference CI workflow proving synthetic 503 fault capture, triage and Flow QA recovery.',
    },
    compatibilityNotes: {
      ko: '런타임 의존성 없이 Node 22.13 이상에서 실행합니다. 0.1.4의 승인 기록을 옮길 때 원본 데이터베이스를 보존하고, 백업을 복원한 뒤 이전 영수증을 다시 조회했습니다.',
      en: 'Runs on Node 22.13 or later with no runtime dependencies. A migration test with approvals from 0.1.4 preserved the original database and retrieved the old receipt after restoring a backup.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/return-review-console',
    repoUrl: 'https://github.com/hyeonse-swing/return-review-console',
    sampleCommand: 'npx @ihyeon/return-review-console',
    statusLabel: { ko: 'CI 통합 실증', en: 'CI Reference' },
  },
  {
    id: 'qa-mcp',
    name: '@ihyeon/qa-mcp',
    shortName: 'qa-mcp',
    version: '0.3.8',
    stage: 'agent',
    runtime: { ko: '로컬 stdio MCP 서버 · Node 22/24/26', en: 'Local stdio MCP server · Node 22/24/26' },
    nodeRange: '^22.13.0 || ^24.0.0 || >=26.0.0',
    moduleFormat: 'ESM + CJS + d.ts + CLI',
    directDeps: ['@modelcontextprotocol/sdk', 'zod'],
    peerDeps: [
      '@ihyeon/browser-error-log-protocol (optional)',
      '@ihyeon/error-to-test (optional)',
      '@ihyeon/flow-qa (optional)',
      '@ihyeon/demo-video (optional)',
      '@ihyeon/perf-median (optional)',
      '@ihyeon/webview-bridge-mock (optional)',
      '@ihyeon/a11y-gate (optional)',
    ],
    cliBin: 'qa-mcp',
    contract: {
      ko: 'MCP 9종 도구(qa_check_a11y 포함) · 11종 스키마 · qa://workspace/runs · 선택 peer 7종 지연 로드',
      en: '9 MCP tools (incl. qa_check_a11y) · 11 schemas · qa://workspace/runs · 7 lazy optional peers',
    },
    role: {
      ko: 'AI 에이전트용 MCP 서버',
      en: 'AI agent MCP server',
    },
    summary: {
      ko: 'Claude Code, Codex, Antigravity 같은 AI 코딩 에이전트가 @ihyeon QA 도구 9종(11종 계약 검증·오류 분석/추적·Flow 실행/비교·영상 리플레이·성능·웹뷰·qa_check_a11y)을 워크스페이스 샌드박스 안에서 표준 MCP stdio로 호출할 수 있게 합니다.',
      en: 'Exposes nine @ihyeon QA tools (11-schema contract validation, error analysis/trace, Flow QA run/compare, video replay, perf, WebView and qa_check_a11y) over local stdio MCP with strict workspace sandboxing and seven lazy optional peers.',
    },
    compatibilityNotes: {
      ko: '기본 설치에는 @modelcontextprotocol/sdk와 zod만 필요합니다. qa_validate_contract는 선택 패키지 7개 없이도 실행됩니다. TypeScript 7.1.2에서 ESM과 CommonJS 타입을 확인했고, 검사 범위에서 빠진 접근성 위반은 미검사로 구분했습니다.',
      en: 'Only @modelcontextprotocol/sdk and zod are required at runtime. The qa_validate_contract tool works without the seven optional peers. Checks covered ESM and CommonJS types with TypeScript 7.1.2 and confirmed that issues outside a follow-up scan stay marked as unscanned.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/qa-mcp',
    repoUrl: 'https://github.com/hyeonse-swing/qa-mcp',
    sampleCommand: 'npx -y @ihyeon/qa-mcp doctor --workspace .',
    statusLabel: { ko: 'MCP 9종 도구', en: '9 MCP tools' },
  },
  {
    id: 'perf-median',
    name: '@ihyeon/perf-median',
    shortName: 'perf-median',
    version: '0.1.8',
    stage: 'verify',
    runtime: { ko: '로컬 Lighthouse CLI · Node 22.19+/24/26', en: 'Local Lighthouse CLI · Node 22.19+/24/26' },
    nodeRange: '^22.19.0 || ^24.0.0 || >=26.0.0',
    moduleFormat: 'ESM + CJS + d.ts + CLI (+ ./core)',
    directDeps: ['lighthouse', 'chrome-launcher'],
    peerDeps: [],
    cliBin: 'perf-median',
    contract: {
      ko: 'perf-median/report-1 · N회 중앙값·IQR · 리소스 전송량 분해 · 환경 지문 · 예산 게이트',
      en: 'perf-median/report-1 · N-run median/IQR · transfer breakdown · env fingerprint · budget gate',
    },
    role: {
      ko: '웹 성능 중앙값 회귀 게이트',
      en: 'Web performance median gate',
    },
    summary: {
      ko: '별도 서버 없이 로컬 정적 빌드(--serve)나 URL을 Lighthouse로 N회 반복 측정해 중앙값·IQR과 에셋별 초기 전송량을 비교하고, 예산 초과 시 종료 코드 1과 Markdown·단일 파일 HTML 리포트를 생성합니다.',
      en: 'Runs Lighthouse N times against a local static build (--serve) or URL to compute median/IQR and per-asset transfer deltas, exiting 1 on budget breaches with Markdown or standalone HTML reports.',
    },
    compatibilityNotes: {
      ko: '측정에는 시스템 Chrome, CHROME_PATH 또는 Playwright의 Chromium을 사용합니다. 통계·예산·리포트만 필요하면 런타임 의존성이 없는 @ihyeon/perf-median/core를 사용하세요. TypeScript 7.1.2로 두 진입점의 ESM·CommonJS 타입을 확인했습니다. 접근성 하한이 90점이면 89점과 미측정 결과가 모두 실패합니다.',
      en: 'Measurements use system Chrome, CHROME_PATH or a cached Playwright Chromium build. Use @ihyeon/perf-median/core for statistics, budgets and reports without runtime dependencies. Both entry points passed ESM and CommonJS type checks with TypeScript 7.1.2. With a minimum accessibility score of 90, both 89 and an unavailable score fail.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/perf-median',
    repoUrl: 'https://github.com/hyeonse-swing/perf-median',
    sampleCommand: 'npx -y @ihyeon/perf-median measure --serve ./out --runs 5 --out ./perf-current.json',
    statusLabel: { ko: '중앙값 성능 게이트', en: 'Median perf gate' },
  },
  {
    id: 'webview-bridge-mock',
    name: '@ihyeon/webview-bridge-mock',
    shortName: 'webview-bridge-mock',
    version: '0.1.7',
    stage: 'verify',
    runtime: { ko: '브라우저 · Playwright · Node (0 deps)', en: 'Browser · Playwright · Node (0 deps)' },
    nodeRange: '^22.13.0 || ^24.0.0 || >=26.0.0',
    moduleFormat: 'ESM + CJS + d.ts (+ ./playwright, ./inspector)',
    directDeps: [],
    peerDeps: [],
    cliBin: null,
    contract: {
      ko: 'iOS WKWebView · Android Interface · RN WebView · Safe Area · timeline-1 JSON',
      en: 'iOS WKWebView · Android Interface · RN WebView · Safe Area · timeline-1 JSON',
    },
    role: {
      ko: '웹뷰 브리지 모킹 & 인스펙터',
      en: 'WebView bridge mock & inspector',
    },
    summary: {
      ko: '네이티브 앱 빌드나 시뮬레이터 없이 데스크톱 브라우저와 Playwright에서 결제 성공/취소, 본인인증 타임아웃, Safe Area 인셋 같은 웹뷰 브리지 시나리오를 0 런타임 의존성으로 재현·기록합니다.',
      en: 'Mocks iOS WKWebView, Android JavascriptInterface and RN WebView bridges with zero runtime dependencies so payment, auth timeout and Safe Area edge cases run in desktop browsers and Playwright CI.',
    },
    compatibilityNotes: {
      ko: '런타임 의존성 없이 결제 성공과 취소를 모의 실행할 수 있습니다. TypeScript 7.1.2에서 기본 API, /playwright, /inspector를 import와 require로 불러와 타입을 확인했습니다. destroy()는 원래 전역 객체와 CSS 변수를 복원합니다.',
      en: 'Simulate successful and cancelled payments without runtime dependencies. The main API, /playwright and /inspector passed import and require checks with TypeScript 7.1.2. Calling destroy() restores the original globals and CSS variables.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/webview-bridge-mock',
    repoUrl: 'https://github.com/hyeonse-swing/webview-bridge-mock',
    sampleCommand: 'npm install -D @ihyeon/webview-bridge-mock',
    statusLabel: { ko: '0 deps · 3 서브패스', en: '0 deps · 3 subpaths' },
  },
  {
    id: 'webview-qa-shell',
    name: '@ihyeon/webview-qa-shell',
    shortName: 'webview-qa-shell',
    version: WEBVIEW_QA_SHELL_VERSION,
    stage: 'verify',
    runtime: { ko: 'Node CLI · Expo Go (iOS/Android)', en: 'Node CLI · Expo Go (iOS/Android)' },
    nodeRange: '>=22.13.0',
    moduleFormat: 'ESM CLI',
    directDeps: [],
    peerDeps: [],
    cliBin: 'webview-qa-shell',
    contract: {
      ko: '테스트 URL · 독립 Expo 프로젝트',
      en: 'Test URL · Standalone Expo project',
    },
    role: {
      ko: '네이티브 웹뷰 QA 프로젝트 생성기',
      en: 'Native WebView QA project generator',
    },
    summary: {
      ko: '런타임 의존성 없이 별도 Expo 프로젝트를 생성합니다. 로컬·스테이징 URL을 실제 iOS WKWebView나 Android WebView에서 열어 탐색, 로그, Safe Area 동작을 확인할 수 있습니다.',
      en: 'Generates a standalone Expo project with zero CLI runtime dependencies. Open a local or staging URL in iOS WKWebView or Android WebView to inspect navigation, logs and safe-area behavior.',
    },
    compatibilityNotes: {
      ko: '생성한 프로젝트에서 pnpm 10.11.0으로 의존성을 설치하고 doctor를 실행합니다. iOS는 macOS와 Xcode 시뮬레이터, Android는 Android SDK와 에뮬레이터, 두 플랫폼에는 Expo SDK 55와 호환되는 Expo Go가 필요합니다. iOS 18.6 시뮬레이터와 Android API 36 에뮬레이터에서 확인했으며 실기기 검증은 남아 있습니다.',
      en: 'Install the generated project with pnpm 10.11.0 and run doctor. Launch requires macOS and an Xcode simulator for iOS, or the Android SDK and an emulator for Android. Both require Expo Go compatible with Expo SDK 55. Testing covered the iOS 18.6 simulator and Android API 36 emulator. Physical device testing is pending.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/webview-qa-shell',
    repoUrl: 'https://github.com/hyeonse-swing/webview-qa-shell',
    sampleCommand: WEBVIEW_QA_SHELL_INIT,
    statusLabel: { ko: '런타임 의존성 0개', en: '0 runtime deps' },
  },
  {
    id: 'a11y-gate',
    name: '@ihyeon/a11y-gate',
    shortName: 'a11y-gate',
    version: '0.1.6',
    stage: 'verify',
    runtime: { ko: 'Playwright · axe-core CLI · Node 22/24/26', en: 'Playwright · axe-core CLI · Node 22/24/26' },
    nodeRange: '^22.13.0 || ^24.0.0 || >=26.0.0',
    moduleFormat: 'ESM + CJS + d.ts + CLI (+ ./core)',
    directDeps: ['playwright', 'axe-core'],
    peerDeps: [],
    cliBin: 'a11y-gate',
    contract: {
      ko: 'a11y-gate/report-1 · baseline-1 · Light/Dark·Desktop/Mobile · 만료 면제 게이트',
      en: 'a11y-gate/report-1 · baseline-1 · Light/Dark & Desktop/Mobile · expiring waiver gate',
    },
    role: {
      ko: 'WCAG 접근성 회귀 게이트',
      en: 'WCAG accessibility regression gate',
    },
    summary: {
      ko: '별도 SaaS 없이 Playwright와 axe-core로 Light/Dark 테마 및 Desktop/Mobile 뷰포트의 WCAG 2.0/2.1 A/AA 위반을 검사하고, 지문 기반 기준선(baseline-1)과 만료형 면제(waiver)로 신규 접근성 회귀를 차단합니다.',
      en: 'Zero-SaaS WCAG 2.0/2.1 A/AA accessibility regression gate using Playwright and axe-core across Light/Dark themes and Desktop/Mobile viewports, blocking new regressions with fingerprinted baselines and expiring waivers.',
    },
    compatibilityNotes: {
      ko: '비교·지문·리포트만 필요하면 런타임 의존성이 없는 @ihyeon/a11y-gate/core를 사용하세요. 검사 대상은 정적 빌드(--serve), URL(--url), 실행 명령(--cmd)으로 지정합니다. TypeScript 7.1.2에서 두 진입점의 ESM·CommonJS 타입을 확인했습니다. A와 AA를 검사한 뒤 A만 다시 검사하면 이전 AA 위반은 미검사로 남습니다.',
      en: 'Use @ihyeon/a11y-gate/core for comparisons, fingerprints and reports without runtime dependencies. Scan a static build (--serve), URL (--url) or command (--cmd). Both entry points passed ESM and CommonJS type checks with TypeScript 7.1.2. After an A and AA scan, an A-only scan leaves earlier AA issues marked as unscanned.',
    },
    skillPath: null,
    npmUrl: 'https://www.npmjs.com/package/@ihyeon/a11y-gate',
    repoUrl: 'https://github.com/hyeonse-swing/a11y-gate',
    sampleCommand: 'npx -y @ihyeon/a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile',
    statusLabel: { ko: 'WCAG 회귀 게이트', en: 'WCAG a11y gate' },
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
      ko: '브라우저 SDK와 React Error Boundary가 protocol v1 배치 검증을 거쳐 오류와 직전 맥락을 로컬 SQLite 수집기에 기록합니다. 오프라인 대기 이벤트 보관과 React 선택형 복구 화면에서도 project와 eventId 참조를 보존합니다.',
      en: 'The browser SDK and React Error Boundary emit v1-validated records to a self-hosted SQLite collector, preserving project and eventId references across optional offline buffering and React recovery views.',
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
  "release": "0.4.7",
  "environment": "qa-pr",
  "type": "network",
  "message": "POST /api/returns/RET-2421/approve failed (503)",
  "page": "/returns/RET-2421"
}`,
    gateNote: {
      ko: '민감한 요청 본문, 헤더, 쿠키는 자동 수집에서 제외되며 단독 오류 수집기로 바로 쓸 수 있습니다.',
      en: 'Request bodies, headers and cookies stay excluded by default, and the SDK works standalone without any QA runner.',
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
      ko: 'Error to Test는 SDK JSON뿐 아니라 붙여넣은 오류 메시지나 JSONL만으로도 단독 동작합니다. 입력 바이트 해시를 기록하고, 로컬 검토 화면에서 작성 중인 단계 초안을 보존하며 기대 동작을 확정한 뒤 Flow QA 스위트를 준비합니다.',
      en: 'Error to Test works standalone on pasted reports or JSONL as well as SDK exports. It hashes every input, preserves in-progress review drafts locally and blocks unresolved candidates.',
    },
    handoffKey: 'cases/error-to-test.json + provenance.json (SHA-256)',
    inputLabel: { ko: 'SDK JSON · JSONL · 수동 제보 텍스트', en: 'SDK JSON · JSONL · Pasted report text' },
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
    title: { ko: '3. QA 실행 · 여정', en: '3. Run & compare QA' },
    headline: {
      ko: '브라우저·모바일과 크로스 환경 여정을 실행하고 분기 단계를 비교합니다',
      en: 'Run web, mobile and cross-environment journeys and compare exact step diffs',
    },
    packages: ['flow-qa', 'perf-median', 'webview-bridge-mock', 'webview-qa-shell', 'a11y-gate'],
    description: {
      ko: 'Flow QA는 검토된 스위트 해시와 명시적 assertion을 검사한 뒤 웹·모바일 대상이나 여러 환경을 오가는 journey(--record)를 실행합니다. 두 보고서에서 첫 분기 단계를 비교하고, Demo Video에 넘길 suite.json과 qa-report.json을 남깁니다.',
      en: 'Flow QA checks suite hashes and assertions before running web, mobile or cross-environment journeys (--record). It compares step-level diffs and saves suite.json and qa-report.json for optional MP4 replay.',
    },
    handoffKey: '.flowqa/runs/<run-id>/{suite.json, qa-report.json}',
    inputLabel: { ko: '검토된 Flow QA 스위트 · 웹/모바일 대상', en: 'Reviewed Flow QA suite · Web/mobile targets' },
    outputLabel: { ko: 'suite.json · qa-report.json · 단계 비교 결과', en: 'suite.json · qa-report.json · Step diff report' },
    command: 'flow-qa journey ./suite.json --record --out ./saved-run',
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
    id: 'replay',
    stepNumber: 4,
    title: { ko: '4. 자막 MP4 녹화', en: '4. Record MP4 replay' },
    headline: {
      ko: '저장된 QA 2파일이나 PR·웹 URL을 자막 H.264 MP4 영상으로 만듭니다',
      en: 'Turn saved two-file QA runs, GitHub PRs or URLs into captioned H.264 MP4s',
    },
    packages: ['demo-video'],
    description: {
      ko: 'Demo Video는 PR이나 일반 URL에서 단독 녹화할 수 있고, Flow QA와 연계할 때는 suite.json과 qa-report.json 두 파일만 받아 스냅샷 해시를 검증한 뒤 단일 웹 리플레이나 크로스 환경 여정 클립을 EN/KO 자막 MP4로 합성합니다.',
      en: 'Demo Video records GitHub PRs or URLs standalone, or accepts just suite.json and qa-report.json from Flow QA to verify snapshot hashes and render single-web replays or cross-environment journey clips with EN/KO captions.',
    },
    handoffKey: 'suite.json + qa-report.json -> captioned H.264 MP4 (exit 0 / 2)',
    inputLabel: { ko: 'saved-run/{suite.json, qa-report.json} 또는 PR·URL', en: 'saved-run/{suite.json, qa-report.json} or PR/URL' },
    outputLabel: { ko: 'HDS 자막 카드 H.264 MP4 · FFprobe 검증 결과', en: 'HDS-styled captioned H.264 MP4 · FFprobe check' },
    command: 'demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --dry-run',
    artifactTitle: 'demo-video replay · contract check',
    artifactCode: `Input:   suite.json + qa-report.json (hash checked)
Modes:   single-web replay or saved journey clips
Caption: EN default (--lang ko), HDS rounded cards
Exit:    0 = pass MP4 · 2 = fail MP4 · 1 = error`,
    gateNote: {
      ko: '녹화 머신에 Flow QA 패키지를 설치할 필요가 없으며, 실패한 실행도 종료 코드 2와 함께 실패 단계 자막 MP4를 생성합니다.',
      en: 'Runs without Flow QA installed on the recording machine, and produces a failed-step MP4 with exit code 2 when assertions fail.',
    },
  },
  {
    id: 'reference',
    stepNumber: 5,
    title: { ko: '5. 통합 CI 실증', en: '5. Full CI reference' },
    headline: {
      ko: '합성 503 장애 재현부터 복구 통과까지 패키지 연계를 CI에서 증명합니다',
      en: 'Validate end-to-end package compatibility from fault injection to recovery in CI',
    },
    packages: ['return-review-console', 'sdk', 'error-to-test', 'flow-qa', 'demo-video'],
    description: {
      ko: 'Return Desk는 SQLite 백업·복원을 갖춘 단독 반품 콘솔이면서, qa:pr 스크립트로 503 장애 수집 → Error to Test 검토 → Flow QA 실패(exit 2)·복구(exit 0) 실행을 검증하는 참조 템플릿을 제공합니다. 저장된 실행 폴더는 Demo Video로 바로 영상화할 수 있습니다.',
      en: 'Return Desk runs standalone with validated SQLite backup/restore and ships a qa:pr CI workflow proving 503 capture, Error to Test review and Flow QA fail (exit 2) to recovery (exit 0), with saved runs ready for Demo Video.',
    },
    handoffKey: 'qa/.runs/pr-*/summary.json + event-trace.json',
    inputLabel: { ko: '로컬 앱 서버 · 합성 데이터 RET-2421', en: 'Local app server · Synthetic fixture RET-2421' },
    outputLabel: { ko: 'summary.json · event-trace.json · 선택 MP4', en: 'summary.json · event-trace.json · Optional MP4' },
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
  {
    id: 'agent',
    stepNumber: 6,
    title: { ko: '6. AI 에이전트 MCP', en: '6. AI agent MCP' },
    headline: {
      ko: 'Claude·Codex·Antigravity가 워크스페이스 안에서 안전하게 QA 도구를 호출합니다',
      en: 'Let Claude, Codex and Antigravity invoke QA tools safely inside a workspace sandbox',
    },
    packages: ['qa-mcp', 'error-to-test', 'flow-qa', 'demo-video', 'perf-median', 'webview-bridge-mock', 'a11y-gate'],
    description: {
      ko: '@ihyeon/qa-mcp는 셸 인자 조합이나 OS별 쿼팅 없이 9종 MCP 도구(qa_check_a11y 포함), 11종 스키마 검증과 qa://workspace/runs 리소스를 stdio로 제공합니다. 선택 peer 7종 중 없는 패키지는 정확한 설치 명령을 반환하며, 모든 입출력 경로를 --workspace realpath 안으로 제한합니다.',
      en: '@ihyeon/qa-mcp exposes nine typed MCP tools (including qa_check_a11y), 11-schema validation and the qa://workspace/runs resource over stdio without brittle shell quoting. Missing optional peers return exact install commands, and every path stays locked inside --workspace.',
    },
    handoffKey: 'stdio MCP · 9 tools + 11 schemas + qa://workspace/runs (realpath sandbox)',
    inputLabel: { ko: 'MCP 클라이언트 요청 · --workspace 경계', en: 'MCP client tool call · --workspace root' },
    outputLabel: { ko: '구조화 JSON 결과 · 검토/비교/리플레이/A11y 출력', en: 'Structured JSON tool output · Diff, replay & a11y results' },
    command: 'npx -y @ihyeon/qa-mcp init-config --client codex --workspace .',
    artifactTitle: 'qa-mcp · exposed tools & safety guards',
    artifactCode: `Tools:    qa_validate_contract (11 schemas, 0 peers)
          qa_analyze_errors · qa_trace_error
          qa_run_flow (dryRun/rerun) · qa_compare_runs
          qa_record_replay · qa_measure_perf
          qa_inspect_webview · qa_check_a11y
Resource: qa://workspace/runs (read-only)
Guards:   realpath sandbox · safeChildEnv · review gate`,
    gateNote: {
      ko: '상위 경로 탈출(../)과 심볼릭 링크 우회를 차단하고, error-to-test의 사람 검토 게이트를 그대로 유지합니다.',
      en: 'Blocks path traversal (../) and symlink escapes, and never bypasses the Error to Test human review gate.',
    },
  },
];

export const CONTRACT_RULES: ContractRule[] = [
  {
    id: 'event-v1',
    title: {
      ko: '버전드 이벤트 프로토콜 v1과 배치 검증',
      en: 'Versioned event protocol v1 & batch validation',
    },
    packages: 'protocol 0.2.53 · sdk 0.2.53 · react 0.2.53 · error-to-test 0.5.29',
    summary: {
      ko: '수집 측 3개 패키지와 분석 도구가 schemaVersion 1, 수집기 배치 검증과 { project, eventId } 참조 쌍을 공유합니다. 오프라인 버퍼링이나 React 복구 화면을 거쳐도 오류 추적 키가 유지됩니다.',
      en: 'All three capture packages and the analyzer share schemaVersion 1, collector batch validation and the { project, eventId } pair, preserving traceability through offline queues and React recovery views.',
    },
    guarantee: {
      ko: '직렬화 중 변하는 breadcrumb나 손상된 배치를 거절하고, 네트워크 상태 0과 리소스 오류 원형을 보존합니다.',
      en: 'Rejects mutating breadcrumbs or malformed batches, while preserving opaque network status 0 and resource errors.',
    },
    snippet: '{ "project": "return-desk", "eventId": "evt_ret2421_503" }',
  },
  {
    id: 'byte-integrity',
    title: {
      ko: '원본 바이트 SHA-256과 사람 검토 게이트',
      en: 'Raw byte SHA-256 & human review gate',
    },
    packages: 'error-to-test 0.5.29 · flow-qa 0.16.6',
    summary: {
      ko: '최대 50개 입력 파일(10 MiB)을 엄격한 UTF-8로 검증하고 입력 순서별 SHA-256을 provenance.json에 남깁니다. 재현 조건이나 기대 결과 출처가 없으면 후보를 차단하고, 관측된 모든 묶음을 unselected·blocked·review-ready로 구분합니다.',
      en: 'Validates up to 50 input files (10 MiB) as strict UTF-8 with ordered SHA-256 digests in provenance.json. Missing setup or expected-behavior sources keep candidates blocked and visible.',
    },
    guarantee: {
      ko: '작성 중인 검토 초안의 미완성 단계 JSON을 보존하며, 미실행 케이스나 외부 관찰은 러너 통과로 합산하지 않습니다.',
      en: 'Preserves in-progress draft step JSON locally, and never merges unrun cases or external observations into runner passes.',
    },
    snippet: 'error-to-test verify ./reviewed --input morning.json --input afternoon.json',
  },
  {
    id: 'step-diff',
    title: {
      ko: '단계별 분기 비교, 연결 재실행과 크로스 환경 여정',
      en: 'Step-level diff, linked reruns & journeys',
    },
    packages: 'flow-qa 0.16.6 · error-to-test 0.5.29 · return-review-console 0.4.10',
    summary: {
      ko: '실패 케이스를 원본 실행에 연결해 재실행하고 compare로 첫 분기 단계를 찾습니다. v0.13.0부터는 flow-qa journey로 웹·어드민·모바일 앱을 오가는 단일 여정을 실행하고 실패 대상과 단계를 기록합니다.',
      en: 'Linked reruns and compare pinpoint the first diverging step across runs. Starting in v0.13.0, flow-qa journey runs cross-environment web and mobile cases and marks failing targets and unrun phases.',
    },
    guarantee: {
      ko: '정규화된 대상 식별값의 SHA-256 지문으로 환경을 분리해 다른 대상의 통과가 현재 실패를 가리지 않습니다.',
      en: 'Normalized target SHA-256 fingerprints isolate environments so a pass on one target never masks a failure on another.',
    },
    snippet: 'flow-qa journey ./suite.json --record --out ./saved-run',
  },
  {
    id: 'two-file-replay',
    title: {
      ko: '2파일 리플레이와 자막 MP4 핸드오프',
      en: 'Two-file replay & captioned MP4 handoff',
    },
    packages: 'flow-qa 0.16.6 · demo-video 0.5.4',
    summary: {
      ko: 'Flow QA와 Demo Video 사이의 전체 인터페이스는 suite.json과 qa-report.json 두 파일뿐입니다. Demo Video는 스냅샷 해시를 검증한 뒤 단일 웹 케이스는 자체 Playwright로 재실행하고, 녹화된 여정은 내장 클립을 순서대로 합쳐 자막 MP4를 만듭니다.',
      en: 'The entire contract between Flow QA and Demo Video is two files: suite.json and qa-report.json. Demo Video checks snapshot hashes, replays single-web cases locally or stitches recorded journey clips into a captioned MP4.',
    },
    guarantee: {
      ko: '녹화 머신에 Flow QA 설치가 불필요하며, 실패 케이스도 종료 코드 2와 함께 실패 지점이 표시된 MP4를 생성합니다.',
      en: 'Requires no Flow QA install on the recording machine, and exits 2 while still producing an MP4 pinpointing the failing step.',
    },
    snippet: 'demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --dry-run',
  },
  {
    id: 'mcp-sandbox',
    title: {
      ko: '워크스페이스 샌드박스 MCP 브리지',
      en: 'Workspace-sandboxed MCP bridge',
    },
    packages: 'qa-mcp 0.3.8 · error-to-test 0.5.29 · flow-qa 0.16.6 · demo-video 0.5.4 · perf-median 0.1.8 · a11y-gate 0.1.6',
    summary: {
      ko: 'AI 코딩 에이전트가 9종 QA 도구(11종 계약·오류·흐름·영상·성능·웹뷰·qa_check_a11y)와 저장 실행 목록을 표준 MCP stdio로 호출할 때 --workspace 바깥 경로와 심볼릭 링크 탈출을 차단하고, 선택 peer 7종 중 설치된 것만 지연 로드합니다.',
      en: 'Exposes nine QA tools (11 schemas, errors, flows, replay, performance, WebView and qa_check_a11y) and saved run discovery over stdio MCP while blocking paths and symlinks outside --workspace and loading the seven optional @ihyeon peers lazily.',
    },
    guarantee: {
      ko: '자식 프로세스 환경변수에서 토큰·시크릿을 제거하며, error-to-test 사람 검토 게이트를 우회하지 않습니다.',
      en: 'Strips secret tokens from child process environments and preserves the Error to Test human review gate.',
    },
    snippet: 'npx -y @ihyeon/qa-mcp doctor --workspace . --json',
  },
  {
    id: 'perf-and-webview',
    title: {
      ko: '성능 중앙값 · 웹뷰 타임라인 · WCAG A11y 기준선',
      en: 'Performance median, WebView timeline & WCAG a11y baseline',
    },
    packages: 'perf-median 0.1.8 · webview-bridge-mock 0.1.7 · a11y-gate 0.1.6 · flow-qa 0.16.6',
    summary: {
      ko: 'perf-median은 N회 중앙값·IQR과 SHA-256 환경 지문을 perf-median/report-1에 남기고, webview-bridge-mock은 3종 네이티브 브리지 호출을 timeline-1으로 기록하며, a11y-gate는 Light/Dark·Desktop/Mobile WCAG 2.0/2.1 A/AA 검사와 만료형 waiver 기준선을 a11y-gate/report-1·baseline-1으로 관리합니다.',
      en: 'perf-median saves N-run medians, IQR and SHA-256 environment fingerprints in perf-median/report-1, webview-bridge-mock logs three native bridge adapters in timeline-1, and a11y-gate enforces Light/Dark & Desktop/Mobile WCAG 2.0/2.1 A/AA gates with expiring waivers via a11y-gate/report-1 and baseline-1.',
    },
    guarantee: {
      ko: '성능 비교 시 환경 불일치를 경고하고, 웹뷰 모킹은 destroy()로 전역을 복원하며, a11y-gate는 신규 위반과 만료된 waiver를 종료 코드 1로 차단합니다.',
      en: 'Warns on environment mismatches in perf diffs, restores globals cleanly on WebView mock destroy(), and exits 1 on new WCAG violations or expired waivers.',
    },
    snippet: 'npx -y @ihyeon/a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile',
  },
];

export const LOOP_STEPS: LoopStep[] = [
  {
    step: 1,
    title: { ko: '합성 반품 콘솔에 503 장애 주입', en: 'Inject a 503 outage in Return Desk' },
    packages: '@ihyeon/return-review-console · @ihyeon/browser-error-log · @ihyeon/browser-error-log-react',
    detail: {
      ko: '공개 저장소에서 회귀 흐름 전체를 한 번 실행합니다. 스크립트가 로컬 앱과 수집기를 띄우고 합성 반품 RET-2421의 승인 API에서 503을 재현합니다. 완료 시 생성한 결과 폴더를 출력합니다.',
      en: 'Run the full regression flow once from the public source checkout. The script starts the local app and collector, reproduces the 503 while approving synthetic return RET-2421, and prints the evidence directory.',
    },
    command: RETURN_DESK_QA_RUN,
    outcome: { ko: '오류 참조 { project: "return-desk", eventId } 확보', en: 'Captured reference { project: "return-desk", eventId }' },
    tone: 'neutral',
  },
  {
    step: 2,
    title: { ko: '수집된 Protocol v1 이벤트 확인', en: 'Inspect the captured Protocol v1 event' },
    packages: '@ihyeon/browser-error-log-protocol · @ihyeon/browser-error-log',
    detail: {
      ko: '스크립트가 합성 503 요청에 해당하는 SDK 이벤트를 captured.json에 기록합니다. EVIDENCE를 앞 단계에 출력된 실제 폴더 경로로 바꿔 이벤트 ID와 프로젝트를 확인하세요.',
      en: 'The script saves the SDK event for the synthetic 503 in captured.json. Set EVIDENCE to the directory printed above and inspect its event ID and project.',
    },
    command: 'EVIDENCE="qa/.runs/pr-YOUR_RUN_ID"\ncat "$EVIDENCE/captured.json"',
    outcome: { ko: 'schemaVersion 1 JSON 아티팩트 생성', en: 'Schema v1 JSON artifact written' },
    tone: 'neutral',
  },
  {
    step: 3,
    title: { ko: '오류 참조로 그룹 조회 및 회귀 케이스 준비', en: 'Look up group and prepare regression case' },
    packages: '@ihyeon/error-to-test',
    detail: {
      ko: '스크립트가 검토된 승인 요구사항과 오류 입력으로 케이스를 만듭니다. 준비 상태와 생성된 작업 공간에서 케이스를 다시 검증할 수 있습니다.',
      en: 'The script creates a case from the reviewed approval requirement and captured error. Check readiness and revalidate the case in the generated workspace.',
    },
    command: 'npx --no-install error-to-test readiness "$EVIDENCE/reviewed"\nnpx --no-install flow-qa validate cases/error-to-test.json --workspace "$EVIDENCE/workspace"',
    outcome: { ko: '원본 SHA-256 검증 및 Flow QA 스위트 준비 완료', en: 'SHA-256 verified and Flow QA suite ready' },
    tone: 'neutral',
  },
  {
    step: 4,
    title: { ko: '장애 상태에서 실패 게이트 검증', en: 'Confirm failure gate under outage' },
    packages: '@ihyeon/flow-qa · @ihyeon/error-to-test',
    detail: {
      ko: '장애 상태에서 Flow QA는 승인 결과 확인에 실패해 종료 코드 1을 반환합니다. 스크립트가 그 보고서를 연결하면 error-to-test results --require-pass가 종료 코드 2를 반환합니다.',
      en: 'While the fault is active, Flow QA exits 1 when its approval assertion fails. The script links that report and error-to-test results --require-pass exits 2.',
    },
    command: 'cat "$EVIDENCE/failure-gate.json"',
    outcome: { ko: '게이트 종료 코드 2 · 승인 상태 확인 실패 기록', en: 'Gate exits 2 · Approval assertion failure recorded' },
    tone: 'fail',
  },
  {
    step: 5,
    title: { ko: '복구 후 같은 케이스 실행과 원본 연결', en: 'Verify recovery and trace the original error' },
    packages: '@ihyeon/flow-qa · @ihyeon/error-to-test',
    detail: {
      ko: '스크립트가 장애를 끄고 같은 케이스를 실행해 두 번째 보고서를 원본 오류에 연결합니다. 결과 요약에서 최신 실행의 통과를 확인하고 event-trace.json에서 오류와 케이스의 연결을 확인할 수 있습니다.',
      en: 'The script disables the fault, runs the same case and links the second report to the original error. Inspect the latest pass and trace the error to the case in event-trace.json.',
    },
    command: 'npx --no-install error-to-test results "$EVIDENCE/reviewed" --require-pass\ncat "$EVIDENCE/event-trace.json"',
    outcome: { ko: '게이트 종료 코드 0 · 통과한 케이스와 원본 오류 연결', en: 'Gate exits 0 · Passing case linked to source error' },
    tone: 'pass',
  },
  {
    step: 6,
    title: { ko: '선택 단계 · 영상 리플레이 입력 검증', en: 'Optional · Check inputs for video replay' },
    packages: '@ihyeon/demo-video',
    detail: {
      ko: '저장된 suite.json과 qa-report.json을 Demo Video에 넘겨 입력 해시를 검증합니다. 실제 녹화는 보고서의 로컬 주소에서 앱과 합성 대기 상태를 다시 준비한 뒤 --dry-run을 빼고 실행하세요.',
      en: 'Pass the saved suite.json and qa-report.json to Demo Video to verify the inputs. To record, start the app at the saved local URL with the synthetic return pending and remove --dry-run.',
    },
    command: [
      `RUN_ID=$(node -p 'require(process.argv[1]).recoveryRunId' "./$EVIDENCE/summary.json")`,
      `CASE_ID=$(node -p 'require(process.argv[1]).caseId' "./$EVIDENCE/summary.json")`,
      'npx --yes @ihyeon/demo-video replay "$EVIDENCE/workspace/.flowqa/runs/$RUN_ID" --case "$CASE_ID" --out "$EVIDENCE/ret-2421.mp4" --dry-run',
    ].join('\n'),
    outcome: { ko: '종료 코드 0 · 합성 승인 케이스의 리플레이 입력 확인', en: 'Exit code 0 · Replay inputs verified for the synthetic approval' },
    tone: 'pass',
  },
];

export const UI_COPY = {
  ko: {
    brand: '@ihyeon QA Suite',
    skipToContent: '본문으로 바로가기',
    languageLabel: '언어 선택',
    nav: {
      ariaLabel: '주요 섹션',
      pipeline: '호환 파이프라인',
      builder: '구성 빌더',
      matrix: '패키지 매트릭스',
      contracts: '공유 계약',
      validator: '계약 검증',
      walkthrough: '통합 검증',
    },
    hero: {
      title: '브라우저 오류에서 회귀·성능·웹뷰·접근성·MCP 자동화까지',
      subtitle:
        '열두 개의 @ihyeon npm 패키지와 Chrome·Firefox MV3 DevTools 확장을 소개합니다. 오류 수집, 회귀·성능·접근성 검사, 웹뷰 브리지 모킹과 네이티브 웹뷰 테스트, 영상 리플레이, MCP에 필요한 도구를 골라 쓸 수 있습니다.',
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
        '열두 개 패키지 중 필요한 도구를 선택하면 버전, Node.js 기준, 시스템 요구 사항과 설치 명령을 확인할 수 있습니다.',
      frameworkLabel: '오류 수집 SDK 환경',
      frameworkOptions: {
        none: '사용 안 함 (QA · 녹화 도구만 단독 사용)',
        vanilla: 'Vanilla · 일반 웹',
        react: 'React 18 · 19',
      },
      collectorLabel: '수집 백엔드 방식',
      collectorOptions: {
        selfHosted: '자체 SQLite 수집기',
        custom: '커스텀 백엔드 (Protocol 계약)',
      },
      qaModulesLabel: '독립 · 연계할 QA 및 영상 패키지',
      qaOptions: {
        errorToTest: 'Error to Test · 회귀 TC 후보 생성 (텍스트·JSONL 단독 가능)',
        flowQa: 'Flow QA · 로컬 브라우저·모바일·여정 실행 (단독 가능)',
        demoVideo: 'Demo Video · 자막 MP4 녹화 및 QA 리플레이 (PR·URL 단독 가능)',
        returnConsole: 'Return Desk · 통합 CI 참조 콘솔 (단독 가능)',
        qaMcp: 'QA MCP · AI 에이전트용 stdio MCP 서버 (9종 도구 · 7종 선택 peer)',
        perfMedian: 'Perf Median · N회 Lighthouse 중앙값·전송량 회귀 게이트 (단독 가능)',
        a11yGate: 'A11y Gate · Light/Dark·Desktop/Mobile WCAG 2.0/2.1 접근성 회귀 게이트 (단독 가능)',
      },
      webviewQa: {
        heading: '웹뷰 QA',
        mockHint: '브라우저와 Playwright에서 네이티브 브리지 응답을 모킹합니다.',
        shellHint: '독립 Expo 프로젝트를 만들어 실제 iOS·Android 웹뷰에서 URL을 엽니다.',
        mockDocs: 'WebView Bridge Mock 문서',
        shellDocs: 'WebView QA Shell 문서',
        setupHeading: 'WebView QA Shell 프로젝트 만들기',
        setupHint: '새 폴더를 만들 위치에서 실행하세요.',
        launchHint: '테스트할 URL로 바꾸고 대상 플랫폼의 명령을 실행하세요.',
      },
      pmLabel: '패키지 매니저',
      compatSummary: '호환성 점검 결과',
      nodeRequirement: '공통 Node.js 지원 버전',
      peerRequirement: '프레임워크 · 시스템 조건',
      selectedPackages: '선택된 @ihyeon 패키지',
      autoIncluded: '자동 의존',
      installHeading: '설치 명령어',
      wiringHeading: '앱 코드 예시',
      workflowHeading: '실행 명령',
      workflowHint: 'Bash 또는 Zsh에서 단계별로 실행하세요. 예시 입력과 경로는 현재 프로젝트에 맞게 바꾸세요.',
      aiSkillsHeading: 'AI 에이전트 · Codex 스킬 설치',
      emptySelection: '최소 한 개 이상의 패키지를 선택해 주세요.',
    },
    matrix: {
      heading: '열두 개 npm 패키지 호환성 매트릭스',
      intro:
        '각 패키지의 최신 공개 버전, 런타임 요구 사항과 공유 계약을 한 표에서 확인합니다. 행을 선택하면 의존 관계와 CLI, 내장 스킬 경로가 열립니다.',
      filterLabel: '단계 필터',
      filters: {
        all: '전체 12종',
        capture: '수집 (3)',
        triage: '후보 생성 (1)',
        verify: '실행 · 성능 · 웹뷰 · A11y (5)',
        replay: 'MP4 리플레이 (1)',
        reference: '통합 검증 (1)',
        agent: 'AI MCP (1)',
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
        skill: '내장 AI · Codex 스킬',
        notes: '호환성 참고',
        none: '없음',
        npmLink: 'npm 패키지 보기',
        githubLink: 'GitHub 저장소',
        releaseLink: '릴리스',
        viewerLink: '로그 뷰어 열기',
      },
    },
    contracts: {
      heading: '패키지 버전이 달라도 이어지는 여섯 가지 호환 계약',
      intro:
        '열두 개 패키지와 Chrome·Firefox MV3 확장은 각각 릴리스됩니다. 도구끼리 결과를 주고받을 때는 버전이 있는 JSON 계약과 해시·지문으로 호환성을 확인합니다.',
    },
    validator: {
      heading: '로컬 JSON 계약 검증기',
      intro:
        '@ihyeon 패키지 간 주고받는 11종 JSON 스키마(오류 내보내기·참조, 프로필, 스위트, 실행·여정 보고서, Perf Median 보고서·예산, WebView 브리지 타임라인, A11y Gate 보고서·기준선)와 5종 교차 계약 쌍을 즉시 점검합니다.',
      privacyBadge: '브라우저 내에서만 검사되며 외부로 전송되지 않습니다',
      presetsLabel: '합성 샘플 프리셋',
      clearButton: '초기화',
      pairToggleLabel: '쌍 · 교차 계약 검사 (suite + report / errors + ref / perf + budget / a11y report + baseline)',
      dropzoneTitle: '.json 파일 1~2개를 여기에 놓거나 선택하세요',
      dropzoneHint: '2개 파일을 한 번에 놓으면 자동으로 쌍 검사 모드로 전환됩니다.',
      chooseFiles: 'JSON 파일 선택',
      primaryLabel: '기본 JSON 아티팩트',
      primaryPlaceholder: '여기에 @ihyeon JSON을 붙여넣거나 위 샘플을 선택하세요...',
      secondaryLabel: '보조 JSON (qa-report.json · { project, eventId } 참조 · profile.json · budget.json · a11y-baseline.json)',
      secondaryPlaceholder: '교차 검사할 두 번째 JSON을 붙여넣으세요...',
      emptyTitle: '검사할 JSON을 입력하거나 샘플을 선택하세요',
      emptyDescription:
        '지원 계약: Browser Error Log v1, Error to Test profile-1, Flow QA suite-1 / report-1 / journey-report-1, Perf Median report-1 / budget-1, WebView Bridge timeline-1, A11y Gate report-1 / baseline-1, { project, eventId } 참조.',
      statusPass: '통과',
      statusFail: '실패',
      statusPairPass: '교차 검사 통과',
      statusPairFail: '교차 검사 실패',
      detectedLabel: '감지된 계약',
      metadataHeading: '추출된 핵심 메타데이터',
      pairHeading: '교차 계약 검사 결과',
      primarySubHeading: '기본 아티팩트 진단',
      secondarySubHeading: '보조 아티팩트 진단',
      matchedIdsLabel: '일치한 ID / 통과 기준',
      errorsHeading: '오류',
      warningsHeading: '경고 및 참고',
      nextCommandHeading: '다음 권장 CLI 명령',
      fileReadError: '파일을 읽는 중 오류가 발생했습니다. UTF-8 텍스트 JSON 파일인지 확인해 주세요.',
      metaLabels: {
        schemaVersion: '스키마 버전',
        project: '프로젝트',
        eventId: '이벤트 ID',
        eventCount: '이벤트 수',
        profileName: '프로필 이름',
        scenarioCount: '시나리오 수',
        suiteId: '스위트 ID',
        runId: '실행 ID',
        suiteHash: 'suiteHash (SHA-256)',
        journeyId: '여정 ID',
        caseCount: '케이스 요약',
        stepCount: '단계 수',
        targets: '실행 대상',
        clipBudget: '임베디드 클립 용량',
        perfPreset: '측정 프리셋',
        perfPath: '측정 경로',
        envFingerprint: '환경 지문',
        runCount: '반복 측정 횟수',
        perfScoreMedian: '성능 점수 중앙값',
        lcpMedianMs: 'LCP 중앙값',
        totalTransferBytes: '총 전송량 중앙값',
        thresholdCount: '예산 임계값 수',
        entryCount: '타임라인 항목 수',
        adapters: '브리지 어댑터',
        activeScenario: '활성 시나리오',
        evictedCount: '제거된 항목 수',
        a11yOrigin: '검사 Origin',
        a11yRoutes: '검사 경로',
        a11yThemes: '검사 테마',
        a11yViewports: '검사 뷰포트',
        a11yAxeVersion: 'axe-core 버전',
        a11yTotalTargets: '스캔 매트릭스 수',
        a11yViolationCount: '위반 건수',
        a11yBaselineEntries: '기준선 항목 수',
        a11yWaiverCount: '면제(Waiver) 수',
      },
    },
    walkthrough: {
      heading: 'Return Desk CI 검증과 선택적 MP4 리플레이 루프',
      intro:
        '실제 CI에서 503 승인 장애를 만들고 복구한 뒤, 원할 때 저장된 QA 실행을 자막 영상으로 남기기까지 일곱 개 패키지의 핸드오프를 따라가 보세요.',
      outcomeLabel: '검증 결과',
    },
    footer: {
      title: '@ihyeon QA Suite',
      note: 'MIT 라이선스 · 독립 사용과 선택적 연계를 지원하는 로컬 퍼스트 QA · 영상 생태계',
      returnDeskDemo: 'Return Desk 데모',
      portfolio: '포트폴리오 (hyeonse.dev)',
      githubProfile: 'GitHub (@hyeonse-swing)',
      npmOrg: 'npm (@ihyeon)',
    },
  },
  en: {
    brand: '@ihyeon QA Suite',
    skipToContent: 'Skip to main content',
    languageLabel: 'Language',
    nav: {
      ariaLabel: 'Primary navigation',
      pipeline: 'Pipeline',
      builder: 'Stack builder',
      matrix: 'Matrix',
      contracts: 'Contracts',
      validator: 'Validator',
      walkthrough: 'CI loop',
    },
    hero: {
      title: 'One compatible loop from browser error to QA, perf, WebView, a11y & MCP',
      subtitle:
        'Explore twelve @ihyeon npm packages and the Chrome and Firefox MV3 DevTools extension. Choose from error capture, regression, performance and accessibility checks, WebView bridge mocking and native WebView testing, MP4 replay, and MCP.',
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
        'Choose from twelve packages to see compatible versions, Node.js baselines, system prerequisites and setup commands.',
      frameworkLabel: 'Browser error SDK setup',
      frameworkOptions: {
        none: 'None (use QA or recording tools standalone)',
        vanilla: 'Vanilla · Any web app',
        react: 'React 18 · 19',
      },
      collectorLabel: 'Collection backend',
      collectorOptions: {
        selfHosted: 'Self-hosted SQLite collector',
        custom: 'Custom backend (Protocol contract)',
      },
      qaModulesLabel: 'Standalone or paired QA & recording tools',
      qaOptions: {
        errorToTest: 'Error to Test · Regression candidate generator (works on pasted text/JSONL alone)',
        flowQa: 'Flow QA · Local web, mobile & journey runner (works standalone)',
        demoVideo: 'Demo Video · Captioned MP4 recorder & QA replay (works on PRs/URLs alone)',
        returnConsole: 'Return Desk · End-to-end CI reference (works standalone)',
        qaMcp: 'QA MCP · Local stdio MCP server for Claude, Codex & Antigravity (9 tools · 7 optional peers)',
        perfMedian: 'Perf Median · N-run Lighthouse median & asset transfer regression gate',
        a11yGate: 'A11y Gate · Light/Dark & Desktop/Mobile WCAG 2.0/2.1 accessibility regression gate',
      },
      webviewQa: {
        heading: 'WebView QA',
        mockHint: 'Mock native bridge replies in a browser or Playwright.',
        shellHint: 'Generate an Expo project to open a URL inside a real iOS or Android WebView.',
        mockDocs: 'WebView Bridge Mock docs',
        shellDocs: 'WebView QA Shell docs',
        setupHeading: 'Create a WebView QA Shell project',
        setupHint: 'Run from the parent directory for your new project.',
        launchHint: 'Replace the example URL and run the command for your platform.',
      },
      pmLabel: 'Package manager',
      compatSummary: 'Compatibility check',
      nodeRequirement: 'Shared supported Node.js versions',
      peerRequirement: 'Framework & system prerequisites',
      selectedPackages: 'Selected @ihyeon packages',
      autoIncluded: 'Auto dependency',
      installHeading: 'Install command',
      wiringHeading: 'Application code example',
      workflowHeading: 'Run commands',
      workflowHint: 'Run each stage in Bash or Zsh. Replace the example inputs and paths with those for your project.',
      aiSkillsHeading: 'Install bundled AI & Codex skills',
      emptySelection: 'Select at least one package to generate a setup.',
    },
    matrix: {
      heading: 'Twelve-package compatibility matrix',
      intro:
        'Inspect current npm versions, runtime baselines and shared contracts in one table. Select any row to inspect dependencies, CLI binaries and bundled skill paths.',
      filterLabel: 'Stage filter',
      filters: {
        all: 'All 12 packages',
        capture: 'Capture (3)',
        triage: 'Triage (1)',
        verify: 'Verify · Perf · WebView · A11y (5)',
        replay: 'MP4 replay (1)',
        reference: 'Reference (1)',
        agent: 'AI MCP (1)',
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
        skill: 'Bundled AI & Codex skills',
        notes: 'Compatibility notes',
        none: 'None',
        npmLink: 'View on npm',
        githubLink: 'GitHub repository',
        releaseLink: 'Release',
        viewerLink: 'Open log viewer',
      },
    },
    contracts: {
      heading: 'Six contracts that keep independent releases compatible',
      intro:
        'The twelve packages and the Chrome and Firefox MV3 extension release independently. Where tools exchange artifacts, versioned JSON contracts, hashes and fingerprints verify compatibility.',
    },
    validator: {
      heading: 'Local JSON Contract Validator',
      intro:
        'Auto-detect and validate all eleven @ihyeon JSON schemas—Browser Error Log exports & refs, Error to Test profiles, Flow QA suites/reports/journeys, Perf Median reports/budgets, WebView bridge timelines and A11y Gate reports/baselines—plus five cross-contract pairs.',
      privacyBadge: '100% local in browser — nothing is uploaded',
      presetsLabel: 'Synthetic sample presets',
      clearButton: 'Clear',
      pairToggleLabel: 'Pair / Cross-Contract Check (suite + report / errors + ref / perf + budget / a11y report + baseline)',
      dropzoneTitle: 'Drop 1–2 .json files here or browse locally',
      dropzoneHint: 'Dropping 2 files at once automatically enables Pair Check.',
      chooseFiles: 'Choose JSON file(s)',
      primaryLabel: 'Primary JSON artifact',
      primaryPlaceholder: 'Paste any @ihyeon JSON artifact here or pick a sample above...',
      secondaryLabel: 'Secondary JSON (qa-report.json · { project, eventId } ref · profile.json · budget.json · a11y-baseline.json)',
      secondaryPlaceholder: 'Paste the companion JSON artifact for cross-contract verification...',
      emptyTitle: 'Paste JSON, drop files or pick a preset',
      emptyDescription:
        'Supports Browser Error Log v1, Error to Test profile-1, Flow QA suite-1 / report-1 / journey-report-1, Perf Median report-1 / budget-1, WebView Bridge timeline-1, A11y Gate report-1 / baseline-1, and { project, eventId } references.',
      statusPass: 'PASS',
      statusFail: 'FAIL',
      statusPairPass: 'PAIR PASS',
      statusPairFail: 'PAIR FAIL',
      detectedLabel: 'Detected contract',
      metadataHeading: 'Extracted metadata',
      pairHeading: 'Cross-contract check',
      primarySubHeading: 'Primary artifact',
      secondarySubHeading: 'Secondary artifact',
      matchedIdsLabel: 'Matched IDs / Passed checks',
      errorsHeading: 'Errors',
      warningsHeading: 'Warnings & notes',
      nextCommandHeading: 'Next recommended CLI command',
      fileReadError: 'Failed to read the selected file. Make sure it is a UTF-8 JSON file.',
      metaLabels: {
        schemaVersion: 'Schema version',
        project: 'Project',
        eventId: 'Event ID',
        eventCount: 'Events',
        profileName: 'Profile name',
        scenarioCount: 'Scenarios',
        suiteId: 'Suite ID',
        runId: 'Run ID',
        suiteHash: 'suiteHash (SHA-256)',
        journeyId: 'Journey ID',
        caseCount: 'Cases',
        stepCount: 'Steps',
        targets: 'Targets',
        clipBudget: 'Embedded clips',
        perfPreset: 'Preset',
        perfPath: 'Measured path',
        envFingerprint: 'Env fingerprint',
        runCount: 'Runs',
        perfScoreMedian: 'Median score',
        lcpMedianMs: 'Median LCP',
        totalTransferBytes: 'Median transfer',
        thresholdCount: 'Thresholds',
        entryCount: 'Timeline entries',
        adapters: 'Bridge adapters',
        activeScenario: 'Active scenario',
        evictedCount: 'Evicted entries',
        a11yOrigin: 'Scanned origin',
        a11yRoutes: 'Routes',
        a11yThemes: 'Themes',
        a11yViewports: 'Viewports',
        a11yAxeVersion: 'axe-core version',
        a11yTotalTargets: 'Scan targets',
        a11yViolationCount: 'Violations',
        a11yBaselineEntries: 'Baseline entries',
        a11yWaiverCount: 'Waivers',
      },
    },
    walkthrough: {
      heading: 'Return Desk CI loop with optional MP4 replay',
      intro:
        'Follow how all seven packages hand off artifacts from a controlled 503 approval fault to a verified recovery rerun and an optional captioned MP4.',
      outcomeLabel: 'Observed outcome',
    },
    footer: {
      title: '@ihyeon QA Suite',
      note: 'MIT licensed · Local-first standalone and composable browser QA & replay ecosystem',
      returnDeskDemo: 'Return Desk live demo',
      portfolio: 'Portfolio (hyeonse.dev)',
      githubProfile: 'GitHub (@hyeonse-swing)',
      npmOrg: 'npm (@ihyeon)',
    },
  },
} as const;
