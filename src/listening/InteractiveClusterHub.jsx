import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Flame,
  Hash,
  Layers,
  Radar,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { formatInt, formatReach } from './listeningUtils';

const ORB_LAYOUT = [
  { cx: 145, cy: 118, delay: '0s' },
  { cx: 610, cy: 112, delay: '0.8s' },
  { cx: 625, cy: 292, delay: '1.5s' },
  { cx: 165, cy: 296, delay: '0.4s' },
  { cx: 380, cy: 325, delay: '1.1s' },
];

function MiniClusterSpark({ daily = [], color = '#682C7C', height = 28 }) {
  if (!daily.length) return null;
  const vals = daily.map((d) => d.mentions || 0);
  const max = Math.max(...vals, 1);
  const w = 110;
  const pts = vals
    .map((v, i) => {
      const x = (i / Math.max(vals.length - 1, 1)) * (w - 4) + 2;
      const y = height - 3 - (v / max) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPts = `2,${height - 2} ${pts} ${w - 2},${height - 2}`;

  return (
    <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} className="overflow-visible">
      <polygon points={areaPts} fill={color} fillOpacity="0.14" />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

/**
 * Constelación Interactiva y Animada de los 5 Clústeres Booleanos + Modo Divergencia de Polaridad.
 */
export function InteractiveClusterConstellation({
  hashtags = [],
  totalUniverse = 13292,
  prevCutLabel = '',
  onSelectForPulse,
}) {
  const [selectedId, setSelectedId] = useState(hashtags[0]?.id || hashtags[0]?.tag || '');
  const [hoveredId, setHoveredId] = useState(null);
  const [viewMode, setViewMode] = useState('constellation'); // 'constellation' | 'polarity'

  const nodes = useMemo(() => {
    if (!hashtags.length) return [];
    const maxVol = Math.max(...hashtags.map((h) => h.total || 1), 1);
    return hashtags.map((h, idx) => {
      const total = h.total || 0;
      const pos = h.positive || 0;
      const neg = h.negative || 0;
      const neu = Math.max(0, total - pos - neg);
      const posPct = total > 0 ? Number(((pos / total) * 100).toFixed(1)) : 0;
      const negPct = total > 0 ? Number(((neg / total) * 100).toFixed(1)) : 0;
      const netPp = Number((posPct - negPct).toFixed(1));
      const shareUniverse = totalUniverse > 0 ? Number(((total / totalUniverse) * 100).toFixed(1)) : 0;
      const r = Math.round(28 + Math.sqrt(total / maxVol) * 28);
      const posLayout = ORB_LAYOUT[idx % ORB_LAYOUT.length];
      const deltaVsPrev =
        h.prevCutTotal !== null && h.prevCutTotal !== undefined ? total - h.prevCutTotal : null;

      return {
        ...h,
        uid: h.id || h.tag,
        posPct,
        negPct,
        neu,
        netPp,
        shareUniverse,
        r,
        cx: posLayout.cx,
        cy: posLayout.cy,
        delay: posLayout.delay,
        color: h.color || ['#682C7C', '#008991', '#0D9488', '#D97706', '#E11D48'][idx % 5],
        deltaVsPrev,
      };
    });
  }, [hashtags, totalUniverse]);

  if (!nodes.length) return null;

  const activeNode =
    nodes.find((n) => n.uid === (hoveredId || selectedId)) || nodes[0];

  const polarityRows = nodes.map((n) => ({
    tag: n.tag,
    positive: n.positive || 0,
    negative: -(n.negative || 0),
    total: n.total || 0,
    netPp: n.netPp,
  }));

  const hubX = 380;
  const hubY = 175;

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#682C7C]/10 text-[#682C7C]">
            <Radar className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#292035] sm:text-base">
              Constelación Interactiva de los 5 Clústeres Booleanos y Polaridad
            </h3>
            <p className="text-xs text-[#635C72]">
              Tamaño proporcional al volumen real (30d), anillo exterior de sentimiento (verde = positivo, rojo = negativo) y telemetría al pasar o hacer clic.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
          <button
            type="button"
            onClick={() => setViewMode('constellation')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              viewMode === 'constellation'
                ? 'bg-[#682C7C] text-white shadow-xs'
                : 'text-[#635C72] hover:text-[#292035]'
            }`}
          >
            Constelación animada
          </button>
          <button
            type="button"
            onClick={() => setViewMode('polarity')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              viewMode === 'polarity'
                ? 'bg-[#682C7C] text-white shadow-xs'
                : 'text-[#635C72] hover:text-[#292035]'
            }`}
          >
            Campo Polaridad (+ / −)
          </button>
        </div>
      </div>

      {viewMode === 'constellation' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Interactive Animated SVG Constellation */}
          <div className="relative overflow-hidden rounded-2xl border border-[#292035]/10 bg-gradient-to-br from-[#1C1229] via-[#2B1740] to-[#0D3840] p-3 lg:col-span-7">
            <svg viewBox="0 0 760 400" className="h-[340px] w-full select-none sm:h-[370px]">
              <defs>
                <radialGradient id="brumHubGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#00D2D3" stopOpacity="0.45" />
                  <stop offset="65%" stopColor="#682C7C" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#682C7C" stopOpacity="0" />
                </radialGradient>
                <filter id="orbShadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.45" />
                </filter>
              </defs>

              {/* Subtle Orbital Guides */}
              <circle cx={hubX} cy={hubY} r="105" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeDasharray="3 5" />
              <circle cx={hubX} cy={hubY} r="195" fill="none" stroke="#FFFFFF" strokeOpacity="0.06" strokeDasharray="4 6" />
              <circle cx={hubX} cy={hubY} r="275" fill="none" stroke="#FFFFFF" strokeOpacity="0.04" />

              {/* Central Glow */}
              <circle cx={hubX} cy={hubY} r="95" fill="url(#brumHubGlow)" />

              {/* Curved Energy Beams from Hub to each Cluster */}
              {nodes.map((node) => {
                const isActive = activeNode.uid === node.uid;
                const midX = (hubX + node.cx) / 2;
                const midY = (hubY + node.cy) / 2 - (node.cy < hubY ? 18 : -18);
                return (
                  <g key={`beam-${node.uid}`}>
                    <path
                      d={`M ${hubX} ${hubY} Q ${midX} ${midY} ${node.cx} ${node.cy}`}
                      fill="none"
                      stroke={node.color}
                      strokeWidth={isActive ? 3.2 : 1.5}
                      strokeOpacity={isActive ? 0.9 : 0.35}
                      strokeDasharray={isActive ? '6 4' : 'none'}
                      className={isActive ? 'cluster-beam-flow' : ''}
                    />
                  </g>
                );
              })}

              {/* Central Hub Node */}
              <g>
                <circle
                  cx={hubX}
                  cy={hubY}
                  r="42"
                  fill="#292035"
                  stroke="#00B4D8"
                  strokeWidth="2"
                  strokeOpacity="0.8"
                />
                <text x={hubX} y={hubY - 6} textAnchor="middle" fill="#A5F3FC" fontSize="9.5" fontWeight="800">
                  MOVILIDAD GT
                </text>
                <text x={hubX} y={hubY + 11} textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900">
                  {formatInt(totalUniverse)}
                </text>
                <text x={hubX} y={hubY + 23} textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontWeight="600">
                  menciones 30d
                </text>
              </g>

              {/* 5 Interactive Animated Cluster Orbs */}
              {nodes.map((node) => {
                const isActive = activeNode.uid === node.uid;
                const ringR = node.r + 5;
                const circ = 2 * Math.PI * ringR;
                const posLen = (node.posPct / 100) * circ;
                const negLen = (node.negPct / 100) * circ;
                const shortLabel = node.tag.split(' / ')[0];

                return (
                  <g
                    key={node.uid}
                    onClick={() => {
                      setSelectedId(node.uid);
                      if (onSelectForPulse) onSelectForPulse(node.uid);
                    }}
                    onMouseEnter={() => setHoveredId(node.uid)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer"
                    style={{
                      transformOrigin: `${node.cx}px ${node.cy}px`,
                      animationDelay: node.delay,
                    }}
                  >
                    <g className="cluster-orb-float" style={{ animationDelay: node.delay }}>
                      {/* Active Pulse Halo */}
                      {isActive && (
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={node.r + 13}
                          fill="none"
                          stroke={node.color}
                          strokeWidth="2"
                          strokeOpacity="0.6"
                          className="cluster-pulse-ring"
                        />
                      )}

                      {/* Neutral Base Ring */}
                      <circle
                        cx={node.cx}
                        cy={node.cy}
                        r={ringR}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity="0.18"
                        strokeWidth="4"
                      />
                      {/* Positive Arc (emerald) */}
                      {posLen > 0 && (
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={ringR}
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="4.2"
                          strokeDasharray={`${posLen} ${circ - posLen}`}
                          strokeDashoffset={circ * 0.25}
                          strokeLinecap="round"
                        />
                      )}
                      {/* Negative Arc (rose) */}
                      {negLen > 0 && (
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={ringR}
                          fill="none"
                          stroke="#F43F5E"
                          strokeWidth="4.2"
                          strokeDasharray={`${negLen} ${circ - negLen}`}
                          strokeDashoffset={circ * 0.25 - posLen}
                          strokeLinecap="round"
                        />
                      )}

                      {/* Main Orb Body */}
                      <circle
                        cx={node.cx}
                        cy={node.cy}
                        r={node.r}
                        fill={node.color}
                        fillOpacity={isActive ? 0.96 : 0.8}
                        stroke="#FFFFFF"
                        strokeWidth={isActive ? 2.5 : 1.3}
                        strokeOpacity={isActive ? 0.95 : 0.45}
                        filter="url(#orbShadow)"
                      />

                      {/* Mentions Count inside Orb */}
                      <text
                        x={node.cx}
                        y={node.cy + 2}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={node.r > 42 ? '15' : '12.5'}
                        fontWeight="900"
                      >
                        {formatInt(node.total)}
                      </text>
                      <text
                        x={node.cx}
                        y={node.cy + 14}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fillOpacity="0.88"
                        fontSize="8.5"
                        fontWeight="700"
                      >
                        {node.netPp > 0 ? `+${node.netPp} pp` : `${node.netPp} pp`}
                      </text>

                      {/* Floating Pill Label */}
                      <g transform={`translate(${node.cx}, ${node.cy + node.r + 22})`}>
                        <rect
                          x="-66"
                          y="-11"
                          width="132"
                          height="20"
                          rx="10"
                          fill={isActive ? '#FFFFFF' : '#180B22'}
                          fillOpacity={isActive ? 0.96 : 0.82}
                          stroke={node.color}
                          strokeWidth={isActive ? 1.5 : 0.8}
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fill={isActive ? '#292035' : '#F8FAFC'}
                          fontSize="9.5"
                          fontWeight="800"
                        >
                          {shortLabel}
                        </text>
                      </g>
                    </g>
                  </g>
                );
              })}
            </svg>

            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 px-2 text-[10px] font-semibold text-purple-200/80">
              <span>Haz clic o pasa el cursor por un clúster para inspeccionar su telemetría</span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Positivo
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" /> Negativo
                </span>
              </span>
            </div>
          </div>

          {/* Right Live Telemetry Inspector Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/75 p-4 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: activeNode.color }}
                  >
                    <Sparkles className="h-3 w-3" /> Clúster activo
                  </span>
                  <h4 className="mt-1.5 text-base font-extrabold text-[#292035]">{activeNode.tag}</h4>
                  <p className="text-xs text-[#635C72]">{activeNode.narrative}</p>
                </div>
                {activeNode.deltaVsPrev !== null && (
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${
                      activeNode.deltaVsPrev > 0
                        ? 'bg-amber-100 text-amber-900'
                        : activeNode.deltaVsPrev < 0
                        ? 'bg-slate-200/80 text-slate-700'
                        : 'bg-teal-50 text-[#008991]'
                    }`}
                  >
                    {activeNode.deltaVsPrev > 0 ? `+${formatInt(activeNode.deltaVsPrev)}` : formatInt(activeNode.deltaVsPrev)}{' '}
                    {prevCutLabel ? `vs ${prevCutLabel}` : 'vs corte prev.'}
                  </span>
                )}
              </div>

              {/* Metrics Strip */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-[#E5E0EB] bg-white p-2.5">
                  <div className="text-[10px] font-bold uppercase text-[#635C72]">Volumen 30d</div>
                  <div className="mt-0.5 text-lg font-extrabold tabular-nums text-[#292035]">
                    {formatInt(activeNode.total)}
                  </div>
                  <div className="text-[10px] font-semibold text-[#682C7C]">
                    {activeNode.shareUniverse}% del total
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5E0EB] bg-white p-2.5">
                  <div className="text-[10px] font-bold uppercase text-[#635C72]">Alcance</div>
                  <div className="mt-0.5 text-lg font-extrabold tabular-nums text-[#008991]">
                    {formatReach(activeNode.reach || 0)}
                  </div>
                  <div className="text-[10px] font-semibold text-[#635C72]">
                    ~{activeNode.avgDaily}/día
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5E0EB] bg-white p-2.5">
                  <div className="text-[10px] font-bold uppercase text-[#635C72]">Saldo Neto</div>
                  <div
                    className={`mt-0.5 text-lg font-extrabold tabular-nums ${
                      activeNode.netPp >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {activeNode.netPp > 0 ? `+${activeNode.netPp}` : activeNode.netPp} pp
                  </div>
                  <div className="text-[10px] font-semibold text-[#635C72]">
                    +{activeNode.posPct}% / −{activeNode.negPct}%
                  </div>
                </div>
              </div>

              {/* Polarity Battlefield Bar */}
              <div className="mt-3 rounded-xl border border-[#E5E0EB] bg-white p-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                  <span className="text-emerald-700">+{formatInt(activeNode.positive)} pos ({activeNode.posPct}%)</span>
                  <span className="text-slate-500">{formatInt(activeNode.neu)} neu</span>
                  <span className="text-rose-700">−{formatInt(activeNode.negative)} neg ({activeNode.negPct}%)</span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div style={{ width: `${activeNode.posPct}%` }} className="bg-emerald-500 transition-all duration-500" />
                  <div
                    style={{ width: `${Math.max(0, 100 - activeNode.posPct - activeNode.negPct)}%` }}
                    className="bg-slate-300 transition-all duration-500"
                  />
                  <div style={{ width: `${activeNode.negPct}%` }} className="bg-rose-500 transition-all duration-500" />
                </div>
              </div>

              {/* Query + Peak Day + Sparkline */}
              <div className="mt-3 rounded-xl border border-[#E5E0EB] bg-white p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[#635C72]">Regla Booleana</div>
                    <div className="mt-0.5 font-mono text-[11px] font-bold text-[#682C7C]">
                      {activeNode.query || activeNode.tag}
                    </div>
                  </div>
                  <MiniClusterSpark daily={activeNode.dailySeries || []} color={activeNode.color} />
                </div>
                {activeNode.peakDay && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-[#E5E0EB]/70 pt-2 text-[11px] text-[#635C72]">
                    <span>
                      <Flame className="mr-1 inline h-3 w-3 text-amber-600" />
                      Pico 30d: <strong className="text-[#292035]">{activeNode.peakDay.shortDate}</strong> (
                      {formatInt(activeNode.peakDay.mentions)} menc.)
                    </span>
                    {activeNode.lastDay && (
                      <span>
                        Último día ({activeNode.lastDay.shortDate}):{' '}
                        <strong className="text-[#292035]">{formatInt(activeNode.lastDay.mentions)}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Quick selector pills for the 5 clusters */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {nodes.map((n) => (
                <button
                  key={n.uid}
                  type="button"
                  onClick={() => setSelectedId(n.uid)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    activeNode.uid === n.uid
                      ? 'text-white shadow-xs'
                      : 'bg-white text-[#635C72] ring-1 ring-[#E5E0EB] hover:text-[#292035]'
                  }`}
                  style={activeNode.uid === n.uid ? { backgroundColor: n.color } : undefined}
                >
                  {n.tag.split(' / ')[0]} ({formatInt(n.total)})
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={polarityRows} layout="vertical" margin={{ top: 5, right: 24, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#635C72' }} />
              <YAxis
                type="category"
                dataKey="tag"
                width={175}
                tick={{ fontSize: 10.5, fontWeight: 700, fill: '#292035' }}
              />
              <ReferenceLine x={0} stroke="#292035" strokeOpacity={0.35} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]?.payload;
                  return (
                    <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                      <div className="font-extrabold text-cyan-200">{label}</div>
                      <div className="mt-1 space-y-0.5 tabular-nums">
                        <div className="text-emerald-300">Positivas: +{formatInt(row.positive)}</div>
                        <div className="text-rose-300">Negativas: −{formatInt(Math.abs(row.negative))}</div>
                        <div className="border-t border-white/15 pt-1 text-purple-200">
                          Total 30d: <strong>{formatInt(row.total)}</strong> · Saldo{' '}
                          <strong>{row.netPp > 0 ? `+${row.netPp}` : row.netPp} pp</strong>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="negative" name="Menciones negativas" fill="#E11D48" radius={[4, 0, 0, 4]} />
              <Bar dataKey="positive" name="Menciones positivas" fill="#059669" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

/**
 * Gráfico Interactivo y Flotante de Variación Diaria de Hashtags / Clústeres (30 días reales)
 * con detección automática de picos y modo Escala Real vs. Índice Base 100.
 */
export function InteractiveHashtagPulseChart({ hashtags = [], windowLabel = '30 días' }) {
  const withSeries = useMemo(
    () => (hashtags || []).filter((h) => Array.isArray(h.dailySeries) && h.dailySeries.length > 0),
    [hashtags]
  );

  const [activeIds, setActiveIds] = useState(() =>
    withSeries.filter((h) => h.id !== 'transito').map((h) => h.id || h.tag)
  );
  const [scaleMode, setScaleMode] = useState('absolute'); // 'absolute' | 'index100'

  const toggleId = (uid) => {
    setActiveIds((prev) => {
      if (prev.includes(uid)) {
        return prev.length === 1 ? prev : prev.filter((x) => x !== uid);
      }
      return [...prev, uid];
    });
  };

  const activeSeries = useMemo(
    () => withSeries.filter((h) => activeIds.includes(h.id || h.tag)),
    [withSeries, activeIds]
  );

  const chartData = useMemo(() => {
    if (!withSeries.length) return [];
    const baseDays = withSeries[0].dailySeries;
    return baseDays.map((day, idx) => {
      const row = { date: day.date, shortDate: day.shortDate };
      for (const h of withSeries) {
        const uid = h.id || h.tag;
        const pt = h.dailySeries[idx] || { mentions: 0, positive: 0, negative: 0, reach: 0 };
        const avg = Math.max(h.avgDaily || 1, 0.1);
        row[uid] =
          scaleMode === 'index100'
            ? Number(((pt.mentions / avg) * 100).toFixed(0))
            : pt.mentions;
        row[`${uid}_raw`] = pt.mentions;
        row[`${uid}_pos`] = pt.positive;
        row[`${uid}_neg`] = pt.negative;
        row[`${uid}_avg`] = h.avgDaily;
      }
      return row;
    });
  }, [withSeries, scaleMode]);

  if (!withSeries.length) return null;

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#008991]/12 text-[#008991]">
            <TrendingUp className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#292035] sm:text-base">
              Pulso Diario de Hashtags y Términos Clave — Detección de Picos ({windowLabel})
            </h3>
            <p className="text-xs text-[#635C72]">
              Variación diaria real por eje. Activa o aísla cualquier hashtag, o cambia a <strong>Índice Base 100</strong> para comparar picos relativos en la misma escala.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
            <button
              type="button"
              onClick={() => setScaleMode('absolute')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                scaleMode === 'absolute' ? 'bg-[#008991] text-white' : 'text-[#635C72] hover:text-[#292035]'
              }`}
            >
              Menciones reales
            </button>
            <button
              type="button"
              onClick={() => setScaleMode('index100')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                scaleMode === 'index100' ? 'bg-[#682C7C] text-white' : 'text-[#635C72] hover:text-[#292035]'
              }`}
            >
              Índice picos (Base 100)
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Filter Pills + Presets */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {withSeries.map((h) => {
            const uid = h.id || h.tag;
            const on = activeIds.includes(uid);
            return (
              <button
                key={uid}
                type="button"
                onClick={() => toggleId(uid)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  on
                    ? 'text-white shadow-xs'
                    : 'bg-[#F7F6FA] text-[#635C72] ring-1 ring-[#E5E0EB] hover:text-[#292035]'
                }`}
                style={on ? { backgroundColor: h.color } : undefined}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: on ? '#FFFFFF' : h.color }}
                />
                {h.tag.split(' / ')[0]}
                <span className="opacity-80">({formatInt(h.total)})</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setActiveIds(withSeries.map((h) => h.id || h.tag))}
            className="rounded-full bg-[#F7F6FA] px-2.5 py-1 text-[#635C72] ring-1 ring-[#E5E0EB] hover:text-[#292035]"
          >
            Ver los 5
          </button>
          <button
            type="button"
            onClick={() => setActiveIds(withSeries.filter((h) => h.id !== 'transito').map((h) => h.id || h.tag))}
            className="rounded-full bg-[#F7F6FA] px-2.5 py-1 text-[#682C7C] ring-1 ring-[#E5E0EB] hover:bg-[#682C7C]/10"
          >
            Sin ruido vial
          </button>
          <button
            type="button"
            onClick={() => setActiveIds(['metroriel', 'aerometro'])}
            className="rounded-full bg-[#F7F6FA] px-2.5 py-1 text-[#008991] ring-1 ring-[#E5E0EB] hover:bg-[#008991]/10"
          >
            MetroRiel vs AeroMetro
          </button>
        </div>
      </div>

      {/* Main Multi-Series Floating Interactive Chart */}
      <div className="h-[310px] w-full rounded-2xl border border-[#E5E0EB] bg-gradient-to-b from-[#FAF8FC] to-white p-2 sm:p-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 14, right: 16, left: 0, bottom: 4 }}>
            <defs>
              {withSeries.map((h) => {
                const uid = h.id || h.tag;
                return (
                  <linearGradient key={`grad-${uid}`} id={`grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={h.color} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={h.color} stopOpacity={0.02} />
                  </linearGradient>
                );
              })}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
            <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={2} />
            <YAxis
              tick={{ fontSize: 10.5, fill: '#635C72' }}
              unit={scaleMode === 'index100' ? '' : ''}
            />
            {scaleMode === 'index100' && (
              <ReferenceLine
                y={100}
                stroke="#682C7C"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
                label={{ value: 'Promedio 30d (100)', position: 'insideTopRight', fill: '#682C7C', fontSize: 10 }}
              />
            )}
            <Tooltip
              cursor={{ stroke: '#682C7C', strokeWidth: 1.5, strokeDasharray: '4 3' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload;
                return (
                  <div className="min-w-[240px] rounded-2xl border border-white/15 bg-[#1C1229]/95 p-3.5 text-xs text-white shadow-2xl backdrop-blur-md">
                    <div className="mb-2 flex items-center justify-between border-b border-white/15 pb-1.5">
                      <span className="font-extrabold text-cyan-200">{label} · {row?.date}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                        {scaleMode === 'index100' ? 'Base 100' : 'Real'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {activeSeries.map((h) => {
                        const uid = h.id || h.tag;
                        const raw = row?.[`${uid}_raw`] ?? 0;
                        const pos = row?.[`${uid}_pos`] ?? 0;
                        const neg = row?.[`${uid}_neg`] ?? 0;
                        const avg = h.avgDaily || 1;
                        const vsAvg = Number((((raw - avg) / avg) * 100).toFixed(0));
                        const isPeak = h.peakDay?.date === row?.date;
                        return (
                          <div key={uid} className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: h.color }} />
                              <span className="truncate font-bold text-white">{h.tag.split(' / ')[0]}</span>
                              {isPeak && (
                                <span className="rounded bg-amber-400/20 px-1 text-[9px] font-extrabold text-amber-300">
                                  PICO
                                </span>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2 tabular-nums">
                              <span className="font-extrabold text-white">{formatInt(raw)}</span>
                              <span
                                className={`text-[10px] font-bold ${
                                  vsAvg >= 35 ? 'text-amber-300' : vsAvg <= -35 ? 'text-slate-400' : 'text-cyan-300'
                                }`}
                              >
                                ({vsAvg > 0 ? `+${vsAvg}%` : `${vsAvg}%`})
                              </span>
                              <span className="text-[10px]">
                                <span className="text-emerald-300">+{pos}</span>/
                                <span className="text-rose-300">-{neg}</span>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }}
            />

            {activeSeries.map((h) => {
              const uid = h.id || h.tag;
              return (
                <Area
                  key={uid}
                  type="monotone"
                  dataKey={uid}
                  name={h.tag}
                  stroke={h.color}
                  strokeWidth={2.5}
                  fill={`url(#grad-${uid})`}
                  activeDot={{ r: 5.5, stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              );
            })}

            {/* Automatic Peak Dots on Active Series */}
            {activeSeries.map((h) => {
              const uid = h.id || h.tag;
              if (!h.peakDay) return null;
              const yVal =
                scaleMode === 'index100'
                  ? Number(((h.peakDay.mentions / Math.max(h.avgDaily || 1, 0.1)) * 100).toFixed(0))
                  : h.peakDay.mentions;
              return (
                <ReferenceDot
                  key={`peak-${uid}`}
                  x={h.peakDay.shortDate}
                  y={yVal}
                  r={6}
                  fill={h.color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              );
            })}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Sparkline Cards Row */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {withSeries.map((h) => {
          const uid = h.id || h.tag;
          const isOnly = activeIds.length === 1 && activeIds[0] === uid;
          const isOn = activeIds.includes(uid);
          const lastVsAvg =
            h.lastDay && h.avgDaily > 0
              ? Number((((h.lastDay.mentions - h.avgDaily) / h.avgDaily) * 100).toFixed(0))
              : 0;
          return (
            <button
              key={uid}
              type="button"
              onClick={() => setActiveIds(isOnly ? withSeries.map((x) => x.id || x.tag) : [uid])}
              className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                isOn
                  ? 'border-[#682C7C]/35 bg-[#F7F6FA]/80 shadow-xs'
                  : 'border-[#E5E0EB] bg-white opacity-60 hover:opacity-100'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="text-xs font-extrabold leading-tight" style={{ color: h.color }}>
                  {h.tag.split(' / ')[0]}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-[#292035] ring-1 ring-[#E5E0EB]">
                  {formatInt(h.total)}
                </span>
              </div>
              <div className="my-2 flex items-center justify-center">
                <MiniClusterSpark daily={h.dailySeries} color={h.color} height={26} />
              </div>
              <div className="space-y-0.5 text-[10px] text-[#635C72]">
                <div className="flex items-center justify-between">
                  <span>Pico: <strong className="text-[#292035]">{h.peakDay?.shortDate}</strong></span>
                  <strong className="tabular-nums text-amber-700">{formatInt(h.peakDay?.mentions)}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span>Último día ({h.lastDay?.shortDate}):</span>
                  <strong className={lastVsAvg >= 15 ? 'text-amber-700' : 'text-[#292035]'}>
                    {formatInt(h.lastDay?.mentions)} ({lastVsAvg > 0 ? `+${lastVsAvg}%` : `${lastVsAvg}%`})
                  </strong>
                </div>
                <div className="flex items-center justify-between pt-0.5 font-bold">
                  <span className="text-emerald-700">+{h.positive}</span>
                  <span className="text-rose-700">−{h.negative}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
