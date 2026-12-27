import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Bot,
  Brain,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Cpu,
  FileDown,
  Flame,
  ImageDown,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Palette,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { askBrumAi, probeBrumAiStatus } from '../utils/brumAiClient';
import { exportBrumAiToPdf, exportBrumAiToPng } from '../utils/brumAiExport';
import BrumAiVisualCard from './BrumAiVisualCard';

const ICON_MAP = {
  target: Target,
  flame: Flame,
  alert: AlertTriangle,
  compass: Compass,
  palette: Palette,
  chart: BarChart3,
};

const SECTION_STYLES = {
  drivers: {
    icon: Flame,
    border: 'border-cyan-200/80 dark:border-cyan-900/50',
    bg: 'bg-cyan-50/45 dark:bg-cyan-950/20',
    badge: 'text-[#00747b] dark:text-cyan-300',
    dot: 'bg-[#008991]',
  },
  evidence: {
    icon: BarChart3,
    border: 'border-slate-200/80 dark:border-slate-800',
    bg: 'bg-slate-50/60 dark:bg-slate-900/60',
    badge: 'text-slate-700 dark:text-slate-300',
    dot: 'bg-slate-500',
  },
  diagnosis: {
    icon: Brain,
    border: 'border-purple-200/80 dark:border-purple-900/50',
    bg: 'bg-purple-50/45 dark:bg-purple-950/20',
    badge: 'text-[#662B81] dark:text-purple-300',
    dot: 'bg-[#662B81]',
  },
  risk: {
    icon: AlertTriangle,
    border: 'border-amber-200/90 dark:border-amber-900/50',
    bg: 'bg-amber-50/55 dark:bg-amber-950/20',
    badge: 'text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  actions: {
    icon: CheckCircle2,
    border: 'border-emerald-200/90 dark:border-emerald-900/50',
    bg: 'bg-emerald-50/55 dark:bg-emerald-950/20',
    badge: 'text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
};

function inferSectionType(sec) {
  if (sec?.type && SECTION_STYLES[sec.type]) return sec.type;
  const lbl = String(sec?.label || '').toLowerCase();
  if (/acci|recomend|plan|táctic|tactic|prioridad/.test(lbl)) return 'actions';
  if (/riesg|alert|brech|límite|limite|vulnerab/.test(lbl)) return 'risk';
  if (/driver|pico|evidenc|numér|numer/.test(lbl)) return 'drivers';
  return 'diagnosis';
}

function renderBoldText(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-bold text-[#292035] dark:text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function formatAnswerAsPlainBrief(ans) {
  if (!ans) return '';
  const lines = [`*${ans.title || 'Brief BRUM AI'}*`];
  if (ans.verdict) lines.push('', ans.verdict);
  if (Array.isArray(ans.kpis) && ans.kpis.length > 0) {
    lines.push(
      '',
      '*Indicadores clave:*',
      ...ans.kpis.map((k) => `• ${k.label}: ${k.value}${k.delta ? ` (${k.delta})` : ''}`)
    );
  }
  for (const sec of ans.sections || []) {
    lines.push('', `*${sec.label}*`);
    if (sec.text) lines.push(sec.text);
    for (const item of sec.items || []) {
      lines.push(`• ${item}`);
    }
  }
  if (ans.scopeNote) lines.push('', `_${ans.scopeNote}_`);
  return lines.join('\n');
}

export default function BrumAiDrawer({
  context,
  domainConfig,
  periodOptions = null,
  activePeriod = null,
  onChangePeriod = null,
  fallbackBuilder = null,
  open: controlledOpen,
  setOpen: setControlledOpen,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = setControlledOpen || setInternalOpen;
  const [expanded, setExpanded] = useState(false);
  const [analysisMode, setAnalysisMode] = useState('fast');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [exportedPdfId, setExportedPdfId] = useState(null);
  const [exportingPdfId, setExportingPdfId] = useState(null);
  const [exportedPngId, setExportedPngId] = useState(null);
  const [serverStatus, setServerStatus] = useState({
    mode: 'probing',
    configured: false,
    label: 'Conectando con BRUM AI Cloud…',
  });

  const listEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    let mounted = true;
    probeBrumAiStatus().then((st) => {
      if (mounted) setServerStatus(st);
    });
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      mounted = false;
      window.removeEventListener('keydown', onKey);
      clearTimeout(focusTimer);
    };
  }, [open, setOpen]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleCopyBrief = async (msgId, ans) => {
    try {
      await navigator.clipboard.writeText(formatAnswerAsPlainBrief(ans));
      setCopiedId(msgId);
      setTimeout(() => setCopiedId((prev) => (prev === msgId ? null : prev)), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleExportPdf = async (msgId, ans) => {
    if (exportingPdfId) return;
    setExportingPdfId(msgId);
    try {
      const ok = await exportBrumAiToPdf(ans, context);
      if (ok) {
        setExportedPdfId(msgId);
        setTimeout(() => setExportedPdfId((prev) => (prev === msgId ? null : prev)), 2200);
      }
    } catch {
      // pdf export unavailable
    } finally {
      setExportingPdfId(null);
    }
  };

  const handleExportPng = async (msgId, ans) => {
    try {
      const ok = await exportBrumAiToPng(ans, context);
      if (ok) {
        setExportedPngId(msgId);
        setTimeout(() => setExportedPngId((prev) => (prev === msgId ? null : prev)), 2000);
      }
    } catch {
      // png export unavailable
    }
  };

  const handleSend = async (rawQuestion, overrideMode) => {
    const q = String(rawQuestion ?? input).trim();
    if (!q || loading || !context) return;

    const effectiveMode = overrideMode || analysisMode;
    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      mode: effectiveMode,
    };

    const compactHistory = messages.slice(-8).map((m) => ({
      role: m.role,
      text:
        m.role === 'user'
          ? m.text
          : `${m.answer?.title || ''} — ${m.answer?.verdict || ''} ${(m.answer?.sections || [])
              .map((s) => s.text || (s.items || []).join(' | '))
              .join(' ')}`.slice(0, 620),
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (rawQuestion === undefined) setInput('');
    setLoading(true);

    try {
      const answer = await askBrumAi({
        question: q,
        history: compactHistory,
        context,
        mode: effectiveMode,
        fallbackBuilder,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          answer,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          error: err?.message || 'No se pudo procesar la consulta.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const featuredPreset = domainConfig?.featuredPreset || {
    label: 'Generar Infografía Ejecutiva + PDF',
    subtitle: 'Lámina visual con KPIs, gráfico comparativo real y descarga PDF / PNG en 1 clic',
    prompt:
      'Crea una infografía ejecutiva visual lista para exportar en PDF y PNG sobre este corte: dame un titular potente, 4 KPIs verificados, un gráfico tipo infographic con los hallazgos o líderes exactos, 2 alertas críticas y 3 recomendaciones inmediatas.',
  };
  const presets = domainConfig?.presets || [];
  const suggested = domainConfig?.suggestedQuestions || [];
  const trustLine =
    domainConfig?.trustLine ||
    'Cruza indicadores, canales, narrativas y alertas del corte verificado.';

  return (
    <>
      {/* Floating BRUM AI Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir asistente estratégico BRUM AI"
          className="no-print fixed bottom-6 right-5 z-[60] inline-flex items-center gap-2 rounded-full border border-white/30 bg-gradient-to-r from-[#662B81] via-[#54216e] to-[#008991] px-4 py-2.5 font-display text-xs font-bold text-white shadow-2xl shadow-purple-950/40 transition hover:scale-[1.04] cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#F2BB39]" />
          <span>BRUM AI</span>
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-teal-100">
            Pro
          </span>
        </button>
      )}

      {/* Conversational War-Room Drawer */}
      {open && (
        <div className="no-print fixed inset-0 z-[70] flex justify-end">
          <div
            className="absolute inset-0 bg-[#1B1026]/55 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="BRUM AI · Analista Estratégico de Inteligencia Digital"
            className={`relative z-10 flex h-full w-full flex-col bg-[#F7F6FA] shadow-2xl transition-all duration-200 dark:bg-slate-950 ${
              expanded ? 'sm:w-[760px]' : 'sm:w-[540px]'
            }`}
          >
            {/* Header */}
            <div className="border-b border-white/15 bg-gradient-to-r from-[#4B1A66] via-[#662B81] to-[#00747b] px-4 py-3.5 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 shadow-inner ring-1 ring-white/25">
                    <Sparkles className="h-4 w-4 text-[#F2BB39]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-sm font-extrabold tracking-tight">BRUM AI</h2>
                      <span className="rounded-full bg-[#F2BB39] px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#292035]">
                        Sala de Guerra
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-100/85">
                      Director de Inteligencia Digital · Datos verificados
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMessages([])}
                      title="Iniciar una nueva consulta limpia"
                      aria-label="Nueva consulta"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-extrabold text-white ring-1 ring-white/25 transition hover:bg-white/25 cursor-pointer"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5 text-[#F2BB39]" />
                      <span>Nueva consulta</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    title={expanded ? 'Vista estándar' : 'Expandir panel de análisis'}
                    aria-label={expanded ? 'Vista estándar' : 'Expandir panel de análisis'}
                    className="hidden rounded-lg p-1.5 text-purple-100/85 transition hover:bg-white/15 hover:text-white sm:inline-flex cursor-pointer"
                  >
                    {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Cerrar BRUM AI"
                    className="rounded-lg p-1.5 text-purple-100/85 transition hover:bg-white/15 hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Active Context & Mode Selector */}
              {context && (
                <div className="mt-2.5 space-y-2 rounded-xl bg-[#160822]/55 px-3 py-2 text-[11px] text-purple-100 ring-1 ring-white/10">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold">
                    <span className="text-[#00D4E5]">{context.active_view?.tab_label || 'Vista activa'}</span>
                    {context.active_view?.period_label && (
                      <>
                        <span className="text-white/40">·</span>
                        <span>{context.active_view.period_label}</span>
                      </>
                    )}
                    {(context.active_view?.scope_label || context.active_view?.brands_label) && (
                      <>
                        <span className="text-white/40">·</span>
                        <span>{context.active_view.scope_label || context.active_view.brands_label}</span>
                      </>
                    )}
                    {context.active_view?.platform_label && context.active_view?.selected_platform !== 'ALL' && (
                      <>
                        <span className="text-white/40">·</span>
                        <span>{context.active_view.platform_label}</span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-purple-200/85">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          serverStatus.configured ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-300'
                        }`}
                      />
                      <Cpu className="h-3 w-3 text-[#F2BB39]" />
                      {serverStatus.label}
                    </span>

                    {/* Executive vs Deep toggle */}
                    <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setAnalysisMode('fast')}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition cursor-pointer ${
                          analysisMode === 'fast'
                            ? 'bg-white text-[#4B1A66] shadow-xs'
                            : 'text-purple-100 hover:text-white'
                        }`}
                      >
                        <Zap className="h-2.5 w-2.5" />
                        Ejecutivo
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnalysisMode('deep')}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition cursor-pointer ${
                          analysisMode === 'deep'
                            ? 'bg-[#F2BB39] text-[#292035] shadow-xs'
                            : 'text-purple-100 hover:text-white'
                        }`}
                      >
                        <Brain className="h-2.5 w-2.5" />
                        Profundo
                      </button>
                    </div>
                  </div>

                  {/* Live Period Selector synced with dashboard */}
                  {Array.isArray(periodOptions) && periodOptions.length > 0 && typeof onChangePeriod === 'function' && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200/80">
                        Periodo activo
                      </span>
                      <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/10 p-0.5">
                        {periodOptions.map((p) => {
                          const isActive = activePeriod === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => onChangePeriod(p.id)}
                              className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold transition cursor-pointer ${
                                isActive
                                  ? 'bg-[#00B4D8] text-white shadow-xs'
                                  : 'text-purple-100/85 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Messages Area */}
            <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <div className="space-y-4">
                  {/* Featured Infographic CTA */}
                  <button
                    type="button"
                    onClick={() => handleSend(featuredPreset.prompt, 'deep')}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-[#662B81]/30 bg-gradient-to-r from-[#4B1A66] via-[#662B81] to-[#008991] p-3.5 text-left text-white shadow-md shadow-purple-950/15 transition hover:scale-[1.01] hover:shadow-lg cursor-pointer"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#F2BB39] ring-1 ring-white/25">
                      <Palette className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 font-display text-xs font-extrabold text-white">
                        <span>{featuredPreset.label}</span>
                        <span className="rounded-full bg-[#F2BB39] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#292035]">
                          Visual
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-snug text-purple-100/90">
                        {featuredPreset.subtitle}
                      </span>
                    </span>
                  </button>

                  {/* War-Room 1-Click Presets */}
                  {presets.length > 0 && (
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#662B81] dark:text-purple-300">
                        <Sparkles className="h-3.5 w-3.5 text-[#008991]" />
                        <span>Análisis instantáneos de sala de guerra</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {presets.map((preset) => {
                          const Icon = ICON_MAP[preset.icon] || Target;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleSend(preset.prompt, preset.mode || 'fast')}
                              className="group flex items-start gap-2.5 rounded-2xl border border-[#E5E0EB] bg-white p-3 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#008991] hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-600 cursor-pointer"
                            >
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${preset.accent || 'from-[#662B81] to-[#43195a]'} text-white shadow-xs`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block font-display text-xs font-extrabold text-[#292035] group-hover:text-[#662B81] dark:text-white dark:group-hover:text-teal-300">
                                  {preset.label}
                                </span>
                                <span className="mt-0.5 block text-[10.5px] leading-snug text-[#635C72] dark:text-slate-400">
                                  {preset.sub}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Grounding Trust Card */}
                  <div className="rounded-2xl border border-[#E5E0EB] bg-white/90 p-3.5 text-xs leading-relaxed text-[#292035] shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                    <div className="mb-1 flex items-center gap-1.5 font-display text-xs font-bold text-[#662B81] dark:text-purple-300">
                      <ShieldCheck className="h-4 w-4 text-[#008991]" />
                      <span>100% anclado a tus filtros activos · Cero cifras inventadas</span>
                    </div>
                    <p className="text-[11.5px] text-[#635C72] dark:text-slate-400">{trustLine}</p>
                  </div>

                  {/* Suggested Questions */}
                  {suggested.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#635C72] dark:text-slate-400">
                        Preguntas sugeridas para «{context?.active_view?.tab_label || 'Resumen'}»
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {suggested.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSend(q)}
                            className="rounded-xl border border-[#E5E0EB] bg-white px-3.5 py-2.5 text-left text-xs font-semibold text-[#292035] shadow-xs transition hover:border-[#008991] hover:bg-teal-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-gradient-to-r from-[#662B81] to-[#521f69] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white shadow-xs">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  if (msg.error) {
                    return (
                      <div
                        key={msg.id}
                        className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{msg.error}</span>
                      </div>
                    );
                  }

                  const ans = msg.answer;
                  const isCopied = copiedId === msg.id;
                  const isPdfSaved = exportedPdfId === msg.id;
                  const isPdfBusy = exportingPdfId === msg.id;
                  const isPngSaved = exportedPngId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className="rounded-2xl rounded-bl-sm border border-[#E5E0EB] bg-white p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      {/* Response Header */}
                      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-[#E5E0EB]/70 pb-2.5 dark:border-slate-800">
                        <div className="flex min-w-0 flex-1 items-start gap-2">
                          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#008991]/12 text-[#008991]">
                            <Bot className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-display text-[13.5px] font-extrabold leading-snug text-[#292035] dark:text-white">
                              {ans.title}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#662B81]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#662B81] dark:bg-purple-500/20 dark:text-purple-200">
                                {ans.mode === 'llm'
                                  ? `${ans.provider || 'BRUM AI'}${ans.analysisMode === 'deep' ? ' · Profundo' : ''}`
                                  : 'Motor Analítico Local'}
                              </span>
                              {ans.elapsedMs && (
                                <span className="text-[10px] tabular-nums text-slate-400">
                                  {(ans.elapsedMs / 1000).toFixed(1)}s
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={isPdfBusy}
                            onClick={() => handleExportPdf(msg.id, ans)}
                            title="Descargar PDF ejecutivo directo en 1 clic"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#662B81]/10 px-2 py-1 text-[10.5px] font-bold text-[#662B81] ring-1 ring-[#662B81]/25 transition hover:bg-[#662B81] hover:text-white disabled:opacity-60 dark:bg-purple-500/20 dark:text-purple-200 dark:ring-purple-500/30 cursor-pointer"
                          >
                            {isPdfSaved ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>PDF</span>
                              </>
                            ) : (
                              <>
                                <FileDown className="h-3 w-3" />
                                <span>{isPdfBusy ? 'PDF…' : 'PDF'}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportPng(msg.id, ans)}
                            title="Descargar infografía visual PNG lista para WhatsApp"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#008991]/10 px-2 py-1 text-[10.5px] font-bold text-[#00747b] ring-1 ring-[#008991]/25 transition hover:bg-[#008991] hover:text-white dark:bg-teal-500/20 dark:text-teal-200 dark:ring-teal-500/30 cursor-pointer"
                          >
                            {isPngSaved ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>PNG</span>
                              </>
                            ) : (
                              <>
                                <ImageDown className="h-3 w-3" />
                                <span>PNG</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyBrief(msg.id, ans)}
                            title="Copiar brief listo para WhatsApp o correo"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#F7F6FA] px-2 py-1 text-[10.5px] font-bold text-[#635C72] ring-1 ring-[#E5E0EB] transition hover:bg-purple-50 hover:text-[#662B81] dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 cursor-pointer"
                          >
                            {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                            <span className="hidden sm:inline">{isCopied ? 'Copiado' : 'Copiar'}</span>
                          </button>
                        </div>
                      </div>

                      {ans.apiNotice && (
                        <p className="mb-3 rounded-xl bg-amber-50/90 px-3 py-2 text-[10.5px] font-medium text-amber-900 ring-1 ring-amber-200/70 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/50">
                          {ans.apiNotice}
                        </p>
                      )}

                      {/* Executive Verdict Banner */}
                      {ans.verdict && (
                        <div className="mb-3 rounded-xl border-l-4 border-[#662B81] bg-gradient-to-r from-[#662B81]/8 via-[#008991]/6 to-transparent px-3.5 py-2.5 text-[12px] font-semibold leading-relaxed text-[#292035] dark:from-purple-950/40 dark:via-teal-950/20 dark:text-slate-100">
                          {ans.verdict}
                        </div>
                      )}

                      {/* KPI Evidence Strip */}
                      {Array.isArray(ans.kpis) && ans.kpis.length > 0 && (
                        <div
                          className={`mb-3 grid gap-2 ${
                            ans.kpis.length >= 4
                              ? 'grid-cols-2 sm:grid-cols-4'
                              : ans.kpis.length === 3
                                ? 'grid-cols-3'
                                : 'grid-cols-2'
                          }`}
                        >
                          {ans.kpis.map((kpi, ki) => {
                            const toneCls =
                              kpi.tone === 'positive'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : kpi.tone === 'negative'
                                  ? 'text-rose-700 dark:text-rose-300'
                                  : 'text-[#635C72] dark:text-slate-400';
                            return (
                              <div
                                key={`${kpi.label}-${ki}`}
                                className="rounded-xl border border-[#E5E0EB]/90 bg-[#FAF9FC] px-2.5 py-2 dark:border-slate-800 dark:bg-slate-800/60"
                              >
                                <p className="truncate text-[9.5px] font-bold uppercase tracking-wider text-[#635C72] dark:text-slate-400">
                                  {kpi.label}
                                </p>
                                <p className="mt-0.5 truncate font-display text-sm font-extrabold tabular-nums text-[#292035] dark:text-white">
                                  {kpi.value}
                                </p>
                                {kpi.delta && (
                                  <p className={`mt-0.5 truncate text-[10px] font-bold tabular-nums ${toneCls}`}>
                                    {kpi.delta}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Interactive Vector Visual / Infographic */}
                      <BrumAiVisualCard visual={ans.visual} />

                      {/* Structured War-Room Sections */}
                      <div className="space-y-2.5 leading-relaxed text-[#292035] dark:text-slate-200">
                        {(ans.sections || []).map((sec, idx) => {
                          const sType = inferSectionType(sec);
                          const st = SECTION_STYLES[sType] || SECTION_STYLES.diagnosis;
                          const SecIcon = st.icon;
                          const isActions = sType === 'actions';
                          return (
                            <div
                              key={`${sec.label}-${idx}`}
                              className={`rounded-xl border p-3 ${st.border} ${st.bg}`}
                            >
                              <div className={`mb-1.5 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider ${st.badge}`}>
                                <SecIcon className="h-3.5 w-3.5 shrink-0" />
                                <span>{sec.label}</span>
                              </div>
                              {sec.text && (
                                <p className="text-[12px] leading-relaxed text-[#292035] dark:text-slate-200">
                                  {renderBoldText(sec.text)}
                                </p>
                              )}
                              {Array.isArray(sec.items) && sec.items.length > 0 && (
                                <ul className="mt-1.5 space-y-1.5 text-[11.5px] text-[#3B3347] dark:text-slate-300">
                                  {sec.items.map((item, i2) => (
                                    <li key={i2} className="flex items-start gap-2">
                                      {isActions ? (
                                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[9.5px] font-extrabold text-white">
                                          {i2 + 1}
                                        </span>
                                      ) : (
                                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`} />
                                      )}
                                      <span className="flex-1">{renderBoldText(item)}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {ans.scopeNote && (
                        <p className="mt-3 border-t border-[#E5E0EB]/70 pt-2 text-[10px] leading-snug text-[#635C72] dark:border-slate-800 dark:text-slate-400">
                          {ans.scopeNote}
                        </p>
                      )}

                      {/* Smart Follow-Up Chips */}
                      {Array.isArray(ans.followUps) && ans.followUps.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {ans.followUps.map((f) => (
                            <button
                              key={f}
                              type="button"
                              disabled={loading}
                              onClick={() => handleSend(f)}
                              className="inline-flex items-center gap-1 rounded-xl bg-[#F7F6FA] px-2.5 py-1.5 text-left text-[10.5px] font-bold text-[#662B81] ring-1 ring-[#E5E0EB] transition hover:bg-purple-50 hover:ring-[#662B81]/40 disabled:opacity-50 dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700 cursor-pointer"
                            >
                              <TrendingUp className="h-3 w-3 shrink-0 text-[#008991]" />
                              <span>{f}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {loading && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#008991]/30 bg-white px-4 py-3 text-xs font-semibold text-[#292035] shadow-xs dark:border-teal-800/60 dark:bg-slate-900 dark:text-slate-200">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#008991] border-t-transparent" />
                  <span>
                    {analysisMode === 'deep'
                      ? 'BRUM AI ejecutando diagnóstico profundo de sala de guerra…'
                      : 'BRUM AI cruzando métricas y drivers del corte activo…'}
                  </span>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="border-t border-[#E5E0EB] bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  maxLength={700}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Pide una infografía, un PDF ejecutivo, análisis de sentimiento o plan táctico…"
                  className="flex-1 rounded-xl border border-[#E5E0EB] bg-[#F7F6FA] px-3.5 py-2.5 text-xs text-[#292035] placeholder:text-[#635C72]/70 focus:border-[#008991] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Enviar pregunta a BRUM AI"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#662B81] to-[#008991] text-white shadow-sm transition hover:opacity-95 disabled:opacity-45 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
