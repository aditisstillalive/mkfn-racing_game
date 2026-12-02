// Garage and championship: the car on its turntable with live stat bars (stock vs upgraded), six upgrade
// lines of five tiers bought with prize money, the three-cup ladder with each cup's circuits, and the
// current driver standings.

import { UI } from '../config.js';
import { CUPS, UPGRADES, UPGRADE_TIERS } from '../data/career.js';
import { CAR_CLASSES, carClassById } from '../data/cars.js';
import { PLAYER_LIVERY, RIVALS } from '../data/drivers.js';
import { trackById } from '../data/tracks.js';
import { effectiveStats, getCircuit } from '../race/raceSetup.js';
import { nextUpgradeCost, standingsTable } from '../career/careerStore.js';
import { panel, text, button, chip, statBar, roundRectPath } from './widgets.js';
import { carRatings, drawBackdropGrid } from './selectScreen.js';
import { drawCarIcon } from '../render/carSprites.js';
import { drawTrackOutline } from '../render/minimap.js';

export function drawGarage(ctx, W, H, app, time) {
  const c = app.career;
  ctx.fillStyle = '#0b0e16';
  ctx.fillRect(0, 0, W, H);
  drawBackdropGrid(ctx, W, H);
  text(ctx, 'GARAGE & CHAMPIONSHIP', 24, 46, { size: 26, weight: 900, spacing: 3 });
  let cx = 440;
  cx += chip(ctx, `${c.credits.toLocaleString('en-US')} CR`, cx, 24, UI.accent2, { size: 13 }) + 8;
  const owned = UPGRADES.reduce((s, u) => s + (c.upgrades[u.id] ?? 0), 0);
  cx += chip(ctx, `${owned}/${UPGRADES.length * UPGRADE_TIERS} UPGRADES`, cx, 24, UI.good, { size: 13 }) + 8;
  cx += chip(ctx, `${c.wins} WINS · ${c.podiums} PODIUMS · ${c.races} RACES`, cx, 24, UI.cool, { size: 13 }) + 8;

  // turntable + stats
  const base = carClassById(c.carId);
  const up = effectiveStats(c.carId, c.upgrades);
  panel(ctx, 20, 70, 380, 640, { accent: UI.accent });
  text(ctx, base.name.toUpperCase(), 38, 102, { size: 20, weight: 900, spacing: 1 });
  text(ctx, `${base.kind} · #${PLAYER_LIVERY.number}`, 38, 122, { size: 12, color: UI.dim });
  const tx = 210, ty = 270;
  for (let r = 120; r > 40; r -= 20) {
    ctx.strokeStyle = `rgba(255,90,31,${0.05 + (120 - r) / 900})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(tx, ty, r * 1.3, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawCarIcon(ctx, up, PLAYER_LIVERY, tx, ty, 190, time * 0.5);
  const stock = carRatings(base), tuned = carRatings(up);
  stock.forEach(([label, v, color], r) => statBar(ctx, label, Math.max(0.04, v), 38, 410 + r * 26, 340, color, tuned[r][1]));
  text(ctx, 'Bright bar: stock · pale extension: your upgrades', 38, 580, { size: 11, color: UI.dim });
  text(ctx, 'CAR CLASS', 38, 612, { size: 11, weight: 800, color: UI.dim, spacing: 2 });
  CAR_CLASSES.forEach((k, i) => {
    const bx = 38 + i * 70, sel = k.id === c.carId;
    panel(ctx, bx, 622, 62, 70, { fill: sel ? 'rgba(255,90,31,0.25)' : 'rgba(255,255,255,0.04)', edge: sel ? UI.accent : UI.panelEdge, r: 6 });
    drawCarIcon(ctx, k, sel ? PLAYER_LIVERY : { color: '#9aa3b5', trim: '#2a2e38' }, bx + 31, 650, 44, -Math.PI / 2);
    text(ctx, k.name.split(' ')[0].toUpperCase(), bx + 31, 686, { size: 9, align: 'center', weight: 800, color: sel ? UI.text : UI.dim });
    button(ctx, '', bx, 622, 62, 70, { action: `class:${k.id}`, invisible: true });
  });

  // upgrade lines
  const ux = 416, uw = 440;
  panel(ctx, ux, 70, uw, 640, { accent: UI.accent2 });
  text(ctx, 'UPGRADES', ux + 18, 102, { size: 16, weight: 900, spacing: 2 });
  text(ctx, `${UPGRADES.length} lines × ${UPGRADE_TIERS} tiers`, ux + uw - 18, 102, { size: 12, color: UI.dim, align: 'right' });
  UPGRADES.forEach((u, i) => {
    const y = 122 + i * 96;
    const tier = c.upgrades[u.id] ?? 0;
    const sel = app.garageIndex === i;
    panel(ctx, ux + 12, y, uw - 24, 86, { fill: sel ? 'rgba(255,194,61,0.12)' : 'rgba(255,255,255,0.03)', edge: sel ? UI.accent2 : UI.panelEdge, r: 6 });
    ctx.fillStyle = u.color;
    ctx.fillRect(ux + 12, y, 4, 86);
    text(ctx, u.name.toUpperCase(), ux + 28, y + 26, { size: 15, weight: 900, spacing: 1 });
    const effect = u.stat === 'boost' ? `+${Math.round(u.perTier * 100)}% tank / tier` : `+${(u.perTier * 100).toFixed(1)}% ${u.stat === 'topSpeed' ? 'top speed' : u.stat} / tier`;
    text(ctx, effect, ux + 28, y + 44, { size: 11, color: UI.dim });
    for (let k = 0; k < UPGRADE_TIERS; k++) {
      const px = ux + 28 + k * 42, py = y + 54;
      ctx.fillStyle = k < tier ? u.color : 'rgba(255,255,255,0.08)';
      roundRectPath(ctx, px, py, 36, 20, 3);
      ctx.fill();
      text(ctx, ['I', 'II', 'III', 'IV', 'V'][k], px + 18, py + 14, { size: 11, align: 'center', weight: 900, color: k < tier ? '#101218' : UI.dim });
    }
    const cost = nextUpgradeCost(c, u.id);
    if (cost === null) chip(ctx, 'MAXED', ux + uw - 112, y + 50, UI.good, { size: 12 });
    else button(ctx, `${cost.toLocaleString('en-US')} CR`, ux + uw - 150, y + 44, 124, 34, { action: `buy:${u.id}`, active: sel && c.credits >= cost, size: 13 });
  });

  // cups and standings
  const sx = 872, sw = W - sx - 20;
  panel(ctx, sx, 70, sw, 300, { accent: UI.best });
  text(ctx, 'CHAMPIONSHIP LADDER', sx + 18, 102, { size: 16, weight: 900, spacing: 2 });
  CUPS.forEach((cup, i) => {
    const y = 118 + i * 82;
    const won = c.cupsWon.includes(cup.id), current = i === c.cupIndex, locked = i > c.cupIndex;
    panel(ctx, sx + 12, y, sw - 24, 74, { fill: current ? 'rgba(180,108,255,0.14)' : 'rgba(255,255,255,0.03)', edge: current ? UI.best : UI.panelEdge, r: 6 });
    ctx.fillStyle = cup.color;
    ctx.beginPath();
    ctx.arc(sx + 42, y + 37, 20, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, cup.tier[0], sx + 42, y + 44, { size: 18, weight: 900, align: 'center', color: '#1a1206' });
    text(ctx, cup.name.toUpperCase(), sx + 72, y + 28, { size: 14, weight: 900, spacing: 1, color: locked ? UI.dim : UI.text });
    text(ctx, won ? 'WON' : current ? `ROUND ${c.round + 1} / ${cup.tracks.length}` : locked ? 'LOCKED — win the cup above' : '', sx + 72, y + 46, { size: 11, weight: 700, color: won ? UI.good : current ? UI.accent2 : UI.dim });
    cup.tracks.forEach((id, k) => {
      const { track } = getCircuit(id);
      const bx = sx + 72 + k * 44, by = y + 50;
      ctx.globalAlpha = locked ? 0.4 : 1;
      drawTrackOutline(ctx, track, bx, by, 40, 22, { width: 1.5, pad: 2, color: k < c.round && current ? UI.good : '#e9e6df', casing: 'rgba(0,0,0,0)' });
      ctx.globalAlpha = 1;
    });
    void trackById;
  });

  panel(ctx, sx, 382, sw, 328, { accent: UI.good });
  const cup = CUPS[c.cupIndex];
  text(ctx, `${cup.name.toUpperCase()} STANDINGS`, sx + 18, 412, { size: 14, weight: 900, spacing: 2 });
  let table = standingsTable(c);
  if (table.length === 0) table = [{ short: 'YOU', points: 0 }, ...RIVALS.map((r) => ({ short: r.short, points: 0 }))];
  table.slice(0, 8).forEach((row, i) => {
    const y = 432 + i * 33;
    const me = row.short === 'YOU';
    if (me) {
      ctx.fillStyle = 'rgba(255,90,31,0.8)';
      ctx.fillRect(sx + 10, y, sw - 20, 29);
    }
    const rival = RIVALS.find((r) => r.short === row.short);
    text(ctx, String(i + 1), sx + 26, y + 20, { size: 14, weight: 900, align: 'center', color: me ? '#140a05' : UI.text });
    ctx.fillStyle = me ? PLAYER_LIVERY.color : rival?.color ?? '#888';
    ctx.fillRect(sx + 42, y + 6, 4, 18);
    text(ctx, me ? 'YOU' : rival?.name ?? row.short, sx + 54, y + 20, { size: 13, weight: 800, color: me ? '#140a05' : UI.text });
    text(ctx, `${row.points} PTS`, sx + sw - 18, y + 20, { size: 13, weight: 900, align: 'right', mono: true, color: me ? '#140a05' : UI.text });
    const leader = table[0].points || 1;
    ctx.fillStyle = me ? 'rgba(20,10,5,0.35)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(sx + 200, y + 23, (sw - 230) * (row.points / leader), 3);
  });

  button(ctx, '◀ BACK', 20, H - 70, 140, 52, { action: 'back' });
  button(ctx, `RACE ROUND ${c.round + 1} ▶`, W - 300, H - 70, 280, 52, { action: 'cup-race', active: true, size: 18 });
  text(ctx, '↑↓ choose upgrade · ENTER buy · C change class', 180, H - 38, { size: 13, color: UI.dim });
}
