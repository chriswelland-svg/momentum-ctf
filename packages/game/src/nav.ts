import { BALL_RADIUS, SPIKE_RADIUS, TILE, isSolid, tileAt, type MapData } from '@game/sim';

export interface Point {
  x: number;
  y: number;
}

/** Somewhere to keep away from: extra cost for tiles within `radius` metres of it. */
export interface Danger extends Point {
  radius: number;
  cost: number;
}

/** Distance from every tile to one goal, in tiles. Infinity where a ball can't go. */
export type Field = Float32Array;

const STEPS: ReadonlyArray<[dx: number, dy: number, length: number]> = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];
const SPIKE_CLEARANCE = SPIKE_RADIUS + BALL_RADIUS + 0.06;

/** Path finding on the tile grid, for bots. Distances flow outward from a goal. */
export class Nav {
  /** Cost of entering each tile; Infinity = can't. */
  private readonly cost: Float32Array;
  readonly open: Point[] = [];
  private readonly fixed = new Map<number, Field>();

  readonly map: MapData;

  constructor(map: MapData) {
    this.map = map;
    const { width, height } = map;
    this.cost = new Float32Array(width * height).fill(Infinity);
    const spike = new Set(map.spikes.map((s) => s.row * width + s.col));
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const i = row * width + col;
        if (isSolid(tileAt(map, col, row)) || spike.has(i)) continue;
        // Prefer a little room: walls slow you down and spikes end you.
        let cost = 1;
        for (const [dx, dy] of STEPS) {
          if (isSolid(tileAt(map, col + dx, row + dy))) cost += 0.12;
          if (spike.has((row + dy) * width + col + dx)) cost += 2.5;
        }
        this.cost[i] = cost;
        this.open.push(center(col, row));
      }
    }
  }

  tileOf(p: Point): number {
    const col = Math.min(this.map.width - 1, Math.max(0, Math.floor(p.x / TILE)));
    const row = Math.min(this.map.height - 1, Math.max(0, Math.floor(p.y / TILE)));
    return row * this.map.width + col;
  }

  /** Nearest open tile to a point that may be inside a wall. */
  openTileNear(p: Point): number {
    const here = this.tileOf(p);
    if (this.cost[here]! < Infinity) return here;
    let best = here;
    let bestD = Infinity;
    for (const o of this.open) {
      const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = this.tileOf(o);
      }
    }
    return best;
  }

  /** Distances to `goal`. Remembered when there are no dangers to route around. */
  field(goal: Point, dangers: readonly Danger[] = []): Field {
    const start = this.openTileNear(goal);
    if (dangers.length === 0) {
      let field = this.fixed.get(start);
      if (!field) this.fixed.set(start, (field = this.spread(start, this.cost)));
      return field;
    }
    const cost = this.cost.slice();
    for (const d of dangers) {
      const reach = Math.ceil(d.radius / TILE);
      const c0 = Math.floor(d.x / TILE);
      const r0 = Math.floor(d.y / TILE);
      for (let r = Math.max(0, r0 - reach); r <= Math.min(this.map.height - 1, r0 + reach); r++) {
        for (let c = Math.max(0, c0 - reach); c <= Math.min(this.map.width - 1, c0 + reach); c++) {
          const p = center(c, r);
          const far = Math.hypot(p.x - d.x, p.y - d.y) / d.radius;
          if (far < 1) cost[r * this.map.width + c]! += d.cost * (1 - far);
        }
      }
    }
    return this.spread(start, cost);
  }

  /**
   * Where to steer right now to follow `field` downhill from `from`: the furthest point
   * along the way that can be reached in a straight line.
   */
  waypoint(from: Point, field: Field, maxSteps = 14): { at: Point; next: Point | null } {
    const { width } = this.map;
    let tile = this.openTileNear(from);
    let at = this.centerOf(tile);
    let clear = false;
    for (let step = 0; step < maxSteps; step++) {
      let best = -1;
      let bestD = field[tile]!;
      const col = tile % width;
      const row = Math.floor(tile / width);
      for (const [dx, dy] of STEPS) {
        const n = (row + dy) * width + col + dx;
        if (!(field[n]! < bestD)) continue;
        if (dx && dy && !this.canCutCorner(col, row, dx, dy)) continue;
        bestD = field[n]!;
        best = n;
      }
      if (best < 0) break;
      const p = this.centerOf(best);
      if (this.lineClear(from, p)) clear = true;
      else if (clear) return { at, next: p };
      else return { at: p, next: null }; // wedged against something: just head for the next tile
      at = p;
      tile = best;
    }
    return { at, next: null };
  }

  /** Can a ball roll straight from a to b without touching a wall or spike? */
  lineClear(a: Point, b: Point): boolean {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.ceil(length / (TILE * 0.4));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this.fits(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
    }
    return true;
  }

  private fits(x: number, y: number): boolean {
    const r = BALL_RADIUS * 0.97;
    const c0 = Math.floor((x - r) / TILE);
    const c1 = Math.floor((x + r) / TILE);
    const r0 = Math.floor((y - r) / TILE);
    const r1 = Math.floor((y + r) / TILE);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        if (!isSolid(tileAt(this.map, col, row))) continue;
        const dx = x - Math.min(Math.max(x, col * TILE), (col + 1) * TILE);
        const dy = y - Math.min(Math.max(y, row * TILE), (row + 1) * TILE);
        if (dx * dx + dy * dy < r * r) return false;
      }
    }
    for (const s of this.map.spikes) {
      const p = center(s.col, s.row);
      if (Math.hypot(p.x - x, p.y - y) < SPIKE_CLEARANCE) return false;
    }
    return true;
  }

  private centerOf(tile: number): Point {
    return center(tile % this.map.width, Math.floor(tile / this.map.width));
  }

  private canCutCorner(col: number, row: number, dx: number, dy: number): boolean {
    const { width } = this.map;
    return this.cost[row * width + col + dx]! < Infinity && this.cost[(row + dy) * width + col]! < Infinity;
  }

  /** Dijkstra outward from `start`, with a binary heap of tiles. */
  private spread(start: number, cost: Float32Array): Field {
    const { width } = this.map;
    const field = new Float32Array(cost.length).fill(Infinity);
    const heapTile: number[] = [start];
    const heapDist: number[] = [0];
    field[start] = 0;
    while (heapTile.length > 0) {
      const tile = heapTile[0]!;
      const dist = heapDist[0]!;
      pop(heapTile, heapDist);
      if (dist > field[tile]!) continue;
      const col = tile % width;
      const row = Math.floor(tile / width);
      for (const [dx, dy, length] of STEPS) {
        const n = (row + dy) * width + col + dx;
        const c = cost[n]!; // the border is always solid, so n never leaves the map
        if (c === Infinity) continue;
        if (dx && dy && !this.canCutCorner(col, row, dx, dy)) continue;
        const d = Math.fround(dist + length * c);
        if (d < field[n]!) {
          field[n] = d;
          push(heapTile, heapDist, n, d);
        }
      }
    }
    return field;
  }
}

function center(col: number, row: number): Point {
  return { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE };
}

function push(tiles: number[], dists: number[], tile: number, dist: number): void {
  let i = tiles.length;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (dists[parent]! <= dist) break;
    tiles[i] = tiles[parent]!;
    dists[i] = dists[parent]!;
    i = parent;
  }
  tiles[i] = tile;
  dists[i] = dist;
}

function pop(tiles: number[], dists: number[]): void {
  const tile = tiles.pop()!;
  const dist = dists.pop()!;
  const n = tiles.length;
  if (n === 0) return;
  let i = 0;
  for (;;) {
    let child = 2 * i + 1;
    if (child >= n) break;
    if (child + 1 < n && dists[child + 1]! < dists[child]!) child++;
    if (dists[child]! >= dist) break;
    tiles[i] = tiles[child]!;
    dists[i] = dists[child]!;
    i = child;
  }
  tiles[i] = tile;
  dists[i] = dist;
}
