// Runs a race step by step: the five-light start, every car's driver and physics, contacts, timing,
// running order, the field-closeness band for the AI, race messages and the chequered flag. After the
// player finishes, the rest of the field is allowed to finish (or is classified by distance).

import { START_LIGHTS, START_LIGHT_INTERVAL, POINTS, PRIZE } from '../config.js';
import { clamp } from '../core/mathUtil.js';
import { stepCar } from '../physics/carPhysics.js';
import { resolveCarContacts } from '../physics/collisions.js';
import { driveWithAI } from '../ai/driverAI.js';
import { updateTiming, gapBetween } from './lapTiming.js';
import { recordTelemetry, closeTelemetryLap } from './telemetry.js';
import { updateSlipstream } from './slipstream.js';
import { recordGhost, closeGhostLap } from './ghostLap.js';
import { isWrongWay } from './recovery.js';

const HOLD = { throttle: 0, brake: 0, steer: 0, handbrake: true, boost: false };
const COOLDOWN = { throttle: 0.25, brake: 0, steer: 0, handbrake: false, boost: false };

/** Post a short HUD message. */
function announce(race, text, color, seconds = 2.2) {
  race.messages.push({ text, color, until: race.clock + seconds, born: race.clock });
  if (race.messages.length > 4) race.messages.shift();
}

/** Advance the race by `dt`. `playerInput` drives the player's car unless it has an AI brain. */
export function stepRace(race, playerInput, dt) {
  race.clock += dt;
  race.tick++;
  if (race.phase === 'countdown') {
    race.lightsOn = clamp(Math.floor((race.clock - 0.6) / START_LIGHT_INTERVAL) + 1, 0, START_LIGHTS);
    if (race.clock >= race.lightsOutAt) {
      race.phase = 'racing';
      race.started = true;
      race.lightsOn = 0;
      announce(race, 'GO!', '#3ddc84', 1.2);
    }
  } else {
    race.time += dt;
  }

  if (race.started) updateSlipstream(race, dt);
  // Field band: rivals ahead of the player ease off slightly, rivals behind push a little.
  const playerTiming = race.drivers[race.playerIndex].timing;
  for (let i = 0; i < race.cars.length; i++) {
    const car = race.cars[i], driver = race.drivers[i];
    let input;
    if (!race.started) {
      // on the grid: the car is held on its marks (revving shows in the HUD, not in motion)
      stepCar(car, HOLD, race.track, dt);
      car.u = car.v = car.yawRate = 0;
      car.throttle = driver.isPlayer && playerInput ? playerInput.throttle : 0;
      continue;
    } else if (driver.timing.finished) input = driver.brain ? { ...driveWithAI(car, driver.brain, race, dt), throttle: 0.2, boost: false } : COOLDOWN;
    else if (driver.brain) {
      if (!driver.isPlayer) {
        const gap = driver.timing.progress - playerTiming.progress;
        driver.brain.band = 1 - clamp(gap / 900, -0.05, 0.035);
      }
      input = driveWithAI(car, driver.brain, race, dt);
    } else input = playerInput;
    stepCar(car, input, race.track, dt);
  }
  race.contacts = resolveCarContacts(race.cars);

  for (let i = 0; i < race.cars.length; i++) {
    const car = race.cars[i], driver = race.drivers[i];
    if (!race.started) {
      // keep timing's wrap tracking in step while the cars sit on the grid
      driver.timing.prevLapDistance = car.lapDistance;
      continue;
    }
    const events = updateTiming(driver.timing, car, race.track, race.time, race.laps, race.overallBest);
    for (const ev of events) handleTimingEvent(race, i, ev);
  }
  if (race.started) updateOrder(race);
  // wrong-way warning for the player
  if (race.started && !playerTiming.finished && isWrongWay(race, race.player)) {
    race.wrongWay = (race.wrongWay ?? 0) + dt;
    if (race.wrongWay > 1.2 && !race.messages.some((m) => m.text === 'WRONG WAY' && m.until > race.clock)) announce(race, 'WRONG WAY', '#ff4d5e', 1.5);
  } else race.wrongWay = 0;
  recordTelemetry(race.telemetry, race.player, race.tick);
  if (race.started) {
    race.playerLapTick++;
    if (race.ghost) recordGhost(race.ghost, race.player);
  }

  // Everyone home, or the field has had long enough after the player: classify.
  const playerDone = playerTiming.finished;
  if (playerDone && race.phase === 'racing') {
    race.phase = 'finished';
    race.finishedAt = race.clock;
  }
  if (race.phase === 'finished' && !race.classified) {
    const allDone = race.drivers.every((d) => d.timing.finished);
    if (allDone || race.clock - race.finishedAt > 25) classify(race);
  }
}

function handleTimingEvent(race, i, ev) {
  const driver = race.drivers[i];
  if (ev.type === 'lap') {
    driver.timing.positionsByLap.push(race.order.indexOf(i) + 1);
    if (ev.overall) {
      race.overallBest = ev.time;
      race.overallBestBy = i;
      if (ev.lap > 1 || race.laps === 1) announce(race, `FASTEST LAP  ${driver.short}`, '#b46cff');
    }
    if (driver.isPlayer) {
      closeTelemetryLap(race.telemetry, ev.time);
      race.playerLapTick = 0;
      if (race.ghost) closeGhostLap(race.ghost, ev.time);
      if (ev.lap === race.laps - 1) announce(race, 'FINAL LAP', '#ffc23d', 2.5);
    }
  } else if (ev.type === 'finish') {
    race.finishOrder.push(i);
    if (race.finishOrder.length === 1) announce(race, `${driver.short} TAKES THE FLAG`, '#f4f1ea', 3);
    if (driver.isPlayer) announce(race, `FINISHED P${race.finishOrder.length}`, '#ffc23d', 4);
  }
}

/** Running order: finishers in finishing order, then by race progress. */
function updateOrder(race) {
  const before = race.order.indexOf(race.playerIndex);
  const finished = race.finishOrder.slice();
  const running = race.drivers
    .map((d, i) => i)
    .filter((i) => !race.drivers[i].timing.finished)
    .sort((a, b) => race.drivers[b].timing.progress - race.drivers[a].timing.progress);
  race.order = finished.concat(running);
  const after = race.order.indexOf(race.playerIndex);
  if (race.time > 3 && after < before && !race.drivers[race.playerIndex].timing.finished) announce(race, `UP TO P${after + 1}`, '#3ddc84', 1.6);
}

/** Live gap of each car to the leader in seconds (or laps). */
export function liveGaps(race) {
  const leader = race.drivers[race.order[0]].timing;
  return race.order.map((i) => {
    const t = race.drivers[i].timing;
    if (i === race.order[0]) return { i, gap: 0, laps: 0 };
    if (t.finished && leader.finished) return { i, gap: t.finishTime - leader.finishTime, laps: 0 };
    const lapsDown = Math.floor((leader.progress - t.progress) / race.track.length);
    return { i, gap: gapBetween(leader, t), laps: lapsDown };
  });
}

/** Final classification with points and prize money. */
function classify(race) {
  race.classified = true;
  const order = race.order;
  const winner = race.drivers[order[0]].timing;
  race.results = order.map((i, pos) => {
    const d = race.drivers[i];
    const t = d.timing;
    const lapsDown = t.finished ? 0 : Math.max(1, race.laps - t.lapsDone);
    return {
      index: i,
      position: pos + 1,
      name: d.name,
      short: d.short,
      color: d.color,
      isPlayer: d.isPlayer,
      car: race.cars[i].stats.name,
      time: t.finished ? t.finishTime : null,
      gap: t.finished ? t.finishTime - winner.finishTime : null,
      lapsDown,
      bestLap: t.bestLap,
      points: POINTS[pos] ?? 0,
      prize: PRIZE[pos] ?? 0,
      positionsByLap: t.positionsByLap.slice(),
    };
  });
}

export { announce };
