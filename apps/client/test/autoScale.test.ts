import { describe, expect, it } from 'vitest';
import { AutoScale } from '../src/autoScale.ts';

/** Runs at `fpsAt(scale)` frames per second per viewer and returns the time reached. */
function run(a: AutoScale, from: number, seconds: number, viewers: number, fpsAt: (scale: number) => number): number {
  let owed = 0;
  let now = from;
  for (; now < from + seconds * 1000; now += 10) {
    owed += (fpsAt(a.scale) * viewers) / 100;
    for (; owed >= 1; owed--) a.frameSent();
    a.update(now, viewers);
  }
  return now;
}

describe('automatic picture size', () => {
  it('stays at full size when the server keeps up', () => {
    const a = new AutoScale(30);
    run(a, 0, 60, 4, () => 30);
    expect(a.scale).toBe(1);
  });

  it('steps down until the frame rate holds, and no further', () => {
    const a = new AutoScale(30);
    run(a, 0, 15, 2, (scale) => (scale > 0.9 ? 15 : 30));
    expect(a.scale).toBeCloseTo(5 / 6);
  });

  it('tries the larger size again later, and keeps it if it works now', () => {
    const a = new AutoScale(30);
    const t = run(a, 0, 10, 2, (scale) => (scale > 0.9 ? 15 : 30));
    run(a, t, 40, 2, () => 30);
    expect(a.scale).toBe(1);
  });

  it('goes back to full size when a player leaves', () => {
    const a = new AutoScale(30);
    const t = run(a, 0, 10, 2, (scale) => (scale > 0.9 ? 15 : 30));
    a.update(t, 1);
    expect(a.scale).toBe(1);
  });
});
