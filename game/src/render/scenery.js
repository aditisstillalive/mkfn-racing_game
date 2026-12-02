// Seeded trackside scenery for a circuit: trees, grandstands along the main straight, billboards, rocks,
// neon lamps and marshal posts, each placed clear of the barriers. Generated once per track.

import { RUNOFF_WIDTH } from '../config.js';
import { createRandom, hashString, between } from '../core/random.js';

const SPONSORS = ['KERBFIRE', 'APEXLINE', 'NORTHWIND TYRES', 'VOLTSPARK', 'REDLINE COLA', 'GRIDWORKS', 'HALCYON FUEL', 'TORQUE & CO'];

function clearOfTrack(track, x, y, clearance) {
  const c2 = clearance * clearance;
  for (let i = 0; i < track.count; i += 2) {
    const dx = track.xs[i] - x, dy = track.ys[i] - y;
    if (dx * dx + dy * dy < c2) return false;
  }
  return true;
}

/** All scenery props for `track`, sorted so tall things draw last. */
export function buildScenery(track) {
  const def = track.def;
  const rand = createRandom(hashString(def.id));
  const wall = track.halfWidth + RUNOFF_WIDTH;
  const props = [];
  const scatter = (count, kind, near, far, sizeLo, sizeHi, align = false) => {
    let tries = 0;
    while (count > 0 && tries++ < count * 30) {
      const i = Math.floor(rand() * track.count);
      const side = rand() < 0.5 ? -1 : 1;
      const off = side * (wall + between(rand, near, far));
      const x = track.xs[i] + track.nx[i] * off + between(rand, -6, 6);
      const y = track.ys[i] + track.ny[i] * off + between(rand, -6, 6);
      const size = between(rand, sizeLo, sizeHi);
      if (!clearOfTrack(track, x, y, wall + size * (align ? 0.8 : 1) + 1.5)) continue;
      if (align && props.some((p) => p.align && Math.hypot(p.x - x, p.y - y) < (p.size + size) * 0.75)) continue;
      const angle = align ? Math.atan2(track.ty[i], track.tx[i]) : rand() * Math.PI * 2;
      props.push({ kind, x, y, size, seed: rand(), angle, align });
      count--;
    }
  };
  const sc = def.scenery;
  scatter(sc.mesas ?? 0, 'mesa', 14, 70, 10, 22);
  scatter(sc.blocks ?? 0, 'block', 4, 70, 9, 20, true);
  scatter(sc.containers ?? 0, 'containers', 3, 40, 6, 9, true);
  scatter(sc.trees, 'tree', 4, 60, 2.2, 4.6);
  scatter(sc.rocks, 'rock', 2, 45, 1.2, 3.4);
  scatter(sc.cacti ?? 0, 'cactus', 2, 50, 0.8, 1.6);
  scatter(sc.lamps, 'lamp', 1.5, 4, 0.6, 0.8);

  // Brake-marker boards (150 / 100 / 50 m) before every slow corner, on the outside of the bend.
  for (const corner of track.corners) {
    if (corner.radius > 85) continue;
    const side = -corner.dir;
    for (const [metres, label] of [[150, '3'], [100, '2'], [50, '1']]) {
      const i = (corner.start - Math.round(metres / track.spacing) + track.count) % track.count;
      const off = side * (track.halfWidth + 3.2);
      props.push({ kind: 'brakeboard', x: track.xs[i] + track.nx[i] * off, y: track.ys[i] + track.ny[i] * off, angle: Math.atan2(track.ty[i], track.tx[i]), size: 1.4, label, seed: rand() });
    }
  }

  // Grandstands and billboards on both sides of the main straight.
  const standCount = def.scenery.stands;
  for (let k = 0; k < standCount; k++) {
    const i = Math.floor(track.count * (0.02 + k * 0.05));
    const side = k % 2 === 0 ? 1 : -1;
    const off = side * (wall + 9);
    props.push({
      kind: 'stand', x: track.xs[i] + track.nx[i] * off, y: track.ys[i] + track.ny[i] * off,
      angle: Math.atan2(track.ty[i], track.tx[i]), size: 34, depth: 10, side, seed: rand(),
    });
  }
  for (let k = 0; k < 10; k++) {
    const i = Math.floor(track.count * (k / 10 + 0.03));
    const side = k % 2 === 0 ? -1 : 1;
    const off = side * (wall + 2.2);
    const x = track.xs[i] + track.nx[i] * off, y = track.ys[i] + track.ny[i] * off;
    if (!clearOfTrack(track, x, y, wall + 1.2)) continue;
    props.push({ kind: 'board', x, y, angle: Math.atan2(track.ty[i], track.tx[i]), size: 12, text: SPONSORS[k % SPONSORS.length], side, seed: rand() });
  }
  // Marshal posts at each corner's exit.
  for (const corner of track.corners) {
    const i = corner.end;
    const side = corner.dir > 0 ? -1 : 1; // outside of the bend
    const off = side * (wall + 3);
    props.push({ kind: 'marshal', x: track.xs[i] + track.nx[i] * off, y: track.ys[i] + track.ny[i] * off, size: 2, number: corner.number, seed: rand() });
  }
  const order = { mesa: 0, rock: 1, cactus: 2, board: 3, brakeboard: 3, marshal: 4, lamp: 5, containers: 6, block: 7, stand: 8, tree: 9 };
  props.sort((a, b) => order[a.kind] - order[b.kind]);
  return props;
}
