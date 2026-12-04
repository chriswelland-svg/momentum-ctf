import { Circle, Vec2, World, type Body, type Contact } from 'planck';
import { BALL_RADIUS, DEFAULT_FEEL, DT, TILE, type Feel } from './feel.ts';
import { Tile, tileAt, tileCenter, type MapData, type TileCoord } from './map.ts';
import { buildWalls, type BodyTag } from './physics.ts';

/** 'neutral' is for practice balls: no team tiles, belongs to nobody. */
export type Team = 'red' | 'blue' | 'neutral';
export type Axis = -1 | 0 | 1;

/** Everything a player can do: one direction per axis. */
export interface InputState {
  x: Axis;
  y: Axis;
}

export const NO_INPUT: Readonly<InputState> = Object.freeze({ x: 0, y: 0 });

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  av: number;
}

export interface Ball {
  readonly id: number;
  readonly team: Team;
  readonly body: Body;
  /** Grip powerup active. */
  grip: boolean;
  /** Carrying a flag (team-tile bonus is off while carrying). */
  carrying: boolean;
  /** Touching an own-team tile this tick. */
  onTeamTile: boolean;
}

export interface BoostPad {
  readonly index: number;
  readonly col: number;
  readonly row: number;
  readonly x: number;
  readonly y: number;
  /** Ticks until usable; 0 = ready. */
  cooldown: number;
}

export type SimEvent =
  | { type: 'boost'; ballId: number; padIndex: number }
  /** Two balls touched; speed is the closing speed along the contact normal, m/s. */
  | { type: 'bump'; a: number; b: number; speed: number; nx: number; ny: number }
  /** A ball touched a wall; speed is the closing speed along the normal, m/s. */
  | { type: 'wallHit'; ballId: number; speed: number; nx: number; ny: number };

export interface SimSnapshot {
  tick: number;
  balls: Array<BallState & { id: number; grip: boolean; carrying: boolean }>;
  boostCooldowns: number[];
}

/**
 * The authoritative simulation. Pure and fixed-step: no clocks, no randomness, no DOM.
 * The same code runs on the server, in client prediction, in bots and in tests.
 */
export class Sim {
  readonly map: MapData;
  readonly world: World;
  readonly feel: Feel;
  readonly balls: Ball[] = [];
  readonly boosts: BoostPad[];
  tick = 0;

  private nextBallId = 1;
  private readonly ballsById = new Map<number, Ball>();
  private pendingEvents: SimEvent[] = [];

  constructor(map: MapData, feel: Partial<Feel> = {}) {
    this.map = map;
    this.feel = { ...DEFAULT_FEEL, ...feel };
    this.world = new World({ gravity: Vec2(0, 0) });
    buildWalls(this.world, map, this.feel);
    this.boosts = map.boosts.map((t, index) => ({ index, ...t, ...tileCenter(t.col, t.row), cooldown: 0 }));
    this.world.on('begin-contact', (c) => this.onBeginContact(c));
  }

  /** Adds a ball. Pass `id` to mirror a ball the server created (client prediction). */
  addBall(team: Team, x: number, y: number, id?: number): Ball {
    if (id !== undefined && this.ballsById.has(id)) throw new Error(`ball ${id} already exists`);
    if (id === undefined) id = this.nextBallId++;
    else this.nextBallId = Math.max(this.nextBallId, id + 1);
    const tag: BodyTag = { kind: 'ball', ballId: id };
    const body = this.world.createBody({
      type: 'dynamic',
      position: Vec2(x, y),
      // Damping is applied by step() in the original's Box2D 2.1 form, so the engine's is off.
      linearDamping: 0,
      angularDamping: 0,
      allowSleep: false,
      userData: tag,
    });
    body.createFixture(new Circle(BALL_RADIUS), {
      density: this.feel.ballDensity,
      friction: this.feel.ballFriction,
      restitution: this.feel.ballRestitution,
      userData: tag,
    });
    const ball: Ball = { id, team, body, grip: false, carrying: false, onTeamTile: false };
    this.balls.push(ball);
    this.ballsById.set(id, ball);
    return ball;
  }

  addBallAtTile(team: Team, tile: TileCoord): Ball {
    const c = tileCenter(tile.col, tile.row);
    return this.addBall(team, c.x, c.y);
  }

  getBall(id: number): Ball | undefined {
    return this.ballsById.get(id);
  }

  /** Removes a ball (e.g. a player left). */
  removeBall(id: number): void {
    const ball = this.ballsById.get(id);
    if (!ball) return;
    this.world.destroyBody(ball.body);
    this.ballsById.delete(id);
    this.balls.splice(this.balls.indexOf(ball), 1);
  }

  /** Teleport a ball and stop it dead. */
  resetBall(id: number, x: number, y: number): void {
    const ball = this.ballsById.get(id);
    if (!ball) return;
    ball.body.setTransform(Vec2(x, y), 0);
    ball.body.setLinearVelocity(Vec2(0, 0));
    ball.body.setAngularVelocity(0);
  }

  getBallState(id: number): BallState {
    const ball = this.ballsById.get(id);
    if (!ball) throw new Error(`no ball ${id}`);
    const p = ball.body.getPosition();
    const v = ball.body.getLinearVelocity();
    return { x: p.x, y: p.y, vx: v.x, vy: v.y, angle: ball.body.getAngle(), av: ball.body.getAngularVelocity() };
  }

  setBallVelocity(id: number, vx: number, vy: number): void {
    this.ballsById.get(id)?.body.setLinearVelocity(Vec2(vx, vy));
  }

  /** Overwrite a ball's full physical state (used when applying server snapshots). */
  setBallState(id: number, s: BallState): void {
    const ball = this.ballsById.get(id);
    if (!ball) return;
    ball.body.setTransform(Vec2(s.x, s.y), s.angle);
    ball.body.setLinearVelocity(Vec2(s.vx, s.vy));
    ball.body.setAngularVelocity(s.av);
  }

  /**
   * Advance exactly one tick. `inputs` maps ball id → input; missing balls coast.
   * Returns the events that happened during the tick.
   */
  step(inputs: ReadonlyMap<number, InputState> = new Map()): SimEvent[] {
    const f = this.feel;
    const linearKeep = Math.max(0, 1 - f.linearDamping * DT);
    const angularKeep = Math.max(0, 1 - f.angularDamping * DT);

    for (const ball of this.balls) {
      ball.onTeamTile = this.touchesOwnTeamTile(ball);
      const input = inputs.get(ball.id) ?? NO_INPUT;
      const teamBonus = ball.onTeamTile && !ball.carrying;
      const accel = f.accel + (ball.grip ? f.gripAccelBonus : 0) + (teamBonus ? f.teamTileAccelBonus : 0);
      const max = teamBonus ? f.teamTileTopSpeed : f.topSpeed;

      const v = ball.body.getLinearVelocity();
      const vx = applyAxis(v.x, input.x, accel, max, f.capMode) * linearKeep;
      const vy = applyAxis(v.y, input.y, accel, max, f.capMode) * linearKeep;
      ball.body.setLinearVelocity(Vec2(vx, vy));
      ball.body.setAngularVelocity(ball.body.getAngularVelocity() * angularKeep);
    }

    this.world.step(DT, f.velocityIterations, f.positionIterations);

    for (const pad of this.boosts) {
      if (pad.cooldown > 0) pad.cooldown--;
    }
    this.checkBoosts();
    this.tick++;

    const events = this.pendingEvents;
    this.pendingEvents = [];
    return events;
  }

  /** Apply tuning changes; material changes are pushed into existing fixtures. */
  setFeel(patch: Partial<Feel>): void {
    Object.assign(this.feel, patch);
    for (let b = this.world.getBodyList(); b; b = b.getNext()) {
      const tag = b.getUserData() as BodyTag | undefined;
      for (let fx = b.getFixtureList(); fx; fx = fx.getNext()) {
        if (tag?.kind === 'ball') {
          fx.setFriction(this.feel.ballFriction);
          fx.setRestitution(this.feel.ballRestitution);
          if (fx.getDensity() !== this.feel.ballDensity) {
            fx.setDensity(this.feel.ballDensity);
            b.resetMassData();
          }
        } else {
          fx.setFriction(this.feel.wallFriction);
          fx.setRestitution(this.feel.wallRestitution);
        }
      }
    }
    // Existing contacts cache mixed friction/restitution; refresh them.
    for (let c = this.world.getContactList(); c; c = c.getNext()) {
      c.resetFriction();
      c.resetRestitution();
    }
  }

  snapshot(): SimSnapshot {
    return {
      tick: this.tick,
      balls: this.balls.map((b) => ({ id: b.id, grip: b.grip, carrying: b.carrying, ...this.getBallState(b.id) })),
      boostCooldowns: this.boosts.map((p) => p.cooldown),
    };
  }

  restore(s: SimSnapshot): void {
    this.tick = s.tick;
    for (const bs of s.balls) {
      const ball = this.ballsById.get(bs.id);
      if (!ball) continue;
      this.setBallState(bs.id, bs);
      ball.grip = bs.grip;
      ball.carrying = bs.carrying;
    }
    s.boostCooldowns.forEach((cd, i) => {
      const pad = this.boosts[i];
      if (pad) pad.cooldown = cd;
    });
  }

  private checkBoosts(): void {
    const f = this.feel;
    const reach = BALL_RADIUS + f.boostRadius;
    for (const pad of this.boosts) {
      if (pad.cooldown > 0) continue;
      for (const ball of this.balls) {
        const p = ball.body.getPosition();
        const dx = p.x - pad.x;
        const dy = p.y - pad.y;
        if (dx * dx + dy * dy >= reach * reach) continue;
        const v = ball.body.getLinearVelocity();
        const speed = Math.hypot(v.x, v.y);
        // A boost launches you along your current heading; standing still there is none.
        if (speed < f.boostMinSpeed) continue;
        const k = f.boostSpeed / speed;
        ball.body.setLinearVelocity(Vec2(v.x * k, v.y * k));
        pad.cooldown = f.boostCooldownTicks;
        this.pendingEvents.push({ type: 'boost', ballId: ball.id, padIndex: pad.index });
        break;
      }
    }
  }

  /** Team tiles are 1-tile square sensors: any overlap with the ball counts. */
  private touchesOwnTeamTile(ball: Ball): boolean {
    if (ball.team === 'neutral') return false;
    const own = ball.team === 'red' ? Tile.RedTile : Tile.BlueTile;
    const p = ball.body.getPosition();
    const col = Math.floor(p.x / TILE);
    const row = Math.floor(p.y / TILE);
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (tileAt(this.map, c, r) !== own) continue;
        const nx = clamp(p.x, c * TILE, (c + 1) * TILE);
        const ny = clamp(p.y, r * TILE, (r + 1) * TILE);
        const dx = p.x - nx;
        const dy = p.y - ny;
        if (dx * dx + dy * dy < BALL_RADIUS * BALL_RADIUS) return true;
      }
    }
    return false;
  }

  private onBeginContact(contact: Contact): void {
    const fa = contact.getFixtureA();
    const fb = contact.getFixtureB();
    const ta = fa.getUserData() as BodyTag | undefined;
    const tb = fb.getUserData() as BodyTag | undefined;
    if (ta?.kind !== 'ball' && tb?.kind !== 'ball') return;
    const wm = contact.getWorldManifold(null);
    if (!wm) return;
    const n = wm.normal; // points from A to B
    const va = fa.getBody().getLinearVelocity();
    const vb = fb.getBody().getLinearVelocity();
    const speed = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
    if (ta?.kind === 'ball' && tb?.kind === 'ball') {
      this.pendingEvents.push({ type: 'bump', a: ta.ballId, b: tb.ballId, speed, nx: n.x, ny: n.y });
    } else {
      // Normal for the event points from the wall into the ball.
      const ballIsA = ta?.kind === 'ball';
      const ballId = ballIsA ? (ta as { ballId: number }).ballId : (tb as { ballId: number }).ballId;
      const s = ballIsA ? -1 : 1;
      this.pendingEvents.push({ type: 'wallHit', ballId, speed, nx: n.x * s, ny: n.y * s });
    }
  }
}

/** One axis of the movement rule (IMPLEMENTATION_PLAN.md §2.2), before damping. */
function applyAxis(v: number, dir: Axis, accel: number, max: number, mode: Feel['capMode']): number {
  if (dir === 0) return v;
  if (v * dir < max) v += dir * accel;
  if (mode === 'hardClamp' && v * dir > max) v = dir * max;
  return v;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
