// Small numeric helpers shared by physics, AI and rendering.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sign = (v) => (v < 0 ? -1 : 1);

/** Wrap an angle into (-PI, PI]. */
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

/** Move `current` toward `target` by at most `maxDelta`. */
export function approach(current, target, maxDelta) {
  if (current < target) return Math.min(target, current + maxDelta);
  return Math.max(target, current - maxDelta);
}

/** Format seconds as m:ss.mmm (or ss.mmm under a minute when `short`). */
export function formatTime(seconds, short = false) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '-:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const body = s.toFixed(3).padStart(6, '0');
  return short && m === 0 ? body : `${m}:${body}`;
}

/** Format a gap in seconds as +1.234. */
export function formatGap(seconds) {
  if (!Number.isFinite(seconds)) return '';
  return `${seconds >= 0 ? '+' : '-'}${Math.abs(seconds).toFixed(3)}`;
}
