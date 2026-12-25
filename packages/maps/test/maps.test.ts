import { describe, expect, it } from 'vitest';
import { Tile, isSolid, parseAsciiMap, tileAt, type MapData } from '@game/sim';
import { FEEL_LAB, MAPS } from '../src/index.ts';

/** Every open tile must be reachable from the first spawn (4-neighbour flood fill). */
function unreachableTiles(map: MapData): Array<[number, number]> {
  const seen = new Set<number>();
  const start = map.spawns[0] ?? map.teamSpawns.red[0]!;
  const stack: Array<[number, number]> = [[start.col, start.row]];
  while (stack.length) {
    const [c, r] = stack.pop()!;
    const k = r * map.width + c;
    if (seen.has(k) || isSolid(tileAt(map, c, r))) continue;
    seen.add(k);
    stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  const missing: Array<[number, number]> = [];
  for (let r = 0; r < map.height; r++)
    for (let c = 0; c < map.width; c++)
      if (!isSolid(tileAt(map, c, r)) && !seen.has(r * map.width + c)) missing.push([c, r]);
  return missing;
}

describe('Feel Lab map', () => {
  const map = parseAsciiMap('Feel Lab', FEEL_LAB);

  it('parses, is sealed, and has its test fixtures', () => {
    expect(map.width).toBe(48);
    expect(map.height).toBe(30);
    expect(map.spawns).toHaveLength(1);
    expect(map.dummySpawns).toHaveLength(4);
    expect(map.boosts).toHaveLength(5);
    expect(map.tiles.filter((t) => t === Tile.RedTile).length).toBeGreaterThan(50);
  });

  it('has no unreachable open tiles', () => {
    expect(unreachableTiles(map)).toEqual([]);
  });
});

describe.each(['crossfire', 'pit'] as const)('%s', (name) => {
  const rows = MAPS[name];
  const map = parseAsciiMap(name, rows);

  it('is fair: turned half a circle, it is the same map with the teams swapped', () => {
    const swap: Record<string, string> = { '1': '9', '9': '1', '3': '7', '7': '3', R: 'B', B: 'R', r: 'b', b: 'r', p: 'q', q: 'p' };
    const turned = [...rows].reverse().map((row) => [...row].reverse().map((c) => swap[c] ?? c).join(''));
    expect(turned).toEqual(rows);
  });

  it('has room for both teams and can be reached everywhere', () => {
    expect(map.teamSpawns.red.length).toBeGreaterThanOrEqual(4);
    expect(map.teamSpawns.blue.length).toBe(map.teamSpawns.red.length);
    expect(map.flags.neutral).not.toBeNull();
    expect(unreachableTiles(map)).toEqual([]);
  });
});
