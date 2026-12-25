import React, { useState } from 'react';
import {
  Calendar,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Globe,
  Info,
  Layers,
  Newspaper,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { LISTENING_PERIOD_PRESETS } from './listeningUtils';
import aerometroAvatar from '../assets/aerometro-avatar.jpg';
import transmetroAvatar from '../assets/transmetro-avatar.jpg';
import metrorielAvatar from '../assets/metroriel-avatar.jpg';
import transitogtAvatar from '../assets/transitogt-avatar.jpg';

/** Canonical system codes, colors & visual avatars used uniformly across all tabs. */
export const SYSTEM_META = {
  ALL: {
    code: 'Todos',
    name: 'Todo el ecosistema',
    short: 'Todos',
    typeLabel: 'Universo total',
    color: '#682C7C',
    avatar: null,
    bgSoft: 'bg-purple-50 text-[#682C7C]',
  },
  AM: {
    code: 'AM',
    name: 'AeroMetro',
    short: 'AM · AeroMetro',
    typeLabel: 'Teleférico',
    color: '#008991',
    avatar: aerometroAvatar,
    bgSoft: 'bg-teal-50 text-[#008991]',
  },
  TM: {
    code: 'TM',
    name: 'Transmetro / TuBus',
    short: 'TM · Transmetro',
    typeLabel: 'Bus urbano',
    color: '#682C7C',
    avatar: transmetroAvatar,
    bgSoft: 'bg-purple-50 text-[#682C7C]',
  },
  MR: {
    code: 'MR',
    name: 'MetroRiel / FEGUA',
    short: 'MR · MetroRiel',
    typeLabel: 'Tren ligero',
    color: '#D97706',
    avatar: metrorielAvatar,
    bgSoft: 'bg-amber-50 text-amber-800',
  },
  TG: {
    code: 'TG',
    name: 'TránsitoGT / Vialidad',
    short: 'TG · TránsitoGT',
    typeLabel: 'Tráfico general',
    color: '#E11D48',
    avatar: transitogtAvatar,
    bgSoft: 'bg-rose-50 text-rose-700',
  },
};

export const SYSTEM_FILTER_OPTIONS = [
  { id: 'ALL', code: 'Todos', name: 'Todo el ecosistema', shortName: 'Todos', color: '#682C7C', avatar: null, typeLabel: 'Universo total' },
  { id: 'AM', code: 'AM', name: 'AeroMetro', shortName: 'AeroMetro', color: '#008991', avatar: aerometroAvatar, typeLabel: 'Teleférico' },
  { id: 'TM', code: 'TM', name: 'Transmetro / TuBus', shortName: 'Transmetro', color: '#682C7C', avatar: transmetroAvatar, typeLabel: 'Bus urbano' },
  { id: 'MR', code: 'MR', name: 'MetroRiel / FEGUA', shortName: 'MetroRiel', color: '#D97706', avatar: metrorielAvatar, typeLabel: 'Tren ligero' },
  { id: 'TG', code: 'TG', name: 'TránsitoGT / Vialidad', shortName: 'TránsitoGT', color: '#E11D48', avatar: transitogtAvatar, typeLabel: 'Tráfico general' },
];

/** Circular visual photo avatar for AM / TM / MR (or Layers icon for ALL). */
export function SystemAvatar({ code = 'ALL', size = 'md', active = false }) {
  const meta = SYSTEM_META[code] || SYSTEM_META.ALL;
  const sizeClass =
    size === 'xs'
      ? 'h-5 w-5'
      : size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
      ? 'h-11 w-11'
      : 'h-9 w-9';

  if (!meta.avatar) {
    return (
      <span
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full ring-2 transition ${
          active
            ? 'bg-white/20 text-white ring-white/50'
            : 'bg-[#682C7C]/10 text-[#682C7C] ring-[#682C7C]/25'
        }`}
      >
        <Layers className={size === 'xs' ? 'h-3 w-3' : 'h-4 w-4'} />
      </span>
    );
  }

  return (
    <span
      className={`relative flex ${sizeClass} shrink-0 overflow-hidden rounded-full ring-2 shadow-xs transition`}
      style={{
        '--tw-ring-color': active ? 'rgba(255,255,255,0.85)' : meta.color,
      }}
    >
      <img
        src={meta.avatar}
        alt={meta.name}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    </span>
  );
}

/** Distinct brand colors per social network / channel (following visualization clarity principles). */
export const CHANNEL_BRAND_COLORS = {
  Facebook: '#1877F2',
  'X (Twitter)': '#111827',
  X: '#111827',
  Instagram: '#E4405F',
  TikTok: '#00B8A9',
  'YouTube/Videos': '#DC2626',
  Videos: '#DC2626',
  Noticias: '#682C7C',
  News: '#682C7C',
  'Blogs/Web': '#D97706',
  'Otras redes': '#64748B',
};

export function getChannelColor(name = '') {
  return CHANNEL_BRAND_COLORS[name] || '#682C7C';
}

export const EMOTION_FACES = {
  joy: { label: 'Alegría', emoji: '😄', polarity: 'positive' },
  anticipation: { label: 'Expectativa', emoji: '🤩', polarity: 'positive' },
  trust: { label: 'Confianza', emoji: '🤝', polarity: 'positive' },
  surprise: { label: 'Sorpresa', emoji: '😮', polarity: 'positive' },
  anger: { label: 'Enojo', emoji: '😠', polarity: 'negative' },
  disgust: { label: 'Rechazo', emoji: '🤢', polarity: 'negative' },
  distrust: { label: 'Desconfianza', emoji: '🤨', polarity: 'negative' },
  fear: { label: 'Preocupación', emoji: '😨', polarity: 'negative' },
  sadness: { label: 'Tristeza', emoji: '😢', polarity: 'negative' },
  irony: { label: 'Ironía', emoji: '😏', polarity: 'negative' },
};

export function getEmotionFace(key = '', fallbackLabel = '') {
  const meta = EMOTION_FACES[key];
  if (meta) return meta;
  return { label: fallbackLabel.split(' (')[0] || key, emoji: '🙂', polarity: 'negative' };
}

/** Crisp inline SVG icons for every social network & news channel. */
export function SocialChannelIcon({ platform = '', className = 'h-3.5 w-3.5' }) {
  const key = String(platform).toLowerCase();
  if (key.includes('facebook')) {
    return (
      <svg viewBox="0 0 24 24" fill="#1877F2" className={className} aria-hidden="true">
        <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
      </svg>
    );
  }
  if (key === 'x' || key.includes('twitter') || key.startsWith('x ')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#111827] dark:text-slate-100`} aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (key.includes('instagram')) {
    return (
      <svg viewBox="0 0 24 24" fill="#E4405F" className={className} aria-hidden="true">
        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5zm4.25 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.25-2.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" />
      </svg>
    );
  }
  if (key.includes('tiktok')) {
    return (
      <svg viewBox="0 0 24 24" fill="#00B8A9" className={className} aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    );
  }
  if (key.includes('youtube') || key.includes('video')) {
    return (
      <svg viewBox="0 0 24 24" fill="#DC2626" className={className} aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
      </svg>
    );
  }
  if (key.includes('news') || key.includes('notic')) {
    return <Newspaper className={`${className} text-[#682C7C]`} />;
  }
  return <Globe className={`${className} text-amber-600`} />;
}

/** Reusable compact AM / TM / MR filter pills bar with crisp circular avatars */
export function SystemFilterPills({ value = 'ALL', onChange, compact = false }) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
      {SYSTEM_FILTER_OPTIONS.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange && onChange(opt.id)}
            className={`inline-flex items-center gap-1.5 rounded-full font-extrabold transition ${
              compact ? 'px-2.5 py-1 text-[10.5px]' : 'px-3 py-1 text-xs'
            } ${active ? 'text-white shadow-xs' : 'text-[#635C72] hover:bg-white hover:text-[#292035]'}`}
            style={active ? { backgroundColor: opt.color } : undefined}
          >
            {opt.avatar ? (
              <img
                src={opt.avatar}
                alt={opt.shortName}
                className="h-4 w-4 rounded-full object-cover ring-1 ring-white/70"
              />
            ) : (
              <Layers className="h-3.5 w-3.5" />
            )}
            <span>{opt.id === 'ALL' ? 'Todos' : `${opt.code} · ${opt.shortName}`}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Siero-style unified FilterBar:
 * Row 1: 7d | 30d | 90d | 180d | 1 año | Fechas (custom range) + Range badge + Ocultar sistemas + Restablecer
 * Row 2: Visual photo-avatar cards for Todo el ecosistema | AM | TM | MR | TG with live counts for the selected period!
 */
export function SystemFilterCards({
  value = 'ALL',
  onChange,
  systemsByCode = {},
  totalUniverse = 0,
  totalReachDisplay = '',
  activeSectionLabel = '',
  // Siero-style time filter props
  periodDays = 30,
  setPeriodDays,
  customStart = '',
  setCustomStart,
  customEnd = '',
  setCustomEnd,
  windowSlice = null,
  onResetAll,
  hideSystemCards = false,
}) {
  const [showCustomDates, setShowCustomDates] = useState(false);
  const [systemsOpen, setSystemsOpen] = useState(true);

  const fmtCount = (n) => new Intl.NumberFormat('es-GT').format(Math.round(n || 0));

  const liveUniverse = windowSlice?.universe?.mentions ?? totalUniverse;
  const liveSystems = windowSlice?.systems || systemsByCode;

  const cards = SYSTEM_FILTER_OPTIONS.map((opt) => {
    if (opt.id === 'ALL') {
      return {
        ...opt,
        countText: `${fmtCount(liveUniverse)} menc.`,
        subBadge: totalReachDisplay ? `${totalReachDisplay} alc.` : opt.typeLabel,
      };
    }
    const prof = liveSystems[opt.id] || systemsByCode[opt.id];
    const mentions = prof?.mentions ?? 0;
    const posPct = mentions > 0 ? Math.round(((prof?.positive || 0) / mentions) * 100) : 0;
    const negPct = mentions > 0 ? Math.round(((prof?.negative || 0) / mentions) * 100) : 0;
    return {
      ...opt,
      countText: `${fmtCount(mentions)} menc.`,
      subBadge: `${opt.code} · ${opt.typeLabel}`,
      toneHint: `+${posPct}% / −${negPct}%`,
    };
  });

  const isFiltered = value !== 'ALL';
  const hasAnyFilter = isFiltered || periodDays !== 30;
  const systemsSum =
    (liveSystems.AM?.mentions || 0) +
    (liveSystems.TM?.mentions || 0) +
    (liveSystems.MR?.mentions || 0);
  const tgMentions = liveSystems.TG?.mentions || 0;
  const remainingMentions = Math.max(0, (liveUniverse || 0) - systemsSum - tgMentions);

  const minDate = windowSlice?.minDate || '2025-12-25';
  const maxDate = windowSlice?.maxDate || '2026-12-24';
  const startDate = windowSlice?.startDate || minDate;
  const endDate = windowSlice?.endDate || maxDate;
  const dayCount = windowSlice?.dayCount || 30;

  return (
    <div className="sticky top-0 z-30 border-b border-[#E5E0EB] bg-white/95 shadow-xs backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-2.5 sm:px-6">
        {/* ROW 1: Siero-identical Period Selector + Range Badge + Ocultar sistemas + Restablecer */}
        {setPeriodDays && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Period Presets Pill (7d | 30d | 90d | 180d | 1 año | Fechas) */}
              <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-white p-1 shadow-xs ring-1 ring-[#E5E0EB]">
                <Calendar className="ml-1.5 mr-0.5 h-4 w-4 text-[#635C72]" />
                {LISTENING_PERIOD_PRESETS.map((p) => {
                  const active = periodDays === p.days;
                  return (
                    <button
                      key={p.days}
                      type="button"
                      onClick={() => {
                        setPeriodDays(p.days);
                        setShowCustomDates(false);
                      }}
                      className={`rounded-xl px-2.5 py-1.5 font-display text-xs font-bold transition sm:px-3 sm:text-[13px] ${
                        active
                          ? 'bg-[#682C7C] text-white shadow-xs'
                          : 'text-[#635C72] hover:bg-[#F7F6FA] hover:text-[#292035]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    if (!customStart && setCustomStart) setCustomStart(startDate);
                    if (!customEnd && setCustomEnd) setCustomEnd(endDate);
                    setShowCustomDates((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-display text-xs font-bold transition sm:px-3 sm:text-[13px] ${
                    periodDays === 'custom' || showCustomDates
                      ? 'bg-[#008991] text-white shadow-xs'
                      : 'text-[#635C72] hover:bg-[#F7F6FA] hover:text-[#292035]'
                  }`}
                >
                  <CalendarRange className="h-3.5 w-3.5" />
                  <span>Fechas</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${showCustomDates ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>

              {/* Active Range & Day Count Pill (clickable to open Fechas) */}
              <button
                type="button"
                onClick={() => {
                  if (!customStart && setCustomStart) setCustomStart(startDate);
                  if (!customEnd && setCustomEnd) setCustomEnd(endDate);
                  setShowCustomDates((v) => !v);
                }}
                title={
                  windowSlice?.hasComparableHistory
                    ? `Comparado contra ${windowSlice.prevRangeLabel}`
                    : 'Histórico completo disponible (365 días reales)'
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-3 py-1.5 text-xs font-semibold text-[#292035] shadow-xs ring-1 ring-[#E5E0EB] transition hover:ring-[#008991]/50"
              >
                <CalendarRange className="h-3.5 w-3.5 text-[#008991]" />
                <span className="tabular-nums font-bold">
                  {windowSlice?.rangeLabel || '25 nov – 24 dic'}
                </span>
                <span className="rounded-lg bg-[#F7F6FA] px-2 py-0.5 text-[11px] font-bold text-[#635C72] tabular-nums">
                  {dayCount} días
                </span>
              </button>
            </div>

            {/* Right controls: Ocultar sistemas + Restablecer */}
            <div className="flex flex-wrap items-center gap-2">
              {!hideSystemCards && (
                <button
                  type="button"
                  onClick={() => setSystemsOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-3 py-1.5 text-xs font-semibold text-[#292035] shadow-xs ring-1 ring-[#E5E0EB] transition hover:bg-[#F7F6FA]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#682C7C]" />
                  <span>{systemsOpen ? 'Ocultar sistemas' : 'Mostrar sistemas'}</span>
                  {systemsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              )}

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={() => {
                    if (onResetAll) {
                      onResetAll();
                    } else {
                      if (onChange) onChange('ALL');
                      if (setPeriodDays) setPeriodDays(30);
                    }
                    setShowCustomDates(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#682C7C] transition hover:bg-purple-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restablecer
                </button>
              )}
            </div>
          </div>
        )}

        {/* Expandable Custom Date Range Panel (identical to Siero) */}
        {showCustomDates && setPeriodDays && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#008991]/30 bg-[#FAF8FC] p-3 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="gt-date-from" className="text-[11px] font-bold uppercase tracking-wider text-[#635C72]">
                  Desde
                </label>
                <input
                  id="gt-date-from"
                  type="date"
                  min={minDate}
                  max={customEnd || maxDate}
                  value={customStart || startDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    if (setCustomStart) setCustomStart(e.target.value);
                    if (!customEnd && setCustomEnd) setCustomEnd(endDate || maxDate);
                    setPeriodDays('custom');
                  }}
                  className="rounded-xl border border-[#E5E0EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#292035] outline-none focus:border-[#008991]"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="gt-date-to" className="text-[11px] font-bold uppercase tracking-wider text-[#635C72]">
                  Hasta
                </label>
                <input
                  id="gt-date-to"
                  type="date"
                  min={customStart || minDate}
                  max={maxDate}
                  value={customEnd || endDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    if (setCustomEnd) setCustomEnd(e.target.value);
                    if (!customStart && setCustomStart) setCustomStart(startDate || minDate);
                    setPeriodDays('custom');
                  }}
                  className="rounded-xl border border-[#E5E0EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#292035] outline-none focus:border-[#008991]"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#635C72]">
              <span>Histórico Brand24 verificado: <strong>25 dic 2025 – 24 dic 2026</strong> (365 días)</span>
              <button
                type="button"
                onClick={() => setShowCustomDates(false)}
                className="rounded-lg bg-[#008991] px-2.5 py-1 font-bold text-white transition hover:opacity-90"
              >
                Listo
              </button>
            </div>
          </div>
        )}

        {/* Comparison & Universe Reconciliation Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#635C72]">
              {windowSlice?.hasComparableHistory ? (
                <>
                  Comparado vs. <strong className="text-[#292035]">{windowSlice.prevRangeLabel}</strong>
                </>
              ) : (
                <span>Histórico anual completo · 365 días reales (sin periodo previo comparable)</span>
              )}
            </span>
            {activeSectionLabel && (
              <span className="rounded-full bg-[#F7F6FA] px-2.5 py-0.5 font-semibold text-[#635C72] ring-1 ring-[#E5E0EB]">
                Pestaña: <strong className="text-[#292035]">{activeSectionLabel}</strong>
              </span>
            )}
          </div>
          {!hideSystemCards && (
            <span
              className="hidden items-center gap-1 rounded-full bg-slate-50 px-2.5 py-0.5 text-[10.5px] font-medium text-[#635C72] ring-1 ring-[#E5E0EB] xl:inline-flex"
              title="Los filtros usan búsquedas Booleanas y una misma mención puede citar más de un tema; las menciones restantes corresponden a debate legislativo (Congreso/leyes) y otras rutas generales."
            >
              <Info className="h-3 w-3 text-[#008991]" />
              <span>
                3 sistemas ({fmtCount(systemsSum)}) + TránsitoGT ({fmtCount(tgMentions)}) + resto movilidad (~{fmtCount(remainingMentions)}) ={' '}
                <strong className="text-[#292035]">{fmtCount(liveUniverse)}</strong>
              </span>
            </span>
          )}
        </div>

        {/* ROW 2: 5 Photo-Avatar Visual System Cards (collapsible like Siero's Brand Cards) */}
        {!hideSystemCards && systemsOpen && (
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
            {cards.map((card) => {
              const active = value === card.id;
              const dimmed = isFiltered && !active && card.id !== 'ALL';
              return (
                <button
                  key={card.id}
                  type="button"
                  title={
                    card.id === 'TG'
                      ? 'TránsitoGT / Vialidad: conversación ciudadana sobre congestión diaria, choques, recapeos, Calle Martí y tráfico general (no menciona directamente AM, TM ni MR).'
                      : card.name
                  }
                  onClick={() => onChange && onChange(active && card.id !== 'ALL' ? 'ALL' : card.id)}
                  className={`group flex items-center gap-2.5 rounded-2xl px-3 py-2 text-left transition-all ${
                    active
                      ? 'text-white shadow-md'
                      : dimmed
                      ? 'bg-[#F7F6FA]/80 text-[#635C72] opacity-65 ring-1 ring-[#E5E0EB] hover:bg-white hover:opacity-100'
                      : 'bg-white text-[#292035] ring-1 ring-[#E5E0EB] hover:-translate-y-0.5 hover:shadow-sm'
                  }`}
                  style={
                    active
                      ? {
                          background:
                            card.id === 'ALL'
                              ? 'linear-gradient(135deg, #682C7C 0%, #43195a 100%)'
                              : card.color,
                        }
                      : undefined
                  }
                >
                  <SystemAvatar code={card.id} size="md" active={active} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-extrabold leading-tight sm:text-[13px]">
                      {card.name}
                    </span>
                    <span
                      className={`mt-0.5 flex flex-wrap items-center gap-1 text-[10.5px] font-semibold tabular-nums ${
                        active ? 'text-white/90' : 'text-[#635C72]'
                      }`}
                    >
                      <span>{card.countText}</span>
                      <span
                        className={`inline-flex rounded-md px-1.5 py-0.25 text-[9px] font-extrabold uppercase tracking-wide ${
                          active ? 'bg-white/20 text-white' : 'bg-[#F7F6FA] text-[#292035]'
                        }`}
                        style={!active && card.id !== 'ALL' ? { color: card.color } : undefined}
                      >
                        {card.subBadge}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Clear explanation banner when TránsitoGT is selected */}
        {!hideSystemCards && value === 'TG' && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/75 px-3 py-2 text-[11px] text-rose-950">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <p className="leading-snug">
              <strong>¿Qué es TránsitoGT / Vialidad ({fmtCount(tgMentions)} menciones en {windowSlice?.rangeLabel || 'este corte'})?</strong> Es la conversación ciudadana cotidiana sobre{' '}
              <strong>congestionamiento, accidentes, recapeos, Calle Martí, rutas metropolitanas y reportes de tráfico</strong> que no menciona directamente a AeroMetro, Transmetro ni MetroRiel. Representa el dolor vial diario que explica la demanda de transporte masivo.{' '}
              <span className="text-rose-800/85">
                (El restante ~{fmtCount(remainingMentions)} del universo de {fmtCount(liveUniverse)} corresponde a debates legislativos y otras menciones generales de movilidad).
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
