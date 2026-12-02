// Top-down car silhouettes per class (GT, hatch, muscle, open-wheeler, buggy) in the driver's livery.

import { box, disc, label, oval, pen, place, poly, roundedPath } from '../core/paint.js';

function wheel(ctx, x, y, len, wid, angle) {
  place(ctx, x, y, angle);
  box(ctx, '#121214', -len / 2, -wid / 2, len, wid);
  box(ctx, '#3a3a40', -len / 2 + 0.08, -wid / 2 + 0.06, len - 0.16, 0.08);
  ctx.restore();
}

/** A pair of wheels at `x`, `y` either side of the centre line. */
function axle(ctx, x, y, len, wid, angle) {
  wheel(ctx, x, -y, len, wid, angle);
  wheel(ctx, x, y, len, wid, angle);
}

function glass(ctx, x0, x1, halfFront, halfBack) {
  poly(ctx, '#16202e', [[x1, -halfFront], [x1, halfFront], [x0, halfBack], [x0, -halfBack]]);
  box(ctx, 'rgba(160, 200, 255, 0.28)', x1 - 0.25, -halfFront + 0.1, 0.18, halfFront * 2 - 0.2);
}

const SHAPES = {
  gt(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    axle(ctx, L * 0.3, h - 0.15, 0.7, 0.3, steerAngle);
    axle(ctx, -L * 0.3, h - 0.15, 0.7, 0.32, 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(L / 2, -h * 0.55);
    ctx.quadraticCurveTo(L / 2 + 0.1, 0, L / 2, h * 0.55);
    ctx.quadraticCurveTo(L * 0.3, h + 0.05, 0, h);
    ctx.lineTo(-L / 2 + 0.2, h * 0.92);
    ctx.quadraticCurveTo(-L / 2, 0, -L / 2 + 0.2, -h * 0.92);
    ctx.lineTo(0, -h);
    ctx.quadraticCurveTo(L * 0.3, -h - 0.05, L / 2, -h * 0.55);
    ctx.fill();
    glass(ctx, -L * 0.22, L * 0.06, h * 0.78, h * 0.68);
    box(ctx, trim, L * 0.08, -0.22, L * 0.4, 0.44);
    ctx.fillRect(-L / 2 + 0.05, -h * 0.9, 0.35, h * 1.8); // spoiler
  },
  hatch(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    axle(ctx, L * 0.32, h - 0.12, 0.62, 0.32, steerAngle);
    axle(ctx, -L * 0.3, h - 0.12, 0.62, 0.32, 0);
    ctx.fillStyle = col;
    roundedPath(ctx, -L / 2, -h, L, W, 0.45);
    ctx.fill();
    glass(ctx, -L * 0.3, L * 0.18, h * 0.82, h * 0.82);
    ctx.fillStyle = col;
    ctx.fillRect(-L * 0.22, -h * 0.62, L * 0.34, h * 1.24); // roof
    ctx.fillStyle = trim;
    ctx.fillRect(-L * 0.05, -0.25, 0.7, 0.5); // roof scoop
    ctx.fillRect(L * 0.38, -h * 0.85, 0.12, h * 1.7); // light pod bar
    ctx.fillStyle = '#ffe9a0';
    for (const y of [-0.55, -0.2, 0.2, 0.55]) ctx.fillRect(L * 0.38 + 0.05, y - 0.1, 0.12, 0.2);
  },
  muscle(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    axle(ctx, L * 0.32, h - 0.12, 0.72, 0.32, steerAngle);
    axle(ctx, -L * 0.3, h - 0.08, 0.8, 0.42, 0);
    poly(ctx, col, [[L / 2, -h * 0.85], [L / 2, h * 0.85], [-L * 0.2, h * 0.9], [-L * 0.32, h + 0.05], [-L / 2, h * 0.9], [-L / 2, -h * 0.9], [-L * 0.32, -h - 0.05], [-L * 0.2, -h * 0.9]]);
    glass(ctx, -L * 0.3, -L * 0.04, h * 0.72, h * 0.66);
    box(ctx, trim, -L * 0.05, -0.42, L * 0.55, 0.26);
    ctx.fillRect(-L * 0.05, 0.16, L * 0.55, 0.26);
    ctx.fillRect(-L * 0.5, -0.42, L * 0.18, 0.26);
    ctx.fillRect(-L * 0.5, 0.16, L * 0.18, 0.26);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(L * 0.15, -0.3, 0.6, 0.6); // hood scoop
  },
  open(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    // front wing, rear wing, exposed wheels, narrow tub
    box(ctx, trim, L / 2 - 0.35, -h, 0.35, W);
    ctx.fillRect(-L / 2, -h * 0.8, 0.5, h * 1.6);
    axle(ctx, L * 0.28, h - 0.2, 0.65, 0.42, steerAngle);
    axle(ctx, -L * 0.3, h - 0.18, 0.75, 0.5, 0);
    poly(ctx, col, [[L / 2 - 0.3, -0.18], [L / 2 - 0.3, 0.18], [L * 0.05, 0.42], [-L * 0.18, 0.62], [-L * 0.42, 0.4], [-L * 0.42, -0.4], [-L * 0.18, -0.62], [L * 0.05, -0.42]]);
    oval(ctx, '#101010', -L * 0.04, 0, 0.45, 0.28);
    pen(ctx, trim, 0.1);
    ctx.beginPath();
    ctx.arc(-L * 0.04, 0, 0.38, -1.2, 1.2);
    ctx.stroke(); // halo
  },
  buggy(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    axle(ctx, L * 0.32, h - 0.25, 0.85, 0.5, steerAngle);
    axle(ctx, -L * 0.3, h - 0.25, 0.9, 0.55, 0);
    ctx.fillStyle = col;
    roundedPath(ctx, -L * 0.38, -h * 0.62, L * 0.8, h * 1.24, 0.3);
    ctx.fill();
    pen(ctx, trim, 0.14);
    roundedPath(ctx, -L * 0.3, -h * 0.5, L * 0.45, h, 0.2); // roll cage
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-L * 0.3, -h * 0.5); ctx.lineTo(L * 0.15, h * 0.5);
    ctx.moveTo(-L * 0.3, h * 0.5); ctx.lineTo(L * 0.15, -h * 0.5);
    ctx.stroke();
    disc(ctx, '#121214', -L * 0.38, 0, 0.36); // spare wheel, inside the body outline
  },
};

/** Draw `car` in its livery; `opts.braking` lights the brake lamps, `opts.highlight` rings the player. */
export function drawCar(ctx, car, livery, opts = {}) {
  const st = car.stats;
  const L = st.length, W = st.width;
  place(ctx, car.x, car.y, car.heading);
  // motion trail: fading afterimages of the body, longer the faster the car goes
  const speed = Math.hypot(car.u ?? 0, car.v ?? 0);
  if (speed > 20) {
    const stretch = (speed - 20) * 0.03;
    for (let k = 3; k >= 1; k--) {
      ctx.fillStyle = livery.color;
      ctx.globalAlpha = 0.09 * (4 - k) / 3 + 0.03;
      roundedPath(ctx, -L / 2 - stretch * k, -W * 0.42, L * 0.9, W * 0.84, 0.5);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (opts.night) {
      pen(ctx, 'rgba(255, 40, 40, 0.5)', 0.2);
      ctx.beginPath();
      ctx.moveTo(-L / 2, -W * 0.25); ctx.lineTo(-L / 2 - speed * 0.2, -W * 0.25);
      ctx.moveTo(-L / 2, W * 0.25); ctx.lineTo(-L / 2 - speed * 0.2, W * 0.25);
      ctx.stroke();
    }
  }
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundedPath(ctx, -L / 2 + 0.35, -W / 2 + 0.35, L, W, 0.5);
  ctx.fill();
  if (opts.highlight) {
    pen(ctx, 'rgba(255, 210, 60, 0.85)', 0.22);
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.72, W * 0.95, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const steerAngle = car.steer * 0.5;
  (SHAPES[st.shape] ?? SHAPES.gt)(ctx, L, W, livery.color, livery.trim, steerAngle);
  // brake lights
  const braking = opts.braking;
  box(ctx, braking ? '#ff2a2a' : '#7a1010', -L / 2 - 0.02, -W * 0.38, 0.14, 0.32);
  ctx.fillRect(-L / 2 - 0.02, W * 0.06, 0.14, 0.32);
  if (braking) {
    oval(ctx, 'rgba(255, 40, 40, 0.35)', -L / 2 - 0.4, 0, 0.7, W * 0.55);
  }
  // number roundel on the roof, upright when the car points right
  if (livery.number !== undefined && st.shape !== 'open') {
    const nx = st.shape === 'muscle' ? -0.9 : st.shape === 'buggy' ? 0.1 : -0.75;
    disc(ctx, '#f4f4f4', nx, 0, 0.42);
    label(ctx, String(livery.number), nx, 0.02, 'bold 0.55px sans-serif', '#111');
  }
  ctx.restore();
}

/** A car class silhouette for menus, `size` pixels long, pointing right. */
export function drawCarIcon(ctx, stats, livery, x, y, size, angle = 0) {
  place(ctx, x, y, angle);
  const k = size / stats.length;
  ctx.scale(k, k);
  drawCar(ctx, { x: 0, y: 0, heading: 0, steer: 0.0, stats }, livery, {});
  ctx.restore();
}
