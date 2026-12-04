/**
 * Feel Lab: Phase 1 prototype. Single player, offline, one fixed-step sim, 3D render.
 * The point is the movement feel: everything else here is a measuring instrument.
 */
import * as THREE from 'three/webgpu';
import { DT, Sim, parseAsciiMap, tileCenter, type Ball, type InputState, type SimEvent } from '@game/sim';
import { FEEL_LAB } from '@game/maps';
import { BallView } from './balls3d.ts';
import { CameraRig, type CameraSettings } from './cameraRig.ts';
import { Samples, SpeedGraph } from './hud.ts';
import { Keyboard } from './input.ts';
import { Trail } from './trail.ts';
import { buildTuning, type RenderSettings } from './tuning.ts';
import { LevelView, PALETTE, S } from './world3d.ts';

const TICK_MS = DT * 1000;
const MAX_STEPS_PER_FRAME = 5;

async function main(): Promise<void> {
  // ---------- simulation ----------
  const map = parseAsciiMap('Feel Lab', FEEL_LAB);
  const sim = new Sim(map);
  const player = sim.addBallAtTile('red', map.spawns[0]!);
  const dummies = map.dummySpawns.map((t) => sim.addBallAtTile('blue', t));
  const balls: Ball[] = [player, ...dummies];

  // ---------- renderer ----------
  const params = new URLSearchParams(location.search);
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: params.has('webgl') });
  await renderer.init();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.getElementById('app')!.appendChild(renderer.domElement);
  const backendName = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.background);
  // Fog only matters in the low third-person view, where you can see far across the map.
  const fog = new THREE.Fog(PALETTE.background, 1e4, 2e4);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight(0xc9d6ff, 0x1a1f2b, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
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

  // ---------- camera + settings ----------
  const camSettings: CameraSettings = {
    view: params.get('view') === 'overhead' ? 'overhead' : 'third',
    // Third person: close and low behind the ball, leaning toward where you're heading.
    tpDistance: 12,
    tpPitch: 50,
    tpFov: 50,
    tpAim: 0,
    tpLookAhead: 0.4,
    // Overhead: the wide view from before (≥ 32 × 20 tiles visible).
    projection: params.get('cam') === 'ortho' ? 'ortho' : 'perspective',
    pitch: 68,
    fov: 30,
    viewTilesW: 32,
    viewTilesH: 20,
    centerFootprint: false,
  };
  const renderSettings: RenderSettings = { interpolate: true, shadows: true, trails: true };
  const rig = new CameraRig(camSettings);
  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    rig.setAspect(window.innerWidth / window.innerHeight);
  };
  window.addEventListener('resize', resize);
  resize();

  const applyShadows = () => {
    sun.castShadow = renderSettings.shadows;
  };
  const gui = buildTuning(sim, camSettings, renderSettings, applyShadows);

  // ---------- input ----------
  const hud = document.getElementById('hud')!;
  const resetPlayer = () => {
    const c = tileCenter(map.spawns[0]!.col, map.spawns[0]!.row);
    sim.resetBall(player.id, c.x, c.y);
    views.get(player.id)!.resetMotion();
  };
  const resetDummies = () => {
    dummies.forEach((d, i) => {
      const t = map.dummySpawns[i]!;
      const c = tileCenter(t.col, t.row);
      sim.resetBall(d.id, c.x, c.y);
      views.get(d.id)!.resetMotion();
    });
  };
  const keyboard = new Keyboard(window, (code) => {
    switch (code) {
      case 'KeyR': resetPlayer(); break;
      case 'KeyB': resetDummies(); break;
      case 'KeyG': player.grip = !player.grip; break;
      case 'KeyV': camSettings.view = camSettings.view === 'third' ? 'overhead' : 'third'; break;
      case 'KeyC':
        // Projection A/B only exists for the overhead view, so C also switches to it.
        if (camSettings.view === 'overhead') {
          camSettings.projection = camSettings.projection === 'perspective' ? 'ortho' : 'perspective';
        } else {
          camSettings.view = 'overhead';
        }
        break;
      case 'KeyI': renderSettings.interpolate = !renderSettings.interpolate; break;
      case 'KeyH':
        hud.classList.toggle('hidden');
        gui.show(hud.classList.contains('hidden') ? false : true);
        break;
    }
  });

  // ---------- interpolation buffers: [x, y, angle] per ball, sim units ----------
  const prev = new Float64Array(balls.length * 3);
  const curr = new Float64Array(balls.length * 3);
  const capture = (into: Float64Array) => {
    balls.forEach((b, i) => {
      const p = b.body.getPosition();
      into[i * 3] = p.x;
      into[i * 3 + 1] = p.y;
      into[i * 3 + 2] = b.body.getAngle();
    });
  };
  capture(curr);
  prev.set(curr);

  // ---------- instruments ----------
  const graph = new SpeedGraph(document.getElementById('graph') as HTMLCanvasElement);
  const statsEl = document.getElementById('stats')!;
  const frameIntervals = new Samples(300);
  const cpuMs = new Samples(120);
  const inputLatency = new Samples(30);
  let latencyStart: number | null = null;
  let lastApplied: InputState = { x: 0, y: 0 };
  const inputs = new Map<number, InputState>();
  let statsTimer = 0;

  const onEvent = (e: SimEvent) => {
    if (e.type === 'boost') level.flashPad(e.padIndex);
    else if (e.type === 'wallHit') views.get(e.ballId)?.impact(e.speed);
    else if (e.type === 'bump') {
      views.get(e.a)?.impact(e.speed);
      views.get(e.b)?.impact(e.speed);
    }
  };

  // ---------- fixed-step loop ----------
  let acc = 0;
  let last = performance.now();
  let time = 0;

  renderer.setAnimationLoop((now: number) => {
    const cpuStart = performance.now();
    let elapsed = now - last;
    last = now;
    if (elapsed > 250) elapsed = 250; // tab was hidden; don't fast-forward
    frameIntervals.push(elapsed);
    acc += elapsed;
    const dt = elapsed / 1000;
    time += dt;

    let steps = 0;
    while (acc >= TICK_MS) {
      prev.set(curr);
      const input = keyboard.state();
      if (input.x !== lastApplied.x || input.y !== lastApplied.y) {
        latencyStart = keyboard.takePendingSince() ?? latencyStart;
        lastApplied = input;
      }
      inputs.set(player.id, input);
      for (const e of sim.step(inputs)) onEvent(e);
      capture(curr);
      const v = player.body.getLinearVelocity();
      graph.push(v.x, v.y);
      acc -= TICK_MS;
      if (++steps >= MAX_STEPS_PER_FRAME) {
        acc = 0;
        break;
      }
    }

    // Draw between the last two ticks (or at the newest one).
    const alpha = renderSettings.interpolate ? acc / TICK_MS : 1;
    let px = 0;
    let pz = 0;
    balls.forEach((b, i) => {
      const k = i * 3;
      const x = (prev[k]! + (curr[k]! - prev[k]!) * alpha) * S;
      const z = (prev[k + 1]! + (curr[k + 1]! - prev[k + 1]!) * alpha) * S;
      const a = prev[k + 2]! + (curr[k + 2]! - prev[k + 2]!) * alpha;
      views.get(b.id)!.update(x, z, a, dt);
      if (b === player) {
        px = x;
        pz = z;
      }
    });

    // Speed wisps above top speed (boosts).
    const pv = player.body.getLinearVelocity();
    if (renderSettings.trails && Math.hypot(pv.x, pv.y) > sim.feel.topSpeed * 1.15) trail.emit(px, 0.45, pz);
    trail.update(dt);

    rig.follow(px, pz, pv.x * S, pv.y * S, dt);
    [fog.near, fog.far] = rig.fog;
    // Centre the shadow map on what the camera is looking at, not just the ball.
    sun.position.set(rig.aim.x - 9, 22, rig.aim.z + 12);
    sun.target.position.copy(rig.aim);
    level.update(time, dt, sim.boosts, sim.feel.boostCooldownTicks);

    renderer.render(scene, rig.camera);

    if (latencyStart !== null && steps > 0) {
      inputLatency.push(performance.now() - latencyStart);
      latencyStart = null;
    }
    cpuMs.push(performance.now() - cpuStart);

    statsTimer += dt;
    if (statsTimer > 0.1) {
      statsTimer = 0;
      graph.draw(sim.feel.topSpeed);
      const speed = Math.hypot(pv.x, pv.y);
      const fps = 1000 / frameIntervals.mean();
      statsEl.textContent = [
        `${backendName}  ${fps.toFixed(0)} fps   frame p99 ${frameIntervals.percentile(0.99).toFixed(1)} ms`,
        `cpu/frame ${cpuMs.mean().toFixed(2)} ms (max ${cpuMs.max().toFixed(1)})`,
        `input→frame ${fmt(inputLatency.last())} ms  avg ${fmt(inputLatency.mean())}  max ${fmt(inputLatency.max())}`,
        ``,
        `speed ${speed.toFixed(2)} m/s  (${(speed * S).toFixed(1)} tiles/s)`,
        `vx ${pv.x.toFixed(2)}  vy ${pv.y.toFixed(2)}`,
        `team tile ${player.onTeamTile ? 'ON' : 'off'}   grip ${player.grip ? 'ON' : 'off'}`,
        `view ${rig.label}  interp ${renderSettings.interpolate ? 'on' : 'off'}  tick ${sim.tick}`,
      ].join('\n');
    }
  });
}

function fmt(v: number): string {
  return Number.isFinite(v) ? v.toFixed(1) : '–';
}

main().catch((err: unknown) => {
  const el = document.getElementById('error')!;
  el.hidden = false;
  el.textContent = `Feel Lab failed to start:\n\n${err instanceof Error ? (err.stack ?? err.message) : String(err)}`;
  console.error(err);
});
