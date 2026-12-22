import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowDownRight,
  ArrowUpRight,
  Ban,
  Compass,
  Flame,
  Info,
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
  AuthorInfluenceScatterChart,
  ChannelPolarityMatrixChart,
  EmotionRadarChart,
  MetroCorridorGeoMap,
  NarrativeMomentumMatrixChart,
} from './ListeningAdvancedCharts';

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
  const {
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
  } = props;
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

export default function StrategicIntelligenceView({ data, prevCut = null }) {
  const report = data?.strategicReport;
  const w30 = data?.window30d;
  const [sovScope, setSovScope] = useState('gt'); // 'gt' | 'global'
  const [sovMetric, setSovMetric] = useState('mentions'); // 'mentions' | 'reach'
  const [activeSovIdx, setActiveSovIdx] = useState(0);
  const [sentimentScope, setSentimentScope] = useState('direct'); // 'direct' | 'gt'
  const [narrativeView, setNarrativeView] = useState('quadrant'); // 'quadrant' | 'bars'
  const [territoryView, setTerritoryView] = useState('map'); // 'map' | 'bars'
  const [selectedCorridorIdx, setSelectedCorridorIdx] = useState(2);
  const [hoveredNarrativeId, setHoveredNarrativeId] = useState(null);

  if (!report || !w30) return null;

  const q1Label = data?.meta?.windows?.w30?.q1Label || '1ª quincena';
  const q2Label = data?.meta?.windows?.w30?.q2Label || '2ª quincena';
  const prevCutShort = prevCut?.cutDate
    ? `${Number(prevCut.cutDate.slice(8))} ${
        ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][
          Number(prevCut.cutDate.slice(5, 7)) - 1
        ] || ''
      }`
    : '';
  const currentCutDate = data?.meta?.windows?.w30?.cutDate || '';
  const currentCutShort = currentCutDate
    ? `${Number(currentCutDate.slice(8))} ${
        ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][
          Number(currentCutDate.slice(5, 7)) - 1
        ] || ''
      }`
    : 'hoy';
  const prevSystemsList = sovScope === 'gt' ? prevCut?.gtSystems || [] : prevCut?.globalSystems || [];
  const prevSystemMap = new Map(prevSystemsList.map((s) => [s.system, s]));
  const prevNarrativeMap = new Map((prevCut?.narratives || []).map((n) => [n.id, n]));

  const {
    pillar1_shareOfVoice: p1,
    pillar2_sentimentEvents: p2Events,
    pillar3_narrativeTrajectories: p3,
    pillar4_actorMap: p4,
    pillar5_territorialBreakdown: p5,
    pillar6_strategicActions: p6,
  } = report;

  const sovList = sovScope === 'gt' ? p1.gtSystems : p1.globalSystems;
  const sovTotal = sovScope === 'gt' ? p1.gtTotalMentions : p1.globalTotalMentions;
  const sovTotalReach = sovList.reduce((s, item) => s + (item.reach || 0), 0) || 1;
  const sovChartData = sovList.map((item) => ({
    ...item,
    reachSharePct: Number((((item.reach || 0) / sovTotalReach) * 100).toFixed(1)),
  }));
  const activeSovItem = sovChartData[activeSovIdx] || sovChartData[0];

  const sentimentSeries = (w30.dailySeries || []).map((d) =>
    sentimentScope === 'direct'
      ? {
          shortDate: d.shortDate,
          date: d.date,
          mentions: d.directMentions,
          positive: d.directPositive,
          negative: -(d.directNegative || 0),
          negativeAbs: d.directNegative || 0,
          net: d.directNet || 0,
        }
      : {
          shortDate: d.shortDate,
          date: d.date,
          mentions: d.gtMentions,
          positive: d.gtPositive,
          negative: -(d.gtNegative || 0),
          negativeAbs: d.gtNegative || 0,
          net: d.gtNet || 0,
        }
  );

  const trajectoryChartData = p3.map((n) => ({
    id: n.id,
    name: n.name.length > 26 ? `${n.name.slice(0, 26)}…` : n.name,
    fullName: n.name,
    q1: n.q1,
    q2: n.q2,
    deltaPct: n.deltaPct,
  }));

  const actorChartData = p4.tiers.map((t) => ({
    tier: t.tier
      .replace('Medios Tradicionales y Digitales', 'Medios')
      .replace('Actores Institucionales', 'Institucionales')
      .replace('Voces Ciudadanas / Creadores', 'Ciudadanos / Creadores')
      .replace('Micro-cuentas <1k seg. (X)', 'Micro <1k (X)'),
    fullTier: t.tier,
    count: t.count,
    sharePct: t.sharePct,
    negativeRatePct: t.negativeRatePct,
    positiveCount: t.positiveCount,
    negativeCount: t.negativeCount,
    neutralCount: t.neutralCount,
  }));

  const territoryChartData = p5.map((t) => ({
    shortName: t.corridor.split('·')[0].trim(),
    corridor: t.corridor,
    mentions: t.mentions,
    positive: t.positive,
    negative: t.negative,
    reach: t.reach,
  }));

  return (
    <div className="space-y-5">
      {/* ==================== PILAR 1: SHARE OF VOICE ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="1"
          tag="Share of Voice"
          icon={PieIcon}
          title="Share of Voice: MetroRiel vs. Sistemas Competidores en Movilidad"
          subtitle="Comparación interactiva de participación en conversación, alcance y tono dominante (diferencia entre % positivas y % negativas)."
          rightControl={
            <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
              <button
                type="button"
                onClick={() => setSovScope('gt')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  sovScope === 'gt' ? 'bg-[#682C7C] text-white' : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Solo Guatemala ({formatInt(p1.gtTotalMentions)})
              </button>
              <button
                type="button"
                onClick={() => setSovScope('global')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  sovScope === 'global' ? 'bg-[#682C7C] text-white' : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Universo sin geo ({formatInt(p1.globalTotalMentions)})
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 flex flex-col items-center justify-center rounded-2xl border border-[#E5E0EB] bg-gradient-to-b from-[#FAF8FC] to-white p-4 lg:col-span-5">
            {/* Metric toggle inside Donut panel */}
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
                    onClick={(_, idx) => setActiveSovIdx(idx)}
                    className="cursor-pointer outline-none"
                  >
                    {sovChartData.map((entry, idx) => (
                      <Cell
                        key={entry.system}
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
                          <div className="font-extrabold text-cyan-200">{item.system}</div>
                          <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                            <div>
                              Participación: <strong>{pct}%</strong>
                            </div>
                            <div>Menciones: <strong>{formatInt(item.mentions)}</strong></div>
                            <div className="text-cyan-300">Alcance: <strong>{formatReach(item.reach)}</strong></div>
                            <div className="border-t border-white/15 pt-1 text-[10px]">
                              <span className="text-emerald-300">+{item.posPct}% pos</span> ·{' '}
                              <span className="text-rose-300">−{item.negPct}% neg</span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Live Center HUD inside the Donut hole */}
              {activeSovItem && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="max-w-[118px] truncate text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
                    {activeSovItem.system.split(' / ')[0]}
                  </span>
                  <span
                    className="text-2xl font-black tabular-nums leading-tight"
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
              {sovMetric === 'reach'
                ? `Base comparada: ${formatReach(sovTotalReach)} de alcance entre los 3 sistemas`
                : `Base comparada: ${formatInt(sovTotal)} menciones directas entre los 3 sistemas`}
              {' · '}
              <span className="text-[#682C7C]">pasa o haz clic para enfocar</span>
            </p>
          </div>

          <div className="min-w-0 space-y-3 lg:col-span-7">
            {sovChartData.map((item, idx) => {
              const prevSys = prevSystemMap.get(item.system);
              const sovDelta = prevSys ? Number((item.sovPct - prevSys.sovPct).toFixed(1)) : null;
              const netDelta = prevSys
                ? Number((item.netSentimentPp - prevSys.netSentimentPp).toFixed(1))
                : null;
              const isSelected = activeSovIdx === idx;
              const activeBarPct = sovMetric === 'reach' ? item.reachSharePct : item.sovPct;
              const toneLabel =
                item.netSentimentPp > 1.5
                  ? `Apoyo (+${item.netSentimentPp} pts)`
                  : item.netSentimentPp < -1.5
                  ? `Crítica (${item.netSentimentPp} pts)`
                  : `Equilibrado (${item.netSentimentPp} pts)`;
              return (
                <div
                  key={item.system}
                  onMouseEnter={() => setActiveSovIdx(idx)}
                  onClick={() => setActiveSovIdx(idx)}
                  className={`cursor-pointer rounded-xl border p-3.5 text-xs transition ${
                    isSelected
                      ? 'border-[#682C7C] bg-white shadow-sm ring-2 ring-[#682C7C]/15'
                      : 'border-[#E5E0EB] bg-[#F7F6FA]/70 hover:border-[#682C7C]/45'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm font-extrabold text-[#292035]">{item.system}</span>
                      <span className="rounded-full bg-[#F7F6FA] px-2 py-0.5 text-[11px] font-extrabold text-[#682C7C] ring-1 ring-[#E5E0EB]">
                        {activeBarPct}% {sovMetric === 'reach' ? 'Alcance' : 'SoV'}
                      </span>
                      {sovDelta !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                            sovDelta > 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : sovDelta < 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {sovDelta > 0 ? `+${sovDelta}` : sovDelta} pp vs {prevCutShort}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-bold tabular-nums">
                      <span className="text-[#292035]">{formatInt(item.mentions)} menc.</span>
                      <span className="text-[#008991]">{formatReach(item.reach)} alc.</span>
                      <span
                        title="Diferencia entre % de menciones positivas y % de menciones negativas"
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          item.netSentimentPp >= 0
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                        }`}
                      >
                        {toneLabel}
                        {netDelta !== null && netDelta !== 0 ? ` (${netDelta > 0 ? '+' : ''}${netDelta})` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${activeBarPct}%`, backgroundColor: item.color }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#635C72]">
                    <span>{item.role}</span>
                    <span className="shrink-0 font-semibold">
                      <strong className="text-emerald-700">+{item.posPct}% pos</strong> ·{' '}
                      <strong className="text-rose-700">−{item.negPct}% neg</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 border-t border-[#E5E0EB] pt-5">
          <ChannelPolarityMatrixChart platforms={w30.platforms || []} />
        </div>
      </section>

      {/* ==================== PILAR 2: SENTIMIENTO EN EL TIEMPO + EVENTOS ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="2"
          tag="Pulso Emocional y Coyuntura"
          icon={TrendingUp}
          title="Sentimiento en el Tiempo Vinculado a Hitos y Debates"
          subtitle="Comparación diaria entre menciones positivas (hacia arriba), negativas (hacia abajo) y saldo neto diario conectado con hechos reales."
          rightControl={
            <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
              <button
                type="button"
                onClick={() => setSentimentScope('direct')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  sentimentScope === 'direct'
                    ? 'bg-[#008991] text-white'
                    : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Directo MetroRiel / FEGUA ({formatInt(w30.summary.directMentions)})
              </button>
              <button
                type="button"
                onClick={() => setSentimentScope('gt')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  sentimentScope === 'gt'
                    ? 'bg-[#008991] text-white'
                    : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Ecosistema GT ({formatInt(w30.summary.gtMentions)})
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="h-[310px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={sentimentSeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                  <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={2} />
                  <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                  <ReferenceLine y={0} stroke="#292035" strokeOpacity={0.35} />
                  <ReferenceLine x="20 nov" stroke="#682C7C" strokeDasharray="3 3" strokeOpacity={0.45} />
                  <ReferenceLine x="09 dic" stroke="#DC2626" strokeDasharray="3 3" strokeOpacity={0.55} />
                  <ReferenceLine x="16 dic" stroke="#F59E0B" strokeDasharray="3 3" strokeOpacity={0.55} />
                  <Tooltip
                    formatter={(val, name) => {
                      if (name === 'Negativas') return [formatInt(Math.abs(val)), name];
                      return [formatInt(val), name];
                    }}
                  />
                  <Bar dataKey="positive" name="Positivas" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="negative" name="Negativas" fill="#DC2626" radius={[0, 0, 4, 4]} />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Saldo neto (Pos − Neg)"
                    stroke="#682C7C"
                    strokeWidth={2.5}
                    dot={{ r: 2.5 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-1.5 text-[10px] font-semibold text-[#635C72]">
              Líneas verticales punteadas marcan coyunturas clave: <strong>20 nov</strong> (catastro FEGUA), <strong>09 dic</strong> (pico vial GT / costos) y <strong>16 dic</strong> (debate presupuestario).
            </p>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <EmotionRadarChart
              emotions={w30.emotions}
              prevEmotions={prevCut?.emotions || null}
              prevCutLabel={prevCutShort}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {p2Events.map((ev) => (
            <div
              key={ev.date}
              className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-extrabold text-[#682C7C]">{ev.shortDate}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                  {ev.directMentions} dir.
                </span>
              </div>
              <h3 className="mt-1.5 font-bold text-[#292035]">{ev.title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{ev.driver}</p>
              <div className="mt-2 text-[10px] font-bold text-rose-700">{ev.tone}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== PILAR 3: NARRATIVAS Y TRAYECTORIA Q1 VS Q2 ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="3"
          tag="Narrativas en Evolución"
          icon={Flame}
          title="Las 6 Historias que Dominan el Debate y cuáles están Creciendo"
          subtitle={`Comparación empírica entre la 1ª quincena (${q1Label}) y la 2ª quincena (${q2Label}) sobre cada eje narrativo${
            prevCutShort ? ` · incluye vector de evolución desde el corte del ${prevCutShort}.` : '.'
          }`}
          rightControl={
            <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
              <button
                type="button"
                onClick={() => setNarrativeView('quadrant')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  narrativeView === 'quadrant'
                    ? 'bg-[#682C7C] text-white'
                    : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Cuadrante Momentum
              </button>
              <button
                type="button"
                onClick={() => setNarrativeView('bars')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  narrativeView === 'bars'
                    ? 'bg-[#682C7C] text-white'
                    : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Comparativa Q1 vs Q2
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            {narrativeView === 'quadrant' ? (
              <NarrativeMomentumMatrixChart
                narratives={p3}
                prevNarratives={prevCut?.narratives || []}
                prevCutLabel={prevCutShort}
                currentCutLabel={currentCutShort}
                activeId={hoveredNarrativeId}
                onHoverId={setHoveredNarrativeId}
              />
            ) : (
              <div className="h-[320px] w-full rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-3">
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
                      dataKey="id"
                      width={36}
                      tick={{ fontSize: 11, fontWeight: 700, fill: '#292035' }}
                    />
                    <Tooltip
                      formatter={(val, name) => [formatInt(val), name]}
                      labelFormatter={(id) => trajectoryChartData.find((x) => x.id === id)?.fullName || id}
                    />
                    <Bar dataKey="q1" name={`1ª Quincena (${q1Label})`} fill="#94A3B8" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="q2" name={`2ª Quincena (${q2Label})`} fill="#682C7C" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="min-w-0 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-7">
            {p3.map((n) => {
              const growing = n.deltaPct > 2;
              const falling = n.deltaPct < -10;
              const prevN = prevNarrativeMap.get(n.id);
              const momDiff = prevN ? Number((n.deltaPct - prevN.deltaPct).toFixed(1)) : null;
              const currNet = Number(((n.posPct || 0) - (n.negPct || 0)).toFixed(1));
              const prevNet = prevN
                ? prevN.netPp !== undefined
                  ? Number(prevN.netPp)
                  : Number(((prevN.posPct || 0) - (prevN.negPct || 0)).toFixed(1))
                : null;
              const netDiff = prevNet !== null ? Number((currNet - prevNet).toFixed(1)) : null;
              const isHighlighted = hoveredNarrativeId === n.id;
              return (
                <div
                  key={n.id}
                  onMouseEnter={() => setHoveredNarrativeId(n.id)}
                  onMouseLeave={() => setHoveredNarrativeId(null)}
                  className={`rounded-xl border p-3 text-xs transition ${
                    isHighlighted
                      ? 'border-[#682C7C] bg-[#682C7C]/5 shadow-sm'
                      : 'border-[#E5E0EB] bg-[#F7F6FA]/70 hover:border-[#682C7C]/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold text-[#682C7C]">{n.id}</span>
                      <h3 className="font-bold text-[#292035]">{n.name}</h3>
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
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold">
                    <span className="text-[#292035]">
                      Q1: {n.q1} → Q2: {n.q2} ({formatInt(n.total)} tot.)
                    </span>
                    <span className="text-rose-700">
                      +{n.posPct}% pos · -{n.negPct}% neg
                    </span>
                  </div>
                  {prevN && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t border-[#E5E0EB]/80 pt-1.5 text-[10px] font-bold tabular-nums">
                      <span className="text-[#635C72]">vs {prevCutShort}:</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-1.5 py-0.5 ${
                            momDiff > 0
                              ? 'bg-amber-50 text-amber-800'
                              : momDiff < 0
                              ? 'bg-sky-50 text-sky-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          Mom. {momDiff > 0 ? `+${momDiff}` : momDiff} pp
                        </span>
                        {netDiff !== null && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 ${
                              netDiff > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : netDiff < 0
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Saldo {netDiff > 0 ? `+${netDiff}` : netDiff} pp
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== PILAR 4: MAPA DE ACTORES Y CUENTAS ATÍPICAS ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="4"
          tag="Mapa de Actores y Comunidades"
          icon={Users}
          title={`Quién Impulsa la Conversación Directa (Muestra ${p4.sampleSize} Autores MetroRiel / FEGUA)`}
          subtitle="Contraste estructural entre medios tradicionales, actores institucionales, voces políticas/ciudadanas y micro-cuentas de alta fricción en X."
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={actorChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                  <XAxis dataKey="tier" tick={{ fontSize: 10, fill: '#292035', fontWeight: 600 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#635C72' }} />
                  <YAxis yAxisId="right" orientation="right" unit="%" tick={{ fontSize: 11, fill: '#DC2626' }} />
                  <Tooltip
                    labelFormatter={(lbl) => actorChartData.find((a) => a.tier === lbl)?.fullTier || lbl}
                  />
                  <Bar yAxisId="left" dataKey="count" name="Autores en muestra" fill="#682C7C" radius={[6, 6, 0, 0]} />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="negativeRatePct"
                    name="% Mención negativa"
                    stroke="#DC2626"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 space-y-2">
              {p4.tiers.map((t) => (
                <div key={t.tier} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#292035]">{t.tier}</span>
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="text-[#682C7C]">{t.count} autores ({t.sharePct}%)</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] ${
                          t.negativeRatePct > 50
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {t.negativeRatePct}% neg.
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-[#635C72]">
                    Ejemplos: {t.examples.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 space-y-3 lg:col-span-6">
            <AuthorInfluenceScatterChart authors={p4.topAuthorsSample || w30.topAuthors || []} />

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-rose-800">
                <ShieldAlert className="h-4 w-4" />
                Foco de fricción: Micro-cuentas &lt;1.000 seg. y perfiles atípicos en X
              </div>
              <p className="mt-1 text-[11px] text-rose-900/90">
                Mientras medios e instituciones registran <strong>0%–4,8%</strong> de negatividad, el bloque micro en X alcanza <strong>91,7%</strong> de ataques negativos con audiencias mínimas:
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {p4.lowAuthorityCritics.map((c) => (
                  <div key={c.handle} className="rounded-lg border border-rose-200/80 bg-white p-2.5">
                    <div className="flex items-center justify-between font-bold text-[#292035]">
                      <span>{c.handle}</span>
                      <span className="text-[10px] text-rose-700">{c.followers} seg. · Inf. {c.score}/10</span>
                    </div>
                    <p className="mt-1 text-[10px] text-[#635C72]">{c.pattern}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] p-3 text-[11px] leading-relaxed text-[#635C72]">
              <Info className="mr-1.5 inline h-3.5 w-3.5 text-[#008991]" />
              <strong>Rigor metodológico:</strong> {p4.methodCaveat}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PILAR 5: DESGLOSE TERRITORIAL POR CORREDOR ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="5"
          tag="Desglose Territorial"
          icon={MapPin}
          title="Qué se Dice por Municipio y Corredor Metropolitano"
          subtitle="Menciones, alcance y preocupaciones verificadas en los cuatro ejes territoriales que rodean al MetroRiel (las categorías pueden traslaparse si una nota cita dos zonas)."
          rightControl={
            <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
              <button
                type="button"
                onClick={() => setTerritoryView('map')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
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
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  territoryView === 'bars'
                    ? 'bg-[#008991] text-white'
                    : 'text-[#635C72] hover:text-[#292035]'
                }`}
              >
                Comparativa Volumen
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            {territoryView === 'map' ? (
              <MetroCorridorGeoMap
                corridors={p5}
                selectedIdx={selectedCorridorIdx}
                onSelect={setSelectedCorridorIdx}
              />
            ) : (
              <div className="h-[300px] w-full rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={territoryChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                    <XAxis dataKey="shortName" tick={{ fontSize: 10, fill: '#292035', fontWeight: 600 }} />
                    <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                    <Tooltip formatter={(val, name) => [formatInt(val), name]} />
                    <Bar dataKey="mentions" name="Menciones totales" fill="#008991" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="negative" name="Negativas" fill="#DC2626" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="positive" name="Positivas" fill="#059669" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="min-w-0 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            {p5.map((ter, idx) => (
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
                <div className="mt-2 rounded-lg bg-white p-2 text-[10px] text-[#292035] ring-1 ring-[#E5E0EB]/80">
                  <strong className="text-[#682C7C]">Lectura estratégica:</strong> {ter.relevanceToMetroriel}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold">
                  <span className="text-[#008991]">{ter.sentimentTag}</span>
                  <span className="text-[#635C72]">+{ter.positive} pos · -{ter.negative} neg</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== PILAR 6: MATRIZ DE DECISIONES (AMPLIFICAR / CONTRARRESTAR / IGNORAR) ==================== */}
      <section className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
        <PillarHeader
          number="6"
          tag="Alertas y Hoja de Ruta"
          icon={AlertOctagon}
          title="Matriz de Decisiones: Qué Amplificar, Qué Contrarrestar y Qué Ignorar"
          subtitle="Traducción directa de la escucha digital en decisiones operativas de comunicación política y reputacional."
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Amplificar */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              <Megaphone className="h-4 w-4" /> Qué Amplificar (Ofensiva)
            </div>
            <div className="space-y-2.5">
              {p6.amplify.map((item) => (
                <div key={item.title} className="rounded-xl border border-emerald-200/80 bg-white p-3 text-xs">
                  <div className="font-bold text-[#292035]">{item.title}</div>
                  <div className="mt-1 text-[10px] font-extrabold text-emerald-700">{item.channel}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Contrarrestar */}
          <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-800">
              <ShieldAlert className="h-4 w-4" /> Qué Contrarrestar (Defensiva)
            </div>
            <div className="space-y-2.5">
              {p6.counter.map((item) => (
                <div key={item.title} className="rounded-xl border border-rose-200/80 bg-white p-3 text-xs">
                  <div className="font-bold text-[#292035]">{item.title}</div>
                  <div className="mt-1 text-[10px] font-extrabold text-rose-700">{item.channel}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Ignorar */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700">
              <Ban className="h-4 w-4" /> Qué Ignorar / Filtrar (Higiene)
            </div>
            <div className="space-y-2.5">
              {p6.ignore.map((item) => (
                <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div className="font-bold text-[#292035]">{item.title}</div>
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
