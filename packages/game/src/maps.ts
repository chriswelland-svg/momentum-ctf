import { MAPS, type MapName } from '@game/maps';
import { parseAsciiMap, type MapData } from '@game/sim';

const cache = new Map<MapName, MapData>();

export function loadMap(name: MapName): MapData {
  let map = cache.get(name);
  if (!map) {
    map = parseAsciiMap(name, MAPS[name]);
    if (name === 'feel-lab') {
      // The practice arena: left side red, right side blue.
      map.teamSpawns.red.push({ col: 4, row: 8 }, { col: 4, row: 11 }, { col: 6, row: 14 }, { col: 3, row: 16 });
      map.teamSpawns.blue.push({ col: 43, row: 8 }, { col: 43, row: 11 }, { col: 41, row: 14 }, { col: 44, row: 16 });
    }
    cache.set(name, map);
  }
  return map;
}
