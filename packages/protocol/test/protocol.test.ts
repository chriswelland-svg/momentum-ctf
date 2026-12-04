import { describe, expect, it } from 'vitest';
import type { InputState } from '@game/sim';
import { decodeInput, decodeSnapshot, encodeInput, encodeSnapshot, inputToMask, maskToInput, withAck, type Snapshot } from '../src/index.ts';

describe('protocol', () => {
  it('round-trips every input combination through the mask', () => {
    for (const x of [-1, 0, 1] as const)
      for (const y of [-1, 0, 1] as const) expect(maskToInput(inputToMask({ x, y }))).toEqual({ x, y });
  });

  it('round-trips an input message', () => {
    const input: InputState = { x: -1, y: 1 };
    expect(decodeInput(encodeInput(123456, input))).toEqual({ seq: 123456, input });
    expect(decodeInput(new Uint8Array([9, 9, 9]))).toBeNull();
  });

  it('round-trips a snapshot (floats at 32-bit precision) and patches the ack', () => {
    const s: Snapshot = {
      tick: 9001,
      ack: 77,
      balls: [
        { id: 3, team: 'blue', x: 12.345678, y: 3.25, vx: -2.5, vy: 7.5, angle: 1.5, av: -0.25, input: { x: 1, y: -1 }, grip: true, carrying: false },
        { id: 9, team: 'neutral', x: 1, y: 2, vx: 0, vy: 0, angle: 0, av: 0, input: { x: 0, y: 0 }, grip: false, carrying: true },
      ],
      boostCooldowns: [0, 600, 17],
    };
    const decoded = decodeSnapshot(withAck(encodeSnapshot(s), 80))!;
    expect(decoded.tick).toBe(9001);
    expect(decoded.ack).toBe(80);
    expect(decoded.boostCooldowns).toEqual([0, 600, 17]);
    expect(decoded.balls[0]!.team).toBe('blue');
    expect(decoded.balls[0]!.x).toBeCloseTo(12.345678, 5);
    expect(decoded.balls[0]!.input).toEqual({ x: 1, y: -1 });
    expect(decoded.balls[0]!.grip).toBe(true);
    expect(decoded.balls[1]!.team).toBe('neutral');
    expect(decoded.balls[1]!.carrying).toBe(true);
    // 28 bytes per ball keeps a full 8v8 + practice balls snapshot well under 1 KB.
    expect(encodeSnapshot(s).byteLength).toBe(11 + 2 * 28 + 3 * 2);
  });
});
