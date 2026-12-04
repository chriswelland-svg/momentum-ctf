import { DT, NO_INPUT, Sim, TILE, parseAsciiMap, type InputState, type Team } from '@game/sim';
import { FEEL_LAB } from '@game/maps';
import {
  PROTOCOL_VERSION,
  SNAPSHOT_EVERY_TICKS,
  decodeInput,
  encodeSnapshot,
  withAck,
  type BallSnapshot,
  type ClientMessage,
  type PlayerInfo,
  type ServerMessage,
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
  send(data: string | ArrayBuffer): void;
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
}

/**
 * One authoritative game (IMPLEMENTATION_PLAN.md §5). Steps the shared sim at 60 Hz,
 * consuming one buffered input per player per tick, and sends each client a snapshot
 * every SNAPSHOT_EVERY_TICKS ticks tagged with the last input it applied for them.
 */
export class Room {
  readonly sim: Sim;
  private readonly players = new Map<Connection, Player>();
  private readonly inputs = new Map<number, InputState>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const map = parseAsciiMap('Feel Lab', FEEL_LAB);
    this.sim = new Sim(map);
    for (const t of map.dummySpawns) this.sim.addBallAtTile('neutral', t);
  }

  get playerCount(): number {
    return this.players.size;
  }

  onMessage(conn: Connection, data: string | Uint8Array): void {
    if (typeof data !== 'string') {
      const player = this.players.get(conn);
      const msg = decodeInput(data);
      if (!player || !msg || msg.seq <= player.lastQueued) return;
      player.lastQueued = msg.seq;
      player.queue.push(msg);
      if (player.queue.length > MAX_QUEUE) player.queue.splice(0, player.queue.length - MAX_QUEUE);
      return;
    }
    let msg: ClientMessage;
    try {
      msg = JSON.parse(data) as ClientMessage;
    } catch {
      return;
    }
    if (msg.t === 'hello') this.join(conn, msg.name, msg.version);
    else if (msg.t === 'ping') send(conn, { t: 'pong', c: msg.c });
    else if (msg.t === 'reset') {
      const p = this.players.get(conn);
      if (p) this.sim.resetBall(p.id, p.spawn.x, p.spawn.y);
    }
  }

  onClose(conn: Connection): void {
    const p = this.players.get(conn);
    if (!p) return;
    this.players.delete(conn);
    this.inputs.delete(p.id);
    this.sim.removeBall(p.id);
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
    this.sim.step(this.inputs);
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

  private join(conn: Connection, rawName: string, version: number): void {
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
    });
    send(conn, {
      t: 'welcome', id: ball.id, team, map: 'feel-lab', feel: { ...this.sim.feel },
      tickRate: Math.round(1 / DT), version: PROTOCOL_VERSION,
    });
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

  private broadcastSnapshot(): void {
    if (this.players.size === 0) return;
    const balls: BallSnapshot[] = this.sim.balls.map((b) => {
      const p = b.body.getPosition();
      const v = b.body.getLinearVelocity();
      return {
        id: b.id, team: b.team as Team,
        x: p.x, y: p.y, vx: v.x, vy: v.y, angle: b.body.getAngle(), av: b.body.getAngularVelocity(),
        input: this.inputs.get(b.id) ?? NO_INPUT, grip: b.grip, carrying: b.carrying,
      };
    });
    const encoded = encodeSnapshot({
      tick: this.sim.tick, ack: 0, balls,
      boostCooldowns: this.sim.boosts.map((pad) => pad.cooldown),
    });
    for (const p of this.players.values()) p.conn.send(withAck(encoded, p.ack));
  }
}

function send(conn: Connection, msg: ServerMessage): void {
  conn.send(JSON.stringify(msg));
}

function cleanName(name: unknown): string {
  return typeof name === 'string' ? name.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16) : '';
}
