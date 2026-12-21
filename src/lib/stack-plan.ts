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
  webviewShellSetup: string | null;
  skillCommand: string | null;
  includedList: IncludedPackage[];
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
  const nodeBaseline =
    useDemoVideo && useFlowQa
      ? 'Node 24.22.3 LTS (or ^22.22.3 / >=26.13.1)'
      : useDemoVideo
        ? 'Node 24.22.3 LTS (or ^22.13.0 / >=26.13.1)'
        : useFlowQa
          ? 'Node 24.22.3 LTS (or ^22.22.3 / ^24.8.0 / >=26.0.0)'
          : useErrorToTest || useQaMcp || usePerfMedian || useWebviewBridgeMock || useA11yGate
            ? usePerfMedian
              ? 'Node 24.22.3 LTS (or ^22.19.0 / ^24.0.0 / >=26.0.0)'
              : 'Node 24.22.3 LTS (or ^22.13.0 / ^24.0.0 / >=26.0.0)'
            : useReturnConsole || (useWebviewQaShell && !usesSelfHostedCollector)
              ? 'Node >=22.13.0 (24.22.3 LTS recommended)'
              : usesSelfHostedCollector
                ? 'Node 24.22.3 LTS for SQLite collector'
                : framework !== 'none'
                  ? 'Browser ESM/CJS (any Node for build)'
                  : locale === 'ko'
                    ? '선택된 패키지 없음'
                    : 'No package selected';

  const prereqs: string[] = [];
  if (framework === 'react') {
    prereqs.push('react >=18 <20');
  }
  if (useDemoVideo) {
    prereqs.push('Chromium + FFmpeg (libx264) + FFprobe');
  }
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

  const addCmd = pm === 'npm' ? 'npm install' : 'pnpm add';
  const addDevCmd = pm === 'npm' ? 'npm install -D' : 'pnpm add -D';
  const execPrefix = pm === 'npm' ? 'npx --no-install' : 'pnpm exec';
  const runPrefix = pm === 'npm' ? 'npx' : 'pnpm exec';

  const installLines: string[] = [];
  if (appPkgs.length > 0) {
    installLines.push(`${addCmd} ${appPkgs.join(' ')}`);
  }
  if (devPkgs.length > 0) {
    installLines.push(`${addDevCmd} ${devPkgs.join(' ')}`);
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

  if (useErrorToTest) {
    if (framework === 'none') {
      wiringParts.push(
        `# Standalone Error to Test from a pasted error message (no SDK required)
${runPrefix} error-to-test analyze \\
  --error "TypeError: item is undefined" \\
  --page /items --runtime browser \\
  --out .qa/analysis
${runPrefix} error-to-test review .qa/analysis --out .qa/reviewed`,
      );
    } else {
      wiringParts.push(
        `# Analyze exported Browser Error Log JSON and review locally
${runPrefix} error-to-test analyze --input captured.json --out .qa/analysis
${runPrefix} error-to-test review .qa/analysis --input captured.json --out .qa/reviewed`,
      );
    }
  }

  if (useFlowQa) {
    if (!useErrorToTest) {
      wiringParts.push(
        `# Standalone Flow QA (local UI demo or cross-environment recorded journey)
${runPrefix} flow-qa ui --demo
${runPrefix} flow-qa journey ./suite.json --record --out ./saved-run`,
      );
    } else {
      wiringParts.push(
        `# Run reviewed Flow QA suite and compare runs step-by-step
${runPrefix} flow-qa run --workspace .qa/reviewed/workspace --require-pass
${runPrefix} flow-qa compare .flowqa/runs/run-a .flowqa/runs/run-b --workspace .qa/reviewed/workspace`,
      );
    }
  }

  if (useDemoVideo) {
    if (useFlowQa) {
      wiringParts.push(
        `# Validate saved two-file Flow QA run and render captioned H.264 MP4
${runPrefix} demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --dry-run
${runPrefix} demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --lang ${locale}`,
      );
    } else {
      wiringParts.push(
        `# Standalone Demo Video for GitHub PRs, web URLs or existing saved-run JSONs
${runPrefix} demo-video install-skills
# Then in Codex: $demo-video Record the flow at https://example.com.`,
      );
    }
  }

  if (useReturnConsole) {
    wiringParts.push(
      `# Run Return Desk standalone locally with SQLite persistence & backup
${runPrefix} return-review-console`,
    );
  }

  if (useQaMcp) {
    wiringParts.push(
      `# Expose @ihyeon QA tools to Claude, Codex or Antigravity over local stdio MCP
${runPrefix} qa-mcp doctor --workspace .
${runPrefix} qa-mcp init-config --client codex --workspace .`,
    );
  }

  if (usePerfMedian) {
    wiringParts.push(
      `# Measure 5-run Lighthouse medians and check transfer/vital budgets
${runPrefix} perf-median measure --serve ./out --runs 5 --preset mobile --out ./perf-current.json
${runPrefix} perf-median compare ./perf-baseline.json ./perf-current.json --budget ./perf-budget.json --format html --out ./perf-diff.html`,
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
    const a11yRunCmd = pm === 'npm' ? 'npx -y @ihyeon/a11y-gate' : 'pnpm exec a11y-gate';
    wiringParts.push(
      `# Gate WCAG 2.0/2.1 A/AA regressions across Light/Dark themes and Desktop/Mobile viewports
${a11yRunCmd} scan --serve dist --themes light,dark --viewports desktop,mobile`,
    );
  }

  const skillLines: string[] = [];
  const agentCopies: string[] = [];
  if (framework !== 'none') {
    agentCopies.push(
      'cp -R node_modules/@ihyeon/browser-error-log/skills/browser-error-log .agents/skills/browser-error-log',
    );
  }
  if (useErrorToTest) {
    agentCopies.push(
      'cp -R node_modules/@ihyeon/error-to-test/skills/error-to-test .agents/skills/error-to-test',
    );
  }
  if (useFlowQa) {
    agentCopies.push('cp -R node_modules/@ihyeon/flow-qa/skills/flow-qa .agents/skills/flow-qa');
  }
  if (agentCopies.length > 0) {
    skillLines.push('mkdir -p .agents/skills', ...agentCopies);
  }
  if (useDemoVideo) {
    skillLines.push(`${execPrefix} demo-video install-skills`);
  }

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

  return {
    nodeBaseline,
    peerConstraint,
    installCommand: installLines.join('\n'),
    wiringSnippet: wiringParts.join('\n\n'),
    webviewShellSetup: useWebviewQaShell ? WEBVIEW_QA_SHELL_SETUP : null,
    skillCommand: skillLines.length > 0 ? skillLines.join('\n') : null,
    includedList,
  };
}
