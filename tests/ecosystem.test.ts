import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTRACT_RULES, PACKAGES, PIPELINE_STAGES } from '../src/data/ecosystem.ts';
import { buildStackPlan } from '../src/lib/stack-plan.ts';

test('all eleven @ihyeon packages are registered with unique IDs and current versions', () => {
  assert.equal(PACKAGES.length, 11);
  const byId = new Map(PACKAGES.map((pkg) => [pkg.id, pkg]));
  assert.equal(byId.size, 11);
  assert.equal(byId.get('protocol')?.version, '0.2.45');
  assert.equal(byId.get('sdk')?.version, '0.2.45');
  assert.equal(byId.get('react')?.version, '0.2.45');
  assert.equal(byId.get('error-to-test')?.version, '0.5.23');
  assert.equal(byId.get('flow-qa')?.version, '0.16.0');
  assert.equal(byId.get('demo-video')?.version, '0.5.0');
  assert.equal(byId.get('return-review-console')?.version, '0.4.6');
  assert.equal(byId.get('qa-mcp')?.version, '0.3.0');
  assert.equal(byId.get('perf-median')?.version, '0.1.2');
  assert.equal(byId.get('webview-bridge-mock')?.version, '0.1.2');
  assert.equal(byId.get('a11y-gate')?.version, '0.1.0');
  assert.deepEqual(byId.get('demo-video')?.directDeps, ['playwright']);
  assert.deepEqual(byId.get('qa-mcp')?.directDeps, ['@modelcontextprotocol/sdk', 'zod']);
  assert.equal(byId.get('qa-mcp')?.peerDeps.length, 7);
  assert.deepEqual(byId.get('perf-median')?.directDeps, ['lighthouse', 'chrome-launcher']);
  assert.deepEqual(byId.get('webview-bridge-mock')?.directDeps, []);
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

test('buildStackPlan uses pnpm exec when pnpm is selected and includes browser-error-log skill and a11y-gate', () => {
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
    useA11yGate: true,
    pm: 'pnpm',
    locale: 'ko',
  });

  assert.equal(plan.includedList.length, 11);
  assert.doesNotMatch(plan.installCommand, /\bnpx\b/);
  assert.doesNotMatch(plan.wiringSnippet, /\bnpx\b/);
  assert.match(plan.wiringSnippet, /pnpm exec error-to-test/);
  assert.match(plan.wiringSnippet, /pnpm exec flow-qa/);
  assert.match(plan.wiringSnippet, /pnpm exec demo-video/);
  assert.match(plan.wiringSnippet, /pnpm exec return-review-console/);
  assert.match(plan.wiringSnippet, /pnpm exec qa-mcp doctor/);
  assert.match(plan.wiringSnippet, /pnpm exec perf-median measure/);
  assert.match(plan.wiringSnippet, /@ihyeon\/webview-bridge-mock\/playwright/);
  assert.match(
    plan.wiringSnippet,
    /pnpm exec a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile/,
  );
  assert.ok(plan.skillCommand);
  assert.match(plan.skillCommand, /@ihyeon\/browser-error-log\/skills\/browser-error-log/);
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
  assert.match(npmA11yPlan.installCommand, /npm install -D @ihyeon\/a11y-gate/);
  assert.match(
    npmA11yPlan.wiringSnippet,
    /npx -y @ihyeon\/a11y-gate scan --serve dist --themes light,dark --viewports desktop,mobile/,
  );
});
