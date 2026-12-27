import React from 'react';
import { BarChart3, PieChart, Sparkles, Columns2 } from 'lucide-react';

const TONE_PALETTE = {
  primary: {
    bar: 'from-[#662B81] to-[#8C43AD]',
    hex: '#662B81',
    pill: 'bg-[#662B81]/12 text-[#662B81] dark:bg-purple-500/20 dark:text-purple-200',
  },
  teal: {
    bar: 'from-[#008991] to-[#00B4D8]',
    hex: '#008991',
    pill: 'bg-[#008991]/12 text-[#00747b] dark:bg-teal-500/20 dark:text-teal-200',
  },
  positive: {
    bar: 'from-emerald-600 to-teal-500',
    hex: '#10B981',
    pill: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  warning: {
    bar: 'from-amber-500 to-orange-500',
    hex: '#F59E0B',
    pill: 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  },
  negative: {
    bar: 'from-rose-600 to-pink-500',
    hex: '#F43F5E',
    pill: 'bg-rose-500/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200',
  },
  neutral: {
    bar: 'from-slate-500 to-slate-400',
    hex: '#64748B',
    pill: 'bg-slate-200/80 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200',
  },
};

const FALLBACK_SERIES_HEX = [
  '#662B81',
  '#008991',
  '#F2BB39',
  '#10B981',
  '#EC4899',
  '#3B82F6',
  '#64748B',
];

function getItemColor(item, idx) {
  const pal = TONE_PALETTE[item?.tone];
  if (idx === 0 && pal) return pal;
  if (item?.tone && item.tone !== 'primary' && pal) return pal;
  const fallbackKeys = ['primary', 'teal', 'warning', 'positive', 'negative', 'neutral'];
  return TONE_PALETTE[fallbackKeys[idx % fallbackKeys.length]] || TONE_PALETTE.primary;
}

function getDonutHex(item, idx) {
  if (idx === 0) return TONE_PALETTE[item?.tone]?.hex || FALLBACK_SERIES_HEX[0];
  return FALLBACK_SERIES_HEX[idx % FALLBACK_SERIES_HEX.length];
}

function DonutVisual({ items, unit }) {
  const total = items.reduce((s, it) => s + Math.max(0, Number(it.value) || 0), 0) || 1;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let acc = 0;

  const leader = items[0];
  const leaderPct =
    leader?.sharePct !== undefined && leader?.sharePct !== null
      ? `${leader.sharePct.toFixed(1).replace('.', ',')}%`
      : `${((Math.max(0, Number(leader?.value) || 0) / total) * 100).toFixed(1).replace('.', ',')}%`;

  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[136px_1fr]">
      <div className="relative mx-auto flex h-[132px] w-[132px] items-center justify-center">
        <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="15"
            className="text-slate-200/70 dark:text-slate-800"
          />
          {items.map((it, idx) => {
            const val = Math.max(0, Number(it.value) || 0);
            const frac = val / total;
            const dash = Math.max(1.5, frac * circumference);
            const offset = -acc * circumference;
            acc += frac;
            return (
              <circle
                key={`${it.label}-${idx}`}
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={getDonutHex(it, idx)}
                strokeWidth="15"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-sm font-extrabold leading-none text-[#292035] dark:text-white">
            {leaderPct}
          </span>
          <span className="mt-1 max-w-[76px] truncate text-[9px] font-bold uppercase tracking-wider text-[#635C72] dark:text-slate-400">
            {leader?.label}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {items.map((it, idx) => {
          const pct =
            it.sharePct !== undefined && it.sharePct !== null
              ? it.sharePct
              : (Math.max(0, Number(it.value) || 0) / total) * 100;
          return (
            <div
              key={`${it.label}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 ring-1 ring-[#E5E0EB]/80 dark:bg-slate-900/70 dark:ring-slate-800"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: getDonutHex(it, idx) }}
                />
                <span className="truncate text-[11px] font-bold text-[#292035] dark:text-slate-100">
                  {it.label}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                <span className="text-[11px] font-extrabold text-[#292035] dark:text-white">
                  {it.formatted}
                </span>
                {!String(it.formatted || '').includes('%') && (
                  <span className="rounded-md bg-[#F3EFF8] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#662B81] dark:bg-purple-500/20 dark:text-purple-200">
                    {pct.toFixed(1).replace('.', ',')}%
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {unit && (
          <p className="pt-0.5 text-right text-[9.5px] font-medium text-[#635C72] dark:text-slate-400">
            Unidad: {unit}
          </p>
        )}
      </div>
    </div>
  );
}

function ComparisonVisual({ items, unit }) {
  const maxVal = Math.max(...items.map((it) => Math.max(0, Number(it.value) || 0)), 1);
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.map((it, idx) => {
        const pal = getItemColor(it, idx);
        const widthPct = Math.max(8, Math.round((Math.max(0, Number(it.value) || 0) / maxVal) * 100));
        return (
          <div
            key={`${it.label}-${idx}`}
            className="rounded-xl border border-[#E5E0EB] bg-white p-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-bold text-[#292035] dark:text-white">
                {it.label}
              </span>
              {it.sharePct !== undefined && it.sharePct !== null && (
                <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${pal.pill}`}>
                  {it.sharePct.toFixed(1).replace('.', ',')}%
                </span>
              )}
            </div>
            <p className="mt-1 font-display text-base font-extrabold tabular-nums text-[#292035] dark:text-white">
              {it.formatted}
              {unit ? (
                <span className="ml-1 text-[10px] font-semibold text-[#635C72] dark:text-slate-400">
                  {unit}
                </span>
              ) : null}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${pal.bar}`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BarsVisual({ items, unit }) {
  const maxVal = Math.max(...items.map((it) => Math.max(0, Number(it.value) || 0)), 1);
  return (
    <div className="space-y-2">
      {items.map((it, idx) => {
        const pal = getItemColor(it, idx);
        const widthPct = Math.max(6, Math.round((Math.max(0, Number(it.value) || 0) / maxVal) * 100));
        return (
          <div key={`${it.label}-${idx}`} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-[#662B81]/10 text-[9.5px] font-extrabold text-[#662B81] dark:bg-purple-500/20 dark:text-purple-200">
                  {idx + 1}
                </span>
                <span className="truncate font-bold text-[#292035] dark:text-slate-100">
                  {it.label}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                <span className="font-extrabold text-[#292035] dark:text-white">
                  {it.formatted}
                </span>
                {it.sharePct !== undefined &&
                  it.sharePct !== null &&
                  !String(it.formatted || '').includes('%') && (
                    <span className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${pal.pill}`}>
                      {it.sharePct.toFixed(1).replace('.', ',')}%
                    </span>
                  )}
              </div>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECE7F2] dark:bg-slate-800">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${pal.bar} transition-all duration-500`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
      {unit && (
        <p className="pt-0.5 text-right text-[9.5px] font-medium text-[#635C72] dark:text-slate-400">
          Métrica: {unit}
        </p>
      )}
    </div>
  );
}

export default function BrumAiVisualCard({ visual }) {
  if (!visual || !Array.isArray(visual.items) || visual.items.length < 2) return null;

  const isInfographic = visual.kind === 'infographic';
  const HeaderIcon =
    visual.kind === 'donut'
      ? PieChart
      : visual.kind === 'comparison'
        ? Columns2
        : isInfographic
          ? Sparkles
          : BarChart3;

  return (
    <div className="mb-3 overflow-hidden rounded-2xl border border-[#D9CEE8] bg-gradient-to-br from-[#FAF7FD] via-white to-[#F2FBFB] shadow-xs dark:border-purple-900/50 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/25">
      {/* Visual Studio Header */}
      <div
        className={`flex items-start justify-between gap-2 px-3.5 py-2.5 ${
          isInfographic
            ? 'bg-gradient-to-r from-[#4B1A66] via-[#662B81] to-[#008991] text-white'
            : 'border-b border-[#E5E0EB]/80 bg-white/80 dark:border-slate-800 dark:bg-slate-900/70'
        }`}
      >
        <div className="flex min-w-0 items-start gap-2">
          <span
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
              isInfographic
                ? 'bg-white/15 text-[#F2BB39]'
                : 'bg-[#662B81]/10 text-[#662B81] dark:bg-purple-500/20 dark:text-purple-200'
            }`}
          >
            <HeaderIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p
              className={`font-display text-[12px] font-extrabold leading-tight ${
                isInfographic ? 'text-white' : 'text-[#292035] dark:text-white'
              }`}
            >
              {visual.title}
            </p>
            {visual.subtitle && (
              <p
                className={`mt-0.5 text-[10px] leading-snug ${
                  isInfographic ? 'text-purple-100/90' : 'text-[#635C72] dark:text-slate-400'
                }`}
              >
                {visual.subtitle}
              </p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
            isInfographic
              ? 'bg-[#F2BB39] text-[#292035]'
              : 'bg-[#008991]/12 text-[#00747b] dark:bg-teal-500/20 dark:text-teal-200'
          }`}
        >
          {isInfographic
            ? 'Infografía'
            : visual.kind === 'donut'
              ? 'Cuota'
              : visual.kind === 'comparison'
                ? 'Comparativo'
                : 'Gráfico'}
        </span>
      </div>

      {/* Highlight callout */}
      {visual.highlight && (
        <div className="border-b border-[#E5E0EB]/70 bg-[#662B81]/[0.05] px-3.5 py-2 text-[11px] font-bold text-[#4B1A66] dark:border-slate-800 dark:bg-purple-950/30 dark:text-purple-200">
          ✦ {visual.highlight}
        </div>
      )}

      {/* Rendered Vector Visual */}
      <div className="p-3.5">
        {visual.kind === 'donut' ? (
          <DonutVisual items={visual.items} unit={visual.unit} />
        ) : visual.kind === 'comparison' ? (
          <ComparisonVisual items={visual.items} unit={visual.unit} />
        ) : (
          <BarsVisual items={visual.items} unit={visual.unit} />
        )}
      </div>
    </div>
  );
}
