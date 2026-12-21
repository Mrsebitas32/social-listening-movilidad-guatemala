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
