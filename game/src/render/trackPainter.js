// Paints a circuit in world space: mown ground, water, run-off and gravel traps, barriers and tyre walls,
// textured asphalt with a rubbered-in racing line, edge lines, red/white kerbs at every corner, the
// chequered start/finish line with grid boxes, the start-light gantry, scenery and night lighting.

import { RUNOFF_WIDTH } from '../config.js';
import { createRandom } from '../core/random.js';
import { buildScenery } from './scenery.js';

const painted = new Map();

function polyPath(xs, ys, step = 1) {
  const p = new Path2D();
  p.moveTo(xs[0], ys[0]);
  for (let i = step; i < xs.length; i += step) p.lineTo(xs[i], ys[i]);
  p.closePath();
  return p;
}

function offsetPoint(track, i, off) {
  return [track.xs[i] + track.nx[i] * off, track.ys[i] + track.ny[i] * off];
}

function noisePattern(ctx, base, seed, metresPerPixel) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 96, 96);
  const rand = createRandom(seed);
  for (let k = 0; k < 1400; k++) {
    const l = rand() < 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${l},${l},${l},${0.03 + rand() * 0.07})`;
    g.fillRect(rand() * 96, rand() * 96, 1 + rand() * 2, 1 + rand() * 2);
  }
  const pattern = ctx.createPattern(c, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(metresPerPixel));
  return pattern;
}

/** Cached paths and scenery for a track. */
export function paintedTrack(ctx, track, lineOffsets) {
  if (painted.has(track.def.id)) return painted.get(track.def.id);
  const pal = track.def.palette;
  const kerbA = new Path2D(), kerbB = new Path2D(), gravel = new Path2D(), tyres = new Path2D();
  for (const run of track.kerbs) {
    for (const side of [1, -1]) {
      for (let j = 0; j < run.len; j += 2) {
        const i0 = (run.start + j) % track.count, i1 = (run.start + j + 2) % track.count;
        const off = side * (track.halfWidth + 0.55);
        const [ax, ay] = offsetPoint(track, i0, off), [bx, by] = offsetPoint(track, i1, off);
        const path = (j / 2) % 2 === 0 ? kerbA : kerbB;
        path.moveTo(ax, ay);
        path.lineTo(bx, by);
      }
    }
  }
  for (const corner of track.corners) {
    const side = -corner.dir; // outside of the bend
    const off = side * (track.halfWidth + RUNOFF_WIDTH * 0.55);
    const len = (corner.end - corner.start + track.count) % track.count;
    const from = (corner.start - 6 + track.count) % track.count;
    let [x, y] = offsetPoint(track, from, off);
    gravel.moveTo(x, y);
    for (let j = 1; j <= len + 18; j++) {
      [x, y] = offsetPoint(track, (from + j) % track.count, off);
      gravel.lineTo(x, y);
    }
    const toff = side * (track.halfWidth + RUNOFF_WIDTH + 0.2);
    for (let j = 0; j <= len + 18; j += 1) {
      const [tx, ty] = offsetPoint(track, (from + j) % track.count, toff);
      tyres.moveTo(tx + 0.7, ty);
      tyres.arc(tx, ty, 0.7, 0, Math.PI * 2);
    }
  }
  const line = new Float32Array(track.count), lineY = new Float32Array(track.count);
  for (let i = 0; i < track.count; i++) {
    line[i] = track.xs[i] + track.nx[i] * lineOffsets[i];
    lineY[i] = track.ys[i] + track.ny[i] * lineOffsets[i];
  }
  const entry = {
    centre: polyPath(track.xs, track.ys),
    left: polyPath(track.left.x, track.left.y),
    right: polyPath(track.right.x, track.right.y),
    wallLeft: polyPath(track.wallLeft.x, track.wallLeft.y),
    wallRight: polyPath(track.wallRight.x, track.wallRight.y),
    racingLine: polyPath(line, lineY),
    kerbA, kerbB, gravel, tyres,
    asphalt: noisePattern(ctx, pal.asphalt, 7, 0.09),
    ground: noisePattern(ctx, pal.ground, 3, 0.35),
    scenery: buildScenery(track),
  };
  painted.set(track.def.id, entry);
  return entry;
}

/** Ground, water, run-off, barriers, asphalt, lines, kerbs and the start/finish line. */
export function paintTrackSurface(ctx, track, p, view) {
  const pal = track.def.palette;
  ctx.fillStyle = p.ground;
  ctx.fillRect(view.minX, view.minY, view.maxX - view.minX, view.maxY - view.minY);
  // mown stripes
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = pal.groundAlt;
  const band = 18;
  for (let x = Math.floor(view.minX / (band * 2)) * band * 2; x < view.maxX; x += band * 2) ctx.fillRect(x, view.minY, band, view.maxY - view.minY);
  ctx.globalAlpha = 1;
  if (track.def.scenery.water) paintWater(ctx, track, view);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.runoff;
  ctx.lineWidth = (track.halfWidth + RUNOFF_WIDTH) * 2;
  ctx.stroke(p.centre);
  ctx.strokeStyle = track.def.night ? '#30364f' : '#d9c48f';
  ctx.globalAlpha = track.def.id === 'glacier-switch' ? 0.35 : 0.9;
  ctx.lineWidth = RUNOFF_WIDTH * 0.8;
  ctx.stroke(p.gravel);
  ctx.globalAlpha = 1;

  // barriers
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2.2;
  ctx.stroke(p.wallLeft);
  ctx.stroke(p.wallRight);
  ctx.strokeStyle = pal.barrier;
  ctx.lineWidth = 1.1;
  ctx.stroke(p.wallLeft);
  ctx.stroke(p.wallRight);
  ctx.fillStyle = '#1b1b1f';
  ctx.fill(p.tyres);

  // asphalt, rubbered line and edge lines
  ctx.strokeStyle = p.asphalt;
  ctx.lineWidth = track.halfWidth * 2;
  ctx.stroke(p.centre);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 3.2;
  ctx.stroke(p.racingLine);
  ctx.strokeStyle = pal.line;
  ctx.lineWidth = 0.35;
  ctx.stroke(p.left);
  ctx.stroke(p.right);

  ctx.lineCap = 'butt';
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = pal.kerbA;
  ctx.stroke(p.kerbA);
  ctx.strokeStyle = pal.kerbB;
  ctx.stroke(p.kerbB);
  ctx.lineCap = 'round';

  paintStartLine(ctx, track);
}

function paintWater(ctx, track, view) {
  const top = track.bounds.maxY + 14;
  if (view.maxY < top) return;
  ctx.fillStyle = '#e8d6a8';
  ctx.fillRect(view.minX, top - 6, view.maxX - view.minX, 8);
  ctx.fillStyle = track.def.palette.water;
  ctx.fillRect(view.minX, top, view.maxX - view.minX, view.maxY - top + 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 0.4;
  for (let y = top + 6; y < view.maxY; y += 9) {
    ctx.beginPath();
    for (let x = Math.floor(view.minX / 12) * 12; x < view.maxX; x += 12) {
      ctx.moveTo(x, y + Math.sin(x * 0.05 + y) * 1.2);
      ctx.lineTo(x + 6, y + Math.sin((x + 6) * 0.05 + y) * 1.2);
    }
    ctx.stroke();
  }
}

/** The chequered line across the track at lap distance 0, and grid boxes behind it. */
function paintStartLine(ctx, track) {
  const i = 0;
  const tx = track.tx[i], ty = track.ty[i], nx = track.nx[i], ny = track.ny[i];
  const cell = 1;
  const across = Math.round((track.halfWidth * 2) / cell);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < across; k++) {
      const off = -track.halfWidth + k * cell;
      const x = track.xs[i] + nx * off + tx * (row - 1.5) * cell, y = track.ys[i] + ny * off + ty * (row - 1.5) * cell;
      ctx.fillStyle = (row + k) % 2 === 0 ? '#111' : '#f5f5f5';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + nx * cell, y + ny * cell);
      ctx.lineTo(x + nx * cell + tx * cell, y + ny * cell + ty * cell);
      ctx.lineTo(x + tx * cell, y + ty * cell);
      ctx.fill();
    }
  }
  // grid boxes
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 0.25;
  for (let slot = 0; slot < 8; slot++) {
    const back = 8 + slot * 8.5;
    const idx = (track.count - Math.round(back / track.spacing)) % track.count;
    const lane = slot % 2 === 0 ? 3.2 : -3.2;
    const cx = track.xs[idx] + track.nx[idx] * lane, cy = track.ys[idx] + track.ny[idx] * lane;
    const a = Math.atan2(track.ty[idx], track.tx[idx]);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-2.6, -1.6); ctx.lineTo(2.9, -1.6); ctx.lineTo(2.9, 1.6); ctx.lineTo(-2.6, 1.6);
    ctx.stroke();
    ctx.restore();
  }
}

/** The start-light gantry spanning the line, its lights showing the start sequence. */
export function paintGantry(ctx, track, lightsOn, green, flag) {
  const i = 0;
  const a = Math.atan2(track.ty[i], track.tx[i]);
  ctx.save();
  ctx.translate(track.xs[i] + track.tx[i] * -3, track.ys[i] + track.ty[i] * -3);
  ctx.rotate(a);
  const span = track.halfWidth + RUNOFF_WIDTH + 1;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-0.4 + 2.5, -span + 2.5, 2.2, span * 2);
  ctx.fillStyle = '#2a2d36';
  ctx.fillRect(-1.1, -span, 2.2, span * 2);
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(-1.3, -span - 1, 2.6, 1.6);
  ctx.fillRect(-1.3, span - 0.6, 2.6, 1.6);
  ctx.fillStyle = '#ff5a1f';
  ctx.fillRect(-1.1, -2.6, 2.2, 5.2);
  for (let k = 0; k < 5; k++) {
    const y = -5.6 + k * 2.8;
    const on = green ? true : k < lightsOn;
    ctx.fillStyle = green ? '#3dff7a' : on ? '#ff2a2a' : '#3a1010';
    ctx.beginPath();
    ctx.arc(0, y, 0.8, 0, Math.PI * 2);
    ctx.fill();
    if (on) {
      ctx.fillStyle = green ? 'rgba(61,255,122,0.25)' : 'rgba(255,42,42,0.3)';
      ctx.beginPath();
      ctx.arc(0, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (flag) {
    // a chequered flag waving from the gantry end
    const t = flag;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
        const wave = Math.sin(t * 8 + c * 0.9) * 0.5;
        ctx.fillRect(1.4 + c * 0.9, -span - 1 + r * 0.9 + wave, 0.9, 0.9);
      }
    }
  }
  ctx.restore();
}

/** Trees, stands, boards, rocks, lamps and marshal posts inside `view`. */
export function paintScenery(ctx, track, p, view, time) {
  const pal = track.def.palette;
  for (const s of p.scenery) {
    if (s.x < view.minX - 40 || s.x > view.maxX + 40 || s.y < view.minY - 40 || s.y > view.maxY + 40) continue;
    if (s.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(s.x + s.size * 0.5, s.y + s.size * 0.5, s.size, 0, Math.PI * 2);
      ctx.fill();
      const winter = track.def.id === 'glacier-switch';
      ctx.fillStyle = pal.tree;
      ctx.beginPath();
      if (winter) {
        // a pine seen from above: an eight-point star
        for (let k = 0; k < 16; k++) {
          const a = s.angle + (k / 16) * Math.PI * 2, r = k % 2 ? s.size * 0.45 : s.size;
          if (k) ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); else ctx.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
        }
      } else {
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = winter ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.10)';
      ctx.beginPath();
      ctx.arc(s.x - s.size * 0.3, s.y - s.size * 0.3, s.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'rock') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(s.x + 0.6, s.y + 0.6, s.size, s.size * 0.7, s.angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = track.def.id === 'glacier-switch' ? '#9aa8b5' : '#7a3b22';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.size, s.size * 0.7, s.angle, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'stand') {
      paintStand(ctx, s, time);
    } else if (s.kind === 'board') {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(-s.size / 2 + 0.6, -0.9 + 0.6, s.size, 1.8);
      ctx.fillStyle = '#15171d';
      ctx.fillRect(-s.size / 2, -0.9, s.size, 1.8);
      const inks = [['#ff5a1f', '#fff'], ['#f4f1ea', '#15171d'], ['#2f7bff', '#fff'], ['#ffc23d', '#15171d']];
      const [bg, ink] = inks[Math.floor(s.seed * inks.length)];
      ctx.fillStyle = bg;
      ctx.fillRect(-s.size / 2 + 0.2, -0.7, s.size - 0.4, 1.4);
      ctx.fillStyle = ink;
      ctx.font = 'bold 1.05px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (s.side > 0) ctx.rotate(Math.PI);
      ctx.fillText(s.text, 0, 0.05, s.size - 0.8);
      ctx.restore();
    } else if (s.kind === 'block') {
      paintBlock(ctx, s, track.def);
    } else if (s.kind === 'containers') {
      paintContainers(ctx, s);
    } else if (s.kind === 'mesa') {
      paintMesa(ctx, s, track.def);
    } else if (s.kind === 'cactus') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.arc(s.x + 0.5, s.y + 0.5, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4f7a3a';
      ctx.fillRect(s.x - s.size, s.y - 0.25, s.size * 2, 0.5);
      ctx.fillRect(s.x - 0.25, s.y - s.size, 0.5, s.size * 2);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'brakeboard') {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle + Math.PI / 2);
      ctx.fillStyle = '#111';
      ctx.fillRect(-0.95, -0.75, 1.9, 1.5);
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(-0.8, -0.6, 1.6, 1.2);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 1.1px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, 0, 0.05);
      ctx.restore();
    } else if (s.kind === 'marshal') {
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(s.x - 1, s.y - 1, 2, 2);
      ctx.fillStyle = '#ff8a00';
      ctx.fillRect(s.x - 0.6, s.y - 0.6, 1.2, 1.2);
    } else if (s.kind === 'lamp') {
      ctx.fillStyle = '#2a2f45';
      ctx.fillRect(s.x - 0.4, s.y - 0.4, 0.8, 0.8);
    }
  }
}

/** Harbour warehouses or night-city blocks, aligned with the track. */
function paintBlock(ctx, s, def) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  const w = s.size, d = s.size * 0.62;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-w / 2 + 2, -d / 2 + 2, w, d);
  const rand = createRandom(Math.floor(s.seed * 1e6));
  if (def.night) {
    ctx.fillStyle = '#1e2438';
    ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.fillStyle = '#2b3350';
    ctx.fillRect(-w / 2 + 0.6, -d / 2 + 0.6, w - 1.2, d - 1.2);
    for (let x = -w / 2 + 1.2; x < w / 2 - 1; x += 1.6) {
      for (let y = -d / 2 + 1.2; y < d / 2 - 1; y += 1.6) {
        if (rand() < 0.45) continue;
        ctx.fillStyle = rand() < 0.7 ? '#ffd88a' : '#7ef9ff';
        ctx.fillRect(x, y, 0.7, 0.7);
      }
    }
    ctx.fillStyle = rand() < 0.5 ? '#ff2bd6' : '#2af5ff';
    ctx.fillRect(-w / 2, -d / 2, w, 0.35); // neon trim
  } else {
    const roofs = ['#7d8694', '#5f7f99', '#9a7b62', '#6f8a6e'];
    ctx.fillStyle = roofs[Math.floor(rand() * roofs.length)];
    ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(-w / 2, -d / 2, w, d / 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 0.12;
    for (let x = -w / 2 + 1.2; x < w / 2; x += 1.2) {
      ctx.beginPath();
      ctx.moveTo(x, -d / 2);
      ctx.lineTo(x, d / 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A stack of shipping containers in rows. */
function paintContainers(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  const rand = createRandom(Math.floor(s.seed * 1e6));
  const colours = ['#b5452e', '#2e6fb5', '#2e8f5a', '#d98a1e', '#7a3fb5', '#c9c2b4'];
  const rows = 3, cols = 2;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-6.5 + 1.2, -4 + 1.2, 13, 8);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = -6.2 + c * 6.4, y = -3.8 + r * 2.6;
      ctx.fillStyle = colours[Math.floor(rand() * colours.length)];
      ctx.fillRect(x, y, 6, 2.4);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let k = 0.5; k < 6; k += 0.6) ctx.fillRect(x + k, y, 0.12, 2.4);
    }
  }
  ctx.restore();
}

/** A layered rock mesa (desert and canyon). */
function paintMesa(ctx, s, def) {
  const rand = createRandom(Math.floor(s.seed * 1e6));
  const pts = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    pts.push([Math.cos(a) * s.size * (0.75 + rand() * 0.4), Math.sin(a) * s.size * (0.6 + rand() * 0.4)]);
  }
  const layer = (scale, color, dx = 0, dy = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], k) => (k ? ctx.lineTo(s.x + dx + x * scale, s.y + dy + y * scale) : ctx.moveTo(s.x + dx + x * scale, s.y + dy + y * scale)));
    ctx.closePath();
    ctx.fill();
  };
  const desert = def.id === 'saltwind-ridge';
  layer(1, 'rgba(0,0,0,0.28)', 3, 3);
  layer(1, desert ? '#a8845a' : '#8a3c20');
  layer(0.78, desert ? '#b8936a' : '#a14a28');
  layer(0.55, desert ? '#c9a57b' : '#b55a32');
  layer(0.3, desert ? '#d6b48a' : '#c46a3d');
}

function paintStand(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  const w = s.size, d = s.depth;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-w / 2 + 1.5, -d / 2 + 1.5, w, d);
  ctx.fillStyle = '#5b6070';
  ctx.fillRect(-w / 2, -d / 2, w, d);
  const rand = createRandom(Math.floor(s.seed * 1e6));
  const colours = ['#ff5a1f', '#f4f1ea', '#2f7bff', '#ffd400', '#22c55e', '#ff3b7a', '#b46cff'];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 30; c++) {
      const bounce = Math.sin(time * 6 + c * 1.3 + r) > 0.92 ? -0.25 : 0;
      ctx.fillStyle = colours[Math.floor(rand() * colours.length)];
      ctx.fillRect(-w / 2 + 0.7 + c * 1.1, -d / 2 + 0.9 + r * 1.45 + bounce, 0.7, 0.7);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w / 2, s.side > 0 ? d / 2 - 0.8 : -d / 2, w, 0.8);
  ctx.restore();
}

/** Night, static part (baked into tiles): darken the world, add lamp pools and neon barrier glow. */
export function paintNightStatic(ctx, track, p, view) {
  ctx.fillStyle = 'rgba(4, 6, 22, 0.42)';
  ctx.fillRect(view.minX, view.minY, view.maxX - view.minX, view.maxY - view.minY);
  ctx.globalCompositeOperation = 'lighter';
  for (const s of p.scenery) {
    if (s.kind !== 'lamp' || s.x < view.minX - 20 || s.x > view.maxX + 20 || s.y < view.minY - 20 || s.y > view.maxY + 20) continue;
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 16);
    g.addColorStop(0, 'rgba(255, 190, 120, 0.35)');
    g.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - 16, s.y - 16, 32, 32);
  }
  ctx.strokeStyle = 'rgba(255, 43, 214, 0.35)';
  ctx.lineWidth = 1.8;
  ctx.stroke(p.wallLeft);
  ctx.strokeStyle = 'rgba(42, 245, 255, 0.35)';
  ctx.stroke(p.wallRight);
  ctx.globalCompositeOperation = 'source-over';
}

/** Night, per frame: headlight beams ahead of every car. */
export function paintHeadlights(ctx, cars) {
  ctx.globalCompositeOperation = 'lighter';
  for (const car of cars) {
    const c = Math.cos(car.heading), s = Math.sin(car.heading);
    const fx = car.x + c * car.stats.length * 0.5, fy = car.y + s * car.stats.length * 0.5;
    const g = ctx.createRadialGradient(fx + c * 10, fy + s * 10, 1, fx + c * 10, fy + s * 10, 14);
    g.addColorStop(0, 'rgba(255, 250, 220, 0.30)');
    g.addColorStop(1, 'rgba(255, 250, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + c * 24 - s * 9, fy + s * 24 + c * 9);
    ctx.lineTo(fx + c * 24 + s * 9, fy + s * 24 - c * 9);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
