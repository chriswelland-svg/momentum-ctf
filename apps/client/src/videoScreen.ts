import type { VideoCodec, VideoFrameMessage } from '@game/protocol';

export interface ScreenEvents {
  /** A frame is on screen; `ack` is the newest input it shows. */
  onShown(ack: number): void;
  /** Decoding broke; nothing more can be shown until a key frame. */
  onLost(): void;
}

/** vp8 carries no colour information, and decoders guess wrong: without this the picture is too dark. */
const VP8: VideoDecoderConfig = {
  codec: 'vp8',
  optimizeForLatency: true,
  colorSpace: { fullRange: true, matrix: 'bt709', primaries: 'bt709', transfer: 'iec61966-2-1' },
};

/** Decodes the server's video frames onto a canvas. */
export class VideoScreen {
  codec: VideoCodec = 'jpeg';
  private decoder: VideoDecoder | null = null;
  private readonly acks = new Map<number, number>();
  private needKey = true;
  /** Counts restarts, so a picture still decoding from before one is ignored. */
  private run = 0;
  private lastShown = 0;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly events: ScreenEvents) {
    this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true })!;
  }

  /**
   * vp8 needs a tenth of the bandwidth, but browsers only offer video decoding on https
   * and localhost pages. A plain http address on the home network gets jpeg frames.
   * ?video=jpeg or ?video=vp8 overrides.
   */
  static async bestCodec(override: string | null): Promise<VideoCodec> {
    if (typeof VideoDecoder === 'undefined' || override === 'jpeg') return 'jpeg';
    try {
      return (await VideoDecoder.isConfigSupported(VP8)).supported ? 'vp8' : 'jpeg';
    } catch {
      return 'jpeg';
    }
  }

  get width(): number {
    return this.canvas.width;
  }

  get height(): number {
    return this.canvas.height;
  }

  start(codec: VideoCodec): void {
    this.codec = codec;
    this.run++;
    this.lastShown = 0;
    this.openDecoder();
  }

  show(frame: VideoFrameMessage): void {
    if (this.codec === 'jpeg') {
      const run = this.run;
      void createImageBitmap(new Blob([frame.data as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })).then(
        (picture) => {
          // Pictures can finish decoding out of order; never step back in time.
          if (run === this.run && frame.seq > this.lastShown) {
            this.lastShown = frame.seq;
            this.draw(picture, picture.width, picture.height, frame.ack);
          }
          picture.close();
        },
        () => {}, // one damaged picture; the next replaces it
      );
      return;
    }
    if (this.needKey && !frame.key) return;
    this.needKey = false;
    this.acks.set(frame.seq, frame.ack);
    this.decoder!.decode(
      new EncodedVideoChunk({ type: frame.key ? 'key' : 'delta', timestamp: frame.seq, data: frame.data }),
    );
  }

  private openDecoder(): void {
    if (this.decoder && this.decoder.state !== 'closed') this.decoder.close();
    this.decoder = null;
    this.acks.clear();
    this.needKey = true;
    if (this.codec === 'jpeg') return;
    this.decoder = new VideoDecoder({
      output: (frame) => {
        const ack = this.acks.get(frame.timestamp) ?? 0;
        this.acks.delete(frame.timestamp);
        this.draw(frame, frame.displayWidth, frame.displayHeight, ack);
        frame.close();
      },
      error: () => {
        this.openDecoder();
        this.events.onLost();
      },
    });
    this.decoder.configure(VP8);
  }

  private draw(picture: CanvasImageSource, width: number, height: number, ack: number): void {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.ctx.drawImage(picture, 0, 0);
    this.events.onShown(ack);
  }
}
