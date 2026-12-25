import type { Axis, InputState } from '@game/sim';

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const MOVEMENT = new Set([...LEFT, ...RIGHT, ...UP, ...DOWN]);

/**
 * Keyboard → InputState. Key state is updated the instant the event fires; the sim
 * reads it on its next tick. Also records when the movement state last changed so
 * the HUD can report input → frame latency.
 */
export class Keyboard {
  private readonly down = new Set<string>();
  /** Event time (performance.now timeline) of the oldest movement change not yet consumed. */
  private pendingSince: number | null = null;

  constructor(target: Window, onHotkey: (code: string) => void, private readonly onChange: () => void = () => {}) {
    target.addEventListener('keydown', (e) => {
      // Menu buttons need the arrows and space themselves.
      const onControl = e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement;
      if (!onControl && (MOVEMENT.has(e.code) || e.code === 'Space')) e.preventDefault();
      if (e.repeat) return;
      if (MOVEMENT.has(e.code)) {
        if (!this.down.has(e.code)) this.markChange(e.timeStamp);
        this.down.add(e.code);
        this.onChange();
      } else {
        onHotkey(e.code);
      }
    });
    target.addEventListener('keyup', (e) => {
      if (!this.down.delete(e.code)) return;
      this.markChange(e.timeStamp);
      this.onChange();
    });
    // Never leave a key stuck down when the window loses focus.
    target.addEventListener('blur', () => {
      this.down.clear();
      this.onChange();
    });
  }

  state(): InputState {
    return { x: this.axis(LEFT, RIGHT), y: this.axis(UP, DOWN) };
  }

  /** Returns and clears the time of the oldest unconsumed movement change. */
  takePendingSince(): number | null {
    const t = this.pendingSince;
    this.pendingSince = null;
    return t;
  }

  private markChange(t: number): void {
    if (this.pendingSince === null) this.pendingSince = t;
  }

  private axis(neg: Set<string>, pos: Set<string>): Axis {
    let v = 0;
    for (const k of neg) if (this.down.has(k)) { v -= 1; break; }
    for (const k of pos) if (this.down.has(k)) { v += 1; break; }
    return v as Axis;
  }
}
