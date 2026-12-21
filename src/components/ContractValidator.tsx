import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Badge, Button } from '@hyeonse/design-system/primitives';
import { Switch, Textarea } from '@hyeonse/design-system/fields';
import { Alert, EmptyState } from '@hyeonse/design-system/display';
import { UI_COPY, type Locale } from '../data/ecosystem';
import {
  CONTRACT_PRESETS,
  formatBytes,
  validateContractJson,
  validateContractPair,
  type ContractMetadata,
  type ContractValidationResult,
  type SamplePreset,
  type ValidationIssue,
} from '../lib/contract-validator';

interface ContractValidatorProps {
  locale: Locale;
}

interface MetaEntry {
  key: string;
  label: string;
  value: string;
  mono?: boolean;
}

function buildMetaEntries(
  metadata: ContractMetadata,
  labels: (typeof UI_COPY)['en']['validator']['metaLabels'] | (typeof UI_COPY)['ko']['validator']['metaLabels'],
  locale: Locale,
): MetaEntry[] {
  const entries: MetaEntry[] = [];

  if (metadata.schemaVersion) {
    entries.push({
      key: 'schemaVersion',
      label: labels.schemaVersion,
      value: metadata.schemaVersion,
      mono: true,
    });
  }
  if (metadata.projects && metadata.projects.length > 0) {
    entries.push({
      key: 'project',
      label: labels.project,
      value: metadata.projects.join(', '),
      mono: true,
    });
  } else if (metadata.project) {
    entries.push({
      key: 'project',
      label: labels.project,
      value: metadata.project,
      mono: true,
    });
  }
  if (metadata.eventId) {
    const extraCount =
      metadata.eventIds && metadata.eventIds.length > 1
        ? ` (+${metadata.eventIds.length - 1})`
        : '';
    entries.push({
      key: 'eventId',
      label: labels.eventId,
      value: `${metadata.eventId}${extraCount}`,
      mono: true,
    });
  }
  if (typeof metadata.eventCount === 'number') {
    entries.push({
      key: 'eventCount',
      label: labels.eventCount,
      value: String(metadata.eventCount),
      mono: true,
    });
  }
  if (metadata.profileName) {
    entries.push({
      key: 'profileName',
      label: labels.profileName,
      value: metadata.profileName,
    });
  }
  if (typeof metadata.scenarioCount === 'number') {
    entries.push({
      key: 'scenarioCount',
      label: labels.scenarioCount,
      value: String(metadata.scenarioCount),
      mono: true,
    });
  }
  if (metadata.suiteId) {
    entries.push({
      key: 'suiteId',
      label: labels.suiteId,
      value: metadata.suiteId,
      mono: true,
    });
  }
  if (metadata.runId) {
    entries.push({
      key: 'runId',
      label: labels.runId,
      value: metadata.runId,
      mono: true,
    });
  }
  if (metadata.suiteHash) {
    entries.push({
      key: 'suiteHash',
      label: labels.suiteHash,
      value: metadata.suiteHash,
      mono: true,
    });
  }
  if (metadata.journeyId) {
    entries.push({
      key: 'journeyId',
      label: labels.journeyId,
      value: metadata.journeyId,
      mono: true,
    });
  }
  if (typeof metadata.caseCount === 'number') {
    const breakdown =
      typeof metadata.passedCount === 'number'
        ? locale === 'ko'
          ? `${metadata.caseCount}건 (통과 ${metadata.passedCount} · 실패 ${metadata.failedCount ?? 0} · 기타 ${metadata.otherStatusCount ?? 0})`
          : `${metadata.caseCount} (${metadata.passedCount} pass · ${metadata.failedCount ?? 0} fail · ${metadata.otherStatusCount ?? 0} other)`
        : String(metadata.caseCount);
    entries.push({
      key: 'caseCount',
      label: labels.caseCount,
      value: breakdown,
      mono: true,
    });
  }
  if (typeof metadata.stepCount === 'number') {
    entries.push({
      key: 'stepCount',
      label: labels.stepCount,
      value: String(metadata.stepCount),
      mono: true,
    });
  }
  if (metadata.targets && metadata.targets.length > 0) {
    entries.push({
      key: 'targets',
      label: labels.targets,
      value: metadata.targets.join(', '),
      mono: true,
    });
  }
  if (typeof metadata.embeddedClipCount === 'number' && typeof metadata.clipBudgetBytes === 'number') {
    const used = formatBytes(metadata.embeddedClipBytes ?? 0);
    const budget = formatBytes(metadata.clipBudgetBytes);
    entries.push({
      key: 'clipBudget',
      label: labels.clipBudget,
      value: `${metadata.embeddedClipCount} · ${used} / ${budget}`,
      mono: true,
    });
  }
  if (metadata.perfPreset) {
    entries.push({
      key: 'perfPreset',
      label: labels.perfPreset,
      value: metadata.perfPreset,
      mono: true,
    });
  }
  if (metadata.perfPath) {
    entries.push({
      key: 'perfPath',
      label: labels.perfPath,
      value: metadata.perfPath,
      mono: true,
    });
  }
  if (typeof metadata.runCount === 'number') {
    entries.push({
      key: 'runCount',
      label: labels.runCount,
      value: String(metadata.runCount),
      mono: true,
    });
  }
  if (typeof metadata.perfScoreMedian === 'number') {
    entries.push({
      key: 'perfScoreMedian',
      label: labels.perfScoreMedian,
      value: `${metadata.perfScoreMedian} / 100`,
      mono: true,
    });
  }
  if (typeof metadata.lcpMedianMs === 'number') {
    entries.push({
      key: 'lcpMedianMs',
      label: labels.lcpMedianMs,
      value: `${metadata.lcpMedianMs} ms`,
      mono: true,
    });
  }
  if (typeof metadata.totalTransferBytes === 'number') {
    entries.push({
      key: 'totalTransferBytes',
      label: labels.totalTransferBytes,
      value: formatBytes(metadata.totalTransferBytes),
      mono: true,
    });
  }
  if (metadata.envFingerprint) {
    entries.push({
      key: 'envFingerprint',
      label: labels.envFingerprint,
      value: metadata.envFingerprint,
      mono: true,
    });
  }
  if (typeof metadata.thresholdCount === 'number') {
    entries.push({
      key: 'thresholdCount',
      label: labels.thresholdCount,
      value: String(metadata.thresholdCount),
      mono: true,
    });
  }
  if (typeof metadata.entryCount === 'number') {
    const entryDetail = metadata.errorEntryCount
      ? locale === 'ko'
        ? `${metadata.entryCount}건 (오류 ${metadata.errorEntryCount}건)`
        : `${metadata.entryCount} (${metadata.errorEntryCount} error${metadata.errorEntryCount === 1 ? '' : 's'})`
      : String(metadata.entryCount);
    entries.push({
      key: 'entryCount',
      label: labels.entryCount,
      value: entryDetail,
      mono: true,
    });
  }
  if (metadata.adapters && metadata.adapters.length > 0) {
    entries.push({
      key: 'adapters',
      label: labels.adapters,
      value: metadata.adapters.join(', '),
      mono: true,
    });
  }
  if (metadata.activeScenario) {
    entries.push({
      key: 'activeScenario',
      label: labels.activeScenario,
      value: metadata.activeScenario,
      mono: true,
    });
  }
  if (typeof metadata.evictedCount === 'number') {
    entries.push({
      key: 'evictedCount',
      label: labels.evictedCount,
      value: String(metadata.evictedCount),
      mono: true,
    });
  }
  if (metadata.a11yOrigin) {
    entries.push({
      key: 'a11yOrigin',
      label: labels.a11yOrigin,
      value: metadata.a11yOrigin,
      mono: true,
    });
  }
  if (metadata.a11yRoutes && metadata.a11yRoutes.length > 0) {
    entries.push({
      key: 'a11yRoutes',
      label: labels.a11yRoutes,
      value: metadata.a11yRoutes.join(', '),
      mono: true,
    });
  }
  if (metadata.a11yThemes && metadata.a11yThemes.length > 0) {
    entries.push({
      key: 'a11yThemes',
      label: labels.a11yThemes,
      value: metadata.a11yThemes.join(', '),
      mono: true,
    });
  }
  if (metadata.a11yViewports && metadata.a11yViewports.length > 0) {
    entries.push({
      key: 'a11yViewports',
      label: labels.a11yViewports,
      value: metadata.a11yViewports.join(', '),
      mono: true,
    });
  }
  if (metadata.a11yAxeVersion) {
    entries.push({
      key: 'a11yAxeVersion',
      label: labels.a11yAxeVersion,
      value: metadata.a11yAxeVersion,
      mono: true,
    });
  }
  if (typeof metadata.a11yTotalTargets === 'number') {
    entries.push({
      key: 'a11yTotalTargets',
      label: labels.a11yTotalTargets,
      value: String(metadata.a11yTotalTargets),
      mono: true,
    });
  }
  if (typeof metadata.a11yViolationCount === 'number') {
    const detail =
      metadata.a11yCriticalCount || metadata.a11ySeriousCount
        ? locale === 'ko'
          ? `${metadata.a11yViolationCount}건 (critical ${metadata.a11yCriticalCount ?? 0} · serious ${metadata.a11ySeriousCount ?? 0})`
          : `${metadata.a11yViolationCount} (${metadata.a11yCriticalCount ?? 0} critical · ${metadata.a11ySeriousCount ?? 0} serious)`
        : String(metadata.a11yViolationCount);
    entries.push({
      key: 'a11yViolationCount',
      label: labels.a11yViolationCount,
      value: detail,
      mono: true,
    });
  }
  if (typeof metadata.a11yBaselineEntries === 'number') {
    entries.push({
      key: 'a11yBaselineEntries',
      label: labels.a11yBaselineEntries,
      value: String(metadata.a11yBaselineEntries),
      mono: true,
    });
  }
  if (typeof metadata.a11yWaiverCount === 'number') {
    const waiverDetail = metadata.a11yExpiredWaiverCount
      ? locale === 'ko'
        ? `${metadata.a11yWaiverCount}건 (만료 ${metadata.a11yExpiredWaiverCount}건)`
        : `${metadata.a11yWaiverCount} (${metadata.a11yExpiredWaiverCount} expired)`
      : String(metadata.a11yWaiverCount);
    entries.push({
      key: 'a11yWaiverCount',
      label: labels.a11yWaiverCount,
      value: waiverDetail,
      mono: true,
    });
  }

  return entries;
}

function IssueList({
  heading,
  issues,
  tone,
}: {
  heading: string;
  issues: ValidationIssue[];
  tone: 'danger' | 'warning';
}) {
  if (issues.length === 0) return null;
  return (
    <div className="validator-issues">
      <div className="validator-subhead">
        <span>{heading}</span>
        <Badge size="sm" tone={tone}>
          {issues.length}
        </Badge>
      </div>
      <ul className="validator-issue-list">
        {issues.map((issue, idx) => (
          <li
            key={`${issue.code}-${issue.path}-${idx}`}
            className={`validator-issue validator-issue--${tone}`}
          >
            <code className="validator-issue__path">{issue.path}</code>
            <span className="validator-issue__msg">{issue.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SingleDiagnosticBlock({
  title,
  result,
  locale,
}: {
  title?: string;
  result: ContractValidationResult;
  locale: Locale;
}) {
  const copy = UI_COPY[locale].validator;
  const metaEntries = buildMetaEntries(result.metadata, copy.metaLabels, locale);

  return (
    <div className="validator-artifact-card">
      <div className="validator-result-head">
        <div className="validator-result-title-group">
          {title && <span className="validator-sublabel">{title}</span>}
          <div className="validator-contract-name">{result.contractLabel}</div>
          {result.packageName && (
            <span className="validator-pkg-tag">{result.packageName}</span>
          )}
        </div>
        <Badge tone={result.valid ? 'success' : 'danger'}>
          {result.valid ? copy.statusPass : copy.statusFail}
        </Badge>
      </div>

      {!title && (
        <Alert tone={result.valid ? 'success' : 'danger'}>{result.summary}</Alert>
      )}
      {title && <p className="validator-inline-summary">{result.summary}</p>}

      {metaEntries.length > 0 && (
        <div className="validator-meta-block">
          <div className="validator-subhead">{copy.metadataHeading}</div>
          <dl className="validator-meta-grid">
            {metaEntries.map((entry) => (
              <div key={entry.key} className="validator-meta-item">
                <dt className="validator-meta-item__label">{entry.label}</dt>
                <dd
                  className={`validator-meta-item__value${
                    entry.mono ? ' validator-meta-item__value--mono' : ''
                  }`}
                >
                  {entry.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <IssueList heading={copy.errorsHeading} issues={result.errors} tone="danger" />
      <IssueList heading={copy.warningsHeading} issues={result.warnings} tone="warning" />
    </div>
  );
}

export function ContractValidator({ locale }: ContractValidatorProps) {
  const copy = UI_COPY[locale].validator;
  const stageCopy = UI_COPY[locale].stage;
  const initialPreset = CONTRACT_PRESETS[0];

  const [primaryText, setPrimaryText] = useState(initialPreset.primaryJson);
  const [secondaryText, setSecondaryText] = useState('');
  const [pairMode, setPairMode] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string | null>(initialPreset.id);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasPrimary = primaryText.trim().length > 0;
  const hasSecondary = secondaryText.trim().length > 0;

  const singleResult = useMemo(() => {
    if (!hasPrimary || pairMode) return null;
    return validateContractJson(primaryText, locale);
  }, [hasPrimary, pairMode, primaryText, locale]);

  const pairResult = useMemo(() => {
    if (!pairMode || (!hasPrimary && !hasSecondary)) return null;
    return validateContractPair(primaryText, secondaryText, locale);
  }, [pairMode, hasPrimary, hasSecondary, primaryText, secondaryText, locale]);

  const nextCommand = pairMode
    ? (pairResult?.nextCommand ?? null)
    : (singleResult?.nextCommand ?? null);

  const applyPreset = (preset: SamplePreset) => {
    setFileError(null);
    setCopiedCmd(false);
    setActivePresetId(preset.id);
    setPrimaryText(preset.primaryJson);
    if (preset.mode === 'pair' && preset.secondaryJson) {
      setPairMode(true);
      setSecondaryText(preset.secondaryJson);
    } else {
      setPairMode(false);
      setSecondaryText('');
    }
  };

  const handleClear = () => {
    setPrimaryText('');
    setSecondaryText('');
    setActivePresetId(null);
    setFileError(null);
    setCopiedCmd(false);
  };

  const ingestFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).slice(0, 2);
    if (files.length === 0) return;

    try {
      setFileError(null);
      setCopiedCmd(false);
      setActivePresetId(null);

      if (files.length >= 2) {
        const sorted = [...files].sort((a, b) => {
          const aSuite = /suite/i.test(a.name) ? -1 : 0;
          const bSuite = /suite/i.test(b.name) ? -1 : 0;
          return aSuite - bSuite;
        });
        const [firstContent, secondContent] = await Promise.all([
          sorted[0].text(),
          sorted[1].text(),
        ]);
        setPairMode(true);
        setPrimaryText(firstContent);
        setSecondaryText(secondContent);
      } else {
        const content = await files[0].text();
        if (pairMode && primaryText.trim().length > 0 && secondaryText.trim().length === 0) {
          setSecondaryText(content);
        } else {
          setPrimaryText(content);
        }
      }
    } catch {
      setFileError(copy.fileReadError);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void ingestFiles(event.target.files);
      event.target.value = '';
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void ingestFiles(event.dataTransfer.files);
    }
  };

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  const liveAnnouncement = pairResult
    ? `${pairResult.pairLabel}: ${pairResult.summary}`
    : singleResult
      ? `${singleResult.contractLabel}: ${singleResult.summary}`
      : copy.emptyTitle;

  return (
    <div className="validator-shell">
      <div className="validator-topbar">
        <div className="validator-privacy" role="note">
          <svg
            className="validator-privacy__icon"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="4"
              y="9"
              width="12"
              height="8"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M7 9V6.5a3 3 0 0 1 6 0V9"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span>{copy.privacyBadge}</span>
        </div>

        <div className="validator-presets" role="group" aria-label={copy.presetsLabel}>
          {CONTRACT_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              size="sm"
              variant={activePresetId === preset.id ? 'primary' : 'secondary'}
              onClick={() => applyPreset(preset)}
            >
              {preset.label[locale]}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={handleClear}>
            {copy.clearButton}
          </Button>
        </div>
      </div>

      <div className="validator-layout">
        <div className="validator-inputs">
          <div
            className={`validator-dropzone${isDragging ? ' validator-dropzone--active' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="validator-dropzone__copy">
              <div className="validator-dropzone__title">{copy.dropzoneTitle}</div>
              <div className="validator-dropzone__hint">{copy.dropzoneHint}</div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              multiple
              className="hds-visuallyHidden"
              onChange={handleFileChange}
              aria-label={copy.chooseFiles}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              {copy.chooseFiles}
            </Button>
          </div>

          {fileError && <Alert tone="danger">{fileError}</Alert>}

          <div className="validator-mode-row">
            <Switch
              label={copy.pairToggleLabel}
              checked={pairMode}
              onCheckedChange={(checked) => {
                setPairMode(checked);
                setActivePresetId(null);
              }}
            />
          </div>

          <div className="validator-textarea-wrap">
            <Textarea
              label={copy.primaryLabel}
              placeholder={copy.primaryPlaceholder}
              value={primaryText}
              onChange={(event) => {
                setPrimaryText(event.target.value);
                setActivePresetId(null);
              }}
              rows={pairMode ? 9 : 13}
              spellCheck={false}
              className="validator-json-input"
            />
          </div>

          {pairMode && (
            <div className="validator-textarea-wrap">
              <Textarea
                label={copy.secondaryLabel}
                placeholder={copy.secondaryPlaceholder}
                value={secondaryText}
                onChange={(event) => {
                  setSecondaryText(event.target.value);
                  setActivePresetId(null);
                }}
                rows={9}
                spellCheck={false}
                className="validator-json-input"
              />
            </div>
          )}
        </div>

        <div className="validator-output">
          <p className="hds-visuallyHidden" role="status" aria-live="polite">
            {liveAnnouncement}
          </p>

          {!pairMode && !singleResult && (
            <EmptyState
              title={copy.emptyTitle}
              description={copy.emptyDescription}
              action={
                <Button size="sm" variant="primary" onClick={() => applyPreset(CONTRACT_PRESETS[0])}>
                  {CONTRACT_PRESETS[0].label[locale]}
                </Button>
              }
            />
          )}

          {pairMode && !pairResult && (
            <EmptyState
              title={copy.emptyTitle}
              description={copy.emptyDescription}
              action={
                <Button size="sm" variant="primary" onClick={() => applyPreset(CONTRACT_PRESETS[1])}>
                  {CONTRACT_PRESETS[1].label[locale]}
                </Button>
              }
            />
          )}

          {singleResult && <SingleDiagnosticBlock result={singleResult} locale={locale} />}

          {pairResult && (
            <div className="validator-pair-results">
              <div className="validator-result-head">
                <div className="validator-result-title-group">
                  <span className="validator-sublabel">{copy.pairHeading}</span>
                  <div className="validator-contract-name">{pairResult.pairLabel}</div>
                </div>
                <Badge tone={pairResult.valid ? 'success' : 'danger'}>
                  {pairResult.valid ? copy.statusPairPass : copy.statusPairFail}
                </Badge>
              </div>

              <Alert tone={pairResult.valid ? 'success' : 'danger'}>
                {pairResult.summary}
              </Alert>

              {pairResult.matchedIds.length > 0 && (
                <div className="validator-matched">
                  <span className="validator-subhead">{copy.matchedIdsLabel}</span>
                  <div className="validator-matched-chips">
                    {pairResult.matchedIds.map((id) => (
                      <code key={id} className="validator-matched-chip">
                        {id}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              <IssueList heading={copy.errorsHeading} issues={pairResult.errors} tone="danger" />
              <IssueList
                heading={copy.warningsHeading}
                issues={pairResult.warnings}
                tone="warning"
              />

              <div className="validator-pair-split">
                <SingleDiagnosticBlock
                  title={copy.primarySubHeading}
                  result={pairResult.primary}
                  locale={locale}
                />
                <SingleDiagnosticBlock
                  title={copy.secondarySubHeading}
                  result={pairResult.secondary}
                  locale={locale}
                />
              </div>
            </div>
          )}

          {nextCommand && (
            <div className="output-block validator-next-cmd">
              <div className="output-block__head">
                <span className="output-block__title">{copy.nextCommandHeading}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopyCommand(nextCommand)}
                >
                  {copiedCmd ? stageCopy.copied : stageCopy.copy}
                </Button>
              </div>
              <pre className="code-surface code-surface--wrap">{nextCommand}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
