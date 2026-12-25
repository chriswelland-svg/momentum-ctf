/**
 * The server's renderer. The game server opens this page in its own headless Chromium
 * (apps/server/src/renderer.ts); players never load it. It mirrors the authoritative game
 * in one 3D scene, draws that scene once per player from that player's camera, and sends
 * each picture back to the server as a video frame.
 */
import * as THREE from 'three/webgpu';
// The classic renderer applies tone mapping while drawing instead of in an extra full-screen
// pass, which nearly doubles the frame rate on a server without a graphics card. Both entry
// points share the same scene classes.
import { WebGLRenderer } from 'three';
import { DT, Sim, TILE, parseAsciiMap, type SimEvent } from '@game/sim';
import { FEEL_LAB } from '@game/maps';
import { decodeSnapshot, type BallSnapshot, type FromRenderer, type Snapshot, type ToRenderer } from '@game/protocol';
import { AutoScale } from './autoScale.ts';
import { BallView } from './balls3d.ts';
import { CameraRig, DEFAULT_CAMERA } from './cameraRig.ts';
import { FrameEncoder } from './frameEncoder.ts';
import { JpegPool } from './jpegPool.ts';
import { Samples } from './hud.ts';
import { PixelReader } from './pixels.ts';
import { Trail } from './trail.ts';
import { LevelView, PALETTE, S, useCheapMaterials } from './world3d.ts';

const TICK_MS = DT * 1000;
/** How long a picture may take from drawing to sending, as a budget of frames in progress. */
const PIPELINE_MS = 67;
const STATS_MS = 2000;
/** Balls that moved further than this between ticks (m) were teleported. */
const TELEPORT = TILE * 2;

interface BallEntry {
  view: BallView;
  state: BallSnapshot;
}

/** One player: their camera, their speed trail and their video stream. */
interface ViewerEntry {
  rig: CameraRig;
  trail: Trail;
  encoder: FrameEncoder;
  /** Pictures drawn but still on their way back from the graphics card. */
  reading: number;
  ack: number;
}

function main(ws: WebSocket): void {
  const params = new URLSearchParams(location.search);
  const gpu = gpuName();
  const software = /swiftshader|llvmpipe|software/i.test(gpu);
  const quality = params.get('quality');
  const low = quality === 'low' || (quality !== 'high' && software);
  const width = Number(params.get('w')) || (software ? 1280 : 1920);
  const height = Number(params.get('h')) || (software ? 720 : 1080);
  const fps = Number(params.get('fps')) || (software ? 30 : 60);
  // 4 Mbit/s for 720p at 30 fps. More pixels need more, but not in proportion.
  const load = (width * height * fps) / (1280 * 720 * 30);
  const bitrate = Number(params.get('bitrate')) || Math.round(4_000_000 * load ** 0.75);
  if (low) useCheapMaterials();

  // ---------- scene ----------
  const map = parseAsciiMap('Feel Lab', FEEL_LAB);
  const sim = new Sim(map); // only for the boost pads and feel numbers; it never steps
  const renderer = new WebGLRenderer({ antialias: !low, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = low ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const pixels = new PixelReader(renderer.getContext() as WebGL2RenderingContext);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.background);
  const fog = new THREE.Fog(PALETTE.background, 1e4, 2e4);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight(0xc9d6ff, 0x1a1f2b, 0.9));
  // One sun covering the whole map, so all players share a single shadow pass per frame.
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  const reach = Math.hypot(map.width, map.height) / 2 + 1;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 4096);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 120 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.target.position.set(map.width / 2, 0, map.height / 2);
  sun.position.copy(sun.target.position).add(new THREE.Vector3(-9, 22, 12).multiplyScalar(2));
  scene.add(sun, sun.target);

  const level = new LevelView(map, sim.boosts);
  scene.add(level.group);

  const balls = new Map<number, BallEntry>();
  const viewers = new Map<number, ViewerEntry>();
  const jpegs = new JpegPool();

  // ---------- messages from the server ----------
  let latest: Snapshot | null = null;
  /** When tick 0 would have arrived at the current pace; turns a time into a fractional tick. */
  let clockStart = NaN;

  const onEvent = (e: SimEvent) => {
    if (e.type === 'boost') level.flashPad(e.padIndex);
    else if (e.type === 'wallHit') balls.get(e.ballId)?.view.impact(e.speed);
    else {
      balls.get(e.a)?.view.impact(e.speed);
      balls.get(e.b)?.view.impact(e.speed);
    }
  };

  const onSnapshot = (s: Snapshot) => {
    // The earliest arrival gives the truest clock; a jump means the server paused.
    const start = performance.now() - s.tick * TICK_MS;
    if (!(Math.abs(start - clockStart) < 50)) clockStart = start;
    else clockStart = Math.min(clockStart + 0.02, start);
    latest = s;

    const present = new Set<number>();
    for (const b of s.balls) {
      present.add(b.id);
      const entry = balls.get(b.id);
      if (entry) {
        if (Math.hypot(b.x - entry.state.x, b.y - entry.state.y) > TELEPORT) entry.view.resetMotion();
        entry.state = b;
      } else {
        const view = new BallView(b.team, b.team !== 'neutral');
        scene.add(view.group);
        balls.set(b.id, { view, state: b });
      }
    }
    for (const [id, entry] of balls) {
      if (present.has(id)) continue;
      entry.view.dispose();
      balls.delete(id);
    }
    s.boostCooldowns.forEach((cd, i) => {
      const pad = sim.boosts[i];
      if (pad) pad.cooldown = cd;
    });
  };

  const onViewers = (list: Extract<ToRenderer, { t: 'viewers' }>['viewers']) => {
    for (const v of list) {
      let entry = viewers.get(v.id);
      if (!entry) {
        const rig = new CameraRig({ ...DEFAULT_CAMERA });
        rig.setAspect(width / height);
        const trail = new Trail();
        scene.add(trail.mesh);
        const encoder = new FrameEncoder(v.id, v.codec, jpegs, { ...size(), fps, bitrate }, (m, ms) => {
          compressMs.push(ms);
          autoScale.frameSent();
          ws.send(m);
        });
        entry = { rig, trail, encoder, reading: 0, ack: 0 };
        viewers.set(v.id, entry);
      }
      entry.rig.settings.view = v.view;
      entry.rig.settings.projection = v.projection;
    }
    for (const [id, entry] of viewers) {
      if (list.some((v) => v.id === id)) continue;
      entry.encoder.close();
      entry.trail.dispose();
      viewers.delete(id);
    }
  };

  ws.addEventListener('message', (e: MessageEvent<string | ArrayBuffer>) => {
    if (typeof e.data !== 'string') {
      const s = decodeSnapshot(e.data);
      if (s) onSnapshot(s);
      return;
    }
    const msg = JSON.parse(e.data) as ToRenderer;
    if (msg.t === 'viewers') onViewers(msg.viewers);
    else if (msg.t === 'keyframe') viewers.get(msg.id)?.encoder.requestKeyFrame();
    else {
      for (const [id, ack] of msg.acks) {
        const v = viewers.get(id);
        if (v) v.ack = ack;
      }
      msg.events.forEach(onEvent);
    }
  });

  // ---------- drawing ----------
  const autoScale = new AutoScale(fps);
  /** Current picture size; video needs even numbers. */
  function size(): { width: number; height: number } {
    const fit = (n: number) => Math.round((n * autoScale.scale) / 2) * 2;
    return { width: fit(width), height: fit(height) };
  }
  const frameMs = 1000 / fps;
  // Per player. Fewer leaves the hardware idle, more only adds delay.
  const maxInProgress = Math.max(2, Math.round(PIPELINE_MS / frameMs));
  let nextFrame = 0;
  let last = performance.now();
  const drawMs = new Samples(60);
  const compressMs = new Samples(60);
  const drawn = new Map<number, { x: number; z: number }>();

  const drawFrame = () => {
    pixels.collect();
    const now = performance.now();
    if (autoScale.update(now, viewers.size)) {
      const { width: w, height: h } = size();
      renderer.setSize(w, h);
      for (const v of viewers.values()) v.encoder.resize(w, h);
    }
    if (now < nextFrame || !latest || viewers.size === 0) return;
    nextFrame = Math.max(nextFrame + frameMs, now);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;

    // Draw the present: carry the newest state forward by the fraction of a tick since it was true.
    const ahead = clamp((now - clockStart) / TICK_MS - latest.tick, 0, 2) * DT;
    for (const [id, { view, state: b }] of balls) {
      const x = (b.x + b.vx * ahead) * S;
      const z = (b.y + b.vy * ahead) * S;
      view.update(x, z, b.angle + b.av * ahead, dt);
      drawn.set(id, { x, z });
    }
    level.update(now / 1000, dt, sim.boosts, sim.feel.boostCooldownTicks);

    for (const [id, viewer] of viewers) {
      const at = drawn.get(id);
      const ball = balls.get(id);
      if (!at || !ball) continue;
      const { vx, vy } = ball.state;
      if (Math.hypot(vx, vy) > sim.feel.topSpeed * 1.15) viewer.trail.emit(at.x, 0.45, at.z);
      viewer.trail.update(dt);
      viewer.rig.follow(at.x, at.z, vx * S, vy * S, dt);
    }

    renderer.shadowMap.needsUpdate = true; // once per frame, then reused for every player
    for (const [id, viewer] of viewers) {
      if (!balls.has(id) || viewer.reading + viewer.encoder.inProgress >= maxInProgress) continue;
      for (const [other, v] of viewers) v.trail.mesh.visible = other === id;
      for (const [other, b] of balls) b.view.showMarker(other === id);
      [fog.near, fog.far] = viewer.rig.fog;
      const started = performance.now();
      const { ack } = viewer;
      renderer.render(scene, viewer.rig.camera);
      viewer.reading++;
      pixels.request((picture) => {
        viewer.reading--;
        drawMs.push(performance.now() - started);
        // Drawn just before the size changed: the video has already moved on.
        if (picture.width === size().width) viewer.encoder.encode(picture, ack);
      });
    }
  };
  // Not requestAnimationFrame: nothing is on a screen here, so its pace means nothing.
  setInterval(drawFrame, 4);

  setInterval(() => {
    if (viewers.size === 0 || drawMs.count === 0 || compressMs.count === 0) return;
    tell(ws, { t: 'stats', drawnBy: shortName(gpu), drawMs: drawMs.mean(), compressMs: compressMs.mean() });
  }, STATS_MS);

  tell(ws, { t: 'ready', backend: `${gpu} (${low ? 'low' : 'high'} quality)`, width, height, fps });
}

function gpuName(): string {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'unknown';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}

/** "ANGLE (AMD, AMD Radeon RX 580 Series (polaris10, …), OpenGL …)" → "AMD Radeon RX 580 Series". */
function shortName(gpu: string): string {
  return (/^ANGLE \([^,]*, ([^(,]*)/.exec(gpu)?.[1] ?? gpu).trim();
}

function tell(ws: WebSocket, msg: FromRenderer): void {
  ws.send(JSON.stringify(msg));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

const ws = new WebSocket(`ws://${location.host}/render${location.search}`);
ws.binaryType = 'arraybuffer';
const fail = (reason: unknown) => {
  const message = reason instanceof Error ? (reason.stack ?? reason.message) : String(reason);
  if (ws.readyState === WebSocket.OPEN) tell(ws, { t: 'failed', message });
};
window.addEventListener('error', (e) => fail(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => fail(e.reason));
ws.addEventListener('open', () => main(ws));
