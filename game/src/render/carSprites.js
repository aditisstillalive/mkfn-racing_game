// Top-down car silhouettes, one per class, so each reads at a glance: the long-hooded GT, the stubby rally
// hatch with its roof scoop, the wide muscle coupe with twin stripes, the open-wheeler with exposed wheels
// and wings, and the caged desert buggy. Drawn in car space (x forward, metres), in the driver's livery,
// with steering front wheels, brake lights and a race number.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wheel(ctx, x, y, len, wid, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#121214';
  ctx.fillRect(-len / 2, -wid / 2, len, wid);
  ctx.fillStyle = '#3a3a40';
  ctx.fillRect(-len / 2 + 0.08, -wid / 2 + 0.06, len - 0.16, 0.08);
  ctx.restore();
}

function glass(ctx, x0, x1, halfFront, halfBack) {
  ctx.fillStyle = '#16202e';
  ctx.beginPath();
  ctx.moveTo(x1, -halfFront);
  ctx.lineTo(x1, halfFront);
  ctx.lineTo(x0, halfBack);
  ctx.lineTo(x0, -halfBack);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(160, 200, 255, 0.28)';
  ctx.fillRect(x1 - 0.25, -halfFront + 0.1, 0.18, halfFront * 2 - 0.2);
}

const SHAPES = {
  gt(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    for (const [x, y] of [[L * 0.3, -h + 0.15], [L * 0.3, h - 0.15]]) wheel(ctx, x, y, 0.7, 0.3, steerAngle);
    for (const [x, y] of [[-L * 0.3, -h + 0.15], [-L * 0.3, h - 0.15]]) wheel(ctx, x, y, 0.7, 0.32, 0);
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
    ctx.fillStyle = trim;
    ctx.fillRect(L * 0.08, -0.22, L * 0.4, 0.44);
    ctx.fillRect(-L / 2 + 0.05, -h * 0.9, 0.35, h * 1.8); // spoiler
  },
  hatch(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    for (const [x, y] of [[L * 0.32, -h + 0.12], [L * 0.32, h - 0.12]]) wheel(ctx, x, y, 0.62, 0.32, steerAngle);
    for (const [x, y] of [[-L * 0.3, -h + 0.12], [-L * 0.3, h - 0.12]]) wheel(ctx, x, y, 0.62, 0.32, 0);
    ctx.fillStyle = col;
    roundRect(ctx, -L / 2, -h, L, W, 0.45);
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
    for (const [x, y] of [[L * 0.32, -h + 0.12], [L * 0.32, h - 0.12]]) wheel(ctx, x, y, 0.72, 0.32, steerAngle);
    for (const [x, y] of [[-L * 0.3, -h + 0.08], [-L * 0.3, h - 0.08]]) wheel(ctx, x, y, 0.8, 0.42, 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(L / 2, -h * 0.85);
    ctx.lineTo(L / 2, h * 0.85);
    ctx.lineTo(-L * 0.2, h * 0.9);
    ctx.lineTo(-L * 0.32, h + 0.05);
    ctx.lineTo(-L / 2, h * 0.9);
    ctx.lineTo(-L / 2, -h * 0.9);
    ctx.lineTo(-L * 0.32, -h - 0.05);
    ctx.lineTo(-L * 0.2, -h * 0.9);
    ctx.closePath();
    ctx.fill();
    glass(ctx, -L * 0.3, -L * 0.04, h * 0.72, h * 0.66);
    ctx.fillStyle = trim;
    ctx.fillRect(-L * 0.05, -0.42, L * 0.55, 0.26);
    ctx.fillRect(-L * 0.05, 0.16, L * 0.55, 0.26);
    ctx.fillRect(-L * 0.5, -0.42, L * 0.18, 0.26);
    ctx.fillRect(-L * 0.5, 0.16, L * 0.18, 0.26);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(L * 0.15, -0.3, 0.6, 0.6); // hood scoop
  },
  open(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    // front wing, rear wing, exposed wheels, narrow tub
    ctx.fillStyle = trim;
    ctx.fillRect(L / 2 - 0.35, -h, 0.35, W);
    ctx.fillRect(-L / 2, -h * 0.8, 0.5, h * 1.6);
    for (const [x, y] of [[L * 0.28, -h + 0.2], [L * 0.28, h - 0.2]]) wheel(ctx, x, y, 0.65, 0.42, steerAngle);
    for (const [x, y] of [[-L * 0.3, -h + 0.18], [-L * 0.3, h - 0.18]]) wheel(ctx, x, y, 0.75, 0.5, 0);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(L / 2 - 0.3, -0.18);
    ctx.lineTo(L / 2 - 0.3, 0.18);
    ctx.lineTo(L * 0.05, 0.42);
    ctx.lineTo(-L * 0.18, 0.62);
    ctx.lineTo(-L * 0.42, 0.4);
    ctx.lineTo(-L * 0.42, -0.4);
    ctx.lineTo(-L * 0.18, -0.62);
    ctx.lineTo(L * 0.05, -0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#101010';
    ctx.beginPath();
    ctx.ellipse(-L * 0.04, 0, 0.45, 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.arc(-L * 0.04, 0, 0.38, -1.2, 1.2);
    ctx.stroke(); // halo
  },
  buggy(ctx, L, W, col, trim, steerAngle) {
    const h = W / 2;
    for (const [x, y] of [[L * 0.32, -h + 0.25], [L * 0.32, h - 0.25]]) wheel(ctx, x, y, 0.85, 0.5, steerAngle);
    for (const [x, y] of [[-L * 0.3, -h + 0.25], [-L * 0.3, h - 0.25]]) wheel(ctx, x, y, 0.9, 0.55, 0);
    ctx.fillStyle = col;
    roundRect(ctx, -L * 0.38, -h * 0.62, L * 0.8, h * 1.24, 0.3);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 0.14;
    roundRect(ctx, -L * 0.3, -h * 0.5, L * 0.45, h, 0.2); // roll cage
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-L * 0.3, -h * 0.5); ctx.lineTo(L * 0.15, h * 0.5);
    ctx.moveTo(-L * 0.3, h * 0.5); ctx.lineTo(L * 0.15, -h * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#121214';
    ctx.beginPath();
    ctx.arc(-L * 0.46, 0, 0.42, 0, Math.PI * 2); // spare wheel
    ctx.fill();
  },
};

/**
 * Draw `car` (its stats.shape, livery colours) at its world position. `opts.braking` lights the brake
 * lamps, `opts.highlight` rings the player's car.
 */
export function drawCar(ctx, car, livery, opts = {}) {
  const st = car.stats;
  const L = st.length, W = st.width;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  // motion trail: fading afterimages of the body, longer the faster the car goes
  const speed = Math.hypot(car.u ?? 0, car.v ?? 0);
  if (speed > 20) {
    const stretch = (speed - 20) * 0.03;
    for (let k = 3; k >= 1; k--) {
      ctx.fillStyle = livery.color;
      ctx.globalAlpha = 0.09 * (4 - k) / 3 + 0.03;
      roundRect(ctx, -L / 2 - stretch * k, -W * 0.42, L * 0.9, W * 0.84, 0.5);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (opts.night) {
      ctx.strokeStyle = 'rgba(255, 40, 40, 0.5)';
      ctx.lineWidth = 0.2;
      ctx.beginPath();
      ctx.moveTo(-L / 2, -W * 0.25); ctx.lineTo(-L / 2 - speed * 0.2, -W * 0.25);
      ctx.moveTo(-L / 2, W * 0.25); ctx.lineTo(-L / 2 - speed * 0.2, W * 0.25);
      ctx.stroke();
    }
  }
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, -L / 2 + 0.35, -W / 2 + 0.35, L, W, 0.5);
  ctx.fill();
  if (opts.highlight) {
    ctx.strokeStyle = 'rgba(255, 210, 60, 0.85)';
    ctx.lineWidth = 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.72, W * 0.95, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const steerAngle = car.steer * 0.5;
  (SHAPES[st.shape] ?? SHAPES.gt)(ctx, L, W, livery.color, livery.trim, steerAngle);
  // brake lights
  const braking = opts.braking;
  ctx.fillStyle = braking ? '#ff2a2a' : '#7a1010';
  ctx.fillRect(-L / 2 - 0.02, -W * 0.38, 0.14, 0.32);
  ctx.fillRect(-L / 2 - 0.02, W * 0.06, 0.14, 0.32);
  if (braking) {
    ctx.fillStyle = 'rgba(255, 40, 40, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-L / 2 - 0.4, 0, 0.7, W * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // number roundel
  if (livery.number !== undefined && st.shape !== 'open') {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f4f4f4';
    ctx.beginPath();
    ctx.arc(0, st.shape === 'muscle' ? 0.9 : 0.75, 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 0.55px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(livery.number), 0, (st.shape === 'muscle' ? 0.9 : 0.75) + 0.02);
  }
  ctx.restore();
}

/** A car class silhouette for menus, `size` pixels long, pointing right. */
export function drawCarIcon(ctx, stats, livery, x, y, size, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const k = size / stats.length;
  ctx.scale(k, k);
  drawCar(ctx, { x: 0, y: 0, heading: 0, steer: 0.0, stats }, livery, {});
  ctx.restore();
}
