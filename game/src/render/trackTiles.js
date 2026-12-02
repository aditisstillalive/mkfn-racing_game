// Tile cache for the static world: the circuit surface, scenery and (on night tracks) the lighting are
// painted once into 512 px tiles of world space and reused every frame, and skid marks are burned into
// the tiles as they are laid. A frame then costs a handful of drawImage calls instead of re-stroking the
// whole circuit, which keeps the race smooth on software-rendered canvases.

import { paintedTrack, paintTrackSurface, paintScenery, paintNightStatic } from './trackPainter.js';

const TILE_PX = 512;
const PX_PER_M = 10;
const TILE_M = TILE_PX / PX_PER_M;
const MAX_TILES = 60;

/** A tile cache for one race (its track and its skid marks). */
export function createTileCache(track, lineOffsets) {
  return { track, lineOffsets, tiles: new Map(), skidsDrawn: 0 };
}

function tileKey(tx, ty) {
  return `${tx},${ty}`;
}

function buildTile(cache, ctx, tx, ty, fx) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE_PX;
  const g = canvas.getContext('2d');
  const x0 = tx * TILE_M, y0 = ty * TILE_M;
  g.setTransform(PX_PER_M, 0, 0, PX_PER_M, -x0 * PX_PER_M, -y0 * PX_PER_M);
  const view = { minX: x0, minY: y0, maxX: x0 + TILE_M, maxY: y0 + TILE_M };
  const painted = paintedTrack(ctx, cache.track, cache.lineOffsets);
  paintTrackSurface(g, cache.track, painted, view);
  const tile = { canvas, g, view };
  burnSkids(tile, fx, Math.max(0, fx.skidTotal - fx.skids.length / 5), fx.skidTotal);
  paintScenery(g, cache.track, painted, view, 0);
  if (cache.track.def.night) paintNightStatic(g, cache.track, painted, view);
  return tile;
}

/** Draw the static world for the camera's view (call with the world transform applied). */
export function drawTiles(cache, ctx, view, fx) {
  // new skid marks go into every cached tile they touch
  const total = fx.skidTotal;
  if (total > cache.skidsDrawn) {
    const from = Math.max(cache.skidsDrawn, total - fx.skids.length / 5);
    for (const tile of cache.tiles.values()) burnSkids(tile, fx, from, total);
    cache.skidsDrawn = total;
  }
  const tx0 = Math.floor(view.minX / TILE_M), tx1 = Math.floor(view.maxX / TILE_M);
  const ty0 = Math.floor(view.minY / TILE_M), ty1 = Math.floor(view.maxY / TILE_M);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const key = tileKey(tx, ty);
      let tile = cache.tiles.get(key);
      if (tile) {
        cache.tiles.delete(key); // refresh LRU position
      } else {
        tile = buildTile(cache, ctx, tx, ty, fx);
        if (cache.tiles.size >= MAX_TILES) cache.tiles.delete(cache.tiles.keys().next().value);
      }
      cache.tiles.set(key, tile);
      ctx.drawImage(tile.canvas, tx * TILE_M, ty * TILE_M, TILE_M + 0.02, TILE_M + 0.02);
    }
  }
}

/** Burn skid segments with absolute numbers [from, to) into a tile (the ring keeps the latest ones). */
function burnSkids(tile, fx, from, to) {
  if (to <= from) return;
  const ringLen = fx.skids.length / 5;
  const g = tile.g;
  g.lineCap = 'round';
  g.lineWidth = 0.32;
  g.strokeStyle = 'rgba(15, 15, 18, 0.42)';
  g.beginPath();
  const v = tile.view;
  for (let n = from; n < to; n++) {
    const k = (n % ringLen) * 5;
    const x = fx.skids[k], y = fx.skids[k + 1];
    if (x < v.minX - 2 || x > v.maxX + 2 || y < v.minY - 2 || y > v.maxY + 2) continue;
    g.moveTo(x, y);
    g.lineTo(fx.skids[k + 2], fx.skids[k + 3]);
  }
  g.stroke();
}
