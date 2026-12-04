/**
 * Trailer renderer. Plays a scripted, deterministic sequence of shots through the real
 * sim and renderer, frame by frame (not in real time), composites captions and a speed
 * meter, and encodes an H.264 MP4 in the browser with WebCodecs.
 *
 * Open /trailer.html. When finished, window.__trailer holds the MP4 as base64 chunks.
 */
import * as THREE from 'three/webgpu';
import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, canEncodeVideo } from 'mediabunny';
import { DT, Sim, TILE, parseAsciiMap, tileCenter, type Axis, type Ball, type InputState } from '@game/sim';
import { FEEL_LAB } from '@game/maps';
import { BallView } from './balls3d.ts';
import { CameraRig, type CameraSettings, type ViewMode } from './cameraRig.ts';
import { Trail } from './trail.ts';
import { LevelView, PALETTE, S } from './world3d.ts';

const W = 1280;
const H = 720;
const FPS = 30;
const TICKS_PER_FRAME = Math.round(1 / FPS / DT); // 2
/** ?bitrate=1800000 for an email-sized file (≈ 8.5 MB). */
const BITRATE = Number(new URLSearchParams(location.search).get('bitrate')) || 2_600_000;
const FADE = 0.2; // seconds of fade through black at each cut

type Vec = { x: number; y: number }; // tiles

interface Caption {
  title: string;
  sub?: string;
}

interface Shot {
  name: string;
  seconds: number;
  /** Player start, in tiles, and start velocity in m/s. */
  start: Vec;
  velocity?: Vec;
  /** Held input, or a waypoint loop (tiles) for the autopilot. */
  hold?: InputState;
  route?: Vec[];
  camera: ViewMode | 'cinematic';
  /** Switch to this view part-way through (seconds into the shot). */
  switchTo?: { at: number; view: ViewMode };
  caption?: Caption;
  card?: 'title' | 'end';
  speedMeter?: boolean;
}

const LOOP: Vec[] = [
  { x: 27.2, y: 8.3 },
  { x: 27.5, y: 13.5 },
  { x: 18.2, y: 13.5 },
  { x: 18.2, y: 8.3 },
];

const SHOTS: Shot[] = [
  { name: 'title', seconds: 3.5, start: { x: 18.5, y: 8.5 }, route: LOOP, camera: 'cinematic', card: 'title' },
  {
    name: 'accelerate',
    seconds: 5,
    start: { x: 8.5, y: 2.5 },
    hold: { x: 1, y: 0 },
    camera: 'third',
    speedMeter: true,
    caption: { title: 'Arrow keys. That’s the whole controller.', sub: 'Slow to build, long to glide: momentum is everything.' },
  },
  {
    name: 'boost',
    seconds: 4.5,
    start: { x: 3.2, y: 6.78 },
    velocity: { x: 2.2, y: 0 },
    hold: { x: 1, y: 0 },
    camera: 'third',
    speedMeter: true,
    caption: { title: 'Boost pads: 3× top speed', sub: 'Launched along whatever line you hit them on.' },
  },
  {
    name: 'juke',
    seconds: 7,
    start: { x: 18.2, y: 8.3 },
    route: LOOP,
    camera: 'third',
    speedMeter: true,
    caption: { title: 'Bump. Bounce. Juke.', sub: 'Low-bounce collisions reward angles, not brakes.' },
  },
  {
    name: 'team tiles',
    seconds: 5,
    start: { x: 23.7, y: 23.5 },
    velocity: { x: 1, y: 0 },
    hold: { x: 1, y: 0 },
    camera: 'third',
    speedMeter: true,
    caption: { title: 'Home turf is faster', sub: 'Your team’s tiles: +48% acceleration, double the speed cap.' },
  },
  {
    name: 'maze',
    seconds: 3.5,
    start: { x: 3, y: 19.5 },
    velocity: { x: 2.2, y: 0 },
    hold: { x: 1, y: 0 },
    camera: 'third',
    caption: { title: 'Tight lines', sub: 'A ball is 0.95 tiles wide. It just fits a one-tile gap.' },
  },
  {
    name: 'views',
    seconds: 6,
    start: { x: 27.2, y: 8.3 },
    route: LOOP,
    camera: 'overhead',
    switchTo: { at: 3, view: 'third' },
    caption: { title: 'Wide overhead or close third person', sub: 'One key to switch. Up is always up.' },
  },
  { name: 'end', seconds: 3.5, start: { x: 18.5, y: 8.5 }, route: LOOP, camera: 'cinematic', card: 'end' },
];

declare global {
  interface Window {
    __trailer?: { done: boolean; error?: string; chunks?: string[]; size?: number; codec?: string; stills?: string[]; backend?: string };
  }
}

async function main(): Promise<void> {
  const status = document.getElementById('status')!;
  const say = (s: string) => {
    status.textContent = s;
    console.log(s);
  };
  window.__trailer = { done: false };

  // ---------- sim ----------
  const map = parseAsciiMap('Feel Lab', FEEL_LAB);
  const sim = new Sim(map);
  const player = sim.addBallAtTile('red', map.spawns[0]!);
  const dummies = map.dummySpawns.map((t) => sim.addBallAtTile('blue', t));
  const balls: Ball[] = [player, ...dummies];

  // ---------- renderer ----------
  const params = new URLSearchParams(location.search);
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: !params.has('webgpu') });
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.getElementById('stage')!.appendChild(renderer.domElement);
  const backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.background);
  const fog = new THREE.Fog(PALETTE.background, 1e4, 2e4);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight(0xc9d6ff, 0x1a1f2b, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const level = new LevelView(map, sim.boosts);
  scene.add(level.group);
  const views = new Map<number, BallView>();
  for (const b of balls) {
    const v = new BallView(b.team, b === player);
    views.set(b.id, v);
    scene.add(v.group);
  }
  const trail = new Trail();
  scene.add(trail.mesh);

  const camSettings: CameraSettings = {
    view: 'third',
    tpDistance: 12,
    tpPitch: 50,
    tpFov: 50,
    tpAim: 0,
    tpLookAhead: 0.4,
    projection: 'perspective',
    pitch: 68,
    fov: 30,
    viewTilesW: 32,
    viewTilesH: 20,
    centerFootprint: false,
  };
  const rig = new CameraRig(camSettings);
  rig.setAspect(W / H);
  const cine = new THREE.PerspectiveCamera(38, W / H, 0.1, 400);

  // ---------- composition + encoder ----------
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;

  const codec = (await canEncodeVideo('avc', { width: W, height: H, bitrate: BITRATE })) ? 'avc' : null;
  if (!codec) throw new Error('This browser cannot encode H.264 (avc) video.');
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const source = new CanvasSource(out, { codec, bitrate: BITRATE, keyFrameInterval: 2 });
  output.addVideoTrack(source, { frameRate: FPS });
  await output.start();

  // ---------- shot control ----------
  let routeIndex = 0;
  const startShot = (shot: Shot) => {
    const at = (v: Vec) => ({ x: v.x * TILE, y: v.y * TILE });
    const p = at(shot.start);
    sim.resetBall(player.id, p.x, p.y);
    if (shot.velocity) sim.setBallVelocity(player.id, shot.velocity.x, shot.velocity.y);
    dummies.forEach((d, i) => {
      const c = tileCenter(map.dummySpawns[i]!.col, map.dummySpawns[i]!.row);
      sim.resetBall(d.id, c.x, c.y);
    });
    for (const pad of sim.boosts) pad.cooldown = 0;
    player.grip = false;
    routeIndex = 0;
    for (const v of views.values()) v.resetMotion();
    camSettings.view = shot.camera === 'overhead' ? 'overhead' : 'third';
    rig.reset();
  };

  const inputs = new Map<number, InputState>();
  const playerInput = (shot: Shot): InputState => {
    if (shot.hold) return shot.hold;
    if (!shot.route) return { x: 0, y: 0 };
    const pos = player.body.getPosition();
    const vel = player.body.getLinearVelocity();
    let target = shot.route[routeIndex % shot.route.length]!;
    // Switch to the next waypoint early so the ball carries speed through corners.
    if (Math.hypot(pos.x / TILE - target.x, pos.y / TILE - target.y) < 2.2) {
      routeIndex++;
      target = shot.route[routeIndex % shot.route.length]!;
    }
    return { x: steer(pos.x, vel.x, target.x * TILE), y: steer(pos.y, vel.y, target.y * TILE) };
  };

  // Warm up shaders so the first frames aren't missing anything.
  startShot(SHOTS[0]!);
  rig.follow(player.body.getPosition().x * S, player.body.getPosition().y * S, 0, 0, 1 / FPS);
  await renderer.compileAsync(scene, rig.camera);
  for (let i = 0; i < 5; i++) renderer.render(scene, rig.camera);

  // ---------- render loop ----------
  const total = SHOTS.reduce((n, s) => n + Math.round(s.seconds * FPS), 0);
  const stills: string[] = [];
  let frame = 0;
  let clock = 0;
  const dt = 1 / FPS;

  for (const shot of SHOTS) {
    startShot(shot);
    const frames = Math.round(shot.seconds * FPS);
    for (let f = 0; f < frames; f++, frame++) {
      const t = f / FPS;
      clock += dt;
      if (shot.switchTo && t >= shot.switchTo.at) camSettings.view = shot.switchTo.view;

      for (let k = 0; k < TICKS_PER_FRAME; k++) {
        inputs.set(player.id, playerInput(shot));
        for (const e of sim.step(inputs)) {
          if (e.type === 'boost') level.flashPad(e.padIndex);
          else if (e.type === 'wallHit') views.get(e.ballId)?.impact(e.speed);
          else if (e.type === 'bump') {
            views.get(e.a)?.impact(e.speed);
            views.get(e.b)?.impact(e.speed);
          }
        }
      }

      for (const b of balls) {
        const p = b.body.getPosition();
        views.get(b.id)!.update(p.x * S, p.y * S, b.body.getAngle(), dt);
      }
      const pp = player.body.getPosition();
      const pv = player.body.getLinearVelocity();
      const speed = Math.hypot(pv.x, pv.y);
      if (speed > sim.feel.topSpeed * 1.15) trail.emit(pp.x * S, 0.45, pp.y * S);
      trail.update(dt);
      level.update(clock, dt, sim.boosts, sim.feel.boostCooldownTicks);

      let camera: THREE.Camera;
      if (shot.camera === 'cinematic') {
        const a = -0.5 + (shot.card === 'end' ? 0.6 : 0) + t * 0.09;
        const cx = map.width / 2;
        const cz = map.height / 2;
        cine.position.set(cx + Math.sin(a) * 30, 30, cz + Math.cos(a) * 30);
        cine.lookAt(cx, 0, cz + 1);
        camera = cine;
        fog.near = 1e4;
        fog.far = 2e4;
        sun.position.set(cx - 9, 30, cz + 12);
        sun.target.position.set(cx, 0, cz);
      } else {
        rig.follow(pp.x * S, pp.y * S, pv.x * S, pv.y * S, dt);
        [fog.near, fog.far] = rig.fog;
        sun.position.set(rig.aim.x - 9, 22, rig.aim.z + 12);
        sun.target.position.copy(rig.aim);
        camera = rig.camera;
      }

      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0, W, H);
      drawOverlay(ctx, shot, t, speed, sim.feel.topSpeed);

      await source.add(frame / FPS, 1 / FPS);
      if (f === Math.floor(frames * 0.55)) stills.push(out.toDataURL('image/jpeg', 0.8));
      if (frame % 15 === 0) say(`${backend}: frame ${frame}/${total} (${shot.name})`);
    }
  }

  say('finalizing…');
  await output.finalize();
  const bytes = new Uint8Array(output.target.buffer!);
  window.__trailer = { done: true, chunks: toBase64Chunks(bytes, 4 << 20), size: bytes.length, codec, stills, backend };
  say(`done: ${(bytes.length / 1e6).toFixed(1)} MB, ${total} frames, ${backend}  `);
  // A download link, so the trailer can be re-rendered from any browser.
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
  link.download = 'momentum-ctf-trailer.mp4';
  link.textContent = '⬇ Download MP4';
  link.style.color = '#ffc93c';
  status.appendChild(link);
}

/** Bang-bang autopilot on one axis: head for the target, brake in time. */
function steer(pos: number, vel: number, target: number): Axis {
  const desired = Math.max(-2.5, Math.min(2.5, (target - pos) * 3));
  const diff = desired - vel;
  if (Math.abs(diff) < 0.08) return 0;
  return diff > 0 ? 1 : -1;
}

// ---------- overlay ----------

const FONT = '"Segoe UI", system-ui, sans-serif';
const RED = '#e0483f';

function drawOverlay(ctx: CanvasRenderingContext2D, shot: Shot, t: number, speed: number, topSpeed: number): void {
  const fadeIn = Math.min(1, t / FADE);
  const fadeOut = Math.min(1, (shot.seconds - t) / FADE);
  const textIn = clamp01((t - 0.35) / 0.35) * clamp01((shot.seconds - 0.25 - t) / 0.3);

  if (shot.card) drawCard(ctx, shot.card, clamp01((t - 0.2) / 0.6) * (shot.card === 'end' ? 1 : clamp01((shot.seconds - t) / 0.5)));
  else {
    // Small watermark
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('MOMENTUM CTF  ·  prototype footage', 32, 42);
  }

  if (shot.caption) {
    ctx.save();
    ctx.globalAlpha = textIn;
    const x = 56;
    const y = H - 108;
    ctx.fillStyle = 'rgba(8,11,18,0.55)';
    const tw = Math.max(measure(ctx, shot.caption.title, `700 40px ${FONT}`), measure(ctx, shot.caption.sub ?? '', `400 22px ${FONT}`));
    ctx.fillRect(x - 24, y - 50, tw + 56, shot.caption.sub ? 104 : 70);
    ctx.fillStyle = RED;
    ctx.fillRect(x - 24, y - 50, 6, shot.caption.sub ? 104 : 70);
    ctx.font = `700 40px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(shot.caption.title, x, y);
    if (shot.caption.sub) {
      ctx.font = `400 22px ${FONT}`;
      ctx.fillStyle = '#cdd5e3';
      ctx.fillText(shot.caption.sub, x, y + 38);
    }
    ctx.restore();
  }

  if (shot.speedMeter) drawSpeed(ctx, speed, topSpeed);

  const black = 1 - Math.min(fadeIn, fadeOut);
  if (black > 0) {
    ctx.fillStyle = `rgba(0,0,0,${black})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawCard(ctx: CanvasRenderingContext2D, kind: 'title' | 'end', a: number): void {
  ctx.save();
  // Darken the scene behind the text.
  ctx.fillStyle = `rgba(6,9,15,${0.45 * a})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 92px ${FONT}`;
  ctx.fillText('MOMENTUM CTF', W / 2, H / 2 - 10);
  ctx.fillStyle = RED;
  ctx.fillRect(W / 2 - 160, H / 2 + 14, 320, 6);
  ctx.fillStyle = '#d8dee9';
  ctx.font = `400 28px ${FONT}`;
  if (kind === 'title') {
    ctx.fillText('Momentum-ball capture the flag, in 3D', W / 2, H / 2 + 64);
    ctx.font = `400 18px ${FONT}`;
    ctx.fillStyle = 'rgba(216,222,233,0.7)';
    ctx.fillText('Phase 1 prototype  ·  working title', W / 2, H / 2 + 100);
  } else {
    ctx.fillText('Phase 1: the feel.   Next: flags, tags and captures.', W / 2, H / 2 + 64);
    ctx.font = `400 18px ${FONT}`;
    ctx.fillStyle = 'rgba(216,222,233,0.7)';
    ctx.fillText('Prototype footage rendered from the game engine  ·  working title', W / 2, H / 2 + 100);
  }
  ctx.restore();
}

function drawSpeed(ctx: CanvasRenderingContext2D, speed: number, topSpeed: number): void {
  const x = W - 300;
  const y = H - 92;
  const w = 248;
  const max = 8;
  ctx.save();
  ctx.fillStyle = 'rgba(8,11,18,0.6)';
  ctx.fillRect(x - 16, y - 44, w + 32, 84);
  ctx.font = `600 14px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('SPEED', x, y - 20);
  ctx.font = `700 30px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(`${speed.toFixed(1)} m/s`, x + w, y - 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y + 4, w, 12);
  ctx.fillStyle = speed > topSpeed * 1.05 ? '#ffc93c' : RED;
  ctx.fillRect(x, y + 4, (Math.min(speed, max) / max) * w, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [v, label] of [[topSpeed, 'top'], [7.5, 'boost']] as const) {
    const tx = x + (v / max) * w;
    ctx.fillRect(tx - 1, y, 2, 20);
    ctx.font = `400 11px ${FONT}`;
    ctx.fillText(label, tx - 10, y + 32);
  }
  ctx.restore();
}

function measure(ctx: CanvasRenderingContext2D, text: string, font: string): number {
  ctx.font = font;
  return ctx.measureText(text).width;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function toBase64Chunks(bytes: Uint8Array, chunkSize: number): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const part = bytes.subarray(i, i + chunkSize);
    let bin = '';
    for (let j = 0; j < part.length; j += 0x8000) bin += String.fromCharCode(...part.subarray(j, j + 0x8000));
    chunks.push(btoa(bin));
  }
  return chunks;
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? (err.stack ?? err.message) : String(err);
  window.__trailer = { done: false, error: msg };
  document.getElementById('status')!.textContent = `failed: ${msg}`;
  console.error(err);
});
