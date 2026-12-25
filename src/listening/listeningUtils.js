/**
 * Utilidades puras e independientes para el módulo Social Listening.
 * No comparte estado ni fórmulas con el módulo de analítica de canales propios.
 */

export const LISTENING_PALETTE = {
  purple: '#682C7C',
  teal: '#008991',
  amber: '#F2BB39',
  positive: '#059669',
  negative: '#DC2626',
  neutral: '#64748B',
  ink: '#292035',
  muted: '#635C72',
  bg: '#F7F6FA',
};

export const LISTENING_PLATFORM_COLORS = {
  Facebook: '#1877F2',
  'X (Twitter)': '#1E293B',
  News: '#008991',
  Instagram: '#E1306C',
  TikTok: '#0F766E',
  'YouTube/Videos': '#E11D48',
  'Blogs/Web': '#682C7C',
};

export function formatReach(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return 'N/D';
  const v = Number(n);
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(2).replace('.', ',')} M`;
  if (Math.abs(v) >= 1_000) return `${(v / 1_000).toFixed(1).replace('.', ',')} mil`;
  return new Intl.NumberFormat('es-GT').format(Math.round(v));
}

export function formatInt(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return 'N/D';
  return new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(Math.round(Number(n)));
}

/**
 * Parsea una lista de términos separados por comas o saltos de línea para reglas + / -.
 */
export function parseTermList(raw) {
  if (Array.isArray(raw)) {
    return raw.map((t) => String(t || '').trim()).filter(Boolean);
  }
  return String(raw || '')
    .split(/[,\n;|]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Normaliza texto para coincidencia insensible a mayúsculas y tildes sin modificar los datos originales.
 */
export function normalizeListeningText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Evalúa si un texto cumple una regla Booleana:
 * - baseTerms: al menos uno de los términos principales/OR debe estar presente (si hay)
 * - requiredTerms (+): TODOS los términos obligatorios deben aparecer en el texto
 * - excludedTerms (-): NINGUNO de los términos excluidos puede aparecer
 */
export function matchesBooleanQuery(text, rule) {
  if (!rule) return true;
  const hay = normalizeListeningText(text);
  const baseTerms = parseTermList(rule.baseTerms);
  const requiredTerms = parseTermList(rule.requiredTerms);
  const excludedTerms = parseTermList(rule.excludedTerms);

  if (baseTerms.length > 0 && !baseTerms.some((t) => hay.includes(normalizeListeningText(t)))) {
    return false;
  }
  for (const req of requiredTerms) {
    if (!hay.includes(normalizeListeningText(req))) return false;
  }
  for (const exc of excludedTerms) {
    if (hay.includes(normalizeListeningText(exc))) return false;
  }
  return true;
}

/**
 * Parser CSV RFC-4180 ligero compatible con exportaciones estándar de escucha social (coma o punto y coma).
 */
export function parseListeningCsv(csvText) {
  const clean = String(csvText || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const firstLine = clean.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i += 1;
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => normalizeListeningText(h));

  const findIdx = (candidates) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const idxDate = findIdx(['date', 'fecha', 'created', 'published']);
  const idxAuthor = findIdx(['author', 'autor', 'user', 'profile', 'handle']);
  const idxTitle = findIdx(['title', 'titulo']);
  const idxContent = findIdx(['content', 'mention', 'text', 'mencion', 'description', 'excerpt']);
  const idxPlatform = findIdx(['category', 'platform', 'source type', 'plataforma', 'red', 'channel']);
  const idxSource = findIdx(['source', 'domain', 'fuente', 'medio', 'host']);
  const idxSentiment = findIdx(['sentiment', 'sentimiento', 'tone']);
  const idxReach = findIdx(['reach', 'alcance', 'estimated reach']);
  const idxUrl = findIdx(['url', 'link', 'enlace']);
  const idxKeyword = findIdx(['keyword', 'search', 'busqueda', 'query', 'group']);

  return rows.slice(1).map((cols, index) => {
    const rawDate = idxDate >= 0 ? cols[idxDate] || '' : '';
    const isoDate = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : rawDate.slice(0, 10);
    const title = idxTitle >= 0 ? cols[idxTitle] || '' : '';
    const content = idxContent >= 0 ? cols[idxContent] || '' : '';
    const excerpt = [title, content].filter(Boolean).join(' — ') || cols.filter(Boolean).slice(0, 3).join(' · ');

    const rawSent = normalizeListeningText(idxSentiment >= 0 ? cols[idxSentiment] || '' : '');
    let sentiment = 'Neutral';
    if (rawSent.includes('pos')) sentiment = 'Positivo';
    else if (rawSent.includes('neg')) sentiment = 'Negativo';

    const rawPlat = (idxPlatform >= 0 ? cols[idxPlatform] || '' : '') || (idxSource >= 0 ? cols[idxSource] || '' : '');
    let platform = rawPlat || 'Web/Otros';
    const platLow = normalizeListeningText(rawPlat);
    if (platLow.includes('facebook')) platform = 'Facebook';
    else if (platLow.includes('twitter') || platLow === 'x' || platLow.includes('x.com')) platform = 'X (Twitter)';
    else if (platLow.includes('tiktok')) platform = 'TikTok';
    else if (platLow.includes('youtube') || platLow.includes('video')) platform = 'YouTube/Videos';
    else if (platLow.includes('news') || platLow.includes('noticia')) platform = 'News';
    else if (platLow.includes('blog') || platLow.includes('web')) platform = 'Blogs/Web';

    const reachRaw = idxReach >= 0 ? String(cols[idxReach] || '').replace(/[^0-9.]/g, '') : '';
    const reach = reachRaw ? Number(reachRaw) : 0;

    return {
      id: `CSV-${index + 1}`,
      date: isoDate || 'Sin fecha',
      author: (idxAuthor >= 0 ? cols[idxAuthor] : '') || (idxSource >= 0 ? cols[idxSource] : '') || 'Fuente externa',
      platform,
      sourceDomain: idxSource >= 0 ? cols[idxSource] || '' : '',
      sentiment,
      reach: Number.isFinite(reach) ? reach : 0,
      excerpt,
      url: idxUrl >= 0 ? cols[idxUrl] || '' : '',
      keyword: idxKeyword >= 0 ? cols[idxKeyword] || '' : '',
      narrative: (idxKeyword >= 0 ? cols[idxKeyword] : '') || 'Exportación CSV cargada',
      scope: 'CSV importado',
      classification: 'Mención real importada',
      sourceDoc: 'CSV cargado en sesión',
    };
  });
}

/**
 * Calcula estadísticas agregadas a partir de menciones importadas por CSV,
 * opcionalmente filtradas por una de las reglas Booleanas (+ / -).
 */
export function aggregateCsvMentions(mentions = [], activeRule = null) {
  const filtered = activeRule
    ? mentions.filter((m) => matchesBooleanQuery(`${m.excerpt} ${m.author} ${m.keyword || ''}`, activeRule))
    : mentions;

  const bySentiment = { Positivo: 0, Negativo: 0, Neutral: 0 };
  const byPlatform = new Map();
  const byDate = new Map();
  let totalReach = 0;

  for (const m of filtered) {
    bySentiment[m.sentiment] = (bySentiment[m.sentiment] || 0) + 1;
    totalReach += m.reach || 0;

    const p = byPlatform.get(m.platform) || { platform: m.platform, mentions: 0, negative: 0, positive: 0, reach: 0 };
    p.mentions += 1;
    p.reach += m.reach || 0;
    if (m.sentiment === 'Negativo') p.negative += 1;
    if (m.sentiment === 'Positivo') p.positive += 1;
    byPlatform.set(m.platform, p);

    if (m.date && m.date !== 'Sin fecha') {
      const d = byDate.get(m.date) || { date: m.date, mentions: 0, negative: 0, positive: 0, reach: 0 };
      d.mentions += 1;
      d.reach += m.reach || 0;
      if (m.sentiment === 'Negativo') d.negative += 1;
      if (m.sentiment === 'Positivo') d.positive += 1;
      byDate.set(m.date, d);
    }
  }

  return {
    totalMentions: filtered.length,
    totalReach,
    sentiment: bySentiment,
    platforms: [...byPlatform.values()].sort((a, b) => b.mentions - a.mentions),
    dailySeries: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
    mentions: filtered,
  };
}

/* ==================== 365-DAY DYNAMIC WINDOW ENGINE (ESTILO SIERO) ==================== */

export const LISTENING_PERIOD_PRESETS = [
  { days: 7, label: '7d' },
  { days: 30, label: '30d' },
  { days: 90, label: '90d' },
  { days: 180, label: '180d' },
  { days: 365, label: '1 año' },
];

const MONTHS_ES_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function formatDateShortEs(iso = '', includeYear = false) {
  if (!iso || iso.length < 10) return iso || '—';
  const y = iso.slice(2, 4);
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const base = `${d} ${MONTHS_ES_SHORT[m - 1] || ''}`;
  return includeYear ? `${base} ${y}` : base;
}

export function formatRangeLabelEs(startIso, endIso) {
  if (!startIso || !endIso) return '—';
  const crossYear = startIso.slice(0, 4) !== endIso.slice(0, 4);
  return `${formatDateShortEs(startIso, crossYear)} – ${formatDateShortEs(endIso, crossYear)}`;
}

function addDaysIso(iso, deltaDays) {
  const dt = new Date(`${iso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function diffDaysInclusive(startIso, endIso) {
  const a = new Date(`${startIso}T12:00:00Z`).getTime();
  const b = new Date(`${endIso}T12:00:00Z`).getTime();
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}

function getMondayIso(iso) {
  const dt = new Date(`${iso}T12:00:00Z`);
  const dow = dt.getUTCDay(); // 0=Sun, 1=Mon..
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

/**
 * Aggregates daily Brand24 points into daily, weekly (Mon–Sun), or monthly buckets.
 */
export function aggregateListeningSeries(dailyRows = [], granularity = 'day', mrByDateMap = null) {
  if (!dailyRows.length) return [];

  if (granularity === 'day') {
    return dailyRows.map((d) => {
      const pos = d.positive || 0;
      const neg = d.negative || 0;
      const mrM = mrByDateMap ? mrByDateMap.get(d.date)?.mentions || 0 : d.directMentions || 0;
      return {
        date: d.date,
        shortDate: d.shortDate || formatDateShortEs(d.date),
        mentions: d.mentions || 0,
        reach: d.reach || 0,
        positive: pos,
        negative: neg,
        negativeSigned: -neg,
        negativeAbs: neg,
        net: pos - neg,
        directMentions: mrM,
        daysInBucket: 1,
      };
    });
  }

  const buckets = new Map();
  for (const d of dailyRows) {
    const key = granularity === 'month' ? d.date.slice(0, 7) : getMondayIso(d.date);
    let b = buckets.get(key);
    if (!b) {
      b = {
        key,
        firstDate: d.date,
        lastDate: d.date,
        mentions: 0,
        reach: 0,
        positive: 0,
        negative: 0,
        directMentions: 0,
        daysInBucket: 0,
      };
      buckets.set(key, b);
    }
    b.lastDate = d.date;
    b.mentions += d.mentions || 0;
    b.reach += d.reach || 0;
    b.positive += d.positive || 0;
    b.negative += d.negative || 0;
    b.directMentions += mrByDateMap ? mrByDateMap.get(d.date)?.mentions || 0 : d.directMentions || 0;
    b.daysInBucket += 1;
  }

  return [...buckets.values()].map((b) => {
    const shortDate =
      granularity === 'month'
        ? `${MONTHS_ES_SHORT[Number(b.key.slice(5, 7)) - 1]} ${b.key.slice(2, 4)}`
        : b.firstDate === b.lastDate
        ? formatDateShortEs(b.firstDate)
        : `${formatDateShortEs(b.firstDate)}–${formatDateShortEs(b.lastDate)}`;
    return {
      date: b.firstDate,
      endDate: b.lastDate,
      shortDate,
      mentions: b.mentions,
      reach: b.reach,
      positive: b.positive,
      negative: b.negative,
      negativeSigned: -b.negative,
      negativeAbs: b.negative,
      net: b.positive - b.negative,
      directMentions: b.directMentions,
      daysInBucket: b.daysInBucket,
    };
  });
}

function summarizeDailySlice(rows = [], prevRows = null, universeMentions = 0) {
  const mentions = rows.reduce((s, d) => s + (d.mentions || 0), 0);
  const reach = rows.reduce((s, d) => s + (d.reach || 0), 0);
  const positive = rows.reduce((s, d) => s + (d.positive || 0), 0);
  const negative = rows.reduce((s, d) => s + (d.negative || 0), 0);
  const neutral = Math.max(0, mentions - positive - negative);
  const posPct = mentions > 0 ? Number(((positive / mentions) * 100).toFixed(1)) : 0;
  const negPct = mentions > 0 ? Number(((negative / mentions) * 100).toFixed(1)) : 0;
  const neuPct = Number(Math.max(0, 100 - posPct - negPct).toFixed(1));
  const netSentimentPp = Number((posPct - negPct).toFixed(1));
  const avgDaily = rows.length > 0 ? Math.round(mentions / rows.length) : 0;
  const ecoSharePct = universeMentions > 0 ? Number(((mentions / universeMentions) * 100).toFixed(1)) : 100;

  const sortedByVol = [...rows].sort((a, b) => (b.mentions || 0) - (a.mentions || 0));
  const peakDay = sortedByVol[0] || null;
  const top3Peaks = sortedByVol.slice(0, 3);

  let prevMentions = null;
  let prevReach = null;
  let mentionsDeltaPct = null;
  let reachDeltaPct = null;

  if (prevRows && prevRows.length > 0) {
    prevMentions = prevRows.reduce((s, d) => s + (d.mentions || 0), 0);
    prevReach = prevRows.reduce((s, d) => s + (d.reach || 0), 0);
    mentionsDeltaPct =
      prevMentions > 0 ? Number((((mentions - prevMentions) / prevMentions) * 100).toFixed(1)) : null;
    reachDeltaPct =
      prevReach > 0 ? Number((((reach - prevReach) / prevReach) * 100).toFixed(1)) : null;
  }

  return {
    mentions,
    reach,
    positive,
    negative,
    neutral,
    posPct,
    negPct,
    neuPct,
    netSentimentPp,
    avgDaily,
    ecoSharePct,
    prevMentions,
    prevReach,
    mentionsDeltaPct,
    reachDeltaPct,
    peakDay,
    top3Peaks,
    dailySeries: rows,
  };
}

const SYSTEM_CLUSTER_META = {
  TG: {
    id: 'transito',
    tag: 'Tránsito / Tráfico / Calle Martí',
    query: 'Tránsito{OR}Tráfico{OR}Calle Martí',
    color: '#E11D48',
    role: 'Dolor diario ciudadano por congestión y accidentes',
  },
  TM: {
    id: 'transmetro',
    tag: 'Transmetro / TuBus / PMT',
    query: 'Transmetro{OR}TuBus{OR}PMT{OR}EMETRA',
    color: '#682C7C',
    role: 'Sistema en operación con mayor volumen del ecosistema',
  },
  AM: {
    id: 'aerometro',
    tag: 'AeroMetro',
    query: 'AeroMetro{OR}Aerometro',
    color: '#008991',
    role: 'Proyecto de teleférico con alto debate público',
  },
  MR: {
    id: 'metroriel',
    tag: 'MetroRiel / FEGUA',
    query: 'Metroriel{OR}Metro Riel{OR}FEGUA',
    color: '#D97706',
    role: 'Proyecto ferroviario metropolitano y Decreto 24-2026',
  },
};

const EMOTION_META = {
  joy: { label: 'Alegría', polarity: 'positive' },
  anticipation: { label: 'Anticipación', polarity: 'positive' },
  trust: { label: 'Confianza', polarity: 'positive' },
  surprise: { label: 'Sorpresa', polarity: 'positive' },
  anger: { label: 'Enojo', polarity: 'negative' },
  disgust: { label: 'Disgusto', polarity: 'negative' },
  fear: { label: 'Miedo', polarity: 'negative' },
  distrust: { label: 'Desconfianza', polarity: 'negative' },
  sadness: { label: 'Tristeza', polarity: 'negative' },
  irony: { label: 'Ironía', polarity: 'negative' },
};

const CORRIDOR_MATCHERS = [
  { key: 'mixco', match: /mixco/i },
  { key: 'villanueva', match: /villa nueva/i },
  { key: 'ejecentral', match: /eje central/i },
  { key: 'scp', match: /santa catarina/i },
];

function sumTupleSlice(tuples = [], startIdx, endIdx) {
  let mentions = 0;
  let reach = 0;
  let positive = 0;
  let negative = 0;
  for (let i = startIdx; i <= endIdx; i += 1) {
    const t = tuples[i];
    if (!t) continue;
    mentions += t[0] || 0;
    reach += t[1] || 0;
    positive += t[2] || 0;
    negative += t[3] || 0;
  }
  return { mentions, reach, positive, negative };
}

function buildEmotionsSummary(emotionsHist, startIdx, endIdx, rangeLabel = '') {
  if (!emotionsHist) return null;
  const rawItems = [];
  let totalTagged = 0;
  for (const [key, meta] of Object.entries(EMOTION_META)) {
    const arr = emotionsHist[key];
    if (!Array.isArray(arr)) continue;
    let count = 0;
    for (let i = startIdx; i <= endIdx; i += 1) {
      count += arr[i] || 0;
    }
    totalTagged += count;
    rawItems.push({ key, label: meta.label, count, polarity: meta.polarity });
  }
  if (totalTagged === 0) return null;

  let posCount = 0;
  let negCount = 0;
  const items = rawItems
    .map((it) => {
      if (it.polarity === 'positive') posCount += it.count;
      else negCount += it.count;
      return {
        ...it,
        pct: Number(((it.count / totalTagged) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.count - a.count);

  const positiveGroupPct = Number(((posCount / totalTagged) * 100).toFixed(1));
  const negativeGroupPct = Number(Math.max(0, 100 - positiveGroupPct).toFixed(1));
  const top1 = items[0];
  const top2 = items[1];
  const analyticalNote = top1
    ? `En ${rangeLabel}, predominó ${top1.label} (${top1.pct}%)${top2 ? ` seguida de ${top2.label} (${top2.pct}%)` : ''}. El bloque favorable suma ${positiveGroupPct}% frente a ${negativeGroupPct}% de fricción.`
    : '';

  return {
    totalTagged,
    positiveGroupPct,
    negativeGroupPct,
    items,
    analyticalNote,
  };
}

function buildNarrativesSlice(hist, startIdx, endIdx, baseNarratives = []) {
  if (!hist?.narratives || !baseNarratives.length) return null;
  const len = endIdx - startIdx + 1;
  const midOffset = Math.max(1, Math.floor(len / 2));
  const h1End = Math.min(endIdx, startIdx + midOffset - 1);
  const h2Start = Math.min(endIdx, startIdx + midOffset);

  const toTuples = (dailyArr = []) =>
    dailyArr.map((d) => [d.mentions || 0, d.reach || 0, d.positive || 0, d.negative || 0]);

  const amTuples = toTuples(hist.systems?.AM || []);
  const mrTuples = toTuples(hist.systems?.MR || []);

  return baseNarratives.map((base) => {
    const src =
      base.id === 'T1'
        ? amTuples
        : base.id === 'T6'
        ? mrTuples
        : hist.narratives[base.id] || [];
    const totalStats = sumTupleSlice(src, startIdx, endIdx);
    const q1Stats = sumTupleSlice(src, startIdx, h1End);
    const q2Stats = sumTupleSlice(src, h2Start, endIdx);
    const q1 = q1Stats.mentions;
    const q2 = q2Stats.mentions;
    const deltaPct =
      q1 > 0
        ? Number((((q2 - q1) / q1) * 100).toFixed(1))
        : q2 > 0
        ? 100
        : 0;
    const total = totalStats.mentions;
    const posPct = total > 0 ? Number(((totalStats.positive / total) * 100).toFixed(1)) : 0;
    const negPct = total > 0 ? Number(((totalStats.negative / total) * 100).toFixed(1)) : 0;
    const netPp = Number((posPct - negPct).toFixed(1));
    return {
      ...base,
      q1,
      q2,
      total,
      reach: totalStats.reach,
      positive: totalStats.positive,
      negative: totalStats.negative,
      posPct,
      negPct,
      netPp,
      deltaPct,
    };
  });
}

/**
 * Slices the 365-day real Brand24 history into the selected time window (7d / 30d / 90d / 180d / 365d / custom),
 * computes comparable previous-window deltas, dynamic AM/TM/MR share, auto-bucketed chart series,
 * dynamic clusters, platforms, emotions, narratives, territorial corridors, peaks, and multi-month insights.
 */
export function computeListeningWindow(
  data,
  { periodDays = 30, customStart = '', customEnd = '', activeSystem = 'ALL', granularityOverride = 'auto' } = {}
) {
  const hist = data?.history365d;
  if (!hist?.universe?.length) return null;

  const dates = hist.dates?.length === hist.universe.length
    ? hist.dates
    : hist.universe.map((d) => d.date);
  const minDate = hist.from || dates[0];
  const maxDate = hist.to || dates[dates.length - 1];

  let startDate = minDate;
  let endDate = maxDate;

  if (periodDays === 'custom' && customStart && customEnd) {
    startDate = customStart < minDate ? minDate : customStart > maxDate ? maxDate : customStart;
    endDate = customEnd > maxDate ? maxDate : customEnd < startDate ? startDate : customEnd;
  } else {
    const span = Math.max(1, Number(periodDays) || 30);
    endDate = maxDate;
    const candidateStart = addDaysIso(maxDate, -(span - 1));
    startDate = candidateStart < minDate ? minDate : candidateStart;
  }

  const dayCount = diffDaysInclusive(startDate, endDate);
  const prevEndDate = addDaysIso(startDate, -1);
  const prevStartDate = addDaysIso(prevEndDate, -(dayCount - 1));
  const hasComparableHistory = prevStartDate >= minDate && prevEndDate >= minDate;

  const startIdx = Math.max(0, dates.findIndex((d) => d >= startDate));
  let endIdx = dates.length - 1;
  for (let i = dates.length - 1; i >= 0; i -= 1) {
    if (dates[i] <= endDate) {
      endIdx = i;
      break;
    }
  }
  const prevStartIdx = hasComparableHistory ? Math.max(0, dates.findIndex((d) => d >= prevStartDate)) : -1;
  let prevEndIdx = -1;
  if (hasComparableHistory) {
    for (let i = dates.length - 1; i >= 0; i -= 1) {
      if (dates[i] <= prevEndDate) {
        prevEndIdx = i;
        break;
      }
    }
  }

  const sliceRange = (arr, fromIso, toIso) =>
    arr.filter((d) => d.date >= fromIso && d.date <= toIso);

  const autoGranularity = dayCount <= 45 ? 'day' : dayCount <= 190 ? 'week' : 'month';
  const granularity = granularityOverride === 'auto' ? autoGranularity : granularityOverride;

  const uRows = sliceRange(hist.universe, startDate, endDate);
  const uPrevRows = hasComparableHistory ? sliceRange(hist.universe, prevStartDate, prevEndDate) : null;

  const mrRows = sliceRange(hist.systems.MR || [], startDate, endDate);
  const mrByDate = new Map(mrRows.map((d) => [d.date, d]));

  const universeSummary = summarizeDailySlice(uRows, uPrevRows, 0);
  universeSummary.chartSeries = aggregateListeningSeries(uRows, granularity, mrByDate);

  const systems = {};
  for (const code of ['AM', 'TM', 'MR', 'TG']) {
    const sRows = sliceRange(hist.systems[code] || [], startDate, endDate);
    const sPrevRows = hasComparableHistory
      ? sliceRange(hist.systems[code] || [], prevStartDate, prevEndDate)
      : null;
    const summary = summarizeDailySlice(sRows, sPrevRows, universeSummary.mentions);
    summary.code = code;
    summary.chartSeries = aggregateListeningSeries(sRows, granularity, null);
    systems[code] = summary;
  }

  // Dynamic 3-system comparison (AM / TM / MR) for the active window
  const triTotalMentions =
    (systems.AM.mentions || 0) + (systems.TM.mentions || 0) + (systems.MR.mentions || 0) || 1;
  const triTotalReach =
    (systems.AM.reach || 0) + (systems.TM.reach || 0) + (systems.MR.reach || 0) || 1;
  const triPrevTotal = hasComparableHistory
    ? (systems.AM.prevMentions || 0) + (systems.TM.prevMentions || 0) + (systems.MR.prevMentions || 0)
    : 0;

  const SOV_LABELS = {
    AM: { system: 'AeroMetro', color: '#008991', role: 'Teleférico urbano: alto volumen con fuerte debate y polarización' },
    TM: { system: 'Transmetro / TuBus', color: '#682C7C', role: 'Sistema en operación con mayor tracción ciudadana y balance estable' },
    MR: { system: 'MetroRiel / FEGUA', color: '#D97706', role: 'Proyecto ferroviario de nicho con picos fuertes ante hitos legislativos' },
  };

  const sovSystems = ['AM', 'TM', 'MR'].map((code) => {
    const s = systems[code];
    const sovPct = Number(((s.mentions / triTotalMentions) * 100).toFixed(1));
    const reachSharePct = Number(((s.reach / triTotalReach) * 100).toFixed(1));
    const prevSovPct =
      hasComparableHistory && triPrevTotal > 0
        ? Number((((s.prevMentions || 0) / triPrevTotal) * 100).toFixed(1))
        : null;
    return {
      code,
      system: SOV_LABELS[code].system,
      color: SOV_LABELS[code].color,
      role: SOV_LABELS[code].role,
      mentions: s.mentions,
      reach: s.reach,
      positive: s.positive,
      negative: s.negative,
      posPct: s.posPct,
      negPct: s.negPct,
      netSentimentPp: s.netSentimentPp,
      sovPct,
      reachSharePct,
      prevSovPct,
      prevMentions: s.prevMentions,
      mentionsDeltaPct: s.mentionsDeltaPct,
    };
  });

  // Dynamic platforms (all 7 Brand24 channels synced to ANY time window!)
  let platforms = null;
  if (hist.platforms) {
    const basePlatMap = new Map(
      (data?.window30d?.platforms || []).map((p) => [p.platform, p])
    );
    const rawPlats = Object.entries(hist.platforms).map(([platName, tuples]) => {
      const st = sumTupleSlice(tuples, startIdx, endIdx);
      const base = basePlatMap.get(platName) || {};
      return {
        platform: platName,
        mentions: st.mentions,
        reach: st.reach,
        positive: st.positive,
        negative: st.negative,
        positiveRatePct: st.mentions > 0 ? Number(((st.positive / st.mentions) * 100).toFixed(1)) : 0,
        negativeRatePct: st.mentions > 0 ? Number(((st.negative / st.mentions) * 100).toFixed(1)) : 0,
        dominantOrigin: base.dominantOrigin || 'Conversación abierta de movilidad',
        ecosystemRole: base.ecosystemRole || `Canal activo en el monitoreo de movilidad.`,
      };
    });
    const platTotal = rawPlats.reduce((s, p) => s + p.mentions, 0) || 1;
    platforms = rawPlats
      .map((p) => ({
        ...p,
        sharePct: Number(((p.mentions / platTotal) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.mentions - a.mentions);
  }

  const rangeLabel = formatRangeLabelEs(startDate, endDate);
  const prevRangeLabel = hasComparableHistory ? formatRangeLabelEs(prevStartDate, prevEndDate) : '';

  // Dynamic 10-emotion footprint + previous comparable window for EmotionRadarChart & Pulse Banner!
  const emotions = buildEmotionsSummary(hist.emotions, startIdx, endIdx, rangeLabel);
  const prevEmotions =
    hasComparableHistory && prevStartIdx >= 0 && prevEndIdx >= prevStartIdx
      ? buildEmotionsSummary(hist.emotions, prevStartIdx, prevEndIdx, prevRangeLabel)
      : null;

  // Dynamic 6 Pilar 3 narratives (1st half vs 2nd half of active window + previous window comparison!)
  const midOffset = Math.max(1, Math.floor((endIdx - startIdx + 1) / 2));
  const half1EndDate = dates[Math.min(endIdx, startIdx + midOffset - 1)] || endDate;
  const half2StartDate = dates[Math.min(endIdx, startIdx + midOffset)] || startDate;
  const half1Label = formatRangeLabelEs(startDate, half1EndDate);
  const half2Label = formatRangeLabelEs(half2StartDate, endDate);

  const baseNarratives = data?.strategicReport?.pillar3_narrativeTrajectories || [];
  const narratives = buildNarrativesSlice(hist, startIdx, endIdx, baseNarratives);
  const prevNarratives =
    hasComparableHistory && prevStartIdx >= 0 && prevEndIdx >= prevStartIdx
      ? buildNarrativesSlice(hist, prevStartIdx, prevEndIdx, baseNarratives)
      : [];

  // Dynamic 4 Pilar 5 territorial corridors
  let corridors = null;
  if (hist.corridors && data?.strategicReport?.pillar5_territorialBreakdown?.length) {
    corridors = data.strategicReport.pillar5_territorialBreakdown.map((base) => {
      const matcher = CORRIDOR_MATCHERS.find((m) => m.match.test(base.corridor));
      const tuples = matcher ? hist.corridors[matcher.key] : null;
      if (!tuples) return base;
      const st = sumTupleSlice(tuples, startIdx, endIdx);
      const posPct = st.mentions > 0 ? Number(((st.positive / st.mentions) * 100).toFixed(1)) : 0;
      const negPct = st.mentions > 0 ? Number(((st.negative / st.mentions) * 100).toFixed(1)) : 0;
      const ratio = st.positive > 0 ? st.negative / st.positive : st.negative > 0 ? 3 : 1;
      const sentimentTag =
        st.mentions === 0
          ? 'Sin actividad en ventana'
          : ratio >= 1.6
          ? `Fricción alta (${(ratio).toFixed(1)}:1 neg/pos)`
          : posPct - negPct >= 2
          ? 'Balance favorable / apoyo'
          : negPct - posPct >= 1.5
          ? 'Tensión por obras y tráfico'
          : 'Equilibrado / Técnico';
      return {
        ...base,
        mentions: st.mentions,
        reach: st.reach,
        positive: st.positive,
        negative: st.negative,
        neutral: Math.max(0, st.mentions - st.positive - st.negative),
        posPct,
        negPct,
        sentimentTag,
      };
    });
  }

  // Dynamic clusters/hashtags for InteractiveClusterConstellation & InteractiveHashtagPulseChart
  const windowHashtags = ['TG', 'TM', 'AM', 'MR'].map((code) => {
    const meta = SYSTEM_CLUSTER_META[code];
    const s = systems[code];
    return {
      id: meta.id,
      code,
      tag: meta.tag,
      query: meta.query,
      color: meta.color,
      role: meta.role,
      narrative: meta.role,
      total: s.mentions,
      reach: s.reach,
      positive: s.positive,
      negative: s.negative,
      avgDaily: Number((s.mentions / Math.max(1, dayCount)).toFixed(1)),
      prevCutTotal: s.prevMentions,
      dailySeries: s.chartSeries,
    };
  });

  // Add Congreso cluster from 30d reference ONLY when viewing default latest 30d window
  const congreso30 = (data?.window30d?.hashtags || []).find((h) => h.id === 'congreso');
  if (congreso30 && periodDays === 30 && endDate === maxDate) {
    windowHashtags.push(congreso30);
  }

  // Multi-month structural shift insight (auto-computed for >= 90d windows!)
  let structuralInsight = null;
  if (dayCount >= 90) {
    const midIdx = Math.floor(uRows.length / 2);
    const firstHalfU = uRows.slice(0, midIdx);
    const secondHalfU = uRows.slice(midIdx);
    const firstAvg = firstHalfU.reduce((s, d) => s + d.mentions, 0) / Math.max(1, firstHalfU.length);
    const secondAvg = secondHalfU.reduce((s, d) => s + d.mentions, 0) / Math.max(1, secondHalfU.length);
    const growthPct = firstAvg > 0 ? Math.round(((secondAvg - firstAvg) / firstAvg) * 100) : 0;

    // Monthly series across AM / TM / MR / TG for structural chart
    const monthlyMap = new Map();
    for (let i = 0; i < uRows.length; i += 1) {
      const dt = uRows[i].date;
      const ym = dt.slice(0, 7);
      let row = monthlyMap.get(ym);
      if (!row) {
        row = {
          monthKey: ym,
          monthLabel: `${MONTHS_ES_SHORT[Number(ym.slice(5, 7)) - 1]} ${ym.slice(2, 4)}`,
          ALL: 0,
          AM: 0,
          TM: 0,
          MR: 0,
          TG: 0,
        };
        monthlyMap.set(ym, row);
      }
      row.ALL += uRows[i].mentions || 0;
      row.AM += systems.AM.dailySeries[i]?.mentions || 0;
      row.TM += systems.TM.dailySeries[i]?.mentions || 0;
      row.MR += systems.MR.dailySeries[i]?.mentions || 0;
      row.TG += systems.TG.dailySeries[i]?.mentions || 0;
    }

    const monthlyComparison = [...monthlyMap.values()];
    const amLeader = systems.TM.mentions >= systems.AM.mentions ? 'TM' : 'AM';
    const mrPeak = systems.MR.peakDay;
    const amPeak = systems.AM.peakDay;

    structuralInsight = {
      growthPct,
      firstAvg: Math.round(firstAvg),
      secondAvg: Math.round(secondAvg),
      firstRangeLabel: formatRangeLabelEs(firstHalfU[0]?.date, firstHalfU[firstHalfU.length - 1]?.date),
      secondRangeLabel: formatRangeLabelEs(secondHalfU[0]?.date, secondHalfU[secondHalfU.length - 1]?.date),
      amLeader,
      mrPeak,
      amPeak,
      monthlyComparison,
    };
  }

  const activeSummary = activeSystem !== 'ALL' && systems[activeSystem] ? systems[activeSystem] : universeSummary;
  const isDefault30d = periodDays === 30 && endDate === maxDate;
  const periodLabel =
    periodDays === 365
      ? '1 año'
      : periodDays === 'custom'
      ? `${dayCount} días`
      : `${dayCount}d`;

  // Dynamic Top 5 Peak Coyunturas inside [startDate..endDate], enriched with curated editorial notes when a date matches!
  const crossYear = startDate.slice(0, 4) !== endDate.slice(0, 4);
  const curatedByDate = new Map(
    (data?.strategicReport?.pillar2_sentimentEvents || []).map((ev) => [ev.date, ev])
  );
  const p2Events = [...(activeSummary.dailySeries || [])]
    .sort((a, b) => (b.mentions || 0) - (a.mentions || 0))
    .slice(0, 5)
    .map((d, idx) => {
      const mrOnDay = mrByDate.get(d.date)?.mentions || 0;
      const pos = d.positive || 0;
      const neg = d.negative || 0;
      const net = pos - neg;
      const curated = activeSystem === 'ALL' ? curatedByDate.get(d.date) : null;
      return {
        date: d.date,
        shortDate: formatDateShortEs(d.date, crossYear),
        mentions: d.mentions || 0,
        directMentions: activeSystem === 'ALL' ? mrOnDay : d.mentions || 0,
        reach: d.reach || 0,
        positive: pos,
        negative: neg,
        title: curated?.title || `Pico #${idx + 1} · ${formatInt(d.mentions || 0)} menciones`,
        driver:
          curated?.driver ||
          `Alcance del día: ${formatReach(d.reach || 0)}. Balance real: +${formatInt(pos)} a favor y −${formatInt(neg)} en contra${activeSystem === 'ALL' ? ` (${mrOnDay} menc. directas MetroRiel)` : ''}.`,
        tone:
          curated?.tone ||
          (net > 0
            ? `Predomina apoyo (+${net})`
            : net < 0
            ? `Predomina crítica (${net})`
            : 'Equilibrado / informativo'),
      };
    });

  return {
    minDate,
    maxDate,
    startDate,
    endDate,
    dayCount,
    rangeLabel,
    prevStartDate,
    prevEndDate,
    prevRangeLabel,
    hasComparableHistory,
    periodDays,
    periodLabel,
    isDefault30d,
    granularity,
    autoGranularity,
    half1Label,
    half2Label,
    universe: universeSummary,
    systems,
    active: activeSummary,
    sovSystems,
    triTotalMentions,
    triTotalReach,
    platforms,
    emotions,
    prevEmotions,
    narratives,
    prevNarratives,
    corridors,
    p2Events,
    windowHashtags,
    structuralInsight,
  };
}
