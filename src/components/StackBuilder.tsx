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
    if (useReturnConsole) {
      devPkgs.push('@ihyeon/return-review-console');
    }

    const requiresStrictNode = useErrorToTest || useFlowQa;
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

    const peerConstraint =
      framework === 'react'
        ? 'react >=18 <20'
        : locale === 'ko'
          ? '프레임워크 제약 없음'
          : 'No framework peer constraint';

    const addCmd = pm === 'npm' ? 'npm install' : 'pnpm add';
    const addDevCmd = pm === 'npm' ? 'npm install -D' : 'pnpm add -D';

    const installLines: string[] = [];
    if (appPkgs.length > 0) {
      installLines.push(`${addCmd} ${appPkgs.join(' ')}`);
    }
    if (devPkgs.length > 0) {
      installLines.push(`${addDevCmd} ${devPkgs.join(' ')}`);
    }
    if (useFlowQa) {
      installLines.push(
        pm === 'npm'
          ? 'npx --no-install flow-qa browser install'
          : 'pnpm exec flow-qa browser install',
      );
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

// Keep the returned { project, eventId } reference for optional Error to Test lookup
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
        `// Custom backend validator using shared v1 contract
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
          `# Standalone Flow QA with local demo workspace
npx flow-qa ui --demo`,
        );
      } else {
        wiringParts.push(
          `# Run reviewed Flow QA suite and compare runs step-by-step
npx flow-qa run --workspace .qa/reviewed/workspace --require-pass
npx flow-qa compare .flowqa/runs/run-a .flowqa/runs/run-b --workspace .qa/reviewed/workspace`,
        );
      }
    }

    if (useReturnConsole) {
      wiringParts.push(
        `# Run Return Desk standalone locally with SQLite persistence
npx return-review-console`,
      );
    }

    const skillCopies: string[] = [];
    if (useErrorToTest) {
      skillCopies.push(
        'cp -R node_modules/@ihyeon/error-to-test/skills/error-to-test .agents/skills/error-to-test',
      );
    }
    if (useFlowQa) {
      skillCopies.push('cp -R node_modules/@ihyeon/flow-qa/skills/flow-qa .agents/skills/flow-qa');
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
      skillCommand:
        skillCopies.length > 0 ? `mkdir -p .agents/skills\n${skillCopies.join('\n')}` : null,
      includedList,
    };
  }, [framework, collector, useErrorToTest, useFlowQa, useReturnConsole, pm, locale]);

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
