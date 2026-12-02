// The racing line and its braking profile. The line is the minimum-curvature path inside the asphalt (so
// it swings out-in-out through corners); the profile is the fastest speed a car can hold along it given its
// grip, braking and top speed, found with a cornering limit and a backward braking pass. AI drivers aim at
// the line and lift or brake to the profile, which is what makes them brake early for real corners.

import { G } from '../config.js';
import { curvatureOf } from './trackGeometry.js';

const COARSE = 4; // racing line is solved on every 4th sample, then interpolated
const ITERATIONS = 900;
const EDGE_MARGIN = 1.6;

/** Lateral offsets (+ left) of the minimum-curvature line, one per track sample. */
export function solveRacingLine(track) {
  const m = Math.floor(track.count / COARSE);
  const cx = new Float64Array(m), cy = new Float64Array(m), nx = new Float64Array(m), ny = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const k = i * COARSE;
    cx[i] = track.xs[k]; cy[i] = track.ys[k]; nx[i] = track.nx[k]; ny[i] = track.ny[k];
  }
  const limit = track.halfWidth - EDGE_MARGIN;
  const off = new Float64Array(m);
  const px = Float64Array.from(cx), py = Float64Array.from(cy);
  for (let it = 0; it < ITERATIONS; it++) {
    for (let i = 0; i < m; i++) {
      const a = (i - 2 + m) % m, b = (i - 1 + m) % m, c = (i + 1) % m, d = (i + 2) % m;
      // the point that zeroes the local fourth difference: minimises bending, not just length
      const tx = (-px[a] + 4 * px[b] + 4 * px[c] - px[d]) / 6;
      const ty = (-py[a] + 4 * py[b] + 4 * py[c] - py[d]) / 6;
      let o = (tx - cx[i]) * nx[i] + (ty - cy[i]) * ny[i];
      o = Math.max(-limit, Math.min(limit, o));
      off[i] = o;
      px[i] = cx[i] + nx[i] * o;
      py[i] = cy[i] + ny[i] * o;
    }
  }
  const offsets = new Float32Array(track.count);
  for (let k = 0; k < track.count; k++) {
    const i = Math.floor(k / COARSE) % m, j = (i + 1) % m;
    const t = (k % COARSE) / COARSE;
    offsets[k] = off[i] * (1 - t) + off[j] * t;
  }
  return offsets;
}

/** World positions and curvature of the racing line. */
export function racingLinePath(track, offsets) {
  const x = new Float32Array(track.count), y = new Float32Array(track.count);
  for (let i = 0; i < track.count; i++) {
    x[i] = track.xs[i] + track.nx[i] * offsets[i];
    y[i] = track.ys[i] + track.ny[i] * offsets[i];
  }
  const raw = curvatureOf(x, y, 5);
  const k = new Float32Array(track.count);
  for (let i = 0; i < track.count; i++) {
    let sum = 0;
    for (let j = -3; j <= 3; j++) sum += raw[(i + j + track.count) % track.count];
    k[i] = sum / 7;
  }
  return { x, y, curvature: k };
}

/**
 * Target speed (m/s) at every sample for a car with `grip` (surface already folded in), `brake` (m/s^2)
 * and `topSpeed`: cornering limit sqrt(mu g / k), then a backward pass so the car can brake in time.
 */
export function speedProfile(track, line, grip, brake, topSpeed) {
  const n = track.count;
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = Math.abs(line.curvature[i]);
    v[i] = Math.min(topSpeed, k > 1e-5 ? Math.sqrt((grip * G * 1.25) / k) : topSpeed);
  }
  const ds = track.spacing;
  for (let pass = 0; pass < 2; pass++) {
    for (let j = n - 1; j >= 0; j--) {
      const i = j, next = (j + 1) % n;
      const reachable = Math.sqrt(v[next] * v[next] + 2 * brake * 0.8 * ds);
      if (v[i] > reachable) v[i] = reachable;
    }
  }
  return v;
}
