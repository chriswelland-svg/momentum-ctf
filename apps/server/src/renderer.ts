import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { WebSocket } from 'ws';
import { decodeFrame, type FromRenderer, type ToRenderer } from '@game/protocol';
import type { RenderFeed, Room } from './room.ts';

export interface RendererOptions {
  /** Browser to render with; found automatically if omitted. */
  chromium?: string;
  /** Extra Chromium switches, for unusual graphics setups. */
  flags: string[];
  /** 0 for any of these four: chosen to suit the graphics card, or the lack of one. */
  width: number;
  height: number;
  fps: number;
  /** Per player, bits per second (vp8 only). */
  bitrate: number;
  quality: 'auto' | 'high' | 'low';
}

export const DEFAULT_RENDERER: RendererOptions = {
  flags: [], width: 0, height: 0, fps: 0, bitrate: 0, quality: 'auto',
};

const CANDIDATES = [
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/opt/pw-browsers/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];

/**
 * On Linux, draw through Mesa: it uses the graphics card if /dev/dri is available and its
 * own software renderer if not. SwiftShader, slower, is the last resort. Elsewhere
 * Chromium's default is right.
 */
const GRAPHICS_FLAGS = [
  ...(process.platform === 'linux' ? ['--use-angle=gl-egl'] : []),
  '--ignore-gpu-blocklist',
  '--enable-unsafe-swiftshader',
];

export function findBrowser(): string | undefined {
  return CANDIDATES.find((p) => existsSync(p));
}

/** No frames for this long while people are watching means the renderer is stuck. */
const STALL_MS = 30_000;
const MAX_RESTART_DELAY_MS = 30_000;

/**
 * The game's graphics card, so to speak: a headless Chromium on the server running
 * render.html. It receives the game state every tick, draws one picture per player and
 * sends each back as a video frame. Restarted if it exits or stops drawing.
 */
export class RendererHost {
  private child: ChildProcess | null = null;
  /** Settles when the last browser's temporary files are gone. */
  private cleanedUp: Promise<void> = Promise.resolve();
  private ws: WebSocket | null = null;
  private readonly token = randomBytes(24).toString('hex');
  private restartDelay = 1000;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly watchdog: ReturnType<typeof setInterval>;
  private lastSign = Date.now();
  private stopped = false;
  private readonly opts: RendererOptions;
  private readonly room: Room;
  private readonly port: number;

  constructor(room: Room, port: number, opts: RendererOptions) {
    this.room = room;
    this.port = port;
    this.opts = opts;
    this.launch();
    this.watchdog = setInterval(() => {
      // Starting up counts too: it has to report ready before it gets a WebSocket.
      if (this.ws && this.room.viewers.length === 0) this.lastSign = Date.now();
      if (this.child && Date.now() - this.lastSign > STALL_MS) {
        console.error('Renderer: no picture for 30 s, restarting it.');
        this.child.kill('SIGKILL');
      }
    }, 1000);
  }

  get ready(): boolean {
    return this.ws !== null;
  }

  /** Only our own browser may attach: it must come from this machine and know the token. */
  accepts(req: IncomingMessage): boolean {
    const from = req.socket.remoteAddress ?? '';
    const local = from === '127.0.0.1' || from === '::1' || from === '::ffff:127.0.0.1';
    return local && new URL(req.url ?? '/', 'http://localhost').searchParams.get('token') === this.token;
  }

  attach(ws: WebSocket): void {
    const send = (msg: ToRenderer) => ws.send(JSON.stringify(msg));
    const feed: RenderFeed = {
      viewers: (viewers) => send({ t: 'viewers', viewers }),
      map: (map) => send({ t: 'map', map }),
      flags: (flags) => send({ t: 'flags', flags }),
      tick: (acks, events, snapshot) => {
        send({ t: 'tick', acks, events });
        ws.send(snapshot);
      },
      keyframe: (id) => send({ t: 'keyframe', id }),
    };
    ws.on('message', (data: Buffer, isBinary: boolean) => {
      this.lastSign = Date.now();
      if (isBinary) {
        const frame = decodeFrame(data);
        if (frame) this.room.onFrame(frame.viewer, frame.seq, frame.key, data);
        return;
      }
      const msg = JSON.parse(data.toString('utf8')) as FromRenderer;
      if (msg.t === 'failed') {
        console.error(`Renderer failed: ${msg.message}`);
        this.child?.kill('SIGKILL');
      } else if (msg.t === 'stats') this.room.onRendererStats(msg);
      else {
        const { width, height, fps } = msg;
        console.log(`Renderer ready: ${width}x${height} at up to ${fps} fps on ${msg.backend}`);
        this.restartDelay = 1000;
        this.ws = ws;
        this.room.setRenderFeed(feed);
      }
    });
    ws.on('close', () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.room.setRenderFeed(null);
    });
    ws.on('error', () => ws.close());
  }

  async stop(): Promise<void> {
    this.stopped = true;
    clearInterval(this.watchdog);
    if (this.restartTimer) clearTimeout(this.restartTimer);
    const child = this.child;
    if (!child) return;
    await new Promise<void>((resolve) => {
      child.once('exit', () => resolve());
      child.kill('SIGKILL');
    });
    await this.cleanedUp;
  }

  private launch(): void {
    const browser = this.opts.chromium ?? findBrowser();
    if (!browser) {
      console.error(
        'No Chrome or Chromium found, so the server cannot draw the game. Install one, or set CHROMIUM_PATH to it.',
      );
      return;
    }
    const { width, height, fps, bitrate, quality, flags } = this.opts;
    const query = new URLSearchParams({
      token: this.token, w: String(width), h: String(height), fps: String(fps), bitrate: String(bitrate), quality,
    });
    const profile = mkdtempSync(join(tmpdir(), 'mctf-renderer-'));
    this.lastSign = Date.now();
    const child = spawn(
      browser,
      [
        '--headless',
        // Containers don't allow Chromium's own sandbox. It only ever opens our page below.
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-component-update',
        '--disable-sync',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--no-proxy-server',
        '--mute-audio',
        `--user-data-dir=${profile}`,
        ...GRAPHICS_FLAGS,
        ...flags,
        `http://127.0.0.1:${this.port}/render.html?${query}`,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    this.child = child;
    // Chromium grumbles constantly; its last words only matter if it dies.
    let lastWords = '';
    child.stderr!.setEncoding('utf8').on('data', (text: string) => (lastWords = (lastWords + text).slice(-1000)));
    let gone = false;
    const onGone = (why: string) => {
      if (gone) return;
      gone = true;
      this.child = null;
      // Its helper processes may write for a moment longer, hence the retries.
      this.cleanedUp = rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
      if (this.stopped) return;
      console.error(`Renderer stopped (${why}). Restarting in ${this.restartDelay / 1000} s.`);
      if (lastWords) console.error(lastWords.trim());
      this.restartTimer = setTimeout(() => this.launch(), this.restartDelay);
      this.restartDelay = Math.min(this.restartDelay * 2, MAX_RESTART_DELAY_MS);
    };
    child.on('error', (e) => onGone(e.message));
    child.on('exit', (code, signal) => onGone(signal ?? `exit code ${code}`));
  }
}
