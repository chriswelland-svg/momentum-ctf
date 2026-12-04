/**
 * Wire protocol (IMPLEMENTATION_PLAN.md §5).
 *
 * Hot path is binary: clients send a 6-byte input every tick; the server sends a
 * snapshot every few ticks (28 bytes per ball). Rare messages (join, roster, ping)
 * are JSON text frames. Bump PROTOCOL_VERSION on any change to these layouts.
 */
import type { Axis, Feel, InputState, Team } from '@game/sim';

export const PROTOCOL_VERSION = 1;
/** Server sends a snapshot every this many ticks (60 Hz / 3 = 20 Hz). */
export const SNAPSHOT_EVERY_TICKS = 3;

// ---------- input mask ----------

const LEFT = 1;
const RIGHT = 2;
const UP = 4;
const DOWN = 8;

export function inputToMask(i: InputState): number {
  return (i.x < 0 ? LEFT : 0) | (i.x > 0 ? RIGHT : 0) | (i.y < 0 ? UP : 0) | (i.y > 0 ? DOWN : 0);
}

export function maskToInput(m: number): InputState {
  const x = ((m & RIGHT ? 1 : 0) - (m & LEFT ? 1 : 0)) as Axis;
  const y = ((m & DOWN ? 1 : 0) - (m & UP ? 1 : 0)) as Axis;
  return { x, y };
}

// ---------- binary messages ----------

export const MSG_INPUT = 1;
export const MSG_SNAPSHOT = 2;

/** Client → server: [u8 type][u32 seq][u8 mask]. */
export function encodeInput(seq: number, input: InputState): ArrayBuffer {
  const buf = new ArrayBuffer(6);
  const v = new DataView(buf);
  v.setUint8(0, MSG_INPUT);
  v.setUint32(1, seq >>> 0);
  v.setUint8(5, inputToMask(input));
  return buf;
}

export function decodeInput(data: ArrayBuffer | Uint8Array): { seq: number; input: InputState } | null {
  const v = view(data);
  if (v.byteLength !== 6 || v.getUint8(0) !== MSG_INPUT) return null;
  return { seq: v.getUint32(1), input: maskToInput(v.getUint8(5)) };
}

export interface BallSnapshot {
  id: number;
  team: Team;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  av: number;
  /** The input this ball is currently using (for predicting other players). */
  input: InputState;
  grip: boolean;
  carrying: boolean;
}

export interface Snapshot {
  /** Server tick this state is from (after the step). */
  tick: number;
  /** Highest input seq from this client the server has applied. */
  ack: number;
  balls: BallSnapshot[];
  boostCooldowns: number[];
}

const BALL_BYTES = 2 + 6 * 4 + 1 + 1; // id, 6 floats, input mask, flags
const TEAM_CODE: Record<Team, number> = { red: 0, blue: 1, neutral: 2 };
const TEAM_OF = ['red', 'blue', 'neutral'] as const;

/**
 * Server → client: [u8 type][u32 tick][u32 ack][u8 n] n × ball [u8 pads] pads × u16.
 * The ack differs per client, so the server encodes once and patches bytes 5–8.
 */
export function encodeSnapshot(s: Snapshot): ArrayBuffer {
  const size = 1 + 4 + 4 + 1 + s.balls.length * BALL_BYTES + 1 + s.boostCooldowns.length * 2;
  const buf = new ArrayBuffer(size);
  const v = new DataView(buf);
  let o = 0;
  v.setUint8(o, MSG_SNAPSHOT); o += 1;
  v.setUint32(o, s.tick >>> 0); o += 4;
  v.setUint32(o, s.ack >>> 0); o += 4;
  v.setUint8(o, s.balls.length); o += 1;
  for (const b of s.balls) {
    v.setUint16(o, b.id); o += 2;
    for (const f of [b.x, b.y, b.vx, b.vy, b.angle, b.av]) {
      v.setFloat32(o, f); o += 4;
    }
    v.setUint8(o, inputToMask(b.input)); o += 1;
    v.setUint8(o, (b.grip ? 1 : 0) | (b.carrying ? 2 : 0) | (TEAM_CODE[b.team] << 2)); o += 1;
  }
  v.setUint8(o, s.boostCooldowns.length); o += 1;
  for (const cd of s.boostCooldowns) {
    v.setUint16(o, Math.min(0xffff, cd)); o += 2;
  }
  return buf;
}

/** Overwrite the ack field of an encoded snapshot (in a copy). */
export function withAck(encoded: ArrayBuffer, ack: number): ArrayBuffer {
  const copy = encoded.slice(0);
  new DataView(copy).setUint32(5, ack >>> 0);
  return copy;
}

export function decodeSnapshot(data: ArrayBuffer | Uint8Array): Snapshot | null {
  const v = view(data);
  if (v.byteLength < 11 || v.getUint8(0) !== MSG_SNAPSHOT) return null;
  let o = 1;
  const tick = v.getUint32(o); o += 4;
  const ack = v.getUint32(o); o += 4;
  const n = v.getUint8(o); o += 1;
  const balls: BallSnapshot[] = [];
  for (let i = 0; i < n; i++) {
    const id = v.getUint16(o); o += 2;
    const f: number[] = [];
    for (let k = 0; k < 6; k++) {
      f.push(v.getFloat32(o)); o += 4;
    }
    const input = maskToInput(v.getUint8(o)); o += 1;
    const flags = v.getUint8(o); o += 1;
    balls.push({
      id,
      team: TEAM_OF[(flags >> 2) & 3] ?? 'neutral',
      x: f[0]!, y: f[1]!, vx: f[2]!, vy: f[3]!, angle: f[4]!, av: f[5]!,
      input,
      grip: (flags & 1) !== 0,
      carrying: (flags & 2) !== 0,
    });
  }
  const pads = v.getUint8(o); o += 1;
  const boostCooldowns: number[] = [];
  for (let i = 0; i < pads; i++) {
    boostCooldowns.push(v.getUint16(o)); o += 2;
  }
  return { tick, ack, balls, boostCooldowns };
}

function view(data: ArrayBuffer | Uint8Array): DataView {
  return data instanceof Uint8Array ? new DataView(data.buffer, data.byteOffset, data.byteLength) : new DataView(data);
}

// ---------- JSON messages ----------

export interface PlayerInfo {
  id: number;
  name: string;
  team: Team;
}

export type ClientMessage =
  | { t: 'hello'; name: string; version: number }
  | { t: 'ping'; c: number }
  | { t: 'reset' };

export type ServerMessage =
  | { t: 'welcome'; id: number; team: Team; map: string; feel: Feel; tickRate: number; version: number }
  | { t: 'roster'; players: PlayerInfo[] }
  | { t: 'pong'; c: number }
  | { t: 'error'; message: string };
