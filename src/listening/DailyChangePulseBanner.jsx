import React, { useMemo } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  HeartPulse,
  Radio,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { formatInt, formatReach } from './listeningUtils';
import { getEmotionFace, SYSTEM_META, SystemAvatar } from './socialBrandMeta';

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function fmtCutShort(iso = '') {
  if (!iso || iso.length < 10) return iso;
  return `${Number(iso.slice(8, 10))} ${MONTHS_ES[Number(iso.slice(5, 7)) - 1] || ''}`;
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

/**
 * Pulso Ejecutivo — Resumen en español claro y directo (cero SoV, cero pp, cero códigos T1..T6).
 */
export default function DailyChangePulseBanner({
  data,
  selectedPrevCutDate,
  onSelectPrevCutDate,
  onJumpSection,
  onSelectSystem,
  activeSystem = 'ALL',
  windowSlice = null,
}) {
  const history = data?.snapshotsHistory || [];
  const w30 = data?.window30d;
  const sysProfile = activeSystem !== 'ALL' ? data?.systemsByCode?.[activeSystem] || null : null;
  const sysMeta = SYSTEM_META[activeSystem] || SYSTEM_META.ALL;
  const dailySeries =
    windowSlice?.active?.dailySeries?.length > 0
      ? windowSlice.active.dailySeries
      : sysProfile?.dailySeries?.length > 0
      ? sysProfile.dailySeries
      : w30?.dailySeries || [];
  const p3Full = data?.strategicReport?.pillar3_narrativeTrajectories || [];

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
    const avg30Mentions =
      dailySeries.length > 0
        ? dailySeries.reduce((s, d) => s + (d.mentions || 0), 0) / dailySeries.length
        : 0;
    const lastDayVsAvgPct =
      lastDay && avg30Mentions > 0
        ? Number((((lastDay.mentions - avg30Mentions) / avg30Mentions) * 100).toFixed(0))
        : 0;
    const lastDayState =
      lastDayVsAvgPct >= 25
        ? { label: 'Día con pico', tone: 'amber' }
        : lastDayVsAvgPct <= -25
        ? { label: 'Día tranquilo', tone: 'slate' }
        : { label: 'Ritmo habitual', tone: 'teal' };

    // 2. AM / TM / MR participation comparison (uses dynamic windowSlice whenever available!)
    const currGt = latestCut?.gtSystems || [];
    const prevGt = prevCut?.gtSystems || [];
    const findSys = (list, rx) => list.find((s) => rx.test(s.system)) || null;

    const amCurr = findSys(currGt, /aerometro/i);
    const amPrev = findSys(prevGt, /aerometro/i);
    const tmCurr = findSys(currGt, /transmetro/i);
    const tmPrev = findSys(prevGt, /transmetro/i);
    const mrCurr = findSys(currGt, /metroriel/i);
    const mrPrev = findSys(prevGt, /metroriel/i);

    const systemsCompare = windowSlice?.sovSystems?.length
      ? windowSlice.sovSystems.map((s) => ({
          code: s.code,
          name: s.code === 'AM' ? 'AeroMetro' : s.code === 'TM' ? 'Transmetro' : 'MetroRiel',
          color: SYSTEM_META[s.code]?.color || s.color,
          pct: s.sovPct,
          prevPct: s.prevSovPct,
          mentions: s.mentions,
          posPct: s.posPct,
          negPct: s.negPct,
        }))
      : [
          {
            code: 'AM',
            name: 'AeroMetro',
            color: SYSTEM_META.AM.color,
            pct: amCurr?.sovPct ?? 0,
            prevPct: amPrev?.sovPct ?? null,
            mentions: amCurr?.mentions ?? 0,
            posPct: amCurr?.posPct ?? 0,
            negPct: amCurr?.negPct ?? 0,
          },
          {
            code: 'TM',
            name: 'Transmetro',
            color: SYSTEM_META.TM.color,
            pct: tmCurr?.sovPct ?? 0,
            prevPct: tmPrev?.sovPct ?? null,
            mentions: tmCurr?.mentions ?? 0,
            posPct: tmCurr?.posPct ?? 0,
            negPct: tmCurr?.negPct ?? 0,
          },
          {
            code: 'MR',
            name: 'MetroRiel',
            color: SYSTEM_META.MR.color,
            pct: mrCurr?.sovPct ?? 0,
            prevPct: mrPrev?.sovPct ?? null,
            mentions: mrCurr?.mentions ?? 0,
            posPct: mrCurr?.posPct ?? 0,
            negPct: mrCurr?.negPct ?? 0,
          },
        ];

    // 3. Dominant emotion & biggest emotional change (100% synced to active time window when ALL!)
    const activeEmotionsObj =
      activeSystem === 'ALL'
        ? windowSlice?.emotions || w30.emotions
        : sysProfile?.emotions || w30.emotions;
    const prevEmotionsObj =
      activeSystem === 'ALL'
        ? windowSlice?.prevEmotions || (windowSlice?.isDefault30d ? prevCut?.emotions : null)
        : null;
    const dominantEmotionRaw = activeEmotionsObj?.items?.[0] || null;
    const dominantEmotion = dominantEmotionRaw
      ? {
          ...dominantEmotionRaw,
          ...getEmotionFace(dominantEmotionRaw.key, dominantEmotionRaw.label),
        }
      : null;

    let topEmotionMover = null;
    if (activeSystem === 'ALL' && activeEmotionsObj?.items && prevEmotionsObj?.items) {
      const prevMap = new Map(prevEmotionsObj.items.map((e) => [e.key, e]));
      for (const em of activeEmotionsObj.items) {
        const pEm = prevMap.get(em.key);
        if (!pEm) continue;
        const diff = Number((em.pct - pEm.pct).toFixed(1));
        if (!topEmotionMover || Math.abs(diff) > Math.abs(topEmotionMover.diff)) {
          topEmotionMover = {
            ...em,
            ...getEmotionFace(em.key, em.label),
            prevPct: pEm.pct,
            diff,
          };
        }
      }
    }

    // 4. Biggest topic shift (100% synced to active time window when ALL — ZERO T1..T6!)
    const fullNameMap = new Map(p3Full.map((n) => [n.id, n.shortName || n.name]));
    let topTopicMover = null;
    if (sysProfile?.narratives?.length) {
      const sortedSys = [...sysProfile.narratives].sort(
        (a, b) => Math.abs(b.deltaPct || 0) - Math.abs(a.deltaPct || 0)
      );
      const top = sortedSys[0];
      if (top) {
        topTopicMover = {
          ...top,
          readableName: top.shortName || top.name,
          prevDeltaPct: null,
          change: top.deltaPct || 0,
          flippedUp: (top.deltaPct || 0) > 0,
        };
      }
    } else if (windowSlice?.narratives?.length) {
      const prevNMap = new Map((windowSlice.prevNarratives || []).map((n) => [n.id, n]));
      for (const n of windowSlice.narratives) {
        const pn = prevNMap.get(n.id);
        const change = pn ? Number((n.deltaPct - pn.deltaPct).toFixed(1)) : n.deltaPct;
        const flippedUp = pn ? pn.deltaPct <= 0 && n.deltaPct > 0 : n.deltaPct > 10;
        const score = Math.abs(change) + (flippedUp ? 10 : 0);
        if (!topTopicMover || score > topTopicMover.score) {
          topTopicMover = {
            ...n,
            readableName: n.shortName || fullNameMap.get(n.id) || n.name,
            prevDeltaPct: pn ? pn.deltaPct : null,
            change,
            flippedUp,
            score,
          };
        }
      }
    } else if (latestCut?.narratives && prevCut?.narratives) {
      const prevNMap = new Map(prevCut.narratives.map((n) => [n.id, n]));
      for (const n of latestCut.narratives) {
        const pn = prevNMap.get(n.id);
        if (!pn) continue;
        const change = Number((n.deltaPct - pn.deltaPct).toFixed(1));
        const flippedUp = pn.deltaPct <= 0 && n.deltaPct > 0;
        const score = Math.abs(change) + (flippedUp ? 12 : 0);
        if (!topTopicMover || score > topTopicMover.score) {
          topTopicMover = {
            ...n,
            readableName: fullNameMap.get(n.id) || n.name,
            prevDeltaPct: pn.deltaPct,
            change,
            flippedUp,
            score,
          };
        }
      }
    }

    // Executive plain-Spanish brief (adapts dynamically to 7d / 30d / 90d / 180d / 1 año / custom!)
    let headlineText = '';
    if (windowSlice) {
      const act = windowSlice.active;
      const leaderSys = [...systemsCompare].sort((a, b) => b.mentions - a.mentions)[0];
      const deltaTxt =
        act.mentionsDeltaPct !== null
          ? ` (${act.mentionsDeltaPct > 0 ? `+${act.mentionsDeltaPct}%` : `${act.mentionsDeltaPct}%`} frente a ${windowSlice.prevRangeLabel})`
          : '';
      const peakTxt = act.peakDay
        ? `Su pico más alto fue el ${act.peakDay.shortDate} con ${formatInt(act.peakDay.mentions)} menciones.`
        : '';
      if (activeSystem !== 'ALL') {
        headlineText = `${sysMeta.short} sumó ${formatInt(act.mentions)} menciones y ${formatReach(act.reach)} de alcance en ${windowSlice.rangeLabel}${deltaTxt}, con ${act.posPct}% a favor y ${act.negPct}% en contra. ${peakTxt}`;
      } else if (windowSlice.dayCount >= 300) {
        const tmObj = systemsCompare.find((s) => s.code === 'TM');
        const amObj = systemsCompare.find((s) => s.code === 'AM');
        const mrPeak = windowSlice.systems?.MR?.peakDay;
        headlineText = `En el año completo (${windowSlice.rangeLabel}) se registraron ${formatInt(act.mentions)} menciones y ${formatReach(act.reach)} de alcance. Entre los 3 sistemas, Transmetro lideró con ${tmObj?.pct}% y tono positivo (+${tmObj?.posPct}% vs −${tmObj?.negPct}%), AeroMetro concentró fuerte fricción (−${amObj?.negPct}% en contra) y MetroRiel tuvo su mayor ola el ${mrPeak?.shortDate || '29 oct'} (${formatInt(mrPeak?.mentions || 0)} menc. en un día).`;
      } else {
        headlineText = `En ${windowSlice.rangeLabel} (${windowSlice.dayCount} días) el ecosistema acumuló ${formatInt(act.mentions)} menciones${deltaTxt}. Entre los 3 sistemas lideró ${leaderSys?.name} (${leaderSys?.pct}% · ${formatInt(leaderSys?.mentions)} menc.). ${peakTxt}`;
      }
    } else {
      const parts = [];
      if (amCurr && amPrev && mrCurr && mrPrev) {
        parts.push(
          `AeroMetro (AM) amplió su liderazgo al ${amCurr.sovPct}% de la conversación en Guatemala (antes ${amPrev.sovPct}%), mientras MetroRiel (MR) bajó de ${mrPrev.sovPct}% a ${mrCurr.sovPct}% con mayor peso de críticas (${mrCurr.negPct}% en contra frente a ${mrCurr.posPct}% a favor)`
        );
      }
      if (topTopicMover) {
        parts.push(
          topTopicMover.flippedUp
            ? `el tema "${topTopicMover.readableName}" dejó de caer y volvió a crecer (+${topTopicMover.deltaPct}% en la última quincena)`
            : `el tema con mayor cambio fue "${topTopicMover.readableName}"`
        );
      }
      headlineText =
        parts.length > 0
          ? `Qué pasó desde el corte del ${fmtCutShort(prevCut?.cutDate)}: ${parts.join('; ')}.`
          : `Último día cerrado (${lastDay?.shortDate}): ${formatInt(lastDay?.mentions || 0)} menciones totales en movilidad.`;
    }

    return {
      latestCut,
      prevCut,
      availablePrevCuts,
      lastDay,
      avg30Mentions: Math.round(avg30Mentions),
      lastDayVsAvgPct,
      lastDayState,
      recent7Mentions: dailySeries.slice(-7).map((d) => d.mentions || 0),
      systemsCompare,
      activeEmotionsObj,
      dominantEmotion,
      topEmotionMover,
      topTopicMover,
      headlineText,
    };
  }, [w30, history, selectedPrevCutDate, dailySeries, p3Full, sysProfile, activeSystem, windowSlice, sysMeta.short]);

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
    systemsCompare,
    activeEmotionsObj,
    dominantEmotion,
    topEmotionMover,
    topTopicMover,
    headlineText,
  } = analysis;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#682C7C]/20 bg-white shadow-sm">
      {/* Executive Plain-Language Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-white sm:px-5"
        style={{ background: 'linear-gradient(95deg, #292035 0%, #4C1D5E 55%, #006D75 100%)' }}
      >
        <div className="flex items-start gap-2.5">
          <span className="relative mt-1 flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-200">
                Pulso Ejecutivo · {windowSlice ? `Ventana ${windowSlice.periodLabel}` : '¿Qué pasó desde el último corte?'}
              </span>
              {windowSlice ? (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  {windowSlice.rangeLabel} · {windowSlice.dayCount} días
                </span>
              ) : (
                prevCut && latestCut && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {fmtCutShort(prevCut.cutDate)} → {fmtCutShort(latestCut.cutDate)}
                  </span>
                )
              )}
            </div>
            <p className="mt-1 max-w-4xl text-xs leading-relaxed text-purple-100 sm:text-[13px]">
              {headlineText}
            </p>
          </div>
        </div>

        {!windowSlice && availablePrevCuts.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-[11px] font-bold ring-1 ring-white/15">
            <Radio className="h-3.5 w-3.5 text-cyan-300" />
            <span className="text-purple-200">Comparar con:</span>
            <select
              aria-label="Seleccionar corte histórico de comparación"
              value={prevCut?.cutDate || ''}
              onChange={(e) => onSelectPrevCutDate && onSelectPrevCutDate(e.target.value)}
              className="cursor-pointer bg-transparent text-white outline-none"
            >
              {availablePrevCuts.map((c) => (
                <option key={c.cutDate} value={c.cutDate} className="text-[#292035]">
                  Corte {fmtCutShort(c.cutDate)} ({c.label})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 4 Clear Executive Signal Cards */}
      <div className="grid grid-cols-1 divide-y divide-[#E5E0EB] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {/* Card 1: Activity of Last Closed Day */}
        <button
          type="button"
          onClick={() => onJumpSection && onJumpSection('overview')}
          className="group flex flex-col justify-between p-4 text-left transition hover:bg-[#F7F6FA]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <Activity className="h-3.5 w-3.5" style={{ color: activeSystem === 'ALL' ? '#682C7C' : sysMeta.color }} />
              Último día · {activeSystem === 'ALL' ? (lastDay?.shortDate || '—') : `${sysMeta.code} (${lastDay?.shortDate || '—'})`}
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
                <span className="text-xs font-semibold text-[#635C72]">menciones</span>
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-[#635C72]">
                {lastDayVsAvgPct > 0 ? `+${lastDayVsAvgPct}%` : `${lastDayVsAvgPct}%`} frente a un día normal ({formatInt(avg30Mentions)})
              </div>
            </div>
            <MiniSparkline values={recent7Mentions} color={activeSystem === 'ALL' ? '#682C7C' : sysMeta.color} />
          </div>
          <div className="mt-1.5 text-[10px] text-[#635C72]">
            Alcance del día: <strong>{formatReach(lastDay?.reach || 0)}</strong>
          </div>
        </button>

        {/* Card 2: AM / TM / MR Share in Plain Spanish */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <TrendingUp className="h-3.5 w-3.5 text-[#008991]" />
              Reparto en Guatemala
            </span>
            <span className="text-[10px] font-bold text-[#635C72]">Clic para filtrar</span>
          </div>
          <div className="mt-2 space-y-1.5">
            {systemsCompare.map((s) => {
              const up = s.prevPct !== null && s.pct > s.prevPct;
              const down = s.prevPct !== null && s.pct < s.prevPct;
              const isSelected = activeSystem === s.code;
              return (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => onSelectSystem && onSelectSystem(s.code)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-0.5 text-xs transition ${
                    isSelected
                      ? 'bg-[#F7F6FA] ring-2'
                      : 'hover:bg-[#F7F6FA]'
                  }`}
                  style={isSelected ? { '--tw-ring-color': s.color } : undefined}
                >
                  <span className="flex items-center gap-1.5 font-extrabold text-[#292035]">
                    <SystemAvatar code={s.code} size="xs" active={isSelected} />
                    <span
                      className="inline-flex h-5 w-7 items-center justify-center rounded-md text-[10px] font-black text-white"
                      style={{ backgroundColor: s.color }}
                    >
                      {s.code}
                    </span>
                    <span className="truncate">{s.name}</span>
                  </span>
                  <span className="flex items-center gap-1.5 font-extrabold tabular-nums">
                    <span className="text-[#292035]">{s.pct}%</span>
                    {s.prevPct !== null && (
                      <span
                        className={`text-[10px] ${
                          up ? 'text-emerald-700' : down ? 'text-rose-700' : 'text-slate-500'
                        }`}
                      >
                        {up ? '▲' : down ? '▼' : '·'} antes {s.prevPct}%
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 3: Emotional Climate with Expressive Face */}
        <button
          type="button"
          onClick={() => onJumpSection && onJumpSection('sentiment')}
          className="group flex flex-col justify-between p-4 text-left transition hover:bg-[#F7F6FA]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <HeartPulse className="h-3.5 w-3.5 text-[#008991]" />
              Emoción dominante
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
              {activeEmotionsObj?.positiveGroupPct}% positivas
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <span className="text-2xl leading-none" role="img" aria-label={dominantEmotion?.label}>
              {dominantEmotion?.emoji || '😄'}
            </span>
            <div>
              <div className="text-base font-extrabold text-[#292035]">
                {dominantEmotion?.label || '—'} ({dominantEmotion?.pct}%)
              </div>
              <div className="text-[11px] text-[#635C72]">
                {topEmotionMover
                  ? `Mayor cambio: ${topEmotionMover.emoji} ${topEmotionMover.label} (${topEmotionMover.prevPct}% → ${topEmotionMover.pct}%)`
                  : `${sysMeta.short} · Fricción: ${activeEmotionsObj?.negativeGroupPct}%`}
              </div>
            </div>
          </div>
          <div className="mt-1.5 text-[10px] font-bold text-[#682C7C] group-hover:underline">
            Ver huella emocional de {sysMeta.short} →
          </div>
        </button>

        {/* Card 4: Topic With Biggest Shift (Real Name, NO T6!) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#635C72]">
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              Tema que más se movió
            </span>
            {topTopicMover && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  topTopicMover.change >= 0 ? 'bg-amber-100 text-amber-900' : 'bg-sky-50 text-sky-800'
                }`}
              >
                {topTopicMover.change >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {topTopicMover.flippedUp ? 'Volvió a subir' : topTopicMover.change > 0 ? 'Aceleró' : 'Se enfrió'}
              </span>
            )}
          </div>
          {topTopicMover ? (
            <>
              <div className="mt-2 truncate text-sm font-extrabold text-[#292035]" title={topTopicMover.name}>
                {topTopicMover.readableName}
              </div>
              <div className="mt-0.5 text-[11px] text-[#635C72]">
                {topTopicMover.prevDeltaPct !== null ? (
                  <>
                    Ritmo pasó de{' '}
                    <strong>
                      {topTopicMover.prevDeltaPct > 0 ? `+${topTopicMover.prevDeltaPct}%` : `${topTopicMover.prevDeltaPct}%`}
                    </strong>{' '}
                    a{' '}
                    <strong>
                      {topTopicMover.deltaPct > 0 ? `+${topTopicMover.deltaPct}%` : `${topTopicMover.deltaPct}%`}
                    </strong>{' '}
                    en la 2ª mitad ({formatInt(topTopicMover.total)} menc.).
                  </>
                ) : (
                  <>
                    {activeSystem === 'ALL' && windowSlice ? `${windowSlice.periodLabel}: ` : `${sysMeta.short}: `}
                    varió{' '}
                    <strong>
                      {topTopicMover.deltaPct > 0 ? `+${topTopicMover.deltaPct}%` : `${topTopicMover.deltaPct}%`}
                    </strong>{' '}
                    en la 2ª mitad ({formatInt(topTopicMover.total)} menc.).
                  </>
                )}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#682C7C]">
                <Sparkles className="h-3 w-3" />
                Ver evolución completa en Pilar 3 ↓
              </div>
            </>
          ) : (
            <div className="mt-2 text-xs text-[#635C72]">
              Aquí verás el tema con mayor giro frente al corte anterior.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
