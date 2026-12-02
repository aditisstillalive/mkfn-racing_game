// One race frame: tiles, cars, ghost, particles, gantry, night light, tags, streaks, vignette and HUD.

import { FONT } from '../config.js';
import { applyCamera, visibleWorld } from './camera.js';
import { paintGantry, paintHeadlights } from './trackPainter.js';
import { createTileCache, drawTiles } from './trackTiles.js';
import { drawCar } from './carSprites.js';
import { paintParticles, paintSpeedStreaks } from './effects.js';
import { drawHud, hudZones } from './hud.js';
import { ghostPose } from '../race/ghostLap.js';
import { useLayout } from '../ui/widgets.js';
import { box } from '../core/paint.js';

/** Draw the world and HUD. `screen` = { w, h, dpr } in CSS pixels. */
export function drawRaceFrame(ctx, screen, race, cam, fx, opts = {}) {
  const { w, h, dpr } = screen;
  applyCamera(ctx, cam, w, h, dpr);
  const view = visibleWorld(cam, w, h, 6);
  if (!fx.tiles) fx.tiles = createTileCache(race.track, race.lineOffsets);
  drawTiles(fx.tiles, ctx, view, fx);
  race.cars.forEach((car, i) => {
    if (car.x < view.minX - 8 || car.x > view.maxX + 8 || car.y < view.minY - 8 || car.y > view.maxY + 8) return;
    drawCar(ctx, car, race.drivers[i], { braking: car.brake > 0.1 || car.handbrake, highlight: race.drivers[i].isPlayer, night: race.track.def.night });
  });
  const pose = race.ghost ? ghostPose(race.ghost, race.playerLapTick) : null;
  if (pose) {
    ctx.globalAlpha = 0.38;
    drawCar(ctx, { ...pose, u: 0, v: 0, steer: 0, stats: race.player.stats }, { color: '#9fe8ff', trim: '#ffffff' }, {});
    ctx.globalAlpha = 1;
  }
  paintParticles(ctx, fx);
  const green = race.started && race.time < 2.5;
  paintGantry(ctx, race.track, race.lightsOn, green, race.finishOrder.length ? race.clock : 0);
  if (race.track.def.night) paintHeadlights(ctx, race.cars);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (opts.tags !== false) drawCarTags(ctx, race, cam, w, h, opts);
  const player = race.player;
  paintSpeedStreaks(ctx, w, h, Math.hypot(player.u, player.v), player.heading, race.clock);
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  box(ctx, vg, 0, 0, w, h);
  if (opts.hud !== false) {
    const { W, H } = useLayout(ctx, w, h, dpr);
    drawHud(ctx, race, W, H, race.clock);
  }
}

/** Position + name tags floating above each car on screen, so the running order reads in the frame. */
function drawCarTags(ctx, race, cam, w, h, opts) {
  ctx.font = `800 11px ${FONT}`;
  ctx.textBaseline = 'middle';
  const placed = [];
  const u = Math.min(w / 1280, h / 800);
  const zones = opts.hud === false ? [] : hudZones(w / u, h / u);
  const underHud = (x, y, tw) => zones.some(([zx, zy, zw, zh]) => (x + tw / 2) / u > zx && (x - tw / 2) / u < zx + zw && (y + 8) / u > zy && (y - 8) / u < zy + zh);
  race.order.forEach((i, pos) => {
    const car = race.cars[i], d = race.drivers[i];
    const sx = w / 2 + (car.x - cam.x) * cam.scale;
    let sy = h / 2 + (car.y - cam.y) * cam.scale - car.stats.length * cam.scale * 0.6 - 12;
    if (sx < 0 || sx > w || sy < 0 || sy > h) return;
    const label = d.isPlayer ? `P${pos + 1}  YOU` : `P${pos + 1} ${d.short}`;
    const tw = ctx.measureText(label).width + 12;
    // stack tags that would overlap one already placed
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.find((r) => Math.abs(r.x - sx) < (r.w + tw) / 2 && Math.abs(r.y - sy) < 17);
      if (!hit) break;
      sy = hit.y - 18;
    }
    if (underHud(sx, sy, tw)) return;
    placed.push({ x: sx, y: sy, w: tw });
    ctx.fillStyle = d.isPlayer ? 'rgba(255, 90, 31, 0.92)' : 'rgba(10, 12, 20, 0.72)';
    ctx.beginPath();
    ctx.roundRect(sx - tw / 2, sy - 8, tw, 16, 4);
    ctx.fill();
    box(ctx, d.color, sx - tw / 2, sy - 8, 3, 16);
    ctx.fillStyle = d.isPlayer ? '#140a05' : '#f4f1ea';
    ctx.textAlign = 'center';
    ctx.fillText(label, sx + 1, sy + 0.5);
  });
}
