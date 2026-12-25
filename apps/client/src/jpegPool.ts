import type { JpegJob } from './jpegWorker.ts';

/**
 * Compresses JPEG pictures for all players on one set of threads, sized to the processor.
 * Several can work for one player: at 1080p a picture takes longer than a frame lasts at 60 fps.
 */
export class JpegPool {
  private readonly idle: Worker[] = [];
  private readonly queue: Array<{ job: JpegJob; done: (data: Uint8Array) => void }> = [];

  constructor() {
    // Leave a core for drawing and the game itself.
    const size = Math.max(2, navigator.hardwareConcurrency - 1);
    for (let i = 0; i < size; i++) {
      this.idle.push(new Worker(new URL('./jpegWorker.ts', import.meta.url), { type: 'module' }));
    }
  }

  /** Takes over the job's pixels. Later jobs may finish first. */
  compress(job: JpegJob, done: (data: Uint8Array) => void): void {
    this.queue.push({ job, done });
    this.next();
  }

  private next(): void {
    if (this.queue.length === 0) return;
    const worker = this.idle.pop();
    if (!worker) return;
    const { job, done } = this.queue.shift()!;
    worker.onmessage = (e: MessageEvent<ArrayBuffer>) => {
      this.idle.push(worker);
      done(new Uint8Array(e.data));
      this.next();
    };
    worker.postMessage(job, [job.pixels.buffer]);
  }
}
