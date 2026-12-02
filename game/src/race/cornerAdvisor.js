// Corner advisor: the next corner ahead of a car, how far it is, how slow the car's own speed profile
// says to take it, and where the braking point is. The HUD turns this into the "NEXT TURN" panel that
// flashes BRAKE as you reach the marker, which teaches braking early instead of in the corner.

/** Next corner info for `car`, or null on a track without corners. */
export function nextCorner(race, car) {
  const { track } = race;
  if (!track.corners.length) return null;
  const here = car.trackIndex < 0 ? 0 : car.trackIndex;
  let best = null, bestAhead = Infinity;
  for (const corner of track.corners) {
    const ahead = (corner.start - here + track.count) % track.count;
    if (ahead < bestAhead) { bestAhead = ahead; best = corner; }
  }
  const profile = race.profiles[car.id];
  let target = Infinity;
  const len = (best.end - best.start + track.count) % track.count;
  for (let j = 0; j <= len; j++) target = Math.min(target, profile[(best.start + j) % track.count]);
  const distance = bestAhead * track.spacing;
  const speed = Math.abs(car.u);
  const decel = car.stats.brake * 0.8;
  const brakingDistance = speed > target ? (speed * speed - target * target) / (2 * decel) : 0;
  const severity = best.radius < 35 ? 'HAIRPIN' : best.radius < 60 ? 'SLOW' : best.radius < 110 ? 'MEDIUM' : 'FAST';
  return {
    corner: best,
    distance,
    target,
    brakingDistance,
    brakeNow: speed > target + 2 && distance < brakingDistance + 12,
    severity,
    direction: best.dir > 0 ? 'RIGHT' : 'LEFT',
  };
}
