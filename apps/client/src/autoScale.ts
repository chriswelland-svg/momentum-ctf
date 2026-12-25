/** Picture size steps, as a fraction of the configured width and height. */
const SCALES = [1, 5 / 6, 2 / 3, 1 / 2]; // from 1080p: 900p, 720p, 540p
const WINDOW_MS = 1500;
/** Below this share of the wanted frame rate, the picture is too big for this machine. */
const TOO_SLOW = 0.85;
const FIRST_RETRY_MS = 30_000;
const LONGEST_RETRY_MS = 10 * 60_000;

/**
 * Trades sharpness for smoothness. When the server can't draw everyone at the wanted frame
 * rate, step the picture size down; now and then, or when someone leaves, try the larger
 * size again. Each failed try waits twice as long before the next.
 */
export class AutoScale {
  private step = 0;
  private slowWindows = 0;
  private windowStart = NaN;
  private frames = 0;
  private viewers = 0;
  private retryAt = Infinity;
  private retryDelay = FIRST_RETRY_MS;

  constructor(private readonly fps: number) {}

  get scale(): number {
    return SCALES[this.step]!;
  }

  frameSent(): void {
    this.frames++;
  }

  /** Call every frame. Returns true when `scale` has changed. */
  update(now: number, viewers: number): boolean {
    if (viewers !== this.viewers) {
      const fewer = viewers < this.viewers;
      this.viewers = viewers;
      this.restartWindow(now);
      this.slowWindows = 0;
      if (!fewer || this.step === 0) return false;
      this.step = 0;
      this.retryDelay = FIRST_RETRY_MS;
      return true;
    }
    const elapsed = now - this.windowStart;
    if (!(elapsed >= WINDOW_MS) || viewers === 0) return false;
    const share = (this.frames * 1000) / elapsed / viewers / this.fps;
    this.restartWindow(now);

    // Two slow windows in a row: one can be a hiccup, such as the first picture after starting.
    this.slowWindows = share < TOO_SLOW ? this.slowWindows + 1 : 0;
    if (this.slowWindows >= 2 && this.step < SCALES.length - 1) {
      this.step++;
      this.slowWindows = 0;
      this.retryAt = now + this.retryDelay;
      this.retryDelay = Math.min(this.retryDelay * 2, LONGEST_RETRY_MS);
      return true;
    }
    if (this.slowWindows === 0 && this.step > 0 && now >= this.retryAt) {
      this.step--;
      this.retryAt = now + this.retryDelay;
      return true;
    }
    return false;
  }

  private restartWindow(now: number): void {
    this.windowStart = now;
    this.frames = 0;
  }
}
