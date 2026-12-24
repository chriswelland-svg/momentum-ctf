import { encodeFrame, type VideoCodec } from '@game/protocol';
import type { JpegJob } from './jpegWorker.ts';
import type { PixelReader } from './pixels.ts';

export interface VideoSettings {
  width: number;
  height: number;
  fps: number;
  bitrate: number;
}

type ImageDataLike = ReturnType<PixelReader['read']>;

const JPEG_QUALITY = 0.75;
/** Frames drawn but not yet compressed before we skip one: more would only add delay. */
const MAX_PENDING = 2;
/** The video encoder may drop a frame without saying so; stop waiting for it after this long. */
const GIVE_UP_MS = 1000;

/** Compresses one player's pictures. Must be closed when the player leaves. */
export class FrameEncoder {
  private seq = 0;
  private wantKey = true;
  private closed = false;
  private readonly video: VideoEncoder | null = null;
  private readonly jpeg: Worker | null = null;
  /** Pictures being compressed, oldest first, with the newest input each one shows. */
  private pending: Array<{ at: number; ack: number }> = [];

  constructor(
    private readonly viewer: number,
    codec: VideoCodec,
    private readonly settings: VideoSettings,
    private readonly send: (message: Uint8Array<ArrayBuffer>) => void,
  ) {
    if (codec === 'jpeg') {
      this.jpeg = new Worker(new URL('./jpegWorker.ts', import.meta.url), { type: 'module' });
      this.jpeg.onmessage = (e: MessageEvent<ArrayBuffer>) => {
        this.deliver(new Uint8Array(e.data), true, this.pending.shift()?.ack ?? 0);
      };
      return;
    }
    this.video = new VideoEncoder({
      output: (chunk) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        const ack = this.pending.find((p) => p.at === chunk.timestamp)?.ack ?? 0;
        this.pending = this.pending.filter((p) => p.at > chunk.timestamp);
        this.deliver(data, chunk.type === 'key', ack);
      },
      error: (e) => {
        throw e; // reported to the server, which restarts the renderer
      },
    });
    this.configure(settings.width, settings.height);
  }

  /** Later pictures will be this size. */
  resize(width: number, height: number): void {
    if (this.video) this.configure(width, height); // JPEG pictures each carry their own size
  }

  get busy(): boolean {
    if (this.video) {
      const tooOld = now() - GIVE_UP_MS * 1000;
      this.pending = this.pending.filter((p) => p.at > tooOld);
    }
    return this.pending.length >= MAX_PENDING;
  }

  requestKeyFrame(): void {
    this.wantKey = true;
  }

  /** Copies the pixels before returning. */
  encode({ data, width, height }: ImageDataLike, ack: number): void {
    const at = now();
    this.pending.push({ at, ack });
    if (this.jpeg) {
      const pixels = data.slice();
      const job: JpegJob = { pixels, width, height, quality: JPEG_QUALITY };
      this.jpeg.postMessage(job, [pixels.buffer]);
      return;
    }
    const frame = new VideoFrame(data, {
      format: 'RGBX', codedWidth: width, codedHeight: height, timestamp: at,
    });
    this.video!.encode(frame, { keyFrame: this.wantKey });
    frame.close();
    this.wantKey = false;
  }

  close(): void {
    this.closed = true;
    this.video?.close();
    this.jpeg?.terminate();
  }

  private configure(width: number, height: number): void {
    const { fps, bitrate } = this.settings;
    this.video!.configure({ codec: 'vp8', width, height, framerate: fps, bitrate, latencyMode: 'realtime' });
    this.wantKey = true;
  }

  private deliver(data: Uint8Array, key: boolean, ack: number): void {
    if (this.closed) return;
    this.send(encodeFrame({ viewer: this.viewer, seq: ++this.seq, ack, key, data }));
  }
}

/** Whole microseconds, the unit of video timestamps. */
function now(): number {
  return Math.round(performance.now() * 1000);
}
