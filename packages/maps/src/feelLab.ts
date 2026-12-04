/**
 * Feel Lab: the Phase 1 sandbox. Not a match map: every area exists to test one part of the feel.
 *
 *  - Top runway (rows 1–3): long straight for acceleration, top speed and glide. Spawn + boost at the left.
 *  - Arena (rows 5–17): diamond and square pillars to juke around, 45° faces, practice balls, boosts.
 *  - Maze (bottom-left): a 1-tile serpentine corridor; a ball (0.95 tile wide) only just fits.
 *  - Team field (bottom-right): red tiles (your speed bonus) and blue tiles (no bonus for you).
 *
 * Legend: '#' wall, '.' floor, '1' '3' '7' '9' diagonals (numpad position = solid corner),
 *         'r'/'b' team tiles, '+' boost pad, 'P' spawn, 'd' practice ball.
 */
export const FEEL_LAB: readonly string[] = [
  '################################################', // 0
  '#7............................................9#', // 1  runway
  '#..P..+........................................#', // 2
  '#1............................................3#', // 3
  '####...###############....###############...####', // 4
  '#7............................................9#', // 5  arena
  '#.......+..............................+.......#', // 6
  '#...................d......d...................#', // 7
  '#........31.........................31.........#', // 8
  '#........97...........31............97.........#', // 9
  '#....................3##1......................#', // 10
  '#....................9##7......................#', // 11
  '#..............d......97.......d...............#', // 12
  '#..............................................#', // 13
  '#........##.........................##.........#', // 14
  '#........##.........................##.........#', // 15
  '#......................+.......................#', // 16
  '#1............................................3#', // 17
  '##.#########################..............######', // 18
  '##..................###........................#', // 19 maze | team field
  '###################.###rrrrrrrrrrrrbbbbbbbbbbbb#', // 20
  '##..................###rrrrrrrrrrrrbbbbbbbbbbbb#', // 21
  '##.####################rrrrrrrrrrrrbbbbbbbbbbbb#', // 22
  '##..................###rrrrrrrrrrrrbbbbb+bbbbbb#', // 23
  '###################.###rrrrrrrrrrrrbbbbbbbbbbbb#', // 24
  '##..................###rrrrrrrrrrrrbbbbbbbbbbbb#', // 25
  '##.####################rrrrrrrrrrrrbbbbbbbbbbbb#', // 26
  '##.....................rrrrrrrrrrrrbbbbbbbbbbbb#', // 27
  '#######################........................#', // 28
  '################################################', // 29
];
