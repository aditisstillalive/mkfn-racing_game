// The circuit map: the whole track outline fitted into a box, with start/finish, sector boundaries,
// corner numbers and every car as a dot in its livery (the player's pulsing).

/** Transform from world to a w x h box (keeps aspect, centred). */
export function mapTransform(track, x, y, w, h, pad = 10) {
  const b = track.bounds;
  const k = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxY - b.minY));
  const ox = x + w / 2 - ((b.minX + b.maxX) / 2) * k, oy = y + h / 2 - ((b.minY + b.maxY) / 2) * k;
  return { k, ox, oy, px: (wx) => ox + wx * k, py: (wy) => oy + wy * k };
}

/** Draw the track outline into a box; returns the transform for placing markers. */
export function drawTrackOutline(ctx, track, x, y, w, h, opts = {}) {
  const m = mapTransform(track, x, y, w, h, opts.pad ?? 10);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= track.count; i += 2) {
    const j = i % track.count;
    const px = m.px(track.xs[j]), py = m.py(track.ys[j]);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = opts.casing ?? 'rgba(0,0,0,0.6)';
  ctx.lineWidth = (opts.width ?? 4) + 3;
  ctx.stroke();
  ctx.strokeStyle = opts.color ?? '#e9e6df';
  ctx.lineWidth = opts.width ?? 4;
  ctx.stroke();
  if (opts.sectors) {
    const colours = ['#ff5a1f', '#ffc23d', '#3fb6ff'];
    for (let s = 0; s < track.sectorStarts.length; s++) {
      const a = track.sectorStarts[s], b = track.sectorStarts[s + 1] ?? track.count;
      ctx.beginPath();
      for (let i = a; i <= b; i += 2) {
        const j = i % track.count;
        if (i === a) ctx.moveTo(m.px(track.xs[j]), m.py(track.ys[j])); else ctx.lineTo(m.px(track.xs[j]), m.py(track.ys[j]));
      }
      ctx.strokeStyle = colours[s % 3];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1.5, (opts.width ?? 4) - 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // start/finish tick
  const nx = track.nx[0], ny = track.ny[0];
  const sx = m.px(track.xs[0]), sy = m.py(track.ys[0]);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx - nx * 7, sy - ny * 7);
  ctx.lineTo(sx + nx * 7, sy + ny * 7);
  ctx.stroke();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 2]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (opts.corners) {
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of track.corners) {
      const i = c.apex;
      const off = -c.dir * 16 / m.k;
      const cx = m.px(track.xs[i] + track.nx[i] * off), cy = m.py(track.ys[i] + track.ny[i] * off);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfd6e4';
      ctx.fillText(String(c.number), cx, cy + 0.5);
    }
  }
  return m;
}

/** Car dots on a drawn outline. */
export function drawMapCars(ctx, m, race, time) {
  race.cars.forEach((car, i) => {
    const d = race.drivers[i];
    const x = m.px(car.x), y = m.py(car.y);
    if (d.isPlayer) {
      const pulse = 7 + Math.sin(time * 6) * 2;
      ctx.strokeStyle = 'rgba(255, 210, 60, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#0b0d12';
    ctx.beginPath();
    ctx.arc(x, y, d.isPlayer ? 5.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(x, y, d.isPlayer ? 4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
}
