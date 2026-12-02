// Title screen: the KERBFIRE logo over a live attract-mode race, the main menu (championship, quick race,
// time trial, garage) and the career summary.

import { UI } from '../config.js';
import { CUPS } from '../data/career.js';
import { TRACKS } from '../data/tracks.js';
import { CAR_CLASSES } from '../data/cars.js';
import { panel, text, button, chip } from './widgets.js';

export const TITLE_MENU = [
  { label: 'CHAMPIONSHIP', sub: 'Cups, points, prize money', action: 'cup' },
  { label: 'QUICK RACE', sub: 'Any circuit, any car', action: 'quick' },
  { label: 'TIME TRIAL', sub: 'Chase your ghost lap', action: 'trial' },
  { label: 'GARAGE', sub: 'Upgrades & standings', action: 'garage' },
];

export function drawTitle(ctx, W, H, app, time) {
  ctx.fillStyle = 'rgba(6, 8, 14, 0.45)';
  ctx.fillRect(0, 0, W, H);
  // logo
  const lx = 80, ly = 190;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  text(ctx, 'KERBFIRE', 4, 4, { size: 112, weight: 900, color: 'rgba(0,0,0,0.5)', spacing: 4 });
  const g = ctx.createLinearGradient(0, -90, 0, 0);
  g.addColorStop(0, '#ffd23d');
  g.addColorStop(1, '#ff5a1f');
  ctx.font = `900 112px ${"'Segoe UI', 'DejaVu Sans', Arial, sans-serif"}`;
  ctx.letterSpacing = '4px';
  ctx.fillStyle = g;
  ctx.fillText('KERBFIRE', 0, 0);
  ctx.letterSpacing = '0px';
  ctx.restore();
  for (let k = 0; k < 14; k++) {
    ctx.fillStyle = k % 2 ? '#e0322b' : '#f5f5f5';
    ctx.fillRect(lx + k * 42, ly + 18, 42, 10);
  }
  text(ctx, 'TOP-DOWN CIRCUIT RACING · 8-CAR GRIDS · DRIFT TO CHARGE BOOST', lx, ly + 58, { size: 16, weight: 700, color: UI.text, spacing: 2 });
  let cx = lx;
  for (const label of [`${TRACKS.length} CIRCUITS`, `${CAR_CLASSES.length} CAR CLASSES`, `${CUPS.length} CUPS`, '30 UPGRADES']) cx += chip(ctx, label, cx, ly + 74, UI.accent2) + 8;

  TITLE_MENU.forEach((item, i) => {
    button(ctx, item.label, lx, 330 + i * 78, 360, 64, { active: app.menuIndex === i, sub: item.sub, action: item.action, size: 20 });
  });

  const c = app.career;
  const px = W - 380, py = 330;
  panel(ctx, px, py, 320, 300, { accent: UI.accent });
  text(ctx, 'CAREER', px + 18, py + 32, { size: 14, weight: 900, spacing: 2 });
  const rows = [
    ['Credits', `${c.credits.toLocaleString('en-US')} CR`],
    ['Races', String(c.races)],
    ['Wins', String(c.wins)],
    ['Podiums', String(c.podiums)],
    ['Current cup', `${CUPS[c.cupIndex].name} · R${c.round + 1}`],
    ['Cups won', `${c.cupsWon.length} / ${CUPS.length}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, px + 18, py + 70 + i * 34, { size: 14, color: UI.dim });
    text(ctx, v, px + 302, py + 70 + i * 34, { size: 15, weight: 800, align: 'right' });
  });
  text(ctx, '↑↓ choose · ENTER select · mouse works too', lx, H - 40, { size: 13, color: UI.dim });
  text(ctx, 'DRIVE: ←→ steer · ↑ throttle · ↓ brake · SPACE handbrake · SHIFT boost · ESC pause', W - 40, H - 40, { size: 13, color: UI.dim, align: 'right' });
  void time;
}
