// Builds a race: the circuit (cached with its racing line), each car's effective stats (class plus garage
// upgrades), the starting grid and every car's braking profile for the AI.

import { GRID_SIZE } from '../config.js';
import { trackById } from '../data/tracks.js';
import { carClassById } from '../data/cars.js';
import { RIVALS, PLAYER_LIVERY } from '../data/drivers.js';
import { UPGRADES } from '../data/career.js';
import { buildTrack } from '../track/trackGeometry.js';
import { solveRacingLine, racingLinePath, speedProfile } from '../track/racingLine.js';
import { createCar, classGripOn, surfaceTraction } from '../physics/carPhysics.js';
import { createDriverBrain } from '../ai/driverAI.js';
import { createTiming } from './lapTiming.js';
import { createTelemetry } from './telemetry.js';
import { createGhost } from './ghostLap.js';

const circuitCache = new Map();

/** The sampled circuit and racing line for a track id, built once. */
export function getCircuit(trackId) {
  if (!circuitCache.has(trackId)) {
    const track = buildTrack(trackById(trackId));
    const lineOffsets = solveRacingLine(track);
    const line = racingLinePath(track, lineOffsets);
    circuitCache.set(trackId, { track, lineOffsets, line });
  }
  return circuitCache.get(trackId);
}

/** A car class's stats with garage upgrade tiers applied (`upgrades` maps upgrade id to tier). */
export function effectiveStats(carId, upgrades = {}) {
  const base = carClassById(carId);
  const st = { ...base, aero: 1, boostCap: 0.7 };
  for (const up of UPGRADES) {
    const tier = upgrades[up.id] ?? 0;
    if (!tier) continue;
    if (up.stat === 'boost') st.boostCap = Math.min(1.45, st.boostCap + up.perTier * tier);
    else st[up.stat] = st[up.stat] * (1 + up.perTier * tier);
  }
  return st;
}

const idealCache = new Map();

/** Theoretical lap (s) for a stock class on a circuit, from its speed profile along the racing line. */
export function idealLapTime(trackId, carId) {
  const key = `${trackId}/${carId}`;
  if (!idealCache.has(key)) {
    const { track, line } = getCircuit(trackId);
    const st = effectiveStats(carId);
    const grip = classGripOn(st, track.def) * surfaceTraction(st, track.def);
    const v = speedProfile(track, line, grip, st.brake * Math.min(1, grip + 0.2), st.topSpeed);
    let t = 0;
    for (let i = 0; i < track.count; i++) t += track.spacing / Math.max(v[i], 1);
    idealCache.set(key, t);
  }
  return idealCache.get(key);
}

/**
 * A new race. options: { trackId, carId, upgrades, laps, gridSlot, aiPace, playerIsAI, seed }.
 */
export function createRace(options) {
  const { track, lineOffsets, line } = getCircuit(options.trackId);
  const laps = options.laps ?? 3;
  const field = options.fieldSize ?? GRID_SIZE;
  const gridSlot = Math.min(field - 1, options.gridSlot ?? 5);
  const cars = [];
  const drivers = [];
  const rivals = RIVALS.slice(0, field - 1);
  let r = 0;
  for (let slot = 0; slot < field; slot++) {
    const isPlayer = slot === gridSlot;
    const profile = isPlayer ? { ...PLAYER_LIVERY, carId: options.carId } : rivals[r++];
    const stats = isPlayer ? effectiveStats(options.carId, options.upgrades) : effectiveStats(profile.carId, options.aiUpgrades ?? {});
    const back = 8 + slot * 8.5;
    const lane = slot % 2 === 0 ? 3.2 : -3.2;
    const idx = (track.count - Math.round(back / track.spacing)) % track.count;
    const x = track.xs[idx] + track.nx[idx] * lane, y = track.ys[idx] + track.ny[idx] * lane;
    const heading = Math.atan2(track.ty[idx], track.tx[idx]);
    const car = createCar(slot, stats, profile, x, y, heading);
    car.trackIndex = idx;
    cars.push(car);
    drivers.push({
      name: profile.name, short: profile.short, color: profile.color, trim: profile.trim, number: profile.number,
      isPlayer, brain: !isPlayer || options.playerIsAI ? createDriverBrain({ ...profile, pace: isPlayer ? 1 : profile.pace * (options.aiPace ?? 0.97), driftHappy: isPlayer ? options.playerDrift : undefined }) : null,
      timing: createTiming(back - 0),
    });
  }
  const profiles = {};
  for (const car of cars) {
    const def = track.def;
    const grip = classGripOn(car.stats, def) * surfaceTraction(car.stats, def) * car.stats.aero;
    profiles[car.id] = speedProfile(track, line, grip, car.stats.brake * Math.min(1, grip + 0.2), car.stats.topSpeed);
  }
  return {
    track, lineOffsets, line, profiles, cars, drivers, laps,
    player: cars[gridSlot],
    playerIndex: gridSlot,
    phase: 'countdown',
    clock: 0,             // seconds since the race was created
    time: 0,              // race time since the lights went out
    lightsOn: 0,
    lightsOutAt: 4.6 + ((options.seed ?? 1) % 7) * 0.12,
    started: false,
    order: cars.map((c) => c.id),
    overallBest: Infinity,
    overallBestBy: -1,
    messages: [],
    contacts: [],
    tick: 0,
    telemetry: createTelemetry(track),
    finishOrder: [],
    seed: options.seed ?? 1,
    ghost: options.ghost ? createGhost() : null,
    playerLapTick: 0,
  };
}
