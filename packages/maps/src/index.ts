import { CROSSFIRE, PIT } from './arenas.ts';
import { FEEL_LAB } from './feelLab.ts';

export { CROSSFIRE, FEEL_LAB, PIT };

/** Every map by name, as text rows (legend in packages/sim/src/map.ts). */
export const MAPS = { 'feel-lab': FEEL_LAB, crossfire: CROSSFIRE, pit: PIT } as const;
export type MapName = keyof typeof MAPS;
