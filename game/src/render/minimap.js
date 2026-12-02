// Circuit map: track outline fitted to a box with sectors, corner numbers and every car as a dot.

import { disc, line, pen } from '../core/paint.js';
import { clamp } from '../core/mathUtil.js';

/** Transform from world to a w x h box (keeps aspect, centred). */
export function mapTransform(track, x, y, w, h, pad = 10) {
  const b = track.bounds;
  const k = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxY - b.minY));
  const ox = x + w / 2 - ((b.minX + b.maxX) / 2) * k, oy = y + h / 2 - ((b.minY + b.maxY) / 2) * k;
  return { k, ox, oy, px: (wx) => ox + wx * k, py: (wy) => oy + wy * k };
}

/** Draw the track outline into a box; returns the transform for placing markers. */
export function drawTrackOutline(ctx, track, x, y, w, h, opts = {}) {
  const m = mapTransform(track, x, y, w, h, opts.pad ?? 10);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= track.count; i += 2) {
    const j = i % track.count;
    const px = m.px(track.xs[j]), py = m.py(track.ys[j]);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  pen(ctx, opts.casing ?? 'rgba(0,0,0,0.6)', (opts.width ?? 4) + 3);
  ctx.stroke();
  pen(ctx, opts.color ?? '#e9e6df', opts.width ?? 4);
  ctx.stroke();
  if (opts.sectors) {
    const colours = ['#ff5a1f', '#ffc23d', '#3fb6ff'];
    for (let s = 0; s < track.sectorStarts.length; s++) {
      const a = track.sectorStarts[s], b = track.sectorStarts[s + 1] ?? track.count;
      ctx.beginPath();
      for (let i = a; i <= b; i += 2) {
        const j = i % track.count;
        if (i === a) ctx.moveTo(m.px(track.xs[j]), m.py(track.ys[j])); else ctx.lineTo(m.px(track.xs[j]), m.py(track.ys[j]));
      }
      ctx.strokeStyle = colours[s % 3];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1.5, (opts.width ?? 4) - 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // start/finish tick
  const nx = track.nx[0], ny = track.ny[0];
  const sx = m.px(track.xs[0]), sy = m.py(track.ys[0]);
  pen(ctx, '#ffffff', 3);
  line(ctx, sx - nx * 7, sy - ny * 7, sx + nx * 7, sy + ny * 7);
  pen(ctx, '#111', 1.5);
  ctx.setLineDash([2, 2]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (opts.corners) {
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // each badge goes outside its bend if that is clear of the box edge and the other badges, else further out or inside
    const placed = [];
    for (const c of track.corners) {
      const i = c.apex;
      const spots = [[-c.dir, 16], [-c.dir, 26], [c.dir, 16], [c.dir, 26]].map(([side, d]) => {
        const off = (side * d) / m.k;
        return [clamp(m.px(track.xs[i] + track.nx[i] * off), x + 7, x + w - 7), clamp(m.py(track.ys[i] + track.ny[i] * off), y + 7, y + h - 7)];
      });
      const [cx, cy] = spots.find(([sx, sy]) => placed.every(([px, py]) => Math.hypot(px - sx, py - sy) > 14)) ?? spots[0];
      placed.push([cx, cy]);
      disc(ctx, 'rgba(0,0,0,0.55)', cx, cy, 6.5);
      ctx.fillStyle = '#cfd6e4';
      ctx.fillText(String(c.number), cx, cy + 0.5);
    }
  }
  return m;
}

/** Car dots on a drawn outline. */
export function drawMapCars(ctx, m, race, time) {
  race.cars.forEach((car, i) => {
    const d = race.drivers[i];
    const x = m.px(car.x), y = m.py(car.y);
    if (d.isPlayer) {
      const pulse = 7 + Math.sin(time * 6) * 2;
      pen(ctx, 'rgba(255, 210, 60, 0.9)', 2);
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    disc(ctx, '#0b0d12', x, y, d.isPlayer ? 5.5 : 4.5);
    disc(ctx, d.color, x, y, d.isPlayer ? 4 : 3.2);
  });
}
