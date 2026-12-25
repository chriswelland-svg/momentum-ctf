import type { MapName } from '@game/maps';

export type ModeId = 'ctf' | 'center' | 'keepaway' | 'survival' | 'practice';
export type Difficulty = 'easy' | 'normal' | 'hard';

export interface ModeInfo {
  id: ModeId;
  name: string;
  /** One line for the menu. */
  goal: string;
  map: MapName;
  /** Match length, seconds; 0 = no clock. */
  seconds: number;
  /** Score that wins outright; 0 = none. */
  target: number;
}

export const MODES: Readonly<Record<ModeId, ModeInfo>> = {
  ctf: {
    id: 'ctf', name: 'Capture the Flag', map: 'crossfire', seconds: 360, target: 3,
    goal: 'Steal their flag and bring it to yours. First to 3.',
  },
  center: {
    id: 'center', name: 'Center Flag', map: 'crossfire', seconds: 300, target: 3,
    goal: 'One flag in the middle. Carry it into their base. First to 3.',
  },
  keepaway: {
    id: 'keepaway', name: 'Keep Away', map: 'pit', seconds: 240, target: 60,
    goal: 'Hold the flag to score a point a second. First to 60.',
  },
  survival: {
    id: 'survival', name: 'Survival', map: 'pit', seconds: 0, target: 0,
    goal: 'You have the flag and everyone wants it. More hunters keep coming.',
  },
  practice: {
    id: 'practice', name: 'Practice', map: 'feel-lab', seconds: 0, target: 0,
    goal: 'No opponents, no clock. Learn how the ball moves.',
  },
};

export const MODE_IDS = Object.keys(MODES) as ModeId[];
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];
export const MAX_TEAM_SIZE = 4;
