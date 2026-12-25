import { TILE } from './feel.ts';

/**
 * Tile kinds. Diagonals are named by which corner is solid (y points down the screen).
 * A plain const object (not a TS enum) so the sim runs under any TS type-stripper.
 */
export const Tile = {
  Void: 0,
  Floor: 1,
  Wall: 2,
  /** Solid bottom-left half; slope runs top-left → bottom-right. */
  DiagBL: 3,
  /** Solid bottom-right half. */
  DiagBR: 4,
  /** Solid top-left half. */
  DiagTL: 5,
  /** Solid top-right half. */
  DiagTR: 6,
  RedTile: 7,
  BlueTile: 8,
} as const;
export type Tile = (typeof Tile)[keyof typeof Tile];

export interface TileCoord {
  col: number;
  row: number;
}

export interface MapData {
  name: string;
  width: number;
  height: number;
  /** Row-major, length width·height. */
  tiles: Tile[];
  /** Player spawn tiles. */
  spawns: TileCoord[];
  /** Dummy (practice) ball spawn tiles. */
  dummySpawns: TileCoord[];
  /** Boost pad tiles. */
  boosts: TileCoord[];
  /** Where each team starts and respawns. Empty on maps without teams. */
  teamSpawns: { red: TileCoord[]; blue: TileCoord[] };
  /** Flag stands. */
  flags: { red: TileCoord | null; blue: TileCoord | null; neutral: TileCoord | null };
  /** Touching one pops you. */
  spikes: TileCoord[];
}

/**
 * ASCII legend. Diagonals use numpad positions for the solid corner:
 *   7 9      '7' = solid top-left,    '9' = solid top-right
 *   1 3      '1' = solid bottom-left, '3' = solid bottom-right
 */
export const LEGEND: Readonly<Record<string, Tile>> = Object.freeze({
  ' ': Tile.Void,
  '.': Tile.Floor,
  '#': Tile.Wall,
  '1': Tile.DiagBL,
  '3': Tile.DiagBR,
  '7': Tile.DiagTL,
  '9': Tile.DiagTR,
  r: Tile.RedTile,
  b: Tile.BlueTile,
  '+': Tile.Floor, // boost pad on floor
  P: Tile.Floor, // player spawn
  d: Tile.Floor, // dummy ball spawn
  p: Tile.Floor, // red team spawn
  q: Tile.Floor, // blue team spawn
  R: Tile.Floor, // red flag
  B: Tile.Floor, // blue flag
  N: Tile.Floor, // neutral flag
  '*': Tile.Floor, // spike
});

export function isSolid(t: Tile): boolean {
  return t === Tile.Wall || t === Tile.Void || isDiagonal(t);
}

export function isDiagonal(t: Tile): boolean {
  return t === Tile.DiagBL || t === Tile.DiagBR || t === Tile.DiagTL || t === Tile.DiagTR;
}

/** Out-of-bounds reads as Void (solid). */
export function tileAt(map: MapData, col: number, row: number): Tile {
  if (col < 0 || row < 0 || col >= map.width || row >= map.height) return Tile.Void;
  return map.tiles[row * map.width + col] ?? Tile.Void;
}

/** Centre of a tile in metres. */
export function tileCenter(col: number, row: number): { x: number; y: number } {
  return { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE };
}

export function parseAsciiMap(name: string, rows: readonly string[]): MapData {
  if (rows.length === 0) throw new Error(`map "${name}": no rows`);
  const width = rows[0]!.length;
  const height = rows.length;
  const tiles: Tile[] = [];
  const spawns: TileCoord[] = [];
  const dummySpawns: TileCoord[] = [];
  const boosts: TileCoord[] = [];
  const teamSpawns: MapData['teamSpawns'] = { red: [], blue: [] };
  const flags: MapData['flags'] = { red: null, blue: null, neutral: null };
  const spikes: TileCoord[] = [];

  rows.forEach((line, row) => {
    if (line.length !== width) {
      throw new Error(`map "${name}": row ${row} is ${line.length} wide, expected ${width}`);
    }
    for (let col = 0; col < width; col++) {
      const ch = line[col]!;
      const tile = LEGEND[ch];
      if (tile === undefined) throw new Error(`map "${name}": unknown tile '${ch}' at ${col},${row}`);
      tiles.push(tile);
      if (ch === 'P') spawns.push({ col, row });
      if (ch === 'd') dummySpawns.push({ col, row });
      if (ch === '+') boosts.push({ col, row });
      if (ch === 'p') teamSpawns.red.push({ col, row });
      if (ch === 'q') teamSpawns.blue.push({ col, row });
      if (ch === 'R') flags.red = { col, row };
      if (ch === 'B') flags.blue = { col, row };
      if (ch === 'N') flags.neutral = { col, row };
      if (ch === '*') spikes.push({ col, row });
    }
  });

  const map: MapData = { name, width, height, tiles, spawns, dummySpawns, boosts, teamSpawns, flags, spikes };
  validateMap(map);
  return map;
}

/** Structural checks: the playable area must be sealed so no ball can leave the map. */
export function validateMap(map: MapData): void {
  for (let row = 0; row < map.height; row++) {
    for (let col = 0; col < map.width; col++) {
      const onBorder = row === 0 || col === 0 || row === map.height - 1 || col === map.width - 1;
      const t = tileAt(map, col, row);
      if (onBorder && !isSolid(t)) {
        throw new Error(`map "${map.name}": open tile on the border at ${col},${row}`);
      }
    }
  }
  const { red, blue } = map.teamSpawns;
  if (map.spawns.length === 0 && (red.length === 0 || blue.length === 0)) {
    throw new Error(`map "${map.name}": needs a 'P' spawn, or 'p' and 'q' spawns for both teams`);
  }
}
