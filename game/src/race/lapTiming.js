// Lap and sector timing for every car: continuous race progress (so a lap only counts when the whole lap
// was driven), lap and sector splits, personal and overall bests, and beacon times every BEACON_SPACING
// metres that give live gaps between cars the way a timing screen does.

import { BEACON_SPACING, SECTORS } from '../config.js';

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

/**
 * Advance timing for one car after its physics step. Returns a list of events ('lap', 'sector', 'best',
 * 'finish') for the HUD and effects.
 */
export function updateTiming(timing, car, track, raceTime, laps, overallBest) {
  const events = [];
  if (timing.prevLapDistance === null) timing.prevLapDistance = car.lapDistance;
  let delta = car.lapDistance - timing.prevLapDistance;
  if (delta < -track.length / 2) delta += track.length;
  if (delta > track.length / 2) delta -= track.length;
  timing.prevLapDistance = car.lapDistance;
  if (timing.finished) return events;
  timing.progress += delta;

  while (timing.progress >= (timing.beacons.length + 1) * BEACON_SPACING) timing.beacons.push(raceTime);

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

/** Live gap in seconds from `timing` back to `ahead` (the leader or the car in front), by shared beacon. */
export function gapBetween(ahead, timing) {
  const b = timing.beacons.length - 1;
  if (b < 0 || ahead.beacons.length <= b) return 0;
  return timing.beacons[b] - ahead.beacons[b];
}
