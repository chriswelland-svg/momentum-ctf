import type { InputState } from '@game/sim';
import {
  PROTOCOL_VERSION,
  decodeSnapshot,
  encodeInput,
  type ClientMessage,
  type ServerMessage,
  type Snapshot,
} from '@game/protocol';

/** WebSocket connection to the game server: hello, inputs, snapshots, ping. */
export class NetClient {
  private readonly ws: WebSocket;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  /** Smoothed round-trip time, ms. */
  rtt = NaN;
  /** Bytes received, for a KB/s readout. */
  bytesIn = 0;
  onMessage: (m: ServerMessage) => void = () => {};
  onSnapshot: (s: Snapshot) => void = () => {};
  onClose: (reason: string) => void = () => {};

  constructor(url: string, name: string) {
    this.ws = new WebSocket(url);
    this.ws.binaryType = 'arraybuffer';
    this.ws.addEventListener('open', () => {
      this.send({ t: 'hello', name, version: PROTOCOL_VERSION });
      this.pingTimer = setInterval(() => this.send({ t: 'ping', c: performance.now() }), 1000);
    });
    this.ws.addEventListener('message', (e: MessageEvent<string | ArrayBuffer>) => {
      if (typeof e.data === 'string') {
        this.bytesIn += e.data.length;
        const msg = JSON.parse(e.data) as ServerMessage;
        if (msg.t === 'pong') {
          const sample = performance.now() - msg.c;
          this.rtt = Number.isNaN(this.rtt) ? sample : this.rtt * 0.8 + sample * 0.2;
        }
        this.onMessage(msg);
      } else {
        this.bytesIn += e.data.byteLength;
        const snap = decodeSnapshot(e.data);
        if (snap) this.onSnapshot(snap);
      }
    });
    this.ws.addEventListener('close', () => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.onClose('Disconnected from the server.');
    });
  }

  get open(): boolean {
    return this.ws.readyState === WebSocket.OPEN;
  }

  sendInput(seq: number, input: InputState): void {
    if (this.open) this.ws.send(encodeInput(seq, input));
  }

  send(msg: ClientMessage): void {
    if (this.open) this.ws.send(JSON.stringify(msg));
  }
}

/** Where to connect: ?server=ws://host:port/ws, else this page's own host at /ws. */
export function serverUrl(params: URLSearchParams): string {
  const explicit = params.get('server');
  if (explicit) return explicit;
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${location.host}/ws`;
}

/** ?name=Alex, else the name used last time, else a random one. */
export function playerName(params: URLSearchParams): string {
  const fromUrl = params.get('name');
  if (fromUrl) {
    localStorage.setItem('mctf-name', fromUrl);
    return fromUrl;
  }
  const saved = localStorage.getItem('mctf-name');
  if (saved) return saved;
  const name = `Player${Math.floor(100 + Math.random() * 900)}`;
  localStorage.setItem('mctf-name', name);
  return name;
}
