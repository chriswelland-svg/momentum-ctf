import { Box, Circle, Polygon, Vec2, type Body, type World } from 'planck';
import { SPIKE_RADIUS, TILE, type Feel } from './feel.ts';
import { Tile, isSolid, tileAt, type MapData } from './map.ts';

/** Body user data so contact callbacks can tell balls from walls. */
export type BodyTag = { kind: 'wall' } | { kind: 'ball'; ballId: number };

/**
 * Corners of a diagonal tile's solid triangle, in metres.
 * y points down the screen, so "bottom" is larger y.
 */
export function diagonalTriangle(t: Tile, col: number, row: number): [Vec2, Vec2, Vec2] {
  const x0 = col * TILE;
  const y0 = row * TILE;
  const x1 = x0 + TILE;
  const y1 = y0 + TILE;
  switch (t) {
    case Tile.DiagBL:
      return [Vec2(x0, y0), Vec2(x0, y1), Vec2(x1, y1)];
    case Tile.DiagBR:
      return [Vec2(x1, y0), Vec2(x1, y1), Vec2(x0, y1)];
    case Tile.DiagTL:
      return [Vec2(x0, y0), Vec2(x1, y0), Vec2(x0, y1)];
    case Tile.DiagTR:
      return [Vec2(x0, y0), Vec2(x1, y0), Vec2(x1, y1)];
    default:
      throw new Error(`not a diagonal tile: ${t}`);
  }
}

/**
 * Builds the static wall body: one square box per wall tile and one triangle per
 * diagonal, as in the original (per-tile fixtures, not merged outlines). Only tiles
 * that touch open space get fixtures; buried wall never collides with anything.
 */
export function buildWalls(world: World, map: MapData, feel: Feel): Body {
  const tag: BodyTag = { kind: 'wall' };
  const body = world.createBody({ type: 'static', userData: tag });
  const half = TILE / 2;
  const fixtureOpt = { friction: feel.wallFriction, restitution: feel.wallRestitution, userData: tag };

  for (let row = 0; row < map.height; row++) {
    for (let col = 0; col < map.width; col++) {
      const t = tileAt(map, col, row);
      if (!isSolid(t) || !touchesOpenSpace(map, col, row)) continue;
      if (t === Tile.Wall || t === Tile.Void) {
        const center = Vec2((col + 0.5) * TILE, (row + 0.5) * TILE);
        body.createFixture(new Box(half, half, center, 0), fixtureOpt);
      } else {
        body.createFixture(new Polygon(diagonalTriangle(t, col, row)), fixtureOpt);
      }
    }
  }
  for (const { col, row } of map.spikes) {
    body.createFixture(new Circle(Vec2((col + 0.5) * TILE, (row + 0.5) * TILE), SPIKE_RADIUS), fixtureOpt);
  }
  return body;
}

function touchesOpenSpace(map: MapData, col: number, row: number): boolean {
  // A diagonal always has an open half.
  const self = tileAt(map, col, row);
  if (self !== Tile.Wall && self !== Tile.Void) return true;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const n = tileAt(map, col + dx, row + dy);
      if (n !== Tile.Wall && n !== Tile.Void) return true;
    }
  }
  return false;
}
