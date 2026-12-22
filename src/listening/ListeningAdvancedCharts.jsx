import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { MapPin, Radar as RadarIcon, ShieldAlert, Sparkles } from 'lucide-react';
import { formatInt, formatReach } from './listeningUtils';

const SENTIMENT_COLORS = {
  positive: '#059669',
  neutral: '#64748B',
  negative: '#DC2626',
};

const SENTIMENT_LABELS_ES = {
  positive: 'Positivo',
  neutral: 'Neutral',
  negative: 'Negativo',
};

/**
 * 1) Radar de Huella Emocional (10 emociones etiquetadas en conversación abierta).
 */
export function EmotionRadarChart({ emotions, prevEmotions = null, prevCutLabel = '' }) {
  const [showPrev, setShowPrev] = useState(Boolean(prevEmotions?.items?.length));

  if (!emotions?.items?.length) return null;

  const prevMap = new Map((prevEmotions?.items || []).map((e) => [e.key, e]));
  const hasPrev = prevMap.size > 0;

  const radarData = emotions.items.map((item) => {
    const prevItem = prevMap.get(item.key);
    const prevPct = prevItem ? prevItem.pct : null;
    const deltaPp = prevPct !== null ? Number((item.pct - prevPct).toFixed(1)) : null;
    return {
      emotion: item.label.split(' (')[0],
      fullLabel: item.label,
      pct: item.pct,
      prevPct,
      deltaPp,
      count: item.count,
      polarity: item.polarity,
      note: item.note,
      positiveVal: item.polarity === 'positive' ? item.pct : 0,
      negativeVal: item.polarity === 'negative' ? item.pct : 0,
    };
  });

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RadarIcon className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Huella Emocional ({formatInt(emotions.totalTagged)} etiquetas)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
          {hasPrev && (
            <button
              type="button"
              onClick={() => setShowPrev((v) => !v)}
              className={`rounded-full px-2.5 py-0.5 transition ${
                showPrev
                  ? 'bg-[#682C7C] text-white'
                  : 'bg-white text-[#635C72] ring-1 ring-[#E5E0EB] hover:text-[#292035]'
              }`}
            >
              {showPrev ? `✓ Comparando vs ${prevCutLabel || 'previo'}` : `Comparar vs ${prevCutLabel || 'previo'}`}
            </button>
          )}
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
            +{emotions.positiveGroupPct}% positivas
          </span>
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700 ring-1 ring-rose-200">
            -{emotions.negativeGroupPct}% fricción
          </span>
        </div>
      </div>

      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
            <PolarGrid stroke="#D8D0E3" />
            <PolarAngleAxis
              dataKey="emotion"
              tick={{ fontSize: 10, fill: '#292035', fontWeight: 700 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 26]}
              tick={{ fontSize: 9, fill: '#635C72' }}
              tickFormatter={(v) => `${v}%`}
            />
            {hasPrev && showPrev && (
              <Radar
                name={`Corte anterior (${prevCutLabel || 'previo'})`}
                dataKey="prevPct"
                stroke="#94A3B8"
                strokeWidth={2}
                strokeDasharray="4 3"
                fill="#94A3B8"
                fillOpacity={0.14}
              />
            )}
            <Radar
              name="Corte actual"
              dataKey="pct"
              stroke="#682C7C"
              strokeWidth={2.2}
              fill="#008991"
              fillOpacity={0.28}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]?.payload;
                return (
                  <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-2.5 text-xs text-white shadow-xl backdrop-blur-md">
                    <div className="font-extrabold text-cyan-200">{p?.fullLabel}</div>
                    <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                      <div>
                        Actual: <strong>{p?.pct}%</strong> ({formatInt(p?.count)} menc.)
                      </div>
                      {hasPrev && p?.prevPct !== null && (
                        <div className="text-purple-200">
                          Corte {prevCutLabel}: <strong>{p?.prevPct}%</strong>{' '}
                          <span
                            className={
                              p?.deltaPp > 0
                                ? 'text-amber-300'
                                : p?.deltaPp < 0
                                ? 'text-cyan-300'
                                : 'text-slate-300'
                            }
                          >
                            ({p?.deltaPp > 0 ? `+${p?.deltaPp}` : p?.deltaPp} pp)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
        {emotions.items.slice(0, 4).map((em) => {
          const prevItem = prevMap.get(em.key);
          const delta = prevItem ? Number((em.pct - prevItem.pct).toFixed(1)) : null;
          return (
            <div
              key={em.key}
              className="flex items-center justify-between gap-1 rounded-lg border border-[#E5E0EB] bg-white px-2.5 py-1.5"
            >
              <span className="truncate font-bold text-[#292035]">{em.label.split(' (')[0]}</span>
              <span
                className={`shrink-0 font-extrabold tabular-nums ${
                  em.polarity === 'positive' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {em.pct}%
                {delta !== null && showPrev && (
                  <span className="ml-1 text-[9px] text-[#635C72]">
                    ({delta > 0 ? `+${delta}` : delta})
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 2) Matriz Canal × Polaridad (Barras 100% Apiladas Pos/Neu/Neg) + Participación Volumen vs Alcance.
 */
export function ChannelPolarityMatrixChart({ platforms = [] }) {
  if (!platforms.length) return null;

  const totalReachAll = platforms.reduce((s, p) => s + (p.reach || 0), 0) || 1;
  const chartRows = platforms.map((p) => {
    const pos = Number(p.positiveRatePct || 0);
    const neg = Number(p.negativeRatePct || 0);
    const neu = Math.max(0, Number((100 - pos - neg).toFixed(1)));
    const reachShare = Number((((p.reach || 0) / totalReachAll) * 100).toFixed(1));
    return {
      platform: p.platform,
      posPct: pos,
      neuPct: neu,
      negPct: neg,
      mentionsShare: p.sharePct,
      reachShare,
      mentions: p.mentions,
      reach: p.reach,
    };
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Composición de Tono por Plataforma (100%)
          </h3>
          <span className="text-[10px] font-bold text-[#635C72]">Positivo · Neutro · Negativo</span>
        </div>
        <div className="h-[245px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartRows} layout="vertical" margin={{ top: 4, right: 12, left: 10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#635C72' }} />
              <YAxis
                type="category"
                dataKey="platform"
                width={96}
                tick={{ fontSize: 11, fontWeight: 700, fill: '#292035' }}
              />
              <Tooltip formatter={(val, name) => [`${val}%`, name]} />
              <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 700 }} />
              <Bar dataKey="posPct" stackId="tone" name="Positivo %" fill="#059669" />
              <Bar dataKey="neuPct" stackId="tone" name="Neutral %" fill="#CBD5E1" />
              <Bar dataKey="negPct" stackId="tone" name="Negativo %" fill="#DC2626" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Eficiencia de Amplificación: % Menciones vs. % Alcance
          </h3>
          <span className="text-[10px] font-bold text-[#008991]">{formatReach(totalReachAll)} alcance total</span>
        </div>
        <div className="h-[245px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartRows} margin={{ top: 6, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
              <XAxis dataKey="platform" tick={{ fontSize: 10, fill: '#292035', fontWeight: 600 }} />
              <YAxis unit="%" tick={{ fontSize: 10, fill: '#635C72' }} />
              <Tooltip
                formatter={(val, name, props) => {
                  const row = props?.payload;
                  if (name.includes('Alcance')) return [`${val}% (${formatReach(row?.reach)})`, name];
                  return [`${val}% (${formatInt(row?.mentions)} menc.)`, name];
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 700 }} />
              <Bar dataKey="mentionsShare" name="% Menciones" fill="#682C7C" radius={[4, 4, 0, 0]} />
              <Bar dataKey="reachShare" name="% Alcance" fill="#008991" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

/**
 * 3) Cuadrante de Momentum Narrativo: Aceleración Quincenal (X) vs Saldo Neto (Y) vs Volumen (Z).
 */
export function NarrativeMomentumMatrixChart({
  narratives = [],
  prevNarratives = [],
  prevCutLabel = '',
  currentCutLabel = '',
  activeId = null,
  onHoverId,
}) {
  const [showTrails, setShowTrails] = useState(Boolean(prevNarratives?.length));
  const [internalHover, setInternalHover] = useState(null);

  if (!narratives.length) return null;

  const prevMap = new Map((prevNarratives || []).map((n) => [n.id, n]));
  const hasPrev = prevMap.size > 0;
  const focusedId = activeId || internalHover;

  const points = narratives.map((n) => {
    const prev = prevMap.get(n.id) || null;
    const netPp = Number(((n.posPct || 0) - (n.negPct || 0)).toFixed(1));
    const prevNetPp = prev
      ? prev.netPp !== undefined
        ? Number(prev.netPp)
        : Number(((prev.posPct || 0) - (prev.negPct || 0)).toFixed(1))
      : null;
    const deltaPct = Number(n.deltaPct || 0);
    const prevDeltaPct = prev ? Number(prev.deltaPct || 0) : null;
    return {
      id: n.id,
      name: n.name,
      deltaPct,
      netPp,
      prevDeltaPct,
      prevNetPp,
      momShift: prevDeltaPct !== null ? Number((deltaPct - prevDeltaPct).toFixed(1)) : null,
      netShift: prevNetPp !== null ? Number((netPp - prevNetPp).toFixed(1)) : null,
      total: n.total || 0,
      prevTotal: prev?.total ?? null,
      reach: n.reach || 0,
      q1: n.q1,
      q2: n.q2,
      fill: deltaPct > 2 ? '#F59E0B' : netPp < -10 ? '#DC2626' : '#008991',
    };
  });

  // Coordinate system for interactive vector-trail SVG canvas
  const W = 440;
  const H = 292;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xMin = -25;
  const xMax = 75;
  const yMin = -25;
  const yMax = 8;

  const toX = (x) => padL + ((Math.max(xMin, Math.min(xMax, x)) - xMin) / (xMax - xMin)) * plotW;
  const toY = (y) => padT + ((yMax - Math.max(yMin, Math.min(yMax, y))) / (yMax - yMin)) * plotH;

  const zeroX = toX(0);
  const zeroY = toY(0);
  const maxVol = Math.max(...points.map((p) => p.total || 1), 1);

  const hoveredPoint = points.find((p) => p.id === focusedId) || null;

  return (
    <div className="relative rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Matriz de Momentum: Aceleración Q1→Q2 vs. Saldo Neto
          </h3>
        </div>
        {hasPrev ? (
          <button
            type="button"
            onClick={() => setShowTrails((v) => !v)}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition ${
              showTrails
                ? 'bg-[#682C7C] text-white shadow-xs'
                : 'bg-white text-[#635C72] ring-1 ring-[#E5E0EB] hover:text-[#292035]'
            }`}
          >
            {showTrails ? `✓ Rastro ${prevCutLabel} → ${currentCutLabel}` : `Mostrar rastro vs ${prevCutLabel}`}
          </button>
        ) : (
          <span className="text-[10px] font-bold text-[#635C72]">Tamaño = volumen 30d</span>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-[#E5E0EB] bg-white">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[275px] w-full select-none">
          <defs>
            <marker id="trailArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#682C7C" />
            </marker>
          </defs>

          {/* Subtle Quadrant Tints */}
          <rect x={zeroX} y={padT} width={W - padR - zeroX} height={zeroY - padT} fill="#10B981" fillOpacity="0.05" />
          <rect x={zeroX} y={zeroY} width={W - padR - zeroX} height={H - padB - zeroY} fill="#F59E0B" fillOpacity="0.06" />
          <rect x={padL} y={zeroY} width={zeroX - padL} height={H - padB - zeroY} fill="#EF4444" fillOpacity="0.04" />
          <rect x={padL} y={padT} width={zeroX - padL} height={zeroY - padT} fill="#008991" fillOpacity="0.04" />

          {/* Grid lines */}
          {[-25, 0, 25, 50, 75].map((xv) => (
            <g key={`gx-${xv}`}>
              <line
                x1={toX(xv)}
                y1={padT}
                x2={toX(xv)}
                y2={H - padB}
                stroke={xv === 0 ? '#292035' : '#E5E0EB'}
                strokeOpacity={xv === 0 ? 0.35 : 0.85}
                strokeDasharray={xv === 0 ? '4 3' : '2 2'}
              />
              <text x={toX(xv)} y={H - 16} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#635C72">
                {xv > 0 ? `+${xv}%` : `${xv}%`}
              </text>
            </g>
          ))}
          {[-24, -16, -8, 0, 6].map((yv) => (
            <g key={`gy-${yv}`}>
              <line
                x1={padL}
                y1={toY(yv)}
                x2={W - padR}
                y2={toY(yv)}
                stroke={yv === 0 ? '#292035' : '#E5E0EB'}
                strokeOpacity={yv === 0 ? 0.35 : 0.85}
                strokeDasharray={yv === 0 ? '4 3' : '2 2'}
              />
              <text x={padL - 6} y={toY(yv) + 3} textAnchor="end" fontSize="9.5" fontWeight="600" fill="#635C72">
                {yv > 0 ? `+${yv}` : `${yv}`} pp
              </text>
            </g>
          ))}

          {/* Quadrant Corner Labels */}
          <text x={W - padR - 4} y={padT + 11} textAnchor="end" fontSize="8" fontWeight="800" fill="#059669" opacity="0.75">
            EXPANSIÓN POSITIVA
          </text>
          <text x={W - padR - 4} y={H - padB - 5} textAnchor="end" fontSize="8" fontWeight="800" fill="#B45309" opacity="0.75">
            FRICCIÓN EN EXPANSIÓN
          </text>
          <text x={padL + 4} y={H - padB - 5} textAnchor="start" fontSize="8" fontWeight="800" fill="#B91C1C" opacity="0.65">
            FRICCIÓN LATENTE
          </text>

          {/* Vector Trails (Previous Cut -> Current Cut) */}
          {hasPrev &&
            showTrails &&
            points.map((p) => {
              if (p.prevDeltaPct === null || p.prevNetPp === null) return null;
              const x1 = toX(p.prevDeltaPct);
              const y1 = toY(p.prevNetPp);
              const x2 = toX(p.deltaPct);
              const y2 = toY(p.netPp);
              const dist = Math.hypot(x2 - x1, y2 - y1);
              const r = 10 + Math.sqrt(p.total / maxVol) * 11;
              const isFocus = !focusedId || focusedId === p.id;
              return (
                <g key={`trail-${p.id}`} opacity={isFocus ? 1 : 0.2}>
                  {/* Ghost bubble from previous cut */}
                  <circle
                    cx={x1}
                    cy={y1}
                    r={Math.max(6, r * 0.68)}
                    fill={p.fill}
                    fillOpacity="0.16"
                    stroke={p.fill}
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                  />
                  {dist > 6 && (
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2 - ((x2 - x1) / dist) * (r + 3)}
                      y2={y2 - ((y2 - y1) / dist) * (r + 3)}
                      stroke="#682C7C"
                      strokeWidth={focusedId === p.id ? 2.4 : 1.5}
                      strokeDasharray="4 3"
                      markerEnd="url(#trailArrow)"
                      className={focusedId === p.id ? 'cluster-beam-flow' : ''}
                    />
                  )}
                </g>
              );
            })}

          {/* Current Bubbles */}
          {points.map((p) => {
            const cx = toX(p.deltaPct);
            const cy = toY(p.netPp);
            const r = 10 + Math.sqrt(p.total / maxVol) * 11;
            const isActive = focusedId === p.id;
            const dimmed = focusedId && !isActive;

            return (
              <g
                key={p.id}
                onMouseEnter={() => {
                  setInternalHover(p.id);
                  if (onHoverId) onHoverId(p.id);
                }}
                onMouseLeave={() => {
                  setInternalHover(null);
                  if (onHoverId) onHoverId(null);
                }}
                className="cursor-pointer transition-opacity duration-200"
                opacity={dimmed ? 0.28 : 1}
              >
                {isActive && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r + 5}
                    fill="none"
                    stroke={p.fill}
                    strokeWidth="2"
                    className="cluster-pulse-ring"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={p.fill}
                  fillOpacity={isActive ? 0.98 : 0.86}
                  stroke="#FFFFFF"
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
                <text
                  x={cx}
                  y={cy + 3.5}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="900"
                  fill="#FFFFFF"
                >
                  {p.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Glassmorphism Comparison Tooltip */}
        {hoveredPoint && (
          <div className="pointer-events-none absolute right-3 top-3 z-10 w-[235px] rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-2xl backdrop-blur-md">
            <div className="font-extrabold text-cyan-200">
              {hoveredPoint.id} · {hoveredPoint.name}
            </div>
            <div className="mt-1.5 space-y-1 text-[11px] tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-purple-200">Aceleración Q1→Q2:</span>
                <strong>
                  {hoveredPoint.prevDeltaPct !== null && showTrails
                    ? `${hoveredPoint.prevDeltaPct > 0 ? '+' : ''}${hoveredPoint.prevDeltaPct}% → `
                    : ''}
                  {hoveredPoint.deltaPct > 0 ? `+${hoveredPoint.deltaPct}%` : `${hoveredPoint.deltaPct}%`}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200">Saldo Neto:</span>
                <strong className={hoveredPoint.netPp < 0 ? 'text-rose-300' : 'text-emerald-300'}>
                  {hoveredPoint.prevNetPp !== null && showTrails
                    ? `${hoveredPoint.prevNetPp > 0 ? '+' : ''}${hoveredPoint.prevNetPp} → `
                    : ''}
                  {hoveredPoint.netPp > 0 ? `+${hoveredPoint.netPp}` : hoveredPoint.netPp} pp
                </strong>
              </div>
              <div className="flex items-center justify-between border-t border-white/15 pt-1">
                <span className="text-purple-200">Volumen 30d:</span>
                <span>
                  <strong>{formatInt(hoveredPoint.total)}</strong> ({hoveredPoint.q1}→{hoveredPoint.q2})
                </span>
              </div>
              <div className="flex items-center justify-between text-cyan-300">
                <span>Alcance:</span>
                <strong>{formatReach(hoveredPoint.reach)}</strong>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-[#635C72]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> En expansión (Q2 &gt; Q1)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Fricción alta (&lt;-10 pp)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#008991]" /> Estable / Técnica
          </span>
        </div>
        {hasPrev && showTrails && (
          <span className="text-[#682C7C]">Círculo punteado = {prevCutLabel} · Flecha = dirección de cambio</span>
        )}
      </div>
    </div>
  );
}

/**
 * 4) Mapa de Influencia de Autores Reales (50 autores): Influence Score (X) vs Escala Log Seguidores (Y).
 */
export function AuthorInfluenceScatterChart({ authors = [] }) {
  const [sentimentFilter, setSentimentFilter] = useState('all');

  const plotted = useMemo(() => {
    return (authors || [])
      .filter((a) => sentimentFilter === 'all' || a.sentiment === sentimentFilter)
      .map((a) => ({
        ...a,
        logFollowers: Number(Math.log10(Math.max(1, a.followers || 1)).toFixed(2)),
        fill: SENTIMENT_COLORS[a.sentiment] || SENTIMENT_COLORS.neutral,
      }));
  }, [authors, sentimentFilter]);

  if (!authors?.length) return null;

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Dispersión de Autores: Autoridad vs. Seguidores (Escala Log)
          </h3>
        </div>
        <div className="inline-flex rounded-full bg-white p-0.5 ring-1 ring-[#E5E0EB]">
          {[
            { id: 'all', label: `Todos (${authors.length})` },
            { id: 'negative', label: 'Críticos' },
            { id: 'neutral', label: 'Neutrales' },
            { id: 'positive', label: 'Positivos' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSentimentFilter(opt.id)}
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                sentimentFilter === opt.id
                  ? 'bg-[#682C7C] text-white'
                  : 'text-[#635C72] hover:text-[#292035]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
            <XAxis
              type="number"
              dataKey="influenceScore"
              name="Influence Score"
              domain={[0, 10.5]}
              ticks={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
              tick={{ fontSize: 10, fill: '#635C72' }}
            />
            <YAxis
              type="number"
              dataKey="logFollowers"
              name="Seguidores"
              domain={[0, 7]}
              ticks={[1, 2, 3, 4, 5, 6, 7]}
              tickFormatter={(v) => {
                if (v <= 1) return '10';
                if (v === 2) return '100';
                if (v === 3) return '1k';
                if (v === 4) return '10k';
                if (v === 5) return '100k';
                if (v === 6) return '1M';
                return '10M';
              }}
              tick={{ fontSize: 10, fill: '#635C72' }}
            />
            <ReferenceLine y={3} stroke="#DC2626" strokeDasharray="4 4" strokeOpacity={0.55} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0]?.payload;
                return (
                  <div className="max-w-[250px] rounded-xl border border-[#E5E0EB] bg-white p-2.5 text-xs shadow-md">
                    <div className="font-extrabold text-[#292035]">{d.name}</div>
                    <div className="text-[10px] font-bold text-[#682C7C]">{d.tier}</div>
                    <div className="mt-1 space-y-0.5 text-[11px] text-[#635C72]">
                      <div>
                        Canal: <strong className="uppercase text-[#292035]">{d.source}</strong> ·{' '}
                        <span
                          className="font-bold"
                          style={{ color: SENTIMENT_COLORS[d.sentiment] || '#64748B' }}
                        >
                          {SENTIMENT_LABELS_ES[d.sentiment] || d.sentiment}
                        </span>
                      </div>
                      <div>
                        Seguidores: <strong className="text-[#292035]">{formatInt(d.followers)}</strong> · Score:{' '}
                        <strong>{d.influenceScore}/10</strong>
                      </div>
                      <div>Fecha: {d.date}</div>
                    </div>
                  </div>
                );
              }}
            />
            <Scatter data={plotted} name="Autores">
              {plotted.map((entry, idx) => (
                <Cell
                  key={`${entry.name}-${idx}`}
                  fill={entry.fill}
                  fillOpacity={0.85}
                  stroke="#FFFFFF"
                  strokeWidth={1}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-1.5 text-[10px] text-[#635C72]">
        La línea punteada roja marca el umbral de <strong>1.000 seguidores</strong>: por debajo se concentra la hostilidad en X (<strong>91,7%</strong> negativa en cuentas micro); arriba operan medios masivos (neutralidad informativa).
      </p>
    </div>
  );
}

/**
 * 5) Mapa Geo-Esquemático Interactivo del Corredor MetroRiel (20,5 km) y 4 Ejes Metropolitanos.
 */
const CORRIDOR_GEO_META = [
  {
    matchKey: 'Mixco',
    shortLabel: 'Mixco · Calz. Roosevelt',
    badge: 'Oeste · CINTRA',
    cx: 82,
    cy: 122,
    r: 22,
    color: '#008991',
  },
  {
    matchKey: 'Eje Central',
    shortLabel: 'Eje Central MetroRiel (20,5 km)',
    badge: 'Centra Norte ↔ Centra Sur',
    cx: 215,
    cy: 132,
    r: 25,
    color: '#682C7C',
  },
  {
    matchKey: 'Villa Nueva',
    shortLabel: 'Villa Nueva · Aguilar Batres',
    badge: 'Sur · Ruta al Pacífico',
    cx: 152,
    cy: 228,
    r: 21,
    color: '#DC2626',
  },
  {
    matchKey: 'Santa Catarina Pinula',
    shortLabel: 'Santa Catarina Pinula · CA-1 Oriente',
    badge: 'Sureste · Petapa',
    cx: 342,
    cy: 196,
    r: 20,
    color: '#F59E0B',
  },
];

export function MetroCorridorGeoMap({ corridors = [], selectedIdx = null, onSelect }) {
  if (!corridors.length) return null;

  const enriched = CORRIDOR_GEO_META.map((geo, idx) => {
    const dataItem =
      corridors.find((c) => c.corridor.includes(geo.matchKey)) || corridors[idx] || {};
    return { ...geo, idx, data: dataItem };
  });

  const activeItem =
    selectedIdx !== null && enriched[selectedIdx] ? enriched[selectedIdx] : enriched[1];

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-[#682C7C]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Mapa Esquemático de Corredores · Área Metropolitana GT
          </span>
        </div>
        <span className="text-[10px] font-semibold text-[#635C72]">
          Clic en un nodo para inspeccionar
        </span>
      </div>

      <svg
        viewBox="0 0 430 275"
        role="img"
        aria-label="Mapa esquemático de corredores de conversación alrededor del trazado MetroRiel en Guatemala"
        className="w-full rounded-xl border border-[#E5E0EB] bg-gradient-to-br from-white via-[#F9F8FC] to-[#F1EEF6]"
      >
        {/* Grid urbano sutil */}
        <defs>
          <pattern id="gtGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E5E0EB" strokeWidth="0.6" strokeOpacity="0.6" />
          </pattern>
        </defs>
        <rect width="430" height="275" fill="url(#gtGrid)" />

        {/* Silueta esquemática del valle metropolitano */}
        <path
          d="M 55 45 L 250 28 L 368 78 L 392 215 L 270 258 L 110 254 L 40 165 Z"
          fill="#682C7C"
          fillOpacity="0.035"
          stroke="#CBD5E1"
          strokeDasharray="4 4"
          strokeWidth="1.2"
        />

        {/* Conexiones viales hacia el eje ferroviario */}
        <line x1="82" y1="122" x2="215" y2="132" stroke="#008991" strokeWidth="2.5" strokeDasharray="5 3" strokeOpacity="0.7" />
        <line x1="342" y1="196" x2="215" y2="132" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 3" strokeOpacity="0.75" />
        <line x1="152" y1="228" x2="188" y2="195" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="5 3" strokeOpacity="0.7" />

        {/* Trazo ferroviario MetroRiel 20,5 km Centra Norte -> Calle Martí -> Atanasio/Pamplona -> Centra Sur */}
        <path
          d="M 245 48 L 228 92 L 215 132 L 200 172 L 184 205"
          fill="none"
          stroke="#682C7C"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 245 48 L 228 92 L 215 132 L 200 172 L 184 205"
          fill="none"
          stroke="#F2BB39"
          strokeWidth="1.8"
          strokeDasharray="6 4"
          strokeLinecap="round"
        />

        {/* Extremos Centra Norte y Centra Sur */}
        <circle cx="245" cy="48" r="5" fill="#682C7C" />
        <text x="255" y="47" fontSize="9.5" fontWeight="700" fill="#292035">
          Centra Norte (Z.17/18)
        </text>
        <text x="255" y="58" fontSize="8" fill="#635C72">
          Calle Martí · Extremo Norte
        </text>

        <circle cx="184" cy="205" r="5" fill="#682C7C" />
        <text x="193" y="210" fontSize="9" fontWeight="700" fill="#292035">
          Centra Sur (Z.12)
        </text>

        {/* Etiqueta trazo */}
        <rect x="234" y="96" width="114" height="19" rx="9" fill="#682C7C" fillOpacity="0.12" />
        <text x="242" y="109" fontSize="8.5" fontWeight="800" fill="#682C7C">
          Trazado 20,5 km · 60% cat.
        </text>

        {/* Nodos interactivos por corredor */}
        {enriched.map((node) => {
          const isSelected = activeItem.idx === node.idx;
          return (
            <g
              key={node.matchKey}
              onClick={() => onSelect && onSelect(node.idx)}
              className="cursor-pointer"
            >
              {isSelected && (
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.r + 7}
                  fill="none"
                  stroke={node.color}
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.r}
                fill={node.color}
                fillOpacity={isSelected ? 0.95 : 0.78}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text
                x={node.cx}
                y={node.cy + 3}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill="#FFFFFF"
              >
                {node.data.mentions ?? 0}
              </text>
              <text
                x={node.cx}
                y={node.cy + node.r + 13}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fill="#292035"
              >
                {node.shortLabel}
              </text>
            </g>
          );
        })}
      </svg>

      {activeItem?.data && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E0EB] bg-white px-3 py-2 text-xs">
          <div>
            <span className="font-extrabold text-[#682C7C]">{activeItem.data.corridor}</span>
            <span className="ml-2 text-[10px] font-bold text-[#008991]">{activeItem.badge}</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-bold tabular-nums">
            <span>{formatInt(activeItem.data.mentions)} menc.</span>
            <span className="text-[#008991]">{formatReach(activeItem.data.reach)} alc.</span>
            <span className="text-emerald-700">+{activeItem.data.positive}</span>
            <span className="text-rose-700">-{activeItem.data.negative}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 6) Divergencia de Sentimiento y Alcance por Cluster / Hashtag Activo.
 */
export function HashtagSentimentDivergenceChart({ hashtags = [] }) {
  if (!hashtags.length) return null;

  const rows = hashtags.map((h) => ({
    tag: h.tag,
    positive: h.positive || 0,
    negative: -(h.negative || 0),
    total: h.total || 0,
    narrative: h.narrative,
  }));

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#292035]">
            Balance Polaridad en Clústeres y Términos Clave (Positivo vs. Negativo)
          </h3>
          <p className="text-xs text-[#635C72]">
            Comparativa directa de menciones positivas (verde) frente a negativas (rojo) dentro de cada bloque booleano.
          </p>
        </div>
        <span className="rounded-full bg-[#682C7C]/10 px-2.5 py-1 text-[11px] font-bold text-[#682C7C]">
          5 clústeres reales
        </span>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
            <XAxis type="number" tick={{ fontSize: 10, fill: '#635C72' }} />
            <YAxis
              type="category"
              dataKey="tag"
              width={165}
              tick={{ fontSize: 10.5, fontWeight: 700, fill: '#292035' }}
            />
            <ReferenceLine x={0} stroke="#292035" strokeOpacity={0.35} />
            <Tooltip
              formatter={(val, name) => [formatInt(Math.abs(val)), name]}
            />
            <Bar dataKey="negative" name="Menciones negativas" fill="#DC2626" radius={[4, 0, 0, 4]} />
            <Bar dataKey="positive" name="Menciones positivas" fill="#059669" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
