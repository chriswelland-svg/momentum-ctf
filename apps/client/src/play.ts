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
import { MatchHud } from './matchHud.ts';
import { Menu } from './menu.ts';
import { playerName, serverUrl } from './net.ts';
import { toggleSound } from './sounds.ts';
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

const matchHud = new MatchHud();
const menu = new Menu((choice) => send({ t: 'play', ...choice }));
/** The menu opens by itself once, for whoever is choosing the game. */
let greeted = false;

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
    matchHud.reset(null);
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
    matchHud.reset(msg.id);
    setBanner('Waiting for the server to draw the first picture…');
  } else if (msg.t === 'roster') {
    roster = msg.players;
    matchHud.setPlayers(roster);
  } else if (msg.t === 'game') {
    matchHud.setGame(msg.game);
    menu.allow(msg.game.host === myId);
    if (!greeted) {
      greeted = true;
      menu.show(msg.game.host === myId);
    }
  } else if (msg.t === 'news') matchHud.onNews(msg.events);
  else if (msg.t === 'radar') matchHud.drawRadar(msg.map, msg.blips);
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
    if (menu.key(code)) return;
    if (code === 'KeyM') menu.show(true);
    else if (code === 'KeyN') toggleSound();
    else if (code === 'KeyR') send({ t: 'reset' });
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
    const input = steering();
    if (input.x === sent.x && input.y === sent.y) return;
    sendInput(input);
    waiting ??= { seq, at: performance.now() };
  },
);
/** The movement keys, unless they belong to the menu. */
function steering(): InputState {
  return menu.open ? { x: 0, y: 0 } : keyboard.state();
}
setInterval(() => sendInput(steering()), INPUT_REPEAT_MS);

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
    ...roster.map((p) => `${p.id === myId ? '▶' : ' '} ${p.team === 'red' ? '●' : '○'} ${p.name}${p.bot ? ' (computer)' : ''}`),
  ].join('\n');
  frames = 0;
  bytes = 0;
}, 1000);

function fmt(v: number): string {
  return Number.isFinite(v) ? v.toFixed(0) : '–';
}

void VideoScreen.bestCodec(params.get('video')).then(connect);
