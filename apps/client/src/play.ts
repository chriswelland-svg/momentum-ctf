/**
 * The game page. Nothing is simulated or drawn in 3D here: the server renders this
 * player's view and streams it as video. This page sends the keys and shows the frames.
 */
import type { InputState } from '@game/sim';
import {
  PROTOCOL_VERSION,
  decodeFrame,
  encodeFrameAck,
  encodeInput,
  type ClientMessage,
  type PlayerInfo,
  type RendererStats,
  type ServerMessage,
  type VideoCodec,
  type VideoFrameMessage,
  type ViewSettings,
} from '@game/protocol';
import { Samples } from './hud.ts';
import { Keyboard } from './input.ts';
import { playerName, serverUrl } from './net.ts';
import { VideoScreen } from './videoScreen.ts';

/** Repeat held keys this often, so the server can tell "still holding" from "gone". */
const INPUT_REPEAT_MS = 100;
const RECONNECT_MS = 2000;

const params = new URLSearchParams(location.search);
const name = playerName(params);
const view: ViewSettings = {
  view: params.get('view') === 'overhead' ? 'overhead' : 'third',
  projection: params.get('cam') === 'ortho' ? 'ortho' : 'perspective',
};

const banner = document.getElementById('banner')!;
const hud = document.getElementById('hud')!;
const stats = document.getElementById('stats')!;

let ws: WebSocket | null = null;
let myId: number | null = null;
let roster: PlayerInfo[] = [];
let drawing: RendererStats | null = null;
let refused = '';
let rtt = NaN;
let bytes = 0;
let frames = 0;
let seq = 0;
let sent: InputState = { x: 0, y: 0 };
/** Key change waiting to show up on screen, for the latency readout. */
let waiting: { seq: number; at: number } | null = null;
const latency = new Samples(30);

function setBanner(text: string): void {
  banner.hidden = !text;
  banner.textContent = text;
}

function send(msg: ClientMessage): void {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

const screen = new VideoScreen(document.getElementById('screen') as HTMLCanvasElement, {
  onShown: (ack) => {
    frames++;
    setBanner('');
    if (waiting && ack >= waiting.seq) {
      latency.push(performance.now() - waiting.at);
      waiting = null;
    }
  },
  onLost: () => send({ t: 'keyframe' }),
});

function sendInput(input: InputState): void {
  if (ws?.readyState !== WebSocket.OPEN || myId === null) return;
  ws.send(encodeInput(++seq, input));
  sent = input;
}

function connect(codec: VideoCodec): void {
  setBanner('Connecting to the game server…');
  const socket = new WebSocket(serverUrl(params));
  ws = socket;
  socket.binaryType = 'arraybuffer';
  socket.addEventListener('open', () => {
    seq = 0;
    waiting = null;
    screen.start(codec);
    send({ t: 'hello', name, version: PROTOCOL_VERSION, video: codec });
    send({ t: 'view', ...view });
  });
  socket.addEventListener('message', (e: MessageEvent<string | ArrayBuffer>) => {
    if (typeof e.data === 'string') {
      onMessage(JSON.parse(e.data) as ServerMessage);
      return;
    }
    bytes += e.data.byteLength;
    const frame: VideoFrameMessage | null = decodeFrame(e.data);
    if (!frame) return;
    socket.send(encodeFrameAck(frame.seq));
    screen.show(frame);
  });
  socket.addEventListener('close', () => {
    myId = null;
    roster = [];
    if (refused) {
      setBanner(refused);
      return;
    }
    setBanner('Disconnected from the server. Reconnecting…');
    setTimeout(() => connect(codec), RECONNECT_MS);
  });
}

function onMessage(msg: ServerMessage): void {
  if (msg.t === 'welcome') {
    myId = msg.id;
    setBanner('Waiting for the server to draw the first picture…');
  } else if (msg.t === 'roster') roster = msg.players;
  else if (msg.t === 'error') refused = msg.message;
  else if (msg.t === 'renderer') drawing = msg;
  else {
    const sample = performance.now() - msg.c;
    rtt = Number.isNaN(rtt) ? sample : rtt * 0.8 + sample * 0.2;
  }
}

const keyboard = new Keyboard(
  window,
  (code) => {
    if (code === 'KeyR') send({ t: 'reset' });
    else if (code === 'KeyH') hud.classList.toggle('hidden');
    else if (code === 'KeyV' || code === 'KeyC') {
      if (code === 'KeyV') view.view = view.view === 'third' ? 'overhead' : 'third';
      else if (view.view === 'third') view.view = 'overhead';
      else view.projection = view.projection === 'perspective' ? 'ortho' : 'perspective';
      send({ t: 'view', ...view });
    }
  },
  // Straight from the key event to the network: no frame or tick to wait for.
  () => {
    const input = keyboard.state();
    if (input.x === sent.x && input.y === sent.y) return;
    sendInput(input);
    waiting ??= { seq, at: performance.now() };
  },
);
setInterval(() => sendInput(keyboard.state()), INPUT_REPEAT_MS);

let statsAt = performance.now();
setInterval(() => {
  send({ t: 'ping', c: performance.now() });
  const now = performance.now();
  const seconds = (now - statsAt) / 1000;
  statsAt = now;
  stats.textContent = [
    `rendered on the server  ${screen.width}×${screen.height}  ${(frames / seconds).toFixed(0)} fps`,
    `video ${screen.codec}  ${((bytes * 8) / 1e6 / seconds).toFixed(1)} Mbit/s`,
    `ping ${fmt(rtt)} ms   key→picture ${fmt(latency.mean())} ms`,
    drawing
      ? `drawn by ${drawing.drawnBy}  draw ${drawing.drawMs.toFixed(0)} ms  compress ${drawing.compressMs.toFixed(0)} ms`
      : 'drawn by …',
    ``,
    `${roster.length} player${roster.length === 1 ? '' : 's'}`,
    ...roster.map((p) => `${p.id === myId ? '▶' : ' '} ${p.team === 'red' ? '●' : '○'} ${p.name} (${p.team})`),
  ].join('\n');
  frames = 0;
  bytes = 0;
}, 1000);

function fmt(v: number): string {
  return Number.isFinite(v) ? v.toFixed(0) : '–';
}

void VideoScreen.bestCodec(params.get('video')).then(connect);
