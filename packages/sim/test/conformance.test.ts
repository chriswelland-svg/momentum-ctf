/**
 * Conformance suite: the movement feel, as numbers. If one of these fails, the game no
 * longer feels like the spec in IMPLEMENTATION_PLAN.md §2. Change the spec deliberately
 * (feel.ts SPEC + plan) or fix the code, never loosen a tolerance to make a test pass.
 */
import { describe, expect, it } from 'vitest';
import {
  DT,
  SPEC,
  Sim,
  TILE,
  parseAsciiMap,
  type Ball,
  type InputState,
  type MapData,
  type SimEvent,
} from '../src/index.ts';

// ---------- helpers ----------

/** An open rectangle of floor with a wall border. `edit` can paint tiles. */
function openMap(w: number, h: number, edit?: (g: string[][]) => void): MapData {
  const g: string[][] = Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => (r === 0 || c === 0 || r === h - 1 || c === w - 1 ? '#' : '.')),
  );
  g[1]![1] = 'P';
  edit?.(g);
  return parseAsciiMap('test', g.map((row) => row.join('')));
}

const at = (col: number, row: number) => ({ x: (col + 0.5) * TILE, y: (row + 0.5) * TILE });

function hold(ball: Ball, x: -1 | 0 | 1, y: -1 | 0 | 1): Map<number, InputState> {
  return new Map([[ball.id, { x, y }]]);
}

/** Steps until `pred` is true; returns elapsed seconds. */
function timeUntil(sim: Sim, inputs: Map<number, InputState>, pred: () => boolean, maxSeconds = 30): number {
  for (let i = 1; i <= maxSeconds / DT; i++) {
    sim.step(inputs);
    if (pred()) return i * DT;
  }
  throw new Error('condition never met');
}

function run(sim: Sim, inputs: Map<number, InputState>, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) events.push(...sim.step(inputs));
  return events;
}

function spawnRunner(width = 140, height = 140) {
  const sim = new Sim(openMap(width, height));
  const p = at(10, Math.floor(height / 2));
  const ball = sim.addBall('red', p.x, p.y);
  const s = () => sim.getBallState(ball.id);
  return { sim, ball, s };
}

// ---------- movement curve ----------

describe('acceleration from rest', () => {
  it('matches the spec curve: half speed, 90%, top speed', () => {
    const { sim, ball, s } = spawnRunner();
    const right = hold(ball, 1, 0);
    const tHalf = timeUntil(sim, right, () => s().vx >= 0.5 * sim.feel.topSpeed);
    const t90 = tHalf + timeUntil(sim, right, () => s().vx >= 0.9 * sim.feel.topSpeed);
    const tTop = t90 + timeUntil(sim, right, () => s().vx >= sim.feel.topSpeed);
    expect(Math.abs(tHalf - SPEC.timeToHalfSpeed)).toBeLessThan(0.03);
    expect(Math.abs(t90 - SPEC.timeTo90)).toBeLessThan(0.03);
    expect(Math.abs(tTop - SPEC.timeToTopSpeed)).toBeLessThan(0.05);
  });

  it('holds top speed as a soft ceiling, not a runaway or a hard stop', () => {
    const { sim, ball, s } = spawnRunner();
    const right = hold(ball, 1, 0);
    run(sim, right, 5);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 120; i++) {
      sim.step(right);
      lo = Math.min(lo, s().vx);
      hi = Math.max(hi, s().vx);
    }
    expect(lo).toBeGreaterThan(2.45);
    expect(hi).toBeLessThan(2.52);
  });

  it('does not normalise diagonals: each axis is capped separately', () => {
    const sim = new Sim(openMap(140, 140));
    const p = at(10, 10);
    const ball = sim.addBall('red', p.x, p.y);
    run(sim, hold(ball, 1, 1), 6);
    const st = sim.getBallState(ball.id);
    expect(Math.abs(Math.hypot(st.vx, st.vy) - SPEC.diagonalTopSpeed)).toBeLessThan(0.04);
    expect(Math.abs(st.vx - st.vy)).toBeLessThan(1e-9);
  });
});

describe('coasting and braking', () => {
  it('glides about 12 tiles from top speed, halving speed every ~1.4 s', () => {
    const { sim, ball, s } = spawnRunner();
    run(sim, hold(ball, 1, 0), 5);
    const v0 = s().vx;
    const x0 = s().x;
    const none = new Map<number, InputState>();
    const halfLife = timeUntil(sim, none, () => s().vx <= v0 / 2);
    timeUntil(sim, none, () => s().vx < 0.002);
    const glideTiles = (s().x - x0) / TILE;
    expect(Math.abs(halfLife - SPEC.coastHalfLife)).toBeLessThan(0.03);
    expect(Math.abs(glideTiles - SPEC.glideTiles)).toBeLessThan(0.3);
  });

  it('stops in ~1.2 s and fully reverses in ~4 s when holding the opposite key', () => {
    const { sim, ball, s } = spawnRunner();
    run(sim, hold(ball, 1, 0), 5);
    const left = hold(ball, -1, 0);
    const tStop = timeUntil(sim, left, () => s().vx <= 0);
    const tReverse = tStop + timeUntil(sim, left, () => s().vx <= -0.9 * sim.feel.topSpeed);
    expect(Math.abs(tStop - SPEC.stopTime)).toBeLessThan(0.04);
    expect(Math.abs(tReverse - SPEC.reversalTo90)).toBeLessThan(0.05);
  });
});

// ---------- modifiers ----------

describe('modifiers', () => {
  it('Grip reaches top speed much sooner but keeps the same top speed', () => {
    const { sim, ball, s } = spawnRunner();
    ball.grip = true;
    const right = hold(ball, 1, 0);
    const t = timeUntil(sim, right, () => s().vx >= sim.feel.topSpeed);
    expect(Math.abs(t - SPEC.gripTimeToTopSpeed)).toBeLessThan(0.04);
    run(sim, right, 3);
    expect(s().vx).toBeLessThan(2.52);
  });

  it('own team tiles raise speed to ~4.4 m/s; enemy tiles and flag carriers get nothing', () => {
    const allRed = (g: string[][]) => {
      for (let r = 1; r < g.length - 1; r++) for (let c = 1; c < g[0]!.length - 1; c++) g[r]![c] = 'r';
      g[1]![1] = 'P';
    };
    const sim = new Sim(openMap(300, 15, allRed));
    const red = sim.addBall('red', at(5, 3).x, at(5, 3).y);
    const blue = sim.addBall('blue', at(5, 7).x, at(5, 7).y);
    const carrier = sim.addBall('red', at(5, 11).x, at(5, 11).y);
    carrier.carrying = true;
    const inputs = new Map<number, InputState>([
      [red.id, { x: 1, y: 0 }],
      [blue.id, { x: 1, y: 0 }],
      [carrier.id, { x: 1, y: 0 }],
    ]);
    run(sim, inputs, 12);
    expect(Math.abs(sim.getBallState(red.id).vx - SPEC.teamTileTerminalSpeed)).toBeLessThan(0.05);
    expect(sim.getBallState(blue.id).vx).toBeLessThan(2.52);
    expect(sim.getBallState(carrier.id).vx).toBeLessThan(2.52);
  });
});

// ---------- boost ----------

describe('boost pads', () => {
  function boostRig() {
    const sim = new Sim(openMap(120, 7, (g) => (g[3]![20] = '+')));
    const ball = sim.addBall('red', at(17, 3).x, at(17, 3).y);
    return { sim, ball, s: () => sim.getBallState(ball.id) };
  }

  it('launches at 3× top speed along your heading, then decays back in ~2.2 s over ~25 tiles', () => {
    const { sim, ball, s } = boostRig();
    const right = hold(ball, 1, 0);
    let boosted = false;
    for (let i = 0; i < 600 && !boosted; i++) boosted = sim.step(right).some((e) => e.type === 'boost');
    expect(boosted).toBe(true);
    expect(Math.hypot(s().vx, s().vy)).toBeCloseTo(sim.feel.boostSpeed, 6);
    expect(Math.abs(s().vy)).toBeLessThan(1e-6);

    const x0 = s().x;
    const none = new Map<number, InputState>();
    const t = timeUntil(sim, none, () => s().vx <= sim.feel.topSpeed);
    const tiles = (s().x - x0) / TILE;
    expect(Math.abs(t - SPEC.boostDecayTime)).toBeLessThan(0.04);
    expect(Math.abs(tiles - SPEC.boostDecayTiles)).toBeLessThan(0.5);
  });

  it('recharges in 10 s and does nothing to a ball standing still', () => {
    const { sim, ball } = boostRig();
    sim.resetBall(ball.id, sim.boosts[0]!.x, sim.boosts[0]!.y);
    expect(sim.step().some((e) => e.type === 'boost')).toBe(false);
    sim.setBallVelocity(ball.id, 0.5, 0);
    expect(sim.step().some((e) => e.type === 'boost')).toBe(true);
    expect(sim.boosts[0]!.cooldown).toBe(sim.feel.boostCooldownTicks);
    run(sim, new Map(), 10);
    expect(sim.boosts[0]!.cooldown).toBe(0);
  });
});

// ---------- collisions ----------

describe('collisions', () => {
  function bounceRig(speed: number) {
    // Start ~1 tile from the right wall: coasting loses 0.5 m/s per metre travelled,
    // so a ball launched from far away would arrive under the 1 m/s bounce threshold.
    const sim = new Sim(openMap(40, 7));
    const ball = sim.addBall('red', at(37, 3).x, at(37, 3).y);
    sim.setBallVelocity(ball.id, speed, 0);
    return { sim, ball, s: () => sim.getBallState(ball.id) };
  }

  it('head-on wall bounce keeps ~20% of the impact speed', () => {
    const { sim, s } = bounceRig(2.5);
    let vIn = 0;
    for (let i = 0; i < 300; i++) {
      const before = s().vx * (1 - sim.feel.linearDamping * DT);
      sim.step();
      if (s().vx < 0) {
        vIn = before;
        break;
      }
    }
    expect(vIn).toBeGreaterThan(2);
    const ratio = -s().vx / vIn;
    expect(Math.abs(ratio - SPEC.wallRestitution)).toBeLessThan(0.03);
  });

  it('slow impacts (under ~1 m/s) do not bounce at all', () => {
    const { sim, s } = bounceRig(0.8);
    run(sim, new Map(), 2);
    expect(s().vx).toBeGreaterThan(-0.02);
  });

  it('a 45° wall redirects far more speed than a square wall', () => {
    // Staircase of '9' diagonals (solid top-right) with solid wall above-right of it.
    const slope = (g: string[][]) => {
      for (let i = 0; i <= 20; i++) {
        const r = 10 + i;
        const c = 30 + i;
        g[r]![c] = '9';
        for (let cc = c + 1; cc < g[0]!.length - 1; cc++) g[r]![cc] = '#';
      }
    };
    const sim = new Sim(openMap(60, 60, slope));
    const ball = sim.addBall('red', at(30, 20).x, at(30, 20).y);
    sim.setBallVelocity(ball.id, 2.5, 0);
    let vIn = 0;
    let hit = false;
    for (let i = 0; i < 600 && !hit; i++) {
      vIn = sim.getBallState(ball.id).vx;
      hit = sim.step().some((e) => e.type === 'wallHit');
    }
    expect(hit).toBe(true);
    run(sim, new Map(), 10 * DT);
    const st = sim.getBallState(ball.id);
    const kept = Math.hypot(st.vx, st.vy) / vIn;
    expect(kept).toBeGreaterThan(2 * SPEC.wallRestitution);
    expect(st.vy).toBeGreaterThan(0.1); // slid along the slope, down-right
    expect(st.vx).toBeGreaterThan(0.1);
  });

  it('equal balls colliding head-on split momentum per restitution 0.2 (40% / 60%)', () => {
    const sim = new Sim(openMap(40, 7));
    const a = sim.addBall('red', at(10, 3).x, at(10, 3).y);
    const b = sim.addBall('blue', at(15, 3).x, at(15, 3).y);
    sim.setBallVelocity(a.id, 2.5, 0);
    let vIn = 0;
    let bumped = false;
    for (let i = 0; i < 300 && !bumped; i++) {
      vIn = sim.getBallState(a.id).vx * (1 - sim.feel.linearDamping * DT);
      bumped = sim.step().some((e) => e.type === 'bump');
    }
    expect(bumped).toBe(true);
    expect(Math.abs(sim.getBallState(a.id).vx / vIn - 0.4)).toBeLessThan(0.05);
    expect(Math.abs(sim.getBallState(b.id).vx / vIn - 0.6)).toBeLessThan(0.05);
  });

  it('a ball fits through a 1-tile corridor', () => {
    const corridor = (g: string[][]) => {
      for (let c = 10; c <= 30; c++) {
        g[3]![c] = '#';
        g[5]![c] = '#';
      }
    };
    const sim = new Sim(openMap(40, 9, corridor));
    const ball = sim.addBall('red', at(5, 4).x, at(5, 4).y);
    const t = timeUntil(sim, hold(ball, 1, 0), () => sim.getBallState(ball.id).x > 32 * TILE, 15);
    expect(t).toBeLessThan(15);
  });
});

// ---------- determinism ----------

describe('determinism', () => {
  it('identical inputs produce bit-identical results', () => {
    const script = (tick: number): InputState => ({
      x: ([1, 1, 0, -1, -1, 0, 1, 0] as const)[Math.floor(tick / 37) % 8]!,
      y: ([0, 1, 1, 1, 0, -1, -1, 0] as const)[Math.floor(tick / 53) % 8]!,
    });
    const once = () => {
      const sim = new Sim(openMap(60, 40, (g) => {
        g[10]![20] = '+';
        g[20]![30] = '9';
        g[25]![12] = '#';
      }));
      const a = sim.addBall('red', at(10, 10).x, at(10, 10).y);
      const b = sim.addBall('blue', at(14, 11).x, at(14, 11).y);
      for (let t = 0; t < 1800; t++) sim.step(new Map([[a.id, script(t)], [b.id, script(t + 500)]]));
      return sim.snapshot();
    };
    expect(once()).toEqual(once());
  });

  it('snapshot → restore → replay reproduces the same trajectory (free space)', () => {
    const { sim, ball } = spawnRunner();
    const input = hold(ball, 1, 1);
    run(sim, input, 1);
    const snap = sim.snapshot();
    run(sim, input, 2);
    const first = sim.getBallState(ball.id);
    sim.restore(snap);
    run(sim, input, 2);
    expect(sim.getBallState(ball.id)).toEqual(first);
  });
});
