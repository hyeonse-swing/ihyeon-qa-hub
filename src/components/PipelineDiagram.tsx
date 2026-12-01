import type { PackageId, StageId } from '../data/ecosystem';

interface PipelineDiagramProps {
  activeStage: StageId;
  activePackages: PackageId[];
  onSelectStage: (stage: StageId) => void;
}

interface NodeBox {
  id: PackageId;
  stage: StageId;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string;
}

const NODES: NodeBox[] = [
  { id: 'protocol', stage: 'capture', x: 12, y: 14, w: 184, h: 56, title: 'error-log-protocol', sub: '0.2.33 · schema v1' },
  { id: 'sdk', stage: 'capture', x: 12, y: 88, w: 184, h: 56, title: 'browser-error-log', sub: '0.2.33 · SDK + SQLite' },
  { id: 'react', stage: 'capture', x: 12, y: 162, w: 184, h: 56, title: 'error-log-react', sub: '0.2.33 · React 18-19' },
  { id: 'error-to-test', stage: 'triage', x: 236, y: 84, w: 164, h: 66, title: 'error-to-test', sub: '0.5.13 · SHA-256' },
  { id: 'flow-qa', stage: 'verify', x: 438, y: 84, w: 148, h: 66, title: 'flow-qa', sub: '0.12.0 · compare' },
  { id: 'return-review-console', stage: 'reference', x: 236, y: 178, w: 350, h: 54, title: 'return-review-console · 0.4.0', sub: 'qa:pr loop (exit 2 -> exit 0)' },
];

export function PipelineDiagram({
  activeStage,
  activePackages,
  onSelectStage,
}: PipelineDiagramProps) {
  const isNodeActive = (id: PackageId) => activePackages.includes(id);

  const captureToTriage = activeStage === 'capture' || activeStage === 'triage';
  const triageToVerify = activeStage === 'triage' || activeStage === 'verify';
  const verifyBacklink = activeStage === 'verify' || activeStage === 'reference';
  const refHighlight = activeStage === 'reference';

  return (
    <div className="diagram-frame">
      <svg
        className="diagram-svg"
        viewBox="0 0 600 248"
        role="img"
        aria-label="Six @ihyeon npm packages compatibility data flow"
      >
        <defs>
          <marker
            id="arrow-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--muted)" />
          </marker>
          <marker
            id="arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent-text)" />
          </marker>
        </defs>

        <line
          x1="104"
          y1="70"
          x2="104"
          y2="88"
          stroke={activeStage === 'capture' ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={activeStage === 'capture' ? 2 : 1.3}
        />
        <line
          x1="104"
          y1="144"
          x2="104"
          y2="162"
          stroke={activeStage === 'capture' ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={activeStage === 'capture' ? 2 : 1.3}
        />

        <path
          d="M 196 116 L 232 116"
          fill="none"
          stroke={captureToTriage ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={captureToTriage ? 2.2 : 1.4}
          markerEnd={captureToTriage ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />

        <path
          d="M 400 116 L 434 116"
          fill="none"
          stroke={triageToVerify ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={triageToVerify ? 2.2 : 1.4}
          markerEnd={triageToVerify ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />

        <path
          d="M 512 84 L 512 46 L 318 46 L 318 80"
          fill="none"
          stroke={verifyBacklink ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={verifyBacklink ? 2 : 1.3}
          strokeDasharray="4 4"
          markerEnd={verifyBacklink ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />
        <text
          x="415"
          y="36"
          textAnchor="middle"
          fontSize="13.5"
          fontFamily="var(--hub-mono)"
          fill={verifyBacklink ? 'var(--accent-text)' : 'var(--muted)'}
        >
          run report -&gt; source group
        </text>

        <path
          d="M 196 190 L 232 204"
          fill="none"
          stroke={refHighlight ? 'var(--accent-text)' : 'var(--line)'}
          strokeWidth={refHighlight ? 2 : 1.4}
          strokeDasharray="3 3"
        />
        <line
          x1="318"
          y1="150"
          x2="318"
          y2="178"
          stroke={refHighlight ? 'var(--accent-text)' : 'var(--line)'}
          strokeWidth={refHighlight ? 2 : 1.4}
          strokeDasharray="3 3"
        />
        <line
          x1="512"
          y1="150"
          x2="512"
          y2="178"
          stroke={refHighlight ? 'var(--accent-text)' : 'var(--line)'}
          strokeWidth={refHighlight ? 2 : 1.4}
          strokeDasharray="3 3"
        />

        {NODES.map((node) => {
          const active = isNodeActive(node.id);
          return (
            <g
              key={node.id}
              onClick={() => onSelectStage(node.stage)}
              style={{ cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${node.title}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectStage(node.stage);
                }
              }}
            >
              <rect
                x={node.x}
                y={node.y}
                width={node.w}
                height={node.h}
                rx="4"
                fill={active ? 'var(--about-surface)' : 'var(--surface-raised)'}
                stroke={active ? 'var(--accent-solid)' : 'var(--line)'}
                strokeWidth={active ? 2 : 1.25}
              />
              <text
                x={node.x + 12}
                y={node.y + 24}
                fontSize="13.5"
                fontWeight="600"
                fontFamily="var(--hub-mono)"
                fill={active ? 'var(--about-ink)' : 'var(--ink)'}
              >
                {node.title}
              </text>
              <text
                x={node.x + 12}
                y={node.y + 44}
                fontSize="13"
                fontFamily="var(--hub-mono)"
                fill={active ? 'var(--about-muted)' : 'var(--muted)'}
              >
                {node.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
