import { formatInt, formatReach } from '../listening/listeningUtils.js';

export const MOVILIDAD_PERIOD_OPTIONS = [
  { id: 7, label: '7d' },
  { id: 30, label: '30d' },
  { id: 90, label: '90d' },
  { id: 180, label: '180d' },
  { id: 365, label: '1 año' },
];

const SECTION_LABELS = {
  intelligence: 'Informe Estratégico (6 Pilares)',
  overview: 'Resumen y Volumen',
  sentiment: 'Sentimiento y Reputación',
  narratives: 'Temas y Narrativas',
  sources: 'Fuentes y Canales',
  queries: 'Palabras Clave y Búsquedas',
  mentions: 'Menciones y Alertas',
};

const SYSTEM_LABELS = {
  ALL: 'Todos los sistemas (AeroMetro, Transmetro, MetroRiel y Tránsito GT)',
  AM: 'AeroMetro',
  TM: 'Transmetro',
  MR: 'MetroRiel',
  TG: 'Tránsito GT',
};

const asArr = (v) => (Array.isArray(v) ? v : []);

export function buildMovilidadAiContext({ data, windowSlice, section, activeSystem, periodDays }) {
  if (!data || !windowSlice) return null;
  const w30 = data.windows?.w30 || {};
  const u = windowSlice.universe || {};
  const active = windowSlice.active || u;

  const systems = ['AM', 'TM', 'MR', 'TG']
    .map((code) => {
      const s = windowSlice.systems?.[code];
      if (!s) return null;
      return {
        code,
        name: SYSTEM_LABELS[code],
        mentions: s.mentions || 0,
        reach: s.reach || 0,
        positive: s.positive || 0,
        negative: s.negative || 0,
        pos_pct: s.posPct,
        neg_pct: s.negPct,
        share_pct: u.mentions ? Number((((s.mentions || 0) / u.mentions) * 100).toFixed(1)) : 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.mentions - a.mentions);

  const platforms = asArr(windowSlice.platforms || w30.platforms).slice(0, 8).map((p) => ({
    platform: p.platform,
    mentions: p.mentions || 0,
    share_pct: p.sharePct,
    negative_rate_pct: p.negativeRatePct,
  }));

  const emotions = asArr(windowSlice.emotions?.items || w30.emotions?.items).slice(0, 10).map((e) => ({
    label: e.label,
    pct: e.pct ?? e.sharePct,
    mentions: e.mentions,
    polarity: e.polarity,
  }));

  const narratives = asArr(w30.narratives || w30.thematicNarratives).slice(0, 8).map((n) => ({
    name: n.title || n.name || n.narrative,
    mentions: n.mentions || n.volume || 0,
    share_pct: n.sharePct ?? null,
    sentiment: n.sentiment || n.tone || null,
    risk: n.risk || null,
  }));

  const episodes = asArr(w30.episodes).slice(0, 6).map((ep) => ({
    dates: ep.dates,
    title: ep.title,
    volume: ep.volume,
    tone: ep.tone,
    summary: String(ep.summary || '').slice(0, 140),
  }));

  return {
    dashboard_type: 'social_listening_movilidad',
    meta: {
      project: `Escucha Digital · ${data.meta?.subject || 'Movilidad Urbana Guatemala'}`,
      last_closed_day: data.meta?.windows?.w30?.cutDate || '2026-12-24',
      note: data.meta?.noiseCaveat || 'Conversación pública digital orgánica de movilidad urbana en Guatemala.',
    },
    active_view: {
      tab_label: SECTION_LABELS[section] || 'Resumen y Volumen',
      period_label: windowSlice.periodLabel || (periodDays === 365 ? 'Último año' : `Últimos ${periodDays} días`),
      scope_label: SYSTEM_LABELS[activeSystem] || SYSTEM_LABELS.ALL,
      selected_platform: 'ALL',
      platform_label: 'Todos los canales',
    },
    summary: {
      mentions: active.mentions ?? u.mentions ?? 0,
      reach: active.reach ?? u.reach ?? 0,
      avg_daily: active.avgDaily ?? u.avgDaily ?? 0,
      mentions_delta_pct: active.mentionsDeltaPct ?? u.mentionsDeltaPct ?? null,
      reach_delta_pct: active.reachDeltaPct ?? u.reachDeltaPct ?? null,
      positive: active.positive ?? u.positive ?? 0,
      negative: active.negative ?? u.negative ?? 0,
      neutral: active.neutral ?? u.neutral ?? 0,
      pos_pct: active.posPct ?? u.posPct ?? 0,
      neg_pct: active.negPct ?? u.negPct ?? 0,
      neu_pct: active.neuPct ?? u.neuPct ?? 0,
      peak_day: active.peakDay ? `${active.peakDay.shortDate} (${active.peakDay.mentions} menc.)` : null,
    },
    systems,
    platforms,
    emotions,
    narratives,
    episodes,
    hashtags: asArr(w30.hashtags).slice(0, 8).map((h) => ({ tag: h.tag || h.name, mentions: h.mentions || h.count })),
    alerts: asArr(data.strategicPillars?.alerts || data.alerts).slice(0, 5),
    key_quotes: asArr(data.verifiedMentionsSample).slice(0, 8).map((m) => ({
      platform: m.platform,
      author: m.author,
      sentiment: m.sentiment,
      narrative: m.narrative,
      excerpt: String(m.excerpt || '').slice(0, 140),
    })),
  };
}

export function getMovilidadDomainConfig(section) {
  return {
    trustLine:
      'Cruza AeroMetro, Transmetro, MetroRiel y Tránsito GT por periodo (7d a 1 año), sentimiento, emociones, picos de crisis y canales críticos.',
    featuredPreset: {
      label: 'Generar Infografía Ejecutiva + PDF',
      subtitle: 'Lámina visual comparativa de los 4 sistemas de movilidad con PDF y PNG en 1 clic',
      prompt:
        'Crea una infografía ejecutiva visual lista para exportar a PDF y PNG sobre la conversación de movilidad urbana en Guatemala en este corte: compara AeroMetro, Transmetro, MetroRiel y Tránsito GT con 4 KPIs verificados, gráfico comparativo, principal foco de crisis y 3 acciones de comunicación.',
    },
    presets: [
      {
        id: 'brief',
        label: 'Pulso Movilidad',
        sub: 'Veredicto y sistemas',
        icon: 'target',
        mode: 'deep',
        accent: 'from-[#662B81] to-[#43195a]',
        prompt:
          'Haz un brief ejecutivo de sala de guerra del corte activo: qué sistema domina el volumen y el alcance, cómo está el balance positivo vs. negativo y qué cambió respecto al periodo anterior.',
      },
      {
        id: 'crisis',
        label: 'Focos de Crítica',
        sub: 'Picos y canales duros',
        icon: 'alert',
        mode: 'fast',
        accent: 'from-amber-600 to-orange-600',
        prompt:
          '¿Dónde está la mayor tasa de negatividad (canales, sistemas y episodios críticos) y qué reclamos concretos están impulsando el malestar ciudadano?',
      },
      {
        id: 'metroriel',
        label: 'Foco MetroRiel',
        sub: 'Oportunidades y riesgos',
        icon: 'flame',
        mode: 'fast',
        accent: 'from-[#008991] to-[#00646b]',
        prompt:
          'Analiza específicamente la conversación alrededor de MetroRiel y AeroMetro frente al ruido de Tránsito GT: qué narrativas generan apoyo y cuáles representan riesgo reputacional.',
      },
      {
        id: 'plan',
        label: 'Plan Táctico 7d',
        sub: 'Mensajes y canales',
        icon: 'compass',
        mode: 'deep',
        accent: 'from-emerald-600 to-teal-600',
        prompt:
          'Propón un plan táctico de 7 días para capitalizar las narrativas favorables de movilidad y contener los focos críticos en las plataformas con mayor rechazo.',
      },
    ],
    suggestedQuestions:
      section === 'sentiment'
        ? [
            '¿Qué plataforma tiene la tasa de negatividad más alta y por qué?',
            '¿Qué emociones dominan la conversación sobre movilidad en este periodo?',
            '¿Cuál sistema tiene mejor reputación neta y cuál concentra más quejas?',
          ]
        : [
            'Compara AeroMetro, Transmetro, MetroRiel y Tránsito GT en menciones y negatividad',
            '¿Qué episodio o día pico explicó el mayor salto de conversación en este corte?',
            'Genera una infografía lista para PDF con el balance reputacional de movilidad',
          ],
  };
}

export function buildMovilidadFallbackAnswer(question, context) {
  const s = context?.summary || {};
  const topSys = context?.systems?.[0];
  const topPlat = context?.platforms?.[0];
  return {
    title: 'Diagnóstico de Movilidad Urbana · Guatemala',
    verdict: `El corte activo registra ${formatInt(s.mentions || 0)} menciones y ${formatReach(s.reach || 0)} de alcance (${s.pos_pct ?? 0}% positivo vs. ${s.neg_pct ?? 0}% negativo). ${topSys ? `${topSys.name} lidera con ${formatInt(topSys.mentions)} menciones (${topSys.share_pct}%).` : ''}`,
    kpis: [
      { label: 'Menciones', value: formatInt(s.mentions || 0), delta: s.mentions_delta_pct !== null ? `${s.mentions_delta_pct >= 0 ? '+' : ''}${s.mentions_delta_pct}%` : undefined, tone: 'neutral' },
      { label: 'Alcance', value: formatReach(s.reach || 0), delta: s.peak_day || undefined, tone: 'positive' },
      { label: 'Tono Pos / Neg', value: `${s.pos_pct ?? 0}% / ${s.neg_pct ?? 0}%`, tone: (s.pos_pct || 0) >= (s.neg_pct || 0) ? 'positive' : 'negative' },
      { label: 'Sistema líder', value: topSys?.name || 'Ecosistema', delta: topSys ? `${topSys.share_pct}% cuota` : undefined, tone: 'neutral' },
    ],
    sections: [
      {
        type: 'drivers',
        label: 'Sistemas y Canales Clave',
        items: [
          `Sistema con mayor volumen: ${topSys?.name || 'Tránsito GT'} (${formatInt(topSys?.mentions || 0)} menciones).`,
          `Canal principal de conversación: ${topPlat?.platform || 'Redes sociales'} (${formatInt(topPlat?.mentions || 0)} menciones).`,
        ],
      },
      {
        type: 'actions',
        label: 'Acciones Prioritarias',
        items: [
          'Separar la comunicación de obra estructural (AeroMetro / MetroRiel) del ruido operativo de tráfico diario.',
          'Reforzar vocería visual con avances verificables en los canales de mayor alcance.',
        ],
      },
    ],
    followUps: [
      '¿Qué canal concentra más comentarios negativos?',
      'Compara AeroMetro vs. MetroRiel en este corte',
      'Genera una infografía ejecutiva lista para PDF',
    ],
  };
}
