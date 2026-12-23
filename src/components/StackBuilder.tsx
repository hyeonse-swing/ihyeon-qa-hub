import { useMemo, useState } from 'react';
import { Button } from '@hyeonse/design-system/primitives';
import { RadioGroup, Switch } from '@hyeonse/design-system/fields';
import { PACKAGES, UI_COPY, type Locale } from '../data/ecosystem';
import {
  buildStackPlan,
  type CollectorChoice,
  type FrameworkChoice,
  type PackageManager,
} from '../lib/stack-plan';

interface StackBuilderProps {
  locale: Locale;
}

const WEBVIEW_PACKAGES = PACKAGES.filter(
  (pkg) => pkg.id === 'webview-bridge-mock' || pkg.id === 'webview-qa-shell',
);
const WEBVIEW_SHELL_LAUNCH = [
  'pnpm launch:ios https://example.com',
  'pnpm launch:android https://example.com',
].join('\n');

export function StackBuilder({ locale }: StackBuilderProps) {
  const copy = UI_COPY[locale].builder;
  const stageCopy = UI_COPY[locale].stage;

  const [framework, setFramework] = useState<FrameworkChoice>('react');
  const [collector, setCollector] = useState<CollectorChoice>('selfHosted');
  const [useErrorToTest, setUseErrorToTest] = useState(true);
  const [useFlowQa, setUseFlowQa] = useState(true);
  const [useDemoVideo, setUseDemoVideo] = useState(true);
  const [useReturnConsole, setUseReturnConsole] = useState(false);
  const [useQaMcp, setUseQaMcp] = useState(true);
  const [usePerfMedian, setUsePerfMedian] = useState(false);
  const [useWebviewBridgeMock, setUseWebviewBridgeMock] = useState(false);
  const [useWebviewQaShell, setUseWebviewQaShell] = useState(false);
  const [useA11yGate, setUseA11yGate] = useState(false);
  const [pm, setPm] = useState<PackageManager>('npm');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const resolved = useMemo(
    () =>
      buildStackPlan({
        framework,
        collector,
        useErrorToTest,
        useFlowQa,
        useDemoVideo,
        useReturnConsole,
        useQaMcp,
        usePerfMedian,
        useWebviewBridgeMock,
        useWebviewQaShell,
        useA11yGate,
        pm,
        locale,
      }),
    [
      framework, collector, useErrorToTest, useFlowQa, useDemoVideo, useReturnConsole,
      useQaMcp, usePerfMedian, useWebviewBridgeMock, useWebviewQaShell, useA11yGate, pm, locale,
    ],
  );
  const webviewShellSetup = resolved.webviewShellSetup;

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
            <Switch
              label={copy.qaOptions.qaMcp}
              checked={useQaMcp}
              onCheckedChange={setUseQaMcp}
            />
            <Switch
              label={copy.qaOptions.perfMedian}
              checked={usePerfMedian}
              onCheckedChange={setUsePerfMedian}
            />
            <Switch
              label={copy.qaOptions.a11yGate}
              checked={useA11yGate}
              onCheckedChange={setUseA11yGate}
            />
          </div>
        </div>

        <div className="control-block" role="group" aria-labelledby="webview-qa-heading">
          <h3 className="control-block__title" id="webview-qa-heading" tabIndex={-1}>{copy.webviewQa.heading}</h3>
          <div className="switch-stack">
            <Switch
              label="WebView Bridge Mock"
              hint={copy.webviewQa.mockHint}
              checked={useWebviewBridgeMock}
              onCheckedChange={setUseWebviewBridgeMock}
            />
            <Switch
              label="WebView QA Shell"
              hint={copy.webviewQa.shellHint}
              checked={useWebviewQaShell}
              onCheckedChange={setUseWebviewQaShell}
            />
          </div>
          <div className="control-block__links">
            {WEBVIEW_PACKAGES.map((pkg) => (
              <a key={pkg.id} href={pkg.repoUrl} target="_blank" rel="noreferrer">
                {pkg.id === 'webview-qa-shell' ? copy.webviewQa.shellDocs : copy.webviewQa.mockDocs}
              </a>
            ))}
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

      <div className="builder-output">
        <p className="hds-visuallyHidden" role="status" aria-live="polite">
          {locale === 'ko'
            ? `${resolved.includedList.length}개 패키지 선택됨 · ${resolved.nodeBaseline}`
            : `${resolved.includedList.length} packages selected · ${resolved.nodeBaseline}`}
        </p>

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

            {resolved.installCommand && (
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
                <pre className="code-surface" tabIndex={0}>{resolved.installCommand}</pre>
              </div>
            )}

            {resolved.wiringSnippet && (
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
                <pre className="code-surface" tabIndex={0}>{resolved.wiringSnippet}</pre>
              </div>
            )}

            {resolved.workflowCommand && (
              <div className="output-block">
                <div className="output-block__head">
                  <span className="output-block__title">{copy.workflowHeading}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`${copiedId === 'workflow' ? stageCopy.copied : stageCopy.copy} · ${copy.workflowHeading}`}
                    onClick={() => handleCopy('workflow', resolved.workflowCommand)}
                  >
                    {copiedId === 'workflow' ? stageCopy.copied : stageCopy.copy}
                  </Button>
                </div>
                <span className="output-block__note">{copy.workflowHint}</span>
                <pre className="code-surface" tabIndex={0}>{resolved.workflowCommand}</pre>
              </div>
            )}

            {webviewShellSetup && (
              <div className="output-block">
                <div className="output-block__head">
                  <span className="output-block__title">{copy.webviewQa.setupHeading}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`${copiedId === 'shell' ? stageCopy.copied : stageCopy.copy} · ${copy.webviewQa.setupHeading}`}
                    onClick={() => handleCopy('shell', webviewShellSetup)}
                  >
                    {copiedId === 'shell' ? stageCopy.copied : stageCopy.copy}
                  </Button>
                </div>
                <span className="output-block__note">{copy.webviewQa.setupHint}</span>
                <pre className="code-surface">{webviewShellSetup}</pre>
                <span className="output-block__note">{copy.webviewQa.launchHint}</span>
                <pre className="code-surface">{WEBVIEW_SHELL_LAUNCH}</pre>
              </div>
            )}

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
                <pre className="code-surface" tabIndex={0}>{resolved.skillCommand}</pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
