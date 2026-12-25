/**
 * Wire protocol (IMPLEMENTATION_PLAN.md §5).
 *
 * Hot path is binary: clients send a 6-byte input every tick; the server sends a
 * snapshot every few ticks (28 bytes per ball). Rare messages (join, roster, ping)
 * are JSON text frames. Players normally receive rendered video frames instead of
 * snapshots; snapshots feed the server's own renderer. Bump PROTOCOL_VERSION on any change to these layouts.
 */
import type { Difficulty, GameEvent, ModeId, Phase, Side } from '@game/game';
import type { MapName } from '@game/maps';
import type { Axis, Feel, InputState, SimEvent, Team } from '@game/sim';

export const PROTOCOL_VERSION = 4;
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
export const MSG_FRAME = 3;
export const MSG_FRAME_ACK = 4;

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

// ---------- video frames (server-side rendering) ----------

/** How a player's picture is compressed. Browsers only decode vp8 on https or localhost pages; jpeg works anywhere. */
export type VideoCodec = 'vp8' | 'jpeg';

export interface VideoFrameMessage {
  /** Ball id of the player this picture is for. */
  viewer: number;
  /** Counts up per player; the browser reports it back so the server can spot a slow link. */
  seq: number;
  /** Highest input seq visible in this picture. */
  ack: number;
  /** Decodable without earlier frames. */
  key: boolean;
  data: Uint8Array;
}

const FRAME_HEADER = 1 + 2 + 4 + 4 + 1;

/** Renderer → server → player: [u8 type][u16 viewer][u32 seq][u32 ack][u8 key] picture bytes. */
export function encodeFrame(f: VideoFrameMessage): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(FRAME_HEADER + f.data.byteLength);
  const v = new DataView(out.buffer);
  v.setUint8(0, MSG_FRAME);
  v.setUint16(1, f.viewer);
  v.setUint32(3, f.seq >>> 0);
  v.setUint32(7, f.ack >>> 0);
  v.setUint8(11, f.key ? 1 : 0);
  out.set(f.data, FRAME_HEADER);
  return out;
}

/** `data` is a view into the message, not a copy. */
export function decodeFrame(message: ArrayBuffer | Uint8Array): VideoFrameMessage | null {
  const v = view(message);
  if (v.byteLength <= FRAME_HEADER || v.getUint8(0) !== MSG_FRAME) return null;
  return {
    viewer: v.getUint16(1),
    seq: v.getUint32(3),
    ack: v.getUint32(7),
    key: v.getUint8(11) === 1,
    data: new Uint8Array(v.buffer, v.byteOffset + FRAME_HEADER, v.byteLength - FRAME_HEADER),
  };
}

/** Player → server: [u8 type][u32 seq], the newest frame that has arrived. */
export function encodeFrameAck(seq: number): ArrayBuffer {
  const buf = new ArrayBuffer(5);
  const v = new DataView(buf);
  v.setUint8(0, MSG_FRAME_ACK);
  v.setUint32(1, seq >>> 0);
  return buf;
}

export function decodeFrameAck(data: ArrayBuffer | Uint8Array): number | null {
  const v = view(data);
  return v.byteLength === 5 && v.getUint8(0) === MSG_FRAME_ACK ? v.getUint32(1) : null;
}

function view(data: ArrayBuffer | Uint8Array): DataView {
  return data instanceof Uint8Array ? new DataView(data.buffer, data.byteOffset, data.byteLength) : new DataView(data);
}

// ---------- JSON messages ----------

export interface PlayerInfo {
  id: number;
  name: string;
  team: Team;
  /** Played by the computer. */
  bot: boolean;
}

/** The match as shown on screen. Sent whenever any of it changes. */
export interface GameState {
  mode: ModeId;
  difficulty: Difficulty;
  teamSize: number;
  phase: Phase;
  countdown: number;
  /** Seconds left, or survived so far in Survival. */
  clock: number;
  overtime: boolean;
  score: Record<Side, number>;
  winner: Side | null;
  flags: Array<{ team: Team; carrier: number | null }>;
  /** Players waiting to come back: [id, seconds], -1 = out until the next match. */
  out: Array<[id: number, seconds: number]>;
  /** Whoever may choose the game: the person who has been here longest. */
  host: number;
}

/** Everyone's position for the minimap, in tiles. */
export type RadarBlip = [id: number, team: Team, x: number, y: number, carrying: boolean];

/** Which way a player is looking at the game. The server's renderer draws it. */
export interface ViewSettings {
  view: 'third' | 'overhead';
  projection: 'perspective' | 'ortho';
}

export type ClientMessage =
  /** With `video`, the server streams pictures; without, it sends snapshots to a client that renders itself. */
  | { t: 'hello'; name: string; version: number; video?: VideoCodec }
  | { t: 'ping'; c: number }
  | { t: 'reset' }
  /** Start a new match. Only the host may. */
  | { t: 'play'; mode: ModeId; difficulty: Difficulty; teamSize: number }
  | ({ t: 'view' } & ViewSettings)
  /** The video decoder lost its place and needs a fresh key frame. */
  | { t: 'keyframe' };

export type ServerMessage =
  | { t: 'welcome'; id: number; team: Team; map: string; feel: Feel; tickRate: number; version: number }
  | { t: 'roster'; players: PlayerInfo[] }
  | { t: 'game'; game: GameState }
  | { t: 'news'; events: GameEvent[] }
  | { t: 'radar'; map: MapName; blips: RadarBlip[] }
  | { t: 'pong'; c: number }
  | { t: 'error'; message: string }
  | ({ t: 'renderer' } & RendererStats);

// ---------- server ↔ its renderer (loopback only) ----------

export interface Viewer extends ViewSettings {
  id: number;
  codec: VideoCodec;
}

/** A flag to draw: on its stand at x, y (metres), or on a ball. */
export interface FlagView {
  team: Team;
  x: number;
  y: number;
  carrier: number | null;
}

export type ToRenderer =
  /** Everyone who needs a picture. Sent whenever it changes. */
  | { t: 'viewers'; viewers: Viewer[] }
  /** A new match: forget everything and build this map. */
  | { t: 'map'; map: MapName }
  | { t: 'flags'; flags: FlagView[] }
  /** Sent every tick just before that tick's snapshot: [ball id, last input applied]. */
  | { t: 'tick'; acks: Array<[id: number, ack: number]>; events: Array<SimEvent | GameEvent> }
  | { t: 'keyframe'; id: number };

/** What draws the game and how long each step takes, so a slow server can be diagnosed from the HUD. */
export interface RendererStats {
  drawnBy: string;
  /** From starting a picture to having its pixels, ms. */
  drawMs: number;
  compressMs: number;
}

export type FromRenderer = { t: 'ready'; backend: string; width: number; height: number; fps: number } | ({ t: 'stats' } & RendererStats) | { t: 'failed'; message: string };
