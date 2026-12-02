// The screenshot scenes behind ?shot=race|select|garage|finish. Each plays the real simulation forward
// from a seed with the AI driving every car (the player's included), so a shot is a true frame of the game,
// the same every time: the cover searches the race for the moment the pack is tightest around the player.

import { STEP, KERB_CURVATURE } from '../config.js';
import { TRACKS } from '../data/tracks.js';
import { CAR_CLASSES } from '../data/cars.js';
import { newCareer } from '../data/career.js';
import { createRace } from '../race/raceSetup.js';
import { stepRace } from '../race/raceDirector.js';
import { createEffects, emitRaceEffects, emitConfetti, updateParticles } from '../render/effects.js';
import { createCamera, followCar } from '../render/camera.js';

/** How good a cover this moment makes: rivals in frame, the player sliding, at speed, near the front. */
function coverScore(race) {
  const p = race.player;
  let inFrame = 0, overlapping = 0;
  for (const c of race.cars) {
    if (c === p) continue;
    if (Math.abs(c.x - p.x) < 45 && Math.abs(c.y - p.y) < 28) inFrame++;
    if (Math.hypot(c.x - p.x, c.y - p.y) < 3.2) overlapping++;
  }
  if (overlapping) return 0;
  const pos = race.order.indexOf(race.playerIndex) + 1;
  const cornering = Math.abs(race.track.curvature[p.trackIndex]) > KERB_CURVATURE ? 3 : 0;
  return inFrame * 4 + (p.slip > 2.4 ? 3 : 0) + Math.min(3, Math.hypot(p.u, p.v) / 20) + (pos <= 4 ? 2 : 0) + cornering;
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
export function stageRaceShot(viewH, trackId = 'copper-canyon') {
  let best = -1, bestTick = 0, bestOptions = null;
  for (const [seed, gridSlot] of [[11, 3], [4, 2], [23, 5]]) {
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
  scene.cam.scale *= 1.06; // a touch closer than the live camera, so the pack fills the cover
  // frame the pack: centre on the player and the rivals around it
  const p = scene.race.player;
  const pack = scene.race.cars.filter((c) => Math.hypot(c.x - p.x, c.y - p.y) < 40);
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
  // put the chequered line in the open lower-left of the results layout
  scene.cam.scale = 9.5 * (viewH / 800);
  const s = scene.cam.scale;
  scene.cam.x = t.xs[0] + 330 / s;
  scene.cam.y = t.ys[0] - 260 / s;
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
