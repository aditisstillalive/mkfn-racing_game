// The in-race heads-up display, kept to the frame edges so the road stays clear: timing tower with live
// gaps (left), position / lap / race clock and sector splits (top centre), circuit map (top right),
// speedometer with gear, revs and boost tank (bottom right), live telemetry with speed trace, pedal
// history and G circle (bottom left), start lights and race messages.

import { UI, KMH, SECTORS, START_LIGHTS } from '../config.js';
import { formatTime, formatGap, clamp } from '../core/mathUtil.js';
import { liveGaps } from '../race/raceDirector.js';
import { TELEMETRY_HISTORY } from '../race/telemetry.js';
import { panel, text, chip, lineGraph, roundRectPath } from '../ui/widgets.js';
import { drawTrackOutline, drawMapCars } from './minimap.js';
import { nextCorner } from '../race/cornerAdvisor.js';

/** Draw the whole HUD in layout space W x H. */
export function drawHud(ctx, race, W, H, time) {
  drawTimingTower(ctx, race, 16, 16);
  drawLapBox(ctx, race, W / 2, 14);
  drawMap(ctx, race, W - 276, 16, 260, 196, time);
  drawCornerAdvisor(ctx, race, W - 276, 220, 260, 98, time);
  drawSpeedo(ctx, race, W - 150, H - 128);
  drawTelemetry(ctx, race, 16, H - 176, 400, 160);
  if (race.phase === 'countdown') drawStartLights(ctx, race, W / 2, 150);
  drawMessages(ctx, race, W / 2, H * 0.3);
}

function drawTimingTower(ctx, race, x, y) {
  const rows = race.order.length;
  const rowH = 27;
  const w = 238;
  panel(ctx, x, y, w, 40 + rows * rowH + 34, { accent: UI.accent });
  text(ctx, race.track.def.name.toUpperCase(), x + 12, y + 24, { size: 13, weight: 800, spacing: 1.5 });
  text(ctx, 'GAP', x + w - 12, y + 24, { size: 10, align: 'right', color: UI.dim, weight: 700 });
  const gaps = liveGaps(race);
  gaps.forEach((g, pos) => {
    const d = race.drivers[g.i];
    const ry = y + 36 + pos * rowH;
    if (d.isPlayer) {
      ctx.fillStyle = 'rgba(255, 90, 31, 0.85)';
      ctx.fillRect(x + 4, ry, w - 8, rowH - 3);
    } else if (pos % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(x + 4, ry, w - 8, rowH - 3);
    }
    ctx.fillStyle = d.isPlayer ? '#140a05' : '#f4f1ea';
    ctx.fillRect(x + 8, ry + 3, 22, rowH - 9);
    text(ctx, String(pos + 1), x + 19, ry + 17, { size: 13, weight: 900, align: 'center', color: d.isPlayer ? '#ffd23d' : '#101218' });
    ctx.fillStyle = d.color;
    ctx.fillRect(x + 36, ry + 3, 4, rowH - 9);
    text(ctx, d.short, x + 47, ry + 17, { size: 13, weight: 800, color: d.isPlayer ? '#140a05' : UI.text, spacing: 1 });
    text(ctx, race.cars[g.i].stats.name.split(' ')[0].toUpperCase(), x + 92, ry + 16, { size: 9, weight: 700, color: d.isPlayer ? '#3a1a0a' : UI.dim });
    let label;
    const t = d.timing;
    if (t.finished) label = pos === 0 ? 'FLAG' : formatGap(g.gap);
    else if (pos === 0) label = race.started ? `LAP ${Math.min(race.laps, t.lapsDone + 1)}` : 'POLE';
    else if (g.laps > 0) label = `+${g.laps} LAP`;
    else label = race.started ? formatGap(g.gap) : '';
    text(ctx, label, x + w - 12, ry + 17, { size: 12, align: 'right', mono: true, weight: 700, color: d.isPlayer ? '#140a05' : UI.text });
    if (t.finished) {
      for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) {
        ctx.fillStyle = (c + r) % 2 ? '#111' : '#fff';
        ctx.fillRect(x + 150 + c * 5, ry + 7 + r * 5, 5, 5);
      }
    }
  });
  const fy = y + 40 + rows * rowH;
  ctx.fillStyle = 'rgba(180, 108, 255, 0.25)';
  ctx.fillRect(x + 4, fy, w - 8, 26);
  text(ctx, 'FASTEST LAP', x + 12, fy + 17, { size: 10, weight: 800, color: '#d9b8ff', spacing: 1 });
  const fl = race.overallBestBy >= 0 ? `${race.drivers[race.overallBestBy].short} ${formatTime(race.overallBest)}` : '—';
  text(ctx, fl, x + w - 12, fy + 17, { size: 12, align: 'right', mono: true, weight: 700 });
}

function drawLapBox(ctx, race, cx, y) {
  const player = race.drivers[race.playerIndex];
  const t = player.timing;
  const w = 470, x = cx - w / 2;
  panel(ctx, x, y, w, 74, { accent: UI.accent2 });
  const pos = race.order.indexOf(race.playerIndex) + 1;
  text(ctx, `P${pos}`, x + 18, y + 52, { size: 44, weight: 900, color: UI.accent2 });
  text(ctx, `/${race.cars.length}`, x + 18 + (pos >= 10 ? 90 : 64), y + 52, { size: 18, weight: 800, color: UI.dim });
  ctx.fillStyle = UI.panelEdge;
  ctx.fillRect(x + 110, y + 12, 1, 50);
  text(ctx, 'LAP', x + 128, y + 26, { size: 11, weight: 800, color: UI.dim, spacing: 2 });
  const lap = Math.min(race.laps, t.lapsDone + 1);
  text(ctx, `${t.finished ? race.laps : lap}`, x + 128, y + 62, { size: 36, weight: 900 });
  text(ctx, `/${race.laps}`, x + 128 + (lap >= 10 ? 44 : 24), y + 62, { size: 18, weight: 800, color: UI.dim });
  ctx.fillRect(x + 200, y + 12, 1, 50);
  text(ctx, 'RACE', x + 216, y + 26, { size: 11, weight: 800, color: UI.dim, spacing: 2 });
  text(ctx, formatTime(t.finished ? t.finishTime : race.time), x + 216, y + 54, { size: 24, weight: 800, mono: true });
  text(ctx, `LAST ${formatTime(t.lastLap)}`, x + w - 14, y + 26, { size: 11, align: 'right', mono: true, color: UI.dim, weight: 700 });
  text(ctx, `BEST ${formatTime(t.bestLap)}`, x + w - 14, y + 44, { size: 11, align: 'right', mono: true, color: Number.isFinite(t.bestLap) && t.bestLap <= race.overallBest ? UI.best : UI.text, weight: 700 });
  text(ctx, `THIS ${formatTime(race.started && !t.finished ? race.time - t.lapStart : 0)}`, x + w - 14, y + 62, { size: 11, align: 'right', mono: true, color: UI.text, weight: 700 });

  // sector chips
  const sw = 92;
  const sx = cx - (SECTORS * (sw + 6)) / 2;
  for (let s = 0; s < SECTORS; s++) {
    const cur = t.sectorTimes[s], last = t.lastSectors[s];
    const time = cur ?? (s < t.sector ? cur : last);
    let color = 'rgba(20,24,36,0.85)';
    let ink = UI.text;
    if (cur !== undefined) {
      const overallBest = Math.min(...race.drivers.map((d) => d.timing.bestSectors[s]));
      if (cur <= overallBest + 1e-6) { color = UI.best; ink = '#fff'; }
      else if (cur <= t.bestSectors[s] + 1e-6) { color = UI.good; ink = '#062312'; }
      else { color = UI.accent2; ink = '#241a00'; }
    }
    const bx = sx + s * (sw + 6), by = y + 80;
    ctx.fillStyle = color;
    roundRectPath(ctx, bx, by, sw, 22, 4);
    ctx.fill();
    const active = s === t.sector && race.started && !t.finished;
    text(ctx, `S${s + 1}`, bx + 8, by + 15, { size: 11, weight: 900, color: ink });
    text(ctx, time !== undefined ? time.toFixed(2) : active ? '•••' : '--.--', bx + sw - 8, by + 15, { size: 11, mono: true, align: 'right', weight: 700, color: ink });
  }
}

function drawMap(ctx, race, x, y, w, h, time) {
  panel(ctx, x, y, w, h);
  const m = drawTrackOutline(ctx, race.track, x + 4, y + 14, w - 8, h - 22, { width: 5, sectors: true });
  drawMapCars(ctx, m, race, time);
  text(ctx, `${(race.track.length / 1000).toFixed(2)} KM · ${race.track.corners.length} TURNS`, x + 10, y + 16, { size: 10, weight: 800, color: UI.dim, spacing: 1 });
  text(ctx, race.track.def.surface.toUpperCase(), x + w - 10, y + 16, { size: 10, weight: 800, color: UI.dim, align: 'right', spacing: 1 });
}

/** NEXT TURN: corner number, kind and direction, distance, target speed, braking-point bar. */
function drawCornerAdvisor(ctx, race, x, y, w, h, time) {
  const info = nextCorner(race, race.player);
  if (!info) return;
  const speed = Math.abs(race.player.u);
  panel(ctx, x, y, w, h, { accent: info.brakeNow ? UI.bad : UI.accent2 });
  text(ctx, 'NEXT TURN', x + 12, y + 22, { size: 10, weight: 800, color: UI.dim, spacing: 2 });
  text(ctx, `T${info.corner.number}`, x + 12, y + 56, { size: 30, weight: 900 });
  // direction arrow
  const ax = x + 92, ay = y + 44, d = info.corner.dir;
  ctx.strokeStyle = UI.accent2;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay + 12);
  ctx.lineTo(ax, ay - 2);
  ctx.quadraticCurveTo(ax, ay - 10, ax + d * 10, ay - 10);
  ctx.stroke();
  ctx.fillStyle = UI.accent2;
  ctx.beginPath();
  ctx.moveTo(ax + d * 16, ay - 10);
  ctx.lineTo(ax + d * 8, ay - 16);
  ctx.lineTo(ax + d * 8, ay - 4);
  ctx.fill();
  text(ctx, `${info.severity} ${info.direction}`, x + 112, y + 22, { size: 11, weight: 800, color: UI.text, spacing: 1 });
  text(ctx, `${Math.round(info.distance)} m`, x + 112, y + 44, { size: 16, weight: 900, mono: true });
  text(ctx, `${Math.round(info.target * KMH)} km/h`, x + w - 12, y + 44, { size: 13, weight: 800, align: 'right', color: info.brakeNow ? UI.bad : UI.good, mono: true });
  // bar: braking point vs distance to the turn
  const bx = x + 12, by = y + 66, bw = w - 24;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(bx, by, bw, 8);
  const range = 220;
  const dist = Math.min(range, info.distance), brakeAt = Math.min(range, info.brakingDistance + 12);
  ctx.fillStyle = 'rgba(255,77,94,0.45)';
  ctx.fillRect(bx, by, (bw * brakeAt) / range, 8);
  ctx.fillStyle = '#fff';
  ctx.fillRect(bx + (bw * dist) / range - 1.5, by - 3, 3, 14);
  if (info.brakeNow && Math.sin(time * 18) > -0.3) chip(ctx, 'BRAKE', x + w - 66, y + 8, UI.bad, { size: 11, ink: '#fff' });
  else if (speed < info.target - 4 && info.distance < 120) text(ctx, 'FLAT OUT', x + w - 12, y + 22, { size: 10, weight: 800, align: 'right', color: UI.good });
  text(ctx, '150 · 100 · 50 m boards', x + 12, y + 88, { size: 9, color: UI.dim });
}

function drawSpeedo(ctx, race, cx, cy) {
  const car = race.player;
  const speed = Math.hypot(car.u, car.v) * KMH;
  const top = car.stats.topSpeed * KMH * 1.12;
  const r = 104;
  ctx.fillStyle = UI.panel;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = UI.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  ctx.lineCap = 'butt';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, a0, a1);
  ctx.stroke();
  const f = clamp(speed / top, 0, 1);
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#3fb6ff');
  grad.addColorStop(0.6, '#ffc23d');
  grad.addColorStop(1, '#ff3b3b');
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, a0, a0 + (a1 - a0) * f);
  ctx.stroke();
  for (let k = 0; k <= 12; k++) {
    const a = a0 + ((a1 - a0) * k) / 12;
    ctx.strokeStyle = k % 3 === 0 ? '#f4f1ea' : 'rgba(244,241,234,0.4)';
    ctx.lineWidth = k % 3 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
    ctx.lineTo(cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26));
    ctx.stroke();
    if (k % 3 === 0) text(ctx, String(Math.round((top * k) / 12 / 10) * 10), cx + Math.cos(a) * (r - 40), cy + Math.sin(a) * (r - 40) + 4, { size: 10, align: 'center', color: UI.dim, weight: 700 });
  }
  text(ctx, String(Math.round(speed)), cx, cy + 14, { size: 48, weight: 900, align: 'center', mono: true });
  text(ctx, 'KM/H', cx, cy + 34, { size: 11, weight: 800, align: 'center', color: UI.dim, spacing: 2 });
  // gear + revs from a 6-speed box
  const gear = Math.max(1, Math.min(6, 1 + Math.floor((speed / top) * 6.4)));
  const band = top / 6.4;
  const rev = clamp((speed - (gear - 1) * band) / band, 0, 1) * 0.7 + 0.3 * (car.throttle > 0 ? 1 : 0.4);
  text(ctx, car.u < -0.5 ? 'R' : race.started ? String(gear) : 'N', cx, cy - 24, { size: 26, weight: 900, align: 'center', color: UI.accent2 });
  for (let k = 0; k < 10; k++) {
    ctx.fillStyle = k / 10 < rev ? (k > 7 ? '#ff3b3b' : k > 5 ? UI.accent2 : UI.good) : 'rgba(255,255,255,0.1)';
    ctx.fillRect(cx - 50 + k * 10, cy + 46, 8, 6);
  }
  // boost tank
  const cap = car.stats.boostCap ?? 1;
  text(ctx, 'BOOST', cx - 56, cy + 70, { size: 9, weight: 800, color: UI.dim, spacing: 1 });
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(cx - 6, cy + 63, 56, 7);
  ctx.fillStyle = car.boosting ? '#7fd8ff' : '#3fb6ff';
  ctx.fillRect(cx - 6, cy + 63, (56 * car.boostTank) / Math.max(cap, 0.01), 7);
  text(ctx, 'DAMAGE', cx - 56, cy + 84, { size: 9, weight: 800, color: UI.dim, spacing: 1 });
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(cx - 6, cy + 77, 56, 7);
  ctx.fillStyle = car.damage > 0.5 ? UI.bad : car.damage > 0.2 ? UI.accent2 : UI.good;
  ctx.fillRect(cx - 6, cy + 77, 56 * Math.max(0.03, car.damage), 7);
  if (car.draft > 0.25) chip(ctx, `SLIPSTREAM ${Math.round(car.draft * 100)}%`, cx - 70, cy - 150, UI.cool, { size: 12 });
  if (car.boosting) chip(ctx, 'BOOST', cx + 20, cy - 178, '#7fd8ff', { size: 12 });
}

function drawTelemetry(ctx, race, x, y, w, h) {
  const tel = race.telemetry;
  panel(ctx, x, y, w, h, { accent: UI.cool });
  text(ctx, 'TELEMETRY', x + 12, y + 20, { size: 11, weight: 800, spacing: 2, color: UI.cool });
  text(ctx, `TOP ${Math.round(tel.topSpeed * KMH)} KM/H`, x + w - 112, y + 20, { size: 10, weight: 700, color: UI.dim, align: 'right', mono: true });
  // speed trace by distance: best lap (purple), current lap (white), with a marker where the car is
  const gx = x + 12, gy = y + 28, gw = w - 128, gh = 70;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(gx, gy, gw, gh);
  const max = race.player.stats.topSpeed * 1.15;
  const done = Math.floor(race.player.lapDistance / 10);
  if (tel.best) lineGraph(ctx, tel.best, gx, gy, gw, gh, max, 'rgba(180,108,255,0.9)', { width: 1.4 });
  const cur = tel.current.slice(0, Math.max(2, done));
  lineGraph(ctx, cur, gx, gy, gw * (cur.length - 1) / (tel.bins - 1), gh, max, '#f4f1ea', { width: 1.8, fill: 'rgba(255,255,255,0.06)', count: cur.length });
  const mx = gx + gw * (done / (tel.bins - 1));
  ctx.fillStyle = UI.accent2;
  ctx.fillRect(mx - 1, gy, 2, gh);
  let lastLabel = -99;
  for (const c of race.track.corners) {
    const cxp = gx + gw * (race.track.s[c.apex] / race.track.length);
    if (cxp - lastLabel < 16) continue;
    lastLabel = cxp;
    text(ctx, `T${c.number}`, cxp, gy + gh + 10, { size: 8, align: 'center', color: UI.dim, weight: 700 });
  }
  // pedal history ribbons
  const ry = y + h - 40;
  text(ctx, 'THR', gx, ry + 9, { size: 9, weight: 800, color: UI.good });
  text(ctx, 'BRK', gx, ry + 25, { size: 9, weight: 800, color: UI.bad });
  const rw = gw - 30;
  for (let k = 0; k < TELEMETRY_HISTORY; k += 3) {
    const idx = (tel.head - TELEMETRY_HISTORY + 1 + k + TELEMETRY_HISTORY * 2) % TELEMETRY_HISTORY;
    const px = gx + 30 + (k / TELEMETRY_HISTORY) * rw;
    ctx.fillStyle = `rgba(61,220,132,${0.15 + tel.throttle[idx] * 0.85})`;
    ctx.fillRect(px, ry + 1, rw / (TELEMETRY_HISTORY / 3) + 0.5, 9 * tel.throttle[idx] + 1);
    ctx.fillStyle = `rgba(255,77,94,${0.15 + tel.brake[idx] * 0.85})`;
    ctx.fillRect(px, ry + 17, rw / (TELEMETRY_HISTORY / 3) + 0.5, 9 * tel.brake[idx] + 1);
  }
  // G circle
  const gcx = x + w - 56, gcy = y + 84, gr = 44;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  for (const rr of [gr, gr * 0.5]) {
    ctx.beginPath();
    ctx.arc(gcx, gcy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(gcx - gr, gcy); ctx.lineTo(gcx + gr, gcy);
  ctx.moveTo(gcx, gcy - gr); ctx.lineTo(gcx, gcy + gr);
  ctx.stroke();
  const gxv = clamp(tel.gy / 2, -1, 1) * gr, gyv = clamp(-tel.gx / 2, -1, 1) * gr;
  ctx.fillStyle = UI.accent;
  ctx.beginPath();
  ctx.arc(gcx + gxv, gcy + gyv, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${Math.hypot(tel.gx, tel.gy).toFixed(2)} G`, gcx, gcy + gr + 14, { size: 10, align: 'center', mono: true, weight: 700 });
  const slip = race.player.slip;
  if (slip > 2.4) chip(ctx, `DRIFT ${Math.round(slip * 6)}°`, gcx - 40, y + 8, UI.accent, { size: 10 });
}

function drawStartLights(ctx, race, cx, y) {
  const w = 330, x = cx - w / 2;
  panel(ctx, x, y, w, 76, { fill: 'rgba(8,8,12,0.92)' });
  for (let k = 0; k < START_LIGHTS; k++) {
    const lx = x + 45 + k * 60, on = k < race.lightsOn;
    ctx.fillStyle = '#1a0606';
    ctx.beginPath();
    ctx.arc(lx, y + 38, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = on ? '#ff2626' : '#3a0d0d';
    ctx.beginPath();
    ctx.arc(lx, y + 38, 17, 0, Math.PI * 2);
    ctx.fill();
    if (on) {
      ctx.fillStyle = 'rgba(255, 60, 60, 0.25)';
      ctx.beginPath();
      ctx.arc(lx, y + 38, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  text(ctx, race.lightsOn < START_LIGHTS ? 'HOLD THE BRAKE…' : 'WAIT FOR LIGHTS OUT', cx, y + 96, { size: 14, weight: 800, align: 'center', spacing: 2, color: UI.dim });
}

function drawMessages(ctx, race, cx, y) {
  let row = 0;
  for (const m of race.messages) {
    if (race.clock > m.until) continue;
    const age = race.clock - m.born;
    const pop = Math.min(1, age * 6);
    ctx.globalAlpha = Math.min(1, (m.until - race.clock) * 2);
    text(ctx, m.text, cx, y + row * 46, { size: 26 + (1 - pop) * 14, weight: 900, align: 'center', color: m.color, spacing: 3 });
    ctx.globalAlpha = 1;
    row++;
  }
}
