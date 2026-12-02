// Turns a circuit's control points into a sampled closed centre line: positions, tangents, normals, signed
// curvature and distance every TRACK_SAMPLE_SPACING metres, plus edge polylines, sectors, corners and a
// fast "where am I on the track" lookup used by physics, AI and timing.

import { TRACK_SAMPLE_SPACING, TRACK_WIDTH, RUNOFF_WIDTH, KERB_CURVATURE, SECTORS } from '../config.js';

/** Point on a closed uniform Catmull-Rom spline through `pts` at parameter u in [0, n). */
function catmullRom(pts, u) {
  const n = pts.length;
  const i = Math.floor(u);
  const t = u - i;
  const p0 = pts[(i - 1 + n) % n], p1 = pts[i % n], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
  const t2 = t * t, t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

/** Resample a closed polyline to points `spacing` apart along its length. */
function resampleClosed(poly, spacing) {
  const lengths = [0];
  for (let i = 1; i <= poly.length; i++) {
    const a = poly[i - 1], b = poly[i % poly.length];
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = lengths[poly.length];
  const count = Math.round(total / spacing);
  const out = [];
  let seg = 0;
  for (let k = 0; k < count; k++) {
    const d = (k / count) * total;
    while (lengths[seg + 1] < d) seg++;
    const a = poly[seg], b = poly[(seg + 1) % poly.length];
    const t = (d - lengths[seg]) / (lengths[seg + 1] - lengths[seg] || 1);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return { points: out, length: total };
}

/** Signed curvature at every point of a closed polyline (circle through neighbours `reach` apart). */
export function curvatureOf(xs, ys, reach = 3) {
  const n = xs.length;
  const k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - reach + n) % n, c = (i + reach) % n;
    const ax = xs[a], ay = ys[a], bx = xs[i], by = ys[i], cx = xs[c], cy = ys[c];
    const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    const ab = Math.hypot(bx - ax, by - ay), bc = Math.hypot(cx - bx, cy - by), ca = Math.hypot(ax - cx, ay - cy);
    k[i] = (2 * cross) / (ab * bc * ca || 1);
  }
  return k;
}

/** Build the sampled circuit for a track definition from data/tracks.js. */
export function buildTrack(def) {
  const dense = [];
  const n = def.points.length;
  for (let u = 0; u < n; u += 0.02) dense.push(catmullRom(def.points, u));
  const { points, length } = resampleClosed(dense, TRACK_SAMPLE_SPACING);
  const count = points.length;
  const xs = new Float32Array(count), ys = new Float32Array(count);
  const tx = new Float32Array(count), ty = new Float32Array(count);
  const nx = new Float32Array(count), ny = new Float32Array(count);
  const s = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    xs[i] = points[i][0];
    ys[i] = points[i][1];
  }
  for (let i = 0; i < count; i++) {
    const a = (i - 1 + count) % count, b = (i + 1) % count;
    const dx = xs[b] - xs[a], dy = ys[b] - ys[a];
    const len = Math.hypot(dx, dy) || 1;
    tx[i] = dx / len;
    ty[i] = dy / len;
    nx[i] = -ty[i]; // normal: left of travel in a y-down world
    ny[i] = tx[i];
    s[i] = (i / count) * length;
  }
  const curvature = curvatureOf(xs, ys, 4);
  const half = TRACK_WIDTH / 2;
  const edge = (off) => {
    const ex = new Float32Array(count), ey = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      ex[i] = xs[i] + nx[i] * off;
      ey[i] = ys[i] + ny[i] * off;
    }
    return { x: ex, y: ey };
  };
  const track = {
    def,
    count,
    length,
    spacing: length / count,
    xs, ys, tx, ty, nx, ny, s, curvature,
    halfWidth: half,
    left: edge(half),
    right: edge(-half),
    wallLeft: edge(half + RUNOFF_WIDTH),
    wallRight: edge(-half - RUNOFF_WIDTH),
    bounds: boundsOf(xs, ys, half + RUNOFF_WIDTH),
    sectorStarts: Array.from({ length: SECTORS }, (_, k) => Math.floor((k * count) / SECTORS)),
  };
  track.corners = findCorners(track);
  track.kerbs = findKerbs(track);
  return track;
}

function boundsOf(xs, ys, pad) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    minX = Math.min(minX, xs[i]); maxX = Math.max(maxX, xs[i]);
    minY = Math.min(minY, ys[i]); maxY = Math.max(maxY, ys[i]);
  }
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}

/** Corners: runs of samples whose curvature passes KERB_CURVATURE, each with its apex index and direction. */
function findCorners(track) {
  const runs = findRuns(track, KERB_CURVATURE * 1.3);
  return runs.map((run, i) => {
    let apex = run.start, peak = 0;
    for (let j = 0; j < run.len; j++) {
      const idx = (run.start + j) % track.count;
      if (Math.abs(track.curvature[idx]) > peak) { peak = Math.abs(track.curvature[idx]); apex = idx; }
    }
    return { number: i + 1, start: run.start, end: (run.start + run.len) % track.count, apex, radius: 1 / peak, dir: Math.sign(track.curvature[apex]) };
  });
}

/** Kerb runs: samples curving beyond KERB_CURVATURE, kerbed on both edges. */
function findKerbs(track) {
  return findRuns(track, KERB_CURVATURE).map((r) => ({ start: (r.start - 4 + track.count) % track.count, len: r.len + 8 }));
}

function findRuns(track, threshold) {
  const runs = [];
  const n = track.count;
  let first = 0;
  while (first < n && Math.abs(track.curvature[first]) > threshold) first++;
  let i = 0;
  while (i < n) {
    const idx = (first + i) % n;
    if (Math.abs(track.curvature[idx]) > threshold) {
      let len = 0;
      while (len < n && Math.abs(track.curvature[(idx + len) % n]) > threshold) len++;
      if (len >= 3) runs.push({ start: idx, len });
      i += len;
    } else i++;
  }
  return runs;
}

/**
 * Where a world point lies on the track: nearest sample index, lateral offset from the centre (+ is left),
 * and the distance along the lap. Searches near `hint` when given, the whole lap otherwise.
 */
export function locateOnTrack(track, x, y, hint = -1, out = {}) {
  const n = track.count;
  let best = -1, bestD = Infinity;
  if (hint < 0) {
    for (let i = 0; i < n; i++) {
      const d = (track.xs[i] - x) ** 2 + (track.ys[i] - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  } else {
    for (let j = -30; j <= 30; j++) {
      const i = (hint + j + n) % n;
      const d = (track.xs[i] - x) ** 2 + (track.ys[i] - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  const dx = x - track.xs[best], dy = y - track.ys[best];
  const along = dx * track.tx[best] + dy * track.ty[best];
  out.index = best;
  out.lateral = dx * track.nx[best] + dy * track.ny[best];
  out.distance = (track.s[best] + along + track.length) % track.length;
  return out;
}

/** Minimum gap between centre-line samples that are far apart along the lap (catches overlapping layouts). */
export function closestApproach(track) {
  let min = Infinity;
  const skip = Math.ceil(80 / track.spacing);
  for (let i = 0; i < track.count; i += 2) {
    for (let j = i + skip; j < track.count - (i < skip ? skip - i : 0); j += 2) {
      const d = Math.hypot(track.xs[i] - track.xs[j], track.ys[i] - track.ys[j]);
      if (d < min) min = d;
    }
  }
  return min;
}
