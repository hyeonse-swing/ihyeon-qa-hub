import { PACKAGES, WEBVIEW_QA_SHELL_SETUP, type Locale, type PackageInfo } from '../data/ecosystem.ts';

export type FrameworkChoice = 'none' | 'vanilla' | 'react';
export type CollectorChoice = 'selfHosted' | 'custom';
export type PackageManager = 'npm' | 'pnpm';

export interface StackOptions {
  framework: FrameworkChoice;
  collector: CollectorChoice;
  useErrorToTest: boolean;
  useFlowQa: boolean;
  useDemoVideo: boolean;
  useReturnConsole: boolean;
  useQaMcp?: boolean;
  usePerfMedian?: boolean;
  useWebviewBridgeMock?: boolean;
  useWebviewQaShell?: boolean;
  useA11yGate?: boolean;
  pm: PackageManager;
  locale: Locale;
}

export interface IncludedPackage extends PackageInfo {
  isAuto: boolean;
}

export interface StackPlan {
  nodeBaseline: string;
  peerConstraint: string;
  installCommand: string;
  wiringSnippet: string;
  workflowCommand: string;
  webviewShellSetup: string | null;
  skillCommand: string | null;
  includedList: IncludedPackage[];
}

type NodeVersion = [major: number, minor: number, patch: number];

function compareVersions(a: NodeVersion, b: NodeVersion): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

// The catalog uses disjunctions of caret ranges and inclusive minimums from npm engines.
function commonNodeRanges(ranges: string[]): string[] {
  let intervals: { min: NodeVersion; upperMajor: number }[] = [
    { min: [0, 0, 0], upperMajor: Infinity },
  ];
  for (const range of ranges) {
    const allowed = range.split(' || ').map((part) => {
      const match = /^(\^|>=)([1-9]\d*)\.(\d+)\.(\d+)$/.exec(part);
      if (!match) throw new Error(`Unsupported Node requirement: ${part}`);
      const min: NodeVersion = [Number(match[2]), Number(match[3]), Number(match[4])];
      return { min, upperMajor: match[1] === '^' ? min[0] + 1 : Infinity };
    });
    intervals = intervals.flatMap((current) =>
      allowed
        .map((next) => ({
          min: compareVersions(current.min, next.min) >= 0 ? current.min : next.min,
          upperMajor: Math.min(current.upperMajor, next.upperMajor),
        }))
        .filter(({ min, upperMajor }) => min[0] < upperMajor),
    );
  }
  return intervals.map(({ min, upperMajor }) =>
    upperMajor === Infinity ? `>=${min.join('.')}` : `^${min.join('.')}`,
  );
}

export function buildStackPlan(options: StackOptions): StackPlan {
  const {
    framework,
    collector,
    useErrorToTest,
    useFlowQa,
    useDemoVideo,
    useReturnConsole,
    useQaMcp = false,
    usePerfMedian = false,
    useWebviewBridgeMock = false,
    useWebviewQaShell = false,
    useA11yGate = false,
    pm,
    locale,
  } = options;

  const appPkgs: string[] = [];
  const devPkgs: string[] = [];
  const autoDeps: string[] = [];

  if (framework !== 'none') {
    appPkgs.push('@ihyeon/browser-error-log');
    if (framework === 'react') {
      appPkgs.push('@ihyeon/browser-error-log-react');
    }
    if (collector === 'custom') {
      appPkgs.push('@ihyeon/browser-error-log-protocol');
    } else {
      autoDeps.push('@ihyeon/browser-error-log-protocol');
    }
  }

  if (useErrorToTest) {
    devPkgs.push('@ihyeon/error-to-test');
  }
  if (useFlowQa) {
    devPkgs.push('@ihyeon/flow-qa');
  }
  if (useDemoVideo) {
    devPkgs.push('@ihyeon/demo-video');
  }
  if (useReturnConsole) {
    devPkgs.push('@ihyeon/return-review-console');
  }
  if (useQaMcp) {
    devPkgs.push('@ihyeon/qa-mcp');
  }
  if (usePerfMedian) {
    devPkgs.push('@ihyeon/perf-median');
  }
  if (useWebviewBridgeMock) {
    devPkgs.push('@ihyeon/webview-bridge-mock');
  }
  if (useA11yGate) {
    devPkgs.push('@ihyeon/a11y-gate');
  }

  const usesSelfHostedCollector = framework !== 'none' && collector === 'selfHosted';
  const includedList = PACKAGES.filter(
    (pkg) =>
      appPkgs.includes(pkg.name) ||
      devPkgs.includes(pkg.name) ||
      autoDeps.includes(pkg.name) ||
      (useWebviewQaShell && pkg.id === 'webview-qa-shell'),
  ).map((pkg) => ({
    ...pkg,
    isAuto: autoDeps.includes(pkg.name),
  }));
  const nodeRanges = includedList.map((pkg) => pkg.nodeRange);
  if (usesSelfHostedCollector) {
    nodeRanges.push('^22.22.3 || ^24.22.3 || >=26.0.0');
  }
  const nodeBaseline = includedList.length > 0
    ? `Node ${commonNodeRanges(nodeRanges).join(' || ')}`
    : locale === 'ko' ? '선택된 패키지 없음' : 'No package selected';

  const prereqs: string[] = [];
  if (framework === 'react') {
    prereqs.push('react >=18 <20');
  }
  if (useFlowQa || useDemoVideo || useA11yGate) prereqs.push('Chromium');
  if (usePerfMedian) prereqs.push('Chrome / Chromium (Lighthouse)');
  if (useDemoVideo) prereqs.push('FFmpeg (libx264) + FFprobe (MP4)');
  if (useWebviewQaShell) {
    prereqs.push(
      locale === 'ko'
        ? 'WebView QA Shell · pnpm 10.11.0 · Expo SDK 55 호환 Expo Go · iOS는 macOS + Xcode, Android는 Android SDK + 에뮬레이터'
        : 'WebView QA Shell · pnpm 10.11.0 · Expo Go for Expo SDK 55 · macOS + Xcode (iOS) or Android SDK + emulator',
    );
  }
  const peerConstraint =
    prereqs.length > 0
      ? prereqs.join(' · ')
      : locale === 'ko'
        ? '추가 프레임워크·시스템 제약 없음'
        : 'No extra framework or system prerequisite';

  const addCmd = pm === 'npm' ? 'npm install --save-exact' : 'pnpm add --save-exact';
  const execPrefix = pm === 'npm' ? 'npx --no-install' : 'pnpm exec';
  const pinnedPackages = (names: string[]) => includedList
    .filter((pkg) => names.includes(pkg.name))
    .map(({ name, version }) => `${name}@${version}`)
    .join(' ');

  const installLines: string[] = [];
  if (appPkgs.length > 0) {
    installLines.push(`${addCmd} ${pinnedPackages(appPkgs)}`);
  }
  if (devPkgs.length > 0) {
    installLines.push(`${addCmd} -D ${pinnedPackages(devPkgs)}`);
  }
  if (useFlowQa) {
    installLines.push(`${execPrefix} flow-qa browser install`);
  }
  if (useDemoVideo) {
    installLines.push(`${execPrefix} demo-video install-browser`);
    installLines.push(`${execPrefix} demo-video doctor`);
  }

  const wiringParts: string[] = [];
  if (framework === 'react') {
    wiringParts.push(
      `import { init } from '@ihyeon/browser-error-log';
import { ErrorBoundary } from '@ihyeon/browser-error-log-react';

export const errorLog = init({
  project: 'my-web',
  environment: 'staging',
  release: '1.0.0',
  endpoint: '${collector === 'selfHosted' ? 'http://127.0.0.1:4319/api/events' : 'https://collector.example.com/api/events'}',
});

// Keep { project, eventId } for optional Error to Test lookup or recovery UI
<ErrorBoundary
  client={errorLog}
  onCapture={(ref) => console.info('Error ref:', JSON.stringify(ref))}
  fallback={<p>Something went wrong.</p>}
>
  <App />
</ErrorBoundary>;`,
    );
  } else if (framework === 'vanilla') {
    wiringParts.push(
      `import { init } from '@ihyeon/browser-error-log';

export const errorLog = init({
  project: 'my-web',
  environment: 'staging',
  release: '1.0.0',
  endpoint: '${collector === 'selfHosted' ? 'http://127.0.0.1:4319/api/events' : 'https://collector.example.com/api/events'}',
});

const ref = errorLog.captureExceptionWithReference(new Error('Checkout failed'));
// Use standalone with the viewer, or pass JSON.stringify(ref) to Error to Test`,
    );
  }

  if (framework !== 'none' && collector === 'custom') {
    wiringParts.push(
      `// Validate incoming v1 collector batches with the shared protocol
import { validateEventBatch, type ErrorEventRecord } from '@ihyeon/browser-error-log-protocol';`,
    );
  }

  const workflowParts: string[] = [];
  if (useErrorToTest) {
    if (framework === 'none') {
      workflowParts.push(
        `${locale === 'ko' ? '# 붙여 넣은 오류 메시지에서 후보 만들기' : '# Create candidates from a pasted error message'}
${execPrefix} error-to-test analyze \\
  --error "TypeError: item is undefined" \\
  --page /items --runtime browser \\
  --out .qa/analysis
${execPrefix} error-to-test review .qa/analysis --out .qa/review`,
      );
    } else {
      workflowParts.push(
        `${locale === 'ko' ? '# 수집기에서 내보낸 captured.json으로 후보를 만들고 검토' : '# Analyze and review captured.json exported by your collector'}
${execPrefix} error-to-test analyze --input captured.json --out .qa/analysis
${execPrefix} error-to-test review .qa/analysis --input captured.json --out .qa/review`,
      );
    }
  }

  if (useFlowQa) {
    if (!useErrorToTest) {
      workflowParts.push(
        `${locale === 'ko' ? '# 합성 데이터로만 녹화하세요. 저장된 보고서에 영상이 포함될 수 있습니다.' : '# Record only synthetic data. Saved reports may include the video.'}
${execPrefix} flow-qa ui --demo
${execPrefix} flow-qa journey ./suite.json --record --out ./saved-run`,
      );
    } else {
      workflowParts.push(
        `${locale === 'ko' ? '# 검토 UI로 확정한 번들 경로와 실행할 서비스 주소로 바꾸세요.' : '# Set the confirmed bundle path from the review UI and your running service URL.'}
REVIEWED=".qa/review/reviewed-YOUR_REVIEW_ID"
QA_URL="https://staging.example.com"
${execPrefix} error-to-test readiness "$REVIEWED"
${execPrefix} error-to-test prepare-run "$REVIEWED" --out .qa/workspace
${execPrefix} flow-qa validate cases/error-to-test.json --workspace .qa/workspace
${execPrefix} flow-qa connect preview --url "$QA_URL" --workspace .qa/workspace
${execPrefix} flow-qa run cases/error-to-test.json --target preview --workspace .qa/workspace

${locale === 'ko' ? '# Flow QA가 출력한 qa-report.json의 상위 디렉터리로 바꾸세요.' : '# Set the directory containing the qa-report.json that Flow QA printed.'}
RUN_DIR=".qa/workspace/.flowqa/runs/YOUR_RUN_ID"
${execPrefix} error-to-test link-run "$REVIEWED" --report "$RUN_DIR/qa-report.json"
${execPrefix} error-to-test results "$REVIEWED" --require-pass`,
      );
    }
  }

  if (useDemoVideo) {
    if (useFlowQa) {
      workflowParts.push(
        `${locale === 'ko' ? '# 저장된 보고서에서 리플레이할 케이스 ID로 바꾸세요.' : '# Use the actual case ID from the saved report.'}
CASE_ID="YOUR_CASE_ID"
${execPrefix} demo-video replay ${useErrorToTest ? '"$RUN_DIR"' : './saved-run'} --case "$CASE_ID" --out ./demo.mp4 --dry-run
${locale === 'ko' ? '# 대상과 입력을 확인하세요. 허가받은 원격 테스트에서만 다음 줄 끝에 --allow-remote를 추가하세요.' : '# Check the target and inputs. Append --allow-remote to the next command only for an authorized remote test.'}
${locale === 'ko' ? '# 가릴 영역은 --mask-selector로 지정하세요. 저장된 여정 영상은 공유 전에 직접 확인하세요.' : '# Use --mask-selector to cover sensitive areas during capture. Review saved journey clips before sharing.'}
${execPrefix} demo-video replay ${useErrorToTest ? '"$RUN_DIR"' : './saved-run'} --case "$CASE_ID" --out ./demo.mp4 --lang ${locale}`,
      );
    } else {
      workflowParts.push(
        `# Standalone Demo Video for GitHub PRs, web URLs or existing saved-run JSONs
${execPrefix} demo-video install-skills .agents/skills
# Then in Codex: $demo-video Record the flow at https://example.com.`,
      );
    }
  }

  if (useReturnConsole) {
    workflowParts.push(
      `# Run Return Desk standalone locally with SQLite persistence & backup
${execPrefix} return-review-console`,
    );
  }

  if (useQaMcp) {
    workflowParts.push(
      `# Expose @ihyeon QA tools to Claude, Codex or Antigravity over local stdio MCP
${execPrefix} qa-mcp doctor --workspace .
${execPrefix} qa-mcp init-config --client codex --workspace .`,
    );
  }

  if (usePerfMedian) {
    workflowParts.push(
      `# Measure 5-run Lighthouse medians and check transfer/vital budgets
${execPrefix} perf-median measure --serve ./out --runs 5 --preset mobile --out ./perf-current.json
${execPrefix} perf-median compare ./perf-baseline.json ./perf-current.json --budget ./perf-budget.json --format html --out ./perf-diff.html`,
    );
  }

  if (useWebviewBridgeMock) {
    wiringParts.push(
      `// Mock iOS WKWebView, Android Interface & RN WebView with 0 runtime deps
import { installPlaywrightBridge } from '@ihyeon/webview-bridge-mock/playwright';
const bridge = await installPlaywrightBridge(page, { scenario: 'payment-success', safeArea: 'iphone-notch' });`,
    );
  }

  if (useA11yGate) {
    workflowParts.push(
      `# Gate WCAG 2.0/2.1 A/AA regressions across Light/Dark themes and Desktop/Mobile viewports
${execPrefix} a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile`,
    );
  }

  const skillLines: string[] = [];
  const agentCopies: string[] = [];
  if (framework !== 'none') {
    agentCopies.push(
      'browser-error-log/ai/skills/browser-error-log',
    );
  }
  if (useErrorToTest) {
    agentCopies.push(
      'error-to-test/skills/error-to-test',
    );
  }
  if (useFlowQa) {
    agentCopies.push('flow-qa/skills/flow-qa');
  }
  if (agentCopies.length > 0) {
    skillLines.push('mkdir -p .agents/skills');
    for (const path of agentCopies) {
      const destination = `.agents/skills/${path.split('/').at(-1)}`;
      skillLines.push(`if [ ! -e "${destination}" ]; then\n  cp -R "node_modules/@ihyeon/${path}" "${destination}"\nfi`);
    }
  }
  if (useDemoVideo) {
    skillLines.push(`${execPrefix} demo-video install-skills .agents/skills`);
  }

  return {
    nodeBaseline,
    peerConstraint,
    installCommand: installLines.join('\n'),
    wiringSnippet: wiringParts.join('\n\n'),
    workflowCommand: workflowParts.join('\n\n'),
    webviewShellSetup: useWebviewQaShell ? WEBVIEW_QA_SHELL_SETUP : null,
    skillCommand: skillLines.length > 0 ? skillLines.join('\n') : null,
    includedList,
  };
}
