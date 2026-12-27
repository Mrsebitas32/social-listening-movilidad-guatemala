const ENDPOINT =
  import.meta.env?.VITE_BRUM_AI_ENDPOINT || 'https://ai.dashboardsbrum.digital/api/brum-ai';

function isOfflineRuntime() {
  if (typeof window === 'undefined') return true;
  if (window.location?.protocol === 'file:') return true;
  return false;
}

function fmtNum(n) {
  return Math.round(Number(n) || 0).toLocaleString('es-ES');
}

export function buildScopeLine(context) {
  if (!context?.active_view) return '';
  const v = context.active_view;
  const parts = [v.tab_label, v.period_label, v.scope_label || v.brands_label, v.platform_label].filter(Boolean);
  if (context.meta?.last_closed_day) parts.push(`Corte ${context.meta.last_closed_day}`);
  return `Vista activa: ${parts.join(' · ')}.`;
}

export function buildGenericFallbackVisual(context, question = '') {
  if (!context) return null;
  const q = String(question || '').toLowerCase();
  const wantsDonut = /cuota|distribuci|porcentaje|participaci|donut|pastel/.test(q);
  const wantsInfographic = /infograf|pdf|l[aá]mina|visual|reporte|resumen|brief/.test(q);
  const kind = wantsDonut ? 'donut' : wantsInfographic ? 'infographic' : 'bars';

  if (Array.isArray(context.sanctioned_actors) && context.sanctioned_actors.length >= 2 && /actor|pol[ií]tic|candidat|presidenc|sandra|pineda|nery|arz[uú]/.test(q)) {
    const items = context.sanctioned_actors.slice(0, 6);
    return {
      kind,
      title: 'Top actores señalados por volumen de menciones',
      subtitle: `${context.active_view?.period_label || 'Coyuntura'} · Cobertura verificada`,
      unit: 'menciones',
      highlight: `${items[0].name} lidera volumen (${fmtNum(items[0].mentions)} menc.)`,
      items: items.map((a, idx) => ({
        label: a.name,
        value: Number(a.mentions) || 0,
        formatted: fmtNum(a.mentions),
        sharePct: a.share_pct ?? null,
        tone: idx === 0 ? 'primary' : idx === 1 ? 'teal' : 'neutral',
      })),
    };
  }

  if (Array.isArray(context.narratives) && context.narratives.length >= 2 && /narrativ|tema|encuadre|narco|eleccion|injerencia/.test(q)) {
    const items = context.narratives.slice(0, 6);
    return {
      kind,
      title: 'Narrativas dominantes de la conversación',
      subtitle: context.active_view?.period_label || 'Corte verificado',
      unit: 'menciones',
      highlight: `${items[0].label || items[0].name} encabeza la conversación`,
      items: items.map((n, idx) => ({
        label: n.label || n.name,
        value: Number(n.mentions) || 0,
        formatted: fmtNum(n.mentions),
        sharePct: n.share_pct ?? n.sharePct ?? null,
        tone: idx === 0 ? 'primary' : idx === 1 ? 'negative' : idx === 2 ? 'warning' : 'teal',
      })),
    };
  }

  if (Array.isArray(context.systems) && context.systems.length >= 2 && !/canal|plataforma|red|facebook|tiktok|x/.test(q)) {
    const items = context.systems.slice(0, 6);
    return {
      kind,
      title: 'Volumen de conversación por sistema de movilidad',
      subtitle: context.active_view?.period_label || 'Corte activo',
      unit: 'menciones',
      highlight: `${items[0].name} lidera la conversación (${fmtNum(items[0].mentions)} menc.)`,
      items: items.map((s, idx) => ({
        label: s.name,
        value: Number(s.mentions) || 0,
        formatted: fmtNum(s.mentions),
        sharePct: s.share_pct ?? null,
        tone: idx === 0 ? 'primary' : idx === 1 ? 'teal' : idx === 2 ? 'warning' : 'negative',
      })),
    };
  }

  if (Array.isArray(context.platforms) && context.platforms.length >= 2) {
    const items = context.platforms.slice(0, 6);
    const total = items.reduce((s, p) => s + (Number(p.mentions ?? p.engagement) || 0), 0) || 1;
    return {
      kind,
      title: 'Distribución por canal / plataforma',
      subtitle: context.active_view?.period_label || 'Corte verificado',
      unit: items[0].mentions !== undefined ? 'menciones' : 'interacciones',
      highlight: `${items[0].platform || items[0].label} lidera el volumen observado`,
      items: items.map((p, idx) => {
        const val = Number(p.mentions ?? p.engagement) || 0;
        return {
          label: p.platform || p.label,
          value: val,
          formatted: fmtNum(val),
          sharePct: p.share_pct ?? p.sharePct ?? Math.round((val / total) * 1000) / 10,
          tone: idx === 0 ? 'primary' : idx === 1 ? 'teal' : 'neutral',
        };
      }),
    };
  }

  return null;
}

export async function probeBrumAiStatus() {
  if (isOfflineRuntime()) {
    return {
      mode: 'offline_deterministic',
      configured: false,
      label: 'Motor Analítico Local (HTML autónomo)',
    };
  }
  try {
    const res = await fetch(ENDPOINT, { method: 'GET', cache: 'no-store' });
    if (!res.ok) {
      return {
        mode: 'deterministic_fallback',
        configured: false,
        label: 'Motor Analítico Local (servicio en pausa)',
      };
    }
    const data = await res.json();
    if (data?.configured) {
      return {
        mode: 'llm_ready',
        configured: true,
        provider: data.provider || 'BRUM AI',
        model: data.model || 'gemini-2.5-flash',
        deepModel: data.deepModel || 'gemini-2.5-pro',
        label: 'BRUM AI 3.0 Visual · PDF & PNG',
      };
    }
    return {
      mode: 'provider_not_configured',
      configured: false,
      label: 'Motor Analítico Local (IA cloud pendiente)',
    };
  } catch {
    return {
      mode: 'deterministic_fallback',
      configured: false,
      label: 'Motor Analítico Local (modo offline)',
    };
  }
}

export async function askBrumAi({ question, history = [], context, mode = 'fast', fallbackBuilder }) {
  const cleanQuestion = String(question || '').trim();
  if (!cleanQuestion) {
    throw new Error('Escribe una pregunta para consultar a BRUM AI.');
  }

  const buildFallback = () => {
    const base =
      typeof fallbackBuilder === 'function'
        ? fallbackBuilder(cleanQuestion, context)
        : {
            title: 'Síntesis del corte verificado',
            verdict: 'Se presentan los indicadores principales del corte activo en el tablero Brum.',
            kpis: [],
            sections: [
              {
                type: 'diagnosis',
                label: 'Lectura del corte activo',
                text: buildScopeLine(context),
                items: [],
              },
            ],
            followUps: [],
          };
    const visual = base.visual || buildGenericFallbackVisual(context, cleanQuestion);
    return {
      mode: 'local',
      ...base,
      ...(visual ? { visual } : {}),
      scopeNote: base.scopeNote || buildScopeLine(context),
    };
  };

  if (isOfflineRuntime()) {
    return {
      ...buildFallback(),
      providerStatus: 'offline_deterministic',
      apiNotice: null,
    };
  }

  const controller = new AbortController();
  const timeoutMs = mode === 'deep' ? 45000 : 28000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: cleanQuestion.slice(0, 700),
        history: history.slice(-8),
        context,
        mode,
      }),
    });
    const data = await res.json().catch(() => null);

    if (res.ok && data?.ok && data?.answer) {
      const visual =
        data.answer.visual ||
        (/infograf|gr[aá]fic|pdf|visual|l[aá]mina|brief|ranking|cuota|compar/.test(cleanQuestion.toLowerCase())
          ? buildGenericFallbackVisual(context, cleanQuestion)
          : null);
      return {
        mode: 'llm',
        analysisMode: data.mode || mode,
        provider: data.provider || 'BRUM AI Cloud',
        model: data.model,
        elapsedMs: data.elapsedMs || null,
        providerStatus: 'llm_connected',
        title: data.answer.title,
        verdict: data.answer.verdict || null,
        kpis: Array.isArray(data.answer.kpis) ? data.answer.kpis : [],
        ...(visual ? { visual } : {}),
        sections: data.answer.sections || [],
        followUps: data.answer.followUps || [],
        scopeNote: buildScopeLine(context),
        apiNotice: null,
      };
    }

    return {
      ...buildFallback(),
      providerStatus: 'api_error_fallback',
      apiNotice: 'BRUM AI Cloud temporalmente ocupado: se muestra el diagnóstico verificado del motor local.',
    };
  } catch (err) {
    return {
      ...buildFallback(),
      providerStatus: 'network_fallback',
      apiNotice:
        err?.name === 'AbortError'
          ? 'El análisis superó el tiempo de espera; se muestra el diagnóstico verificado local.'
          : 'Sin conexión temporal con BRUM AI Cloud; se muestra el diagnóstico verificado local.',
    };
  } finally {
    clearTimeout(timer);
  }
}
