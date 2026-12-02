// Composes one race frame: the circuit under the follow camera, skid marks, scenery, the cars, smoke and
// sparks, the start gantry, night lighting, then screen-space speed streaks, a vignette and the HUD.

import { KMH } from '../config.js';
import { applyCamera, visibleWorld } from './camera.js';
import { paintedTrack, paintTrackSurface, paintScenery, paintGantry, paintNight } from './trackPainter.js';
import { drawCar } from './carSprites.js';
import { paintSkids, paintParticles, paintSpeedStreaks } from './effects.js';
import { drawHud } from './hud.js';
import { useLayout } from '../ui/widgets.js';

/** Draw the world and HUD. `screen` = { w, h, dpr } in CSS pixels. */
export function drawRaceFrame(ctx, screen, race, cam, fx, opts = {}) {
  const { w, h, dpr } = screen;
  applyCamera(ctx, cam, w, h, dpr);
  const view = visibleWorld(cam, w, h, 6);
  const painted = paintedTrack(ctx, race.track, race.lineOffsets);
  paintTrackSurface(ctx, race.track, painted, view);
  paintSkids(ctx, fx);
  paintScenery(ctx, race.track, painted, view, race.clock);
  race.cars.forEach((car, i) => {
    if (car.x < view.minX - 8 || car.x > view.maxX + 8 || car.y < view.minY - 8 || car.y > view.maxY + 8) return;
    drawCar(ctx, car, race.drivers[i], { braking: car.brake > 0.1 || car.handbrake, highlight: race.drivers[i].isPlayer });
  });
  paintParticles(ctx, fx);
  const green = race.started && race.time < 2.5;
  paintGantry(ctx, race.track, race.lightsOn, green, race.finishOrder.length ? race.clock : 0);
  if (race.track.def.night) paintNight(ctx, race.track, painted, view, race.cars);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const player = race.player;
  paintSpeedStreaks(ctx, w, h, Math.hypot(player.u, player.v), player.heading, race.clock);
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  if (opts.hud !== false) {
    const { W, H } = useLayout(ctx, w, h, dpr);
    drawHud(ctx, race, W, H, race.clock);
  }
}

/** Player speed in km/h, for audio and tests. */
export function playerKmh(race) {
  return Math.hypot(race.player.u, race.player.v) * KMH;
}
