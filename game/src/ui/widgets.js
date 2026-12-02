// Interface kit: panels, labels, stat bars, chips, buttons with click regions, virtual 1280x800 layout.

import { FONT, FONT_MONO, UI } from '../config.js';
import { box, pen, roundedPath } from '../core/paint.js';

/** Scale the context so 1 unit = 1 px of a 1280-wide-ish layout; returns the layout size. */
export function useLayout(ctx, w, h, dpr) {
  const u = Math.min(w / 1280, h / 800);
  ctx.setTransform(u * dpr, 0, 0, u * dpr, 0, 0);
  return { W: w / u, H: h / u, u };
}

export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.fillStyle = opts.fill ?? UI.panel;
  roundedPath(ctx, x, y, w, h, opts.r ?? 8);
  ctx.fill();
  pen(ctx, opts.edge ?? UI.panelEdge, 1);
  ctx.stroke();
  if (opts.accent) {
    box(ctx, opts.accent, x + 8, y, Math.min(48, w - 16), 3);
  }
}

/** Draw a label; returns its width in layout pixels. */
export function text(ctx, str, x, y, opts = {}) {
  ctx.font = `${opts.weight ?? 600} ${opts.size ?? 14}px ${opts.mono ? FONT_MONO : FONT}`;
  ctx.fillStyle = opts.color ?? UI.text;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.spacing) ctx.letterSpacing = `${opts.spacing}px`;
  ctx.fillText(str, x, y);
  const width = ctx.measureText(str).width;
  if (opts.spacing) ctx.letterSpacing = '0px';
  return width;
}

/** A labelled horizontal bar, value in [0, 1]; `ghost` shows a second (e.g. upgraded) value. */
export function statBar(ctx, label, value, x, y, w, color, ghost = null) {
  text(ctx, label, x, y + 9, { size: 11, color: UI.dim, weight: 700, spacing: 1 });
  const bx = x + 76, bw = w - 76;
  box(ctx, 'rgba(255,255,255,0.08)', bx, y + 2, bw, 8);
  if (ghost !== null && ghost > value) {
    box(ctx, 'rgba(255,255,255,0.25)', bx, y + 2, bw * Math.min(1, ghost), 8);
  }
  box(ctx, color, bx, y + 2, bw * Math.min(1, value), 8);
  for (let k = 1; k < 10; k++) {
    box(ctx, 'rgba(0,0,0,0.35)', bx + (bw * k) / 10, y + 2, 1, 8);
  }
}

export function chip(ctx, label, x, y, color, opts = {}) {
  ctx.font = `700 ${opts.size ?? 11}px ${FONT}`;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = color;
  roundedPath(ctx, x, y, w, (opts.size ?? 11) + 9, 4);
  ctx.fill();
  text(ctx, label, x + 7, y + (opts.size ?? 11) + 3, { size: opts.size ?? 11, color: opts.ink ?? '#101218', weight: 800 });
  return w;
}

/** Buttons record their rectangles here each frame so mouse clicks can find them. */
export const hitRegions = [];

export function button(ctx, label, x, y, w, h, opts = {}) {
  if (opts.invisible) {
    if (opts.action) hitRegions.push({ x, y, w, h, action: opts.action });
    return;
  }
  const active = opts.active;
  panel(ctx, x, y, w, h, { fill: active ? UI.accent : 'rgba(20,24,36,0.9)', edge: active ? '#ffb08a' : UI.panelEdge, r: 6 });
  text(ctx, label, x + w / 2, y + h / 2 + 5, { size: opts.size ?? 15, align: 'center', weight: 800, color: active ? '#140a05' : UI.text, spacing: 1 });
  if (opts.sub) text(ctx, opts.sub, x + w / 2, y + h - 8, { size: 10, align: 'center', color: active ? '#3a1a0a' : UI.dim });
  if (opts.action) hitRegions.push({ x, y, w, h, action: opts.action, layoutScale: opts.layoutScale });
}

export function clearHitRegions() {
  hitRegions.length = 0;
}

/** A filled polyline graph inside a rectangle; values are scaled by `max`. */
export function lineGraph(ctx, values, x, y, w, h, max, color, opts = {}) {
  if (!values || values.length < 2) return;
  ctx.beginPath();
  const n = opts.count ?? values.length;
  for (let i = 0; i < n; i++) {
    const v = values[i] ?? 0;
    const px = x + (i / (n - 1)) * w, py = y + h - Math.min(1, v / max) * h;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  pen(ctx, color, opts.width ?? 1.6);
  ctx.stroke();
  if (opts.fill) {
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = opts.fill;
    ctx.fill();
  }
}
