// Player telemetry: a speed trace by distance for the current, last and best laps (drawn live in the HUD
// and on the results screen), a rolling throttle/brake history, and the friction-circle G readings.

const BIN = 10; // metres per speed-trace sample
const HISTORY = 360; // input history samples (about 6 s at 60 Hz)

export function createTelemetry(track) {
  const bins = Math.ceil(track.length / BIN);
  return {
    bins,
    current: new Float32Array(bins),
    last: null,
    best: null,
    bestTime: Infinity,
    throttle: new Float32Array(HISTORY),
    brake: new Float32Array(HISTORY),
    speed: new Float32Array(HISTORY),
    head: 0,
    gx: 0,
    gy: 0,
    topSpeed: 0,
    raceTrace: [],
  };
}

/** Record one sample for the player's car. */
export function recordTelemetry(tel, car, tick) {
  const speed = Math.hypot(car.u, car.v);
  const bin = Math.min(tel.bins - 1, Math.floor(car.lapDistance / BIN));
  tel.current[bin] = speed;
  tel.gx += (car.gForceX - tel.gx) * 0.1;
  tel.gy += (car.gForceY - tel.gy) * 0.1;
  tel.topSpeed = Math.max(tel.topSpeed, speed);
  if (tick % 2 === 0) {
    tel.head = (tel.head + 1) % HISTORY;
    tel.throttle[tel.head] = car.throttle;
    tel.brake[tel.head] = car.brake;
    tel.speed[tel.head] = speed;
  }
}

/** Close a lap: the current trace becomes the last (and maybe best) lap. */
export function closeTelemetryLap(tel, lapTime) {
  tel.last = Float32Array.from(tel.current);
  if (lapTime < tel.bestTime) {
    tel.bestTime = lapTime;
    tel.best = tel.last;
  }
  tel.raceTrace.push(tel.last);
}

export const TELEMETRY_HISTORY = HISTORY;
export const TELEMETRY_BIN = BIN;
