import { DIFFICULTIES, MAX_TEAM_SIZE, MODES, Match, type GameEvent, type MatchOptions } from '@game/game';
import { DT, NO_INPUT, TILE, type InputState, type Sim, type SimEvent, type Team } from '@game/sim';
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
  type FlagView,
  type GameState,
  type PlayerInfo,
  type RadarBlip,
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

/** Ticks between minimap updates. */
const RADAR_EVERY_TICKS = 6;
/** How long the result stays up before the next match starts. */
const NEXT_MATCH_TICKS = 12 / DT;
/** Ids travel as 16-bit numbers. */
const MAX_ID = 60_000;

export type GameChoice = Pick<MatchOptions, 'mode' | 'difficulty' | 'teamSize'>;
export const DEFAULT_GAME: GameChoice = { mode: 'ctf', difficulty: 'normal', teamSize: 3 };

/** Whatever carries bytes to one client (a WebSocket, possibly behind the lag simulator). */
export interface Connection {
  send(data: string | ArrayBuffer | Uint8Array): void;
  close(): void;
}

interface Player {
  id: number;
  name: string;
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
  map(map: Match['mode']['map']): void;
  flags(flags: FlagView[]): void;
  tick(acks: Array<[id: number, ack: number]>, events: Array<SimEvent | GameEvent>, snapshot: ArrayBuffer): void;
  keyframe(id: number): void;
}

/**
 * One authoritative game (IMPLEMENTATION_PLAN.md §5): one match after another, shared by
 * everyone connected. Steps the match at 60 Hz,
 * consuming one buffered input per player per tick. The state goes to the server's own
 * renderer every tick, and players get the video it draws for them. A client that joins
 * without asking for video (the dev Feel Lab, tests) gets a snapshot every
 * SNAPSHOT_EVERY_TICKS ticks instead, tagged with the last input applied for it.
 */
export class Room {
  match!: Match;
  private readonly players = new Map<Connection, Player>();
  private readonly inputs = new Map<number, InputState>();
  /** The renderer currently attached, if any. */
  private feed: RenderFeed | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  private choice: GameChoice;
  private lastId = 0;
  private lastState = '';
  private lastRoster = '';
  private lastFlags = '';
  private overTicks = 0;

  constructor(choice: GameChoice = DEFAULT_GAME) {
    this.choice = choice;
    this.newMatch();
  }

  get sim(): Sim {
    return this.match.sim;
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
    feed?.map(this.match.mode.map);
    this.lastFlags = '';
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
      if (p) this.match.respawn(p.id);
    } else if (msg.t === 'play') {
      if (this.host?.conn === conn) this.play(msg);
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
    this.match.remove(p.id);
    if (p.video) this.feed?.viewers(this.viewers);
  }

  /** Advance one tick; every few ticks, send snapshots. */
  tick(): void {
    if (this.players.size === 0) return; // bots don't play to an empty room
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
    const events = this.match.step(this.inputs);
    this.feedRenderer([...events.sim, ...events.game]);
    if (events.game.length > 0) this.toEveryone({ t: 'news', events: events.game });
    this.broadcastChanges();
    if (this.sim.tick % RADAR_EVERY_TICKS === 0) this.broadcastRadar();
    if (this.match.phase === 'over' && this.players.size > 0 && ++this.overTicks >= NEXT_MATCH_TICKS) this.newMatch();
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
    // The first person in gets a fresh match, not one the bots have been playing.
    if (this.players.size === 0) this.newMatch();
    const id = this.newId();
    const name = cleanName(rawName) || `Player ${id}`;
    const { team } = this.match.addPerson(id, name);
    this.players.set(conn, {
      id, name, conn,
      queue: [], lastQueued: 0, input: { ...NO_INPUT }, ack: 0, starved: 0,
      video: codec
        ? {
            viewer: { id, codec: codec === 'vp8' ? 'vp8' : 'jpeg', view: 'third', projection: 'perspective' },
            link: new VideoLink(),
          }
        : null,
    });
    send(conn, {
      t: 'welcome', id, team, map: this.match.mode.map, feel: { ...this.sim.feel },
      tickRate: Math.round(1 / DT), version: PROTOCOL_VERSION,
    });
    if (codec) this.feed?.viewers(this.viewers);
    this.lastState = this.lastRoster = ''; // the newcomer hasn't seen them
  }

  /** The person who has been here longest chooses the game. */
  private get host(): Player | undefined {
    return this.players.values().next().value;
  }

  private play(want: GameChoice): void {
    const size = Math.round(Number(want.teamSize));
    this.choice = {
      mode: Object.hasOwn(MODES, want.mode) ? want.mode : DEFAULT_GAME.mode,
      difficulty: DIFFICULTIES.includes(want.difficulty) ? want.difficulty : DEFAULT_GAME.difficulty,
      teamSize: size >= 1 && size <= MAX_TEAM_SIZE ? size : DEFAULT_GAME.teamSize,
    };
    this.newMatch();
  }

  private newMatch(): void {
    this.overTicks = 0;
    this.inputs.clear();
    this.match = new Match({
      ...this.choice,
      seed: Math.floor(Math.random() * 2 ** 32),
      nextId: () => this.newId(),
    });
    this.feed?.map(this.match.mode.map);
    this.lastFlags = '';
    for (const p of this.players.values()) this.match.addPerson(p.id, p.name);
  }

  /** Never one in use, and not one that was in use a moment ago. */
  private newId(): number {
    const people = new Set([...this.players.values()].map((p) => p.id));
    do this.lastId = (this.lastId % MAX_ID) + 1;
    while (people.has(this.lastId) || this.match?.players.has(this.lastId));
    return this.lastId;
  }

  private toEveryone(msg: ServerMessage): void {
    const text = JSON.stringify(msg);
    for (const p of this.players.values()) p.conn.send(text);
  }

  /** Score, clock, flags and who is playing: each sent only when it changes. */
  private broadcastChanges(): void {
    if (this.players.size === 0) return;
    const { match } = this;
    const roster: PlayerInfo[] = [...match.players.values()].map((p) => ({
      id: p.id, name: p.name, team: p.team, bot: p.bot !== null,
    }));
    const rosterText = JSON.stringify(roster);
    if (rosterText !== this.lastRoster) {
      this.lastRoster = rosterText;
      this.toEveryone({ t: 'roster', players: roster });
    }
    const game: GameState = {
      ...this.choice,
      phase: match.phase,
      countdown: match.countdownSeconds,
      clock: match.clockSeconds,
      overtime: match.overtime,
      score: match.score,
      winner: match.winner,
      flags: match.flags.map((f) => ({ team: f.team, carrier: f.carrier })),
      out: [...match.players.values()]
        .filter((p) => !p.alive)
        .map((p) => [p.id, Number.isFinite(p.respawnAt) ? Math.ceil((p.respawnAt - match.sim.tick) * DT) : -1]),
      host: this.host!.id,
    };
    const gameText = JSON.stringify(game);
    if (gameText !== this.lastState) {
      this.lastState = gameText;
      this.toEveryone({ t: 'game', game });
    }
  }

  private broadcastRadar(): void {
    if (this.players.size === 0) return;
    const blips = this.sim.balls.map((b): RadarBlip => {
      const p = b.body.getPosition();
      return [b.id, b.team, +(p.x / TILE).toFixed(1), +(p.y / TILE).toFixed(1), this.match.carries(b.id)];
    });
    this.toEveryone({ t: 'radar', map: this.match.mode.map, blips });
  }

  /** Every tick, so the renderer always draws the present. Skipped when nobody is watching. */
  private feedRenderer(events: Array<SimEvent | GameEvent>): void {
    if (!this.feed) return;
    const watching = [...this.players.values()].filter((p) => p.video);
    if (watching.length === 0) return;
    const flags = this.match.flags.map((f) => ({ team: f.team, ...f.home, carrier: f.carrier }));
    const flagsText = JSON.stringify(flags);
    if (flagsText !== this.lastFlags) {
      this.lastFlags = flagsText;
      this.feed.flags(flags);
    }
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
        input: this.match.inputOf(b.id), grip: b.grip, carrying: b.carrying,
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
