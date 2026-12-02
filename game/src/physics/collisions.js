// Car-to-car contact. Each body is two circles (nose and tail); overlapping cars are pushed apart in
// proportion to mass and trade momentum along the contact normal, which is what lets a rival lean on you
// into a corner. Contacts are reported so effects.js can throw sparks.

import { worldVelocity, setWorldVelocity } from './carPhysics.js';

const RESTITUTION = 0.3;

function circlesOf(car) {
  const c = Math.cos(car.heading), s = Math.sin(car.heading);
  const r = car.stats.width * 0.55;
  const off = car.stats.length * 0.26;
  return [
    { x: car.x + c * off, y: car.y + s * off, r },
    { x: car.x - c * off, y: car.y - s * off, r },
  ];
}

/** Resolve every overlapping pair; returns contact points [{x, y, force}]. */
export function resolveCarContacts(cars) {
  const contacts = [];
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      if (Math.abs(a.x - b.x) > 7 || Math.abs(a.y - b.y) > 7) continue;
      const ca = circlesOf(a), cb = circlesOf(b);
      for (const p of ca) {
        for (const q of cb) {
          const dx = q.x - p.x, dy = q.y - p.y;
          const dist = Math.hypot(dx, dy);
          const overlap = p.r + q.r - dist;
          if (overlap <= 0 || dist < 1e-4) continue;
          const nx = dx / dist, ny = dy / dist;
          const ma = a.stats.mass, mb = b.stats.mass, total = ma + mb;
          a.x -= nx * overlap * (mb / total); a.y -= ny * overlap * (mb / total);
          b.x += nx * overlap * (ma / total); b.y += ny * overlap * (ma / total);
          const va = worldVelocity(a), vb = worldVelocity(b);
          const rel = (vb.vx - va.vx) * nx + (vb.vy - va.vy) * ny;
          if (rel < 0) {
            const impulse = (-(1 + RESTITUTION) * rel) / (1 / ma + 1 / mb);
            setWorldVelocity(a, va.vx - (impulse / ma) * nx, va.vy - (impulse / ma) * ny);
            setWorldVelocity(b, vb.vx + (impulse / mb) * nx, vb.vy + (impulse / mb) * ny);
            a.contact = b.contact = Math.min(1, -rel * 0.12 + 0.2);
            a.damage = Math.min(1, a.damage - rel * 0.002);
            b.damage = Math.min(1, b.damage - rel * 0.002);
            contacts.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, force: -rel });
          }
        }
      }
    }
  }
  return contacts;
}
