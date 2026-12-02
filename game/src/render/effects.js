// Visual feedback that reads without sound: tyre smoke and persistent skid marks when a car slides,
// dust when it runs wide, sparks on barrier scrapes and car contact, boost flames, finish confetti, and
// screen-space speed streaks that thicken with speed.

import { createRandom } from '../core/random.js';
import { worldVelocity } from '../physics/carPhysics.js';

const MAX_PARTICLES = 1800;
const MAX_SKIDS = 6000;

export function createEffects(seed = 1) {
  return {
    rand: createRandom(seed),
    particles: [],
    skids: new Float32Array(MAX_SKIDS * 5), // x0 y0 x1 y1 alpha
    skidHead: 0,
    skidCount: 0,
    skidTotal: 0, // every segment ever laid (the tile cache burns new ones in)
    tiles: null,
    lastWheels: new Map(),
    streaks: [],
  };
}

function rearWheels(car) {
  const c = Math.cos(car.heading), s = Math.sin(car.heading);
  const bx = car.x - c * car.stats.length * 0.3, by = car.y - s * car.stats.length * 0.3;
  const hw = car.stats.width * 0.4;
  return [bx - s * hw, by + c * hw, bx + s * hw, by - c * hw];
}

function addSkid(fx, x0, y0, x1, y1, a) {
  const k = fx.skidHead * 5;
  fx.skids[k] = x0; fx.skids[k + 1] = y0; fx.skids[k + 2] = x1; fx.skids[k + 3] = y1; fx.skids[k + 4] = a;
  fx.skidHead = (fx.skidHead + 1) % MAX_SKIDS;
  fx.skidCount = Math.min(MAX_SKIDS, fx.skidCount + 1);
  fx.skidTotal++;
}

function spawn(fx, p) {
  if (fx.particles.length >= MAX_PARTICLES) fx.particles.shift();
  fx.particles.push(p);
}

/** Emit effects for this step from every car's state and the contacts. */
export function emitRaceEffects(fx, race, dt, smokeColor = '220,220,220') {
  const rand = fx.rand;
  for (const car of race.cars) {
    const wheels = rearWheels(car);
    const prev = fx.lastWheels.get(car.id);
    const speed = Math.hypot(car.u, car.v);
    if (prev && car.skidding && speed > 3) {
      const a = Math.min(0.55, 0.18 + car.slip * 0.04);
      addSkid(fx, prev[0], prev[1], wheels[0], wheels[1], a);
      addSkid(fx, prev[2], prev[3], wheels[2], wheels[3], a);
      if (rand() < 0.22 + Math.min(0.3, car.slip * 0.03)) {
        const w = rand() < 0.5 ? 0 : 2;
        spawn(fx, { kind: 'smoke', x: wheels[w], y: wheels[w + 1], vx: (rand() - 0.5) * 2, vy: (rand() - 0.5) * 2, life: 1.0, age: 0, size: 0.45 + rand() * 0.4, color: smokeColor });
      }
    }
    if (!car.onAsphalt && speed > 6 && rand() < 0.35) {
      const { vx, vy } = worldVelocity(car);
      spawn(fx, { kind: 'dust', x: wheels[0], y: wheels[1], vx: -vx * 0.1 + (rand() - 0.5) * 3, vy: -vy * 0.1 + (rand() - 0.5) * 3, life: 0.9, age: 0, size: 0.5 + rand() * 0.6, color: race.track.def.palette.runoff });
    }
    if (car.scrape > 0.3 && speed > 4) {
      for (let k = 0; k < 3; k++) {
        const { vx, vy } = worldVelocity(car);
        spawn(fx, { kind: 'spark', x: car.x + (rand() - 0.5) * 2, y: car.y + (rand() - 0.5) * 2, vx: vx * 0.6 + (rand() - 0.5) * 14, vy: vy * 0.6 + (rand() - 0.5) * 14, life: 0.35 + rand() * 0.25, age: 0, size: 0.15 });
      }
    }
    if (car.draft > 0.25 && rand() < car.draft * 0.9) {
      // slipstream: air streaming past the following car
      const { vx, vy } = worldVelocity(car);
      const c = Math.cos(car.heading), s = Math.sin(car.heading);
      const side = (rand() - 0.5) * car.stats.width * 1.6;
      spawn(fx, { kind: 'wind', x: car.x + c * car.stats.length * 0.6 - s * side, y: car.y + s * car.stats.length * 0.6 + c * side, vx: vx * 0.55, vy: vy * 0.55, life: 0.3, age: 0, size: 0.1 });
    }
    if (car.boosting) {
      const c = Math.cos(car.heading), s = Math.sin(car.heading);
      spawn(fx, { kind: 'flame', x: car.x - c * car.stats.length * 0.55, y: car.y - s * car.stats.length * 0.55, vx: -c * 10 + (rand() - 0.5) * 2, vy: -s * 10 + (rand() - 0.5) * 2, life: 0.22, age: 0, size: 0.6 });
    }
    fx.lastWheels.set(car.id, wheels);
  }
  for (const hit of race.contacts) {
    for (let k = 0; k < Math.min(10, 2 + hit.force); k++) {
      spawn(fx, { kind: 'spark', x: hit.x, y: hit.y, vx: (rand() - 0.5) * 18, vy: (rand() - 0.5) * 18, life: 0.3 + rand() * 0.3, age: 0, size: 0.15 });
    }
  }
  updateParticles(fx, dt);
}

/** Celebrate the finish: confetti over the line. */
export function emitConfetti(fx, x, y, count = 120) {
  const colours = ['#ff5a1f', '#ffc23d', '#3ddc84', '#3fb6ff', '#b46cff', '#ffffff'];
  for (let k = 0; k < count; k++) {
    const a = fx.rand() * Math.PI * 2, v = 4 + fx.rand() * 14;
    spawn(fx, { kind: 'confetti', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2.5 + fx.rand(), age: 0, size: 0.5, color: colours[k % colours.length], spin: fx.rand() * 6 });
  }
}

export function updateParticles(fx, dt) {
  const ps = fx.particles;
  let w = 0;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    p.age += dt;
    if (p.age >= p.life) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const drag = p.kind === 'spark' ? 0.9 : p.kind === 'confetti' ? 0.97 : 0.95;
    p.vx *= Math.pow(drag, dt * 60);
    p.vy *= Math.pow(drag, dt * 60);
    ps[w++] = p;
  }
  ps.length = w;
}

/** Smoke, dust, sparks, flames and confetti (over cars). */
export function paintParticles(ctx, fx) {
  for (const p of fx.particles) {
    const t = p.age / p.life;
    if (t >= 1) continue;
    if (p.kind === 'smoke' || p.kind === 'dust') {
      const r = p.size * (1 + t * 2.4);
      ctx.fillStyle = `rgba(${p.kind === 'smoke' ? p.color : hexToRgb(p.color)}, ${(1 - t) * (p.kind === 'smoke' ? 0.26 : 0.4)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.strokeStyle = `rgba(255, ${200 - t * 120}, 60, ${1 - t})`;
      ctx.lineWidth = 0.18;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      ctx.stroke();
    } else if (p.kind === 'wind') {
      ctx.strokeStyle = `rgba(235, 245, 255, ${(1 - t) * 0.55})`;
      ctx.lineWidth = 0.14;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09);
      ctx.stroke();
    } else if (p.kind === 'flame') {
      ctx.fillStyle = `rgba(${120 + (1 - t) * 135}, ${180 * (1 - t) + 60}, 255, ${(1 - t) * 0.85})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin + p.age * 8);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 1 - t;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
}

const rgbCache = new Map();
function hexToRgb(hex) {
  if (!rgbCache.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    rgbCache.set(hex, `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`);
  }
  return rgbCache.get(hex);
}

/** Screen-space speed streaks at the frame edges; `speed` in m/s. Drawn with an identity transform. */
export function paintSpeedStreaks(ctx, w, h, speed, heading, time) {
  const strength = Math.min(1.2, Math.max(0, (speed - 26) / 40));
  if (strength <= 0) return;
  const rand = createRandom(Math.floor(time * 30));
  ctx.lineCap = 'round';
  const c = Math.cos(heading), s = Math.sin(heading);
  const count = Math.floor(18 + strength * 40);
  for (let k = 0; k < count; k++) {
    // streaks run against the direction of travel, mostly near the edges
    const edge = rand();
    let x, y;
    if (edge < 0.5) { x = rand() < 0.5 ? rand() * w * 0.18 : w - rand() * w * 0.18; y = rand() * h; }
    else { y = rand() < 0.5 ? rand() * h * 0.18 : h - rand() * h * 0.18; x = rand() * w; }
    const len = (40 + rand() * 90) * strength;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.06 + strength * 0.14 * rand()})`;
    ctx.lineWidth = 1 + rand() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - c * len, y - s * len);
    ctx.stroke();
  }
}
