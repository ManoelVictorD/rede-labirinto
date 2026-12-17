import type { LevelDef, NodeKind } from '../lib/engine';
import { nodeById } from '../lib/engine';

const KIND_FILL: Record<NodeKind, string> = {
  origem: '#5cf2a6',
  destino: '#4dd8ff',
  roteador: '#262040',
  switch: '#262040',
  dns: '#3a2d63',
  firewall: '#3a2d1e',
  comprometido: '#3d1220',
  servidor: '#262040',
};

const KIND_STROKE: Record<NodeKind, string> = {
  origem: '#5cf2a6',
  destino: '#4dd8ff',
  roteador: '#8f86b8',
  switch: '#4dd8ff',
  dns: '#ffc53d',
  firewall: '#ffc53d',
  comprometido: '#ff5470',
  servidor: '#8f86b8',
};

const KIND_GLYPH: Record<NodeKind, string> = {
  origem: 'O',
  destino: 'D',
  roteador: 'R',
  switch: 'S',
  dns: 'DNS',
  firewall: 'FW',
  comprometido: 'X',
  servidor: 'SRV',
};

interface BoardProps {
  level: LevelDef;
  route: string[];
  hint: string[] | null;
  completed: boolean;
  onNodeClick: (id: string) => void;
}

function pointsOf(level: LevelDef, ids: string[]): string {
  return ids
    .map((id) => {
      const n = nodeById(level, id);
      return n ? `${n.x},${n.y}` : '';
    })
    .filter(Boolean)
    .join(' ');
}

function motionPathOf(level: LevelDef, ids: string[]): string {
  return ids
    .map((id, i) => {
      const n = nodeById(level, id);
      if (!n) return '';
      return `${i === 0 ? 'M' : 'L'} ${n.x} ${n.y}`;
    })
    .filter(Boolean)
    .join(' ');
}

/**
 * Tabuleiro da rede em SVG: enlaces com latência, nós clicáveis por mouse e
 * por teclado (cada nó é um botão com nome acessível) e a rota montada pelo
 * jogador. A animação do pacote usa <animateMotion> declarativo — sem JS de
 * animação e sem tocar no console.
 */
export default function Board({ level, route, hint, completed, onNodeClick }: BoardProps) {
  const routeSet = new Set(route);
  return (
    <div className="overflow-x-auto rounded-2xl">
    <svg
      viewBox="0 0 1000 620"
      className="h-auto w-full min-w-[34rem] rounded-2xl border border-line bg-panel sm:min-w-0"
      role="group"
      aria-label={`Mapa da rede do nível ${level.id}: ${level.name}`}
    >
      <defs>
        <pattern id="rede-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="#2c2350" />
        </pattern>
      </defs>
      <rect width="1000" height="620" fill="url(#rede-grid)" />

      {/* Enlaces */}
      {level.edges.map((e) => {
        const a = nodeById(level, e.a);
        const b = nodeById(level, e.b);
        if (!a || !b) return null;
        const inRoute =
          route.includes(e.a) &&
          route.includes(e.b) &&
          Math.abs(route.indexOf(e.a) - route.indexOf(e.b)) === 1;
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        return (
          <g key={`${e.a}-${e.b}`}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={inRoute ? '#5cf2a6' : '#453a6e'}
              strokeWidth={inRoute ? 5 : 2.5}
              strokeLinecap="round"
            />
            <g transform={`translate(${midX}, ${midY})`}>
              <rect x={-24} y={-13} width={48} height={26} rx={13} fill="#14101f" stroke="#322a52" />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={15}
                fontFamily="'JetBrains Mono Variable', monospace"
                fill={e.latency >= 30 ? '#ffc53d' : '#a79fc4'}
              >
                {e.latency} ms
              </text>
            </g>
          </g>
        );
      })}

      {/* Dica: rota ótima tracejada em âmbar */}
      {hint && hint.length > 1 && (
        <polyline
          points={pointsOf(level, hint)}
          fill="none"
          stroke="#ffc53d"
          strokeWidth={3}
          strokeDasharray="2 10"
          strokeLinecap="round"
          opacity={0.9}
        />
      )}

      {/* Rota montada */}
      {route.length > 1 && (
        <polyline
          points={pointsOf(level, route)}
          fill="none"
          stroke="#5cf2a6"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.9}
        />
      )}

      {/* Pacote viajando na rota concluída */}
      {completed && route.length > 1 && (
        <circle r={11} fill="#ffffff" stroke="#5cf2a6" strokeWidth={4}>
          <animateMotion dur={`${Math.max(1, route.length * 0.45)}s`} fill="freeze" path={motionPathOf(level, route)} />
        </circle>
      )}

      {/* Nós */}
      {level.nodes.map((node) => {
        const inRoute = routeSet.has(node.id);
        const position = route.indexOf(node.id);
        const compromised = node.kind === 'comprometido';
        const radius = node.kind === 'origem' || node.kind === 'destino' ? 34 : 29;
        return (
          <g
            key={node.id}
            role="button"
            tabIndex={0}
            aria-label={
              compromised
                ? `${KIND_GLYPH[node.kind]}${node.label} — nó comprometido, não pode entrar na rota`
                : `${KIND_GLYPH[node.kind]}${node.label} — nó${inRoute ? `, salto ${position + 1} da rota` : ''}`
            }
            onClick={() => onNodeClick(node.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onNodeClick(node.id);
              }
            }}
            style={{ cursor: 'pointer', outline: 'none' }}
          >
            <circle
              cx={node.x}
              cy={node.y}
              r={radius + 7}
              fill="transparent"
              stroke={inRoute ? '#5cf2a6' : 'transparent'}
              strokeWidth={2}
              strokeDasharray={inRoute ? '4 5' : undefined}
            />
            <circle
              cx={node.x}
              cy={node.y}
              r={radius}
              fill={KIND_FILL[node.kind]}
              stroke={KIND_STROKE[node.kind]}
              strokeWidth={compromised ? 3.5 : 2.5}
              strokeDasharray={compromised ? '6 4' : undefined}
            />
            <text
              aria-hidden="true"
              x={node.x}
              y={node.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={node.kind === 'dns' || node.kind === 'firewall' ? 14 : 20}
              fontWeight={700}
              fontFamily="'JetBrains Mono Variable', monospace"
              fill={
                node.kind === 'origem'
                  ? '#14101f'
                  : node.kind === 'destino'
                    ? '#14101f'
                    : compromised
                      ? '#ff5470'
                      : '#edeaf7'
              }
            >
              {KIND_GLYPH[node.kind]}
            </text>
            <text
              aria-hidden="true"
              x={node.x}
              y={node.y + radius + 20}
              textAnchor="middle"
              fontSize={15}
              fontWeight={600}
              fontFamily="'Space Grotesk Variable', sans-serif"
              fill={compromised ? '#ff8ba0' : '#edeaf7'}
            >
              {node.label}
            </text>
            {inRoute && position > 0 && (
              <g transform={`translate(${node.x + radius - 6}, ${node.y - radius + 6})`}>
                <circle r={13} fill="#5cf2a6" />
                <text
                  aria-hidden="true"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={14}
                  fontWeight={700}
                  fill="#14101f"
                >
                  {position + 1}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
    </div>
  );
}
