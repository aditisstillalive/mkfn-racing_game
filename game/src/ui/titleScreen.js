// Title: logo over a live attract race and the main menu.

import { UI, FONT } from '../config.js';
import { CUPS } from '../data/career.js';
import { TRACKS } from '../data/tracks.js';
import { CAR_CLASSES } from '../data/cars.js';
import { text, button, chip } from './widgets.js';
import { box } from '../core/paint.js';

export const TITLE_MENU = [
  { label: 'CHAMPIONSHIP', sub: 'Cups, points, prize money', action: 'cup' },
  { label: 'QUICK RACE', sub: 'Any circuit, any car', action: 'quick' },
  { label: 'TIME TRIAL', sub: 'Chase your ghost lap', action: 'trial' },
  { label: 'GARAGE', sub: 'Upgrades & standings', action: 'garage' },
];

export function drawTitle(ctx, W, H, app) {
  box(ctx, 'rgba(6, 8, 14, 0.45)', 0, 0, W, H);
  // logo
  const lx = 80, ly = 190;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  text(ctx, 'KERBFIRE', 4, 4, { size: 112, weight: 900, color: 'rgba(0,0,0,0.5)', spacing: 4 });
  const g = ctx.createLinearGradient(0, -90, 0, 0);
  g.addColorStop(0, '#ffd23d');
  g.addColorStop(1, '#ff5a1f');
  ctx.font = `900 112px ${FONT}`;
  ctx.letterSpacing = '4px';
  ctx.fillStyle = g;
  ctx.fillText('KERBFIRE', 0, 0);
  ctx.letterSpacing = '0px';
  ctx.restore();
  for (let k = 0; k < 14; k++) box(ctx, k % 2 ? '#e0322b' : '#f5f5f5', lx + k * 42, ly + 18, 42, 10); // kerb stripe
  text(ctx, 'TOP-DOWN CIRCUIT RACING · 8-CAR GRIDS · DRIFT TO CHARGE BOOST', lx, ly + 58, { size: 16, weight: 700, color: UI.text, spacing: 2 });
  let cx = lx;
  for (const label of [`${TRACKS.length} CIRCUITS`, `${CAR_CLASSES.length} CAR CLASSES`, `${CUPS.length} CUPS`, '30 UPGRADES']) cx += chip(ctx, label, cx, ly + 74, UI.accent2) + 8;

  TITLE_MENU.forEach((item, i) => {
    button(ctx, item.label, lx, 330 + i * 78, 360, 64, { active: app.menuIndex === i, sub: item.sub, action: item.action, size: 20 });
  });

  text(ctx, '↑↓ choose · ENTER select · mouse works too', lx, H - 40, { size: 13, color: UI.dim });
  text(ctx, 'DRIVE: ←→ steer · ↑ throttle · ↓ brake · SPACE handbrake · SHIFT boost · ESC pause', W - 40, H - 40, { size: 13, color: UI.dim, align: 'right' });
}
