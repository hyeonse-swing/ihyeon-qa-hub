import { useMemo, useState } from 'react';
import { Button } from '@hyeonse/design-system/primitives';
import { RadioGroup, Switch } from '@hyeonse/design-system/fields';
import { PACKAGES, UI_COPY, type Locale } from '../data/ecosystem';

interface StackBuilderProps {
  locale: Locale;
}

type FrameworkChoice = 'none' | 'vanilla' | 'react';
type CollectorChoice = 'selfHosted' | 'custom';
type PackageManager = 'npm' | 'pnpm';

export function StackBuilder({ locale }: StackBuilderProps) {
  const copy = UI_COPY[locale].builder;
  const stageCopy = UI_COPY[locale].stage;

  const [framework, setFramework] = useState<FrameworkChoice>('react');
  const [collector, setCollector] = useState<CollectorChoice>('selfHosted');
  const [useErrorToTest, setUseErrorToTest] = useState(true);
  const [useFlowQa, setUseFlowQa] = useState(true);
  const [useDemoVideo, setUseDemoVideo] = useState(true);
  const [useReturnConsole, setUseReturnConsole] = useState(false);
  const [pm, setPm] = useState<PackageManager>('npm');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resolved = useMemo(() => {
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

    const requiresStrictNode = useErrorToTest || useFlowQa || useDemoVideo;
    const nodeBaseline = requiresStrictNode
      ? 'Node 24.22.3 LTS (or ^22.23.5 / >=26.13.1)'
      : useReturnConsole
        ? 'Node >=22.13.0 (24.22.3 LTS recommended)'
        : framework !== 'none' && collector === 'selfHosted'
          ? 'Node 24.22.1+ for SQLite collector'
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
    const peerConstraint =
      prereqs.length > 0
        ? prereqs.join(' · ')
        : locale === 'ko'
          ? '추가 프레임워크·시스템 제약 없음'
          : 'No extra framework or system prerequisite';

    const addCmd = pm === 'npm' ? 'npm install' : 'pnpm add';
    const addDevCmd = pm === 'npm' ? 'npm install -D' : 'pnpm add -D';
    const execPrefix = pm === 'npm' ? 'npx --no-install' : 'pnpm exec';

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
import { BrowserErrorBoundary } from '@ihyeon/browser-error-log-react';

export const errorLog = init({
  project: 'my-web',
  environment: 'staging',
  release: '1.0.0',
  endpoint: '${collector === 'selfHosted' ? 'http://127.0.0.1:4319/api/events' : 'https://collector.example.com/api/events'}',
});

// Keep { project, eventId } for optional Error to Test lookup or recovery UI
<BrowserErrorBoundary
  client={errorLog}
  onCaptured={(ref) => console.info('Error ref:', JSON.stringify(ref))}
  fallback={<p>Something went wrong.</p>}
>
  <App />
</BrowserErrorBoundary>;`,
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

const ref = errorLog.captureError(new Error('Checkout failed'));
// Use standalone with the viewer, or pass JSON.stringify(ref) to Error to Test`,
      );
    }

    if (framework !== 'none' && collector === 'custom') {
      wiringParts.push(
        `// Validate incoming v1 collector batches with the shared protocol
import type { BrowserErrorEventV1 } from '@ihyeon/browser-error-log-protocol';`,
      );
    }

    if (useErrorToTest) {
      if (framework === 'none') {
        wiringParts.push(
          `# Standalone Error to Test from a pasted error message (no SDK required)
npx error-to-test analyze \\
  --error "TypeError: item is undefined" \\
  --page /items --runtime browser \\
  --out .qa/analysis
npx error-to-test review .qa/analysis --out .qa/reviewed`,
        );
      } else {
        wiringParts.push(
          `# Analyze exported Browser Error Log JSON and review locally
npx error-to-test analyze --input captured.json --out .qa/analysis
npx error-to-test review .qa/analysis --input captured.json --out .qa/reviewed`,
        );
      }
    }

    if (useFlowQa) {
      if (!useErrorToTest) {
        wiringParts.push(
          `# Standalone Flow QA (local UI demo or cross-environment recorded journey)
npx flow-qa ui --demo
npx flow-qa journey ./suite.json --record --out ./saved-run`,
        );
      } else {
        wiringParts.push(
          `# Run reviewed Flow QA suite and compare runs step-by-step
npx flow-qa run --workspace .qa/reviewed/workspace --require-pass
npx flow-qa compare .flowqa/runs/run-a .flowqa/runs/run-b --workspace .qa/reviewed/workspace`,
        );
      }
    }

    if (useDemoVideo) {
      if (useFlowQa) {
        wiringParts.push(
          `# Validate saved two-file Flow QA run and render captioned H.264 MP4
npx demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --dry-run
npx demo-video replay ./saved-run --case TC-001 --out ./demo.mp4 --lang ${locale}`,
        );
      } else {
        wiringParts.push(
          `# Standalone Demo Video for GitHub PRs, web URLs or existing saved-run JSONs
npx demo-video install-skills
# Then in Codex: $demo-video Record the flow at https://example.com.`,
        );
      }
    }

    if (useReturnConsole) {
      wiringParts.push(
        `# Run Return Desk standalone locally with SQLite persistence & backup
npx return-review-console`,
      );
    }

    const skillLines: string[] = [];
    const agentCopies: string[] = [];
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
        appPkgs.includes(pkg.name) || devPkgs.includes(pkg.name) || autoDeps.includes(pkg.name),
    ).map((pkg) => ({
      ...pkg,
      isAuto: autoDeps.includes(pkg.name),
    }));

    return {
      nodeBaseline,
      peerConstraint,
      installCommand: installLines.join('\n'),
      wiringSnippet: wiringParts.join('\n\n'),
      skillCommand: skillLines.length > 0 ? skillLines.join('\n') : null,
      includedList,
    };
  }, [framework, collector, useErrorToTest, useFlowQa, useDemoVideo, useReturnConsole, pm, locale]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="builder-layout">
      <div className="builder-controls">
        <div className="control-block">
          <RadioGroup
            label={copy.frameworkLabel}
            name="hub-framework"
            value={framework}
            onValueChange={(val) => setFramework(val as FrameworkChoice)}
            options={[
              { value: 'react', label: copy.frameworkOptions.react },
              { value: 'vanilla', label: copy.frameworkOptions.vanilla },
              { value: 'none', label: copy.frameworkOptions.none },
            ]}
          />
        </div>

        {framework !== 'none' && (
          <div className="control-block">
            <RadioGroup
              label={copy.collectorLabel}
              name="hub-collector"
              value={collector}
              onValueChange={(val) => setCollector(val as CollectorChoice)}
              options={[
                { value: 'selfHosted', label: copy.collectorOptions.selfHosted },
                { value: 'custom', label: copy.collectorOptions.custom },
              ]}
            />
          </div>
        )}

        <div className="control-block">
          <div className="control-block__title">{copy.qaModulesLabel}</div>
          <div className="switch-stack">
            <Switch
              label={copy.qaOptions.errorToTest}
              checked={useErrorToTest}
              onCheckedChange={setUseErrorToTest}
            />
            <Switch
              label={copy.qaOptions.flowQa}
              checked={useFlowQa}
              onCheckedChange={setUseFlowQa}
            />
            <Switch
              label={copy.qaOptions.demoVideo}
              checked={useDemoVideo}
              onCheckedChange={setUseDemoVideo}
            />
            <Switch
              label={copy.qaOptions.returnConsole}
              checked={useReturnConsole}
              onCheckedChange={setUseReturnConsole}
            />
          </div>
        </div>

        <div className="control-block">
          <RadioGroup
            label={copy.pmLabel}
            name="hub-pm"
            value={pm}
            onValueChange={(val) => setPm(val as PackageManager)}
            options={[
              { value: 'npm', label: 'npm' },
              { value: 'pnpm', label: 'pnpm' },
            ]}
          />
        </div>
      </div>

      <div className="builder-output" aria-live="polite">
        <div className="compat-strip">
          <div>
            <div className="compat-kv__label">{copy.nodeRequirement}</div>
            <div className="compat-kv__value">{resolved.nodeBaseline}</div>
          </div>
          <div>
            <div className="compat-kv__label">{copy.peerRequirement}</div>
            <div className="compat-kv__value">{resolved.peerConstraint}</div>
          </div>
        </div>

        {resolved.includedList.length === 0 ? (
          <p className="matrix-role">{copy.emptySelection}</p>
        ) : (
          <>
            <div>
              <div className="output-block__title">{copy.selectedPackages}</div>
              <ul className="resolved-list">
                {resolved.includedList.map((pkg) => (
                  <li key={pkg.id} className="resolved-item">
                    <span className="resolved-item__name">{pkg.name}</span>
                    <span className="resolved-item__meta">
                      v{pkg.version}
                      {pkg.isAuto ? ` · ${copy.autoIncluded}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="output-block">
              <div className="output-block__head">
                <span className="output-block__title">{copy.installHeading}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopy('install', resolved.installCommand)}
                >
                  {copiedId === 'install' ? stageCopy.copied : stageCopy.copy}
                </Button>
              </div>
              <pre className="code-surface">{resolved.installCommand}</pre>
            </div>

            <div className="output-block">
              <div className="output-block__head">
                <span className="output-block__title">{copy.wiringHeading}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopy('wiring', resolved.wiringSnippet)}
                >
                  {copiedId === 'wiring' ? stageCopy.copied : stageCopy.copy}
                </Button>
              </div>
              <pre className="code-surface">{resolved.wiringSnippet}</pre>
            </div>

            {resolved.skillCommand && (
              <div className="output-block">
                <div className="output-block__head">
                  <span className="output-block__title">{copy.aiSkillsHeading}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy('skills', resolved.skillCommand!)}
                  >
                    {copiedId === 'skills' ? stageCopy.copied : stageCopy.copy}
                  </Button>
                </div>
                <pre className="code-surface">{resolved.skillCommand}</pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
