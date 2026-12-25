import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import {
  PROTOCOL_VERSION, decodeFrame, encodeFrame, encodeFrameAck, encodeInput,
  type ClientMessage, type ServerMessage, type VideoCodec, type VideoFrameMessage, type Viewer,
} from '@game/protocol';
import { DEFAULT_RENDERER, findBrowser } from '../src/renderer.ts';
import { Room, type Connection } from '../src/room.ts';
import { DEFAULT_STATIC_ROOT, startServer } from '../src/server.ts';

const hello = (video: VideoCodec): ClientMessage => ({ t: 'hello', name: 'V', version: PROTOCOL_VERSION, video });

describe('streaming players', () => {
  it('tells the renderer who is watching and routes each picture to its player only', () => {
    const room = new Room();
    let viewers: Viewer[] = [];
    let ticks = 0;
    const keyframes: number[] = [];
    room.setRenderFeed({
      viewers: (v) => (viewers = structuredClone(v)),
      map: () => {},
      flags: () => {},
      tick: () => ticks++,
      keyframe: (id) => keyframes.push(id),
    });
    const join = () => {
      const got: Array<string | ArrayBuffer | Uint8Array> = [];
      const conn: Connection = { send: (d) => got.push(d), close: () => {} };
      room.onMessage(conn, JSON.stringify(hello('vp8')));
      return { conn, pictures: () => got.filter((d) => typeof d !== 'string') };
    };

    room.tick();
    expect(ticks).toBe(0); // nobody watching: nothing to draw

    const a = join();
    const b = join();
    expect(viewers.map((v) => v.view)).toEqual(['third', 'third']);
    room.onMessage(b.conn, JSON.stringify({ t: 'view', view: 'overhead', projection: 'ortho' }));
    expect(viewers.map((v) => `${v.view}/${v.projection}`)).toEqual(['third/perspective', 'overhead/ortho']);

    for (let i = 0; i < 6; i++) room.tick();
    expect(ticks).toBe(6);
    expect(a.pictures()).toEqual([]); // no snapshots for people watching video

    const aId = viewers[0]!.id;
    const picture = (seq: number, key: boolean) =>
      encodeFrame({ viewer: aId, seq, ack: 0, key, data: new Uint8Array([1, 2, 3]) });
    room.onFrame(aId, 1, false, picture(1, false));
    expect(keyframes).toEqual([aId]);
    room.onFrame(aId, 2, true, picture(2, true));
    expect(a.pictures().length).toBe(1);
    expect(b.pictures().length).toBe(0);

    room.onClose(a.conn);
    expect(viewers.length).toBe(1);
  });
});

const browser = process.env.CHROMIUM_PATH || findBrowser();
const built = existsSync(join(DEFAULT_STATIC_ROOT, 'render.html'));

// Needs a browser and `npm run build`; CI has both.
describe.skipIf(!browser || !built)('server-side rendering', () => {
  // The two qualities copy pictures out differently, so check both.
  it.each(['low', 'high'] as const)('draws the game in %s quality and streams it', async (quality) => {
    const server = await startServer({
      port: 0,
      staticRoot: DEFAULT_STATIC_ROOT,
      renderer: { ...DEFAULT_RENDERER, chromium: browser, quality, width: 320, height: 180, fps: 15 },
    });
    try {
      const watch = (codec: VideoCodec) => {
        const frames: VideoFrameMessage[] = [];
        const ws = new WebSocket(`ws://localhost:${server.port}/ws`);
        ws.on('open', () => ws.send(JSON.stringify(hello(codec))));
        ws.on('message', (data: Buffer, isBinary) => {
          if (!isBinary) {
            const msg = JSON.parse(String(data)) as ServerMessage;
            if (msg.t === 'welcome') ws.send(encodeInput(7, { x: 1, y: 0 }));
            return;
          }
          const f = decodeFrame(data);
          if (!f) return;
          frames.push(f);
          ws.send(encodeFrameAck(f.seq));
        });
        return frames;
      };
      const jpeg = watch('jpeg');
      const vp8 = watch('vp8');
      const enough = (f: VideoFrameMessage[]) => f.length >= 20 && f.at(-1)!.ack === 7;
      await expect.poll(() => enough(jpeg) && enough(vp8), { timeout: 40_000, interval: 100 }).toBe(true);

      expect([...jpeg[0]!.data.subarray(0, 2)]).toEqual([0xff, 0xd8]); // a JPEG file
      // A blank picture compresses to about 1 KB, the game to several times that.
      expect(jpeg.at(-1)!.data.byteLength).toBeGreaterThan(2500);
      expect(vp8[0]!.key).toBe(true);
      expect([...vp8[0]!.data.subarray(3, 6)]).toEqual([0x9d, 0x01, 0x2a]); // vp8 key frame start code
      expect(vp8.some((f) => !f.key)).toBe(true);
      expect(new Set(jpeg.map((f) => f.viewer)).size).toBe(1);
      const health = await fetch(`http://localhost:${server.port}/healthz`);
      expect(await health.text()).toBe('ok 2 players');
    } finally {
      await server.close();
    }
  }, 60_000);

  it('only lets its own browser attach as the renderer', async () => {
    const server = await startServer({ port: 0, renderer: { ...DEFAULT_RENDERER, chromium: '/bin/false' } });
    const ws = new WebSocket(`ws://localhost:${server.port}/render?token=guess`);
    const outcome = await new Promise((resolve) => {
      ws.once('open', () => resolve('open'));
      ws.once('error', () => resolve('refused'));
    });
    expect(outcome).toBe('refused');
    expect((await fetch(`http://localhost:${server.port}/healthz`)).status).toBe(503);
    await server.close();
  });
});
