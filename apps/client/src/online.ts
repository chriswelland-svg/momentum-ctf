import { TILE, type InputState, type Sim, type SimEvent, type Team } from '@game/sim';
import type { PlayerInfo, Snapshot } from '@game/protocol';
import { NetClient } from './net.ts';
import { Samples } from './hud.ts';

/** How far a ball's predicted position moved when a snapshot was applied, metres. */
export interface Correction {
  id: number;
  dx: number;
  dy: number;
}

const MAX_PENDING = 180; // 3 s of unacknowledged inputs; beyond that the link is gone

/**
 * Client-side prediction (IMPLEMENTATION_PLAN.md §5.1–5.3).
 *
 * - Your ball runs on your inputs immediately; each input is sent with a sequence number.
 * - Other balls are predicted with the last input the server said they were holding,
 *   so everyone is simulated "in the present" and bumps happen where you see them.
 * - When a snapshot arrives: rewind every ball to the server's state, drop the inputs
 *   the server has applied, and replay the rest. The renderer hides the difference.
 */
export class OnlineSession {
  readonly net: NetClient;
  myId: number | null = null;
  team: Team | null = null;
  roster: PlayerInfo[] = [];
  status = 'Connecting to the game server…';

  readonly correctionSizes = new Samples(60);
  correctionsInWindow = 0;
  snapshotsInWindow = 0;

  private seq = 0;
  private pending: Array<{ seq: number; input: InputState }> = [];
  private readonly others = new Map<number, InputState>();
  private readonly inputs = new Map<number, InputState>();
  private latest: Snapshot | null = null;

  constructor(private readonly sim: Sim, url: string, name: string) {
    this.net = new NetClient(url, name);
    this.net.onMessage = (m) => {
      if (m.t === 'welcome' && m.map !== 'feel-lab') {
        this.status = 'The Feel Lab only has the practice map. Start Practice on the game page, then refresh.';
      } else if (m.t === 'welcome') {
        this.myId = m.id;
        this.team = m.team;
        this.sim.setFeel(m.feel); // the server's feel is the truth
        this.status = '';
      } else if (m.t === 'roster') this.roster = m.players;
      else if (m.t === 'error') this.status = m.message;
    };
    this.net.onSnapshot = (s) => {
      this.latest = s; // only the newest matters
      this.snapshotsInWindow++;
    };
    this.net.onClose = (reason) => {
      if (!this.status) this.status = `${reason} Refresh to rejoin.`;
    };
  }

  get unacked(): number {
    return this.pending.length;
  }

  /** One local tick with your input. Returns events for effects (boost flash, impacts). */
  step(input: InputState): SimEvent[] {
    if (this.myId === null || !this.sim.getBall(this.myId)) return [];
    this.seq++;
    this.net.sendInput(this.seq, input);
    this.pending.push({ seq: this.seq, input });
    if (this.pending.length > MAX_PENDING) this.pending.shift();
    return this.sim.step(this.inputsWith(input));
  }

  /** Apply the newest snapshot, if any, and replay unacknowledged inputs on top of it. */
  applyLatestSnapshot(): Correction[] {
    const s = this.latest;
    if (!s) return [];
    this.latest = null;

    const before = new Map<number, { x: number; y: number }>();
    for (const b of this.sim.balls) {
      const p = b.body.getPosition();
      before.set(b.id, { x: p.x, y: p.y });
    }

    // Rewind to the server's state, adding and removing balls as needed.
    const present = new Set<number>();
    for (const b of s.balls) {
      present.add(b.id);
      const ball = this.sim.getBall(b.id) ?? this.sim.addBall(b.team, b.x, b.y, b.id);
      this.sim.setBallState(b.id, b);
      ball.grip = b.grip;
      ball.carrying = b.carrying;
      if (b.id !== this.myId) this.others.set(b.id, b.input);
    }
    for (const b of [...this.sim.balls]) {
      if (!present.has(b.id)) {
        this.sim.removeBall(b.id);
        this.others.delete(b.id);
      }
    }
    s.boostCooldowns.forEach((cd, i) => {
      const pad = this.sim.boosts[i];
      if (pad) pad.cooldown = cd;
    });

    // Replay what the server hasn't applied yet. Events are ignored: they already played.
    this.pending = this.pending.filter((p) => p.seq > s.ack);
    if (this.myId !== null && this.sim.getBall(this.myId)) {
      for (const p of this.pending) this.sim.step(this.inputsWith(p.input));
    }

    const corrections: Correction[] = [];
    for (const b of this.sim.balls) {
      const old = before.get(b.id);
      if (!old) continue;
      const p = b.body.getPosition();
      const c = { id: b.id, dx: p.x - old.x, dy: p.y - old.y };
      corrections.push(c);
      if (b.id === this.myId) {
        const size = Math.hypot(c.dx, c.dy) / TILE;
        if (size > 0.01) {
          this.correctionsInWindow++;
          this.correctionSizes.push(size);
        }
      }
    }
    return corrections;
  }

  private inputsWith(mine: InputState): Map<number, InputState> {
    this.inputs.clear();
    for (const [id, input] of this.others) this.inputs.set(id, input);
    if (this.myId !== null) this.inputs.set(this.myId, mine);
    return this.inputs;
  }
}
