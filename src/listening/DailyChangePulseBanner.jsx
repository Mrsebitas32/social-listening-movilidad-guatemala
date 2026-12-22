import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  HeartPulse,
  Minus,
  Radio,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatInt, formatReach } from './listeningUtils';

function formatSigned(val, suffix = '') {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const rounded = Number(val.toFixed(1));
  if (rounded > 0) return `+${rounded}${suffix}`;
  if (rounded < 0) return `${rounded}${suffix}`;
  return `0${suffix}`;
}

function MiniSparkline({ values = [], color = '#008991' }) {
  if (!values.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const w = 78;
  const h = 24;
  const pts = values
    .map((v, i) => {
      const x = (i / Math.max(values.length - 1, 1)) * (w - 4) + 2;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const lastX = w - 2;
  const lastY = h - 3 - ((values[values.length - 1] - min) / span) * (h - 6);

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
      <circle cx={lastX} cy={lastY} r="3" fill={color} />
    </svg>
  );
}

export default function DailyChangePulseBanner({
  data,
  selectedPrevCutDate,
  onSelectPrevCutDate,
  onJumpSection,
}) {
  const history = data?.snapshotsHistory || [];
  const w30 = data?.window30d;
  const dailySeries = w30?.dailySeries || [];

  const analysis = useMemo(() => {
    if (!w30) return null;

    const latestCut = history.length ? history[history.length - 1] : null;
    const availablePrevCuts = history.length > 1 ? history.slice(0, -1) : [];
    const prevCut =
      availablePrevCuts.find((c) => c.cutDate === selectedPrevCutDate) ||
      availablePrevCuts[availablePrevCuts.length - 1] ||
      null;

    // 1. Last closed day vs 30d daily average
    const lastDay = dailySeries[dailySeries.length - 1] || null;
    const prevDay = dailySeries[dailySeries.length - 2] || null;
    const avg30Mentions =
      dailySeries.length > 0
        ? dailySeries.reduce((s, d) => s + (d.mentions || 0), 0) / dailySeries.length
        : 0;
    const avg30Direct =
      dailySeries.length > 0
        ? dailySeries.reduce((s, d) => s + (d.directMentions || 0), 0) / dailySeries.length
        : 0;

    const lastDayVsAvgPct =
      lastDay && avg30Mentions > 0
        ? Number((((lastDay.mentions - avg30Mentions) / avg30Mentions) * 100).toFixed(1))
        : 0;
    const lastDayState =
      lastDayVsAvgPct >= 25
        ? { label: 'Pico diario', tone: 'amber' }
        : lastDayVsAvgPct <= -25
        ? { label: 'Jornada en calma', tone: 'slate' }
        : { label: 'Actividad habitual', tone: 'teal' };

    // 2. MetroRiel GT SoV & Sentiment shift vs prevCut
    const currMetroGt = latestCut?.gtSystems?.find((s) => /metroriel/i.test(s.system)) || null;
    const prevMetroGt = prevCut?.gtSystems?.find((s) => /metroriel/i.test(s.system)) || null;
    const metroSovDelta =
      currMetroGt && prevMetroGt ? Number((currMetroGt.sovPct - prevMetroGt.sovPct).toFixed(1)) : null;
    const metroNetDelta =
      currMetroGt && prevMetroGt
        ? Number((currMetroGt.netSentimentPp - prevMetroGt.netSentimentPp).toFixed(1))
        : null;

    const currAeroGt = latestCut?.gtSystems?.find((s) => /aerometro/i.test(s.system)) || null;
    const prevAeroGt = prevCut?.gtSystems?.find((s) => /aerometro/i.test(s.system)) || null;
    const aeroSovDelta =
      currAeroGt && prevAeroGt ? Number((currAeroGt.sovPct - prevAeroGt.sovPct).toFixed(1)) : null;

    // 3. Biggest emotional shift between cuts
    let topEmotionMover = null;
    if (latestCut?.emotions?.items && prevCut?.emotions?.items) {
      const prevMap = new Map(prevCut.emotions.items.map((e) => [e.key, e]));
      for (const em of latestCut.emotions.items) {
        const pEm = prevMap.get(em.key);
        if (!pEm) continue;
        const deltaPp = Number((em.pct - pEm.pct).toFixed(1));
        if (!topEmotionMover || Math.abs(deltaPp) > Math.abs(topEmotionMover.deltaPp)) {
          topEmotionMover = {
            ...em,
            prevPct: pEm.pct,
            deltaPp,
          };
        }
      }
    }
    const dominantEmotion = w30.emotions?.items?.[0] || null;
    const frictionDeltaPp =
      latestCut && prevCut
        ? Number((latestCut.emotions.negativeGroupPct - prevCut.emotions.negativeGroupPct).toFixed(1))
        : null;

    // 4. Biggest narrative pivot between cuts (Pilar 3)
    let topNarrativeMover = null;
    if (latestCut?.narratives && prevCut?.narratives) {
      const prevNMap = new Map(prevCut.narratives.map((n) => [n.id, n]));
      for (const n of latestCut.narratives) {
        const pn = prevNMap.get(n.id);
        if (!pn) continue;
        const momDelta = Number((n.deltaPct - pn.deltaPct).toFixed(1));
        const netDelta = Number((n.netPp - pn.netPp).toFixed(1));
        const flippedToGrowth = pn.deltaPct <= 0 && n.deltaPct > 0;
        const score = Math.abs(momDelta) + (flippedToGrowth ? 15 : 0);
        if (!topNarrativeMover || score > topNarrativeMover.score) {
          topNarrativeMover = {
            ...n,
            prevDeltaPct: pn.deltaPct,
            prevNetPp: pn.netPp,
            momDelta,
            netDelta,
            flippedToGrowth,
            score,
          };
        }
      }
    }

    // 5. Total universe delta between cuts
    const totalDelta =
      latestCut && prevCut ? latestCut.summary.totalMentions - prevCut.summary.totalMentions : null;
    const directDelta =
      latestCut && prevCut ? latestCut.summary.directMentions - prevCut.summary.directMentions : null;

    // Auto-generated executive takeaway
    const insights = [];
    if (currMetroGt && prevMetroGt && metroSovDelta !== null) {
      insights.push(
        `MetroRiel pasó de ${prevMetroGt.sovPct}% a ${currMetroGt.sovPct}% de Share of Voice en GT (${formatSigned(
          metroSovDelta,
          ' pp'
        )}) con un saldo neto de ${currMetroGt.netSentimentPp} pp (${formatSigned(metroNetDelta, ' pp')})`
      );
    }
    if (currAeroGt && aeroSovDelta !== null && Math.abs(aeroSovDelta) >= 0.5) {
      insights.push(
        `AeroMetro ${aeroSovDelta > 0 ? 'subió' : 'cedió'} a ${currAeroGt.sovPct}% SoV (${formatSigned(
          aeroSovDelta,
          ' pp'
        )})`
      );
    }
    if (topNarrativeMover) {
      insights.push(
        topNarrativeMover.flippedToGrowth
          ? `${topNarrativeMover.id} (${topNarrativeMover.name.split(' ')[0]}) revirtió su caída y pasó a expansión (${formatSigned(
              topNarrativeMover.prevDeltaPct,
              '%'
            )} → ${formatSigned(topNarrativeMover.deltaPct, '%')})`
          : `el mayor giro narrativo fue ${topNarrativeMover.id} (${formatSigned(
              topNarrativeMover.prevDeltaPct,
              '%'
            )} → ${formatSigned(topNarrativeMover.deltaPct, '%')})`
      );
    }

    const headlineText =
      insights.length > 0
        ? `Desde el corte del ${prevCut?.cutDate?.slice(8)} ${
            ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][
              Number(prevCut?.cutDate?.slice(5, 7)) - 1
            ] || ''
          }: ${insights.join('; ')}.`
        : `Último día cerrado (${lastDay?.shortDate}): ${formatInt(lastDay?.mentions || 0)} menciones totales (${formatSigned(
            lastDayVsAvgPct,
            '%'
          )} vs promedio 30d).`;

    return {
      latestCut,
      prevCut,
      availablePrevCuts,
      lastDay,
      prevDay,
      avg30Mentions: Math.round(avg30Mentions),
      avg30Direct: Number(avg30Direct.toFixed(1)),
      lastDayVsAvgPct,
      lastDayState,
      recent7Mentions: dailySeries.slice(-7).map((d) => d.mentions || 0),
      currMetroGt,
      prevMetroGt,
      metroSovDelta,
      metroNetDelta,
      topEmotionMover,
      dominantEmotion,
      frictionDeltaPp,
      topNarrativeMover,
      totalDelta,
      directDelta,
      headlineText,
    };
  }, [w30, history, selectedPrevCutDate, dailySeries]);

  if (!analysis) return null;

  const {
    latestCut,
    prevCut,
    availablePrevCuts,
    lastDay,
    avg30Mentions,
    lastDayVsAvgPct,
    lastDayState,
    recent7Mentions,
    currMetroGt,
    prevMetroGt,
    metroSovDelta,
    metroNetDelta,
    topEmotionMover,
    dominantEmotion,
    frictionDeltaPp,
    topNarrativeMover,
    headlineText,
  } = analysis;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#682C7C]/20 bg-white shadow-sm">
      {/* Top Executive Market-Ticker Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-white sm:px-5"
        style={{ background: 'linear-gradient(95deg, #292035 0%, #4C1D5E 55%, #006D75 100%)' }}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-1 relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-200">
                Pulso Ejecutivo · ¿Qué cambió desde el último corte?
              </span>
              {prevCut && latestCut && (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
                  {prevCut.cutDate} → {latestCut.cutDate}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-purple-100/95 sm:text-[13px]">
              {headlineText}
            </p>
          </div>
        </div>

        {availablePrevCuts.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-[11px] font-bold ring-1 ring-white/15">
            <Radio className="h-3.5 w-3.5 text-cyan-300" />
            <span className="text-purple-200">Comparar vs:</span>
            <select
              aria-label="Seleccionar corte histórico de comparación"
              value={prevCut?.cutDate || ''}
              onChange={(e) => onSelectPrevCutDate && onSelectPrevCutDate(e.target.value)}
              className="cursor-pointer bg-transparent text-white outline-none"
            >
              {availablePrevCuts.map((c) => (
                <option key={c.cutDate} value={c.cutDate} className="text-[#292035]">
                  Corte {c.cutDate} ({c.label})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 4 Signal Ticker Cards */}
      <div className="grid grid-cols-1 divide-y divide-[#E5E0EB] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {/* Card 1: Last closed day anomaly radar */}
        <button
          type="button"
          onClick={() => onJumpSection && onJumpSection('overview')}
          className="group flex flex-col justify-between p-4 text-left transition hover:bg-[#F7F6FA]/90"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <Activity className="h-3.5 w-3.5 text-[#682C7C]" />
              Último día ({lastDay?.shortDate || '—'})
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                lastDayState.tone === 'amber'
                  ? 'bg-amber-100 text-amber-800'
                  : lastDayState.tone === 'teal'
                  ? 'bg-teal-50 text-[#008991]'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {lastDayState.label}
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-xl font-extrabold tabular-nums text-[#292035]">
                {formatInt(lastDay?.mentions || 0)}{' '}
                <span className="text-xs font-semibold text-[#635C72]">menc.</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold">
                <span
                  className={
                    lastDayVsAvgPct > 10
                      ? 'text-amber-700'
                      : lastDayVsAvgPct < -10
                      ? 'text-slate-600'
                      : 'text-[#008991]'
                  }
                >
                  {formatSigned(lastDayVsAvgPct, '%')} vs prom. 30d ({formatInt(avg30Mentions)}/día)
                </span>
              </div>
            </div>
            <MiniSparkline values={recent7Mentions} color="#682C7C" />
          </div>
          <div className="mt-1.5 text-[10px] text-[#635C72]">
            Alcance día: <strong>{formatReach(lastDay?.reach || 0)}</strong> · MetroRiel directo:{' '}
            <strong>{lastDay?.directMentions ?? 0}</strong>
          </div>
        </button>

        {/* Card 2: MetroRiel Share of Voice & Sentiment Alert */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
              MetroRiel GT · SoV y Tono
            </span>
            {metroSovDelta !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  metroSovDelta < 0
                    ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    : metroSovDelta > 0
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {metroSovDelta < 0 ? (
                  <TrendingDown className="h-3 w-3" />
                ) : metroSovDelta > 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <Minus className="h-3 w-3" />
                )}
                {formatSigned(metroSovDelta, ' pp')}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-extrabold tabular-nums text-[#292035]">
              {currMetroGt?.sovPct ?? '—'}% SoV
            </span>
            <span className="text-xs font-bold text-rose-700 tabular-nums">
              Saldo {currMetroGt?.netSentimentPp ?? '—'} pp
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#635C72]">
            {prevMetroGt ? (
              <>
                Antes: <strong>{prevMetroGt.sovPct}%</strong> ({prevMetroGt.mentions} menc.) · Saldo{' '}
                <strong>{prevMetroGt.netSentimentPp} pp</strong>{' '}
                <span className={metroNetDelta < 0 ? 'font-bold text-rose-700' : 'font-bold text-emerald-700'}>
                  ({formatSigned(metroNetDelta, ' pp')})
                </span>
              </>
            ) : (
              `${formatInt(w30.summary.directMentions)} menciones directas en 30d`
            )}
          </div>
        </div>

        {/* Card 3: Emotional Shift Detector */}
        <button
          type="button"
          onClick={() => onJumpSection && onJumpSection('sentiment')}
          className="group flex flex-col justify-between p-4 text-left transition hover:bg-[#F7F6FA]/90"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <HeartPulse className="h-3.5 w-3.5 text-[#008991]" />
              Pulso Emocional
            </span>
            {frictionDeltaPp !== null && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  frictionDeltaPp > 0.3
                    ? 'bg-rose-50 text-rose-700'
                    : frictionDeltaPp < -0.3
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                Fricción {formatSigned(frictionDeltaPp, ' pp')}
              </span>
            )}
          </div>
          <div className="mt-2">
            <div className="text-base font-extrabold text-[#292035]">
              {topEmotionMover
                ? `${topEmotionMover.label.split(' (')[0]} (${topEmotionMover.pct}%)`
                : dominantEmotion
                ? `${dominantEmotion.label.split(' (')[0]} (${dominantEmotion.pct}%)`
                : '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-[#635C72]">
              {topEmotionMover ? (
                <>
                  Mayor variación entre cortes:{' '}
                  <strong
                    className={
                      topEmotionMover.polarity === 'negative' && topEmotionMover.deltaPp > 0
                        ? 'text-rose-700'
                        : 'text-[#008991]'
                    }
                  >
                    {topEmotionMover.prevPct}% → {topEmotionMover.pct}% (
                    {formatSigned(topEmotionMover.deltaPp, ' pp')})
                  </strong>
                </>
              ) : (
                `Positivas ${w30.emotions?.positiveGroupPct}% vs Fricción ${w30.emotions?.negativeGroupPct}%`
              )}
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-semibold text-[#682C7C] group-hover:underline">
            Ver radar comparativo de emociones →
          </div>
        </button>

        {/* Card 4: Biggest Narrative Pivot (Pilar 3) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              Mayor Giro Narrativo
            </span>
            {topNarrativeMover && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  topNarrativeMover.momDelta >= 0
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-sky-50 text-sky-800'
                }`}
              >
                {topNarrativeMover.momDelta >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {formatSigned(topNarrativeMover.momDelta, ' pp')}
              </span>
            )}
          </div>
          {topNarrativeMover ? (
            <>
              <div className="mt-2 truncate text-sm font-extrabold text-[#292035]" title={topNarrativeMover.name}>
                {topNarrativeMover.id} · {topNarrativeMover.name}
              </div>
              <div className="mt-0.5 text-[11px] text-[#635C72]">
                Aceleración:{' '}
                <strong>
                  {formatSigned(topNarrativeMover.prevDeltaPct, '%')} →{' '}
                  {formatSigned(topNarrativeMover.deltaPct, '%')}
                </strong>
                {' · '}Saldo:{' '}
                <strong className={topNarrativeMover.netDelta < 0 ? 'text-rose-700' : 'text-emerald-700'}>
                  {formatSigned(topNarrativeMover.netDelta, ' pp')}
                </strong>
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#682C7C]">
                <Sparkles className="h-3 w-3" />
                Ver vector de movimiento en Pilar 3 ↓
              </div>
            </>
          ) : (
            <div className="mt-2 text-xs text-[#635C72]">
              A partir del segundo corte diario verás aquí qué narrativa aceleró o cambió de signo.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
