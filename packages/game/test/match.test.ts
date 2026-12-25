import { describe, expect, it } from 'vitest';
import { TICK_RATE, tileCenter, type InputState } from '@game/sim';
import { Match, type GameEvent, type Difficulty, type MatchOptions } from '../src/index.ts';

const ME = 1;
const FOE = 2;
const STILL = new Map<number, InputState>();

/** Two people and no bots, with play under way. */
function duel(mode: MatchOptions['mode']): Match {
  let id = 100;
  const m = new Match({ mode, difficulty: 'normal', teamSize: 1, nextId: () => ++id });
  m.addPerson(ME, 'Me', 'red');
  m.addPerson(FOE, 'Foe', 'blue');
  while (m.phase === 'countdown') m.step(STILL);
  return m;
}

function put(m: Match, id: number, at: { x: number; y: number }): void {
  m.sim.resetBall(id, at.x, at.y);
}

function run(m: Match, ticks: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < ticks; i++) events.push(...m.step(STILL).game);
  return events;
}

const types = (events: GameEvent[]) => events.map((e) => e.type);

describe('Capture the Flag', () => {
  it('scores by bringing their flag home', () => {
    const m = duel('ctf');
    put(m, ME, m.flags[1]!.home);
    expect(types(run(m, 1))).toEqual(['grab']);
    expect(m.sim.getBall(ME)!.carrying).toBe(true);
    put(m, ME, m.flags[0]!.home);
    expect(types(run(m, 1))).toEqual(['score']);
    expect(m.score).toEqual({ red: 1, blue: 0 });
    expect(m.flags[1]!.carrier).toBeNull();
  });

  it('does not score while your own flag is away', () => {
    const m = duel('ctf');
    put(m, ME, m.flags[1]!.home);
    put(m, FOE, m.flags[0]!.home);
    run(m, 1);
    put(m, FOE, { x: 8, y: 2 });
    put(m, ME, m.flags[0]!.home);
    run(m, 30);
    expect(m.score.red).toBe(0);
    put(m, FOE, tileCenter(12, 11)); // onto a spike: their flag run ends and ours comes home
    expect(types(run(m, 1))).toContain('pop');
    run(m, 1);
    expect(m.score.red).toBe(1);
  });

  it('pops a carrier who is touched, after a moment of safety, and brings them back', () => {
    const m = duel('ctf');
    const home = m.flags[1]!.home;
    put(m, ME, home);
    put(m, FOE, { x: home.x, y: home.y + 0.385 });
    expect(types(run(m, 10))).toEqual(['grab']);
    const events = run(m, 10);
    expect(events).toMatchObject([{ type: 'pop', player: ME, by: FOE, hadFlag: true }]);
    expect(m.sim.getBall(ME)).toBeUndefined();
    expect(m.flags[1]!.carrier).toBeNull();
    run(m, 3 * TICK_RATE + 1);
    expect(m.sim.getBall(ME)).toBeDefined();
    expect(m.players.get(ME)!.alive).toBe(true);
  });

  it('pops both when two carriers touch', () => {
    const m = duel('ctf');
    put(m, ME, m.flags[1]!.home);
    put(m, FOE, m.flags[0]!.home);
    run(m, 20);
    put(m, ME, { x: 8, y: 4 });
    put(m, FOE, { x: 8.38, y: 4 });
    expect(types(run(m, 1))).toEqual(['pop', 'pop']);
  });

  it('ends at three', () => {
    const m = duel('ctf');
    for (let i = 0; i < 3; i++) {
      put(m, ME, m.flags[1]!.home);
      run(m, 1);
      put(m, ME, m.flags[0]!.home);
      run(m, 1);
    }
    expect(m.phase).toBe('over');
    expect(m.winner).toBe('red');
  });
});

describe('other modes', () => {
  it('Center Flag scores in the opposing base', () => {
    const m = duel('center');
    put(m, ME, m.flags[0]!.home);
    run(m, 1);
    put(m, ME, m.scoringSpot('red')!);
    run(m, 1);
    expect(m.score.red).toBe(1);
  });

  it('Keep Away gives a point per second held', () => {
    const m = duel('keepaway');
    put(m, ME, m.flags[0]!.home);
    run(m, 5 * TICK_RATE + 1);
    expect(m.score).toEqual({ red: 5, blue: 0 });
  });

  it('Survival adds hunters and ends when the last runner is caught', () => {
    const m = new Match({ mode: 'survival', difficulty: 'easy', teamSize: 3, nextId: (() => { let n = 10; return () => ++n; })() });
    m.addPerson(ME, 'Me');
    while (m.phase === 'countdown') m.step(STILL);
    expect(m.carries(ME)).toBe(true);
    const events: GameEvent[] = [];
    for (let i = 0; i < 120 * TICK_RATE && m.phase !== 'over'; i++) events.push(...m.step(STILL).game);
    expect(m.phase).toBe('over'); // someone sitting still gets caught
    expect(events.at(-1)!.type).toBe('end');
  });

  it('Practice has no bots, clock or end', () => {
    const m = duel('practice');
    run(m, 200);
    expect(m.phase).toBe('playing');
    expect([...m.players.values()].some((p) => p.bot)).toBe(false);
  });
});

describe('computer players', () => {
  it('fill the empty places and make way for people', () => {
    const m = new Match({ mode: 'ctf', difficulty: 'normal', teamSize: 3, nextId: (() => { let n = 10; return () => ++n; })() });
    const count = () => [...m.players.values()].map((p) => `${p.team}${p.bot ? ' bot' : ''}`).sort();
    expect(count()).toEqual(['blue bot', 'blue bot', 'blue bot', 'red bot', 'red bot', 'red bot']);
    m.addPerson(ME, 'Me');
    expect(count()).toEqual(['blue bot', 'blue bot', 'blue bot', 'red', 'red bot', 'red bot']);
    m.remove(ME);
    expect(count().length).toBe(6);
  });

  /** Goals for each side over a few matches, with the sides swapped halfway. */
  function contest(a: Difficulty, b: Difficulty): [number, number] {
    const goals: [number, number] = [0, 0];
    for (const seed of [1, 2]) {
      const m = new Match({ mode: 'center', difficulty: 'normal', teamSize: 3, seed });
      const aSide = seed % 2 ? 'red' : 'blue';
      for (const p of m.players.values()) p.bot!.setDifficulty(p.team === aSide ? a : b);
      while (m.phase !== 'over' && m.played < 300 * TICK_RATE) m.step(STILL);
      goals[0] += m.score[aSide];
      goals[1] += m.score[aSide === 'red' ? 'blue' : 'red'];
    }
    return goals;
  }

  it('play to win, and better ones win more', () => {
    const [hard, easy] = contest('hard', 'easy');
    expect(hard).toBeGreaterThanOrEqual(5);
    expect(hard).toBeGreaterThan(easy * 2);
  }, 30_000);

  it('are repeatable from the same seed', () => {
    const play = () => {
      const m = new Match({ mode: 'ctf', difficulty: 'hard', teamSize: 2, seed: 5 });
      for (let i = 0; i < 1500; i++) m.step(STILL);
      return JSON.stringify(m.sim.snapshot());
    };
    expect(play()).toBe(play());
  });
});
