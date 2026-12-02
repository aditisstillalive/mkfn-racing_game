// Canvas shorthands shared by every painter: filled boxes, discs, polygons and rounded paths.

/** Fill a rectangle in `color`. */
export function box(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Fill a circle of radius `r` in `color`. */
export function disc(ctx, color, x, y, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Start a new path holding one rounded rectangle. */
export function roundedPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Fill the polygon through `points` ([x, y] pairs) in `color`. */
export function poly(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

/** Save the context and move its origin to `x`, `y`, turned by `angle`; pair with ctx.restore(). */
export function place(ctx, x, y, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
}

/** Set the stroke colour and width. */
export function pen(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
}

/** Fill an ellipse in `color`. */
export function oval(ctx, color, x, y, rx, ry, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

/** Stroke one straight segment with the current pen. */
export function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** Centred text in `font` and `color` (labels painted in world or car space). */
export function label(ctx, str, x, y, font, color) {
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
