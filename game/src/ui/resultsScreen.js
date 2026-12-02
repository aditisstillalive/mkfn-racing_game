// Results: classification, lap chart of positions, speed trace and the payout.

import { UI, KMH } from '../config.js';
import { formatTime, formatGap } from '../core/mathUtil.js';
import { panel, text, button, chip, lineGraph } from './widgets.js';
import { box, disc, pen, roundedPath } from '../core/paint.js';

export function drawResults(ctx, W, H, app, time) {
  const race = app.race;
  const results = race.results;
  if (!results) return;
  const me = results.find((r) => r.isPlayer);
  box(ctx, 'rgba(6, 8, 14, 0.55)', 0, 0, W, H);
  const trial = results.length === 1;

  // headline
  const pop = Math.min(1, (time - (app.resultsAt ?? 0)) * 3);
  const headline = trial ? formatTime(me.bestLap) : `P${me.position}`;
  text(ctx, headline, 40, 110, { size: (trial ? 64 : 96) * (0.8 + 0.2 * pop), weight: 900, color: me.position === 1 ? UI.accent2 : UI.text, mono: trial });
  text(ctx, trial ? 'TIME TRIAL' : me.position === 1 ? 'VICTORY' : me.position <= 3 ? 'PODIUM' : 'CLASSIFIED', 40, 146, { size: 22, weight: 900, spacing: 4, color: UI.accent });
  text(ctx, `${race.track.def.name.toUpperCase()} · ${race.laps} LAPS · ${trial ? 'BEST LAP ABOVE' : `${race.cars.length} STARTERS`}`, 40, 172, { size: 13, weight: 700, color: UI.dim, spacing: 1 });
  let cx = 40;
  if (!trial) {
    cx += chip(ctx, `+${me.points} PTS`, cx, 186, UI.good, { size: 14 }) + 8;
    cx += chip(ctx, `+${me.prize.toLocaleString('en-US')} CR`, cx, 186, UI.accent2, { size: 14 }) + 8;
  }
  if (race.overallBestBy === race.playerIndex && !trial) chip(ctx, 'FASTEST LAP', cx, 186, UI.best, { size: 14, ink: '#fff' });

  // classification
  const tx = 40, ty = 230, tw = 640;
  panel(ctx, tx, ty, tw, 44 + results.length * 38, { accent: UI.accent });
  const cols = [['POS', 14], ['DRIVER', 60], ['CAR', 220], ['TIME / GAP', 340], ['BEST LAP', 444], ['PTS', 556], ['CR', 626]];
  cols.forEach(([label, x]) => text(ctx, label, tx + x, ty + 28, { size: 10, weight: 800, color: UI.dim, spacing: 1, align: label === 'CR' ? 'right' : label === 'PTS' ? 'center' : 'left' }));
  const bestOverall = Math.min(...results.map((r) => r.bestLap));
  results.forEach((r, i) => {
    const y = ty + 38 + i * 38;
    if (r.isPlayer || i % 2 === 0) box(ctx, r.isPlayer ? 'rgba(255,90,31,0.85)' : 'rgba(255,255,255,0.04)', tx + 6, y, tw - 12, 34);
    const ink = r.isPlayer ? '#140a05' : UI.text;
    text(ctx, String(r.position), tx + 26, y + 23, { size: 16, weight: 900, align: 'center', color: i < 3 && !r.isPlayer ? ['#ffc23d', '#c9d3df', '#cd7f4a'][i] : ink });
    box(ctx, r.color, tx + 50, y + 7, 4, 20);
    text(ctx, r.name, tx + 60, y + 23, { size: 14, weight: 800, color: ink });
    text(ctx, r.car, tx + 220, y + 23, { size: 12, color: r.isPlayer ? '#3a1a0a' : UI.dim, weight: 700 });
    const tg = r.time === null ? `+${r.lapsDown} LAP` : i === 0 ? formatTime(r.time) : formatGap(r.gap);
    text(ctx, tg, tx + 340, y + 23, { size: 13, mono: true, weight: 700, color: ink });
    const fastest = r.bestLap === bestOverall && !trial;
    if (fastest) {
      ctx.fillStyle = UI.best;
      roundedPath(ctx, tx + 438, y + 6, 84, 23, 4);
      ctx.fill();
    }
    text(ctx, formatTime(r.bestLap), tx + 444, y + 23, { size: 13, mono: true, weight: 700, color: fastest ? '#fff' : ink });
    text(ctx, trial ? '—' : String(r.points), tx + 556, y + 23, { size: 13, weight: 900, color: ink, align: 'center' });
    text(ctx, trial ? '—' : r.prize.toLocaleString('en-US'), tx + 626, y + 23, { size: 12, weight: 700, align: 'right', color: ink, mono: true });
  });

  const lx = 700, ly = 40, lw = W - lx - 30, lh = 330;
  if (trial) drawLapTimes(ctx, me, race.drivers[me.index].timing.lapTimes, lx, ly, lw, lh);
  else drawLapChart(ctx, race, results, lx, ly, lw, lh);
  drawSpeedTrace(ctx, race, lx, ly + lh + 16, lw, 250);

  button(ctx, 'CONTINUE ▶', W - 300, H - 66, 270, 48, { action: 'continue', active: true, size: 17 });
  button(ctx, trial ? 'GO AGAIN' : 'RACE AGAIN', W - 470, H - 66, 160, 48, { action: 'retry' });
}

/** Time trial: every lap as a bar, the best in purple. */
function drawLapTimes(ctx, me, laps, x, y, w, h) {
  panel(ctx, x, y, w, h, { accent: UI.cool });
  text(ctx, 'LAP TIMES', x + 16, y + 28, { size: 13, weight: 900, spacing: 2, color: UI.cool });
  const slowest = Math.max(...laps);
  laps.forEach((t, i) => {
    const ry = y + 50 + i * 34, best = t === me.bestLap;
    text(ctx, `L${i + 1}`, x + 16, ry + 18, { size: 12, weight: 800, color: UI.dim });
    box(ctx, best ? UI.best : 'rgba(244,241,234,0.22)', x + 56, ry + 6, (w - 190) * (t / slowest), 16);
    text(ctx, `${formatTime(t)}${best ? '' : `  +${(t - me.bestLap).toFixed(3)}`}`, x + w - 16, ry + 19, { size: 12, mono: true, weight: 700, align: 'right', color: best ? UI.best : UI.text });
  });
}

/** Every driver's position at the end of each lap. */
function drawLapChart(ctx, race, results, lx, ly, lw, lh) {
  panel(ctx, lx, ly, lw, lh, { accent: UI.cool });
  text(ctx, 'LAP CHART', lx + 16, ly + 28, { size: 13, weight: 900, spacing: 2, color: UI.cool });
  text(ctx, 'position at the end of each lap', lx + lw - 16, ly + 28, { size: 11, color: UI.dim, align: 'right' });
  const gx = lx + 40, gy = ly + 50, gw = lw - 70, gh = lh - 80;
  const n = results.length, laps = race.laps;
  for (let p = 0; p < n; p++) {
    const y = gy + (p / (n - 1)) * gh;
    box(ctx, 'rgba(255,255,255,0.06)', gx, y, gw, 1);
    text(ctx, `P${p + 1}`, gx - 10, y + 4, { size: 10, color: UI.dim, align: 'right', weight: 700 });
  }
  for (let l = 0; l <= laps; l++) text(ctx, l === 0 ? 'GRID' : `L${l}`, gx + (l / laps) * gw, gy + gh + 18, { size: 10, color: UI.dim, align: 'center', weight: 700 });
  results.forEach((r) => {
    const grid = race.gridOrder ? race.gridOrder.indexOf(r.index) + 1 : r.index + 1;
    const series = [grid, ...r.positionsByLap];
    pen(ctx, r.color, r.isPlayer ? 4 : 2);
    ctx.beginPath();
    series.forEach((p, l) => {
      const x = gx + (l / laps) * gw, y = gy + ((p - 1) / (n - 1)) * gh;
      if (l === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    const last = series[series.length - 1];
    disc(ctx, r.color, gx + ((series.length - 1) / laps) * gw, gy + ((last - 1) / (n - 1)) * gh, r.isPlayer ? 6 : 4);
  });

}

/** Your speed by lap distance: the best lap in purple over the other laps, with turn numbers. */
function drawSpeedTrace(ctx, race, lx, sy, lw, sh) {
  panel(ctx, lx, sy, lw, sh, { accent: UI.best });
  const tel = race.telemetry;
  text(ctx, 'SPEED TRACE', lx + 16, sy + 28, { size: 13, weight: 900, spacing: 2, color: UI.best });
  text(ctx, `best ${formatTime(tel.bestTime)} · top ${Math.round(tel.topSpeed * KMH)} km/h`, lx + lw - 16, sy + 28, { size: 11, color: UI.dim, align: 'right', mono: true });
  const pgx = lx + 40, pgy = sy + 44, pgw = lw - 60, pgh = sh - 80;
  const maxKmh = Math.ceil((race.player.stats.topSpeed * 1.1 * KMH) / 100) * 100;
  const max = maxKmh / KMH;
  for (let k = 0; k <= 4; k++) {
    const y = pgy + (k / 4) * pgh;
    box(ctx, 'rgba(255,255,255,0.06)', pgx, y, pgw, 1);
    text(ctx, String(((4 - k) / 4) * maxKmh), pgx - 6, y + 4, { size: 9, color: UI.dim, align: 'right' });
  }
  tel.raceTrace.forEach((trace, k) => {
    if (trace !== tel.best) lineGraph(ctx, trace, pgx, pgy, pgw, pgh, max, `rgba(244,241,234,${0.25 + k * 0.1})`, { width: 1.2 });
  });
  if (tel.best) lineGraph(ctx, tel.best, pgx, pgy, pgw, pgh, max, UI.best, { width: 2.4, fill: 'rgba(180,108,255,0.12)' });
  let lastLabel = -99;
  for (const c of race.track.corners) {
    const x = pgx + pgw * (race.track.s[c.apex] / race.track.length);
    if (x - lastLabel < 22) continue; // skip a label that would collide with the previous one
    lastLabel = x;
    text(ctx, `T${c.number}`, x, pgy + pgh + 16, { size: 9, align: 'center', color: UI.dim, weight: 700 });
  }
}
