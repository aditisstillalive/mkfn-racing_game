// Vehicle dynamics: a top-down slip model. Each step the car's heading turns at the yaw rate its steering
// asks for; the tyres can only pull the velocity round with so much lateral force (grip x g), so asking for
// more than that makes the car slide: a drift that scrubs speed, lays skid marks and charges the boost.
// The surface under the car (asphalt or run-off) sets grip and drag; the barrier stops the car and scrapes.

import { G, RUNOFF_WIDTH } from '../config.js';
import { approach, clamp } from '../core/mathUtil.js';
import { locateOnTrack } from '../track/trackGeometry.js';

const STEER_RATE = 5.5;       // how fast the wheel turns toward the input, per second
const MAX_STEER = 0.62;       // full lock at walking pace, radians
const STEER_FALLOFF = 24;     // speed (m/s) at which lock halves
const BOOST_DRAIN = 0.32;     // tank per second while boosting
const BOOST_REFILL = 0.035;   // tank per second, always
const DRIFT_CHARGE = 0.018;   // extra tank per second per m/s of slide
const WALL_RESTITUTION = 0.25;
const LOC = {};

/** A car on the grid: physical state plus the race bookkeeping the director fills in. */
export function createCar(id, stats, livery, x, y, heading) {
  return {
    id, stats, livery,
    x, y, heading,
    u: 0, v: 0, yawRate: 0, steer: 0,
    throttle: 0, brake: 0, handbrake: false, boosting: false, boostTank: 0.6,
    onAsphalt: true, slip: 0, skidding: false, scrape: 0, contact: 0, offroadDust: 0,
    draft: 0,   // 0..1, slipstream from a car close ahead (set by the race director)
    damage: 0,  // 0..1, from barrier hits and contact; costs top speed
    trackIndex: -1, lateral: 0, lapDistance: 0,
    gForceX: 0, gForceY: 0,
  };
}

/** How loose a circuit's surface is: 0 on clean tarmac, 1 on sheet ice. */
function looseness(def) {
  return clamp((1 - def.grip) / 0.3, 0, 1);
}

/** The surface's traction for this class: off-road classes keep theirs on dirt and snow, slicks lose it. */
export function surfaceTraction(stats, def) {
  return def.grip + (1 - def.grip) * (stats.offroad * 1.3 - 0.4);
}

/** A class's own grip on this surface: on loose ground tyre compound matters less, so classes converge. */
export function classGripOn(stats, def) {
  return stats.grip + (1 - stats.grip) * looseness(def) * 0.7;
}

/** Speed in m/s, whatever the direction of travel. */
export function carSpeed(car) {
  return Math.hypot(car.u, car.v);
}

/** World-frame velocity of a car. */
export function worldVelocity(car) {
  const c = Math.cos(car.heading), s = Math.sin(car.heading);
  return { vx: c * car.u - s * car.v, vy: s * car.u + c * car.v };
}

/** Set a car's velocity from world-frame components. */
export function setWorldVelocity(car, vx, vy) {
  const c = Math.cos(car.heading), s = Math.sin(car.heading);
  car.u = c * vx + s * vy;
  car.v = -s * vx + c * vy;
}

/**
 * Advance one car by `dt` under `input` ({ throttle, brake, steer, handbrake, boost }) on `track`.
 * `surface` is the track's surface grip already blended for this car class.
 */
export function stepCar(car, input, track, dt) {
  const st = car.stats;
  const def = track.def;
  const loc = locateOnTrack(track, car.x, car.y, car.trackIndex, LOC);
  car.trackIndex = loc.index;
  car.lapDistance = loc.distance;
  car.lateral = loc.lateral;
  car.onAsphalt = Math.abs(loc.lateral) <= track.halfWidth + 0.4;

  // Surface: a class with off-road skill keeps more of its grip on loose tracks and on the run-off.
  const traction = surfaceTraction(st, def);
  const offGrip = def.offroadGrip + (1 - def.offroadGrip) * st.offroad * 0.6;
  const grip = car.onAsphalt ? classGripOn(st, def) * traction : st.grip * offGrip;
  const offDrag = car.onAsphalt ? 0 : (1 - st.offroad * 0.7) * 0.11;

  car.throttle = input.throttle;
  car.brake = input.brake;
  car.handbrake = input.handbrake;

  // Boost: a tank that drains while used and refills slowly, faster while drifting.
  car.boosting = input.boost && car.boostTank > 0.02 && input.throttle > 0;
  if (car.boosting) car.boostTank = Math.max(0, car.boostTank - BOOST_DRAIN * dt);
  car.boostTank = Math.min(st.boostCap ?? 1, car.boostTank + (BOOST_REFILL + Math.abs(car.v) * DRIFT_CHARGE) * dt);

  // Longitudinal: engine falls off toward top speed; brakes; drag; run-off drag.
  const top = st.topSpeed * (car.boosting ? 1.12 : 1) * (1 + 0.05 * car.draft) * (1 - 0.12 * car.damage);
  const ratio = clamp(car.u / top, 0, 1.2);
  const wheelspin = Math.min(1, (car.onAsphalt ? traction : offGrip) / 0.95);
  const engine = st.accel * wheelspin * (car.boosting ? 1.55 : 1) * (1 - ratio * ratio);
  const u0 = car.u;
  if (input.throttle > 0) car.u += engine * input.throttle * dt;
  if (input.brake > 0) {
    if (car.u > 0.5) car.u = Math.max(0, car.u - st.brake * Math.min(1, grip + 0.2) * input.brake * dt);
    else car.u = Math.max(-9, car.u - 5 * input.brake * dt);
  }
  if (input.handbrake) car.u = approach(car.u, 0, 3.5 * dt);
  const coast = 0.35 + (0.00055 * car.u * car.u * (1 - 0.45 * car.draft)) / (st.aero ?? 1) + offDrag * Math.abs(car.u) * 4;
  car.u = approach(car.u, 0, coast * dt);

  // Steering and yaw.
  car.steer = approach(car.steer, input.steer, STEER_RATE * dt);
  const speed = Math.abs(car.u);
  const lock = (MAX_STEER * car.steer) / (1 + speed / STEER_FALLOFF);
  const wheelbase = st.length * 0.6;
  let yawTarget = (car.u * Math.tan(lock)) / wheelbase;
  const latLimit = grip * G * 1.35 * (st.aero ?? 1);
  const yawCap = (latLimit * (1.1 + st.drift * 0.35)) / Math.max(speed, 3);
  yawTarget = clamp(yawTarget, -yawCap, yawCap);
  if (input.handbrake && speed > 8) yawTarget *= 1.45 + st.drift * 0.5;
  car.yawRate += (yawTarget - car.yawRate) * Math.min(1, (6 + grip * 6) * dt);
  const dTheta = car.yawRate * dt;
  car.heading += dTheta;

  // The velocity does not turn with the body by itself: rotate it into the new frame...
  const cu = Math.cos(dTheta), sn = Math.sin(dTheta);
  const u = car.u * cu + car.v * sn;
  let v = -car.u * sn + car.v * cu;
  // ...then the tyres pull it back toward the heading, up to their lateral limit (less once sliding).
  const sliding = Math.abs(v) > 1.8;
  const tyre = latLimit * (sliding ? 1 - st.drift * 0.45 : 1) * (input.handbrake ? 0.4 : 1);
  v = approach(v, 0, tyre * dt);
  car.u = u - Math.abs(v) * 0.35 * dt * Math.sign(u); // sliding scrubs speed
  car.v = v;

  car.slip = Math.abs(car.v);
  car.skidding = car.slip > 2.4 || (input.handbrake && speed > 8) || (input.brake > 0.9 && speed > 30 && grip < 0.95);
  car.offroadDust = car.onAsphalt ? 0 : speed;

  const { vx, vy } = worldVelocity(car);
  car.x += vx * dt;
  car.y += vy * dt;

  car.gForceX = (car.u - u0) / dt / G;
  car.gForceY = (car.u * car.yawRate) / G;

  car.scrape = Math.max(0, car.scrape - dt * 3);
  hitBarrier(car, track);
}

/** Keep the car inside the barrier: push it back, bounce the outward velocity and scrape the rest. */
function hitBarrier(car, track) {
  const limit = track.halfWidth + RUNOFF_WIDTH - car.stats.width * 0.5;
  locateOnTrack(track, car.x, car.y, car.trackIndex, LOC);
  car.trackIndex = LOC.index;
  car.lateral = LOC.lateral;
  if (Math.abs(car.lateral) <= limit) return;
  const side = Math.sign(car.lateral);
  const i = car.trackIndex;
  const nx = track.nx[i] * side, ny = track.ny[i] * side; // outward
  const over = Math.abs(car.lateral) - limit;
  car.x -= nx * over;
  car.y -= ny * over;
  car.lateral = side * limit;
  const vel = worldVelocity(car);
  const vn = vel.vx * nx + vel.vy * ny;
  if (vn > 0) {
    let vx = vel.vx - (1 + WALL_RESTITUTION) * vn * nx;
    let vy = vel.vy - (1 + WALL_RESTITUTION) * vn * ny;
    const keep = 1 - Math.min(0.35, vn * 0.025) - 0.004;
    vx *= keep; vy *= keep;
    setWorldVelocity(car, vx, vy);
    car.scrape = Math.min(1.5, car.scrape + 0.25 + vn * 0.08);
    car.damage = Math.min(1, car.damage + vn * 0.0035);
    car.yawRate *= 0.6;
  } else {
    car.scrape = Math.min(1.5, car.scrape + 0.05);
  }
}
