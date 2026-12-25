import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { PROTOCOL_VERSION, decodeSnapshot, encodeInput, type ServerMessage, type Snapshot } from '@game/protocol';
import { startServer, type RunningServer } from '../src/server.ts';

/** A minimal headless client that records what the server sends. */
class TestClient {
  readonly ws: WebSocket;
  readonly messages: ServerMessage[] = [];
  readonly opened: Promise<void>;
  snapshots: Snapshot[] = [];
  constructor(port: number) {
    this.ws = new WebSocket(`ws://localhost:${port}/ws`);
    this.ws.binaryType = 'arraybuffer';
    // Listen from the start: the socket may open before anyone awaits it.
    this.opened = new Promise<void>((resolve, reject) => {
      this.ws.once('open', () => resolve());
      this.ws.once('error', reject);
    });
    this.ws.on('message', (data, isBinary) => {
      if (isBinary) {
        const s = decodeSnapshot(data as ArrayBuffer);
        if (s) this.snapshots.push(s);
      } else this.messages.push(JSON.parse(String(data)) as ServerMessage);
    });
  }
  async open(name: string): Promise<Extract<ServerMessage, { t: 'welcome' }>> {
    await this.opened;
    this.ws.send(JSON.stringify({ t: 'hello', name, version: PROTOCOL_VERSION }));
    return (await this.waitFor((m) => m.t === 'welcome')) as Extract<ServerMessage, { t: 'welcome' }>;
  }
  async waitFor(pred: (m: ServerMessage) => boolean, ms = 3000): Promise<ServerMessage> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const found = this.messages.find(pred);
      if (found) return found;
      await sleep(10);
    }
    throw new Error('timed out waiting for message');
  }
  get last(): Snapshot {
    const s = this.snapshots.at(-1);
    if (!s) throw new Error('no snapshot yet');
    return s;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('multiplayer server', () => {
  let server: RunningServer;
  beforeAll(async () => {
    server = await startServer({ port: 0, game: { mode: 'practice', difficulty: 'normal', teamSize: 3 } });
  });
  afterAll(async () => {
    await server.close();
  });

  it('balances teams, simulates inputs, acks them and keeps the roster current', async () => {
    const a = new TestClient(server.port);
    const b = new TestClient(server.port);
    const wa = await a.open('Alice');
    const wb = await b.open('Bob');
    expect(wa.id).not.toBe(wb.id);
    expect(new Set([wa.team, wb.team])).toEqual(new Set(['red', 'blue']));
    expect(wa.feel.topSpeed).toBe(2.5);

    // Alice holds right for ~1 s, one input per tick.
    const startX = (() => {
      const deadline = Date.now() + 2000;
      return (async () => {
        while (!a.snapshots.length && Date.now() < deadline) await sleep(10);
        return a.last.balls.find((x) => x.id === wa.id)!.x;
      })();
    })();
    const x0 = await startX;
    for (let seq = 1; seq <= 60; seq++) {
      a.ws.send(encodeInput(seq, { x: 1, y: 0 }));
      await sleep(1000 / 60);
    }
    await sleep(300);

    const snap = a.last;
    const alice = snap.balls.find((x) => x.id === wa.id)!;
    expect(alice.x).toBeGreaterThan(x0 + 0.2);
    expect(alice.vx).toBeGreaterThan(0.5);
    expect(snap.ack).toBeGreaterThanOrEqual(55); // most inputs applied (some may be dropped under load)
    expect(snap.ack).toBeLessThanOrEqual(60);
    // Both players plus the 4 neutral practice balls.
    expect(snap.balls.length).toBe(6);
    expect(snap.balls.filter((x) => x.team === 'neutral').length).toBe(4);
    // Bob sees Alice's held input, which is what lets clients predict each other.
    expect(b.last.balls.find((x) => x.id === wa.id)!.input).toEqual({ x: 1, y: 0 });

    // Snapshots arrive at ~20 Hz.
    const n0 = b.snapshots.length;
    await sleep(500);
    expect(b.snapshots.length - n0).toBeGreaterThanOrEqual(7);

    // Alice has sent nothing for ~0.8 s (as if her tab froze): her keys count as released.
    expect(b.last.balls.find((x) => x.id === wa.id)!.input).toEqual({ x: 0, y: 0 });

    // Ping round-trip.
    a.ws.send(JSON.stringify({ t: 'ping', c: 42 }));
    expect(await a.waitFor((m) => m.t === 'pong')).toEqual({ t: 'pong', c: 42 });

    // Alice leaves: Bob's roster drops to one, her ball disappears.
    a.ws.close();
    await b.waitFor((m) => m.t === 'roster' && m.players.length === 1);
    await sleep(200);
    expect(b.last.balls.some((x) => x.id === wa.id)).toBe(false);
    b.ws.close();
  }, 20_000);

  it('turns away a client with an old protocol version', async () => {
    const c = new TestClient(server.port);
    await c.opened;
    c.ws.send(JSON.stringify({ t: 'hello', name: 'Old', version: PROTOCOL_VERSION - 1 }));
    const err = await c.waitFor((m) => m.t === 'error');
    expect(err.t).toBe('error');
  });
});
