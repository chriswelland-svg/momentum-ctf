import { BALL_RADIUS, DEFAULT_FEEL, SPIKE_RADIUS, TILE, type Axis, type InputState } from '@game/sim';
import type { Match, MatchPlayer, Side } from './match.ts';
import type { Difficulty } from './modes.ts';
import type { Danger, Field, Point } from './nav.ts';

export const BOT_NAMES: readonly string[] = [
  'Comet', 'Dizzy', 'Marble', 'Orbit', 'Pinball', 'Ricochet', 'Rolo', 'Skid', 'Spinner', 'Tumble', 'Velcro', 'Wobble',
];

interface Skill {
  /** Ticks between looking at the game and pressing different keys. */
  react: number;
  /** How much of a moving target's path it anticipates, 0–1. */
  lead: number;
  /** Aim error, metres at 3 m away. */
  wobble: number;
  /** Share of top speed it dares to use. */
  pace: number;
  /** How far away it notices danger when carrying, metres. */
  sight: number;
  /** How far ahead it sees a spike coming, seconds. */
  care: number;
}

const SKILLS: Readonly<Record<Difficulty, Skill>> = {
  easy: { react: 16, lead: 0.2, wobble: 0.5, pace: 0.72, sight: 1.2, care: 0.25 },
  normal: { react: 8, lead: 0.7, wobble: 0.18, pace: 0.92, sight: 2, care: 0.6 },
  hard: { react: 3, lead: 1, wobble: 0.04, pace: 1.05, sight: 2.8, care: 1 },
};

/** Ticks between choosing where to go. */
const PLAN_TICKS = 12;
/** Braking a ball can count on, m/s²: pushing the other way, without the help of damping. */
const BRAKE = DEFAULT_FEEL.accel * 60;
const STUCK_TICKS = 50;
/** Closest a ball's centre should pass to a spike's, metres. */
const SPIKE_GAP = BALL_RADIUS + SPIKE_RADIUS + 0.05;

interface Seen {
  player: MatchPlayer;
  at: Point;
  v: Point;
  carrying: boolean;
}

/** What the bot is up to. Shown by tests and handy when tuning. */
export type Job = 'carry' | 'evade' | 'attack' | 'defend' | 'chase' | 'escort';

/**
 * A computer player. It only does what a person can: look at the game and press
 * directions. Every few ticks it picks a job and a place to go, finds a way there, and
 * steers with the ball's momentum in mind.
 */
export class Bot {
  job: Job = 'defend';
  private skill: Skill;
  private input: InputState = { x: 0, y: 0 };
  private goal: Point = { x: 0, y: 0 };
  /** Route to the goal, or null to go straight at it. */
  private field: Field | null = null;
  /** Speed wanted on arrival, m/s. */
  private arriveAt = 9;
  private refuge: { at: Point; until: number } | null = null;
  private stuck = 0;
  private shoveUntil = 0;

  private readonly id: number;
  private readonly rand: () => number;

  constructor(id: number, difficulty: Difficulty, rand: () => number) {
    this.id = id;
    this.rand = rand;
    this.skill = SKILLS[difficulty];
  }

  setDifficulty(difficulty: Difficulty): void {
    this.skill = SKILLS[difficulty];
  }

  think(m: Match, me: MatchPlayer): InputState {
    const tick = m.sim.tick + this.id * 5; // bots don't all think at once
    const ball = m.sim.getBall(me.id)!;
    const at = ball.body.getPosition();
    const v = ball.body.getLinearVelocity();
    if (tick % PLAN_TICKS === 0 || this.goal.x === 0) this.plan(m, me, { x: at.x, y: at.y });
    if (tick % this.skill.react === 0) this.input = this.steer(m, { x: at.x, y: at.y }, { x: v.x, y: v.y });

    // Pinned against something: shove off in some other direction for a moment.
    const trying = this.input.x !== 0 || this.input.y !== 0;
    this.stuck = trying && Math.hypot(v.x, v.y) < 0.15 ? this.stuck + 1 : 0;
    if (this.stuck > STUCK_TICKS) {
      this.stuck = 0;
      this.shoveUntil = m.sim.tick + 25;
      this.input = { x: (Math.floor(this.rand() * 3) - 1) as Axis, y: (Math.floor(this.rand() * 3) - 1) as Axis };
    }
    return this.input;
  }

  // ---------- deciding ----------

  private plan(m: Match, me: MatchPlayer, at: Point): void {
    const everyone = look(m);
    const foes = everyone.filter((s) => s.player.team !== me.team);
    const friends = everyone.filter((s) => s.player.team === me.team);
    this.arriveAt = 9;

    if (m.carries(me.id)) {
      this.carry(m, me, at, foes);
      return;
    }

    const thief = nearest(at, foes.filter((s) => s.carrying));
    const hero = nearest(at, friends.filter((s) => s.carrying));
    if (m.options.mode === 'survival') {
      if (thief) this.chase(m, thief, at);
      return;
    }

    // Bots share the jobs out by who is closest, so they don't all do the same thing.
    const team = friends.filter((s) => s.player.bot);
    const rank = (p: Point) =>
      team.filter((s) => s.player !== me && gap(s.at, p) + s.player.id * 1e-6 < gap(at, p) + me.id * 1e-6).length;

    if (thief) {
      // Their carrier is running: most of the team hunts, one keeps up our own attack.
      const chasers = hero ? Math.max(1, team.length - 1) : Math.max(1, Math.ceil(team.length * 0.67));
      if (rank(thief.at) < chasers) {
        this.chase(m, thief, at);
        return;
      }
    }
    if (hero) {
      const threat = nearest(hero.at, foes);
      if (threat && gap(threat.at, hero.at) < 3 && rank(hero.at) < 2) {
        // Get in the way of whoever is closest to our carrier.
        this.job = 'escort';
        this.goTo(m, { x: hero.at.x * 0.35 + threat.at.x * 0.65, y: hero.at.y * 0.35 + threat.at.y * 0.65 });
        return;
      }
    }
    const loose = m.flags.find((f) => f.carrier === null && f.team !== me.team);
    const own = guardPost(m, me.team);
    // One stays home, unless it's a one-on-one or there is nothing to guard.
    const mustDefend = own !== null && friends.length > 1 && (hero !== null || rank(own) === 0);
    if (loose && !mustDefend) {
      this.job = 'attack';
      const dangers = foes.map((s) => danger(s, 1.2, 2));
      this.goTo(m, loose.home, dangers);
      return;
    }
    this.defend(m, own ?? at, foes);
  }

  private carry(m: Match, me: MatchPlayer, at: Point, foes: Seen[]): void {
    const dangers = foes.map((s) => danger(s, this.skill.sight, 9));
    const home = m.scoringSpot(me.team);
    const blocked = m.flags.some((f) => f.team === me.team && f.carrier !== null);
    if (home && !blocked) {
      this.job = 'carry';
      this.goTo(m, home, dangers);
      return;
    }
    // Nowhere to score yet: stay alive, near home if there is one.
    this.job = 'evade';
    const threat = nearest(at, foes);
    const stale =
      !this.refuge || m.sim.tick > this.refuge.until || gap(at, this.refuge.at) < 0.6 ||
      foes.some((s) => gap(s.at, this.refuge!.at) < 1);
    if (stale) {
      let best = at;
      let bestScore = -Infinity;
      for (let i = 0; i < 14; i++) {
        const p = m.nav.open[Math.floor(this.rand() * m.nav.open.length)]!;
        const safety = Math.min(6, ...foes.map((s) => gap(ahead(s, 0.6), p)));
        const awayFrom = threat ? Math.max(0, cosine(at, p, threat.at)) * 3 : 0;
        const score = safety - gap(at, p) * 0.35 - awayFrom - (home ? gap(home, p) * 0.4 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = p;
        }
      }
      this.refuge = { at: best, until: m.sim.tick + 100 };
    }
    this.goTo(m, this.refuge!.at, dangers);
  }

  private chase(m: Match, target: Seen, at: Point): void {
    this.job = 'chase';
    // Aim for where they'll be. Each hunter leads by a different amount, so they close in
    // from several sides instead of trailing in a line.
    const spread = 0.7 + (this.id % 3) * 0.35;
    const seconds = Math.min(1.4, (gap(at, target.at) / 2.8) * spread) * this.skill.lead;
    this.goTo(m, ahead(target, seconds));
  }

  private defend(m: Match, post: Point, foes: Seen[]): void {
    this.job = 'defend';
    const intruder = nearest(post, foes);
    const close = intruder ? gap(intruder.at, post) : Infinity;
    if (intruder && close < 2.2) {
      this.goTo(m, ahead(intruder, 0.3 * this.skill.lead)); // body-check them off the flag
      return;
    }
    // Stand just off the flag on the side the nearest threat is coming from.
    const out = Math.min(0.9, close / 3);
    const target = intruder
      ? { x: post.x + ((intruder.at.x - post.x) / close) * out, y: post.y + ((intruder.at.y - post.y) / close) * out }
      : post;
    this.goTo(m, target);
    this.arriveAt = 0;
  }

  private goTo(m: Match, goal: Point, dangers: readonly Danger[] = []): void {
    const error = this.skill.wobble;
    this.goal = { x: goal.x + (this.rand() - 0.5) * error, y: goal.y + (this.rand() - 0.5) * error };
    this.field = m.nav.field(goal, dangers);
  }

  // ---------- steering ----------

  private steer(m: Match, at: Point, v: Point): InputState {
    if (m.sim.tick < this.shoveUntil) return this.input;
    let aim = this.goal;
    let limit = 9;
    const straight = m.nav.lineClear(at, this.goal);
    // A carrier takes the safe way round even when the short way is open.
    const detour = this.job === 'carry' || this.job === 'evade';
    if (this.field && (!straight || detour)) {
      const { at: point, next } = m.nav.waypoint(at, this.field, detour ? 6 : 14);
      if (gap(point, at) > TILE * 0.4) {
        aim = point;
        // Slow down enough for the corner after this one.
        if (next) limit = cornerSpeed(gap(at, point), turn(at, point, next));
      }
    } else if (this.arriveAt < 9) limit = Math.sqrt(this.arriveAt ** 2 + 2 * BRAKE * 0.7 * gap(at, this.goal));

    const dx = aim.x - at.x;
    const dy = aim.y - at.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) return { x: 0, y: 0 };
    // Fastest along this heading with both axes topped out separately, as the ball works.
    const longest = Math.max(Math.abs(dx), Math.abs(dy));
    const top = (DEFAULT_FEEL.topSpeed * this.skill.pace * d) / longest;
    const speed = Math.min(top, limit);
    const wanted = { x: push((dx / d) * speed - v.x), y: push((dy / d) * speed - v.y) };
    return this.dodgeSpikes(m, at, v) ?? wanted;
  }

  /** If this ball is drifting into a spike, the keys that swing it past; otherwise null. */
  private dodgeSpikes(m: Match, at: Point, v: Point): InputState | null {
    const speed = Math.hypot(v.x, v.y);
    if (speed < 0.3) return null;
    const ux = v.x / speed;
    const uy = v.y / speed;
    for (const s of m.map.spikes) {
      const dx = (s.col + 0.5) * TILE - at.x;
      const dy = (s.row + 0.5) * TILE - at.y;
      const along = dx * ux + dy * uy;
      if (along < 0 || along > speed * this.skill.care + SPIKE_GAP) continue;
      const side = dx * uy - dy * ux; // > 0: the spike is to the left of our path
      if (Math.abs(side) > SPIKE_GAP) continue;
      const turnBy = side > 0 ? -1 : 1;
      // Push sideways, away from it, and brake if it is nearly dead ahead.
      const brake = Math.abs(side) < SPIKE_GAP * 0.5 ? 0.6 : 0;
      return { x: nudge(turnBy * uy - brake * ux), y: nudge(-turnBy * ux - brake * uy) };
    }
    return null;
  }
}

function look(m: Match): Seen[] {
  const seen: Seen[] = [];
  for (const player of m.players.values()) {
    const ball = player.alive ? m.sim.getBall(player.id) : undefined;
    if (!ball) continue;
    const p = ball.body.getPosition();
    const v = ball.body.getLinearVelocity();
    seen.push({ player, at: { x: p.x, y: p.y }, v: { x: v.x, y: v.y }, carrying: m.carries(player.id) });
  }
  return seen;
}

/** What this side has to protect: its flag, or in Center Flag the stand opponents score at. */
function guardPost(m: Match, team: Side): Point | null {
  const own = m.flags.find((f) => f.team === team);
  if (own) return own.home;
  return m.options.mode === 'center' ? m.scoringSpot(team === 'red' ? 'blue' : 'red') : null;
}

function danger(s: Seen, radius: number, cost: number): Danger {
  return { ...ahead(s, 0.3), radius, cost };
}

function ahead(s: Seen, seconds: number): Point {
  return { x: s.at.x + s.v.x * seconds, y: s.at.y + s.v.y * seconds };
}

function nearest(from: Point, all: Seen[]): Seen | null {
  let best: Seen | null = null;
  for (const s of all) if (!best || gap(from, s.at) < gap(from, best.at)) best = s;
  return best;
}

function gap(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Cosine of the angle at `from` between `a` and `b`: 1 = same direction. */
function cosine(from: Point, a: Point, b: Point): number {
  const da = gap(from, a);
  const db = gap(from, b);
  if (da === 0 || db === 0) return 0;
  return ((a.x - from.x) * (b.x - from.x) + (a.y - from.y) * (b.y - from.y)) / (da * db);
}

/** How sharp the turn at `b` is: 0 = straight on, 1 = right angle or more. */
function turn(a: Point, b: Point, c: Point): number {
  return Math.min(1, 1 + cosine(b, a, c));
}

function cornerSpeed(distance: number, sharpness: number): number {
  const through = 3.4 - 2.2 * sharpness;
  return Math.sqrt(through ** 2 + 2 * BRAKE * distance);
}

function nudge(direction: number): Axis {
  return direction > 0.35 ? 1 : direction < -0.35 ? -1 : 0;
}

function push(missing: number): Axis {
  return missing > 0.12 ? 1 : missing < -0.12 ? -1 : 0;
}
