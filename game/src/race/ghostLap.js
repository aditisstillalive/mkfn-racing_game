// Time-trial ghost: records the player's line every few steps through each lap and keeps the fastest
// lap as a translucent ghost car that replays alongside the next attempts.

const EVERY = 4; // record one pose per this many simulation steps

export function createGhost() {
  return { recording: [], best: null, bestTime: Infinity, tick: 0 };
}

/** Record the car's pose for this step. */
export function recordGhost(ghost, car) {
  if (ghost.tick++ % EVERY === 0) ghost.recording.push(car.x, car.y, car.heading);
}

/** A lap finished in `lapTime`: keep it if it is the fastest, then start a fresh recording. */
export function closeGhostLap(ghost, lapTime) {
  if (lapTime < ghost.bestTime) {
    ghost.bestTime = lapTime;
    ghost.best = Float32Array.from(ghost.recording);
  }
  ghost.recording = [];
  ghost.tick = 0;
}

/** The ghost's pose `stepsIntoLap` simulation steps after its lap began, or null when it has none. */
export function ghostPose(ghost, stepsIntoLap) {
  if (!ghost.best) return null;
  const i = Math.floor(stepsIntoLap / EVERY) * 3;
  if (i + 2 >= ghost.best.length) return null;
  return { x: ghost.best[i], y: ghost.best[i + 1], heading: ghost.best[i + 2] };
}
