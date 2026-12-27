import brumLogoAsset from '../assets/brum-logo.png';

/**
 * BRUM AI 3.0 Visual Studio Exporters (1-Click Direct Download)
 * - exportBrumAiToPdf: Directly generates & downloads a multi-page A4 Brum Executive PDF (no Ctrl+P dialog).
 * - exportBrumAiToPng: Directly generates & downloads a crisp 1200px retina Brum Infographic PNG.
 */

const TONE_HEX = {
  primary: '#662B81',
  teal: '#008991',
  positive: '#10B981',
  warning: '#F59E0B',
  negative: '#F43F5E',
  neutral: '#64748B',
};

const SERIES_COLORS = ['#662B81', '#008991', '#F2BB39', '#10B981', '#EC4899', '#3B82F6', '#64748B'];

const SECTION_STYLE = {
  drivers: { border: '#A5F3FC', bg: '#F0FDFF', accent: '#00747B' },
  evidence: { border: '#CBD5E1', bg: '#F8FAFC', accent: '#334155' },
  diagnosis: { border: '#E9D5FF', bg: '#FAF5FF', accent: '#662B81' },
  risk: { border: '#FDE68A', bg: '#FFFBEB', accent: '#B45309' },
  actions: { border: '#A7F3D0', bg: '#ECFDF5', accent: '#047857' },
};

function stripBold(str) {
  return String(str || '').replace(/\*\*([^*]+)\*\*/g, '$1');
}

function getDateSlug() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function resolveLogoUrl() {
  if (!brumLogoAsset) return '';
  if (brumLogoAsset.startsWith('data:') || /^https?:\/\//i.test(brumLogoAsset)) return brumLogoAsset;
  if (typeof window === 'undefined') return brumLogoAsset;
  try {
    return new URL(brumLogoAsset, window.location.href).href;
  } catch {
    return brumLogoAsset;
  }
}

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws a KPI value auto-scaled so long strings like "3.264 interacciones/post" never clip.
 */
function drawAutoFitKpiValue(ctx, text, x, y, maxWidth, baseSize = 28) {
  const clean = String(text || '');
  let size = baseSize;
  ctx.font = `900 ${size}px Inter, Segoe UI, sans-serif`;
  while (size > 15 && ctx.measureText(clean).width > maxWidth) {
    size -= 1.5;
    ctx.font = `900 ${size}px Inter, Segoe UI, sans-serif`;
  }
  if (ctx.measureText(clean).width <= maxWidth) {
    ctx.fillText(clean, x, y);
    return 1;
  }
  // Still long: wrap cleanly into max 2 lines at 16px
  ctx.font = '900 16px Inter, Segoe UI, sans-serif';
  const lines = wrapCanvasText(ctx, clean, maxWidth).slice(0, 2);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, x, y - 6 + idx * 20);
  });
  return lines.length;
}

function measureVisualHeight(visual) {
  if (!visual || !Array.isArray(visual.items) || visual.items.length < 2) return 0;
  const items = visual.items.slice(0, 7);
  const headerH = visual.highlight ? 102 : 66;
  if (visual.kind === 'donut') {
    return headerH + Math.max(216, items.length * 44 + 30);
  }
  return headerH + items.length * 52 + 26;
}

function drawVisualCardOnCanvas(ctx, visual, x, y, w) {
  const items = visual.items.slice(0, 7);
  const h = measureVisualHeight(visual);

  // Outer card
  ctx.fillStyle = '#FFFFFF';
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#D9CEE8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Gradient header bar (66px)
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.clip();

  const hg = ctx.createLinearGradient(x, y, x + w, y + 66);
  hg.addColorStop(0, '#4B1A66');
  hg.addColorStop(0.55, '#662B81');
  hg.addColorStop(1, '#008991');
  ctx.fillStyle = hg;
  ctx.fillRect(x, y, w, 66);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 19px Inter, Segoe UI, sans-serif';
  ctx.fillText(String(visual.title || 'Visualización Ejecutiva').slice(0, 62), x + 22, y + 30);

  if (visual.subtitle) {
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = '500 13px Inter, Segoe UI, sans-serif';
    ctx.fillText(String(visual.subtitle).slice(0, 86), x + 22, y + 51);
  }

  // Right badge
  const badgeText =
    visual.kind === 'infographic'
      ? 'INFOGRAFÍA'
      : visual.kind === 'donut'
        ? 'CUOTA'
        : visual.kind === 'comparison'
          ? 'COMPARATIVO'
          : 'VISUAL BRUM';
  ctx.font = '900 11px Inter, Segoe UI, sans-serif';
  const bw = ctx.measureText(badgeText).width + 22;
  ctx.fillStyle = '#F2BB39';
  roundRectPath(ctx, x + w - bw - 18, y + 20, bw, 25, 12);
  ctx.fill();
  ctx.fillStyle = '#292035';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, x + w - bw / 2 - 18, y + 36);
  ctx.textAlign = 'left';

  let bodyY = y + 66;
  if (visual.highlight) {
    ctx.fillStyle = '#F6F1FB';
    ctx.fillRect(x, bodyY, w, 36);
    ctx.fillStyle = '#E5DCEF';
    ctx.fillRect(x, bodyY + 35, w, 1);
    ctx.fillStyle = '#4B1A66';
    ctx.font = '700 14px Inter, Segoe UI, sans-serif';
    ctx.fillText(`✦ ${String(visual.highlight).slice(0, 92)}`, x + 22, bodyY + 23);
    bodyY += 36;
  }

  if (visual.kind === 'donut') {
    const total = items.reduce((s, it) => s + Math.max(0, Number(it.value) || 0), 0) || 1;
    const areaH = h - (bodyY - y);
    const cx = x + 136;
    const cy = bodyY + areaH / 2;
    const r = 74;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#ECE7F2';
    ctx.lineWidth = 26;
    ctx.stroke();

    let startAngle = -Math.PI / 2;
    items.forEach((it, idx) => {
      const frac = Math.max(0, Number(it.value) || 0) / total;
      const endAngle = startAngle + frac * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.strokeStyle =
        idx === 0 ? TONE_HEX[it.tone] || SERIES_COLORS[0] : SERIES_COLORS[idx % SERIES_COLORS.length];
      ctx.lineWidth = 26;
      ctx.stroke();
      startAngle = endAngle;
    });

    const leader = items[0];
    const leaderPct =
      leader?.sharePct !== undefined && leader?.sharePct !== null
        ? `${leader.sharePct.toFixed(1).replace('.', ',')}%`
        : `${((Math.max(0, Number(leader?.value) || 0) / total) * 100).toFixed(1).replace('.', ',')}%`;
    ctx.fillStyle = '#292035';
    ctx.font = '900 22px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(leaderPct, cx, cy + 4);
    ctx.fillStyle = '#635C72';
    ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
    ctx.fillText(String(leader?.label || '').slice(0, 15), cx, cy + 22);
    ctx.textAlign = 'left';

    const lx = x + 266;
    const lw = w - 290;
    const startRowY = bodyY + Math.max(16, (areaH - items.length * 42) / 2);
    items.forEach((it, idx) => {
      const ry = startRowY + idx * 42;
      const color =
        idx === 0 ? TONE_HEX[it.tone] || SERIES_COLORS[0] : SERIES_COLORS[idx % SERIES_COLORS.length];
      ctx.fillStyle = '#FAF8FC';
      roundRectPath(ctx, lx, ry, lw, 34, 9);
      ctx.fill();
      ctx.strokeStyle = '#ECE7F2';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(lx + 16, ry + 17, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#292035';
      ctx.font = '700 14.5px Inter, Segoe UI, sans-serif';
      ctx.fillText(String(it.label || '').slice(0, 34), lx + 30, ry + 22);

      const pct =
        it.sharePct !== undefined && it.sharePct !== null
          ? it.sharePct
          : (Math.max(0, Number(it.value) || 0) / total) * 100;
      const valStr = String(it.formatted || '').includes('%')
        ? it.formatted
        : `${it.formatted}  ·  ${pct.toFixed(1).replace('.', ',')}%`;
      ctx.textAlign = 'right';
      ctx.font = '800 14.5px Inter, Segoe UI, sans-serif';
      ctx.fillText(valStr, lx + lw - 14, ry + 22);
      ctx.textAlign = 'left';
    });
  } else {
    const maxVal = Math.max(...items.map((it) => Math.max(0, Number(it.value) || 0)), 1);
    const barW = w - 44;
    items.forEach((it, idx) => {
      const ry = bodyY + 18 + idx * 52;
      const color =
        idx === 0
          ? TONE_HEX[it.tone] || '#662B81'
          : it.tone && it.tone !== 'primary'
            ? TONE_HEX[it.tone] || SERIES_COLORS[idx % SERIES_COLORS.length]
            : SERIES_COLORS[idx % SERIES_COLORS.length];

      // Rank pill
      ctx.fillStyle = '#F3EFF8';
      roundRectPath(ctx, x + 22, ry, 22, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#662B81';
      ctx.font = '800 12px Inter, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), x + 33, ry + 15);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#292035';
      ctx.font = '700 15px Inter, Segoe UI, sans-serif';
      ctx.fillText(String(it.label || '').slice(0, 48), x + 52, ry + 16);

      const rightLabel =
        it.sharePct !== undefined &&
        it.sharePct !== null &&
        !String(it.formatted || '').includes('%')
          ? `${it.formatted}  ·  ${it.sharePct.toFixed(1).replace('.', ',')}%`
          : String(it.formatted || '');
      ctx.textAlign = 'right';
      ctx.font = '800 15px Inter, Segoe UI, sans-serif';
      ctx.fillText(rightLabel, x + w - 22, ry + 16);
      ctx.textAlign = 'left';

      // Track
      ctx.fillStyle = '#ECE7F2';
      roundRectPath(ctx, x + 22, ry + 28, barW, 13, 6.5);
      ctx.fill();

      // Fill
      const fillW = Math.max(14, (Math.max(0, Number(it.value) || 0) / maxVal) * barW);
      ctx.fillStyle = color;
      roundRectPath(ctx, x + 22, ry + 28, fillW, 13, 6.5);
      ctx.fill();
    });
  }

  ctx.restore();
  return h;
}

function measureSectionCard(ctx, sec, innerW) {
  ctx.font = '500 15.5px Inter, Segoe UI, sans-serif';
  const textLines = sec.text ? wrapCanvasText(ctx, stripBold(sec.text), innerW - 44) : [];
  ctx.font = '500 15px Inter, Segoe UI, sans-serif';
  const itemLinesList = (sec.items || []).map((it) => wrapCanvasText(ctx, stripBold(it), innerW - 76));

  let h = 48; // top padding + label
  if (textLines.length) h += textLines.length * 22 + 12;
  itemLinesList.forEach((lines) => {
    h += lines.length * 21 + 10;
  });
  h += 14;
  return { h, textLines, itemLinesList };
}

function drawSectionCard(ctx, sec, measured, x, y, w) {
  const st = SECTION_STYLE[sec.type] || SECTION_STYLE.diagnosis;
  const isActions = sec.type === 'actions';

  ctx.fillStyle = st.bg;
  roundRectPath(ctx, x, y, w, measured.h, 14);
  ctx.fill();
  ctx.strokeStyle = st.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = st.accent;
  ctx.font = '900 12.5px Inter, Segoe UI, sans-serif';
  ctx.fillText(String(sec.label || '').toUpperCase(), x + 22, y + 29);

  let cy = y + 52;
  if (measured.textLines.length) {
    ctx.fillStyle = '#292035';
    ctx.font = '500 15.5px Inter, Segoe UI, sans-serif';
    measured.textLines.forEach((ln) => {
      ctx.fillText(ln, x + 22, cy);
      cy += 22;
    });
    cy += 8;
  }

  measured.itemLinesList.forEach((lines, idx) => {
    if (isActions) {
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(x + 31, cy - 5, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11.5px Inter, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), x + 31, cy - 1);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = st.accent;
      ctx.beginPath();
      ctx.arc(x + 28, cy - 5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#332B40';
    ctx.font = '500 15px Inter, Segoe UI, sans-serif';
    lines.forEach((ln) => {
      ctx.fillText(ln, x + 50, cy);
      cy += 21;
    });
    cy += 10;
  });
}

/**
 * Directly generates & downloads a crisp multi-page A4 Brum Executive PDF (no Ctrl+P dialog).
 */
export async function exportBrumAiToPdf(ans, context) {
  if (!ans || typeof document === 'undefined') return false;

  const { jsPDF } = await import('jspdf');
  const logoImg = await loadImageSafe(resolveLogoUrl());

  // Exact A4 proportions at crisp high resolution
  const PAGE_W = 1240;
  const PAGE_H = 1754;
  const PAD = 64;
  const INNER = PAGE_W - PAD * 2;
  const FOOTER_Y = PAGE_H - 46;
  const MAX_CONTENT_Y = PAGE_H - 84;

  const activeView = context?.active_view || {};
  const scopeSubtitle = [
    activeView.tab_label,
    activeView.period_label,
    activeView.brands_label,
    activeView.selected_platform && activeView.selected_platform !== 'ALL' ? activeView.platform_label : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const cutoff = context?.meta?.last_closed_day || getDateSlug();

  const pages = [];
  const createPage = (isFirst) => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    if (!isFirst) {
      // Sleek continuation top bar
      const g = ctx.createLinearGradient(0, 0, PAGE_W, 56);
      g.addColorStop(0, '#4B1A66');
      g.addColorStop(0.6, '#662B81');
      g.addColorStop(1, '#008991');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, PAGE_W, 54);

      ctx.fillStyle = '#F2BB39';
      ctx.font = '800 12px Inter, Segoe UI, sans-serif';
      ctx.fillText('BRUM · INTELIGENCIA DIGITAL Y ESTRATEGIA POLÍTICA', PAD, 32);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 12px Inter, Segoe UI, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Corte: ${cutoff} · Informe BRUM AI`, PAGE_W - PAD, 32);
      ctx.textAlign = 'left';
    }

    pages.push({ canvas, ctx });
    return { canvas, ctx, y: isFirst ? PAD : 82 };
  };

  let cur = createPage(true);
  let { ctx, y } = cur;

  // --- PAGE 1 HEADER BANNER ---
  const logoReserve = logoImg ? 155 : 0;
  ctx.font = '900 28px Inter, Segoe UI, sans-serif';
  const titleLines = wrapCanvasText(ctx, stripBold(ans.title || 'Informe Ejecutivo BRUM AI'), INNER - logoReserve - 180);
  const bannerH = Math.max(122, 74 + titleLines.length * 34);

  const bg = ctx.createLinearGradient(PAD, y, PAD + INNER, y + bannerH);
  bg.addColorStop(0, '#3C1254');
  bg.addColorStop(0.55, '#662B81');
  bg.addColorStop(1, '#008991');
  ctx.fillStyle = bg;
  roundRectPath(ctx, PAD, y, INNER, bannerH, 18);
  ctx.fill();

  const textStartX = PAD + 26 + logoReserve;
  if (logoImg) {
    const lh = 46;
    const lw = Math.min(130, (logoImg.width / Math.max(1, logoImg.height)) * lh);
    ctx.drawImage(logoImg, PAD + 24, y + (bannerH - lh) / 2, lw, lh);
  }

  ctx.fillStyle = '#F2BB39';
  ctx.font = '800 12px Inter, Segoe UI, sans-serif';
  ctx.fillText('BRUM · INTELIGENCIA DIGITAL Y ESTRATEGIA POLÍTICA', textStartX, y + 36);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 28px Inter, Segoe UI, sans-serif';
  titleLines.forEach((ln, idx) => {
    ctx.fillText(ln, textStartX, y + 72 + idx * 34);
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 13px Inter, Segoe UI, sans-serif';
  ctx.fillText(`Corte: ${cutoff}`, PAD + INNER - 24, y + 46);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 12px Inter, Segoe UI, sans-serif';
  ctx.fillText('Informe BRUM AI', PAD + INNER - 24, y + 66);
  ctx.textAlign = 'left';

  y += bannerH + 16;

  // Scope bar
  if (scopeSubtitle) {
    ctx.fillStyle = '#F7F6FA';
    roundRectPath(ctx, PAD, y, INNER, 36, 10);
    ctx.fill();
    ctx.strokeStyle = '#ECE7F2';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#635C72';
    ctx.font = '700 13px Inter, Segoe UI, sans-serif';
    ctx.fillText(`Alcance activo: ${scopeSubtitle.slice(0, 118)}`, PAD + 16, y + 23);
    y += 50;
  }

  // Executive Verdict
  if (ans.verdict) {
    ctx.font = '600 16.5px Inter, Segoe UI, sans-serif';
    const vLines = wrapCanvasText(ctx, stripBold(ans.verdict), INNER - 46);
    const vH = vLines.length * 24 + 32;

    ctx.fillStyle = '#F8F4FC';
    roundRectPath(ctx, PAD, y, INNER, vH, 12);
    ctx.fill();
    ctx.fillStyle = '#662B81';
    roundRectPath(ctx, PAD, y, 7, vH, 3.5);
    ctx.fill();

    ctx.fillStyle = '#292035';
    vLines.forEach((ln, idx) => {
      ctx.fillText(ln, PAD + 24, y + 28 + idx * 24);
    });
    y += vH + 18;
  }

  // KPI Strip (auto-fitting values so nothing ever clips!)
  const kpis = (ans.kpis || []).slice(0, 4);
  if (kpis.length) {
    const gap = 14;
    const cardW = (INNER - gap * (kpis.length - 1)) / kpis.length;
    const cardH = 114;
    kpis.forEach((k, idx) => {
      const cx = PAD + idx * (cardW + gap);
      ctx.fillStyle = '#FAF9FC';
      roundRectPath(ctx, cx, y, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = '#E5E0EB';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#635C72';
      ctx.font = '800 11px Inter, Segoe UI, sans-serif';
      const lblLines = wrapCanvasText(ctx, String(k.label || '').toUpperCase(), cardW - 28).slice(0, 2);
      lblLines.forEach((ln, li) => {
        ctx.fillText(ln, cx + 14, y + 23 + li * 14);
      });

      ctx.fillStyle = '#292035';
      const valY = lblLines.length > 1 ? y + 66 : y + 60;
      drawAutoFitKpiValue(ctx, k.value, cx + 14, valY, cardW - 28, 27);

      if (k.delta) {
        ctx.fillStyle =
          k.tone === 'positive' ? '#047857' : k.tone === 'negative' ? '#BE123C' : '#635C72';
        ctx.font = '700 12.5px Inter, Segoe UI, sans-serif';
        ctx.fillText(String(k.delta).slice(0, 30), cx + 14, y + 98);
      }
    });
    y += cardH + 20;
  }

  // Visual Card
  const visual = ans.visual && Array.isArray(ans.visual.items) && ans.visual.items.length >= 2 ? ans.visual : null;
  if (visual) {
    const vH = measureVisualHeight(visual);
    if (y + vH > MAX_CONTENT_Y) {
      cur = createPage(false);
      ctx = cur.ctx;
      y = cur.y;
    }
    drawVisualCardOnCanvas(ctx, visual, PAD, y, INNER);
    y += vH + 20;
  }

  // Strategic Sections with automatic smart page breaks
  for (const sec of ans.sections || []) {
    const measured = measureSectionCard(ctx, sec, INNER);
    if (y + measured.h > MAX_CONTENT_Y && y > 160) {
      cur = createPage(false);
      ctx = cur.ctx;
      y = cur.y;
    }
    drawSectionCard(ctx, sec, measured, PAD, y, INNER);
    y += measured.h + 16;
  }

  // Draw footers on all pages
  const totalPages = pages.length;
  pages.forEach(({ ctx: pctx }, idx) => {
    pctx.fillStyle = '#E5E0EB';
    pctx.fillRect(PAD, FOOTER_Y - 18, INNER, 1);

    pctx.fillStyle = '#635C72';
    pctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
    pctx.fillText('Brum · Comunicación Política y Digital · Inteligencia Estratégica', PAD, FOOTER_Y);

    pctx.textAlign = 'right';
    pctx.fillText(`Corte verificado ${cutoff}  ·  Página ${idx + 1} de ${totalPages}`, PAGE_W - PAD, FOOTER_Y);
    pctx.textAlign = 'left';
  });

  // Pack crisp pages into A4 PDF and trigger instant direct download
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  pages.forEach(({ canvas }, idx) => {
    if (idx > 0) pdf.addPage('a4', 'portrait');
    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  });

  pdf.save(`brum-ai-informe-${getDateSlug()}.pdf`);
  return true;
}

/**
 * Directly generates & downloads a crisp 1200px retina Brum Infographic PNG (ready for WhatsApp).
 */
export async function exportBrumAiToPng(ans, context) {
  if (!ans || typeof document === 'undefined') return false;

  const W = 1200;
  const PAD = 52;
  const INNER = W - PAD * 2;
  const kpis = (ans.kpis || []).slice(0, 4);
  const visual = ans.visual && Array.isArray(ans.visual.items) && ans.visual.items.length >= 2 ? ans.visual : null;
  const actionSec = (ans.sections || []).find((s) => s.type === 'actions') || (ans.sections || [])[0];
  const takeawayItems = (actionSec?.items || []).slice(0, 4).map(stripBold);

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = '800 32px Inter, Segoe UI, sans-serif';
  const titleLines = wrapCanvasText(mctx, stripBold(ans.title || 'Infografía Ejecutiva BRUM AI'), INNER - 160);
  mctx.font = '600 19px Inter, Segoe UI, sans-serif';
  const verdictLines = ans.verdict ? wrapCanvasText(mctx, stripBold(ans.verdict), INNER - 52) : [];
  mctx.font = '500 17px Inter, Segoe UI, sans-serif';
  const wrappedTakeaways = takeawayItems.map((it) => wrapCanvasText(mctx, it, INNER - 84));

  const headerH = 136 + Math.max(0, titleLines.length - 1) * 40;
  const verdictH = verdictLines.length ? verdictLines.length * 27 + 36 : 0;
  const kpiH = kpis.length ? 120 : 0;
  const visualH = measureVisualHeight(visual);
  const takeawayH = wrappedTakeaways.length
    ? wrappedTakeaways.reduce((s, lines) => s + lines.length * 24 + 16, 70)
    : 0;
  const totalH =
    headerH +
    (verdictH ? verdictH + 22 : 0) +
    (kpiH ? kpiH + 22 : 0) +
    (visualH ? visualH + 22 : 0) +
    (takeawayH ? takeawayH + 22 : 0) +
    84;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = totalH * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#F7F5FA';
  ctx.fillRect(0, 0, W, totalH);

  // Header Banner
  const headerGrad = ctx.createLinearGradient(0, 0, W, headerH);
  headerGrad.addColorStop(0, '#3C1254');
  headerGrad.addColorStop(0.55, '#662B81');
  headerGrad.addColorStop(1, '#008991');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, headerH);

  ctx.fillStyle = '#00D4E5';
  ctx.fillRect(0, headerH - 4, W, 4);

  const logoImg = await loadImageSafe(resolveLogoUrl());
  if (logoImg) {
    const lh = 44;
    const lw = Math.min(140, (logoImg.width / Math.max(1, logoImg.height)) * lh);
    ctx.drawImage(logoImg, W - PAD - lw, 26, lw, lh);
  }

  ctx.fillStyle = '#F2BB39';
  ctx.font = '800 12.5px Inter, Segoe UI, sans-serif';
  const activeView = context?.active_view || {};
  const scopeTag = [activeView.period_label, activeView.brands_label].filter(Boolean).join(' · ');
  ctx.fillText(
    `BRUM AI · INFOGRAFÍA EJECUTIVA${scopeTag ? `  ·  ${scopeTag.toUpperCase()}` : ''}`,
    PAD,
    44
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px Inter, Segoe UI, sans-serif';
  titleLines.forEach((line, i) => {
    ctx.fillText(line, PAD, 88 + i * 40);
  });

  let y = headerH + 22;

  // Verdict
  if (verdictLines.length) {
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, PAD, y, INNER, verdictH, 16);
    ctx.fill();
    ctx.strokeStyle = '#E3DAEE';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#662B81';
    roundRectPath(ctx, PAD, y, 8, verdictH, 4);
    ctx.fill();

    ctx.fillStyle = '#292035';
    ctx.font = '600 19px Inter, Segoe UI, sans-serif';
    verdictLines.forEach((line, i) => {
      ctx.fillText(line, PAD + 26, y + 32 + i * 27);
    });
    y += verdictH + 22;
  }

  // KPI cards (auto-fit)
  if (kpis.length) {
    const gap = 14;
    const cardW = (INNER - gap * (kpis.length - 1)) / kpis.length;
    kpis.forEach((k, i) => {
      const cx = PAD + i * (cardW + gap);
      ctx.fillStyle = '#FFFFFF';
      roundRectPath(ctx, cx, y, cardW, kpiH, 16);
      ctx.fill();
      ctx.strokeStyle = '#E5E0EB';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#635C72';
      ctx.font = '800 11.5px Inter, Segoe UI, sans-serif';
      const lblLines = wrapCanvasText(ctx, String(k.label || '').toUpperCase(), cardW - 30).slice(0, 2);
      lblLines.forEach((ln, li) => {
        ctx.fillText(ln, cx + 16, y + 25 + li * 14);
      });

      ctx.fillStyle = '#292035';
      const valY = lblLines.length > 1 ? y + 68 : y + 62;
      drawAutoFitKpiValue(ctx, k.value, cx + 16, valY, cardW - 32, 28);

      if (k.delta) {
        ctx.fillStyle =
          k.tone === 'positive' ? '#059669' : k.tone === 'negative' ? '#E11D48' : '#635C72';
        ctx.font = '700 13.5px Inter, Segoe UI, sans-serif';
        ctx.fillText(String(k.delta).slice(0, 28), cx + 16, y + 102);
      }
    });
    y += kpiH + 22;
  }

  // Visual Card
  if (visual) {
    drawVisualCardOnCanvas(ctx, visual, PAD, y, INNER);
    y += visualH + 22;
  }

  // Takeaways / Actions
  if (wrappedTakeaways.length) {
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, PAD, y, INNER, takeawayH, 18);
    ctx.fill();
    ctx.strokeStyle = '#A7F3D0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#047857';
    ctx.font = '900 13.5px Inter, Segoe UI, sans-serif';
    ctx.fillText(String(actionSec?.label || 'ACCIONES PRIORITARIAS').toUpperCase(), PAD + 24, y + 32);

    let ty = y + 60;
    wrappedTakeaways.forEach((lines, idx) => {
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(PAD + 34, ty - 5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 12px Inter, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), PAD + 34, ty - 1);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#292035';
      ctx.font = '500 17px Inter, Segoe UI, sans-serif';
      lines.forEach((ln, li) => {
        ctx.fillText(ln, PAD + 56, ty + li * 24);
      });
      ty += lines.length * 24 + 16;
    });
  }

  // Footer
  ctx.fillStyle = '#635C72';
  ctx.font = '700 13px Inter, Segoe UI, sans-serif';
  ctx.fillText('Brum · Comunicación Política y Digital · Inteligencia Estratégica', PAD, totalH - 30);
  ctx.textAlign = 'right';
  ctx.fillText(`Corte verificado: ${context?.meta?.last_closed_day || getDateSlug()}`, W - PAD, totalH - 30);

  const link = document.createElement('a');
  link.download = `brum-ai-infografia-${getDateSlug()}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
