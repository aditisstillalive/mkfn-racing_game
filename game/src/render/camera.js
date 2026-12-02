// Follow camera: leads the player's car in its direction of travel, pulls back as speed rises (so speed
// reads as more road rushing through the frame) and shakes briefly on impacts.

import { BASE_PIXELS_PER_METRE } from '../config.js';
import { worldVelocity } from '../physics/carPhysics.js';

export function createCamera() {
  return { x: 0, y: 0, scale: BASE_PIXELS_PER_METRE, shake: 0, shakeX: 0, shakeY: 0 };
}

/** Snap or ease the camera toward `car`. `viewH` is the canvas height in CSS pixels. */
export function followCar(cam, car, viewH, dt, snap = false) {
  const { vx, vy } = worldVelocity(car);
  const speed = Math.hypot(vx, vy);
  const lead = 0.55;
  const tx = car.x + vx * lead, ty = car.y + vy * lead;
  const k = snap ? 1 : Math.min(1, dt * 4);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  const fit = viewH / 800;
  const target = BASE_PIXELS_PER_METRE * fit / (1 + speed / 120);
  cam.scale += (target - cam.scale) * (snap ? 1 : Math.min(1, dt * 1.5));
  cam.shake = Math.max(0, cam.shake - dt * 2.5);
  cam.shakeX = (Math.random() - 0.5) * cam.shake * 6;
  cam.shakeY = (Math.random() - 0.5) * cam.shake * 6;
}

/** Point the context at world space for this camera on a `w` x `h` view. */
export function applyCamera(ctx, cam, w, h, dpr = 1) {
  const s = cam.scale * dpr;
  ctx.setTransform(s, 0, 0, s, (w / 2 + cam.shakeX) * dpr - cam.x * s, (h / 2 + cam.shakeY) * dpr - cam.y * s);
}

/** The world rectangle the camera sees, with `pad` metres extra on each side. */
export function visibleWorld(cam, w, h, pad = 10) {
  const hw = w / 2 / cam.scale + pad, hh = h / 2 / cam.scale + pad;
  return { minX: cam.x - hw, maxX: cam.x + hw, minY: cam.y - hh, maxY: cam.y + hh };
}
