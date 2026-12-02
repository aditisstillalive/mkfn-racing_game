// The screenshot scenes behind ?shot=race|select|garage|finish. Each plays the real simulation forward
// from a seed with the AI driving every car (the player's included), so a shot is a true frame of the game,
// the same every time: the cover searches the race for the moment the pack is tightest around the player.

import { STEP } from '../config.js';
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
  let inFrame = 0;
  for (const c of race.cars) if (c !== p && Math.abs(c.x - p.x) < 45 && Math.abs(c.y - p.y) < 28) inFrame++;
  const pos = race.order.indexOf(race.playerIndex) + 1;
  return inFrame * 3 + (p.slip > 2.4 ? 3 : 0) + Math.min(3, Math.hypot(p.u, p.v) / 20) + (pos <= 4 ? 2 : 0);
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
export function stageRaceShot(viewH) {
  let best = -1, bestTick = 0, bestOptions = null;
  for (const [seed, gridSlot] of [[11, 3], [4, 2], [23, 5]]) {
    const options = { trackId: 'harbour-hook', carId: 'vanta-gt', laps: 3, gridSlot, playerIsAI: true, playerDrift: true, seed };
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
  return simulate(bestOptions, (r, t) => t >= bestTick, viewH);
}

/** The finish: a full race, classified, the camera on the line with the flag out. */
export function stageFinishShot(viewH) {
  const options = { trackId: 'saltwind-ridge', carId: 'mantis-open', laps: 3, gridSlot: 2, playerIsAI: true, seed: 5 };
  const scene = simulate(options, (r) => r.classified, viewH);
  const t = scene.race.track;
  // put the chequered line in the open lower-left of the results layout
  const s = scene.cam.scale;
  scene.cam.x = t.xs[0] + 300 / s;
  scene.cam.y = t.ys[0] - 300 / s;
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
