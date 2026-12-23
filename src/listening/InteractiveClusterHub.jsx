import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Flame,
  HeartPulse,
  Info,
  Radar,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { formatInt, formatReach } from './listeningUtils';

const ORB_LAYOUT = [
  { cx: 140, cy: 118, delay: '0s' },
  { cx: 620, cy: 112, delay: '0.8s' },
  { cx: 625, cy: 292, delay: '1.5s' },
  { cx: 155, cy: 294, delay: '0.4s' },
  { cx: 380, cy: 316, delay: '1.1s' },
];

/** Build an SVG pie-slice path for an inner circle segment from startAngle to endAngle (degrees, -90 = top). */
function describePieSlice(cx, cy, r, startDeg, endDeg) {
  const sweep = endDeg - startDeg;
  if (sweep <= 0.01) return '';
  if (sweep >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const rad = (deg) => (deg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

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
 * Constelación Interactiva y Animada de los 5 Clústeres Booleanos + Gráficos Evolutivos por Clúster (30d).
 */
export function InteractiveClusterConstellation({
  hashtags = [],
  totalUniverse = 13292,
  prevCutLabel = '',
  onSelectForPulse,
  activeSystem = 'ALL',
}) {
  const [selectedId, setSelectedId] = useState(hashtags[0]?.id || hashtags[0]?.tag || '');
  const [hoveredId, setHoveredId] = useState(null);
  const [viewMode, setViewMode] = useState('constellation'); // 'constellation' | 'polarity'
  const [clusterChartTab, setClusterChartTab] = useState('volume'); // 'volume' | 'sentiment' | 'balance'

  useEffect(() => {
    if (activeSystem === 'AM') setSelectedId('aerometro');
    else if (activeSystem === 'TM') setSelectedId('transmetro');
    else if (activeSystem === 'MR') setSelectedId('metroriel');
    else if (activeSystem === 'TG') setSelectedId('transito');
  }, [activeSystem]);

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
      const neuPct = Number(Math.max(0, 100 - posPct - negPct).toFixed(1));
      const opinionated = pos + neg;
      const posOfOpPct = opinionated > 0 ? Number(((pos / opinionated) * 100).toFixed(1)) : 50;
      const negOfOpPct = Number((100 - posOfOpPct).toFixed(1));
      const balancePts = Number((posPct - negPct).toFixed(1));
      const balanceVerdict =
        balancePts > 1.5
          ? 'Predomina apoyo'
          : balancePts < -1.5
          ? 'Predomina crítica'
          : 'Tono equilibrado';
      const shareUniverse = totalUniverse > 0 ? Number(((total / totalUniverse) * 100).toFixed(1)) : 0;
      const r = Math.round(32 + Math.sqrt(total / maxVol) * 26);
      const posLayout = ORB_LAYOUT[idx % ORB_LAYOUT.length];
      const deltaVsPrev =
        h.prevCutTotal !== null && h.prevCutTotal !== undefined ? total - h.prevCutTotal : null;

      // Enrich daily series with negative (signed) and daily sentiment balance (pos - neg)
      const enrichedDaily = (h.dailySeries || []).map((d) => {
        const p = d.positive || 0;
        const ng = d.negative || 0;
        const m = d.mentions || 0;
        const bal = p - ng;
        const balPct = m > 0 ? Number((((p - ng) / m) * 100).toFixed(1)) : 0;
        return {
          ...d,
          positive: p,
          negative: ng,
          negativeSigned: -ng,
          neutral: Math.max(0, m - p - ng),
          balanceCount: bal,
          balancePct: balPct,
        };
      });

      return {
        ...h,
        uid: h.id || h.tag,
        posPct,
        negPct,
        neuPct,
        neu,
        posOfOpPct,
        negOfOpPct,
        balancePts,
        balanceVerdict,
        shareUniverse,
        r,
        cx: posLayout.cx,
        cy: posLayout.cy,
        delay: posLayout.delay,
        color: h.color || ['#682C7C', '#008991', '#0D9488', '#D97706', '#E11D48'][idx % 5],
        deltaVsPrev,
        enrichedDaily,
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
    balancePts: n.balancePts,
    posOfOpPct: n.posOfOpPct,
    negOfOpPct: n.negOfOpPct,
  }));

  const hubX = 380;
  const hubY = 166;

  // Gradient split offset for the daily balance AreaChart (green above 0, red below 0)
  const balanceSplitOffset = useMemo(() => {
    const vals = (activeNode.enrichedDaily || []).map((d) => d.balanceCount);
    const maxV = Math.max(...vals, 0);
    const minV = Math.min(...vals, 0);
    if (maxV <= 0) return 0;
    if (minV >= 0) return 1;
    return maxV / (maxV - minV);
  }, [activeNode]);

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
              Círculo relleno por <strong>Positivo / Neutro / Negativo</strong> real, anillo exterior <strong>100 % verde vs. rojo</strong> (proporción de opinión). Haz clic en cualquier clúster para ver su evolución diaria abajo.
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Interactive Animated SVG Constellation */}
            <div className="relative overflow-hidden rounded-2xl border border-[#292035]/10 bg-gradient-to-br from-[#1C1229] via-[#2B1740] to-[#0D3840] p-3 lg:col-span-7">
              <svg viewBox="0 0 760 430" className="h-[360px] w-full select-none sm:h-[395px]">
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
                    <path
                      key={`beam-${node.uid}`}
                      d={`M ${hubX} ${hubY} Q ${midX} ${midY} ${node.cx} ${node.cy}`}
                      fill="none"
                      stroke={node.posOfOpPct >= 50 ? '#10B981' : '#F43F5E'}
                      strokeWidth={isActive ? 3.2 : 1.5}
                      strokeOpacity={isActive ? 0.9 : 0.35}
                      strokeDasharray={isActive ? '6 4' : 'none'}
                      className={isActive ? 'cluster-beam-flow' : ''}
                    />
                  );
                })}

                {/* Central Hub Node */}
                <g>
                  <circle
                    cx={hubX}
                    cy={hubY}
                    r="44"
                    fill="#292035"
                    stroke="#00B4D8"
                    strokeWidth="2"
                    strokeOpacity="0.85"
                  />
                  <text x={hubX} y={hubY - 8} textAnchor="middle" fill="#A5F3FC" fontSize="9.5" fontWeight="800">
                    MOVILIDAD GT
                  </text>
                  <text x={hubX} y={hubY + 10} textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="900">
                    {formatInt(totalUniverse)}
                  </text>
                  <text x={hubX} y={hubY + 23} textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontWeight="600">
                    menciones (30d)
                  </text>
                </g>

                {/* 5 Interactive Animated Cluster Orbs */}
                {nodes.map((node) => {
                  const isActive = activeNode.uid === node.uid;
                  const ringR = node.r + 6;
                  const circ = 2 * Math.PI * ringR;
                  // Outer ring fills 100% with Green (posOfOpPct) + Red (negOfOpPct)
                  const posRingLen = (node.posOfOpPct / 100) * circ;
                  const negRingLen = Math.max(0, circ - posRingLen);

                  // Inner pie slices fill 100% of circle by Positivo (green), Neutral (slate), Negativo (red)
                  const startAngle = -90;
                  const posAngleEnd = startAngle + (node.posPct / 100) * 360;
                  const neuAngleEnd = posAngleEnd + (node.neuPct / 100) * 360;
                  const negAngleEnd = startAngle + 360;

                  const posSlice = describePieSlice(node.cx, node.cy, node.r, startAngle, posAngleEnd);
                  const neuSlice = describePieSlice(node.cx, node.cy, node.r, posAngleEnd, neuAngleEnd);
                  const negSlice = describePieSlice(node.cx, node.cy, node.r, neuAngleEnd, negAngleEnd);

                  const shortLabel = node.tag.split(' / ')[0];
                  const innerCoreR = Math.max(20, Math.round(node.r * 0.66));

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
                    >
                      <g className="cluster-orb-float" style={{ animationDelay: node.delay }}>
                        {/* Active Pulse Halo */}
                        {isActive && (
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={node.r + 14}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            strokeOpacity="0.65"
                            className="cluster-pulse-ring"
                          />
                        )}

                        {/* Outer Ring 100% Filled: Positive (Green) + Negative (Red) */}
                        {negRingLen > 0 && (
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={ringR}
                            fill="none"
                            stroke="#F43F5E"
                            strokeWidth={isActive ? 5.5 : 4.5}
                            strokeDasharray={`${negRingLen} ${circ - negRingLen}`}
                            strokeDashoffset={circ * 0.25 - posRingLen}
                          />
                        )}
                        {posRingLen > 0 && (
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={ringR}
                            fill="none"
                            stroke="#10B981"
                            strokeWidth={isActive ? 5.5 : 4.5}
                            strokeDasharray={`${posRingLen} ${circ - posRingLen}`}
                            strokeDashoffset={circ * 0.25}
                          />
                        )}

                        {/* Inner Circle Filled by Positivo (green) / Neutral (slate) / Negativo (red) */}
                        <g filter="url(#orbShadow)">
                          {neuSlice && <path d={neuSlice} fill="#64748B" />}
                          {posSlice && <path d={posSlice} fill="#10B981" />}
                          {negSlice && <path d={negSlice} fill="#F43F5E" />}
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={node.r}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth={isActive ? 2.2 : 1.1}
                            strokeOpacity={isActive ? 0.95 : 0.45}
                          />
                        </g>

                        {/* Crisp Dark Center Core so Mentions number is super legible */}
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={innerCoreR}
                          fill="#180B22"
                          fillOpacity="0.82"
                        />

                        {/* Value + Explicit "menciones" label */}
                        <text
                          x={node.cx}
                          y={node.cy + 1}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize={node.r > 44 ? '14.5' : '12.5'}
                          fontWeight="900"
                        >
                          {formatInt(node.total)}
                        </text>
                        <text
                          x={node.cx}
                          y={node.cy + 12.5}
                          textAnchor="middle"
                          fill="#CBD5E1"
                          fontSize="7.8"
                          fontWeight="700"
                        >
                          menciones
                        </text>

                        {/* Floating Pill Label */}
                        <g transform={`translate(${node.cx}, ${node.cy + node.r + 22})`}>
                          <rect
                            x="-68"
                            y="-11"
                            width="136"
                            height="21"
                            rx="10.5"
                            fill={isActive ? '#FFFFFF' : '#180B22'}
                            fillOpacity={isActive ? 0.98 : 0.86}
                            stroke={isActive ? '#00D2D3' : node.color}
                            strokeWidth={isActive ? 1.8 : 0.9}
                          />
                          <text
                            x="0"
                            y="3"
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

              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 px-2 text-[10px] font-semibold text-purple-200/85">
                <span>Clic en un clúster para ver su evolución temporal abajo</span>
                <span className="inline-flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> Positivo
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-slate-400" /> Neutro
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
                      <Sparkles className="h-3 w-3" /> Clúster seleccionado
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
                      menc. {prevCutLabel ? `vs ${prevCutLabel}` : 'vs corte prev.'}
                    </span>
                  )}
                </div>

                {/* Metrics Strip */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-[#E5E0EB] bg-white p-2.5">
                    <div className="text-[10px] font-bold uppercase text-[#635C72]">Menciones 30d</div>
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
                      ~{activeNode.avgDaily} menc./día
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E5E0EB] bg-white p-2.5">
                    <div
                      className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#635C72]"
                      title="Diferencia entre % de menciones positivas y % de menciones negativas"
                    >
                      <span>Tono dominante</span>
                      <Info className="h-3 w-3 shrink-0 opacity-60" />
                    </div>
                    <div
                      className={`mt-0.5 text-sm font-extrabold leading-tight ${
                        activeNode.balancePts > 1.5
                          ? 'text-emerald-700'
                          : activeNode.balancePts < -1.5
                          ? 'text-rose-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {activeNode.balanceVerdict}
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold tabular-nums text-[#635C72]">
                      Brecha {activeNode.balancePts > 0 ? `+${activeNode.balancePts}` : activeNode.balancePts} pts (% pos − % neg)
                    </div>
                  </div>
                </div>

                {/* Full Sentiment Breakdown (Pos / Neu / Neg) + Pure Opinion Ring Split */}
                <div className="mt-3 space-y-2 rounded-xl border border-[#E5E0EB] bg-white p-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                      <span className="text-emerald-700">+{formatInt(activeNode.positive)} pos ({activeNode.posPct}%)</span>
                      <span className="text-slate-500">{formatInt(activeNode.neu)} neu ({activeNode.neuPct}%)</span>
                      <span className="text-rose-700">−{formatInt(activeNode.negative)} neg ({activeNode.negPct}%)</span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div style={{ width: `${activeNode.posPct}%` }} className="bg-emerald-500 transition-all duration-500" />
                      <div style={{ width: `${activeNode.neuPct}%` }} className="bg-slate-400 transition-all duration-500" />
                      <div style={{ width: `${activeNode.negPct}%` }} className="bg-rose-500 transition-all duration-500" />
                    </div>
                  </div>

                  {/* Pure Positive vs Negative Ring Explanation */}
                  <div className="border-t border-[#E5E0EB]/70 pt-2">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
                      <span className="text-[#635C72]">Anillo exterior (solo menciones con opinión):</span>
                      <span className="tabular-nums">
                        <strong className="text-emerald-700">{activeNode.posOfOpPct}% apoyo</strong> vs{' '}
                        <strong className="text-rose-700">{activeNode.negOfOpPct}% crítica</strong>
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-rose-500">
                      <div style={{ width: `${activeNode.posOfOpPct}%` }} className="bg-emerald-500 transition-all duration-500" />
                    </div>
                  </div>
                </div>

                {/* Query + Peak Day */}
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
                          <strong className="text-[#292035]">{formatInt(activeNode.lastDay.mentions)} menc.</strong>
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

          {/* INTERACTIVE CLUSTER EVOLUTION PANEL (Volume/Reach, Daily Sentiment +/-, Net Balance) */}
          {activeNode.enrichedDaily?.length > 0 && (
            <div className="rounded-2xl border border-[#682C7C]/20 bg-[#FAF8FC] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: activeNode.color }}
                  />
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#292035] sm:text-sm">
                      Evolución Diaria (30 días) — {activeNode.tag}
                    </h4>
                    <p className="text-[11px] text-[#635C72]">
                      Haz clic en cualquier otro orbe arriba para comparar su comportamiento día por día.
                    </p>
                  </div>
                </div>

                <div className="inline-flex flex-wrap rounded-full bg-white p-1 ring-1 ring-[#E5E0EB]">
                  {[
                    { id: 'volume', label: 'Volumen y Alcance' },
                    { id: 'sentiment', label: 'Sentimiento (+ / −)' },
                    { id: 'balance', label: 'Tendencia de Balance' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setClusterChartTab(tab.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        clusterChartTab === tab.id
                          ? 'bg-[#682C7C] text-white shadow-xs'
                          : 'text-[#635C72] hover:text-[#292035]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[245px] w-full rounded-xl border border-[#E5E0EB] bg-white p-2 sm:p-3">
                <ResponsiveContainer width="100%" height="100%">
                  {clusterChartTab === 'volume' ? (
                    <ComposedChart data={activeNode.enrichedDaily} margin={{ top: 10, right: 14, left: 0, bottom: 2 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" vertical={false} />
                      <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={2} />
                      <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#635C72' }} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tickFormatter={(v) => formatReach(v)}
                        tick={{ fontSize: 10, fill: '#008991' }}
                        width={56}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const r = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                              <div className="font-extrabold text-cyan-200">{r.shortDate} · {r.date}</div>
                              <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                                <div>Menciones: <strong>{formatInt(r.mentions)}</strong></div>
                                <div className="text-cyan-300">Alcance: <strong>{formatReach(r.reach)}</strong></div>
                                <div className="border-t border-white/15 pt-1 text-[10px]">
                                  <span className="text-emerald-300">+{r.positive} pos</span> ·{' '}
                                  <span className="text-slate-300">{r.neutral} neu</span> ·{' '}
                                  <span className="text-rose-300">−{r.negative} neg</span>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="mentions"
                        name="Menciones diarias"
                        fill={activeNode.color}
                        fillOpacity={0.78}
                        radius={[4, 4, 0, 0]}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="reach"
                        name="Alcance estimado"
                        stroke="#008991"
                        strokeWidth={2.4}
                        dot={{ r: 2.5, fill: '#008991' }}
                        activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  ) : clusterChartTab === 'sentiment' ? (
                    <ComposedChart data={activeNode.enrichedDaily} margin={{ top: 10, right: 14, left: 0, bottom: 2 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" vertical={false} />
                      <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={2} />
                      <YAxis tick={{ fontSize: 10, fill: '#635C72' }} />
                      <ReferenceLine y={0} stroke="#292035" strokeOpacity={0.4} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const r = payload[0].payload;
                          return (
                            <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                              <div className="font-extrabold text-cyan-200">{r.shortDate} · {r.date}</div>
                              <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                                <div className="text-emerald-300">Positivas: <strong>+{formatInt(r.positive)}</strong></div>
                                <div className="text-rose-300">Negativas: <strong>−{formatInt(r.negative)}</strong></div>
                                <div className="text-slate-300">Neutras: {formatInt(r.neutral)}</div>
                                <div className="border-t border-white/15 pt-1 text-purple-200">
                                  Balance del día: <strong>{r.balanceCount > 0 ? `+${r.balanceCount}` : r.balanceCount}</strong> menciones
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="positive" name="Positivas" fill="#10B981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="negativeSigned" name="Negativas" fill="#F43F5E" radius={[0, 0, 4, 4]} />
                      <Line
                        type="monotone"
                        dataKey="balanceCount"
                        name="Balance diario (Pos − Neg)"
                        stroke="#682C7C"
                        strokeWidth={2.2}
                        dot={{ r: 2.5 }}
                      />
                    </ComposedChart>
                  ) : (
                    <AreaChart data={activeNode.enrichedDaily} margin={{ top: 10, right: 14, left: 0, bottom: 2 }}>
                      <defs>
                        <linearGradient id="clusterBalanceSplit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset={0} stopColor="#10B981" stopOpacity={0.42} />
                          <stop offset={balanceSplitOffset} stopColor="#10B981" stopOpacity={0.08} />
                          <stop offset={balanceSplitOffset} stopColor="#F43F5E" stopOpacity={0.08} />
                          <stop offset={1} stopColor="#F43F5E" stopOpacity={0.42} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" vertical={false} />
                      <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={2} />
                      <YAxis tick={{ fontSize: 10, fill: '#635C72' }} />
                      <ReferenceLine
                        y={0}
                        stroke="#292035"
                        strokeDasharray="4 3"
                        strokeOpacity={0.5}
                        label={{ value: 'Neutro (0)', position: 'insideTopRight', fontSize: 9.5, fill: '#635C72' }}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const r = payload[0].payload;
                          const toneTxt =
                            r.balanceCount > 0 ? 'Día favorable' : r.balanceCount < 0 ? 'Día crítico' : 'Día equilibrado';
                          return (
                            <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                              <div className="font-extrabold text-cyan-200">{r.shortDate} · {toneTxt}</div>
                              <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                                <div>
                                  Diferencia (Pos − Neg):{' '}
                                  <strong className={r.balanceCount >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                                    {r.balanceCount > 0 ? `+${r.balanceCount}` : r.balanceCount} menciones
                                  </strong>
                                </div>
                                <div className="text-[10px] text-purple-200">
                                  +{r.positive} positivas frente a −{r.negative} negativas (de {r.mentions} totales)
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="balanceCount"
                        name="Balance diario (Pos − Neg)"
                        stroke="#682C7C"
                        strokeWidth={2.2}
                        fill="url(#clusterBalanceSplit)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[10px] font-semibold text-[#635C72]">
                <HeartPulse className="mr-1 inline h-3 w-3 text-[#682C7C]" />
                <strong>¿Cómo leer el Balance de Sentimiento?</strong> Resta las menciones negativas de las positivas: si está por encima de 0 predomina el apoyo; si cae por debajo de 0 predomina la crítica.
              </p>
            </div>
          )}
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
                        <div className="text-emerald-300">Positivas: +{formatInt(row.positive)} ({row.posOfOpPct}% de opinión)</div>
                        <div className="text-rose-300">Negativas: −{formatInt(Math.abs(row.negative))} ({row.negOfOpPct}% de opinión)</div>
                        <div className="border-t border-white/15 pt-1 text-purple-200">
                          Total 30d: <strong>{formatInt(row.total)} menciones</strong>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="negative" name="Menciones negativas" fill="#F43F5E" radius={[4, 0, 0, 4]} />
              <Bar dataKey="positive" name="Menciones positivas" fill="#10B981" radius={[0, 4, 4, 0]} />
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
export function InteractiveHashtagPulseChart({
  hashtags = [],
  windowLabel = '30 días',
  activeSystem = 'ALL',
}) {
  const withSeries = useMemo(
    () => (hashtags || []).filter((h) => Array.isArray(h.dailySeries) && h.dailySeries.length > 0),
    [hashtags]
  );

  const [activeIds, setActiveIds] = useState(() =>
    withSeries.filter((h) => h.id !== 'transito').map((h) => h.id || h.tag)
  );
  const [scaleMode, setScaleMode] = useState('absolute'); // 'absolute' | 'index100'

  useEffect(() => {
    if (!withSeries.length) return;
    if (activeSystem === 'AM') {
      const target = withSeries.filter((h) => h.id === 'aerometro').map((h) => h.id || h.tag);
      if (target.length) setActiveIds(target);
    } else if (activeSystem === 'TM') {
      const target = withSeries.filter((h) => h.id === 'transmetro').map((h) => h.id || h.tag);
      if (target.length) setActiveIds(target);
    } else if (activeSystem === 'MR') {
      const target = withSeries
        .filter((h) => h.id === 'metroriel' || h.id === 'congreso')
        .map((h) => h.id || h.tag);
      if (target.length) setActiveIds(target);
    } else if (activeSystem === 'TG') {
      const target = withSeries.filter((h) => h.id === 'transito').map((h) => h.id || h.tag);
      if (target.length) setActiveIds(target);
    } else {
      setActiveIds(withSeries.filter((h) => h.id !== 'transito').map((h) => h.id || h.tag));
    }
  }, [activeSystem, withSeries]);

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
            <YAxis tick={{ fontSize: 10.5, fill: '#635C72' }} />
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
                        {scaleMode === 'index100' ? 'Base 100' : 'Menciones'}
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
                  {formatInt(h.total)} menc.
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
