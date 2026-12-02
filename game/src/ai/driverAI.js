// Rival drivers. Each aims at a point ahead on the racing line (further ahead the faster it goes), brakes
// to its car's speed profile so it is slowed before the corner rather than in it, picks a lane round a
// slower car in front, uses boost on straights, and gets a light pace adjustment from the race director
// so the field stays close. The same brain drives the player's car in the screenshot scenes.

import { clamp, wrapAngle } from '../core/mathUtil.js';

/** Per-driver mutable AI state. */
export function createDriverBrain(profile) {
  return {
    pace: profile.pace ?? 0.97,
    aggression: profile.aggression ?? 0.6,
    consistency: profile.consistency ?? 0.9,
    lane: 0,          // metres of offset from the racing line, chosen to pass or defend
    band: 1,          // field-closeness factor from the director
    stuck: 0,
    wobblePhase: (profile.number ?? 1) * 1.7,
    driftHappy: profile.driftHappy ?? (profile.aggression ?? 0.5) > 0.7,
  };
}

/**
 * Inputs for `car` this step. `race` provides the track, racing-line offsets, the car's speed profile
 * (race.profiles[car.id]) and the field (race.cars).
 */
export function driveWithAI(car, brain, race, dt) {
  const track = race.track;
  const n = track.count;
  const speed = Math.abs(car.u);
  const i = car.trackIndex < 0 ? 0 : car.trackIndex;

  // Lane choice: look for a car close ahead in our lane and move to the roomier side of it.
  let targetLane = 0;
  let blockedSpeed = Infinity;
  for (const other of race.cars) {
    if (other === car) continue;
    let ahead = other.lapDistance - car.lapDistance;
    if (ahead < -track.length / 2) ahead += track.length;
    if (ahead > track.length / 2) ahead -= track.length;
    if (ahead <= 0 || ahead > 16 + speed * 0.4) continue;
    const dl = other.lateral - (car.lateral);
    if (Math.abs(dl) > 3.2) continue;
    const roomLeft = track.halfWidth - other.lateral, roomRight = track.halfWidth + other.lateral;
    const side = roomLeft > roomRight ? 1 : -1;
    targetLane = side * clamp(3.4 - Math.abs(dl), 1.5, 3.4) * (0.6 + brain.aggression * 0.6);
    if (ahead < 9) blockedSpeed = Math.min(blockedSpeed, Math.abs(other.u) + 2 + brain.aggression * 3);
  }
  brain.lane += (targetLane - brain.lane) * Math.min(1, dt * 1.6);

  // Steering: aim at the racing line ahead, offset by the chosen lane.
  const look = Math.round((7 + speed * 0.42) / track.spacing);
  const k = (i + look) % n;
  const limit = track.halfWidth - 1.3;
  const off = clamp(race.lineOffsets[k] + brain.lane, -limit, limit);
  const tx = track.xs[k] + track.nx[k] * off, ty = track.ys[k] + track.ny[k] * off;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const err = wrapAngle(want - car.heading);
  let steer = clamp(err * 2.4 - car.yawRate * 0.12, -1, 1);

  // Speed: hold the profile just ahead, scaled by pace, wobble and the director's band.
  const profile = race.profiles[car.id];
  const wobble = 1 - (1 - brain.consistency) * 0.5 * (1 + Math.sin(race.time * 0.37 + brain.wobblePhase));
  const ahead = (i + Math.round((3 + speed * 0.05) / track.spacing)) % n;
  let target = profile[ahead] * brain.pace * brain.band * wobble;
  target = Math.min(target, blockedSpeed);
  let throttle = 1, brake = 0;
  if (speed > target + 0.8) {
    throttle = 0;
    brake = clamp((speed - target) / 5, 0.15, 1);
  } else if (speed > target - 1.5) throttle = 0.45;
  if (!car.onAsphalt) throttle *= 0.85;

  // Unstick: crawling against the barrier means back out and turn.
  if (speed < 1.5 && race.started) brain.stuck += dt; else brain.stuck = Math.max(0, brain.stuck - dt);
  if (brain.stuck > 1.2) {
    steer = -Math.sign(err) || 1;
    throttle = 0;
    brake = 1;
    if (brain.stuck > 2.6) brain.stuck = 0;
  }

  // Drift-happy drivers flick the handbrake into slow corners: rotation now, smoke and skid marks.
  const handbrake = brain.driftHappy && speed > 18 && target < speed * 0.8 && Math.abs(err) > 0.1 && brain.stuck === 0;

  const boost = speed > 25 && profile[(i + 20) % n] > car.stats.topSpeed * 0.95 && car.boostTank > 0.45;
  return { throttle, brake, steer, handbrake, boost };
}
