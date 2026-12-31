import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTRACT_RULES, PACKAGES, PIPELINE_STAGES } from '../src/data/ecosystem.ts';
import { buildStackPlan } from '../src/lib/stack-plan.ts';

test('all twelve @ihyeon packages are registered with unique IDs and current versions', () => {
  assert.equal(PACKAGES.length, 12);
  const byId = new Map(PACKAGES.map((pkg) => [pkg.id, pkg]));
  assert.equal(byId.size, 12);
  assert.equal(byId.get('protocol')?.version, '0.2.53');
  assert.equal(byId.get('sdk')?.version, '0.2.53');
  assert.equal(byId.get('react')?.version, '0.2.53');
  assert.equal(byId.get('error-to-test')?.version, '0.5.29');
  assert.equal(byId.get('flow-qa')?.version, '0.16.6');
  assert.equal(byId.get('demo-video')?.version, '0.5.4');
  assert.equal(byId.get('return-review-console')?.version, '0.4.10');
  assert.equal(byId.get('qa-mcp')?.version, '0.3.8');
  assert.equal(byId.get('perf-median')?.version, '0.1.8');
  assert.equal(byId.get('webview-bridge-mock')?.version, '0.1.7');
  assert.equal(byId.get('webview-qa-shell')?.version, '0.1.10');
  assert.equal(byId.get('a11y-gate')?.version, '0.1.6');
  assert.deepEqual(byId.get('demo-video')?.directDeps, ['playwright']);
  assert.deepEqual(byId.get('qa-mcp')?.directDeps, ['@modelcontextprotocol/sdk', 'zod']);
  assert.equal(byId.get('qa-mcp')?.peerDeps.length, 7);
  assert.deepEqual(byId.get('perf-median')?.directDeps, ['lighthouse', 'chrome-launcher']);
  assert.deepEqual(byId.get('webview-bridge-mock')?.directDeps, []);
  assert.deepEqual(byId.get('webview-qa-shell')?.directDeps, []);
  assert.deepEqual(byId.get('webview-qa-shell')?.peerDeps, []);
  assert.equal(byId.get('webview-qa-shell')?.stage, 'verify');
  assert.equal(byId.get('webview-qa-shell')?.cliBin, 'webview-qa-shell');
  assert.equal(byId.get('webview-qa-shell')?.nodeRange, '>=22.13.0');
  assert.deepEqual(byId.get('a11y-gate')?.directDeps, ['playwright', 'axe-core']);
  assert.equal(byId.get('a11y-gate')?.stage, 'verify');
  assert.equal(byId.get('a11y-gate')?.cliBin, 'a11y-gate');
  assert.equal(byId.get('error-to-test')?.nodeRange, '^22.13.0 || ^24.0.0 || >=26.0.0');
  assert.equal(byId.get('flow-qa')?.nodeRange, '^22.22.3 || ^24.8.0 || >=26.0.0');
  assert.equal(byId.get('demo-video')?.nodeRange, '^22.13.0 || ^24.22.3 || >=26.13.1');
  assert.equal(byId.get('qa-mcp')?.nodeRange, '^22.13.0 || ^24.0.0 || >=26.0.0');
  assert.equal(byId.get('a11y-gate')?.nodeRange, '^22.13.0 || ^24.0.0 || >=26.0.0');

  for (const rule of CONTRACT_RULES) {
    for (const pkg of PACKAGES) {
      if (rule.packages.includes(`${pkg.id} `)) {
        assert.match(rule.packages, new RegExp(`${pkg.id}\\s+${pkg.version.replaceAll('.', '\\.')}`));
      }
    }
  }

  const stagePkgIds = new Set(PIPELINE_STAGES.flatMap((stage) => stage.packages));
  for (const pkg of PACKAGES) {
    assert.ok(stagePkgIds.has(pkg.id), `Missing stage mapping for ${pkg.id}`);
  }
});

test('buildStackPlan uses pnpm exec when pnpm is selected and copies the actual bundled skills', () => {
  const plan = buildStackPlan({
    framework: 'react',
    collector: 'selfHosted',
    useErrorToTest: true,
    useFlowQa: true,
    useDemoVideo: true,
    useReturnConsole: true,
    useQaMcp: true,
    usePerfMedian: true,
    useWebviewBridgeMock: true,
    useWebviewQaShell: true,
    useA11yGate: true,
    pm: 'pnpm',
    locale: 'ko',
  });

  assert.equal(plan.includedList.length, 12);
  assert.doesNotMatch(plan.installCommand, /\bnpx\b/);
  assert.doesNotMatch(plan.workflowCommand, /\bnpx\b/);
  assert.match(plan.workflowCommand, /pnpm exec error-to-test/);
  assert.match(plan.workflowCommand, /pnpm exec flow-qa/);
  assert.match(plan.workflowCommand, /pnpm exec demo-video/);
  assert.match(plan.workflowCommand, /pnpm exec return-review-console/);
  assert.match(plan.workflowCommand, /pnpm exec qa-mcp doctor/);
  assert.match(plan.workflowCommand, /pnpm exec perf-median measure/);
  assert.match(plan.wiringSnippet, /@ihyeon\/webview-bridge-mock\/playwright/);
  assert.match(plan.webviewShellSetup ?? '', /^npx @ihyeon\/webview-qa-shell@0\.1\.10 init qa-shell\n/);
  assert.doesNotMatch(plan.installCommand, /webview-qa-shell/);
  assert.doesNotMatch(plan.wiringSnippet, /webview-qa-shell/);
  assert.match(
    plan.workflowCommand,
    /pnpm exec a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile/,
  );
  assert.ok(plan.skillCommand);
  assert.match(plan.skillCommand, /@ihyeon\/browser-error-log\/ai\/skills\/browser-error-log/);
  assert.match(plan.skillCommand, /pnpm exec demo-video install-skills/);

  const npmA11yPlan = buildStackPlan({
    framework: 'none',
    collector: 'selfHosted',
    useErrorToTest: false,
    useFlowQa: false,
    useDemoVideo: false,
    useReturnConsole: false,
    useA11yGate: true,
    pm: 'npm',
    locale: 'en',
  });
  assert.equal(npmA11yPlan.includedList.length, 1);
  assert.equal(npmA11yPlan.includedList[0]?.id, 'a11y-gate');
  assert.match(npmA11yPlan.installCommand, /npm install --save-exact -D @ihyeon\/a11y-gate@0\.1\.6/);
  assert.match(
    npmA11yPlan.workflowCommand,
    /npx --no-install a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile/,
  );
});

test('the WebView generator and browser mock can each be selected on their own', () => {
  for (const pm of ['npm', 'pnpm'] as const) {
    const standalone = {
      framework: 'none',
      collector: 'selfHosted',
      useErrorToTest: false,
      useFlowQa: false,
      useDemoVideo: false,
      useReturnConsole: false,
      locale: 'en',
      pm,
    } as const;

    const generator = buildStackPlan({ ...standalone, useWebviewQaShell: true });
    assert.deepEqual(generator.includedList.map(({ id, isAuto }) => [id, isAuto]), [
      ['webview-qa-shell', false],
    ]);
    assert.equal(generator.installCommand, '');
    assert.equal(generator.wiringSnippet, '');
    assert.equal(generator.skillCommand, null);
    assert.equal(generator.nodeBaseline, 'Node >=22.13.0');
    assert.match(generator.peerConstraint, /pnpm 10\.11\.0.*Expo.*Xcode.*Android SDK/);
    assert.equal(
      generator.webviewShellSetup,
      [
        'npx @ihyeon/webview-qa-shell@0.1.10 init qa-shell',
        'cd qa-shell',
        'pnpm install --frozen-lockfile',
        'pnpm run doctor',
      ].join('\n'),
    );

    const mock = buildStackPlan({ ...standalone, useWebviewBridgeMock: true });
    assert.deepEqual(mock.includedList.map(({ id }) => id), ['webview-bridge-mock']);
    assert.equal(
      mock.installCommand,
      `${pm === 'npm' ? 'npm install' : 'pnpm add'} --save-exact -D @ihyeon/webview-bridge-mock@0.1.7`,
    );
    assert.match(mock.wiringSnippet, /@ihyeon\/webview-bridge-mock\/playwright/);
    assert.equal(mock.webviewShellSetup, null);
  }
});
test('Node support is the intersection of every selected package and the local collector', () => {
  const options = {
    framework: 'none', collector: 'custom', useErrorToTest: false,
    useFlowQa: false, useDemoVideo: true, useReturnConsole: false,
    pm: 'npm', locale: 'en',
  } as const;
  assert.equal(buildStackPlan({ ...options, usePerfMedian: true }).nodeBaseline,
    'Node ^22.19.0 || ^24.22.3 || >=26.13.1');
  assert.equal(buildStackPlan({ ...options, useFlowQa: true, usePerfMedian: true }).nodeBaseline,
    'Node ^22.22.3 || ^24.22.3 || >=26.13.1');
  assert.equal(buildStackPlan({ ...options, framework: 'react', useDemoVideo: false }).nodeBaseline,
    'Node >=18.0.0');
  assert.equal(buildStackPlan({ ...options, framework: 'react', collector: 'selfHosted', useDemoVideo: false }).nodeBaseline,
    'Node ^22.22.3 || ^24.22.3 || >=26.0.0');
});

test('linked shell commands run the prepared case and gate its saved report with Error to Test', () => {
  for (const pm of ['npm', 'pnpm'] as const) {
    const plan = buildStackPlan({
      framework: 'react', collector: 'selfHosted', useErrorToTest: true,
      useFlowQa: true, useDemoVideo: true, useReturnConsole: false, pm, locale: 'en',
    });
    assert.doesNotMatch(plan.wiringSnippet, /flow-qa run/);
    assert.match(plan.workflowCommand, /error-to-test prepare-run "\$REVIEWED" --out \.qa\/workspace/);
    assert.match(plan.workflowCommand, /flow-qa connect preview --url "\$QA_URL" --workspace \.qa\/workspace/);
    assert.match(plan.workflowCommand, /flow-qa run cases\/error-to-test\.json --target preview --workspace \.qa\/workspace/);
    assert.doesNotMatch(plan.workflowCommand, /flow-qa .*--require-pass/);
    assert.match(plan.workflowCommand, /error-to-test link-run "\$REVIEWED" --report "\$RUN_DIR\/qa-report\.json"/);
    assert.match(plan.workflowCommand, /error-to-test results "\$REVIEWED" --require-pass/);
    const replays = plan.workflowCommand.split('\n').filter(line => !line.startsWith('#') && line.includes('demo-video replay'));
    assert.equal(replays.length, 2);
    assert.match(replays[0], /--dry-run/);
    assert.ok(replays.every(line => !line.includes('--allow-remote')));
    assert.match(plan.workflowCommand, /demo-video replay "\$RUN_DIR" --case "\$CASE_ID"/);
  }
});
