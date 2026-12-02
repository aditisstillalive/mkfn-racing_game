// Lap timing: race progress, lap and sector splits, bests, and distance beacons for live gaps.

import { BEACON_SPACING, SECTORS } from '../config.js';

/** Beacons start this far behind the line, so the whole grid has beacon times from lights out. */
const BEACON_ORIGIN = 100;

/** Timing record for one car starting `gridOffset` metres behind the line. */
export function createTiming(gridOffset) {
  return {
    progress: -gridOffset,
    prevLapDistance: null,
    lapsDone: 0,
    lapStart: 0,
    lapTimes: [],
    bestLap: Infinity,
    lastLap: 0,
    sector: 0,
    sectorStart: 0,
    sectorTimes: [],      // current lap
    lastSectors: [],      // previous lap
    bestSectors: Array(SECTORS).fill(Infinity),
    beacons: [],          // race time at each beacon passed
    finished: false,
    finishTime: 0,
    positionsByLap: [],
  };
}

/** Advance one car's timing; returns events ('lap', 'sector', 'best', 'finish'). */
export function updateTiming(timing, car, track, raceTime, laps, overallBest) {
  const events = [];
  if (timing.prevLapDistance === null) timing.prevLapDistance = car.lapDistance;
  let delta = car.lapDistance - timing.prevLapDistance;
  if (delta < -track.length / 2) delta += track.length;
  if (delta > track.length / 2) delta -= track.length;
  timing.prevLapDistance = car.lapDistance;
  if (timing.finished) return events;
  timing.progress += delta;

  while (timing.progress >= timing.beacons.length * BEACON_SPACING - BEACON_ORIGIN) timing.beacons.push(raceTime);

  // Sector splits within the current lap.
  if (timing.progress >= 0) {
    const inLap = timing.progress - timing.lapsDone * track.length;
    const sector = Math.min(SECTORS - 1, Math.floor((inLap / track.length) * SECTORS));
    if (sector > timing.sector && inLap < track.length) {
      const split = raceTime - timing.sectorStart;
      timing.sectorTimes[timing.sector] = split;
      if (split < timing.bestSectors[timing.sector]) timing.bestSectors[timing.sector] = split;
      timing.sectorStart = raceTime;
      timing.sector = sector;
      events.push({ type: 'sector', index: sector - 1, time: split });
    }
  }

  const lapsNow = Math.floor(timing.progress / track.length);
  if (lapsNow > timing.lapsDone && timing.progress >= track.length) {
    const lapTime = raceTime - timing.lapStart;
    const split = raceTime - timing.sectorStart;
    timing.sectorTimes[SECTORS - 1] = split;
    if (split < timing.bestSectors[SECTORS - 1]) timing.bestSectors[SECTORS - 1] = split;
    timing.lastSectors = timing.sectorTimes.slice();
    timing.sectorTimes = [];
    timing.sector = 0;
    timing.sectorStart = raceTime;
    timing.lapsDone = lapsNow;
    timing.lapTimes.push(lapTime);
    timing.lastLap = lapTime;
    timing.lapStart = raceTime;
    const personal = lapTime < timing.bestLap;
    if (personal) timing.bestLap = lapTime;
    events.push({ type: 'lap', lap: lapsNow, time: lapTime, personal, overall: lapTime < overallBest });
    if (lapsNow >= laps) {
      timing.finished = true;
      timing.finishTime = raceTime;
      events.push({ type: 'finish', time: raceTime });
    }
  }
  return events;
}

/**
 * Live gap (s) from `timing` back to `ahead`: time since `ahead` was at this car's current distance, read off its
 * beacon times (beacons[k] = race time at progress k * BEACON_SPACING - BEACON_ORIGIN). Grows down the running order.
 */
export function gapBetween(ahead, timing, now) {
  const p = timing.progress, k = (p + BEACON_ORIGIN) / BEACON_SPACING;
  if (k < 0 || ahead.progress <= p) return 0;
  const i = Math.floor(k), b = ahead.beacons;
  if (i + 1 < b.length) return now - (b[i] + (b[i + 1] - b[i]) * (k - i));
  // `ahead` is less than one beacon further on: interpolate from its last beacon to where it is now
  const from = i * BEACON_SPACING - BEACON_ORIGIN, t0 = b[i] ?? 0;
  return now - (t0 + ((now - t0) * (p - from)) / Math.max(1e-6, ahead.progress - from));
}
