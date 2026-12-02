// Circuit and car selection: six circuit cards drawn from the real track geometry (sectors, numbered
// turns, length, surface grip, your record) and five car classes with their silhouettes and stat bars.

import { UI, KMH } from '../config.js';
import { TRACKS } from '../data/tracks.js';
import { CAR_CLASSES } from '../data/cars.js';
import { PLAYER_LIVERY } from '../data/drivers.js';
import { getCircuit, idealLapTime } from '../race/raceSetup.js';
import { formatTime } from '../core/mathUtil.js';
import { panel, text, button, chip, statBar } from './widgets.js';
import { drawTrackOutline } from '../render/minimap.js';
import { drawCarIcon } from '../render/carSprites.js';

/** The stock class with the quickest theoretical lap on a circuit. */
export function fastestClassOn(trackId) {
  return CAR_CLASSES.reduce((best, c) => (idealLapTime(trackId, c.id) < idealLapTime(trackId, best.id) ? c : best));
}

/** Normalised class ratings for bars (0..1). */
export function carRatings(c) {
  return [
    ['SPEED', (c.topSpeed - 50) / 40, UI.accent],
    ['ACCEL', (c.accel - 7) / 5.5, UI.accent2],
    ['GRIP', (c.grip - 0.75) / 0.55, UI.good],
    ['BRAKES', (c.brake - 10) / 9, UI.cool],
    ['DRIFT', c.drift, UI.best],
    ['OFF-ROAD', c.offroad, '#d9a066'],
  ];
}

export function drawSelect(ctx, W, H, app, time) {
  ctx.fillStyle = '#0b0e16';
  ctx.fillRect(0, 0, W, H);
  drawBackdropGrid(ctx, W, H);
  const title = app.mode === 'trial' ? 'TIME TRIAL' : app.mode === 'cup' ? 'CHAMPIONSHIP' : 'QUICK RACE';
  text(ctx, title, 24, 46, { size: 30, weight: 900, spacing: 3 });
  let cx = 300;
  for (const label of [`${TRACKS.length} CIRCUITS`, `${CAR_CLASSES.length} CAR CLASSES`, '8-CAR GRID', `${app.laps} LAPS`]) cx += chip(ctx, label, cx, 24, UI.accent2) + 8;
  text(ctx, '←→ circuit · ↑↓ car · ENTER race · ESC back', W - 24, 44, { size: 13, color: UI.dim, align: 'right' });

  // circuit cards: 3 x 2
  const cw = 246, ch = 320, gx = 20, gy = 70;
  TRACKS.forEach((def, i) => {
    const x = gx + (i % 3) * (cw + 10), y = gy + Math.floor(i / 3) * (ch + 10);
    const selected = i === app.trackIndex;
    panel(ctx, x, y, cw, ch, { fill: selected ? 'rgba(255,90,31,0.16)' : 'rgba(16,20,30,0.92)', edge: selected ? UI.accent : UI.panelEdge, accent: selected ? UI.accent : null });
    const { track } = getCircuit(def.id);
    ctx.fillStyle = def.palette.ground;
    ctx.fillRect(x + 8, y + 52, cw - 16, 132);
    drawTrackOutline(ctx, track, x + 8, y + 52, cw - 16, 132, { width: 5, color: def.night ?'#7ef9ff' : '#f4f1ea', sectors: true, corners: true, pad: 16 });
    text(ctx, def.name.toUpperCase(), x + 12, y + 26, { size: 16, weight: 900, spacing: 1 });
    text(ctx, def.region, x + 12, y + 44, { size: 12, color: UI.dim });
    const rows = [
      ['LENGTH', `${(track.length / 1000).toFixed(2)} km`],
      ['TURNS', String(track.corners.length)],
      ['SURFACE', def.surface],
      ['GRIP', `${Math.round(def.grip * 100)}%`],
      ['RECORD', formatTime(app.career.records[def.id] ?? 0)],
      ['FASTEST CLASS', fastestClassOn(def.id).name],
    ];
    rows.forEach(([k, v], r) => {
      text(ctx, k, x + 12, y + 204 + r * 19, { size: 11, color: UI.dim, weight: 700, spacing: 1 });
      text(ctx, v, x + cw - 12, y + 204 + r * 19, { size: 12, weight: 800, align: 'right', mono: k === 'RECORD', color: k === 'FASTEST CLASS' ? UI.accent2 : UI.text });
    });
    if (def.night) chip(ctx, 'NIGHT', x + cw - 62, y + 10, '#7ef9ff', { size: 10 });
    button(ctx, '', x, y, cw, ch, { action: `track:${i}`, invisible: true });
  });

  // car classes
  const kx = 790, kw = W - kx - 20, kh = 124;
  CAR_CLASSES.forEach((c, i) => {
    const y = 70 + i * (kh + 6);
    const selected = i === app.carIndex;
    panel(ctx, kx, y, kw, kh, { fill: selected ? 'rgba(255,90,31,0.16)' : 'rgba(16,20,30,0.92)', edge: selected ? UI.accent : UI.panelEdge });
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(kx + 8, y + 8, 150, kh - 16);
    const bob = selected ? Math.sin(time * 3) * 2 : 0;
    drawCarIcon(ctx, c, selected ? PLAYER_LIVERY : { color: '#b8bfcc', trim: '#30343e', number: i + 1 }, kx + 83, y + kh / 2 + bob, 120, -Math.PI / 2 + Math.PI / 2);
    text(ctx, c.name.toUpperCase(), kx + 172, y + 24, { size: 16, weight: 900, spacing: 1 });
    const home = TRACKS.filter((t) => fastestClassOn(t.id).id === c.id).map((t) => t.name.split(' ')[0]);
    text(ctx, `${c.kind} · ${Math.round(c.topSpeed * KMH)} km/h · ${home.length ? `best on ${home.slice(0, 2).join(', ')}${home.length > 2 ? ` +${home.length - 2}` : ''}` : 'all-rounder'}`, kx + 172, y + 41, { size: 11, color: UI.dim });
    const ratings = carRatings(c);
    ratings.forEach(([label, v, color], r) => {
      const col = r % 2, row = Math.floor(r / 2);
      statBar(ctx, label, Math.max(0.05, v), kx + 172 + col * 150, y + 52 + row * 22, 140, color);
    });
    button(ctx, '', kx, y, kw, kh, { action: `car:${i}`, invisible: true });
  });

  button(ctx, app.mode === 'trial' ? 'START TRIAL ▶' : 'TO THE GRID ▶', W - 300, H - 70, 280, 52, { active: true, action: 'start', size: 18 });
  button(ctx, '◀ BACK', 20, H - 70, 140, 52, { action: 'back' });
  const def = TRACKS[app.trackIndex], car = CAR_CLASSES[app.carIndex];
  text(ctx, `${def.name} · ${car.name} — ${car.blurb}`, 180, H - 38, { size: 14, weight: 700, color: UI.text });
}

export function drawBackdropGrid(ctx, W, H) {
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}
