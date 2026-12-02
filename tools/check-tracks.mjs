// Validates every circuit: lap length, corner count, and that no two distant parts of the lap overlap.
import { TRACKS } from '../game/src/data/tracks.js';
import { buildTrack } from '../game/src/track/trackGeometry.js';
import { solveRacingLine, racingLinePath, speedProfile } from '../game/src/track/racingLine.js';
import { TRACK_WIDTH, RUNOFF_WIDTH } from '../game/src/config.js';
let bad = 0;
/** Minimum gap between centre-line samples that are far apart along the lap (catches overlapping layouts). */
function closestApproach(track) {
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

for (const def of TRACKS) {
  const t = buildTrack(def);
  const gap = closestApproach(t);
  const line = racingLinePath(t, solveRacingLine(t));
  const v = speedProfile(t, line, def.grip, 15, 76);
  let lap = 0; for (let i = 0; i < t.count; i++) lap += t.spacing / v[i];
  let minR = Infinity; for (let i = 0; i < t.count; i++) minR = Math.min(minR, 1 / Math.max(1e-6, Math.abs(t.curvature[i])));
  // barriers sit halfWidth + runoff from the centre: a tighter radius folds the inside barrier into a loop
  const ok = gap > TRACK_WIDTH + RUNOFF_WIDTH * 2 + 4 && minR > TRACK_WIDTH / 2 + RUNOFF_WIDTH + 2;
  if (!ok) bad++;
  console.log(`${ok ? 'ok ' : 'BAD'} ${def.name.padEnd(16)} ${(t.length / 1000).toFixed(2)} km  corners ${t.corners.length}  closest ${gap.toFixed(1)} m  min radius ${minR.toFixed(1)} m  ideal lap ${lap.toFixed(1)} s  min v ${(Math.min(...v) * 3.6).toFixed(0)} km/h`);
}
process.exitCode = bad ? 1 : 0;
