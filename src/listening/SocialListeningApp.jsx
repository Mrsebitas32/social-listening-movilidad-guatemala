import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Compass,
  Database,
  FileSpreadsheet,
  Filter,
  Flame,
  Globe2,
  Hash,
  HeartPulse,
  Info,
  Layers,
  MessageSquareQuote,
  Plus,
  Radio,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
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
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import brumLogo from '../assets/brum-logo.png';
import {
  LISTENING_PALETTE,
  LISTENING_PLATFORM_COLORS,
  aggregateCsvMentions,
  formatInt,
  formatReach,
  matchesBooleanQuery,
  normalizeListeningText,
  parseListeningCsv,
  parseTermList,
} from './listeningUtils';
import StrategicIntelligenceView from './StrategicIntelligenceView';
import DailyChangePulseBanner from './DailyChangePulseBanner';
import {
  InteractiveClusterConstellation,
  InteractiveHashtagPulseChart,
} from './InteractiveClusterHub';
import {
  ChannelPolarityMatrixChart,
  EmotionRadarChart,
} from './ListeningAdvancedCharts';
import {
  getChannelColor,
  getEmotionFace,
  SocialChannelIcon,
  SYSTEM_META,
  SystemFilterPills,
} from './socialBrandMeta';

const SYSTEM_REGEX = {
  AM: /aerometro|aero metro|cablev[ií]a|telef[eé]rico|pamplona|roosevelt|árboles|arboles|mixco/i,
  TM: /transmetro|tubus|tu bus|pmt|emetra|transporte municipal|carril exclusivo|bus|buses/i,
  MR: /metroriel|metro riel|fegua|decreto 24|24-2026|ferrov|derecho de v[ií]a|q800|980m|1\.000m|catastral/i,
};

function matchesSystemText(text, systemCode) {
  if (!systemCode || systemCode === 'ALL') return true;
  const rx = SYSTEM_REGEX[systemCode];
  return rx ? rx.test(String(text || '')) : true;
}

const SYSTEM_CLUSTER_IDS = {
  AM: ['aerometro'],
  TM: ['transmetro'],
  MR: ['metroriel', 'congreso'],
};

const MONTHS_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function formatGeneratedDate(raw) {
  if (!raw) return '';
  const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?/);
  if (!m) return String(raw);
  const [, year, month, day, time] = m;
  const mon = MONTHS_ES[Number(month) - 1] || month;
  const dateLabel = `${Number(day)} ${mon} ${year}`;
  return time ? `${dateLabel} · ${time}` : dateLabel;
}

const LISTENING_SECTIONS = [
  { id: 'intelligence', label: 'Informe Estratégico (6 Pilares)', icon: Compass },
  { id: 'overview', label: 'Resumen y Volumen', icon: BarChart3 },
  { id: 'sentiment', label: 'Sentimiento y Reputación', icon: HeartPulse },
  { id: 'narratives', label: 'Temas y Narrativas', icon: Layers },
  { id: 'sources', label: 'Fuentes y Canales', icon: Globe2 },
  { id: 'queries', label: 'Palabras Clave y Búsquedas', icon: Hash },
  { id: 'mentions', label: 'Menciones y Alertas', icon: MessageSquareQuote },
];

const SENTIMENT_BADGE = {
  Positivo: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  Negativo: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  Neutral: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
};

const RISK_BADGE = {
  'Muy alto': 'bg-rose-100 text-rose-800 border border-rose-200',
  Alto: 'bg-amber-100 text-amber-800 border border-amber-200',
  'Alto en municipio': 'bg-orange-100 text-orange-800 border border-orange-200',
  'Potencialmente alto': 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  Crítica: 'bg-rose-100 text-rose-800 border border-rose-200',
  Alta: 'bg-amber-100 text-amber-800 border border-amber-200',
  Media: 'bg-purple-100 text-purple-800 border border-purple-200',
};

function SectionHeader({ icon: Icon, title, subtitle, badge }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#682C7C]/10 text-[#682C7C]">
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#292035] sm:text-lg">{title}</h2>
          {subtitle && <p className="text-xs text-[#635C72]">{subtitle}</p>}
        </div>
      </div>
      {badge && (
        <span className="inline-flex items-center rounded-full bg-[#F7F6FA] px-3 py-1 text-[11px] font-semibold text-[#635C72] ring-1 ring-[#E5E0EB]">
          {badge}
        </span>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, delta, accent = 'purple' }) {
  const accentMap = {
    purple: 'border-t-[#682C7C]',
    teal: 'border-t-[#008991]',
    amber: 'border-t-[#F2BB39]',
    rose: 'border-t-rose-600',
    emerald: 'border-t-emerald-600',
  };
  return (
    <div
      className={`rounded-2xl border border-[#E5E0EB] border-t-4 ${accentMap[accent] || accentMap.purple} bg-white p-4 shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#635C72]">
          {label}
        </span>
        {delta && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
              delta.startsWith('+')
                ? 'bg-emerald-50 text-emerald-700'
                : delta.startsWith('-')
                ? 'bg-rose-50 text-rose-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {delta}
          </span>
        )}
      </div>
      <div className="mt-2 text-2xl font-extrabold tabular-nums text-[#292035] sm:text-3xl">
        {value}
      </div>
      {sub && <p className="mt-1.5 text-xs leading-relaxed text-[#635C72]">{sub}</p>}
    </div>
  );
}

export default function SocialListeningApp({ onSwitchModule }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [section, setSection] = useState('intelligence');
  const [windowMode, setWindowMode] = useState('30d'); // '30d' | '180d'
  const [selectedPrevCutDate, setSelectedPrevCutDate] = useState('');
  const [activeSystem, setActiveSystem] = useState('ALL'); // 'ALL' | 'AM' | 'TM' | 'MR'
  const [narrativeFilter, setNarrativeFilter] = useState('ALL');
  const [mentionPlatform, setMentionPlatform] = useState('ALL');
  const [mentionSentiment, setMentionSentiment] = useState('ALL');
  const [mentionScope, setMentionScope] = useState('ALL');
  const [mentionSearch, setMentionSearch] = useState('');

  // Custom / Imported 12 Boolean rules (+ mandatory / - exclusions) stored locally
  const [customRules, setCustomRules] = useState(() => {
    try {
      const saved = localStorage.getItem('brumListeningBooleanRules');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeRuleId, setActiveRuleId] = useState('ALL');
  const [ruleDraft, setRuleDraft] = useState({
    name: '',
    group: 'Identidad Directa MetroRiel y FEGUA',
    baseTerms: '',
    requiredTerms: '',
    excludedTerms: '',
  });

  // Imported CSV mentions (optional session enrichment from external listening export)
  const [csvMentions, setCsvMentions] = useState(null);
  const [csvFileName, setCsvFileName] = useState('');
  const [csvError, setCsvError] = useState('');
  const csvInputRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.__LISTENING_DATA__) {
      setData(window.__LISTENING_DATA__);
      return undefined;
    }
    let active = true;
    fetch(`${import.meta.env.BASE_URL}data/movilidad-guatemala.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('brumListeningBooleanRules', JSON.stringify(customRules));
    } catch {}
  }, [customRules]);

  const activeRule = useMemo(
    () => customRules.find((r) => r.id === activeRuleId) || null,
    [customRules, activeRuleId]
  );

  const csvAggregates = useMemo(
    () => (csvMentions ? aggregateCsvMentions(csvMentions, activeRule) : null),
    [csvMentions, activeRule]
  );

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError('');
    try {
      const text = await file.text();
      const parsed = parseListeningCsv(text);
      if (parsed.length === 0) {
        setCsvError(
          'No se detectaron filas válidas en el archivo. Asegúrate de usar un CSV estándar con encabezados (Date, Author, Content/Mention, Platform, Sentiment, Reach).'
        );
        return;
      }
      setCsvMentions(parsed);
      setCsvFileName(file.name);
      setSection('mentions');
    } catch (err) {
      setCsvError(`Error leyendo el CSV: ${err.message}`);
    }
  };

  const addBooleanRule = (e) => {
    e.preventDefault();
    if (!ruleDraft.name.trim()) return;
    const next = {
      id: `B24-${Date.now()}`,
      name: ruleDraft.name.trim(),
      group: ruleDraft.group,
      baseTerms: parseTermList(ruleDraft.baseTerms),
      requiredTerms: parseTermList(ruleDraft.requiredTerms),
      excludedTerms: parseTermList(ruleDraft.excludedTerms),
    };
    setCustomRules((prev) => [...prev, next].slice(0, 12));
    setRuleDraft({
      name: '',
      group: ruleDraft.group,
      baseTerms: '',
      requiredTerms: '',
      excludedTerms: '',
    });
  };

  const filteredMentions = useMemo(() => {
    const sysProf = activeSystem !== 'ALL' ? data?.systemsByCode?.[activeSystem] || null : null;
    let base = csvMentions || data?.verifiedMentionsSample || [];
    if (!csvMentions && sysProf) {
      const matchingSample = base.filter((m) =>
        matchesSystemText(`${m.author} ${m.excerpt} ${m.narrative} ${m.episode || ''}`, activeSystem)
      );
      const authorPosts = (sysProf.authors || []).map((a, idx) => ({
        id: `${activeSystem}-AUTH-${idx + 1}`,
        author: a.name,
        platform: a.source === 'News' ? 'Noticias' : a.source || 'Web',
        sentiment:
          a.sentiment === 'positive'
            ? 'Positivo'
            : a.sentiment === 'negative'
            ? 'Negativo'
            : 'Neutral',
        scope: 'Directo ' + sysProf.shortName,
        date: a.date || '',
        excerpt: `Publicación verificada de ${a.name} (${formatInt(a.followers || 0)} seguidores) sobre ${sysProf.name} en ${a.source || 'redes'}.`,
        narrative: sysProf.name,
        classification: a.followers >= 100000 ? 'Medio / Gran alcance' : a.followers >= 1000 ? 'Creador / Voz activa' : 'Cuenta ciudadana',
        sourceDoc: a.url ? 'Ver publicación original' : 'Brand24 verificado',
        url: a.url || '',
      }));
      base = [...matchingSample, ...authorPosts];
    }
    const q = normalizeListeningText(mentionSearch);
    return base.filter((m) => {
      if (mentionPlatform !== 'ALL' && m.platform !== mentionPlatform) return false;
      if (mentionSentiment !== 'ALL' && m.sentiment !== mentionSentiment) return false;
      if (mentionScope !== 'ALL' && m.scope !== mentionScope) return false;
      if (
        activeRule &&
        !matchesBooleanQuery(`${m.excerpt} ${m.author} ${m.narrative || ''} ${m.keyword || ''}`, activeRule)
      ) {
        return false;
      }
      if (q) {
        const hay = normalizeListeningText(
          `${m.author} ${m.excerpt} ${m.narrative} ${m.episode || ''} ${m.platform}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    csvMentions,
    data,
    activeSystem,
    mentionPlatform,
    mentionSentiment,
    mentionScope,
    mentionSearch,
    activeRule,
  ]);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <h2 className="text-lg font-bold">No se pudo cargar el módulo Social Listening</h2>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[#635C72]">
        Cargando datos verificados de Escucha Digital...
      </div>
    );
  }

  const w30 = data.window30d;
  const w180 = data.window180d;
  const activeSysProfile = activeSystem !== 'ALL' ? data.systemsByCode?.[activeSystem] || null : null;
  const activeSysMeta = SYSTEM_META[activeSystem] || SYSTEM_META.ALL;

  // Derived project-level KPIs, peaks, platforms, emotions, narratives, episodes, clusters & alerts
  const sysTotals = activeSysProfile
    ? (() => {
        const total = activeSysProfile.mentions || 0;
        const pos = activeSysProfile.positive || 0;
        const neg = activeSysProfile.negative || 0;
        const neu = Math.max(0, total - pos - neg);
        const posPct = total > 0 ? Number(((pos / total) * 100).toFixed(1)) : 0;
        const negPct = total > 0 ? Number(((neg / total) * 100).toFixed(1)) : 0;
        const neuPct = Number(Math.max(0, 100 - posPct - negPct).toFixed(1));
        const daily = activeSysProfile.dailySeries || [];
        const sortedPeaks = [...daily].sort((a, b) => (b.mentions || 0) - (a.mentions || 0));
        const peakDay = sortedPeaks[0] || null;
        const top3Peaks = sortedPeaks.slice(0, 3);
        const topSource = activeSysProfile.sources?.[0] || null;
        const ecoSharePct =
          w30.summary.totalMentions > 0
            ? Number(((total / w30.summary.totalMentions) * 100).toFixed(1))
            : 0;
        const avgPerDay = daily.length > 0 ? Math.round(total / daily.length) : 0;
        return {
          total,
          reach: activeSysProfile.reach || 0,
          pos,
          neg,
          neu,
          posPct,
          negPct,
          neuPct,
          peakDay,
          top3Peaks,
          topSource,
          ecoSharePct,
          avgPerDay,
        };
      })()
    : null;

  const activeEmotions = activeSysProfile?.emotions || w30.emotions;
  const activeEmotionsBars = (activeEmotions?.items || []).map((item) => {
    const face = getEmotionFace(item.key, item.label);
    return {
      ...item,
      displayLabel: `${face.emoji} ${face.label}`,
    };
  });

  const activePlatformsForSources = activeSysProfile?.sources?.length
    ? activeSysProfile.sources.map((s) => {
        const baseMatch = (w30.platforms || []).find(
          (p) =>
            p.platform === s.platform ||
            (p.platform === 'News' && s.platform === 'Noticias')
        );
        return {
          platform: s.platform,
          mentions: s.mentions,
          sharePct: s.sharePct,
          negativeRatePct: baseMatch?.negativeRatePct ?? null,
          dominantOrigin: baseMatch?.dominantOrigin || `Conversación sobre ${activeSysProfile.name}`,
          ecosystemRole:
            baseMatch?.ecosystemRole ||
            `Concentra el ${s.sharePct}% de las menciones de ${activeSysProfile.shortName}.`,
        };
      })
    : w30.platforms || [];

  const filteredEpisodes = activeSysProfile
    ? (() => {
        const matched = (w30.episodes || []).filter((ep) =>
          matchesSystemText(`${ep.title} ${ep.summary}`, activeSystem)
        );
        if (matched.length >= 2) return matched;
        const peakEps = (sysTotals?.top3Peaks || []).map((d, idx) => ({
          id: `${activeSystem}-P${idx + 1}`,
          dates: d.shortDate,
          pattern: 'Pico diario real',
          title: `Pico #${idx + 1} de conversación sobre ${activeSysProfile.name}`,
          summary: `${formatInt(d.mentions)} menciones y ${formatReach(d.reach)} de alcance en un solo día (${d.positive || 0} positivas, ${d.negative || 0} negativas).`,
          volume: `${formatInt(d.mentions)} menc.`,
          tone:
            (d.positive || 0) > (d.negative || 0)
              ? 'Predomina positivo'
              : (d.negative || 0) > (d.positive || 0)
              ? 'Predomina crítica'
              : 'Equilibrado / informativo',
        }));
        return [...matched, ...peakEps];
      })()
    : w30.episodes || [];

  const filteredHashtags = activeSysProfile
    ? (w30.hashtags || []).filter((h) => (SYSTEM_CLUSTER_IDS[activeSystem] || []).includes(h.id))
    : w30.hashtags || [];

  const filteredLiveClusters = activeSysProfile
    ? (w30.liveKeywordClusters || []).filter((kc) =>
        (SYSTEM_CLUSTER_IDS[activeSystem] || []).includes(kc.id)
      )
    : w30.liveKeywordClusters || [];

  const filteredThematicGroups = activeSysProfile
    ? (data.searchQueriesConfig.thematicGroups || []).filter((g) =>
        matchesSystemText(`${g.name} ${(g.knownTerms || []).join(' ')}`, activeSystem)
      )
    : data.searchQueriesConfig.thematicGroups || [];

  const activeMediaAuthors = activeSysProfile
    ? (activeSysProfile.authors || []).filter((a) =>
        /news|noticias|prensa|soy502|noti7|hora|rep[uú]blica|emisoras|canal|tv|diario|radio|telediario|primicias|cronica|cr[oó]nica/i.test(
          `${a.source || ''} ${a.name || ''}`
        )
      )
    : [];

  const history = data.snapshotsHistory || [];
  const availablePrevCuts = history.length > 1 ? history.slice(0, -1) : [];
  const prevCut =
    availablePrevCuts.find((c) => c.cutDate === selectedPrevCutDate) ||
    availablePrevCuts[availablePrevCuts.length - 1] ||
    null;
  const prevCutShort = prevCut?.cutDate
    ? `${Number(prevCut.cutDate.slice(8))} ${MONTHS_ES[Number(prevCut.cutDate.slice(5, 7)) - 1] || ''}`
    : '';
  const mentionSourceBase = csvMentions || (activeSysProfile ? filteredMentions : data.verifiedMentionsSample);
  const availablePlatforms = [...new Set(mentionSourceBase.map((m) => m.platform))];
  const availableScopes = [...new Set(mentionSourceBase.map((m) => m.scope))];

  return (
    <div className="min-h-screen bg-[#F7F6FA] pb-20 text-[#292035]">
      {/* Module Header */}
      <div
        className="border-b-2 border-[#008991] text-white shadow-md"
        style={{ background: 'linear-gradient(135deg, #292035 0%, #682C7C 58%, #008991 100%)' }}
      >
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src={brumLogo}
              alt="Brum"
              className="h-10 w-auto shrink-0 object-contain sm:h-11"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#008991]/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan-200 ring-1 ring-cyan-300/30">
                  <Radio className="h-3 w-3" /> Social Listening · Conversación Abierta
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-100">
                  Monitor Reputacional Brum
                </span>
              </div>
              <h1 className="mt-1 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                Social Listening · {data.meta.subject}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data.meta.windows?.w30?.generatedDate && (
              <span
                title={data.meta.liveSyncStatus || ''}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-purple-100 ring-1 ring-white/15"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Última actualización: {formatGeneratedDate(data.meta.windows.w30.generatedDate)}
              </span>
            )}
            {/* Period Switcher */}
            <div className="inline-flex rounded-full bg-black/25 p-1 ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => setWindowMode('30d')}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  windowMode === '30d'
                    ? 'bg-[#008991] text-white shadow-sm'
                    : 'text-purple-100 hover:text-white'
                }`}
              >
                30 días ({data.meta.windows?.w30?.label || '30d'})
              </button>
              {w180 && (
                <button
                  type="button"
                  onClick={() => setWindowMode('180d')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    windowMode === '180d'
                      ? 'bg-[#008991] text-white shadow-sm'
                      : 'text-purple-100 hover:text-white'
                  }`}
                >
                  6 meses ({data.meta.windows?.w180?.label || '6m'})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sub-navigation bar for the 8 Listening areas */}
        <div className="mx-auto max-w-[1440px] px-4 pb-3 sm:px-6">
          <nav
            aria-label="Secciones de Social Listening"
            className="flex items-center gap-1.5 overflow-x-auto rounded-full bg-[#180B22]/70 p-1.5 ring-1 ring-white/10"
          >
            {LISTENING_SECTIONS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-[#008991] to-[#00B4D8] text-white shadow'
                      : 'text-purple-100/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Container */}
      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-5 sm:px-6">
        {/* Always-Visible Daily Intelligence Pulse Banner right on entry */}
        <DailyChangePulseBanner
          data={data}
          selectedPrevCutDate={prevCut?.cutDate || ''}
          onSelectPrevCutDate={setSelectedPrevCutDate}
          onJumpSection={setSection}
          activeSystem={activeSystem}
          onSelectSystem={(code) => {
            setActiveSystem((prev) => (prev === code ? 'ALL' : code));
          }}
        />

        {/* ==================== GLOBAL STICKY PROJECT FILTER BAR (VISIBLE ON ALL 7 TABS) ==================== */}
        <div
          className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md transition-colors"
          style={{
            borderColor: activeSystem === 'ALL' ? 'rgba(104, 44, 124, 0.22)' : activeSysMeta.color,
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: activeSystem === 'ALL' ? '#682C7C' : activeSysMeta.color }}
            >
              <Filter className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#292035]">
                  Filtrar pestaña por Proyecto
                </span>
                {activeSysProfile && sysTotals && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: activeSysMeta.color }}
                  >
                    {activeSysMeta.short} · {formatInt(sysTotals.total)} menc. · {formatReach(sysTotals.reach)} alc.
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#635C72]">
                {activeSysProfile && sysTotals ? (
                  <>
                    Mostrando toda esta pestaña filtrada para{' '}
                    <strong style={{ color: activeSysMeta.color }}>{activeSysProfile.name}</strong>{' '}
                    (+{sysTotals.posPct}% a favor · −{sysTotals.negPct}% en contra · {sysTotals.ecoSharePct}% del ecosistema).
                  </>
                ) : (
                  <>
                    Aplica a todas las pestañas:{' '}
                    <strong style={{ color: SYSTEM_META.AM.color }}>AM AeroMetro</strong> ·{' '}
                    <strong style={{ color: SYSTEM_META.TM.color }}>TM Transmetro</strong> ·{' '}
                    <strong style={{ color: SYSTEM_META.MR.color }}>MR MetroRiel</strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SystemFilterPills value={activeSystem} onChange={setActiveSystem} />
            {activeSystem !== 'ALL' && (
              <button
                type="button"
                onClick={() => setActiveSystem('ALL')}
                className="inline-flex items-center gap-1 rounded-full border border-[#E5E0EB] bg-[#F7F6FA] px-2.5 py-1 text-[11px] font-bold text-[#635C72] transition hover:bg-white hover:text-[#292035]"
              >
                <RotateCcw className="h-3 w-3" />
                Ver todos
              </button>
            )}
          </div>
        </div>

        {/* ==================== 0: INFORME ESTRATÉGICO (6 PILARES) ==================== */}
        {section === 'intelligence' && (
          <StrategicIntelligenceView
            data={data}
            prevCut={prevCut}
            activeSystem={activeSystem}
            onChangeSystem={setActiveSystem}
          />
        )}

        {/* ==================== 1 & 2: RESUMEN + VOLUMEN Y EVOLUCIÓN ==================== */}
        {section === 'overview' && (
          <div className="space-y-5">
            {activeSysProfile && sysTotals ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  label={`Menciones · ${activeSysMeta.short} (30d)`}
                  value={formatInt(sysTotals.total)}
                  delta={`${sysTotals.ecoSharePct}% del total`}
                  sub={`Promedio diario: ${formatInt(sysTotals.avgPerDay)} menc./día en los últimos 30 días.`}
                  accent={activeSystem === 'AM' ? 'teal' : activeSystem === 'MR' ? 'amber' : 'purple'}
                />
                <KpiCard
                  label={`Alcance estimado · ${activeSysMeta.code}`}
                  value={formatReach(sysTotals.reach)}
                  sub={
                    sysTotals.peakDay
                      ? `Día pico: ${sysTotals.peakDay.shortDate} (${formatInt(sysTotals.peakDay.mentions)} menc. · ${formatReach(sysTotals.peakDay.reach)} alc.).`
                      : `Alcance acumulado en 30 días para ${activeSysProfile.name}.`
                  }
                  accent="teal"
                />
                <KpiCard
                  label={`Tono · ${activeSysMeta.code} (Pos / Neg)`}
                  value={`${sysTotals.posPct}% / ${sysTotals.negPct}%`}
                  sub={`${formatInt(sysTotals.pos)} positivas · ${formatInt(sysTotals.neg)} negativas · ${formatInt(sysTotals.neu)} neutras (${sysTotals.neuPct}%).`}
                  accent={sysTotals.pos >= sysTotals.neg ? 'emerald' : 'rose'}
                />
                <KpiCard
                  label={`Red principal · ${activeSysMeta.code}`}
                  value={sysTotals.topSource ? `${sysTotals.topSource.platform}` : '—'}
                  delta={sysTotals.topSource ? `${sysTotals.topSource.sharePct}%` : undefined}
                  sub={
                    sysTotals.topSource
                      ? `${formatInt(sysTotals.topSource.mentions)} menciones en ${sysTotals.topSource.platform}. Segunda fuente: ${activeSysProfile.sources?.[1]?.platform || '—'} (${activeSysProfile.sources?.[1]?.sharePct ?? 0}%).`
                      : `Distribución multicanal para ${activeSysProfile.name}.`
                  }
                  accent="purple"
                />
              </div>
            ) : windowMode === '30d' || !w180 ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <KpiCard
                    label="Menciones totales (30d)"
                    value={formatInt(w30.summary.totalMentions)}
                    delta={
                      w30.summary.mentionsDeltaPct !== undefined
                        ? `${w30.summary.mentionsDeltaPct}%`
                        : undefined
                    }
                    sub={
                      w30.summary.directMentions !== undefined
                        ? `Mención directa ${w30.summary.directLabel || data.meta.subject}: ${formatInt(w30.summary.directMentions)} (${formatReach(w30.summary.directReach)} alc.) · ${formatInt(w30.summary.gtMentions)} en GT.`
                        : `Periodo previo: ${formatInt(w30.summary.prevMentions)}.`
                    }
                    accent="purple"
                  />
                  <KpiCard
                    label="Alcance estimado (30d)"
                    value={formatReach(w30.summary.totalReach)}
                    delta={
                      w30.summary.reachDeltaPct !== undefined
                        ? `+${w30.summary.reachDeltaPct}%`
                        : undefined
                    }
                    sub={`Pico diario de volumen: ${w30.summary.peakDay.label} (${formatInt(w30.summary.peakDay.mentions)} menc. · ${w30.summary.peakDay.reachDisplay}).`}
                    accent="teal"
                  />
                  <KpiCard
                    label="Sentimiento positivo / negativo"
                    value={`${w30.summary.positivePct}% / ${w30.summary.negativePct}%`}
                    sub={`${formatInt(w30.summary.positiveMentions)} positivas · ${formatInt(w30.summary.negativeMentions)} negativas · ${formatInt(w30.summary.neutralMentions)} neutras (${w30.summary.neutralPct}%).`}
                    accent="emerald"
                  />
                  <KpiCard
                    label="Geolocalización y clusters (30d)"
                    value={`${formatInt(w30.summary.gtMentions)} en GT`}
                    sub={`${formatInt(w30.summary.earnedMentions)} menciones ganadas · ${formatInt(w30.summary.ownedMentions)} propias · AeroMetro: ${formatInt(w30.summary.aerometroMentions ?? 0)}.`}
                    accent="rose"
                  />
                </div>

                {/* Methodological Noise Note */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                  <div className="flex items-start gap-2.5">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div>
                      <span className="font-bold">Control metodológico de ruido (ventana 30 días):</span>{' '}
                      {data.meta.noiseCaveat}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  label="Universo global (6 meses)"
                  value={formatInt(w180.summary.globalMentions)}
                  sub={`Todas las plataformas (17 jun – 17 dic · 184 días). Alcance global: ${formatReach(w180.summary.globalReach)}.`}
                  accent="purple"
                />
                <KpiCard
                  label="Medios periodísticos (News/Blogs/Web)"
                  value={formatInt(w180.summary.pressMentions)}
                  sub={`Alcance estimado en prensa: ${formatReach(w180.summary.pressReach)}. Mes pico prensa: Sep (384 menciones, 2,96 M alcance).`}
                  accent="teal"
                />
                <KpiCard
                  label="Negatividad: Global vs Prensa"
                  value={`${w180.summary.globalNegativePct}% vs ${w180.summary.pressNegativePct}%`}
                  sub={`${formatInt(w180.summary.globalNegative)} neg. globales vs ${formatInt(w180.summary.pressNegative)} neg. en prensa (93,4% neutra en medios).`}
                  accent="rose"
                />
                <KpiCard
                  label="Pico semestral de negatividad"
                  value={w180.summary.peakHeadline || '30 jul: 225 (148 neg)'}
                  sub={w180.summary.peakNote || 'Mayor pico de menciones negativas en el semestre.'}
                  accent="amber"
                />
              </div>
            )}

            {/* Chart + Chronological Episodes / CSV Daily */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-7">
                <SectionHeader
                  icon={TrendingUp}
                  title={
                    csvAggregates && csvAggregates.dailySeries.length > 0
                      ? 'Evolución diaria desde CSV cargado'
                      : activeSysProfile
                      ? `Pulso diario real de ${activeSysMeta.short} (${data.meta.windows?.w30?.label || '30d'})`
                      : windowMode === '30d' || !w180
                      ? `Pulso diario real de menciones y negatividad (${data.meta.windows?.w30?.label || '30d'})`
                      : `Evolución mensual de menciones totales, prensa y negatividad (${data.meta.windows?.w180?.label || '6m'})`
                  }
                  subtitle={
                    csvAggregates && csvAggregates.dailySeries.length > 0
                      ? `${formatInt(csvAggregates.totalMentions)} menciones filtradas del CSV cargado en sesión`
                      : activeSysProfile && sysTotals
                      ? `${formatInt(sysTotals.total)} menciones de ${activeSysProfile.name} · +${formatInt(sysTotals.pos)} positivas y −${formatInt(sysTotals.neg)} negativas día a día.`
                      : windowMode === '30d' || !w180
                      ? `${formatInt(w30.summary.totalMentions)} menciones totales vs. ${w30.summary.directLabel || 'directas'} (${formatInt(w30.summary.directMentions ?? 0)}) y negativas (${formatInt(w30.summary.negativeMentions)}).`
                      : `Comparación mensual de universo global (${formatInt(w180.summary.globalMentions)}) y menciones en prensa (${formatInt(w180.summary.pressMentions)}).`
                  }
                  badge={
                    csvAggregates
                      ? 'CSV en sesión'
                      : activeSysProfile
                      ? `${activeSysMeta.code} · Serie real 30d`
                      : windowMode === '30d' || !w180
                      ? 'Serie diaria real 30d'
                      : 'Serie real 6m'
                  }
                />
                <div className="h-[290px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {csvAggregates && csvAggregates.dailySeries.length > 0 ? (
                      <ComposedChart data={csvAggregates.dailySeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#635C72' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                        <Tooltip />
                        <Bar dataKey="mentions" name="Menciones" fill="#682C7C" radius={[6, 6, 0, 0]} />
                        <Line type="monotone" dataKey="negative" name="Negativas" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 3 }} />
                      </ComposedChart>
                    ) : activeSysProfile?.dailySeries?.length > 0 ? (
                      <ComposedChart data={activeSysProfile.dailySeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                        <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={3} />
                        <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                        <Tooltip formatter={(val, name) => [formatInt(val), name]} />
                        <Bar dataKey="mentions" name={`Menciones ${activeSysMeta.code}`} fill={activeSysMeta.color} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="positive" name="Positivas" fill="#10B981" radius={[4, 4, 0, 0]} />
                        <Line type="monotone" dataKey="negative" name="Negativas" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 2.5 }} />
                      </ComposedChart>
                    ) : (windowMode === '30d' || !w180) && w30.dailySeries ? (
                      <ComposedChart data={w30.dailySeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                        <XAxis dataKey="shortDate" tick={{ fontSize: 10, fill: '#635C72' }} interval={3} />
                        <YAxis tick={{ fontSize: 11, fill: '#635C72' }} />
                        <Tooltip formatter={(val, name) => [formatInt(val), name]} />
                        <Bar dataKey="mentions" name="Menciones totales" fill="#682C7C" radius={[4, 4, 0, 0]} />
                        <Bar
                          dataKey={w30.summary.directMentions !== undefined ? 'directMentions' : 'gtMentions'}
                          name={w30.summary.directLabel || 'Menciones directas'}
                          fill="#008991"
                          radius={[4, 4, 0, 0]}
                        />
                        <Line type="monotone" dataKey="negative" name="Negativas" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 2.5 }} />
                      </ComposedChart>
                    ) : (
                      <ComposedChart data={w180.monthlyGlobalSeries || w180.monthlySeries} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#635C72' }} />
                        <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#635C72' }} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#DC2626' }} />
                        <Tooltip
                          formatter={(val, name) => [formatInt(val), name]}
                          labelFormatter={(l) => `Mes: ${l}`}
                        />
                        <Bar yAxisId="left" dataKey="mentions" name="Menciones globales" fill="#682C7C" radius={[6, 6, 0, 0]} />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="negative"
                          name="Negativas globales"
                          stroke="#DC2626"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                      </ComposedChart>
                    )}
                  </ResponsiveContainer>
                </div>

                {/* Key Window Highlights */}
                {w30.summary.highlights && (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {w30.summary.highlights.map((hl, idx) => (
                      <div key={hl.title} className="rounded-xl bg-[#F7F6FA] p-3 text-xs">
                        <span className={`font-bold ${idx === 0 ? 'text-[#682C7C]' : 'text-[#008991]'}`}>
                          {hl.title}
                        </span>{' '}
                        <span className="font-semibold text-[#292035]">{hl.metric}</span>
                        <p className="mt-0.5 text-[11px] text-[#635C72]">{hl.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Chronological Episode Feed */}
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-5">
                <SectionHeader
                  icon={Activity}
                  title={
                    activeSysProfile
                      ? `Episodios y picos de ${activeSysMeta.short} (30 días)`
                      : 'Línea cronológica de episodios (30 días)'
                  }
                  subtitle={
                    activeSysProfile
                      ? `${filteredEpisodes.length} hitos y picos vinculados directamente a ${activeSysProfile.name}.`
                      : `${w30.episodes.length} episodios trazados en ${data.meta.windows?.w30?.label || 'el periodo'} con origen y trayectoria.`
                  }
                  badge={`${filteredEpisodes.length} episodios`}
                />
                <div className="max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                  {filteredEpisodes.map((ep) => (
                    <div
                      key={ep.id}
                      className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3 transition hover:border-[#682C7C]/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-extrabold text-[#682C7C]">
                          {ep.id} · {ep.dates}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#635C72] ring-1 ring-[#E5E0EB]">
                          {ep.pattern}
                        </span>
                      </div>
                      <h3 className="mt-1 text-xs font-bold text-[#292035]">{ep.title}</h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{ep.summary}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-[#008991]">
                        <span>Volumen: {ep.volume}</span>
                        <span>·</span>
                        <span>Tono: {ep.tone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {windowMode === '30d' && w30.hashtags?.length > 0 && (
              <div className="space-y-5">
                <InteractiveClusterConstellation
                  hashtags={w30.hashtags}
                  totalUniverse={w30.summary.totalMentions}
                  prevCutLabel={prevCutShort}
                  activeSystem={activeSystem}
                />
                <InteractiveHashtagPulseChart
                  hashtags={w30.hashtags}
                  windowLabel={data.meta.windows?.w30?.label || '30 días'}
                  activeSystem={activeSystem}
                />
              </div>
            )}
          </div>
        )}

        {/* ==================== 3: SENTIMIENTO Y REPUTACIÓN ==================== */}
        {section === 'sentiment' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Emotions Chart */}
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-6">
                <SectionHeader
                  icon={HeartPulse}
                  title={`Emociones predominantes · ${activeSysMeta.short} (30d)`}
                  subtitle={`Emociones positivas: ${activeEmotions.positiveGroupPct}% vs. negativas: ${activeEmotions.negativeGroupPct}% (${formatInt(activeEmotions.totalTagged || 0)} etiquetas emocionales)`}
                  badge={activeSystem === 'ALL' ? (data.meta.windows?.w30?.label || '30 días') : activeSysMeta.short}
                />
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={activeEmotionsBars}
                      layout="vertical"
                      margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" horizontal={false} />
                      <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#635C72' }} />
                      <YAxis
                        type="category"
                        dataKey="displayLabel"
                        width={145}
                        tick={{ fontSize: 11, fill: '#292035', fontWeight: 600 }}
                      />
                      <Tooltip formatter={(v) => [`${v}%`, 'Participación emocional']} />
                      <Bar dataKey="pct" radius={[0, 6, 6, 0]}>
                        {activeEmotionsBars.map((item) => (
                          <Cell
                            key={item.key}
                            fill={item.polarity === 'positive' ? '#008991' : '#DC2626'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {activeEmotions.analyticalNote && (
                  <p className="mt-2 text-xs text-[#635C72]">
                    <strong>Lectura analítica:</strong> {activeEmotions.analyticalNote}
                  </p>
                )}
                <div className="mt-4">
                  <EmotionRadarChart
                    emotions={activeEmotions}
                    prevEmotions={activeSystem === 'ALL' ? (prevCut?.emotions || null) : null}
                    prevCutLabel={prevCutShort}
                    systemCode={activeSystem}
                  />
                </div>
              </div>

              {/* Negative Rate by Platform (ALL) or by Actor Tier (AM / TM / MR) */}
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-6">
                {activeSysProfile && sysTotals ? (
                  <>
                    <SectionHeader
                      icon={ShieldAlert}
                      title={`Quién impulsa la crítica en ${activeSysMeta.short} (30d)`}
                      subtitle={`Tasa de negatividad real por grupo de actores en la conversación sobre ${activeSysProfile.name}.`}
                      badge={activeSysMeta.short}
                    />
                    <div className="h-[230px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={activeSysProfile.actorTiers || []}
                          margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 10, fill: '#292035' }}
                            tickFormatter={(v) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
                          />
                          <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#635C72' }} />
                          <Tooltip formatter={(v) => [`${v}%`, 'Tasa negativa']} />
                          <Bar dataKey="negativeRatePct" name="Tasa negativa" radius={[6, 6, 0, 0]}>
                            {(activeSysProfile.actorTiers || []).map((t) => (
                              <Cell
                                key={t.id}
                                fill={t.negativeRatePct >= 40 ? '#DC2626' : activeSysMeta.color}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Sentiment Split Cards for Selected Project */}
                    <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                        <div className="text-[10px] font-extrabold uppercase text-emerald-800">Positivo</div>
                        <div className="mt-1 text-lg font-extrabold tabular-nums text-emerald-700">{sysTotals.posPct}%</div>
                        <div className="text-[11px] font-semibold text-emerald-800/80">{formatInt(sysTotals.pos)} menc.</div>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="text-[10px] font-extrabold uppercase text-slate-600">Neutro</div>
                        <div className="mt-1 text-lg font-extrabold tabular-nums text-slate-700">{sysTotals.neuPct}%</div>
                        <div className="text-[11px] font-semibold text-slate-600">{formatInt(sysTotals.neu)} menc.</div>
                      </div>
                      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                        <div className="text-[10px] font-extrabold uppercase text-rose-800">Negativo</div>
                        <div className="mt-1 text-lg font-extrabold tabular-nums text-rose-700">{sysTotals.negPct}%</div>
                        <div className="text-[11px] font-semibold text-rose-800/80">{formatInt(sysTotals.neg)} menc.</div>
                      </div>
                    </div>

                    {/* Top Channels of Selected Project */}
                    <div className="mt-4 space-y-2">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#635C72]">
                        Principales canales de {activeSysMeta.short}
                      </div>
                      {(activeSysProfile.sources || []).slice(0, 4).map((s) => (
                        <div key={s.platform} className="flex items-center justify-between rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3 py-2 text-xs">
                          <span className="flex items-center gap-2 font-bold text-[#292035]">
                            <SocialChannelIcon platform={s.platform} className="h-3.5 w-3.5" />
                            {s.platform}
                          </span>
                          <span className="font-extrabold tabular-nums" style={{ color: getChannelColor(s.platform) }}>
                            {formatInt(s.mentions)} ({s.sharePct}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <SectionHeader
                      icon={ShieldAlert}
                      title="Tasa de negatividad por plataforma (30d)"
                      subtitle={w30.summary.mostCriticalPlatform?.detail || 'Comparativa de tasa de menciones negativas por plataforma.'}
                      badge="Polarización por canal"
                    />
                    <div className="h-[230px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[...w30.platforms].sort((a, b) => b.negativeRatePct - a.negativeRatePct)}
                          margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" />
                          <XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#292035' }} />
                          <YAxis unit="%" tick={{ fontSize: 11, fill: '#635C72' }} />
                          <Tooltip formatter={(v) => [`${v}%`, 'Tasa negativa']} />
                          <Bar dataKey="negativeRatePct" name="Tasa negativa" radius={[6, 6, 0, 0]}>
                            {[...w30.platforms]
                              .sort((a, b) => b.negativeRatePct - a.negativeRatePct)
                              .map((p) => (
                                <Cell
                                  key={p.platform}
                                  fill={p.negativeRatePct > 15 ? '#DC2626' : '#682C7C'}
                                />
                              ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Scope Split */}
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {(w180?.summary?.localVsNational || w30.summary.localVsNational || []).map((item) => (
                        <div key={item.scope} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#292035]">{item.scope}</span>
                            <span className="text-sm font-extrabold text-[#682C7C]">{item.sharePct}%</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#635C72]">{item.topics}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Reputation Matrix + Contraste informativo */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                <SectionHeader
                  icon={Flame}
                  title={
                    activeSysProfile
                      ? `Frentes de riesgo y contención · ${activeSysMeta.short}`
                      : 'Mapa de vulnerabilidades reputacionales'
                  }
                  subtitle={
                    activeSysProfile
                      ? `Puntos de fricción prioritarios detectados para ${activeSysProfile.name}.`
                      : 'Auditoría cualitativa de riesgos detectados (complementa los porcentajes del monitoreo abierto).'
                  }
                  badge={activeSysProfile ? activeSysMeta.short : 'Auditoría reputacional'}
                />
                {activeSysProfile?.actions?.counter?.length ? (
                  <div className="space-y-2.5">
                    {activeSysProfile.actions.counter.map((item) => (
                      <div
                        key={item.topic || item.title}
                        className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#292035]">{item.topic || item.title}</span>
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                            Contener
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                        {item.channel && (
                          <p className="mt-1 text-[10px] font-bold text-[#682C7C]">Canal sugerido: {item.channel}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(w180?.reputationRiskBaseline || w30.reputationRiskBaseline || []).map((row) => (
                      <div
                        key={row.narrative}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E0EB] px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#292035]">{row.narrative}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[#635C72]">Rec.: {row.recurrence}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              RISK_BADGE[row.risk] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.risk}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                <SectionHeader
                  icon={CheckCircle2}
                  title={
                    activeSysProfile
                      ? `Fortalezas y ejes a amplificar · ${activeSysMeta.short}`
                      : 'Contraste informativo: señalamiento vs respuesta'
                  }
                  subtitle={
                    activeSysProfile
                      ? `Argumentos y canales con mejor recepción ciudadana para ${activeSysProfile.name}.`
                      : `Documentación de hallazgos y respuestas al cierre del ${data.meta.windows?.w30?.label || 'periodo'}.`
                  }
                  badge={activeSysProfile ? activeSysMeta.short : w180 ? 'Verificación 6m' : 'Corte 30 días'}
                />
                {activeSysProfile?.actions?.amplify?.length ? (
                  <div className="space-y-2.5">
                    {activeSysProfile.actions.amplify.map((item) => (
                      <div key={item.topic || item.title} className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#292035]">{item.topic || item.title}</span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Amplificar
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{item.rationale}</p>
                        {item.channel && (
                          <p className="mt-1 text-[10px] font-bold text-[#008991]">Canal recomendado: {item.channel}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {(w180?.responseContrasts || w30.responseContrasts || []).map((rc) => (
                      <div key={rc.episode} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-3 text-xs">
                        <div className="font-bold text-[#682C7C]">{rc.episode}</div>
                        <p className="mt-1 text-[#292035]">
                          <strong>Señalamiento:</strong> {rc.claim}
                        </p>
                        <p className="mt-1 text-[#008991]">
                          <strong>Respuesta documentada:</strong> {rc.response}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 4: TEMAS Y NARRATIVAS ==================== */}
        {section === 'narratives' && (
          <div className="space-y-5">
            {activeSysProfile?.narratives?.length ? (
              <>
                <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                  <SectionHeader
                    icon={Sparkles}
                    title={`Ejes temáticos principales de ${activeSysMeta.short} (${data.meta.windows?.w30?.label || '30 días'})`}
                    subtitle={`Evolución real entre 1ª y 2ª quincena, alcance y balance positivo/negativo para ${activeSysProfile.name}.`}
                    badge={`${activeSysProfile.narratives.length} temas · ${activeSysMeta.code}`}
                  />
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="min-w-0 lg:col-span-5">
                      <div className="h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={activeSysProfile.narratives.map((n) => ({
                              ...n,
                              label: n.shortName || n.name,
                            }))}
                            layout="vertical"
                            margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 11, fill: '#635C72' }} />
                            <YAxis
                              type="category"
                              dataKey="label"
                              width={140}
                              tick={{ fontSize: 11, fontWeight: 700, fill: '#292035' }}
                            />
                            <Tooltip formatter={(val, name) => [`${formatInt(val)} menciones`, name]} />
                            <Bar dataKey="q1" name="1ª quincena" fill="#CBD5E1" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="q2" name="2ª quincena" fill={activeSysMeta.color} radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-3 lg:col-span-7">
                      {activeSysProfile.narratives.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white"
                                style={{ backgroundColor: activeSysMeta.color }}
                              >
                                {activeSysMeta.code}
                              </span>
                              <span className="font-bold text-[#292035]">{n.name}</span>
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                                n.deltaPct >= 0
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {n.deltaPct >= 0 ? `+${n.deltaPct}%` : `${n.deltaPct}%`} en 2ª quinc.
                            </span>
                          </div>
                          <p className="mt-1.5 leading-relaxed text-[#635C72]">{n.story}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-bold">
                            <span className="rounded-full bg-white px-2 py-0.5 text-[#292035] ring-1 ring-[#E5E0EB]">
                              {formatInt(n.total)} menciones (Q1: {n.q1} → Q2: {n.q2})
                            </span>
                            <span className="rounded-full bg-white px-2 py-0.5 text-[#008991] ring-1 ring-[#E5E0EB]">
                              Alcance: {formatReach(n.reach)}
                            </span>
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">+{n.posPct}% pos</span>
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">−{n.negPct}% neg</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Press coverage for selected project */}
                <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                  <SectionHeader
                    icon={FileSpreadsheet}
                    title={`Cobertura en medios sobre ${activeSysMeta.short}`}
                    subtitle={`Publicaciones informativas y narrativas documentadas vinculadas a ${activeSysProfile.name}.`}
                    badge={activeSysMeta.short}
                  />
                  {(() => {
                    const matchedPress = (w180?.pressNarratives || w30.pressNarratives || []).filter((pn) =>
                      matchesSystemText(`${pn.title} ${pn.summary}`, activeSystem)
                    );
                    if (matchedPress.length > 0) {
                      return (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                          {matchedPress.map((pn) => (
                            <div key={pn.id} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold" style={{ color: activeSysMeta.color }}>{pn.id} · {pn.period}</span>
                                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                                  {pn.state} · {pn.trend}
                                </span>
                              </div>
                              <h3 className="mt-1.5 font-bold text-[#292035]">{pn.title}</h3>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{pn.summary}</p>
                              <p className="mt-1.5 text-[10px] font-semibold text-[#635C72]">Medios: {pn.media}</p>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {activeMediaAuthors.slice(0, 6).map((a, idx) => (
                          <div key={`${a.name}-${idx}`} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-extrabold text-[#292035]">
                                <SocialChannelIcon platform={a.source} className="h-3.5 w-3.5" />
                                {a.name}
                              </span>
                              <span className="text-[10px] font-bold text-[#635C72]">{a.date}</span>
                            </div>
                            <p className="mt-1.5 text-[11px] text-[#635C72]">
                              Audiencia: <strong>{formatInt(a.followers || 0)}</strong> · Canal: {a.source}
                            </p>
                            {a.url && (
                              <a
                                href={a.url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-block text-[11px] font-bold text-[#008991] hover:underline"
                              >
                                Ver publicación original ↗
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </>
            ) : (
              <>
                {/* Live AI Topics */}
                {(windowMode === '30d' || !w180 ? w30.aiTopics : w180.aiTopics) && (
                  <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                    <SectionHeader
                      icon={Sparkles}
                      title={`Tópicos detectados automáticamente (${data.meta.windows?.w30?.label || '30 días'})`}
                      subtitle="Participación de voz, alcance y polaridad por gran eje temático."
                      badge="Agrupación temática real"
                    />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {(windowMode === '30d' || !w180 ? w30.aiTopics : w180.aiTopics).map((tp) => (
                        <div key={tp.id} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-[#292035]">
                              {tp.emoji} {tp.name}
                            </span>
                            <span className="rounded-full bg-[#682C7C]/10 px-2 py-0.5 text-[10px] font-bold text-[#682C7C]">
                              {tp.shareOfVoice}%
                            </span>
                          </div>
                          {tp.description && (
                            <p className="mt-1.5 text-[11px] leading-relaxed text-[#635C72]">{tp.description}</p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#635C72]">
                            <span>{formatInt(tp.mentions)} menciones</span>
                            <span>·</span>
                            <span>{formatReach(tp.reach)} alcance</span>
                          </div>
                          <div className="mt-2 flex items-center gap-2 text-[10px] font-bold">
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">+{tp.posPct}% pos</span>
                            <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">-{tp.negPct}% neg</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <SectionHeader
                      icon={Layers}
                      title={`Matriz comparativa de narrativas (${data.meta.windows?.w30?.label || '30d'})`}
                      subtitle="Comparativa entre conversación directa del proyecto y el ecosistema amplio de movilidad."
                    />
                    <div className="inline-flex rounded-full bg-[#F7F6FA] p-1 ring-1 ring-[#E5E0EB]">
                      {(
                        w30.narrativeFilters || [
                          { id: 'ALL', label: 'Todas' },
                          { id: 'Previa', label: 'Previas' },
                          { id: 'Nueva', label: 'Nuevas' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setNarrativeFilter(opt.id)}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                            narrativeFilter === opt.id
                              ? 'bg-[#682C7C] text-white'
                              : 'text-[#635C72] hover:text-[#292035]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="min-w-0 lg:col-span-5">
                      <div className="h-[360px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={w30.narratives.filter(
                              (n) => narrativeFilter === 'ALL' || n.origin === narrativeFilter
                            )}
                            layout="vertical"
                            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E0EB" horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 11, fill: '#635C72' }} />
                            <YAxis
                              type="category"
                              dataKey="id"
                              width={52}
                              tick={{ fontSize: 11, fontWeight: 700, fill: '#292035' }}
                            />
                            <Tooltip
                              formatter={(val) => [`~${val} menciones est.`, 'Volumen']}
                              labelFormatter={(id) => {
                                const item = w30.narratives.find((x) => x.id === id);
                                return item ? `${item.id}: ${item.title}` : id;
                              }}
                            />
                            <Bar dataKey="mentionsEstimate" radius={[0, 6, 6, 0]}>
                              {w30.narratives
                                .filter((n) => narrativeFilter === 'ALL' || n.origin === narrativeFilter)
                                .map((n) => (
                                  <Cell
                                    key={n.id}
                                    fill={
                                      n.origin === 'Nueva' || n.origin === 'Ecosistema Movilidad'
                                        ? '#F2BB39'
                                        : '#682C7C'
                                    }
                                  />
                                ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-2.5 lg:col-span-7">
                      {w30.narratives
                        .filter((n) => narrativeFilter === 'ALL' || n.origin === narrativeFilter)
                        .map((n) => (
                          <div
                            key={n.id}
                            className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                                    n.origin === 'Nueva' || n.origin === 'Ecosistema Movilidad'
                                      ? 'bg-[#F2BB39]/30 text-[#292035]'
                                      : 'bg-[#682C7C]/15 text-[#682C7C]'
                                  }`}
                                >
                                  {n.id} · {n.origin}
                                </span>
                                <span className="font-bold text-[#292035]">{n.title}</span>
                              </div>
                              <span className="font-bold tabular-nums text-[#008991]">
                                ~{n.mentionsEstimate} ({n.shareOfTotalPct}%)
                              </span>
                            </div>
                            <p className="mt-1.5 leading-relaxed text-[#635C72]">{n.description}</p>
                            <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-semibold">
                              <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-[#E5E0EB]">
                                Estado: {n.status}
                              </span>
                              <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-[#E5E0EB]">
                                Sentimiento: {n.sentiment}
                              </span>
                              <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-[#E5E0EB]">
                                Verificación: {n.verificationLevel}
                              </span>
                              <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-[#E5E0EB]">
                                Tendencia: {n.trend}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Press Narratives */}
                <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
                  <SectionHeader
                    icon={FileSpreadsheet}
                    title={`Narrativas documentadas en medios periodísticos (${data.meta.windows?.w30?.label || 'corte actual'})`}
                    subtitle="Cobertura verificada en News / Blogs / Web para el proyecto."
                    badge="Prensa"
                  />
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {(w180?.pressNarratives || w30.pressNarratives || []).map((pn) => (
                      <div key={pn.id} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-[#682C7C]">{pn.id} · {pn.period}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                            {pn.state} · {pn.trend}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-bold text-[#292035]">{pn.title}</h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{pn.summary}</p>
                        <p className="mt-1.5 text-[10px] font-semibold text-[#635C72]">Medios: {pn.media}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ==================== 5: FUENTES Y CANALES ==================== */}
        {section === 'sources' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-5">
                <SectionHeader
                  icon={Globe2}
                  title={`Distribución por plataforma · ${activeSysMeta.short} (30d)`}
                  subtitle={
                    activeSysProfile
                      ? `Menciones reales de ${activeSysProfile.name} por red social (${activePlatformsForSources.length} canales).`
                      : `Comparativa completa de ${w30.platforms.length} canales en conversación abierta (${data.meta.windows?.w30?.label || 'corte actual'}).`
                  }
                  badge={activeSysProfile ? activeSysMeta.code : undefined}
                />
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activePlatformsForSources}
                        dataKey="mentions"
                        nameKey="platform"
                        innerRadius={56}
                        outerRadius={92}
                        paddingAngle={2}
                      >
                        {activePlatformsForSources.map((p) => (
                          <Cell
                            key={p.platform}
                            fill={getChannelColor(p.platform) || LISTENING_PLATFORM_COLORS[p.platform] || '#682C7C'}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val, name) => [`${formatInt(val)} menciones`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1.5">
                  {activePlatformsForSources.map((p) => (
                    <div key={p.platform} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <SocialChannelIcon platform={p.platform} className="h-3.5 w-3.5 shrink-0" />
                        <span className="font-bold text-[#292035]">{p.platform}</span>
                      </div>
                      <span className="tabular-nums text-[#635C72]">
                        {formatInt(p.mentions)} ({p.sharePct}%)
                        {!activeSysProfile && p.negativeRatePct !== null && (
                          <>
                            {' '}· <strong className="text-rose-700">{p.negativeRatePct}% neg</strong>
                          </>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-7">
                <SectionHeader
                  icon={Radio}
                  title={
                    activeSysProfile
                      ? `Rol de cada red en ${activeSysMeta.short}`
                      : 'Rol de cada plataforma y canales oficiales monitoreados'
                  }
                  subtitle="Diferencia operativa entre amplificación local, comunicación oficial y debate crítico."
                />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E0EB] text-[11px] uppercase text-[#635C72]">
                        <th className="py-2 pr-3">Plataforma</th>
                        <th className="py-2 pr-3">Volumen ({activeSysMeta.code})</th>
                        <th className="py-2">Rol en el ecosistema</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E0EB]/70">
                      {activePlatformsForSources.map((p) => (
                        <tr key={p.platform}>
                          <td className="py-2.5 pr-3 font-bold text-[#292035]">
                            <span className="inline-flex items-center gap-2">
                              <SocialChannelIcon platform={p.platform} className="h-3.5 w-3.5 shrink-0" />
                              {p.platform}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 font-semibold tabular-nums text-[#635C72]">
                            {formatInt(p.mentions)} ({p.sharePct}%)
                          </td>
                          <td className="py-2.5 text-[#292035]">{p.ecosystemRole}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Channel Matrix sensitive to Todos / AM / TM / MR */}
            <ChannelPolarityMatrixChart
              platforms={w30.platforms || []}
              systemCode={activeSystem}
              systemProfile={activeSysProfile}
            />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#E5E0EB] bg-white p-4 shadow-xs">
                <h3 className="mb-3 text-sm font-bold text-[#682C7C]">
                  {activeSysProfile
                    ? `Grupos de actores en ${activeSysMeta.short}`
                    : 'Actores institucionales y cuentas clave (30d)'}
                </h3>
                <div className="space-y-2 text-xs">
                  {activeSysProfile?.actorTiers?.length
                    ? activeSysProfile.actorTiers.map((t) => (
                        <div key={t.id} className="rounded-xl bg-[#F7F6FA] p-2.5">
                          <div className="flex items-center justify-between font-bold text-[#292035]">
                            <span>{t.label}</span>
                            <span style={{ color: activeSysMeta.color }}>{t.sharePct}% ({t.count})</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#635C72]">
                            +{t.positiveCount} pos · −{t.negativeCount} neg ({t.negativeRatePct}% crítica)
                          </p>
                          {t.examples?.length > 0 && (
                            <p className="mt-1 text-[10px] font-semibold text-[#682C7C]">
                              Ej.: {t.examples.slice(0, 3).join(', ')}
                            </p>
                          )}
                        </div>
                      ))
                    : w30.sources.officialChannels.map((c) => (
                        <div key={`${c.account}-${c.platform}`} className="rounded-xl bg-[#F7F6FA] p-2.5">
                          <div className="flex items-center justify-between font-bold text-[#292035]">
                            <span>{c.account}</span>
                            <span className="text-[#008991]">{c.platform} · {c.mentions}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#635C72]">{c.sentiment} — {c.role}</p>
                        </div>
                      ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E0EB] bg-white p-4 shadow-xs">
                <h3 className="mb-3 text-sm font-bold text-[#008991]">
                  {activeSysProfile
                    ? `Medios activos en ${activeSysMeta.short} (${activeMediaAuthors.length})`
                    : 'Medios de comunicación monitorizados'}
                </h3>
                <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1 text-xs">
                  {activeSysProfile
                    ? activeMediaAuthors.map((m, idx) => (
                        <div key={`${m.name}-${idx}`} className="rounded-xl bg-[#F7F6FA] p-2.5">
                          <div className="flex items-center justify-between font-bold text-[#292035]">
                            <span className="flex items-center gap-1.5">
                              <SocialChannelIcon platform={m.source} className="h-3.5 w-3.5" />
                              {m.name}
                            </span>
                            <span className="text-[11px] text-[#682C7C]">{formatInt(m.followers || 0)} seg.</span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[#635C72]">
                            <span>{m.source} · {m.date}</span>
                            {m.url && (
                              <a href={m.url} target="_blank" rel="noreferrer" className="font-bold text-[#008991] hover:underline">
                                Ver nota ↗
                              </a>
                            )}
                          </div>
                        </div>
                      ))
                    : (w180?.pressSources || w30.sources.pressSources || []).map((m) => (
                        <div key={m.domain} className="rounded-xl bg-[#F7F6FA] p-2.5">
                          <div className="flex items-center justify-between font-bold text-[#292035]">
                            <span>{m.domain}</span>
                            <span className="text-[11px] text-[#682C7C]">{m.relevantMentions} rel.</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#635C72]">
                            {m.type} · Narrativas: {m.narratives}
                          </p>
                        </div>
                      ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E0EB] bg-white p-4 shadow-xs">
                <h3 className="mb-3 text-sm font-bold text-rose-700">
                  {activeSysProfile
                    ? `Top cuentas e influenciadores · ${activeSysMeta.short} (${(activeSysProfile.authors || []).length})`
                    : 'Top cuentas e influenciadores detectados (30d)'}
                </h3>
                <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1 text-xs">
                  {(activeSysProfile?.authors || w30.topAuthors || w30.sources.citizenVoices).map((v, idx) => (
                    <div key={`${v.name || v.author}-${v.source || v.platform}-${idx}`} className="rounded-xl bg-[#F7F6FA] p-2.5">
                      <div className="flex items-center justify-between gap-2 font-bold text-[#292035]">
                        <span className="flex items-center gap-1.5">
                          <SocialChannelIcon platform={v.source || v.platform} className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{v.name || v.author}</span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            SENTIMENT_BADGE[v.sentiment === 'positive' ? 'Positivo' : v.sentiment === 'negative' ? 'Negativo' : v.polarity] || SENTIMENT_BADGE.Neutral
                          }`}
                        >
                          {v.sentiment === 'positive' ? 'Positivo' : v.sentiment === 'negative' ? 'Negativo' : (v.source || v.platform)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#635C72]">
                        {v.followers !== undefined ? (
                          <span>{formatInt(v.followers)} seg.{v.influenceScore !== undefined ? ` · Inf. ${v.influenceScore}/10` : ''} · {v.date}</span>
                        ) : (
                          <span>{v.focus}</span>
                        )}
                        {v.url && (
                          <a href={v.url} target="_blank" rel="noreferrer" className="font-bold text-[#008991] hover:underline">
                            Ver origen ↗
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 6: PALABRAS CLAVE Y LAS 12 BÚSQUEDAS ==================== */}
        {section === 'queries' && (
          <div className="space-y-5">
            {w30.hashtags?.length > 0 && (
              <>
                <InteractiveHashtagPulseChart
                  hashtags={w30.hashtags}
                  windowLabel={data.meta.windows?.w30?.label || '30 días'}
                  activeSystem={activeSystem}
                />
                <InteractiveClusterConstellation
                  hashtags={w30.hashtags}
                  totalUniverse={w30.summary.totalMentions}
                  prevCutLabel={prevCutShort}
                  activeSystem={activeSystem}
                />
              </>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Hashtags */}
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-5">
                <SectionHeader
                  icon={Hash}
                  title={`Hashtags y términos · ${activeSysMeta.short} (30 días)`}
                  subtitle="Principales ejes por volumen y balance positivo/negativo en el periodo."
                  badge={activeSysProfile ? activeSysMeta.short : 'Indicadores temáticos'}
                />
                <div className="space-y-2 text-xs">
                  {filteredHashtags.map((h) => (
                    <div
                      key={h.tag}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 px-3 py-2"
                    >
                      <div>
                        <div className="font-extrabold text-[#682C7C]">{h.tag}</div>
                        <div className="text-[11px] text-[#635C72]">{h.narrative}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold">
                        {h.total !== null && (
                          <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-[#E5E0EB]">
                            {h.total}
                          </span>
                        )}
                        {h.positive !== null && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                            +{h.positive}
                          </span>
                        )}
                        {h.negative !== null && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                            -{h.negative}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 12 Boolean Queries Framework */}
              <div className="min-w-0 rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs lg:col-span-7">
                <SectionHeader
                  icon={Filter}
                  title={`Configuración de las ${data.searchQueriesConfig.configuredCount} búsquedas Booleanas (+ / -)`}
                  subtitle={data.meta.planDocumented}
                  badge={activeSysProfile ? `Filtro: ${activeSysMeta.code}` : 'Reglas Booleanas'}
                />

                <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <strong className="font-bold">Estado de las agrupaciones:</strong>{' '}
                  {data.searchQueriesConfig.exportPendingNote}
                </div>

                {/* Live Measured Clusters */}
                {filteredLiveClusters.length > 0 && (
                  <div className="mb-5">
                    <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#008991]">
                      Agrupaciones de palabras medidas directamente sobre la base (30d)
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {filteredLiveClusters.map((kc) => (
                        <div key={kc.group} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#292035]">{kc.group}</span>
                            <span className="rounded-full bg-[#008991]/10 px-2 py-0.5 text-[11px] font-extrabold text-[#008991]">
                              {formatInt(kc.mentions)}
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] font-mono text-[#682C7C]">{kc.query}</p>
                          <p className="mt-1 text-[11px] text-[#635C72]">{kc.topChannels}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Thematic Groups documented */}
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#635C72]">
                  Agrupaciones temáticas documentadas ({activeSysMeta.short})
                </h3>
                <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(filteredThematicGroups.length > 0 ? filteredThematicGroups : data.searchQueriesConfig.thematicGroups).map((g) => (
                    <div key={g.id} className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#292035]">{g.name}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#682C7C] ring-1 ring-[#E5E0EB]">
                          {g.id}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#635C72]">
                        <strong>Términos documentados:</strong> {g.knownTerms.join(', ')}
                      </p>
                      <p className="mt-1 text-[10px] font-semibold text-amber-800">
                        Riesgo de ruido: {g.noiseRisk} · {g.slotEstimate}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Interactive Boolean Query Loader (+ mandatory / - exclusions) */}
                <div className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#682C7C]">
                    <Plus className="h-3.5 w-3.5" /> Cargar o probar reglas (+ obligatorias / - exclusiones) sobre menciones
                  </h3>
                  <form onSubmit={addBooleanRule} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={ruleDraft.name}
                      onChange={(e) => setRuleDraft((d) => ({ ...d, name: e.target.value }))}
                      placeholder="Nombre búsqueda (ej. MetroRiel FEGUA GT)"
                      className="rounded-lg border border-[#E5E0EB] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#682C7C]"
                    />
                    <select
                      value={ruleDraft.group}
                      onChange={(e) => setRuleDraft((d) => ({ ...d, group: e.target.value }))}
                      className="rounded-lg border border-[#E5E0EB] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#682C7C]"
                    >
                      {data.searchQueriesConfig.thematicGroups.map((g) => (
                        <option key={g.id} value={g.name}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={ruleDraft.baseTerms}
                      onChange={(e) => setRuleDraft((d) => ({ ...d, baseTerms: e.target.value }))}
                      placeholder="Términos base (sep. por coma)"
                      className="rounded-lg border border-[#E5E0EB] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#682C7C]"
                    />
                    <input
                      type="text"
                      value={ruleDraft.requiredTerms}
                      onChange={(e) => setRuleDraft((d) => ({ ...d, requiredTerms: e.target.value }))}
                      placeholder="+ Obligatorias (sep. por coma)"
                      className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={ruleDraft.excludedTerms}
                      onChange={(e) => setRuleDraft((d) => ({ ...d, excludedTerms: e.target.value }))}
                      placeholder="- Exclusiones (ej. Quito, Ecuador, Argentina)"
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-rose-600 sm:col-span-2"
                    />
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="rounded-full bg-[#682C7C] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#532165]"
                      >
                        Guardar regla ({customRules.length}/12)
                      </button>
                    </div>
                  </form>

                  {customRules.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {customRules.map((rule) => (
                        <div
                          key={rule.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E0EB] bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#292035]">{rule.name}</span>{' '}
                            <span className="text-[11px] text-[#635C72]">({rule.group})</span>
                            <div className="mt-0.5 flex flex-wrap gap-1.5 text-[10px]">
                              {rule.requiredTerms.map((t) => (
                                <span key={t} className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-700">
                                  +{t}
                                </span>
                              ))}
                              {rule.excludedTerms.map((t) => (
                                <span key={t} className="rounded bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700">
                                  -{t}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveRuleId(rule.id);
                                setSection('mentions');
                              }}
                              className="rounded-full bg-[#008991]/10 px-2.5 py-1 text-[11px] font-bold text-[#008991] hover:bg-[#008991]/20"
                            >
                              Filtrar menciones
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomRules((prev) => prev.filter((x) => x.id !== rule.id));
                                if (activeRuleId === rule.id) setActiveRuleId('ALL');
                              }}
                              aria-label="Eliminar regla"
                              className="rounded-full p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 7 & 8: MENCIONES RELEVANTES + ALERTAS Y OPORTUNIDADES ==================== */}
        {section === 'mentions' && (
          <div className="space-y-5">
            {/* Alerts & Peaks */}
            <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
              <SectionHeader
                icon={AlertTriangle}
                title={
                  activeSysProfile
                    ? `Picos reales y alertas estratégicas · ${activeSysMeta.short}`
                    : 'Alertas tempranas, picos detectados y brechas estratégicas'
                }
                subtitle={
                  activeSysProfile
                    ? `Los 3 días con mayor conversación de ${activeSysProfile.name} y prioridades tácticas detectadas.`
                    : `Picos reales del monitor (${data.meta.windows?.w30?.label || '30d'}) y hallazgos críticos con mayor riesgo reputacional.`
                }
                badge={activeSysProfile ? activeSysMeta.short : 'Prioridad ejecutiva'}
              />
              {activeSysProfile && sysTotals?.top3Peaks?.length ? (
                <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {sysTotals.top3Peaks.map((pk, idx) => (
                    <div
                      key={pk.date}
                      className="rounded-xl border p-3.5 text-xs"
                      style={{
                        borderColor: `${activeSysMeta.color}40`,
                        backgroundColor: `${activeSysMeta.color}0D`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold" style={{ color: activeSysMeta.color }}>
                          Pico #{idx + 1} · {pk.shortDate}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                          {formatInt(pk.mentions)} men. · {formatReach(pk.reach)} alc.
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-bold text-[#292035]">
                        Actividad pico en {activeSysProfile.name}
                      </h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">
                        Balance del día: <strong className="text-emerald-700">+{pk.positive || 0} positivas</strong> vs.{' '}
                        <strong className="text-rose-700">−{pk.negative || 0} negativas</strong>.
                      </p>
                    </div>
                  ))}
                </div>
              ) : w30.events && (
                <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {w30.events.map((ev) => (
                    <div
                      key={ev.date}
                      className="rounded-xl border border-[#682C7C]/25 bg-[#682C7C]/5 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#682C7C]">{ev.date}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#008991] ring-1 ring-[#E5E0EB]">
                          {formatInt(ev.peakMentions)} men. · {formatReach(ev.peakReach)} alc.
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-bold text-[#292035]">{ev.title}</h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{ev.summary}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeSysProfile?.actions ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ...(activeSysProfile.actions.counter || []).map((a) => ({
                      severity: 'Alta',
                      platform: a.channel || activeSysMeta.short,
                      title: a.topic || a.title,
                      detail: a.rationale,
                    })),
                    ...(activeSysProfile.actions.amplify || []).map((a) => ({
                      severity: 'Media',
                      platform: a.channel || activeSysMeta.short,
                      title: `Oportunidad: ${a.topic || a.title}`,
                      detail: a.rationale,
                    })),
                  ]
                    .slice(0, 4)
                    .map((al) => (
                      <div
                        key={al.title}
                        className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              RISK_BADGE[al.severity] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {al.severity === 'Media' ? 'Oportunidad' : 'Alerta'}
                          </span>
                          <span className="truncate text-[10px] font-bold text-[#635C72]">{al.platform}</span>
                        </div>
                        <h3 className="mt-2 font-bold text-[#292035]">{al.title}</h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{al.detail}</p>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {w30.unmediatedAlerts.map((al) => (
                    <div
                      key={al.title}
                      className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/70 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            RISK_BADGE[al.severity] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {al.severity}
                        </span>
                        <span className="text-[10px] font-bold text-[#635C72]">{al.platform}</span>
                      </div>
                      <h3 className="mt-2 font-bold text-[#292035]">{al.title}</h3>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#635C72]">{al.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mentions Explorer */}
            <div className="rounded-2xl border border-[#E5E0EB] bg-white p-5 shadow-xs">
              <SectionHeader
                icon={MessageSquareQuote}
                title={
                  csvMentions
                    ? `Menciones importadas desde CSV (${formatInt(filteredMentions.length)} visibles)`
                    : activeSysProfile
                    ? `Menciones y publicaciones verificadas · ${activeSysMeta.short} (${filteredMentions.length} visibles)`
                    : `Muestra literal verificada de menciones relevantes (${filteredMentions.length} de ${data.verifiedMentionsSample.length})`
                }
                subtitle={
                  csvMentions
                    ? `Archivo: ${csvFileName}. Todas las cifras reflejan el CSV real cargado.`
                    : activeSysProfile
                    ? `Menciones filtradas y publicaciones con enlace directo para ${activeSysProfile.name}.`
                    : `Muestra literal documentada en el corte ${data.meta.windows?.w30?.label || '30d'}. Carga un CSV estándar de menciones para explorar las ${formatInt(w30.summary.totalMentions)} filas completas.`
                }
                badge={csvMentions ? 'CSV cargado en sesión' : activeSysProfile ? activeSysMeta.short : 'Muestra verificada'}
              />

              {/* Filters */}
              <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative lg:col-span-2">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#635C72]" />
                  <input
                    type="text"
                    value={mentionSearch}
                    onChange={(e) => setMentionSearch(e.target.value)}
                    placeholder="Buscar autor, tema o frase..."
                    className="w-full rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] py-2 pr-3 pl-8 text-xs outline-none focus:border-[#682C7C] focus:bg-white"
                  />
                </div>
                <select
                  value={mentionPlatform}
                  onChange={(e) => setMentionPlatform(e.target.value)}
                  className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3 py-2 text-xs outline-none focus:border-[#682C7C]"
                >
                  <option value="ALL">Todas las plataformas</option>
                  {availablePlatforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  value={mentionSentiment}
                  onChange={(e) => setMentionSentiment(e.target.value)}
                  className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3 py-2 text-xs outline-none focus:border-[#682C7C]"
                >
                  <option value="ALL">Todo sentimiento</option>
                  <option value="Positivo">Positivo</option>
                  <option value="Neutral">Neutral</option>
                  <option value="Negativo">Negativo</option>
                </select>
                <select
                  value={mentionScope}
                  onChange={(e) => setMentionScope(e.target.value)}
                  className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3 py-2 text-xs outline-none focus:border-[#682C7C]"
                >
                  <option value="ALL">Todo ámbito</option>
                  {availableScopes.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
              </div>

              {customRules.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#635C72]">Regla Booleana (+ / -):</span>
                  <button
                    type="button"
                    onClick={() => setActiveRuleId('ALL')}
                    className={`rounded-full px-3 py-1 font-bold ${
                      activeRuleId === 'ALL'
                        ? 'bg-[#682C7C] text-white'
                        : 'bg-[#F7F6FA] text-[#635C72]'
                    }`}
                  >
                    Sin regla
                  </button>
                  {customRules.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRuleId(r.id)}
                      className={`rounded-full px-3 py-1 font-bold ${
                        activeRuleId === r.id
                          ? 'bg-[#008991] text-white'
                          : 'bg-[#F7F6FA] text-[#635C72]'
                      }`}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
              )}

              {filteredMentions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E5E0EB] p-8 text-center text-xs text-[#635C72]">
                  No hay menciones que coincidan con los filtros activos.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredMentions.slice(0, 80).map((m) => (
                    <article
                      key={m.id}
                      className="rounded-xl border border-[#E5E0EB] bg-[#F7F6FA]/60 p-3.5 text-xs transition hover:border-[#682C7C]/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#292035]">{m.author}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#682C7C] ring-1 ring-[#E5E0EB]">
                            {m.platform}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              SENTIMENT_BADGE[m.sentiment] || SENTIMENT_BADGE.Neutral
                            }`}
                          >
                            {m.sentiment}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold tabular-nums text-[#635C72]">
                          {m.date}
                        </span>
                      </div>
                      <p className="mt-2 leading-relaxed text-[#292035]">{m.excerpt}</p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#635C72]">
                        <span>
                          <strong>{m.narrative}</strong> · {m.classification}
                        </span>
                        {m.url ? (
                          <a
                            href={m.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-[#008991] hover:underline"
                          >
                            Ver origen ↗
                          </a>
                        ) : (
                          <span>{m.sourceDoc}</span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
