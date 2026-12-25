/** Frames sent but not yet reported as arrived before we stop sending: a third of a second at 60 fps. */
const MAX_IN_FLIGHT = 20;

/**
 * Keeps one player's video live on a slow link. If frames pile up unacknowledged, skip
 * ahead rather than letting the picture fall further and further behind. Video frames
 * build on each other, so after a gap nothing can be sent until the next key frame.
 */
export class VideoLink {
  private lastSent = 0;
  private lastArrived = 0;
  private broken = true;

  /** The browser has received frame `seq`. */
  arrived(seq: number): void {
    if (seq > this.lastArrived && seq <= this.lastSent) this.lastArrived = seq;
  }

  /** The stream is starting over (new renderer, numbering from 1). */
  restart(): void {
    this.lastSent = 0;
    this.lastArrived = 0;
    this.broken = true;
  }

  offer(seq: number, key: boolean): 'send' | 'drop' | 'needKey' {
    if (seq - this.lastArrived > MAX_IN_FLIGHT && this.lastSent > this.lastArrived) {
      this.broken = true;
      return 'drop';
    }
    if (this.broken && !key) return 'needKey';
    // Everything skipped counts as delivered, so only real frames in flight are measured.
    if (this.broken) this.lastArrived = seq - 1;
    this.broken = false;
    this.lastSent = seq;
    return 'send';
  }
}
