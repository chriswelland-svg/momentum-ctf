import { DT, NO_INPUT, Sim, TILE, parseAsciiMap, type InputState, type SimEvent, type Team } from '@game/sim';
import { FEEL_LAB } from '@game/maps';
import { VideoLink } from './videoLink.ts';
import {
  PROTOCOL_VERSION,
  SNAPSHOT_EVERY_TICKS,
  decodeFrameAck,
  decodeInput,
  encodeSnapshot,
  withAck,
  type BallSnapshot,
  type ClientMessage,
  type PlayerInfo,
  type RendererStats,
  type ServerMessage,
  type VideoCodec,
  type Viewer,
} from '@game/protocol';

/** Inputs buffered per player. Beyond this the oldest are dropped to cap added latency. */
const MAX_QUEUE = 4;
/** After this many ticks with no input (tab frozen, link stalled), treat keys as released. */
const STARVED_TICKS = 30;
const MAX_PLAYERS = 16;
const TICK_MS = DT * 1000;

/** Spawn tiles per team in the Feel Lab arena (left side red, right side blue). */
const SPAWNS: Record<'red' | 'blue', Array<[number, number]>> = {
  red: [[4, 8], [4, 11], [6, 14], [3, 16]],
  blue: [[43, 8], [43, 11], [41, 14], [44, 16]],
};

/** Whatever carries bytes to one client (a WebSocket, possibly behind the lag simulator). */
export interface Connection {
  send(data: string | ArrayBuffer | Uint8Array): void;
  close(): void;
}

interface Player {
  id: number;
  name: string;
  team: 'red' | 'blue';
  spawn: { x: number; y: number };
  conn: Connection;
  queue: Array<{ seq: number; input: InputState }>;
  lastQueued: number;
  input: InputState;
  ack: number;
  /** Ticks since an input last arrived. */
  starved: number;
  /** Set for players who watch the server's rendered video; null if they render snapshots themselves. */
  video: { viewer: Viewer; link: VideoLink } | null;
}

/** What the server's renderer needs from the game. */
export interface RenderFeed {
  viewers(viewers: Viewer[]): void;
  tick(acks: Array<[id: number, ack: number]>, events: SimEvent[], snapshot: ArrayBuffer): void;
  keyframe(id: number): void;
}

/**
 * One authoritative game (IMPLEMENTATION_PLAN.md §5). Steps the shared sim at 60 Hz,
 * consuming one buffered input per player per tick. The state goes to the server's own
 * renderer every tick, and players get the video it draws for them. A client that joins
 * without asking for video (the dev Feel Lab, tests) gets a snapshot every
 * SNAPSHOT_EVERY_TICKS ticks instead, tagged with the last input applied for it.
 */
export class Room {
  readonly sim: Sim;
  private readonly players = new Map<Connection, Player>();
  private readonly inputs = new Map<number, InputState>();
  /** The renderer currently attached, if any. */
  private feed: RenderFeed | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const map = parseAsciiMap('Feel Lab', FEEL_LAB);
    this.sim = new Sim(map);
    for (const t of map.dummySpawns) this.sim.addBallAtTile('neutral', t);
  }

  get playerCount(): number {
    return this.players.size;
  }

  get viewers(): Viewer[] {
    return [...this.players.values()].flatMap((p) => (p.video ? [p.video.viewer] : []));
  }

  /** Attach the renderer (or detach it with null). It is told about current viewers right away. */
  setRenderFeed(feed: RenderFeed | null): void {
    this.feed = feed;
    // A new renderer starts new video streams, so old frames in flight no longer count.
    for (const p of this.players.values()) p.video?.link.restart();
    feed?.viewers(this.viewers);
  }

  /** Pass on what draws the game and how fast, for the players' HUD. */
  onRendererStats({ drawnBy, drawMs, compressMs }: RendererStats): void {
    for (const p of this.players.values()) if (p.video) send(p.conn, { t: 'renderer', drawnBy, drawMs, compressMs });
  }

  /** Pass a rendered frame on to the player it was drawn for. */
  onFrame(viewerId: number, seq: number, key: boolean, message: Uint8Array): void {
    for (const p of this.players.values()) {
      if (p.id !== viewerId || !p.video) continue;
      const verdict = p.video.link.offer(seq, key);
      if (verdict === 'send') p.conn.send(message);
      else if (verdict === 'needKey') this.feed?.keyframe(viewerId);
      return;
    }
  }

  onMessage(conn: Connection, data: string | Uint8Array): void {
    if (typeof data !== 'string') {
      const player = this.players.get(conn);
      const arrived = decodeFrameAck(data);
      if (arrived !== null) {
        player?.video?.link.arrived(arrived);
        return;
      }
      const msg = decodeInput(data);
      if (!player || !msg || msg.seq <= player.lastQueued) return;
      player.lastQueued = msg.seq;
      player.queue.push(msg);
      if (player.queue.length > MAX_QUEUE) player.queue.splice(0, player.queue.length - MAX_QUEUE);
      return;
    }
    let msg: ClientMessage | null;
    try {
      msg = JSON.parse(data) as ClientMessage | null;
    } catch {
      return;
    }
    if (!msg) return;
    if (msg.t === 'hello') this.join(conn, msg.name, msg.version, msg.video);
    else if (msg.t === 'ping') send(conn, { t: 'pong', c: msg.c });
    else if (msg.t === 'reset') {
      const p = this.players.get(conn);
      if (p) this.sim.resetBall(p.id, p.spawn.x, p.spawn.y);
    } else if (msg.t === 'view') {
      const video = this.players.get(conn)?.video;
      if (!video) return;
      video.viewer.view = msg.view === 'overhead' ? 'overhead' : 'third';
      video.viewer.projection = msg.projection === 'ortho' ? 'ortho' : 'perspective';
      this.feed?.viewers(this.viewers);
    } else if (msg.t === 'keyframe') {
      const p = this.players.get(conn);
      if (p?.video) this.feed?.keyframe(p.id);
    }
  }

  onClose(conn: Connection): void {
    const p = this.players.get(conn);
    if (!p) return;
    this.players.delete(conn);
    this.inputs.delete(p.id);
    this.sim.removeBall(p.id);
    if (p.video) this.feed?.viewers(this.viewers);
    this.broadcastRoster();
  }

  /** Advance one tick; every few ticks, send snapshots. */
  tick(): void {
    for (const p of this.players.values()) {
      const next = p.queue.shift();
      if (next) {
        p.input = next.input;
        p.ack = next.seq;
        p.starved = 0;
      } else if (++p.starved > STARVED_TICKS) {
        // Nothing for half a second: don't let a frozen tab hold a key down forever.
        p.input = NO_INPUT;
      }
      // Briefly late: keep doing what the player was doing.
      this.inputs.set(p.id, p.input);
    }
    const events = this.sim.step(this.inputs);
    this.feedRenderer(events);
    if (this.sim.tick % SNAPSHOT_EVERY_TICKS === 0) this.broadcastSnapshot();
  }

  start(): void {
    let last = performance.now();
    let acc = 0;
    const loop = () => {
      const now = performance.now();
      acc = Math.min(acc + (now - last), 250);
      last = now;
      while (acc >= TICK_MS) {
        this.tick();
        acc -= TICK_MS;
      }
      this.timer = setTimeout(loop, 2);
    };
    loop();
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private join(conn: Connection, rawName: string, version: number, codec?: VideoCodec): void {
    if (this.players.has(conn)) return;
    if (version !== PROTOCOL_VERSION) {
      send(conn, { t: 'error', message: 'This page is out of date. Refresh to get the latest version.' });
      conn.close();
      return;
    }
    if (this.players.size >= MAX_PLAYERS) {
      send(conn, { t: 'error', message: 'The game is full.' });
      conn.close();
      return;
    }
    const team = this.pickTeam();
    const sameTeam = [...this.players.values()].filter((p) => p.team === team).length;
    const [col, row] = SPAWNS[team][sameTeam % SPAWNS[team].length]!;
    // Nudge repeat spawns apart so balls never start overlapping.
    const nudge = Math.floor(sameTeam / SPAWNS[team].length) * 1.1;
    const spawn = { x: (col + 0.5 + nudge) * TILE, y: (row + 0.5) * TILE };
    const ball = this.sim.addBall(team, spawn.x, spawn.y);
    const name = cleanName(rawName) || `Player ${ball.id}`;
    this.players.set(conn, {
      id: ball.id, name, team, spawn, conn,
      queue: [], lastQueued: 0, input: { ...NO_INPUT }, ack: 0, starved: 0,
      video: codec
        ? {
            viewer: { id: ball.id, codec: codec === 'vp8' ? 'vp8' : 'jpeg', view: 'third', projection: 'perspective' },
            link: new VideoLink(),
          }
        : null,
    });
    send(conn, {
      t: 'welcome', id: ball.id, team, map: 'feel-lab', feel: { ...this.sim.feel },
      tickRate: Math.round(1 / DT), version: PROTOCOL_VERSION,
    });
    if (codec) this.feed?.viewers(this.viewers);
    this.broadcastRoster();
  }

  private pickTeam(): 'red' | 'blue' {
    let red = 0;
    let blue = 0;
    for (const p of this.players.values()) p.team === 'red' ? red++ : blue++;
    return red <= blue ? 'red' : 'blue';
  }

  private broadcastRoster(): void {
    const players: PlayerInfo[] = [...this.players.values()].map((p) => ({ id: p.id, name: p.name, team: p.team }));
    for (const p of this.players.values()) send(p.conn, { t: 'roster', players });
  }

  /** Every tick, so the renderer always draws the present. Skipped when nobody is watching. */
  private feedRenderer(events: SimEvent[]): void {
    if (!this.feed) return;
    const watching = [...this.players.values()].filter((p) => p.video);
    if (watching.length === 0) return;
    this.feed.tick(watching.map((p) => [p.id, p.ack]), events, this.encodeState());
  }

  private broadcastSnapshot(): void {
    const receivers = [...this.players.values()].filter((p) => !p.video);
    if (receivers.length === 0) return;
    const encoded = this.encodeState();
    for (const p of receivers) p.conn.send(withAck(encoded, p.ack));
  }

  private encodeState(): ArrayBuffer {
    const balls: BallSnapshot[] = this.sim.balls.map((b) => {
      const p = b.body.getPosition();
      const v = b.body.getLinearVelocity();
      return {
        id: b.id, team: b.team as Team,
        x: p.x, y: p.y, vx: v.x, vy: v.y, angle: b.body.getAngle(), av: b.body.getAngularVelocity(),
        input: this.inputs.get(b.id) ?? NO_INPUT, grip: b.grip, carrying: b.carrying,
      };
    });
    return encodeSnapshot({
      tick: this.sim.tick, ack: 0, balls,
      boostCooldowns: this.sim.boosts.map((pad) => pad.cooldown),
    });
  }
}

function send(conn: Connection, msg: ServerMessage): void {
  conn.send(JSON.stringify(msg));
}

function cleanName(name: unknown): string {
  return typeof name === 'string' ? name.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16) : '';
}
