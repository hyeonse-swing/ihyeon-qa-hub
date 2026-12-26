import { useMemo, useState } from 'react';
import {
  DataTable,
  type DataTableColumn,
  type DataTableSort,
} from '@hyeonse/design-system/display';
import {
  PACKAGES,
  UI_COPY,
  type Locale,
  type PackageId,
  type PackageInfo,
  type StageId,
} from '../data/ecosystem';

interface CompatibilityMatrixProps {
  locale: Locale;
}

type FilterValue = 'all' | StageId;

export function CompatibilityMatrix({ locale }: CompatibilityMatrixProps) {
  const copy = UI_COPY[locale].matrix;
  const [filter, setFilter] = useState<FilterValue>('all');
  const [selectedId, setSelectedId] = useState<PackageId>('sdk');
  const [sort, setSort] = useState<DataTableSort | null>(null);

  const filtered = useMemo(
    () => (filter === 'all' ? PACKAGES : PACKAGES.filter((pkg) => pkg.stage === filter)),
    [filter],
  );

  const sortedRows = useMemo(() => {
    if (!sort) return filtered;
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sort.columnId === 'pkg') {
        return a.name.localeCompare(b.name) * factor;
      }
      if (sort.columnId === 'version') {
        return a.version.localeCompare(b.version, undefined, { numeric: true }) * factor;
      }
      return a.nodeRange.localeCompare(b.nodeRange) * factor;
    });
  }, [filtered, sort]);

  const selected =
    sortedRows.find((pkg) => pkg.id === selectedId) ?? sortedRows[0] ?? PACKAGES[0];

  const columns: DataTableColumn<PackageInfo>[] = useMemo(
    () => [
      {
        id: 'pkg',
        header: copy.columns.pkg,
        sortable: true,
        cell: (pkg) => (
          <div>
            <span className="matrix-pkg">{pkg.name}</span>
            <span className="matrix-role">{pkg.role[locale]}</span>
          </div>
        ),
      },
      {
        id: 'version',
        header: copy.columns.version,
        sortable: true,
        cell: (pkg) => <span className="matrix-version">{pkg.version}</span>,
      },
      {
        id: 'runtime',
        header: copy.columns.runtime,
        sortable: true,
        cell: (pkg) => (
          <div>
            <div>{pkg.runtime[locale]}</div>
            <div className="matrix-role">{pkg.nodeRange}</div>
          </div>
        ),
      },
      {
        id: 'contract',
        header: copy.columns.contract,
        cell: (pkg) => pkg.contract[locale],
      },
      {
        id: 'state',
        header: copy.columns.state,
        cell: (pkg) => <span className="status-cell">{pkg.statusLabel[locale]}</span>,
      },
    ],
    [copy, locale],
  );

  const filterKeys: FilterValue[] = ['all', 'capture', 'triage', 'verify', 'replay', 'reference', 'agent'];

  return (
    <div>
      <div className="matrix-toolbar">
        <div className="matrix-filter-group" role="group" aria-label={copy.filterLabel}>
          {filterKeys.map((key) => (
            <button
              key={key}
              type="button"
              className="matrix-filter-btn"
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key);
                const nextList =
                  key === 'all' ? PACKAGES : PACKAGES.filter((pkg) => pkg.stage === key);
                if (nextList.length > 0 && !nextList.some((item) => item.id === selectedId)) {
                  setSelectedId(nextList[0].id);
                }
              }}
            >
              {copy.filters[key]}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        caption={copy.heading}
        columns={columns}
        rows={sortedRows}
        getRowId={(pkg) => pkg.id}
        getRowLabel={(pkg) => pkg.name}
        sort={sort}
        onSortChange={setSort}
        selectedRowId={selected.id}
        onSelectedRowIdChange={(id) => {
          if (id) setSelectedId(id as PackageId);
        }}
        page={1}
        pageCount={1}
        onPageChange={() => {}}
        pageSize={PACKAGES.length}
        totalRows={sortedRows.length}
        locale={locale}
      />

      <div className="inspector-panel" aria-live="polite">
        <div className="inspector-head">
          <h3>
            {selected.name}@{selected.version}
          </h3>
          <div className="inspector-links">
            {selected.viewerUrl && (
              <a href={selected.viewerUrl} target="_blank" rel="noreferrer">
                {copy.inspector.viewerLink}
              </a>
            )}
            <a href={selected.npmUrl} target="_blank" rel="noreferrer">
              {copy.inspector.npmLink}
            </a>
            <a href={`${selected.repoUrl}/releases/tag/v${selected.version}`} target="_blank" rel="noreferrer">
              {copy.inspector.releaseLink} v{selected.version}
            </a>
            <a href={selected.repoUrl} target="_blank" rel="noreferrer">
              {copy.inspector.githubLink}
            </a>
          </div>
        </div>

        <p className="inspector-summary">{selected.summary[locale]}</p>

        <div className="inspector-grid">
          <div>
            <div className="inspector-kv__label">{copy.inspector.format}</div>
            <div className="inspector-kv__value inspector-kv__value--mono">
              {selected.moduleFormat}
            </div>
          </div>
          <div>
            <div className="inspector-kv__label">{copy.inspector.cli}</div>
            <div className="inspector-kv__value inspector-kv__value--mono">
              {selected.cliBin ?? copy.inspector.none}
            </div>
          </div>
          <div>
            <div className="inspector-kv__label">{copy.inspector.skill}</div>
            <div className="inspector-kv__value inspector-kv__value--mono">
              {selected.skillPath ?? copy.inspector.none}
            </div>
          </div>
          <div>
            <div className="inspector-kv__label">{copy.inspector.deps}</div>
            <div className="inspector-kv__value inspector-kv__value--mono">
              {selected.directDeps.length > 0
                ? selected.directDeps.join(', ')
                : copy.inspector.none}
            </div>
          </div>
          <div>
            <div className="inspector-kv__label">{copy.inspector.peers}</div>
            <div className="inspector-kv__value inspector-kv__value--mono">
              {selected.peerDeps.length > 0 ? selected.peerDeps.join(', ') : copy.inspector.none}
            </div>
          </div>
          <div>
            <div className="inspector-kv__label">{copy.inspector.notes}</div>
            <div className="inspector-kv__value">{selected.compatibilityNotes[locale]}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
