import { useEffect, useState } from 'react';
import { PreferencesPanel, ThemeToggle } from '@hyeonse/design-system/react';
import { Button } from '@hyeonse/design-system/primitives';
import { Sheet } from '@hyeonse/design-system/overlays';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@hyeonse/design-system/display';
import {
  CONTRACT_RULES,
  LOOP_STEPS,
  PACKAGES,
  PIPELINE_STAGES,
  UI_COPY,
  type Locale,
  type StageId,
} from './data/ecosystem';
import { PipelineDiagram } from './components/PipelineDiagram';
import { StackBuilder } from './components/StackBuilder';
import { CompatibilityMatrix } from './components/CompatibilityMatrix';

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const params = new URLSearchParams(window.location.search);
  return params.get('lang') === 'ko' ? 'ko' : 'en';
}

export function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [activeStageId, setActiveStageId] = useState<StageId>('capture');
  const [scrolled, setScrolled] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const copy = UI_COPY[locale];
  const activeStage =
    PIPELINE_STAGES.find((stage) => stage.id === activeStageId) ?? PIPELINE_STAGES[0];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title =
      locale === 'en'
        ? '@ihyeon QA Suite · Browser Error to Regression Proof'
        : '@ihyeon QA Suite · 브라우저 오류 수집부터 회귀 검증까지';
  }, [locale]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(activeStage.command);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <>
      <header className={`site-header${scrolled ? ' site-header--scrolled' : ''}`}>
        <div className="site-header__inner">
          <a href="#top" className="brand-mark">
            <svg className="brand-mark__glyph" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="var(--about-surface)" />
              <path
                d="M7 9.5h6.5a2.5 2.5 0 0 1 0 5H10.5m0 0 2.2-2.2M10.5 14.5l2.2 2.2"
                fill="none"
                stroke="var(--about-ink)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{copy.brand}</span>
          </a>

          <nav className="site-nav" aria-label="Primary">
            <a href="#pipeline" className="site-nav__link">
              {copy.nav.pipeline}
            </a>
            <a href="#builder" className="site-nav__link">
              {copy.nav.builder}
            </a>
            <a href="#matrix" className="site-nav__link">
              {copy.nav.matrix}
            </a>
            <a href="#contracts" className="site-nav__link">
              {copy.nav.contracts}
            </a>
            <a href="#walkthrough" className="site-nav__link">
              {copy.nav.walkthrough}
            </a>
          </nav>

          <div className="header-controls">
            <div className="lang-toggle" role="group" aria-label="Language">
              <button
                type="button"
                className="lang-toggle__btn"
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
              >
                EN
              </button>
              <button
                type="button"
                className="lang-toggle__btn"
                aria-pressed={locale === 'ko'}
                onClick={() => setLocale('ko')}
              >
                한국어
              </button>
            </div>

            <span className="header-theme-desktop">
              <ThemeToggle locale={locale} />
            </span>

            <Sheet
              side="right"
              title={locale === 'en' ? 'Display settings' : '화면 설정'}
              description={
                locale === 'en'
                  ? 'Shared @hyeonse/design-system theme, accent, density, corners and motion.'
                  : '@hyeonse/design-system 공통 테마, 강조색, 밀도, 모서리와 움직임 설정.'
              }
              closeLabel={locale === 'en' ? 'Close display settings' : '화면 설정 닫기'}
              trigger={
                <Button variant="secondary" size="sm">
                  {locale === 'en' ? 'Display' : '화면'}
                </Button>
              }
            >
              <PreferencesPanel locale={locale} />
            </Sheet>
          </div>
        </div>
      </header>

      <main id="top">
        <section id="pipeline" className="hero-band">
          <div className="hero-header">
            <h1 className="hero-title">{copy.hero.title}</h1>
            <p className="hero-subtitle">{copy.hero.subtitle}</p>
            <a href="#builder" className="primary-cta">
              {copy.hero.cta}
            </a>
          </div>

          <div className="stage-shell">
            <Tabs
              className="stage-tabs-root"
              value={activeStageId}
              onValueChange={(value) => {
                setActiveStageId(value as StageId);
                setCopiedCmd(false);
              }}
            >
              <TabsList className="stage-tabs-list" aria-label={copy.nav.pipeline}>
                {PIPELINE_STAGES.map((stage) => (
                  <TabsTab key={stage.id} value={stage.id} className="stage-tabs-trigger">
                    {stage.title[locale]}
                  </TabsTab>
                ))}
              </TabsList>

              {PIPELINE_STAGES.map((stage) => (
                <TabsPanel key={stage.id} value={stage.id} className="stage-tab-panel">
                  <div className="stage-grid">
                    <div className="stage-visual">
                      <div className="stage-copy">
                        <h2>{stage.headline[locale]}</h2>
                        <p>{stage.description[locale]}</p>
                      </div>

                      <PipelineDiagram
                        activeStage={stage.id}
                        activePackages={stage.packages}
                        onSelectStage={(stageId) => {
                          setActiveStageId(stageId);
                          setCopiedCmd(false);
                        }}
                      />

                      <div className="stage-io">
                        <div>
                          <div className="stage-io__label">{copy.stage.inputHeading}</div>
                          <div className="stage-io__value">{stage.inputLabel[locale]}</div>
                        </div>
                        <div>
                          <div className="stage-io__label">{copy.stage.outputHeading}</div>
                          <div className="stage-io__value">{stage.outputLabel[locale]}</div>
                        </div>
                      </div>
                    </div>

                    <div className="stage-console">
                      <div className="console-block">
                        <div className="console-label">{copy.stage.handoffHeading}</div>
                        <div className="handoff-bar">{stage.handoffKey}</div>
                      </div>

                      <div className="console-block">
                        <div className="console-block__header">
                          <span className="console-label">{copy.stage.commandHeading}</span>
                          <button
                            type="button"
                            className="copy-on-accent"
                            onClick={handleCopyCommand}
                          >
                            {copiedCmd ? copy.stage.copied : copy.stage.copy}
                          </button>
                        </div>
                        <pre className="code-surface code-surface--on-about code-surface--wrap">
                          {stage.command}
                        </pre>
                      </div>

                      <div className="console-block">
                        <div className="console-label">{stage.artifactTitle}</div>
                        <pre className="code-surface code-surface--on-about">
                          {stage.artifactCode}
                        </pre>
                      </div>

                      <p className="console-gate">{stage.gateNote[locale]}</p>
                    </div>
                  </div>
                </TabsPanel>
              ))}
            </Tabs>
          </div>
        </section>

        <section id="builder" className="section section--surface">
          <div className="section__inner">
            <div className="section-head">
              <h2>{copy.builder.heading}</h2>
              <p>{copy.builder.intro}</p>
            </div>
            <StackBuilder locale={locale} />
          </div>
        </section>

        <section id="matrix" className="section">
          <div className="section__inner">
            <div className="section-head">
              <h2>{copy.matrix.heading}</h2>
              <p>{copy.matrix.intro}</p>
            </div>
            <CompatibilityMatrix locale={locale} />
          </div>
        </section>

        <section id="contracts" className="section section--surface">
          <div className="section__inner">
            <div className="section-head">
              <h2>{copy.contracts.heading}</h2>
              <p>{copy.contracts.intro}</p>
            </div>
            <div className="contracts-grid">
              {CONTRACT_RULES.map((rule) => (
                <article key={rule.id} className="contract-item">
                  <h3>{rule.title[locale]}</h3>
                  <div className="contract-item__pkgs">{rule.packages}</div>
                  <p>{rule.summary[locale]}</p>
                  <div className="contract-item__guarantee">{rule.guarantee[locale]}</div>
                  <div className="contract-item__code">{rule.snippet}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="walkthrough" className="section section--accent">
          <div className="section__inner">
            <div className="section-head">
              <h2>{copy.walkthrough.heading}</h2>
              <p>{copy.walkthrough.intro}</p>
            </div>
            <ol className="loop-list">
              {LOOP_STEPS.map((item) => (
                <li key={item.step} className="loop-row">
                  <div className="loop-step-num" aria-hidden="true">
                    {item.step}
                  </div>
                  <div className="loop-info">
                    <h3>{item.title[locale]}</h3>
                    <div className="loop-info__pkgs">{item.packages}</div>
                    <p>{item.detail[locale]}</p>
                  </div>
                  <div className="loop-evidence">
                    <pre className="code-surface code-surface--on-about code-surface--wrap">
                      {item.command}
                    </pre>
                    <div
                      className={`loop-outcome${
                        item.tone === 'fail'
                          ? ' loop-outcome--fail'
                          : item.tone === 'pass'
                            ? ' loop-outcome--pass'
                            : ''
                      }`}
                    >
                      {copy.walkthrough.outcomeLabel}: {item.outcome[locale]}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div>
            <div className="footer-brand">{copy.footer.title}</div>
            <p className="footer-note">{copy.footer.note}</p>
          </div>
          <div className="footer-links">
            {PACKAGES.map((pkg) => (
              <a key={pkg.id} href={pkg.npmUrl} target="_blank" rel="noreferrer">
                {pkg.shortName}
              </a>
            ))}
            <a href="https://design-system.hyeonse.dev/" target="_blank" rel="noreferrer">
              Hyeonse Design System
            </a>
            <a href="https://hyeonse.dev/en/" target="_blank" rel="noreferrer">
              {copy.footer.portfolio}
            </a>
            <a href="https://github.com/hyeonse-swing" target="_blank" rel="noreferrer">
              {copy.footer.githubProfile}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
