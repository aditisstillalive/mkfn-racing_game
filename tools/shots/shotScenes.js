// The screenshot scenes behind ?shot=race|select|garage|finish. Each plays the real simulation forward
// from a seed with the AI driving every car (the player's included), so a shot is a true frame of the game,
// the same every time: the cover searches the race for the moment the pack is tightest around the player.

import { STEP } from '/src/config.js';
import { TRACKS } from '/src/data/tracks.js';
import { CAR_CLASSES } from '/src/data/cars.js';
import { newCareer } from '/src/data/career.js';
import { createRace } from '/src/race/raceSetup.js';
import { stepRace } from '/src/race/raceDirector.js';
import { createEffects, emitRaceEffects, emitConfetti, updateParticles } from '/src/render/effects.js';
import { createCamera, followCar } from '/src/render/camera.js';

/** How good a cover this moment makes: 150-200 km/h, a clean pack of 4-5 cars in frame, slipstream or boost on. */
function coverScore(race) {
  const p = race.player, kmh = Math.hypot(p.u, p.v) * 3.6;
  if (kmh < 150 || kmh > 200) return 0;
  const pack = race.cars.filter((c) => Math.abs(c.x - p.x) < 42 && Math.abs(c.y - p.y) < 24);
  for (const a of pack) for (const b of pack) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < 5) return 0;
  const size = pack.length === 4 || pack.length === 5 ? 10 : pack.length === 3 ? 5 : pack.length > 5 ? 4 : 0;
  const pos = race.order.indexOf(race.playerIndex) + 1;
  return size + (p.draft > 0.3 ? 5 : 0) + (p.boosting ? 4 : 0) + (p.slip > 2.4 ? 1 : 0) + (pos <= 4 ? 1 : 0);
}

/** Simulate until `stop(race, tick)` is true, emitting effects; returns the race, effects and camera. */
function simulate(options, stop, viewH) {
  const race = createRace(options);
  const fx = createEffects(options.seed);
  const cam = createCamera();
  let tick = 0;
  while (!stop(race, tick) && tick < 120 * 300) {
    stepRace(race, null, STEP);
    emitRaceEffects(fx, race, STEP, race.track.def.night ? '150,150,190' : '225,225,225');
    if (tick % 2 === 0) followCar(cam, race.player, viewH, STEP * 2);
    tick++;
  }
  followCar(cam, race.player, viewH, STEP, true);
  cam.shake = 0;
  cam.shakeX = cam.shakeY = 0;
  return { race, fx, cam, tick };
}

/** The cover: lap 2 of 3, mid-pack, the frame where the field is closest around the player. */
export function stageRaceShot(viewH, trackId = 'neon-viaduct') {
  let best = -1, bestTick = 0, bestOptions = null;
  for (const [seed, gridSlot] of [[11, 3], [4, 2], [23, 5], [8, 4], [17, 3]]) {
    const options = { trackId, carId: 'vanta-gt', laps: 3, gridSlot, playerIsAI: true, playerDrift: true, seed };
    const probe = createRace(options);
    const pt = probe.drivers[probe.playerIndex].timing;
    for (let tick = 1; tick < 120 * 200; tick++) {
      stepRace(probe, null, STEP);
      if (pt.lapsDone >= 2) break;
      if (pt.lapsDone === 1 && tick % 6 === 0) {
        const score = coverScore(probe);
        if (score > best) { best = score; bestTick = tick; bestOptions = options; }
      }
    }
  }
  const scene = simulate(bestOptions, (r, t) => t >= bestTick, viewH);
  // frame the pack: centre on the player and the rivals around it, zoomed so the pack spans most of the frame
  const p = scene.race.player;
  const pack = scene.race.cars.filter((c) => Math.abs(c.x - p.x) < 42 && Math.abs(c.y - p.y) < 24);
  const span = (k) => Math.max(...pack.map((c) => c[k])) - Math.min(...pack.map((c) => c[k]));
  const fit = Math.min(760 / (span('x') + 10), 420 / (span('y') + 6)) * (viewH / 800);
  scene.cam.scale = Math.min(scene.cam.scale * 1.35, Math.max(scene.cam.scale, fit));
  scene.cam.x = (p.x * 2 + pack.reduce((s, c) => s + c.x, 0)) / (pack.length + 2);
  scene.cam.y = (p.y * 2 + pack.reduce((s, c) => s + c.y, 0)) / (pack.length + 2);
  return scene;
}

/** The finish: a full race, classified; the field is shown where it stood as the player took the flag. */
export function stageFinishShot(viewH) {
  const options = { trackId: 'harbour-hook', carId: 'mantis-open', laps: 3, gridSlot: 2, playerIsAI: true, seed: 5 };
  let poses = null;
  const scene = simulate(options, (r) => {
    if (!poses && r.drivers[r.playerIndex].timing.finished && r.clock - r.finishedAt > 0.35) {
      poses = r.cars.map((c) => ({ x: c.x, y: c.y, heading: c.heading, u: c.u, v: c.v, steer: c.steer }));
    }
    return r.classified;
  }, viewH);
  if (poses) scene.race.cars.forEach((c, i) => Object.assign(c, poses[i], { brake: 0, handbrake: false }));
  const t = scene.race.track;
  // the chequered line and gantry sit in the open strip under the classification table (screen 340, 694)
  scene.cam.scale = 5.4 * (viewH / 800);
  const s = scene.cam.scale;
  scene.cam.x = t.xs[0] + 300 / s;
  scene.cam.y = t.ys[0] - 294 / s;
  emitConfetti(scene.fx, t.xs[0], t.ys[0], 160);
  for (let k = 0; k < 24; k++) updateParticles(scene.fx, 1 / 60);
  return scene;
}

/** A mid-career save for the garage shot. */
export function stagedCareer() {
  const c = newCareer();
  c.credits = 12450;
  c.carId = 'vanta-gt';
  c.upgrades = { engine: 3, turbo: 2, tyres: 4, brakes: 2, aero: 1, boost: 3 };
  c.cupIndex = 1;
  c.round = 2;
  c.cupsWon = ['spark'];
  c.standings = { YOU: 43, VAL: 40, KES: 36, TOR: 22, ARA: 25, OKA: 18, DRA: 12, BRE: 14 };
  c.races = 9;
  c.wins = 4;
  c.podiums = 7;
  c.records = Object.fromEntries(TRACKS.map((t, i) => [t.id, 41.2 + i * 2.37]));
  return c;
}

export const SHOT_SELECTION = { trackIndex: 0, carIndex: CAR_CLASSES.findIndex((c) => c.id === 'vanta-gt') };
