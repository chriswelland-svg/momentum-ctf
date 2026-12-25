import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { RendererHost, type RendererOptions } from './renderer.ts';
import { Room, type Connection, type GameChoice } from './room.ts';
import { createStaticHandler } from './static.ts';

export interface ServerOptions {
  port: number;
  /** Folder with the built client; omit to serve no pages (tests). */
  staticRoot?: string;
  /** Lag simulator: one-way delay and random jitter added in both directions, ms. */
  lagMs?: number;
  jitterMs?: number;
  /** What to play until someone chooses. */
  game?: GameChoice;
  /** Draw the game here and stream it to players. Omit to run without a renderer (tests, Feel Lab development). */
  renderer?: RendererOptions;
}

export interface RunningServer {
  port: number;
  room: Room;
  close(): Promise<void>;
}

export const DEFAULT_STATIC_ROOT = fileURLToPath(new URL('../../client/dist/', import.meta.url));

/** HTTP for the game page + a WebSocket at /ws for play (and /render for our own renderer), on one port. */
export async function startServer(opts: ServerOptions): Promise<RunningServer> {
  const room = new Room(opts.game);
  let renderer: RendererHost | null = null;
  const serveStatic = opts.staticRoot ? createStaticHandler(opts.staticRoot) : null;
  const http: Server = createServer((req, res) => {
    if (req.url === '/healthz') {
      const ok = !opts.renderer || renderer?.ready === true;
      res.writeHead(ok ? 200 : 503, { 'content-type': 'text/plain' });
      res.end(ok ? `ok ${room.playerCount} players` : 'renderer not running');
      return;
    }
    if (serveStatic) serveStatic(req, res);
    else {
      res.writeHead(404);
      res.end();
    }
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  // Frames coming back from the renderer are far larger than anything a player sends.
  const renderWss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
  http.on('upgrade', (req, socket, head) => {
    const path = (req.url ?? '').split('?')[0];
    if (path === '/ws') wss.handleUpgrade(req, socket, head, (ws) => attach(ws));
    else if (path === '/render' && renderer?.accepts(req)) {
      renderWss.handleUpgrade(req, socket, head, (ws) => renderer!.attach(ws));
    } else socket.destroy();
  });

  const lag = opts.lagMs ?? 0;
  const jitter = opts.jitterMs ?? 0;

  function attach(ws: WebSocket): void {
    ws.binaryType = 'nodebuffer';
    const sendNow = (data: string | ArrayBuffer | Uint8Array) => {
      if (ws.readyState === ws.OPEN) ws.send(data);
    };
    const outbound = delayed(lag, jitter);
    const inbound = delayed(lag, jitter);
    const conn: Connection = {
      send: (data) => outbound(() => sendNow(data)),
      close: () => outbound(() => ws.close()),
    };
    ws.on('message', (data: Buffer, isBinary: boolean) => {
      const payload = isBinary ? new Uint8Array(data) : data.toString('utf8');
      inbound(() => room.onMessage(conn, payload));
    });
    ws.on('close', () => room.onClose(conn));
    ws.on('error', () => ws.close());
  }

  await new Promise<void>((resolve) => http.listen(opts.port, resolve));
  room.start();
  const port = (http.address() as AddressInfo).port;
  if (opts.renderer) renderer = new RendererHost(room, port, opts.renderer);
  return {
    port,
    room,
    close: async () => {
      room.stop();
      await renderer?.stop();
      for (const ws of [...wss.clients, ...renderWss.clients]) ws.terminate();
      await new Promise<void>((resolve) => http.close(() => resolve()));
    },
  };
}

/**
 * Lag simulator for development. Delays callbacks by lag ± jitter while keeping their
 * order, like a real TCP connection would. With no lag it runs callbacks immediately.
 */
function delayed(lagMs: number, jitterMs: number): (fn: () => void) => void {
  if (lagMs <= 0 && jitterMs <= 0) return (fn) => fn();
  let lastAt = 0;
  return (fn) => {
    const at = Math.max(lastAt, performance.now() + lagMs + Math.random() * jitterMs);
    lastAt = at;
    setTimeout(fn, at - performance.now());
  };
}
