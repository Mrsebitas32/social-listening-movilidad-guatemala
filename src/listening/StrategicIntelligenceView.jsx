import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowDownRight,
  ArrowUpRight,
  Ban,
  Filter,
  Flame,
  MapPin,
  Megaphone,
  Minus,
  PieChart as PieIcon,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInt, formatReach } from './listeningUtils';
import {
  ActorIntelligencePanel,
  ChannelPolarityMatrixChart,
  EmotionRadarChart,
  MetroCorridorGeoMap,
  NarrativeMomentumMatrixChart,
} from './ListeningAdvancedCharts';
import {
  SYSTEM_META,
  SystemFilterPills,
} from './socialBrandMeta';

function PillarBadge({ number, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#682C7C]/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#682C7C]">
      <span>Pilar {number}</span>
      <span>·</span>
      <span>{label}</span>
    </span>
  );
}

function PillarHeader({ number, tag, icon: Icon, title, subtitle, rightControl }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#682C7C]/10 text-[#682C7C]">
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div>
          <PillarBadge number={number} label={tag} />
          <h2 className="mt-1 text-base font-extrabold text-[#292035] sm:text-lg">{title}</h2>
          {subtitle && <p className="text-xs text-[#635C72]">{subtitle}</p>}
        </div>
      </div>
      {rightControl}
    </div>
  );
}

function renderActiveSovSlice(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 3}
        outerRadius={outerRadius + 9}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={4}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 13}
        outerRadius={outerRadius + 17}
        fill={fill}
        fillOpacity={0.55}
      />
    </g>
  );
}

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function fmtCut(iso = '') {
  if (!iso || iso.length < 10) return '';
  return `${Number(iso.slice(8, 10))} ${MONTHS_ES[Number(iso.slice(5, 7)) - 1] || ''}`;
}

export default function StrategicIntelligenceView({
  data,
  prevCut = null,
  activeSystem = 'ALL',
  onChangeSystem,
  windowSlice = null,
}) {
  const report = data?.strategicReport;
  const w30 = data?.window30d;
  const systemsByCode = data?.systemsByCode || {};

  const [sovScope, setSovScope] = useState('window'); // 'window' | 'gt'
  const [sovMetric, setSovMetric] = useState('mentions'); // 'mentions' | 'reach'
  const [activeSovIdx, setActiveSovIdx] = useState(0);
  const [narrativeView, setNarrativeView] = useState('quadrant'); // 'quadrant' | 'bars'
  const [territoryView, setTerritoryView] = useState('map'); // 'map' | 'bars'
  const [selectedCorridorIdx, setSelectedCorridorIdx] = useState(2);
  const [hoveredNarrativeId, setHoveredNarrativeId] = useState(null);

  if (!report || !w30) return null;

  const setSystem = (code) => {
    if (onChangeSystem) onChangeSystem(code);
    if (code === 'AM') setActiveSovIdx(0);
    else if (code === 'TM') setActiveSovIdx(1);
    else if (code === 'MR') setActiveSovIdx(2);
  };

  const activeSysProfile = activeSystem !== 'ALL' ? systemsByCode[activeSystem] || null : null;
  const activeSysMeta = SYSTEM_META[activeSystem] || SYSTEM_META.ALL;

  const q1Label =
    activeSystem === 'ALL' && windowSlice?.half1Label
      ? windowSlice.half1Label
      : data?.meta?.windows?.w30?.q1Label || '1ª mitad';
  const q2Label =
    activeSystem === 'ALL' && windowSlice?.half2Label
      ? windowSlice.half2Label
      : data?.meta?.windows?.w30?.q2Label || '2ª mitad';
  const prevCutShort = fmtCut(prevCut?.cutDate);
  const currentCutShort = fmtCut(data?.meta?.windows?.w30?.cutDate) || 'hoy';
  const dynPrevLabel =
    activeSystem === 'ALL' && windowSlice?.prevRangeLabel ? windowSlice.prevRangeLabel : prevCutShort;
  const dynCurrLabel =
    activeSystem === 'ALL' && windowSlice?.rangeLabel ? windowSlice.rangeLabel : currentCutShort;
  const dynPeriodLabel = activeSystem === 'ALL' ? windowSlice?.periodLabel || '30d' : '30d';

  const {
    pillar1_shareOfVoice: p1,
    pillar2_sentimentEvents: p2Events,
    pillar3_narrativeTrajectories: p3All,
    pillar4_actorMap: p4All,
    pillar5_territorialBreakdown: p5,
    pillar6_strategicActions: p6All,
  } = report;

  // ---------- PILAR 1 DATA (Dynamic 7d..365d from windowSlice, or 30d Solo GT reference) ----------
  const useDynamicWindow = sovScope === 'window' && windowSlice?.sovSystems?.length > 0;
  const rawSovList = useDynamicWindow
    ? windowSlice.sovSystems
    : sovScope === 'gt'
    ? p1.gtSystems
    : p1.globalSystems;
  const sovTotal = useDynamicWindow
    ? windowSlice.triTotalMentions
    : sovScope === 'gt'
    ? p1.gtTotalMentions
    : p1.globalTotalMentions;
  const sovTotalReach = rawSovList.reduce((s, item) => s + (item.reach || 0), 0) || 1;
  const sovChartData = rawSovList.map((item) => {
    const code = item.code || (/aerometro/i.test(item.system) ? 'AM' : /transmetro/i.test(item.system) ? 'TM' : 'MR');
    return {
      ...item,
      code,
      color: SYSTEM_META[code]?.color || item.color,
      reachSharePct: Number((((item.reach || 0) / sovTotalReach) * 100).toFixed(1)),
    };
  });
  const activeSovItem = sovChartData[activeSovIdx] || sovChartData[0];
  const prevSystemsList = sovScope === 'gt' ? prevCut?.gtSystems || [] : prevCut?.globalSystems || [];
  const prevSystemMap = new Map(prevSystemsList.map((s) => [s.system, s]));

  // ---------- PILAR 2 DATA (Dynamic 7d..365d + Sensitive to Todos / AM / TM / MR / TG) ----------
  const activeDailySentiment = windowSlice?.active?.chartSeries?.length
    ? windowSlice.active.chartSeries.map((d) => ({
        shortDate: d.shortDate,
        date: d.date,
        mentions: d.mentions,
        positive: d.positive || 0,
        negative: -(d.negative || 0),
        negativeAbs: d.negative || 0,
        net: (d.positive || 0) - (d.negative || 0),
      }))
    : activeSystem !== 'ALL' && activeSysProfile?.dailySeries?.length
    ? activeSysProfile.dailySeries.map((d) => ({
        shortDate: d.shortDate,
        date: d.date,
        mentions: d.mentions,
        positive: d.positive || 0,
        negative: -(d.negative || 0),
        negativeAbs: d.negative || 0,
        net: (d.positive || 0) - (d.negative || 0),
      }))
    : (w30.dailySeries || []).map((d) => ({
        shortDate: d.shortDate,
        date: d.date,
        mentions: d.gtMentions,
        positive: d.gtPositive || 0,
        negative: -(d.gtNegative || 0),
        negativeAbs: d.gtNegative || 0,
        net: d.gtNet || 0,
      }));
  const granularityLabel =
    windowSlice?.granularity === 'month'
      ? 'mensual'
      : windowSlice?.granularity === 'week'
      ? 'semanal'
      : 'diario';

  const activeEmotions =
    activeSystem !== 'ALL' && activeSysProfile?.emotions
      ? activeSysProfile.emotions
      : windowSlice?.emotions || w30.emotions;
  const activePrevEmotions =
    activeSystem === 'ALL'
      ? windowSlice?.prevEmotions || (windowSlice?.isDefault30d ? prevCut?.emotions : null)
      : null;
  const activeP2Events =
    windowSlice?.p2Events?.length > 0 ? windowSlice.p2Events : p2Events;

  // ---------- PILAR 3 DATA (Synced to 7d..365d when ALL + Sensitive to AM / TM / MR — ZERO T1..T6!) ----------
  const activeNarratives =
    activeSystem !== 'ALL' && activeSysProfile?.narratives?.length
      ? activeSysProfile.narratives
      : windowSlice?.narratives?.length
      ? windowSlice.narratives
      : p3All;
  const activePrevNarratives =
    activeSystem === 'ALL'
      ? windowSlice?.prevNarratives?.length
        ? windowSlice.prevNarratives
        : windowSlice?.isDefault30d
        ? prevCut?.narratives || []
        : []
      : [];
  const prevNarrativeMap = new Map(activePrevNarratives.map((n) => [n.id, n]));
  const trajectoryChartData = activeNarratives.map((n) => ({
    id: n.id,
    label: n.shortName || (n.name.length > 22 ? `${n.name.slice(0, 22)}…` : n.name),
    fullName: n.name,
    q1: n.q1,
    q2: n.q2,
    deltaPct: n.deltaPct,
  }));

  // ---------- PILAR 4 DATA (Redesigned from scratch — Sensitive to Todos / AM / TM / MR) ----------
  const combinedAllAuthors = [
    ...(systemsByCode.AM?.authors || []),
    ...(systemsByCode.TM?.authors || []),
    ...(systemsByCode.MR?.authors || []),
  ];
  // Deduplicate combined authors by name+source
  const dedupAllAuthors = Array.from(
    new Map(combinedAllAuthors.map((a) => [`${a.name}::${a.source}`, a])).values()
  );
  const activeActorTiers =
    activeSystem !== 'ALL' && activeSysProfile?.actorTiers?.length
      ? activeSysProfile.actorTiers
      : (p4All?.tiers || []).map((t) => ({
          id: t.tier,
          label: t.tier,
          count: t.count,
          sharePct: t.sharePct,
          positiveCount: t.positiveCount,
          negativeCount: t.negativeCount,
          neutralCount: t.neutralCount,
          negativeRatePct: t.negativeRatePct,
          examples: t.examples,
        }));
  const activeAuthors =
    activeSystem !== 'ALL' && activeSysProfile?.authors?.length
      ? activeSysProfile.authors
      : dedupAllAuthors.length
      ? dedupAllAuthors
      : p4All?.topAuthorsSample || w30.topAuthors || [];

  // ---------- PILAR 5 DATA (Synced to 7d..365d!) ----------
  const activeCorridors = windowSlice?.corridors?.length ? windowSlice.corridors : p5;
  const territoryChartData = activeCorridors.map((t) => ({
    shortName: t.corridor.split('·')[0].trim(),
    corridor: t.corridor,
    mentions: t.mentions,
    positive: t.positive,
    negative: t.negative,
    reach: t.reach,
  }));

  // ---------- PILAR 6 DATA (Sensitive to Todos / AM / TM / MR) ----------
  const activeActions =
    activeSystem !== 'ALL' && activeSysProfile?.actions
      ? activeSysProfile.actions
      : p6All;

  return (
    <div className="space-y-5">
      {/* ==================== PILAR 1: PARTICIPACIÓN EN CONVERSACIÓN + REDES POR PROYECTO ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="1"
          tag="Participación y Canales"
          icon={PieIcon}
          title="Participación en Conversación: AM (AeroMetro), TM (Transmetro) y MR (MetroRiel)"
          subtitle="Comparación interactiva de cuánta conversación y alcance genera cada sistema, y en qué redes sociales vive cada proyecto."
          rightControl={
            <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
              <button
                type="button"
                onClick={() => setSovScope('window')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  sovScope === 'window' ? 'bg-[#682C7C] text-white' : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Ventana {windowSlice?.periodLabel || '30d'} ({formatInt(windowSlice?.triTotalMentions || p1.globalTotalMentions)})
              </button>
              <button
                type="button"
                onClick={() => setSovScope('gt')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  sovScope === 'gt' ? 'bg-[#682C7C] text-white' : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Solo Guatemala ref. 30d ({formatInt(p1.gtTotalMentions)})
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Donut with AM / TM / MR Center HUD */}
          <div className="min-w-0 flex flex-col items-center justify-center rounded-2xl border border-[#E5E0EB] bg-gradient-to-b from-[#FAF8FC] to-white p-4 lg:col-span-5">
            <div className="mb-1 inline-flex rounded-full bg-[#F7F6FA] p-0.5 text-[11px] font-bold ring-1 ring-[#E5E0EB]">
              <button
                type="button"
                onClick={() => setSovMetric('mentions')}
                className={`rounded-full px-3 py-1 transition ${
                  sovMetric === 'mentions' ? 'bg-[#008991] text-white shadow-xs' : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Por Menciones
              </button>
              <button
                type="button"
                onClick={() => setSovMetric('reach')}
                className={`rounded-full px-3 py-1 transition ${
                  sovMetric === 'reach' ? 'bg-[#682C7C] text-white shadow-xs' : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Por Alcance
              </button>
            </div>

            <div className="relative h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sovChartData}
                    dataKey={sovMetric === 'reach' ? 'reach' : 'mentions'}
                    nameKey="system"
                    innerRadius={68}
                    outerRadius={102}
                    paddingAngle={3}
                    activeIndex={activeSovIdx}
                    activeShape={renderActiveSovSlice}
                    onMouseEnter={(_, idx) => setActiveSovIdx(idx)}
                    onClick={(_, idx) => {
                      setActiveSovIdx(idx);
                      const clicked = sovChartData[idx];
                      if (clicked?.code) {
                        setSystem(activeSystem === clicked.code ? 'ALL' : clicked.code);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {sovChartData.map((entry, idx) => (
                      <Cell
                        key={entry.code}
                        fill={entry.color}
                        fillOpacity={activeSovIdx === idx ? 1 : 0.72}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0]?.payload;
                      const pct = sovMetric === 'reach' ? item.reachSharePct : item.sovPct;
                      return (
                        <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-2xl backdrop-blur-md">
                          <div className="flex items-center gap-1.5 font-extrabold text-cyan-200">
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-black text-white"
                              style={{ backgroundColor: item.color }}
                            >
                              {item.code}
                            </span>
                            <span>{item.system}</span>
                          </div>
                          <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                            <div>Participación: <strong>{pct}%</strong></div>
                            <div>Menciones: <strong>{formatInt(item.mentions)}</strong></div>
                            <div className="text-cyan-300">Alcance: <strong>{formatReach(item.reach)}</strong></div>
                            <div className="border-t border-white/15 pt-1 text-[10px]">
                              <span className="text-emerald-300">+{item.posPct}% a favor</span> ·{' '}
                              <span className="text-rose-300">−{item.negPct}% en contra</span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {activeSovItem && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-black text-white"
                    style={{ backgroundColor: activeSovItem.color }}
                  >
                    {activeSovItem.code}
                  </span>
                  <span
                    className="mt-0.5 text-2xl font-black tabular-nums leading-tight"
                    style={{ color: activeSovItem.color }}
                  >
                    {sovMetric === 'reach' ? `${activeSovItem.reachSharePct}%` : `${activeSovItem.sovPct}%`}
                  </span>
                  <span className="text-[11px] font-bold tabular-nums text-[#292035]">
                    {sovMetric === 'reach'
                      ? `${formatReach(activeSovItem.reach)} alc.`
                      : `${formatInt(activeSovItem.mentions)} menc.`}
                  </span>
                  <span
                    className={`mt-0.5 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                      activeSovItem.netSentimentPp >= 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {activeSovItem.netSentimentPp >= 0 ? 'Predomina apoyo' : 'Predomina crítica'}
                  </span>
                </div>
              )}
            </div>

            <p className="text-center text-[11px] font-semibold text-[#635C72]">
              Base: {sovMetric === 'reach' ? formatReach(sovTotalReach) : `${formatInt(sovTotal)} menciones`} ·{' '}
              <span className="text-[#682C7C]">clic en una porción para filtrar todo el tablero</span>
            </p>
          </div>

          {/* 3 Interactive Cards with AM / TM / MR Badges */}
          <div className="min-w-0 space-y-3 lg:col-span-7">
            {sovChartData.map((item, idx) => {
              const prevSys = prevSystemMap.get(item.system);
              const prevPctDisplay = useDynamicWindow ? item.prevSovPct : prevSys?.sovPct ?? null;
              const isSelected = activeSovIdx === idx || activeSystem === item.code;
              const isFiltered = activeSystem === item.code;
              const activeBarPct = sovMetric === 'reach' ? item.reachSharePct : item.sovPct;
              const toneLabel =
                item.netSentimentPp > 1.5
                  ? 'Predomina apoyo'
                  : item.netSentimentPp < -1.5
                  ? 'Predomina crítica'
                  : 'Tono equilibrado';

              return (
                <div
                  key={item.code}
                  onMouseEnter={() => setActiveSovIdx(idx)}
                  onClick={() => setSystem(isFiltered ? 'ALL' : item.code)}
                  className={`cursor-pointer rounded-xl border p-3.5 text-xs transition ${
                    isSelected
                      ? 'bg-white shadow-sm ring-2'
                      : 'border-[#E5E0EB] bg-[#F7F6FA]/70 hover:bg-white'
                  }`}
                  style={
                    isSelected
                      ? { borderColor: item.color, '--tw-ring-color': `${item.color}30` }
                      : undefined
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex h-6 w-9 items-center justify-center rounded-lg text-[11px] font-black text-white shadow-xs"
                        style={{ backgroundColor: item.color }}
                      >
                        {item.code}
                      </span>
                      <span className="text-sm font-extrabold text-[#292035]">{item.system}</span>
                      <span className="rounded-full bg-[#F7F6FA] px-2.5 py-0.5 text-[11px] font-extrabold text-[#292035] ring-1 ring-[#E5E0EB]">
                        {activeBarPct}% del debate
                      </span>
                      {prevPctDisplay !== null && (
                        <span className="text-[10px] font-bold text-[#635C72]">
                          (antes {prevPctDisplay}%)
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-bold tabular-nums">
                      <span className="text-[#292035]">{formatInt(item.mentions)} menc.</span>
                      <span style={{ color: item.color }}>{formatReach(item.reach)} alc.</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          item.netSentimentPp > 1.5
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : item.netSentimentPp < -1.5
                            ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {toneLabel}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${activeBarPct}%`, backgroundColor: item.color }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#635C72]">
                    <span>{item.role}</span>
                    <span className="shrink-0 font-semibold">
                      <strong className="text-emerald-700">+{item.posPct}% a favor</strong> ·{' '}
                      <strong className="text-rose-700">−{item.negPct}% en contra</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 90d / 180d / 1-Year Multi-Month Structural Shift Visual (appears automatically on >= 90d!) */}
        {windowSlice?.structuralInsight && (
          <div className="mt-5 rounded-2xl border border-[#008991]/25 bg-gradient-to-br from-[#FAF8FC] via-white to-teal-50/40 p-4">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#008991]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#008991]">
                  Hallazgo histórico · {windowSlice.rangeLabel} ({windowSlice.dayCount} días)
                </span>
                <h3 className="mt-1 text-sm font-extrabold text-[#292035] sm:text-base">
                  Evolución mes a mes: cómo cambió el peso de AM, TM, MR y TránsitoGT
                </h3>
                <p className="text-xs text-[#635C72]">
                  Entre <strong>{windowSlice.structuralInsight.firstRangeLabel}</strong> ({formatInt(windowSlice.structuralInsight.firstAvg)} menc./día) y{' '}
                  <strong>{windowSlice.structuralInsight.secondRangeLabel}</strong> ({formatInt(windowSlice.structuralInsight.secondAvg)} menc./día), el volumen total varió{' '}
                  <strong className={windowSlice.structuralInsight.growthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                    {windowSlice.structuralInsight.growthPct >= 0
                      ? `+${windowSlice.structuralInsight.growthPct}%`
                      : `${windowSlice.structuralInsight.growthPct}%`}
                  </strong>.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[#008991] ring-1 ring-[#008991]/25">
                  Pico AM: {windowSlice.structuralInsight.amPeak?.shortDate} ({formatInt(windowSlice.structuralInsight.amPeak?.mentions)})
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 ring-1 ring-amber-300/60">
                  Pico MR: {windowSlice.structuralInsight.mrPeak?.shortDate} ({formatInt(windowSlice.structuralInsight.mrPeak?.mentions)})
                </span>
              </div>
            </div>

            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={windowSlice.structuralInsight.monthlyComparison} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#635C72', fontWeight: 700 }} />
                  <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                  <Tooltip
                    formatter={(val, name) => [formatInt(val), name]}
                    contentStyle={{
                      backgroundColor: '#1C1229',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  {(activeSystem === 'ALL' || activeSystem === 'AM') && (
                    <Bar dataKey="AM" name="AM · AeroMetro" stackId="sys" fill="#008991" radius={[0, 0, 0, 0]} />
                  )}
                  {(activeSystem === 'ALL' || activeSystem === 'TM') && (
                    <Bar dataKey="TM" name="TM · Transmetro" stackId="sys" fill="#682C7C" />
                  )}
                  {(activeSystem === 'ALL' || activeSystem === 'MR') && (
                    <Bar dataKey="MR" name="MR · MetroRiel" stackId="sys" fill="#D97706" />
                  )}
                  {(activeSystem === 'ALL' || activeSystem === 'TG') && (
                    <Bar dataKey="TG" name="TG · TránsitoGT" stackId="sys" fill="#E11D48" radius={[4, 4, 0, 0]} />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Social Networks Comparison per Project (AM / TM / MR) with Icons & Distinct Colors */}
        <div className="mt-5 border-t border-[#E5E0EB] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#292035]">
                Redes Sociales por Proyecto · {activeSysMeta.short}
              </h3>
              <p className="text-xs text-[#635C72]">
                Cambia entre <strong>Todos</strong>, <strong>AM</strong>, <strong>TM</strong> y <strong>MR</strong> para comparar en qué redes sociales conversa cada proyecto.
              </p>
            </div>
            <SystemFilterPills value={activeSystem} onChange={setSystem} compact />
          </div>
          <ChannelPolarityMatrixChart
            platforms={windowSlice?.platforms || w30.platforms || []}
            systemCode={activeSystem}
            systemProfile={activeSysProfile}
          />
        </div>
      </section>

      {/* ==================== PILAR 2: PULSO EMOCIONAL Y COYUNTURA (FILTRABLE AM / TM / MR + CARAS) ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="2"
          tag="Pulso Emocional y Coyuntura"
          icon={TrendingUp}
          title={`Sentimiento ${granularityLabel} y Emociones · ${activeSysMeta.short}`}
          subtitle={`Menciones a favor (verde hacia arriba), en contra (rojo hacia abajo) y huella emocional real en ${windowSlice?.rangeLabel || 'los últimos 30 días'}${activeSystem !== 'ALL' ? ' (huella emocional en corte ref. 30d para sistema individual)' : ''}.`}
          rightControl={<SystemFilterPills value={activeSystem} onChange={setSystem} compact />}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="h-[330px] w-full rounded-2xl border border-[#E5E0EB] bg-white p-2">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={activeDailySentiment} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                  <XAxis
                    dataKey="shortDate"
                    tick={{ fontSize: 10, fill: '#635C72' }}
                    interval={activeDailySentiment.length > 20 ? 2 : 0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                  <ReferenceLine y={0} stroke="#292035" strokeOpacity={0.35} />
                  {(!windowSlice || windowSlice.isDefault30d) && (
                    <>
                      <ReferenceLine x="9 dic" stroke="#DC2626" strokeDasharray="3 3" strokeOpacity={0.5} />
                      <ReferenceLine x="16 dic" stroke="#F59E0B" strokeDasharray="3 3" strokeOpacity={0.5} />
                    </>
                  )}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const r = payload[0].payload;
                      return (
                        <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
                          <div className="font-extrabold text-cyan-200">{r.shortDate} · {activeSysMeta.short}</div>
                          <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                            <div className="text-emerald-300">A favor: <strong>+{formatInt(r.positive)}</strong></div>
                            <div className="text-rose-300">En contra: <strong>−{formatInt(r.negativeAbs)}</strong></div>
                            <div className="border-t border-white/15 pt-1 text-purple-200">
                              Balance del día: <strong>{r.net > 0 ? `+${r.net}` : r.net}</strong> (de {formatInt(r.mentions)} menc.)
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="positive" name="A favor" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="negative" name="En contra" fill="#F43F5E" radius={[0, 0, 4, 4]} />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Balance diario"
                    stroke={activeSysMeta.color}
                    strokeWidth={2.5}
                    dot={{ r: 2.5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-[#635C72]">
              {!windowSlice || windowSlice.isDefault30d ? (
                <>
                  Líneas verticales punteadas marcan coyunturas clave: <strong>09 dic</strong> (pico vial y costos) y <strong>16 dic</strong> (debate presupuestario).
                </>
              ) : (
                <>
                  Ventana activa: <strong>{windowSlice.rangeLabel}</strong> ({windowSlice.dayCount} días · agrupación {granularityLabel}).
                </>
              )}
            </p>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <EmotionRadarChart
              emotions={activeEmotions}
              prevEmotions={activePrevEmotions}
              prevCutLabel={dynPrevLabel}
              systemCode={activeSystem}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {activeP2Events.map((ev) => (
            <div
              key={ev.date}
              className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-extrabold text-[#682C7C]">{ev.shortDate}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                  {activeSystem === 'ALL' ? `${ev.directMentions} dir.` : `${formatInt(ev.mentions || ev.directMentions)} menc.`}
                </span>
              </div>
              <h3 className="mt-1.5 font-bold text-[#292035]">{ev.title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{ev.driver}</p>
              <div className="mt-2 text-[10px] font-bold text-rose-700">{ev.tone}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== PILAR 3: TEMAS E HISTORIAS EN EVOLUCIÓN (FILTRABLE AM / TM / MR, SIN T1..T6) ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="3"
          tag="Temas en Evolución"
          icon={Flame}
          title={`Principales Temas que Mueven la Conversación · ${activeSysMeta.short}`}
          subtitle={`Comparación real entre la 1ª mitad (${q1Label}) y la 2ª mitad (${q2Label}) para detectar qué temas están ganando fuerza o generando fricción.`}
          rightControl={
            <div className="flex flex-wrap items-center gap-2">
              <SystemFilterPills value={activeSystem} onChange={setSystem} compact />
              <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
                <button
                  type="button"
                  onClick={() => setNarrativeView('quadrant')}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    narrativeView === 'quadrant'
                      ? 'bg-[#682C7C] text-white'
                      : 'text-[#635C72] hover:text-[#292035]'
                  }`}
                >
                  Mapa de Temas
                </button>
                <button
                  type="button"
                  onClick={() => setNarrativeView('bars')}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    narrativeView === 'bars'
                      ? 'bg-[#682C7C] text-white'
                      : 'text-[#635C72] hover:text-[#292035]'
                  }`}
                >
                  1ª vs 2ª Mitad
                </button>
              </div>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            {narrativeView === 'quadrant' ? (
              <NarrativeMomentumMatrixChart
                narratives={activeNarratives}
                prevNarratives={activePrevNarratives}
                prevCutLabel={dynPrevLabel}
                currentCutLabel={dynCurrLabel}
                periodLabel={dynPeriodLabel}
                activeId={hoveredNarrativeId}
                onHoverId={setHoveredNarrativeId}
              />
            ) : (
              <div className="h-[325px] w-full rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trajectoryChartData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#635C72' }} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={120}
                      tick={{ fontSize: 10.5, fontWeight: 700, fill: '#292035' }}
                    />
                    <Tooltip
                      formatter={(val, name) => [`${formatInt(val)} menciones`, name]}
                      labelFormatter={(lbl) => trajectoryChartData.find((x) => x.label === lbl)?.fullName || lbl}
                    />
                    <Bar dataKey="q1" name={`1ª mitad (${q1Label})`} fill="#94A3B8" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="q2" name={`2ª mitad (${q2Label})`} fill={activeSysMeta.color} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="min-w-0 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-7">
            {activeNarratives.map((n) => {
              const growing = n.deltaPct > 2;
              const falling = n.deltaPct < -10;
              const prevN = prevNarrativeMap.get(n.id);
              const isHighlighted = hoveredNarrativeId === n.id;
              const sysTag = n.systemCode || (activeSystem !== 'ALL' ? activeSystem : null);
              return (
                <div
                  key={n.id}
                  onMouseEnter={() => setHoveredNarrativeId(n.id)}
                  onMouseLeave={() => setHoveredNarrativeId(null)}
                  className={`rounded-xl border p-3.5 text-xs transition ${
                    isHighlighted
                      ? 'border-[#682C7C] bg-[#682C7C]/5 shadow-sm'
                      : 'border-[#E5E0EB] bg-[#F7F6FA]/70 hover:border-[#682C7C]/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {sysTag && SYSTEM_META[sysTag] && (
                          <span
                            className="rounded px-1.5 py-0.5 text-[9.5px] font-black text-white"
                            style={{ backgroundColor: SYSTEM_META[sysTag].color }}
                          >
                            {sysTag}
                          </span>
                        )}
                        <span className="truncate text-[11px] font-extrabold text-[#682C7C]">
                          {n.shortName || n.name.split(' ')[0]}
                        </span>
                      </div>
                      <h3 className="mt-1 font-bold leading-snug text-[#292035]">{n.name}</h3>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        growing
                          ? 'bg-amber-100 text-amber-900'
                          : falling
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-[#008991]/10 text-[#008991]'
                      }`}
                    >
                      {growing ? (
                        <ArrowUpRight className="h-3 w-3" />
                      ) : falling ? (
                        <ArrowDownRight className="h-3 w-3" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                      {n.deltaPct > 0 ? `+${n.deltaPct}%` : `${n.deltaPct}%`}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#635C72]">{n.story}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-[#E5E0EB]/80 pt-2 text-[10px] font-semibold">
                    <span className="text-[#292035]">
                      {formatInt(n.q1)} → {formatInt(n.q2)} menc. (<strong>{formatInt(n.total)}</strong> en {dynPeriodLabel})
                    </span>
                    <span>
                      <strong className="text-emerald-700">+{n.posPct}%</strong> ·{' '}
                      <strong className="text-rose-700">−{n.negPct}%</strong>
                    </span>
                  </div>
                  {prevN && (
                    <div className="mt-1 text-[10px] font-semibold text-[#635C72]">
                      Periodo anterior ({dynPrevLabel}): ritmo{' '}
                      <strong>{prevN.deltaPct > 0 ? `+${prevN.deltaPct}%` : `${prevN.deltaPct}%`}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== PILAR 4: REDISEÑADO DESDE CERO — ¿QUIÉN HABLA Y QUIÉN CRITICA? ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="4"
          tag="Voces y Comunidades"
          icon={Users}
          title={`Quién Impulsa la Conversación y Quién Critica · ${activeSysMeta.short}`}
          subtitle="Radiografía directa sin gráficas confusas: compara cuánto pesan los medios, las instituciones, los ciudadanos y las cuentas pequeñas críticas."
          rightControl={<SystemFilterPills value={activeSystem} onChange={setSystem} compact />}
        />

        <ActorIntelligencePanel
          tiers={activeActorTiers}
          authors={activeAuthors}
          systemCode={activeSystem}
        />
      </section>

      {/* ==================== PILAR 5: DESGLOSE TERRITORIAL (CÍRCULOS RELLENOS POS/NEU/NEG + FILTROS AM/TM/MR) ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="5"
          tag="Desglose Territorial"
          icon={MapPin}
          title={`Qué se Dice por Municipio y Corredor Metropolitano · ${activeSysMeta.short}`}
          subtitle={`Ventana ${windowSlice?.rangeLabel || '30 días'}: cada círculo del mapa se rellena con el porcentaje real de menciones positivas (verde), neutras (gris) y negativas (rojo) en ese corredor.`}
          rightControl={
            <div className="flex flex-wrap items-center gap-2">
              <SystemFilterPills value={activeSystem} onChange={setSystem} compact />
              <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
                <button
                  type="button"
                  onClick={() => setTerritoryView('map')}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    territoryView === 'map'
                      ? 'bg-[#008991] text-white'
                      : 'text-[#635C72] hover:text-[#292035]'
                  }`}
                >
                  Mapa de Corredores
                </button>
                <button
                  type="button"
                  onClick={() => setTerritoryView('bars')}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    territoryView === 'bars'
                      ? 'bg-[#008991] text-white'
                      : 'text-[#635C72] hover:text-[#292035]'
                  }`}
                >
                  Barras Volumen
                </button>
              </div>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            {territoryView === 'map' ? (
              <MetroCorridorGeoMap
                corridors={activeCorridors}
                selectedIdx={selectedCorridorIdx}
                onSelect={setSelectedCorridorIdx}
                systemCode={activeSystem}
              />
            ) : (
              <div className="h-[300px] w-full rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={territoryChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                    <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#292035', fontWeight: 600 }} />
                    <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                    <Tooltip formatter={(val, name) => [`${formatInt(val)} menciones`, name]} />
                    <Bar dataKey="mentions" name="Menciones totales" fill={activeSysMeta.color} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="positive" name="A favor" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="negative" name="En contra" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="min-w-0 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            {activeCorridors.map((ter, idx) => {
              const total = ter.mentions || 1;
              const posPct = Number(((ter.positive / total) * 100).toFixed(1));
              const negPct = Number(((ter.negative / total) * 100).toFixed(1));
              const neuPct = Math.max(0, Number((100 - posPct - negPct).toFixed(1)));
              return (
                <button
                  type="button"
                  key={ter.corridor}
                  onClick={() => {
                    setTerritoryView('map');
                    setSelectedCorridorIdx(idx);
                  }}
                  className={`rounded-xl border p-3.5 text-left text-xs transition ${
                    selectedCorridorIdx === idx
                      ? 'border-[#682C7C] bg-[#682C7C]/5 ring-1 ring-[#682C7C]/30'
                      : 'border-[#E5E0EB] bg-[#F7F6FA]/70 hover:border-[#008991]/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-[#292035]">{ter.corridor}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                      {formatInt(ter.mentions)} menc. · {formatReach(ter.reach)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#635C72]">{ter.dominantTheme}</p>
                  <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div style={{ width: `${posPct}%` }} className="bg-emerald-500" />
                    <div style={{ width: `${neuPct}%` }} className="bg-slate-400" />
                    <div style={{ width: `${negPct}%` }} className="bg-rose-500" />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold">
                    <span className="text-[#008991]">{ter.sentimentTag}</span>
                    <span>
                      <strong className="text-emerald-700">+{ter.positive}</strong> ·{' '}
                      <strong className="text-rose-700">−{ter.negative}</strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== PILAR 6: HOJA DE RUTA Y DECISIONES (FILTRABLE AM / TM / MR) ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="6"
          tag="Decisiones y Hoja de Ruta"
          icon={AlertOctagon}
          title={`Qué Amplificar, Qué Responder y Qué Ignorar · ${activeSysMeta.short}`}
          subtitle="Recomendaciones prácticas listas para ejecutar en comunicación digital según el proyecto seleccionado."
          rightControl={<SystemFilterPills value={activeSystem} onChange={setSystem} compact />}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Amplificar */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              <Megaphone className="h-4 w-4" /> Qué Amplificar (Ofensiva)
            </div>
            <div className="space-y-2.5">
              {(activeActions?.amplify || []).map((item) => (
                <div key={item.title || item.topic} className="rounded-xl border border-emerald-200/80 bg-white p-3 text-xs">
                  <div className="font-bold text-[#292035]">{item.title || item.topic}</div>
                  <div className="mt-1 text-[10px] font-extrabold text-emerald-700">{item.channel}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Contrarrestar */}
          <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-800">
              <ShieldAlert className="h-4 w-4" /> Qué Responder (Defensiva)
            </div>
            <div className="space-y-2.5">
              {(activeActions?.counter || []).map((item) => (
                <div key={item.title || item.topic} className="rounded-xl border border-rose-200/80 bg-white p-3 text-xs">
                  <div className="font-bold text-[#292035]">{item.title || item.topic}</div>
                  <div className="mt-1 text-[10px] font-extrabold text-rose-700">{item.channel}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Ignorar */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
              <Ban className="h-4 w-4" /> Qué Ignorar / Filtrar
            </div>
            <div className="space-y-2.5">
              {(activeActions?.ignore || []).map((item) => (
                <div key={item.title || item.topic} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div className="font-bold text-[#292035]">{item.title || item.topic}</div>
                  <div className="mt-1 text-[10px] font-extrabold text-slate-600">{item.channel}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
