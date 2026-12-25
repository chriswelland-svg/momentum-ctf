import {
  BALL_RADIUS, DT, NO_INPUT, SPIKE_RADIUS, Sim, TICK_RATE, TILE, tileCenter,
  type InputState, type MapData, type SimEvent, type Team, type TileCoord,
} from '@game/sim';
import { Bot, BOT_NAMES } from './bot.ts';
import { loadMap } from './maps.ts';
import { MODES, type Difficulty, type ModeId, type ModeInfo } from './modes.ts';
import { Nav, type Point } from './nav.ts';

export type Side = 'red' | 'blue';

export interface MatchOptions {
  mode: ModeId;
  /** How good the bots are. If all the people are on one side, their teammates are always normal. */
  difficulty: Difficulty;
  /** Players per team; bots fill the places people don't. */
  teamSize: number;
  seed?: number;
  /** Gives each new ball its id. Default: 1, 2, 3… */
  nextId?: () => number;
}

export interface MatchPlayer {
  readonly id: number;
  readonly name: string;
  readonly team: Side;
  readonly bot: Bot | null;
  alive: boolean;
  /** Tick to come back at; Infinity = out for the rest of the match. */
  respawnAt: number;
  /** Tick from which this player's flag can be knocked loose. */
  safeUntil: number;
}

export interface Flag {
  readonly team: Team;
  readonly home: Point;
  carrier: number | null;
}

/** Things worth announcing, drawing or making a noise about. */
export type GameEvent =
  | { type: 'grab'; player: number; flag: Team }
  | { type: 'pop'; player: number; by: number | null; hadFlag: boolean; x: number; y: number; team: Team }
  | { type: 'score'; player: number; team: Side }
  | { type: 'hunter'; count: number }
  | { type: 'go' }
  | { type: 'end'; winner: Side | null };

export type Phase = 'countdown' | 'playing' | 'over';

const COUNTDOWN_TICKS = 3 * TICK_RATE;
const RESPAWN_TICKS = 3 * TICK_RATE;
const GRAB_SAFE_TICKS = Math.round(0.25 * TICK_RATE);
/** Balls resting against each other sit a hair apart. */
const TOUCH = 0.012;
const FLAG_REACH = BALL_RADIUS + 0.15;
const HUNTER_EVERY_TICKS = 10 * TICK_RATE;
const MAX_HUNTERS = 8;

/**
 * One match: the rules on top of the simulation (IMPLEMENTATION_PLAN.md §2.6), and the
 * bots. Pure and fixed-step like the sim: no clocks and only seeded randomness.
 */
export class Match {
  readonly mode: ModeInfo;
  readonly map: MapData;
  readonly sim: Sim;
  readonly nav: Nav;
  readonly players = new Map<number, MatchPlayer>();
  readonly flags: Flag[] = [];
  readonly score: Record<Side, number> = { red: 0, blue: 0 };
  phase: Phase;
  winner: Side | null = null;
  /** Ticks since play began. */
  played = 0;
  /** Scores level when time ran out: next point wins. */
  overtime = false;
  /** Tick of the current phase's end (countdown only). */
  private phaseEnds: number;
  private readonly inputs = new Map<number, InputState>();
  private events: GameEvent[] = [];
  private random: number;
  private readonly nextId: () => number;
  /** Ticks each side has held the flag (Keep Away). */
  private readonly held: Record<Side, number> = { red: 0, blue: 0 };

  readonly options: MatchOptions;

  constructor(options: MatchOptions) {
    this.options = options;
    this.mode = MODES[options.mode];
    this.map = loadMap(this.mode.map);
    this.sim = new Sim(this.map);
    this.nav = new Nav(this.map);
    this.random = (options.seed ?? 1) >>> 0;
    let n = 0;
    this.nextId = options.nextId ?? (() => ++n);
    const flag = (team: Team, at: TileCoord | null) => {
      if (at) this.flags.push({ team, home: tileCenter(at.col, at.row), carrier: null });
    };
    if (options.mode === 'ctf') {
      flag('red', this.map.flags.red);
      flag('blue', this.map.flags.blue);
    } else if (options.mode === 'center' || options.mode === 'keepaway') flag('neutral', this.map.flags.neutral);
    if (options.mode === 'practice') {
      this.phase = 'playing';
      this.phaseEnds = 0;
      for (const t of this.map.dummySpawns) {
        const c = tileCenter(t.col, t.row);
        this.sim.addBall('neutral', c.x, c.y, this.nextId());
      }
    } else {
      this.phase = 'countdown';
      this.phaseEnds = COUNTDOWN_TICKS;
    }
    this.fillWithBots();
  }

  // ---------- players ----------

  /** Everyone real is on the red side in Survival; otherwise the side with fewer people. */
  sideForNewPlayer(): Side {
    if (this.options.mode === 'survival') return 'red';
    let red = 0;
    let blue = 0;
    for (const p of this.players.values()) if (!p.bot) p.team === 'red' ? red++ : blue++;
    return red <= blue ? 'red' : 'blue';
  }

  addPerson(id: number, name: string, team: Side = this.sideForNewPlayer()): MatchPlayer {
    const player = this.addPlayer(id, name, team, null);
    // Joining a Survival run late means watching until the next one.
    if (this.options.mode === 'survival' && this.phase !== 'countdown') this.takeOut(player, Infinity);
    this.fillWithBots();
    return player;
  }

  remove(id: number): void {
    const p = this.players.get(id);
    if (!p) return;
    this.dropFlags(id);
    if (p.alive) this.sim.removeBall(id);
    this.players.delete(id);
    this.inputs.delete(id);
    this.fillWithBots();
  }

  /** A player asked to start over from their spawn. Gives up the flag. */
  respawn(id: number): void {
    const p = this.players.get(id);
    if (!p?.alive || this.phase === 'countdown' || this.options.mode === 'survival') return;
    this.dropFlags(id);
    const at = this.spawnPoint(p.team);
    this.sim.resetBall(id, at.x, at.y);
  }

  private addPlayer(id: number, name: string, team: Side, bot: Bot | null): MatchPlayer {
    const player: MatchPlayer = { id, name, team, bot, alive: true, respawnAt: 0, safeUntil: 0 };
    this.players.set(id, player);
    this.placeBall(player);
    return player;
  }

  private placeBall(p: MatchPlayer): void {
    const at = this.spawnPoint(p.team);
    this.sim.addBall(p.team, at.x, at.y, p.id);
    p.alive = true;
    if (this.options.mode === 'survival' && p.team === 'red') {
      this.flags.push({ team: 'neutral', home: at, carrier: p.id });
      this.sim.getBall(p.id)!.carrying = true;
    }
  }

  /** Keep each side at its size: add bots to empty places, retire them when people arrive. */
  private fillWithBots(): void {
    const { mode, teamSize } = this.options;
    if (mode === 'practice') return;
    for (const team of ['red', 'blue'] as const) {
      let want: number = teamSize;
      if (mode === 'survival') {
        want = team === 'red' ? 0 : Math.min(MAX_HUNTERS, this.hunters);
      }
      const members = [...this.players.values()].filter((p) => p.team === team);
      const bots = members.filter((p) => p.bot);
      for (let extra = members.length - want; extra > 0 && bots.length > 0; extra--) {
        // Rather not the one with the flag.
        const i = Math.max(0, bots.findIndex((b) => !this.carries(b.id)));
        const [bot] = bots.splice(i, 1);
        this.dropFlags(bot!.id);
        if (bot!.alive) this.sim.removeBall(bot!.id);
        this.players.delete(bot!.id);
        this.inputs.delete(bot!.id);
      }
      for (let missing = want - members.length; missing > 0; missing--) {
        const taken = new Set([...this.players.values()].map((p) => p.name));
        const free = BOT_NAMES.filter((n) => !taken.has(n));
        const name = free[Math.floor(this.rand() * free.length)] ?? 'Bot';
        const id = this.nextId();
        this.addPlayer(id, name, team, new Bot(id, this.options.difficulty, () => this.rand()));
      }
    }
    const withPeople = new Set([...this.players.values()].filter((p) => !p.bot).map((p) => p.team));
    for (const p of this.players.values()) {
      const teammate = withPeople.size === 1 && withPeople.has(p.team);
      p.bot?.setDifficulty(teammate ? 'normal' : this.options.difficulty);
    }
  }

  /** Hunters in Survival: one to start with, one more at regular intervals. */
  private get hunters(): number {
    return 1 + Math.floor(this.played / HUNTER_EVERY_TICKS);
  }

  /** A free spawn, or the least crowded one. */
  private spawnPoint(team: Side): Point {
    const spots = this.map.teamSpawns[team].map((t) => tileCenter(t.col, t.row));
    const room = (p: Point) =>
      Math.min(...this.sim.balls.map((b) => Math.hypot(b.body.getPosition().x - p.x, b.body.getPosition().y - p.y)), 9);
    const free = spots.filter((p) => room(p) > BALL_RADIUS * 2.2);
    // Practice always starts you in the same place.
    const pick = this.options.mode === 'practice' ? 0 : Math.floor(this.rand() * free.length);
    if (free.length > 0) return free[pick]!;
    const best = spots.reduce((a, b) => (room(b) > room(a) ? b : a));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const p = { x: best.x + Math.cos(a) * TILE * 1.1, y: best.y + Math.sin(a) * TILE * 1.1 };
      if (this.nav.lineClear(best, p) && room(p) > BALL_RADIUS * 2) return p;
    }
    return best;
  }

  // ---------- one tick ----------

  /** Advance one tick with people's inputs; bots decide their own. */
  step(people: ReadonlyMap<number, InputState>): { sim: SimEvent[]; game: GameEvent[] } {
    if (this.phase === 'countdown' && this.sim.tick >= this.phaseEnds) {
      this.phase = 'playing';
      this.events.push({ type: 'go' });
    }
    for (const p of this.players.values()) {
      if (!p.alive && this.sim.tick >= p.respawnAt) this.placeBall(p);
      const frozen = this.phase === 'countdown' || !p.alive;
      const input = frozen
        ? NO_INPUT
        : p.bot
          ? this.phase === 'over' ? NO_INPUT : p.bot.think(this, p)
          : (people.get(p.id) ?? NO_INPUT);
      this.inputs.set(p.id, input);
    }
    const sim = this.sim.step(this.inputs);
    if (this.phase === 'playing' && this.options.mode !== 'practice') this.applyRules();
    const game = this.events;
    this.events = [];
    return { sim, game };
  }

  inputOf(id: number): InputState {
    return this.inputs.get(id) ?? NO_INPUT;
  }

  carries(id: number): boolean {
    return this.flags.some((f) => f.carrier === id);
  }

  /** Where a flag is: on its stand or with its carrier. */
  flagAt(f: Flag): Point {
    const ball = f.carrier === null ? undefined : this.sim.getBall(f.carrier);
    return ball ? ball.body.getPosition() : f.home;
  }

  /** Where `team` has to bring the flag to score, if anywhere. */
  scoringSpot(team: Side): Point | null {
    const at = (t: TileCoord | null) => (t ? tileCenter(t.col, t.row) : null);
    if (this.options.mode === 'ctf') return at(this.map.flags[team]);
    if (this.options.mode === 'center') return at(this.map.flags[team === 'red' ? 'blue' : 'red']);
    return null;
  }

  get countdownSeconds(): number {
    return this.phase === 'countdown' ? Math.ceil((this.phaseEnds - this.sim.tick) * DT) : 0;
  }

  /** Seconds left, or survived so far where there is no limit. */
  get clockSeconds(): number {
    const played = Math.floor(this.played * DT);
    return this.mode.seconds > 0 ? Math.max(0, this.mode.seconds - played) : played;
  }

  rand(): number {
    // mulberry32
    this.random = (this.random + 0x6d2b79f5) >>> 0;
    let t = this.random;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---------- rules ----------

  private applyRules(): void {
    this.played++;
    this.checkPops();
    this.checkFlags();
    if (this.options.mode === 'keepaway') this.scoreHolding();
    if (this.options.mode === 'survival') this.runSurvival();
    this.checkEnd();
  }

  private checkPops(): void {
    const popped = new Map<number, number | null>();
    const alive = [...this.players.values()].filter((p) => p.alive);
    for (const p of alive) {
      const at = this.sim.getBall(p.id)!.body.getPosition();
      for (const s of this.map.spikes) {
        const c = tileCenter(s.col, s.row);
        if (Math.hypot(c.x - at.x, c.y - at.y) < BALL_RADIUS + SPIKE_RADIUS + TOUCH) popped.set(p.id, null);
      }
      if (!this.carries(p.id) || this.sim.tick < p.safeUntil) continue;
      for (const o of alive) {
        if (o.team === p.team) continue;
        const q = this.sim.getBall(o.id)!.body.getPosition();
        // Two carriers who touch both pop, because each is checked against the other.
        if (Math.hypot(q.x - at.x, q.y - at.y) < BALL_RADIUS * 2 + TOUCH) popped.set(p.id, o.id);
      }
    }
    for (const [id, by] of popped) {
      const p = this.players.get(id)!;
      const { x, y } = this.sim.getBall(id)!.body.getPosition();
      this.events.push({ type: 'pop', player: id, by, hadFlag: this.carries(id), x, y, team: p.team });
      const out = this.options.mode === 'survival' && p.team === 'red';
      this.takeOut(p, out ? Infinity : this.sim.tick + RESPAWN_TICKS);
    }
  }

  private takeOut(p: MatchPlayer, respawnAt: number): void {
    this.dropFlags(p.id);
    this.sim.removeBall(p.id);
    p.alive = false;
    p.respawnAt = respawnAt;
  }

  /** Loose flags go straight home; a Survival runner's own flag goes with them. */
  private dropFlags(id: number): void {
    if (this.options.mode === 'survival') {
      const i = this.flags.findIndex((f) => f.carrier === id);
      if (i >= 0) this.flags.splice(i, 1);
      return;
    }
    for (const f of this.flags) if (f.carrier === id) f.carrier = null;
    const ball = this.sim.getBall(id);
    if (ball) ball.carrying = false;
  }

  private checkFlags(): void {
    for (const p of this.players.values()) {
      if (!p.alive) continue;
      const ball = this.sim.getBall(p.id)!;
      const at = ball.body.getPosition();
      const near = (q: Point) => Math.hypot(q.x - at.x, q.y - at.y) < FLAG_REACH;
      const mine = this.flags.find((f) => f.carrier === p.id);
      if (!mine) {
        const loose = this.flags.find((f) => f.carrier === null && f.team !== p.team && near(f.home));
        if (!loose) continue;
        loose.carrier = p.id;
        ball.carrying = true;
        p.safeUntil = this.sim.tick + GRAB_SAFE_TICKS;
        this.events.push({ type: 'grab', player: p.id, flag: loose.team });
        continue;
      }
      const goal = this.scoringSpot(p.team);
      if (!goal || !near(goal)) continue;
      // No capturing while your own flag is away.
      if (this.flags.some((f) => f.team === p.team && f.carrier !== null)) continue;
      mine.carrier = null;
      ball.carrying = false;
      this.score[p.team]++;
      this.events.push({ type: 'score', player: p.id, team: p.team });
    }
  }

  private scoreHolding(): void {
    const holder = this.flags[0]?.carrier;
    const team = holder == null ? undefined : this.players.get(holder)?.team;
    if (!team) return;
    this.held[team]++;
    this.score[team] = Math.floor(this.held[team] / TICK_RATE);
  }

  private runSurvival(): void {
    this.score.red = Math.floor(this.played / TICK_RATE);
    if (this.played % HUNTER_EVERY_TICKS === 0 && this.hunters <= MAX_HUNTERS) {
      this.fillWithBots();
      this.events.push({ type: 'hunter', count: this.hunters });
    }
  }

  private checkEnd(): void {
    const { red, blue } = this.score;
    if (this.options.mode === 'survival') {
      const runners = [...this.players.values()].filter((p) => p.team === 'red');
      if (runners.every((p) => !p.alive)) this.finish(null);
      return;
    }
    const { target, seconds } = this.mode;
    if (red >= target || blue >= target) this.finish(red > blue ? 'red' : 'blue');
    else if (this.played >= seconds * TICK_RATE) {
      if (red !== blue) this.finish(red > blue ? 'red' : 'blue');
      else this.overtime = true;
    }
  }

  private finish(winner: Side | null): void {
    this.phase = 'over';
    this.winner = winner;
    this.events.push({ type: 'end', winner });
  }
}
