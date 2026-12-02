// Keyboard and mouse. Driving: arrows or WASD, Space handbrake, Shift boost; Esc pauses; Enter / Space
// confirm in menus. Steering and pedals ramp rather than snap so keyboard driving stays smooth. Mouse
// clicks are queued for the menus' button regions.

const held = new Set();
const pressed = [];
const clicks = [];
let mouse = { x: 0, y: 0 };

export function installControls(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.push(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (e) => {
    mouse = { x: e.offsetX, y: e.offsetY };
  });
  canvas.addEventListener('mousedown', (e) => {
    clicks.push({ x: e.offsetX, y: e.offsetY });
  });
}

/** Keys pressed since the last call (codes, in order). */
export function takePressed() {
  return pressed.splice(0, pressed.length);
}

/** Mouse clicks since the last call, in CSS pixels. */
export function takeClicks() {
  return clicks.splice(0, clicks.length);
}

export function mousePosition() {
  return mouse;
}

const isDown = (...codes) => codes.some((c) => held.has(c));

/** Smoothed driving input; `state` keeps the ramps between calls. */
export function readDriving(state, dt) {
  const left = isDown('ArrowLeft', 'KeyA'), right = isDown('ArrowRight', 'KeyD');
  const target = (right ? 1 : 0) - (left ? 1 : 0);
  const rate = target === 0 ? 7 : 4.5;
  state.steer += Math.max(-rate * dt, Math.min(rate * dt, target - state.steer));
  const up = isDown('ArrowUp', 'KeyW'), down = isDown('ArrowDown', 'KeyS');
  state.throttle = Math.min(1, Math.max(0, state.throttle + (up ? 6 : -9) * dt));
  state.brake = Math.min(1, Math.max(0, state.brake + (down ? 7 : -10) * dt));
  return {
    throttle: state.throttle,
    brake: state.brake,
    steer: state.steer,
    handbrake: isDown('Space'),
    boost: isDown('ShiftLeft', 'ShiftRight'),
  };
}

export function createDrivingState() {
  return { steer: 0, throttle: 0, brake: 0 };
}
