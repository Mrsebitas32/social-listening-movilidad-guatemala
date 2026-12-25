import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExternalLink,
  MapPin,
  Radar as RadarIcon,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { formatInt, formatReach } from './listeningUtils';
import {
  getChannelColor,
  getEmotionFace,
  SocialChannelIcon,
  SYSTEM_META,
} from './socialBrandMeta';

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

/**
 * 1) Radar de Huella Emocional con CARAS EXPRESIVAS y sensible al filtro de proyecto (Todos / AM / TM / MR).
 */
export function EmotionRadarChart({
  emotions,
  prevEmotions = null,
  prevCutLabel = '',
  systemCode = 'ALL',
}) {
  const [showPrev, setShowPrev] = useState(Boolean(prevEmotions?.items?.length));

  if (!emotions?.items?.length) return null;

  const sysMeta = SYSTEM_META[systemCode] || SYSTEM_META.ALL;
  const prevMap = new Map((prevEmotions?.items || []).map((e) => [e.key, e]));
  const hasPrev = systemCode === 'ALL' && prevMap.size > 0;

  const maxPct = Math.max(
    ...emotions.items.map((i) => i.pct || 0),
    ...(hasPrev ? prevEmotions.items.map((i) => i.pct || 0) : [0]),
    25
  );
  const domainMax = Math.ceil((maxPct + 4) / 5) * 5;

  const radarData = emotions.items.map((item) => {
    const face = getEmotionFace(item.key, item.label);
    const prevItem = prevMap.get(item.key);
    const prevPct = prevItem ? prevItem.pct : null;
    const delta = prevPct !== null ? Number((item.pct - prevPct).toFixed(1)) : null;
    return {
      key: item.key,
      emotionAxis: `${face.emoji} ${face.label}`,
      shortLabel: face.label,
      emoji: face.emoji,
      pct: item.pct,
      prevPct,
      delta,
      count: item.count,
      polarity: item.polarity || face.polarity,
    };
  });

  const accentStroke = systemCode === 'ALL' ? '#682C7C' : sysMeta.color;
  const accentFill = systemCode === 'ALL' ? '#008991' : sysMeta.color;

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RadarIcon className="h-4 w-4" style={{ color: accentStroke }} />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Huella Emocional · {sysMeta.short} ({formatInt(emotions.totalTagged)} menc.)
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
              {showPrev ? `✓ vs ${prevCutLabel}` : `Comparar vs ${prevCutLabel}`}
            </button>
          )}
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
            😄 {emotions.positiveGroupPct}% positivas
          </span>
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700 ring-1 ring-rose-200">
            😠 {emotions.negativeGroupPct}% fricción
          </span>
        </div>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="68%" data={radarData}>
            <PolarGrid stroke="#D8D0E3" />
            <PolarAngleAxis
              dataKey="emotionAxis"
              tick={{ fontSize: 10.5, fill: '#292035', fontWeight: 700 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, domainMax]}
              tick={{ fontSize: 9, fill: '#635C72' }}
              tickFormatter={(v) => `${v}%`}
            />
            {hasPrev && showPrev && (
              <Radar
                name={`Corte ${prevCutLabel}`}
                dataKey="prevPct"
                stroke="#94A3B8"
                strokeWidth={2}
                strokeDasharray="4 3"
                fill="#94A3B8"
                fillOpacity={0.14}
              />
            )}
            <Radar
              name={sysMeta.short}
              dataKey="pct"
              stroke={accentStroke}
              strokeWidth={2.4}
              fill={accentFill}
              fillOpacity={0.28}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]?.payload;
                return (
                  <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                    <div className="flex items-center gap-1.5 font-extrabold text-cyan-200">
                      <span className="text-base">{p?.emoji}</span>
                      <span>{p?.shortLabel}</span>
                    </div>
                    <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                      <div>
                        Participación: <strong>{p?.pct}%</strong> ({formatInt(p?.count)} menciones)
                      </div>
                      <div className={p?.polarity === 'positive' ? 'text-emerald-300' : 'text-rose-300'}>
                        {p?.polarity === 'positive' ? 'Emoción favorable' : 'Emoción de fricción / crítica'}
                      </div>
                      {hasPrev && p?.prevPct !== null && (
                        <div className="border-t border-white/15 pt-1 text-purple-200">
                          Antes ({prevCutLabel}): <strong>{p?.prevPct}%</strong>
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

      {/* Top 4 Emotions with Expressive Faces */}
      <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
        {radarData.slice(0, 4).map((em) => (
          <div
            key={em.key}
            className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E0EB] bg-white px-2.5 py-2"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="text-base leading-none">{em.emoji}</span>
              <span className="truncate font-bold text-[#292035]">{em.shortLabel}</span>
            </div>
            <span
              className={`shrink-0 font-extrabold tabular-nums ${
                em.polarity === 'positive' ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {em.pct}%
            </span>
          </div>
        ))}
      </div>

      {emotions.analyticalNote && (
        <p className="mt-2.5 rounded-xl bg-white/90 px-3 py-2 text-[11px] leading-relaxed text-[#635C72] ring-1 ring-[#E5E0EB]">
          <strong className="text-[#292035]">Lectura emocional:</strong> {emotions.analyticalNote}
        </p>
      )}
    </div>
  );
}

/**
 * 2) Redes Sociales por Proyecto (con iconos reales + color único por red social + comparación por AM / TM / MR).
 */
export function ChannelPolarityMatrixChart({
  platforms = [],
  systemCode = 'ALL',
  systemProfile = null,
}) {
  if (!platforms.length) return null;

  const sysMeta = SYSTEM_META[systemCode] || SYSTEM_META.ALL;
  const totalReachAll = platforms.reduce((s, p) => s + (p.reach || 0), 0) || 1;

  // Build normalized rows for ALL view
  const allRows = platforms.map((p) => {
    const label = p.platform === 'News' ? 'Noticias' : p.platform;
    const pos = Number(p.positiveRatePct || 0);
    const neg = Number(p.negativeRatePct || 0);
    const neu = Math.max(0, Number((100 - pos - neg).toFixed(1)));
    const reachShare = Number((((p.reach || 0) / totalReachAll) * 100).toFixed(1));
    return {
      platform: label,
      posPct: pos,
      neuPct: neu,
      negPct: neg,
      mentionsShare: p.sharePct,
      reachShare,
      mentions: p.mentions,
      reach: p.reach,
      color: getChannelColor(label),
    };
  });

  // When filtered to AM, TM, or MR: compare project's real social network distribution vs general average!
  if (systemCode !== 'ALL' && systemProfile?.sources?.length) {
    const avgByPlat = new Map(allRows.map((r) => [r.platform, r.mentionsShare]));
    const sysSources = systemProfile.sources.map((s) => ({
      platform: s.platform,
      mentions: s.mentions,
      sharePct: s.sharePct,
      generalAvgPct: avgByPlat.get(s.platform) ?? 0,
      color: getChannelColor(s.platform),
    }));

    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Where this project's conversation lives (with social icons + unique brand colors) */}
        <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/55 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
                Dónde se habla de {sysMeta.short}
              </h3>
              <p className="text-[11px] text-[#635C72]">
                Participación real por red social (cada red con su color e ícono)
              </p>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
              style={{ backgroundColor: sysMeta.color }}
            >
              {formatInt(systemProfile.mentions)} menciones
            </span>
          </div>

          <div className="space-y-2.5">
            {sysSources.map((row) => (
              <div key={row.platform} className="rounded-xl border border-[#E5E0EB] bg-white px-3 py-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-extrabold text-[#292035]">
                    <SocialChannelIcon platform={row.platform} className="h-4 w-4 shrink-0" />
                    <span>{row.platform}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-bold text-[#635C72]">{formatInt(row.mentions)} menc.</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white"
                      style={{ backgroundColor: row.color }}
                    >
                      {row.sharePct}%
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${row.sharePct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Project channel weight vs General Mobility Average */}
        <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/55 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
                Comparativa por Red: {sysMeta.code} vs. Promedio Movilidad
              </h3>
              <p className="text-[11px] text-[#635C72]">
                Color de red = peso en {sysMeta.name} · Barra gris = promedio general de movilidad
              </p>
            </div>
          </div>

          <div className="h-[275px] w-full rounded-xl border border-[#E5E0EB] bg-white p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sysSources.slice(0, 6)} margin={{ top: 10, right: 12, left: -6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" vertical={false} />
                <XAxis dataKey="platform" tick={{ fontSize: 10, fill: '#292035', fontWeight: 700 }} />
                <YAxis unit="%" tick={{ fontSize: 10, fill: '#635C72' }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const r = payload[0].payload;
                    const diff = Number((r.sharePct - r.generalAvgPct).toFixed(1));
                    return (
                      <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                        <div className="font-extrabold text-cyan-200">{r.platform}</div>
                        <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                          <div>
                            En {sysMeta.name}: <strong>{r.sharePct}%</strong> ({formatInt(r.mentions)} menc.)
                          </div>
                          <div className="text-slate-300">
                            Promedio Movilidad: <strong>{r.generalAvgPct}%</strong>
                          </div>
                          <div className={diff >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                            {diff >= 0 ? `+${diff} pts sobre el promedio` : `${diff} pts debajo del promedio`}
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="generalAvgPct" name="Promedio Movilidad" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sharePct" name={`% en ${sysMeta.code}`} radius={[4, 4, 0, 0]}>
                  {sysSources.slice(0, 6).map((entry) => (
                    <Cell key={entry.platform} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  // Default ALL view: 100% Tone by Network (with icons!) + Amplification Efficiency with UNIQUE BRAND COLOR per network!
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Left: Tone Composition per Network with Real Social Icons */}
      <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/55 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
              Tono por Red Social (100% de menciones)
            </h3>
            <p className="text-[11px] text-[#635C72]">
              Proporción de apoyo (verde), informativo (gris) y crítica (rojo) en cada canal
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Positivo
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-slate-300" /> Neutro
            </span>
            <span className="inline-flex items-center gap-1 text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Negativo
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {allRows.map((row) => (
            <div
              key={row.platform}
              className="rounded-xl border border-[#E5E0EB] bg-white px-3 py-2 transition hover:border-[#682C7C]/40"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-extrabold text-[#292035]">
                  <SocialChannelIcon platform={row.platform} className="h-4 w-4 shrink-0" />
                  <span>{row.platform}</span>
                  <span className="text-[10px] font-semibold text-[#635C72]">
                    ({formatInt(row.mentions)})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-extrabold tabular-nums">
                  <span className="text-emerald-700">+{row.posPct}%</span>
                  <span className="text-slate-400">{row.neuPct}%</span>
                  <span className="text-rose-700">−{row.negPct}%</span>
                </div>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div style={{ width: `${row.posPct}%` }} className="bg-emerald-500" title={`Positivo: ${row.posPct}%`} />
                <div style={{ width: `${row.neuPct}%` }} className="bg-slate-300" title={`Neutro: ${row.neuPct}%`} />
                <div style={{ width: `${row.negPct}%` }} className="bg-rose-500" title={`Negativo: ${row.negPct}%`} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Amplification Efficiency with DISTINCT COLOR PER SOCIAL NETWORK */}
      <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/55 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
              Eficiencia de Amplificación por Red (% Menciones vs. % Alcance)
            </h3>
            <p className="text-[11px] text-[#635C72]">
              Barra suave = % menciones · Barra intensa = % alcance (un color único por red)
            </p>
          </div>
          <span className="rounded-full bg-[#008991]/10 px-2.5 py-0.5 text-[10px] font-extrabold text-[#008991]">
            {formatReach(totalReachAll)} alcance total
          </span>
        </div>

        <div className="h-[260px] w-full rounded-xl border border-[#E5E0EB] bg-white p-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={allRows} margin={{ top: 10, right: 12, left: -8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" vertical={false} />
              <XAxis dataKey="platform" tick={{ fontSize: 9.5, fill: '#292035', fontWeight: 700 }} />
              <YAxis unit="%" tick={{ fontSize: 10, fill: '#635C72' }} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const r = payload[0].payload;
                  const ratio = r.mentionsShare > 0 ? (r.reachShare / r.mentionsShare).toFixed(1) : '—';
                  return (
                    <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                      <div className="flex items-center gap-1.5 font-extrabold text-cyan-200">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                        <span>{r.platform}</span>
                      </div>
                      <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                        <div>
                          Menciones: <strong>{r.mentionsShare}%</strong> ({formatInt(r.mentions)})
                        </div>
                        <div className="text-cyan-300">
                          Alcance: <strong>{r.reachShare}%</strong> ({formatReach(r.reach)})
                        </div>
                        <div className="border-t border-white/15 pt-1 text-[10px] text-purple-200">
                          Poder amplificador: <strong>{ratio}×</strong> (alcance frente a volumen)
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="mentionsShare" name="% Menciones" radius={[4, 4, 0, 0]}>
                {allRows.map((entry) => (
                  <Cell key={`m-${entry.platform}`} fill={entry.color} fillOpacity={0.35} />
                ))}
              </Bar>
              <Bar dataKey="reachShare" name="% Alcance" radius={[4, 4, 0, 0]}>
                {allRows.map((entry) => (
                  <Cell key={`r-${entry.platform}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Network Color Legend with Icons */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {allRows.map((r) => (
            <span
              key={r.platform}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E0EB] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#292035]"
            >
              <SocialChannelIcon platform={r.platform} className="h-3 w-3" />
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
              {r.platform}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * 3) Cuadrante de Momentum Narrativo SIN códigos T1..T6 (nombres reales en cada burbuja + vector de evolución).
 */
export function NarrativeMomentumMatrixChart({
  narratives = [],
  prevNarratives = [],
  prevCutLabel = '',
  currentCutLabel = '',
  periodLabel = '30d',
  activeId = null,
  onHoverId,
}) {
  const [showTrails, setShowTrails] = useState(Boolean(prevNarratives?.length));
  const [internalHover, setInternalHover] = useState(null);

  if (!narratives.length) return null;

  const prevMap = new Map((prevNarratives || []).map((n) => [n.id, n]));
  const hasPrev = narratives.some((n) => prevMap.has(n.id));
  const focusedId = activeId || internalHover;

  const points = narratives.map((n) => {
    const prev = prevMap.get(n.id) || null;
    const netPts = Number(((n.posPct || 0) - (n.negPct || 0)).toFixed(1));
    const prevNetPts = prev
      ? prev.netPp !== undefined
        ? Number(prev.netPp)
        : Number(((prev.posPct || 0) - (prev.negPct || 0)).toFixed(1))
      : null;
    const deltaPct = Number(n.deltaPct || 0);
    const prevDeltaPct = prev ? Number(prev.deltaPct || 0) : null;
    const shortLabel = n.shortName || n.name.split(' ').slice(0, 2).join(' ');
    return {
      id: n.id,
      shortLabel,
      name: n.name,
      deltaPct,
      netPts,
      prevDeltaPct,
      prevNetPts,
      total: n.total || 0,
      reach: n.reach || 0,
      q1: n.q1,
      q2: n.q2,
      posPct: n.posPct,
      negPct: n.negPct,
      fill: deltaPct > 5 ? '#F59E0B' : netPts < -10 ? '#DC2626' : '#008991',
    };
  });

  // Dynamic clean bounds so AM/TM topics with >75% growth also plot cleanly inside canvas!
  const allX = [
    ...points.map((p) => p.deltaPct),
    ...(hasPrev && showTrails ? points.map((p) => p.prevDeltaPct ?? 0) : []),
    -20,
    50,
  ];
  const allY = [
    ...points.map((p) => p.netPts),
    ...(hasPrev && showTrails ? points.map((p) => p.prevNetPts ?? 0) : []),
    -24,
    12,
  ];
  const xMin = Math.min(-25, Math.floor(Math.min(...allX) / 10) * 10 - 10);
  const xMax = Math.max(65, Math.ceil(Math.max(...allX) / 10) * 10 + 15);
  const yMin = Math.min(-25, Math.floor(Math.min(...allY) / 5) * 5 - 4);
  const yMax = Math.max(10, Math.ceil(Math.max(...allY) / 5) * 5 + 4);

  const W = 450;
  const H = 300;
  const padL = 46;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (x) => padL + ((x - xMin) / Math.max(xMax - xMin, 1)) * plotW;
  const toY = (y) => padT + ((yMax - y) / Math.max(yMax - yMin, 1)) * plotH;

  const zeroX = toX(0);
  const zeroY = toY(0);
  const maxVol = Math.max(...points.map((p) => p.total || 1), 1);

  const hoveredPoint = points.find((p) => p.id === focusedId) || null;
  const xTicks = [xMin, 0, Math.round(xMax / 2), xMax];
  const yTicks = [yMin, Math.round(yMin / 2), 0, yMax];

  return (
    <div className="relative rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Mapa de Temas: Crecimiento Reciente vs. Tono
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
            {showTrails ? `✓ Evolución ${prevCutLabel} → ${currentCutLabel}` : `Ver evolución vs ${prevCutLabel}`}
          </button>
        ) : (
          <span className="text-[10px] font-bold text-[#635C72]">Tamaño = menciones ({periodLabel})</span>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-[#E5E0EB] bg-white">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[285px] w-full select-none">
          <defs>
            <marker id="trailArrow2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#682C7C" />
            </marker>
          </defs>

          {/* Subtle Quadrant Tints */}
          <rect x={zeroX} y={padT} width={Math.max(0, W - padR - zeroX)} height={Math.max(0, zeroY - padT)} fill="#10B981" fillOpacity="0.06" />
          <rect x={zeroX} y={zeroY} width={Math.max(0, W - padR - zeroX)} height={Math.max(0, H - padB - zeroY)} fill="#F59E0B" fillOpacity="0.06" />
          <rect x={padL} y={zeroY} width={Math.max(0, zeroX - padL)} height={Math.max(0, H - padB - zeroY)} fill="#EF4444" fillOpacity="0.04" />
          <rect x={padL} y={padT} width={Math.max(0, zeroX - padL)} height={Math.max(0, zeroY - padT)} fill="#008991" fillOpacity="0.04" />

          {/* Grid lines */}
          {xTicks.map((xv, i) => (
            <g key={`gx-${i}`}>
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
          {yTicks.map((yv, i) => (
            <g key={`gy-${i}`}>
              <line
                x1={padL}
                y1={toY(yv)}
                x2={W - padR}
                y2={toY(yv)}
                stroke={yv === 0 ? '#292035' : '#E5E0EB'}
                strokeOpacity={yv === 0 ? 0.35 : 0.85}
                strokeDasharray={yv === 0 ? '4 3' : '2 2'}
              />
              <text x={padL - 6} y={toY(yv) + 3} textAnchor="end" fontSize="9" fontWeight="600" fill="#635C72">
                {yv > 0 ? `+${yv}` : `${yv}`}
              </text>
            </g>
          ))}

          {/* Plain Quadrant Labels */}
          <text x={W - padR - 4} y={padT + 11} textAnchor="end" fontSize="8" fontWeight="800" fill="#059669" opacity="0.8">
            CRECE CON APOYO
          </text>
          <text x={W - padR - 4} y={H - padB - 5} textAnchor="end" fontSize="8" fontWeight="800" fill="#B45309" opacity="0.8">
            CRECE CON CRÍTICA
          </text>
          <text x={padL + 4} y={H - padB - 5} textAnchor="start" fontSize="8" fontWeight="800" fill="#B91C1C" opacity="0.7">
            CRÍTICA LATENTE
          </text>

          {/* Vector Trails (Previous Cut -> Current Cut) */}
          {hasPrev &&
            showTrails &&
            points.map((p) => {
              if (p.prevDeltaPct === null || p.prevNetPts === null) return null;
              const x1 = toX(p.prevDeltaPct);
              const y1 = toY(p.prevNetPts);
              const x2 = toX(p.deltaPct);
              const y2 = toY(p.netPts);
              const dist = Math.hypot(x2 - x1, y2 - y1);
              const r = 10 + Math.sqrt(p.total / maxVol) * 11;
              const isFocus = !focusedId || focusedId === p.id;
              return (
                <g key={`trail-${p.id}`} opacity={isFocus ? 1 : 0.2}>
                  <circle
                    cx={x1}
                    cy={y1}
                    r={Math.max(6, r * 0.65)}
                    fill={p.fill}
                    fillOpacity="0.16"
                    stroke={p.fill}
                    strokeWidth="1.4"
                    strokeDasharray="3 2"
                  />
                  {dist > 8 && (
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2 - ((x2 - x1) / dist) * (r + 3)}
                      y2={y2 - ((y2 - y1) / dist) * (r + 3)}
                      stroke="#682C7C"
                      strokeWidth={focusedId === p.id ? 2.4 : 1.5}
                      strokeDasharray="4 3"
                      markerEnd="url(#trailArrow2)"
                      className={focusedId === p.id ? 'cluster-beam-flow' : ''}
                    />
                  )}
                </g>
              );
            })}

          {/* Current Bubbles with REAL READABLE TOPIC LABELS (zero T1..T6!) */}
          {points.map((p) => {
            const cx = toX(p.deltaPct);
            const cy = toY(p.netPts);
            const r = 10 + Math.sqrt(p.total / maxVol) * 11;
            const isActive = focusedId === p.id;
            const dimmed = focusedId && !isActive;
            const labelAbove = cy > padT + 42;
            const ly = labelAbove ? cy - r - 6 : cy + r + 12;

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
                opacity={dimmed ? 0.25 : 1}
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
                  fillOpacity={isActive ? 0.96 : 0.85}
                  stroke="#FFFFFF"
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
                <text
                  x={cx}
                  y={cy + 3}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="900"
                  fill="#FFFFFF"
                >
                  {formatInt(p.total)}
                </text>
                <text
                  x={Math.min(W - padR - 28, Math.max(padL + 28, cx))}
                  y={ly}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="800"
                  fill="#292035"
                >
                  {p.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredPoint && (
          <div className="pointer-events-none absolute right-3 top-3 z-10 w-[240px] rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-2xl backdrop-blur-md">
            <div className="font-extrabold text-cyan-200">{hoveredPoint.name}</div>
            <div className="mt-1.5 space-y-1 text-[11px] tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-purple-200">Cambio 2ª mitad:</span>
                <strong>
                  {hoveredPoint.deltaPct > 0 ? `+${hoveredPoint.deltaPct}%` : `${hoveredPoint.deltaPct}%`}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-purple-200">Tono:</span>
                <span>
                  <strong className="text-emerald-300">+{hoveredPoint.posPct}%</strong> /{' '}
                  <strong className="text-rose-300">−{hoveredPoint.negPct}%</strong>
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/15 pt-1">
                <span className="text-purple-200">Menciones ({periodLabel}):</span>
                <strong>
                  {formatInt(hoveredPoint.total)} ({hoveredPoint.q1} → {hoveredPoint.q2})
                </strong>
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
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Tema en expansión
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Alta crítica
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#008991]" /> Estable / informativo
          </span>
        </div>
        {hasPrev && showTrails && (
          <span className="text-[#682C7C]">Punteado = {prevCutLabel} · Flecha = movimiento</span>
        )}
      </div>
    </div>
  );
}

/**
 * 4) NUEVO PILAR 4 (REDISEÑADO DESDE CERO): Radiografía de Voces vs. Hostilidad + Directorio Interactivo por Proyecto.
 * Adiós a la escala logarítmica confusa.
 */
export function ActorIntelligencePanel({
  tiers = [],
  authors = [],
  systemCode = 'ALL',
}) {
  const [sentimentFilter, setSentimentFilter] = useState('all'); // 'all' | 'positive' | 'negative' | 'neutral'
  const sysMeta = SYSTEM_META[systemCode] || SYSTEM_META.ALL;

  const filteredAuthors = useMemo(() => {
    return (authors || [])
      .filter((a) => sentimentFilter === 'all' || a.sentiment === sentimentFilter)
      .sort((a, b) => (b.followers || 0) - (a.followers || 0));
  }, [authors, sentimentFilter]);

  const maxFollowers = Math.max(...(authors || []).map((a) => a.followers || 0), 1);

  const counts = useMemo(() => {
    const all = authors || [];
    return {
      all: all.length,
      positive: all.filter((a) => a.sentiment === 'positive').length,
      negative: all.filter((a) => a.sentiment === 'negative').length,
      neutral: all.filter((a) => a.sentiment === 'neutral').length,
    };
  }, [authors]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* LEFT: 4 Visual Audience vs. Criticism Cards */}
      <div className="space-y-3 lg:col-span-5">
        <div className="rounded-xl border border-[#E5E0EB] bg-[#FAF8FC] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-[#292035]">
            <Users className="h-4 w-4" style={{ color: sysMeta.color }} />
            <span>¿De dónde viene la conversación y dónde nace la crítica?</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#635C72]">
            Comparación directa de tamaño de bloque y porcentaje de cuentas críticas en <strong>{sysMeta.short}</strong>.
          </p>
        </div>

        {(tiers || []).map((t) => {
          const posPct = t.count > 0 ? Math.round(((t.positiveCount || 0) / t.count) * 100) : 0;
          const negPct = t.negativeRatePct ?? 0;
          const neuPct = Math.max(0, 100 - posPct - negPct);
          const isHostile = negPct >= 50;
          return (
            <div
              key={t.id || t.label || t.tier}
              className={`rounded-2xl border p-3.5 text-xs transition ${
                isHostile
                  ? 'border-rose-200 bg-rose-50/35'
                  : 'border-[#E5E0EB] bg-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-extrabold text-[#292035]">{t.label || t.tier}</h4>
                  {t.desc && <p className="text-[10.5px] text-[#635C72]">{t.desc}</p>}
                </div>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <span className="rounded-full bg-[#F7F6FA] px-2.5 py-0.5 text-[11px] font-extrabold text-[#292035] ring-1 ring-[#E5E0EB]">
                    {t.count} cuentas ({t.sharePct}%)
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                      negPct >= 50
                        ? 'bg-rose-600 text-white'
                        : negPct >= 20
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {negPct}% críticas
                  </span>
                </div>
              </div>

              {/* Clean 3-color Sentiment Strip */}
              <div className="mt-2.5">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div style={{ width: `${posPct}%` }} className="bg-emerald-500" title={`A favor: ${posPct}%`} />
                  <div style={{ width: `${neuPct}%` }} className="bg-slate-300" title={`Informativas: ${neuPct}%`} />
                  <div style={{ width: `${negPct}%` }} className="bg-rose-500" title={`Críticas: ${negPct}%`} />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-[#635C72]">
                  <span>
                    <strong className="text-emerald-700">{t.positiveCount || 0} a favor</strong> ·{' '}
                    {t.neutralCount || 0} informativas ·{' '}
                    <strong className="text-rose-700">{t.negativeCount || 0} críticas</strong>
                  </span>
                </div>
              </div>

              {t.examples?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1 border-t border-[#E5E0EB]/70 pt-2">
                  {t.examples.slice(0, 4).map((ex) => (
                    <span
                      key={ex}
                      className="rounded-md bg-[#F7F6FA] px-2 py-0.5 text-[10px] font-bold text-[#292035]"
                    >
                      {ex}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* RIGHT: Interactive Directory of Real Voices with Social Icons & Follower Bars */}
      <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/55 p-4 lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#292035]">
              <ShieldAlert className="h-4 w-4" style={{ color: sysMeta.color }} />
              Principales Voces Reales · {sysMeta.short}
            </h3>
            <p className="text-[11px] text-[#635C72]">
              Ordenadas por tamaño de audiencia. Filtra para aislar rápidamente quién apoya o quién critica.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-full bg-white p-0.5 text-[10.5px] font-bold ring-1 ring-[#E5E0EB]">
            {[
              { id: 'all', label: `Todas (${counts.all})` },
              { id: 'positive', label: `A favor (${counts.positive})` },
              { id: 'negative', label: `Críticas (${counts.negative})` },
              { id: 'neutral', label: `Info (${counts.neutral})` },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSentimentFilter(opt.id)}
                className={`rounded-full px-2.5 py-1 transition ${
                  sentimentFilter === opt.id
                    ? opt.id === 'negative'
                      ? 'bg-rose-600 text-white'
                      : opt.id === 'positive'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#682C7C] text-white'
                    : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
          {filteredAuthors.length === 0 ? (
            <div className="rounded-xl border border-[#E5E0EB] bg-white p-6 text-center text-xs text-[#635C72]">
              No hay cuentas con ese tono en la muestra principal de {sysMeta.short}.
            </div>
          ) : (
            filteredAuthors.map((a, idx) => {
              const barPct = Math.max(4, Math.round((Math.sqrt(a.followers || 1) / Math.sqrt(maxFollowers)) * 100));
              const badgeCls =
                a.sentiment === 'positive'
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : a.sentiment === 'negative'
                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                  : 'bg-slate-100 text-slate-600';
              const badgeTxt =
                a.sentiment === 'positive'
                  ? 'A favor'
                  : a.sentiment === 'negative'
                  ? 'Crítica'
                  : 'Informativa';
              return (
                <div
                  key={`${a.name}-${a.source}-${idx}`}
                  className="rounded-xl border border-[#E5E0EB] bg-white p-3 text-xs transition hover:border-[#682C7C]/45"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <SocialChannelIcon platform={a.source || a.platform} className="h-4 w-4 shrink-0" />
                      <span className="truncate font-extrabold text-[#292035]">{a.name}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${badgeCls}`}>
                        {badgeTxt}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] font-bold tabular-nums">
                      <span className="text-[#292035]">
                        {a.followers > 0 ? `${formatReach(a.followers)} seg.` : 'Canal público'}
                      </span>
                      {a.url && (
                        <a
                          href={a.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 font-extrabold text-[#008991] hover:underline"
                        >
                          Ver <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor:
                            a.sentiment === 'negative'
                              ? '#F43F5E'
                              : a.sentiment === 'positive'
                              ? '#10B981'
                              : getChannelColor(a.source || a.platform),
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-[#635C72]">
                      {a.source || a.platform} {a.date ? `· ${a.date}` : ''}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * 5) Mapa Territorial de Corredores con CÍRCULOS RELLENOS POR POSITIVO (verde) / NEUTRO (gris) / NEGATIVO (rojo)
 * y resaltado por filtro AM / TM / MR.
 */
export function MetroCorridorGeoMap({
  corridors = [],
  selectedIdx = 2,
  onSelect,
  systemCode = 'ALL',
}) {
  const nodes = [
    {
      matchKey: 'Mixco',
      shortLabel: 'Mixco · Roosevelt',
      cx: 132,
      cy: 162,
      systems: ['AM', 'TM'],
      badge: 'Foco AeroMetro + tráfico oeste',
    },
    {
      matchKey: 'Villa Nueva',
      shortLabel: 'Villa Nueva · Pacífico',
      cx: 196,
      cy: 268,
      systems: ['TM', 'MR'],
      badge: 'Extensión sur y transporte masivo',
    },
    {
      matchKey: 'Eje Central',
      shortLabel: 'Eje Central · Martí / Atanasio',
      cx: 278,
      cy: 152,
      systems: ['MR', 'TM', 'AM'],
      badge: 'Corredor central de alta presión',
    },
    {
      matchKey: 'Santa Catarina',
      shortLabel: 'SCP · CA-1 Oriente',
      cx: 382,
      cy: 224,
      systems: ['TM', 'AM'],
      badge: 'Conexión oriente metropolitana',
    },
  ];

  const maxCorridorMentions = Math.max(...corridors.map((c) => c.mentions || 0), 1);

  const enriched = nodes.map((n, idx) => {
    const foundIdx = corridors.findIndex((c) => c.corridor.includes(n.matchKey));
    const item = foundIdx >= 0 ? corridors[foundIdx] : corridors[idx] || {};
    const mentions = item.mentions || 0;
    const pos = item.positive || 0;
    const neg = item.negative || 0;
    const neu = Math.max(0, mentions - pos - neg);
    const posPct = mentions > 0 ? (pos / mentions) * 100 : 0;
    const negPct = mentions > 0 ? (neg / mentions) * 100 : 0;
    const neuPct = Math.max(0, 100 - posPct - negPct);
    const opTotal = pos + neg;
    const posOpPct = opTotal > 0 ? (pos / opTotal) * 100 : 50;
    const r = Math.max(23, Math.min(39, 23 + Math.sqrt(mentions / maxCorridorMentions) * 16));
    const relevantToSystem = systemCode === 'ALL' || n.systems.includes(systemCode);
    return {
      ...n,
      idx: foundIdx >= 0 ? foundIdx : idx,
      data: item,
      r,
      posPct,
      negPct,
      neuPct,
      posOpPct,
      relevantToSystem,
    };
  });

  const activeItem = enriched.find((e) => e.idx === selectedIdx) || enriched[0];

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Mapa Territorial · Sentimiento Real por Corredor
          </h3>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Positivo
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-slate-400" /> Neutro
          </span>
          <span className="inline-flex items-center gap-1 text-rose-700">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Negativo
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 480 325"
        className="h-[290px] w-full rounded-xl border border-[#E5E0EB] bg-gradient-to-br from-[#FAF8FC] via-[#F4F0F9] to-[#EBF7F8]"
      >
        {/* Metropolitan Perimeter */}
        <path
          d="M 55 150 Q 95 60 220 55 Q 350 48 430 135 Q 455 215 395 275 Q 290 315 175 298 Q 72 268 55 150 Z"
          fill="#FFFFFF"
          fillOpacity="0.82"
          stroke="#D8D0E3"
          strokeWidth="1.5"
        />

        {/* Corridors */}
        <path
          d="M 92 158 Q 185 162 278 152 Q 336 184 398 232"
          fill="none"
          stroke={SYSTEM_META.AM.color}
          strokeOpacity={systemCode === 'ALL' || systemCode === 'AM' ? 0.55 : 0.18}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M 278 86 L 278 152 Q 252 204 196 268"
          fill="none"
          stroke={SYSTEM_META.MR.color}
          strokeOpacity={systemCode === 'ALL' || systemCode === 'MR' ? 0.78 : 0.2}
          strokeWidth="4"
          strokeDasharray="6 4"
          strokeLinecap="round"
        />
        <path
          d="M 196 268 Q 278 215 382 224"
          fill="none"
          stroke={SYSTEM_META.TM.color}
          strokeOpacity={systemCode === 'ALL' || systemCode === 'TM' ? 0.45 : 0.15}
          strokeWidth="3"
          strokeDasharray="3 4"
        />

        {/* Interactive Pos / Neu / Neg Filled Corridor Orbs */}
        {enriched.map((node) => {
          const isSelected = activeItem.idx === node.idx;
          const ringR = node.r + 4.5;
          const circ = 2 * Math.PI * ringR;
          const posRingLen = (node.posOpPct / 100) * circ;
          const negRingLen = Math.max(0, circ - posRingLen);

          const start = -90;
          const posEnd = start + (node.posPct / 100) * 360;
          const neuEnd = posEnd + (node.neuPct / 100) * 360;
          const negEnd = start + 360;

          const posSlice = describePieSlice(node.cx, node.cy, node.r, start, posEnd);
          const neuSlice = describePieSlice(node.cx, node.cy, node.r, posEnd, neuEnd);
          const negSlice = describePieSlice(node.cx, node.cy, node.r, neuEnd, negEnd);
          const coreR = Math.max(15, Math.round(node.r * 0.62));

          return (
            <g
              key={node.matchKey}
              onClick={() => onSelect && onSelect(node.idx)}
              className="cursor-pointer transition-opacity duration-200"
              opacity={node.relevantToSystem ? 1 : 0.3}
            >
              {isSelected && (
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.r + 10}
                  fill="none"
                  stroke="#682C7C"
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
              )}

              {/* 100% Green vs Red Outer Opinion Ring */}
              {negRingLen > 0 && (
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={ringR}
                  fill="none"
                  stroke="#F43F5E"
                  strokeWidth="3.5"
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
                  strokeWidth="3.5"
                  strokeDasharray={`${posRingLen} ${circ - posRingLen}`}
                  strokeDashoffset={circ * 0.25}
                />
              )}

              {/* Positivo / Neutro / Negativo Filled Circle */}
              {neuSlice && <path d={neuSlice} fill="#94A3B8" />}
              {posSlice && <path d={posSlice} fill="#10B981" />}
              {negSlice && <path d={negSlice} fill="#F43F5E" />}
              <circle cx={node.cx} cy={node.cy} r={node.r} fill="none" stroke="#FFFFFF" strokeWidth="1.5" />

              {/* Dark Core with Mentions Label */}
              <circle cx={node.cx} cy={node.cy} r={coreR} fill="#180B22" fillOpacity="0.82" />
              <text
                x={node.cx}
                y={node.cy + 1}
                textAnchor="middle"
                fontSize={node.data.mentions >= 1000 ? '9' : '10.5'}
                fontWeight="900"
                fill="#FFFFFF"
              >
                {formatInt(node.data.mentions ?? 0)}
              </text>
              <text
                x={node.cx}
                y={node.cy + 10}
                textAnchor="middle"
                fontSize="6.8"
                fontWeight="700"
                fill="#CBD5E1"
              >
                menc.
              </text>

              <text
                x={node.cx}
                y={node.cy + node.r + 16}
                textAnchor="middle"
                fontSize="9"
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
            <span className="text-emerald-700">+{activeItem.data.positive} pos</span>
            <span className="text-rose-700">−{activeItem.data.negative} neg</span>
          </div>
        </div>
      )}
    </div>
  );
}
