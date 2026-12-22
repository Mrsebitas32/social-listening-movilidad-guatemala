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
export function EmotionRadarChart({ emotions }) {
  if (!emotions?.items?.length) return null;

  const radarData = emotions.items.map((item) => ({
    emotion: item.label.split(' (')[0],
    fullLabel: item.label,
    pct: item.pct,
    count: item.count,
    polarity: item.polarity,
    note: item.note,
    positiveVal: item.polarity === 'positive' ? item.pct : 0,
    negativeVal: item.polarity === 'negative' ? item.pct : 0,
  }));

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RadarIcon className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Huella Emocional ({formatInt(emotions.totalTagged)} etiquetas)
          </h3>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-extrabold">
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
            <Radar
              name="% Emoción detectada"
              dataKey="pct"
              stroke="#682C7C"
              strokeWidth={2}
              fill="#008991"
              fillOpacity={0.28}
            />
            <Tooltip
              formatter={(value, _name, props) => {
                const p = props?.payload;
                return [
                  `${value}% (${formatInt(p?.count)} menc.) — ${p?.polarity === 'positive' ? 'Positiva' : 'Negativa'}`,
                  p?.fullLabel || 'Emoción',
                ];
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
        {emotions.items.slice(0, 4).map((em) => (
          <div
            key={em.key}
            className="flex items-center justify-between rounded-lg border border-[#E5E0EB] bg-white px-2.5 py-1.5"
          >
            <span className="font-bold text-[#292035]">{em.label.split(' (')[0]}</span>
            <span
              className={`font-extrabold tabular-nums ${
                em.polarity === 'positive' ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {em.pct}% ({formatInt(em.count)})
            </span>
          </div>
        ))}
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
export function NarrativeMomentumMatrixChart({ narratives = [] }) {
  if (!narratives.length) return null;

  const points = narratives.map((n) => ({
    id: n.id,
    name: n.name,
    deltaPct: Number(n.deltaPct || 0),
    netPp: Number(((n.posPct || 0) - (n.negPct || 0)).toFixed(1)),
    total: n.total || 0,
    reach: n.reach || 0,
    q1: n.q1,
    q2: n.q2,
    trajectory: n.trajectory,
    fill: n.deltaPct > 2 ? '#F59E0B' : n.posPct - n.negPct < -10 ? '#DC2626' : '#008991',
  }));

  return (
    <div className="rounded-2xl border border-[#E5E0EB] bg-[#F7F6FA]/50 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#682C7C]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
            Matriz de Momentum: Aceleración Q1→Q2 vs. Saldo Neto de Sentimiento
          </h3>
        </div>
        <span className="text-[10px] font-bold text-[#635C72]">
          Tamaño de burbuja = volumen 30d
        </span>
      </div>

      <div className="h-[270px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 14, right: 20, bottom: 14, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
            <XAxis
              type="number"
              dataKey="deltaPct"
              name="Cambio Q1→Q2"
              unit="%"
              domain={[-25, 75]}
              tick={{ fontSize: 10, fill: '#635C72' }}
            />
            <YAxis
              type="number"
              dataKey="netPp"
              name="Saldo Neto"
              unit=" pp"
              domain={[-24, 6]}
              tick={{ fontSize: 10, fill: '#635C72' }}
            />
            <ZAxis type="number" dataKey="total" range={[180, 950]} name="Menciones" />
            <ReferenceLine x={0} stroke="#292035" strokeOpacity={0.35} strokeDasharray="4 4" />
            <ReferenceLine y={0} stroke="#292035" strokeOpacity={0.35} strokeDasharray="4 4" />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0]?.payload;
                return (
                  <div className="max-w-[260px] rounded-xl border border-[#E5E0EB] bg-white p-2.5 text-xs shadow-md">
                    <div className="font-extrabold text-[#682C7C]">
                      {d.id} · {d.name}
                    </div>
                    <div className="mt-1 space-y-0.5 text-[11px] text-[#292035]">
                      <div>
                        Volumen: <strong>{formatInt(d.total)}</strong> ({d.q1} → {d.q2})
                      </div>
                      <div>
                        Momentum: <strong>{d.deltaPct > 0 ? `+${d.deltaPct}%` : `${d.deltaPct}%`}</strong>
                      </div>
                      <div>
                        Saldo neto: <strong>{d.netPp > 0 ? `+${d.netPp}` : d.netPp} pp</strong>
                      </div>
                      <div className="text-[#008991]">Alcance: {formatReach(d.reach)}</div>
                    </div>
                  </div>
                );
              }}
            />
            <Scatter data={points} name="Narrativas">
              {points.map((p) => (
                <Cell key={p.id} fill={p.fill} fillOpacity={0.85} stroke="#292035" strokeWidth={1} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] font-bold text-[#635C72]">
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
