import { PACKAGES, type Locale, type PackageId, type StageId } from '../data/ecosystem';

interface PipelineDiagramProps {
  locale: Locale;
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

function versionOf(id: PackageId): string {
  return PACKAGES.find((pkg) => pkg.id === id)?.version ?? '';
}

const NODES: NodeBox[] = [
  { id: 'protocol', stage: 'capture', x: 12, y: 14, w: 184, h: 52, title: 'error-log-protocol', sub: `${versionOf('protocol')} · schema v1` },
  { id: 'sdk', stage: 'capture', x: 12, y: 82, w: 184, h: 52, title: 'browser-error-log', sub: `${versionOf('sdk')} · SDK + SQLite` },
  { id: 'react', stage: 'capture', x: 12, y: 150, w: 184, h: 52, title: 'error-log-react', sub: `${versionOf('react')} · React 18-19` },
  { id: 'error-to-test', stage: 'triage', x: 228, y: 78, w: 166, h: 60, title: 'error-to-test', sub: `${versionOf('error-to-test')} · SHA-256` },
  { id: 'flow-qa', stage: 'verify', x: 426, y: 78, w: 178, h: 60, title: 'flow-qa', sub: `${versionOf('flow-qa')} · journey` },
  { id: 'demo-video', stage: 'replay', x: 426, y: 168, w: 178, h: 54, title: 'demo-video', sub: `${versionOf('demo-video')} · MP4 replay` },
  { id: 'return-review-console', stage: 'reference', x: 12, y: 246, w: 288, h: 48, title: `return-review-console · ${versionOf('return-review-console')}`, sub: 'qa:pr CI harness (exit 2 -> 0)' },
  { id: 'qa-mcp', stage: 'agent', x: 316, y: 246, w: 288, h: 48, title: `qa-mcp · ${versionOf('qa-mcp')}`, sub: 'stdio MCP · 6 sandboxed tools' },
];

export function PipelineDiagram({
  locale,
  activeStage,
  activePackages,
  onSelectStage,
}: PipelineDiagramProps) {
  const isNodeActive = (id: PackageId) => activePackages.includes(id);

  const captureToTriage = activeStage === 'capture' || activeStage === 'triage';
  const triageToVerify = activeStage === 'triage' || activeStage === 'verify';
  const verifyToReplay = activeStage === 'verify' || activeStage === 'replay';
  const verifyBacklink = activeStage === 'verify' || activeStage === 'reference';
  const refHighlight = activeStage === 'reference';
  const agentHighlight = activeStage === 'agent';

  return (
    <div className="diagram-frame">
      <svg
        className="diagram-svg"
        viewBox="0 0 616 306"
        role="group"
        aria-label={
          locale === 'ko'
            ? '여덟 개 @ihyeon npm 패키지의 호환 데이터 흐름'
            : 'Eight @ihyeon npm packages compatibility data flow'
        }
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
          y1="66"
          x2="104"
          y2="82"
          stroke={activeStage === 'capture' ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={activeStage === 'capture' ? 2 : 1.3}
        />
        <line
          x1="104"
          y1="134"
          x2="104"
          y2="150"
          stroke={activeStage === 'capture' ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={activeStage === 'capture' ? 2 : 1.3}
        />

        <path
          d="M 196 108 L 224 108"
          fill="none"
          stroke={captureToTriage ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={captureToTriage ? 2.2 : 1.4}
          markerEnd={captureToTriage ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />

        <path
          d="M 394 108 L 422 108"
          fill="none"
          stroke={triageToVerify ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={triageToVerify ? 2.2 : 1.4}
          markerEnd={triageToVerify ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />

        <path
          d="M 515 78 L 515 44 L 311 44 L 311 74"
          fill="none"
          stroke={verifyBacklink ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={verifyBacklink ? 2 : 1.3}
          strokeDasharray="4 4"
          markerEnd={verifyBacklink ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />
        <text
          x="413"
          y="34"
          textAnchor="middle"
          fontSize="13"
          fontFamily="var(--hub-mono)"
          fill={verifyBacklink ? 'var(--accent-text)' : 'var(--muted)'}
        >
          run report -&gt; source group
        </text>

        <path
          d="M 515 138 L 515 164"
          fill="none"
          stroke={verifyToReplay ? 'var(--accent-text)' : 'var(--muted)'}
          strokeWidth={verifyToReplay ? 2.2 : 1.4}
          markerEnd={verifyToReplay ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
        />
        <text
          x="418"
          y="156"
          textAnchor="end"
          fontSize="13"
          fontFamily="var(--hub-mono)"
          fill={verifyToReplay ? 'var(--accent-text)' : 'var(--muted)'}
        >
          suite + qa-report
        </text>

        <line
          x1="104"
          y1="202"
          x2="104"
          y2="246"
          stroke={refHighlight ? 'var(--accent-text)' : 'var(--line)'}
          strokeWidth={refHighlight ? 2 : 1.4}
          strokeDasharray="3 3"
        />
        <line
          x1="311"
          y1="138"
          x2="311"
          y2="246"
          stroke={refHighlight || agentHighlight ? 'var(--accent-text)' : 'var(--line)'}
          strokeWidth={refHighlight || agentHighlight ? 2 : 1.4}
          strokeDasharray="3 3"
        />
        <line
          x1="515"
          y1="222"
          x2="515"
          y2="246"
          stroke={agentHighlight ? 'var(--accent-text)' : 'var(--line)'}
          strokeWidth={agentHighlight ? 2 : 1.4}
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
              aria-label={
                locale === 'ko' ? `${node.title} 단계 살펴보기` : `Inspect ${node.title}`
              }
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
                y={node.y + 22}
                fontSize="13.5"
                fontWeight="600"
                fontFamily="var(--hub-mono)"
                fill={active ? 'var(--about-ink)' : 'var(--ink)'}
              >
                {node.title}
              </text>
              <text
                x={node.x + 12}
                y={node.y + 40}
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
