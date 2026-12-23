import React, { useEffect, useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
} from 'recharts';
import { ExternalLink, Sparkles, Users } from 'lucide-react';
import { formatInt } from './listeningUtils';
import {
  getChannelColor,
  getEmotionFace,
  SocialChannelIcon,
  SYSTEM_META,
  SystemAvatar,
} from './socialBrandMeta';

function renderExpandingSlice(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 3}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={4}
      />
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={outerRadius + 11}
        outerRadius={outerRadius + 15}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        fillOpacity={0.45}
      />
    </g>
  );
}

/**
 * 1) Interactive Channel Spotlight (replaces flat "Principales canales de AM/TM/MR" list)
 * Features: proportional brand-colored stacked ribbon, animated horizontal brand bars with real social icons,
 * ecosystem comparison delta (+X pp), and click-to-inspect real authors/posts per social network.
 */
export function InteractiveChannelSpotlight({
  systemCode = 'ALL',
  systemProfile = null,
  allPlatforms = [],
}) {
  const sources = useMemo(() => systemProfile?.sources || [], [systemProfile]);
  const [selectedPlatform, setSelectedPlatform] = useState(sources[0]?.platform || '');

  useEffect(() => {
    setSelectedPlatform(sources[0]?.platform || '');
  }, [systemCode, sources]);

  if (!systemProfile || !sources.length) return null;

  const sysMeta = SYSTEM_META[systemCode] || SYSTEM_META.ALL;
  const generalShareMap = new Map(
    allPlatforms.map((p) => [p.platform === 'News' ? 'Noticias' : p.platform, p.sharePct || 0])
  );
  const maxShare = Math.max(...sources.map((s) => s.sharePct || 0), 1);

  const enriched = sources.map((s) => {
    const label = s.platform === 'News' ? 'Noticias' : s.platform;
    const avgShare = generalShareMap.get(label) ?? 0;
    const diffPp = Number(((s.sharePct || 0) - avgShare).toFixed(1));
    return {
      ...s,
      label,
      color: getChannelColor(label),
      avgShare,
      diffPp,
    };
  });

  const activeChannel =
    enriched.find((c) => c.platform === selectedPlatform || c.label === selectedPlatform) || enriched[0];

  const matchingAuthors = (systemProfile.authors || []).filter((a) => {
    const src = String(a.source || '').toLowerCase();
    const target = String(activeChannel?.label || '').toLowerCase();
    if (target.includes('x')) return src === 'x' || src.includes('twitter');
    if (target.includes('notic') || target.includes('news')) return src.includes('news') || src.includes('notic') || src.includes('web');
    if (target.includes('video') || target.includes('youtube')) return src.includes('video') || src.includes('youtube');
    return src.includes(target.split(' ')[0]);
  });

  return (
    <div className="mt-4 rounded-2xl border border-[#E5E0EB] bg-[#FAF8FC] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SystemAvatar code={systemCode} size="xs" />
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
              Canales donde vive {sysMeta.short}
            </h3>
            <p className="text-[11px] text-[#635C72]">
              Toca cualquier red para comparar su peso frente al promedio y ver sus cuentas clave
            </p>
          </div>
        </div>
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
          style={{ backgroundColor: sysMeta.color }}
        >
          {formatInt(systemProfile.mentions)} menciones
        </span>
      </div>

      {/* Proportional Interactive Multi-Color Stacked Ribbon */}
      <div className="mb-3 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200/70 p-0.5 shadow-inner">
        {enriched.map((ch) => {
          const isSelected = activeChannel?.platform === ch.platform;
          return (
            <button
              key={ch.platform}
              type="button"
              onClick={() => setSelectedPlatform(ch.platform)}
              onMouseEnter={() => setSelectedPlatform(ch.platform)}
              title={`${ch.label}: ${formatInt(ch.mentions)} menciones (${ch.sharePct}%)`}
              className={`h-full transition-all first:rounded-l-full last:rounded-r-full ${
                isSelected ? 'scale-y-110 opacity-100 ring-1 ring-white' : 'opacity-75 hover:opacity-100'
              }`}
              style={{
                width: `${Math.max(ch.sharePct, 2)}%`,
                backgroundColor: ch.color,
              }}
            />
          );
        })}
      </div>

      {/* Interactive Brand-Colored Bars with Real Social Icons */}
      <div className="space-y-2">
        {enriched.slice(0, 6).map((ch) => {
          const isSelected = activeChannel?.platform === ch.platform;
          const barWidth = Math.max((ch.sharePct / maxShare) * 100, 4);
          return (
            <button
              key={ch.platform}
              type="button"
              onClick={() => setSelectedPlatform(ch.platform)}
              onMouseEnter={() => setSelectedPlatform(ch.platform)}
              className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                isSelected
                  ? 'border-[#682C7C]/35 bg-white shadow-xs'
                  : 'border-transparent bg-white/75 hover:border-[#E5E0EB] hover:bg-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${ch.color}16` }}
                  >
                    <SocialChannelIcon platform={ch.label} className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-extrabold text-[#292035]">{ch.label}</span>
                  {Math.abs(ch.diffPp) >= 2 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                        ch.diffPp > 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ch.diffPp > 0 ? `+${ch.diffPp}% más fuerte aquí` : `${ch.diffPp}% vs prom.`}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-[11px] font-bold text-[#635C72]">
                    {formatInt(ch.mentions)} menc.
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: ch.color }}
                  >
                    {ch.sharePct}%
                  </span>
                </div>
              </div>

              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${barWidth}%`, backgroundColor: ch.color }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Channel Live Spotlight + Top Voices */}
      {activeChannel && (
        <div
          className="mt-3 rounded-xl border bg-white p-3 text-xs shadow-xs"
          style={{ borderColor: `${activeChannel.color}40` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SocialChannelIcon platform={activeChannel.label} className="h-4 w-4" />
              <span className="font-extrabold text-[#292035]">
                {activeChannel.label} en {sysMeta.short}
              </span>
            </div>
            <span className="text-[11px] font-bold tabular-nums text-[#635C72]">
              {activeChannel.sharePct}% aquí vs. {activeChannel.avgShare}% en movilidad general
            </span>
          </div>

          {matchingAuthors.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {matchingAuthors.slice(0, 4).map((a, idx) => (
                <a
                  key={`${a.name}-${idx}`}
                  href={a.url || undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#E5E0EB] bg-[#F7F6FA] px-2.5 py-1 text-[10.5px] font-bold text-[#292035] transition hover:border-[#008991] hover:text-[#008991]"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      a.sentiment === 'positive'
                        ? 'bg-emerald-500'
                        : a.sentiment === 'negative'
                        ? 'bg-rose-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  <span>{a.name}</span>
                  <span className="text-[#635C72]">({formatInt(a.followers || 0)})</span>
                  {a.url && <ExternalLink className="h-2.5 w-2.5 text-[#008991]" />}
                </a>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-[11px] text-[#635C72]">
              Concentra {formatInt(activeChannel.mentions)} menciones ({activeChannel.sharePct}%) dentro del volumen de {systemProfile.name}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * 2) Interactive Actor Tier / Platform Polarity Chart (replaces plain truncated BarChart in Sentiment tab)
 */
export function InteractiveActorSentimentChart({
  systemCode = 'ALL',
  systemProfile = null,
  platforms = [],
}) {
  const isFiltered = Boolean(systemCode !== 'ALL' && systemProfile?.actorTiers?.length);
  const tiers = useMemo(() => systemProfile?.actorTiers || [], [systemProfile]);
  const sortedPlatforms = useMemo(
    () =>
      [...(platforms || [])]
        .map((p) => {
          const label = p.platform === 'News' ? 'Noticias' : p.platform;
          const pos = Number(p.positiveRatePct || 0);
          const neg = Number(p.negativeRatePct || 0);
          const neu = Math.max(0, Number((100 - pos - neg).toFixed(1)));
          return { ...p, label, pos, neg, neu, color: getChannelColor(label) };
        })
        .sort((a, b) => b.neg - a.neg),
    [platforms]
  );

  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (isFiltered) setSelectedId(tiers[0]?.id || '');
    else setSelectedId(sortedPlatforms[0]?.platform || '');
  }, [isFiltered, systemCode, tiers, sortedPlatforms]);

  if (isFiltered) {
    const activeTier = tiers.find((t) => t.id === selectedId) || tiers[0];
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F6FA] px-3 py-1.5 text-[10.5px] font-bold text-[#635C72]">
          <span>Composición de tono por grupo de actores (clic para ver cuentas)</span>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> A favor
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-slate-300" /> Neutro
            </span>
            <span className="inline-flex items-center gap-1 text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Crítica
            </span>
          </div>
        </div>

        {tiers.map((t) => {
          const total = Math.max(t.count || 0, 1);
          const posPct = Math.round(((t.positiveCount || 0) / total) * 100);
          const negPct = Math.round(((t.negativeCount || 0) / total) * 100);
          const neuPct = Math.max(0, 100 - posPct - negPct);
          const isSelected = activeTier?.id === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              onMouseEnter={() => setSelectedId(t.id)}
              className={`w-full rounded-xl border p-2.5 text-left transition ${
                isSelected
                  ? 'border-[#682C7C]/35 bg-[#FAF8FC] shadow-xs'
                  : 'border-[#E5E0EB] bg-white hover:bg-[#FAF8FC]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-[#682C7C]" />
                  <span className="font-extrabold text-[#292035]">{t.label}</span>
                  <span className="rounded-full bg-[#F7F6FA] px-2 py-0.5 text-[10px] font-bold text-[#635C72]">
                    {t.sharePct}% de cuentas
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums ${
                    negPct >= 40
                      ? 'bg-rose-100 text-rose-800'
                      : posPct >= 50
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {negPct}% crítica · {posPct}% apoyo
                </span>
              </div>

              <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                {posPct > 0 && (
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${posPct}%` }} />
                )}
                {neuPct > 0 && (
                  <div className="h-full bg-slate-300 transition-all" style={{ width: `${neuPct}%` }} />
                )}
                {negPct > 0 && (
                  <div className="h-full bg-rose-500 transition-all" style={{ width: `${negPct}%` }} />
                )}
              </div>
            </button>
          );
        })}

        {activeTier && (
          <div className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3 py-2 text-[11px] text-[#635C72]">
            <strong className="text-[#292035]">{activeTier.label}:</strong> {activeTier.desc}.{' '}
            {activeTier.examples?.length > 0 && (
              <span>
                Cuentas ejemplo:{' '}
                <strong className="text-[#682C7C]">{activeTier.examples.slice(0, 4).join(', ')}</strong>.
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // ALL mode: interactive social-icon negativity comparison
  const activePlat = sortedPlatforms.find((p) => p.platform === selectedId) || sortedPlatforms[0];
  const maxNeg = Math.max(...sortedPlatforms.map((p) => p.neg), 1);

  return (
    <div className="space-y-2">
      {sortedPlatforms.map((p) => {
        const isSelected = activePlat?.platform === p.platform;
        const barW = Math.max((p.neg / maxNeg) * 100, 4);
        return (
          <button
            key={p.platform}
            type="button"
            onClick={() => setSelectedId(p.platform)}
            onMouseEnter={() => setSelectedId(p.platform)}
            className={`w-full rounded-xl border px-3 py-2 text-left transition ${
              isSelected
                ? 'border-[#682C7C]/35 bg-[#FAF8FC] shadow-xs'
                : 'border-[#E5E0EB] bg-white hover:bg-[#FAF8FC]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${p.color}16` }}
                >
                  <SocialChannelIcon platform={p.label} className="h-3.5 w-3.5" />
                </span>
                <span className="font-extrabold text-[#292035]">{p.label}</span>
                <span className="hidden text-[10.5px] text-[#635C72] sm:inline">
                  ({formatInt(p.mentions)} menc.)
                </span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="text-[10.5px] font-bold text-emerald-700">+{p.pos}% pos</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                    p.neg > 15 ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  −{p.neg}% neg
                </span>
              </div>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${barW}%`,
                  backgroundColor: p.neg > 15 ? '#DC2626' : p.color,
                }}
              />
            </div>
          </button>
        );
      })}

      {activePlat && (
        <div className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3 py-2 text-[11px] text-[#635C72]">
          <strong className="text-[#292035]">{activePlat.label}:</strong>{' '}
          <span className="text-emerald-700 font-bold">+{activePlat.pos}% positivas</span> ·{' '}
          <span className="text-slate-600 font-bold">{activePlat.neu}% neutras</span> ·{' '}
          <span className="text-rose-700 font-bold">−{activePlat.neg}% negativas</span>.{' '}
          {activePlat.ecosystemRole}
        </div>
      )}
    </div>
  );
}

/**
 * 3) Interactive Emotion Balance & Expressive Face Bars (upgrades plain bar chart in Sentiment tab)
 */
export function InteractiveEmotionBars({ emotions, systemCode = 'ALL' }) {
  const items = useMemo(() => emotions?.items || [], [emotions]);
  const [selectedKey, setSelectedKey] = useState(items[0]?.key || '');

  useEffect(() => {
    setSelectedKey(items[0]?.key || '');
  }, [systemCode, items]);

  if (!items.length) return null;

  const maxPct = Math.max(...items.map((i) => i.pct || 0), 1);
  const posGroup = emotions.positiveGroupPct ?? 50;
  const negGroup = emotions.negativeGroupPct ?? 50;
  const activeItem = items.find((i) => i.key === selectedKey) || items[0];
  const activeFace = getEmotionFace(activeItem.key, activeItem.label);

  return (
    <div className="space-y-3">
      {/* Tug-of-war Positive vs Friction Bar */}
      <div className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold">
          <span className="text-emerald-700">😄 Emociones positivas · {posGroup}%</span>
          <span className="text-rose-700">😠 Fricción / crítica · {negGroup}%</span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-[#E5E0EB]">
          <div
            className="h-full rounded-l-full bg-gradient-to-r from-[#008991] to-emerald-500 transition-all duration-500"
            style={{ width: `${posGroup}%` }}
          />
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-amber-500 to-rose-600 transition-all duration-500"
            style={{ width: `${negGroup}%` }}
          />
        </div>
      </div>

      {/* Interactive Expressive Emotion Bars */}
      <div className="space-y-1.5">
        {items.map((item) => {
          const face = getEmotionFace(item.key, item.label);
          const isPos = (item.polarity || face.polarity) === 'positive';
          const isSelected = activeItem.key === item.key;
          const barW = Math.max(((item.pct || 0) / maxPct) * 100, 4);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedKey(item.key)}
              onMouseEnter={() => setSelectedKey(item.key)}
              className={`w-full rounded-xl border px-3 py-1.5 text-left transition ${
                isSelected
                  ? 'border-[#682C7C]/35 bg-[#FAF8FC] shadow-xs'
                  : 'border-transparent hover:border-[#E5E0EB] hover:bg-[#FAF8FC]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-bold text-[#292035]">
                  <span className="text-base leading-none">{face.emoji}</span>
                  <span>{face.label}</span>
                </span>
                <span className="flex items-center gap-2 tabular-nums">
                  {item.count !== undefined && (
                    <span className="text-[10.5px] font-semibold text-[#635C72]">
                      {formatInt(item.count)} menc.
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
                      isPos ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {item.pct}%
                  </span>
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${barW}%`,
                    backgroundColor: isPos ? '#008991' : '#DC2626',
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Emotion Spotlight */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E0EB] bg-white px-3 py-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="text-xl leading-none">{activeFace.emoji}</span>
          <div>
            <strong className="text-[#292035]">{activeFace.label}</strong>{' '}
            <span className="text-[#635C72]">
              concentra el <strong>{activeItem.pct}%</strong> de las etiquetas emocionales
              {activeItem.count !== undefined ? ` (${formatInt(activeItem.count)} menciones)` : ''}.
            </span>
          </div>
        </div>
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#682C7C]" />
      </div>
    </div>
  );
}

/**
 * 4) Interactive Platform Donut with Expanding Active Slice & Live Center Social Icon HUD (Fuentes y Canales)
 */
export function InteractivePlatformDonut({
  platforms = [],
  isFiltered = false,
}) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [platforms.length, isFiltered]);

  if (!platforms.length) return null;

  const rows = platforms.map((p) => {
    const label = p.platform === 'News' ? 'Noticias' : p.platform;
    return {
      ...p,
      label,
      color: getChannelColor(label),
    };
  });

  const active = rows[activeIdx] || rows[0];
  const maxShare = Math.max(...rows.map((r) => r.sharePct || 0), 1);

  return (
    <div>
      <div className="relative h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="mentions"
              nameKey="label"
              innerRadius={62}
              outerRadius={94}
              paddingAngle={2.5}
              activeIndex={activeIdx}
              activeShape={renderExpandingSlice}
              onMouseEnter={(_, idx) => setActiveIdx(idx)}
              onClick={(_, idx) => setActiveIdx(idx)}
              className="cursor-pointer outline-none"
            >
              {rows.map((p, idx) => (
                <Cell
                  key={p.label}
                  fill={p.color}
                  fillOpacity={activeIdx === idx ? 1 : 0.72}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active: isAct, payload }) => {
                if (!isAct || !payload?.length) return null;
                const d = payload[0]?.payload;
                return (
                  <div className="rounded-xl border border-white/15 bg-[#1C1229]/95 p-2.5 text-xs text-white shadow-xl backdrop-blur-md">
                    <div className="font-extrabold text-cyan-200">{d.label}</div>
                    <div className="mt-1 text-[11px] tabular-nums">
                      <strong>{formatInt(d.mentions)}</strong> menciones ({d.sharePct}%)
                    </div>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Live HUD */}
        {active && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <SocialChannelIcon platform={active.label} className="h-5 w-5" />
            <span className="mt-1 text-lg font-black tabular-nums text-[#292035]">
              {active.sharePct}%
            </span>
            <span className="max-w-[96px] truncate text-[10px] font-bold text-[#635C72]">
              {active.label}
            </span>
            <span className="text-[10px] font-extrabold tabular-nums" style={{ color: active.color }}>
              {formatInt(active.mentions)}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Brand-Colored Legend Rows synced 2-way with Donut */}
      <div className="mt-2 space-y-1.5">
        {rows.map((p, idx) => {
          const isAct = idx === activeIdx;
          const barW = Math.max(((p.sharePct || 0) / maxShare) * 100, 4);
          return (
            <button
              key={p.label}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              className={`w-full rounded-xl border px-2.5 py-1.5 text-left text-xs transition ${
                isAct
                  ? 'border-[#682C7C]/35 bg-[#FAF8FC] shadow-xs'
                  : 'border-transparent hover:bg-[#FAF8FC]/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SocialChannelIcon platform={p.label} className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-bold text-[#292035]">{p.label}</span>
                </div>
                <span className="tabular-nums text-[#635C72]">
                  <strong className="text-[#292035]">{formatInt(p.mentions)}</strong> ({p.sharePct}%)
                  {!isFiltered && p.negativeRatePct !== null && (
                    <>
                      {' '}· <strong className="text-rose-700">{p.negativeRatePct}% neg</strong>
                    </>
                  )}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${barW}%`, backgroundColor: p.color }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
