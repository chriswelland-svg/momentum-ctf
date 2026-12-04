/**
 * Game client. Two modes share one fixed-step loop and renderer:
 *  - Practice (offline): the sim runs locally with practice balls. Default in `npm run dev`.
 *  - Online: connects to the game server; your ball is predicted locally and corrected
 *    from server snapshots. Default when served by the game server; ?online / ?offline override.
 */
import * as THREE from 'three/webgpu';
import { DT, Sim, parseAsciiMap, tileCenter, type Ball, type InputState, type SimEvent } from '@game/sim';
import { FEEL_LAB } from '@game/maps';
import { BallView } from './balls3d.ts';
import { CameraRig, type CameraSettings } from './cameraRig.ts';
import { Samples, SpeedGraph } from './hud.ts';
import { Keyboard } from './input.ts';
import { serverUrl } from './net.ts';
import { OnlineSession } from './online.ts';
import { Trail } from './trail.ts';
import { buildTuning, type RenderSettings } from './tuning.ts';
import { LevelView, PALETTE, S } from './world3d.ts';

const TICK_MS = DT * 1000;
const MAX_STEPS_PER_FRAME = 5;
/** Visual error smoothing: corrections fade over this time constant, s. */
const SMOOTHING_TAU = 0.1;
/** Corrections larger than this (m, one tile) snap instead of sliding. */
const SNAP_DISTANCE = 0.4;

/** Per-ball render state: last two ticks for interpolation plus a smoothing offset (metres). */
interface RenderState {
  px: number;
  py: number;
  pa: number;
  cx: number;
  cy: number;
  ca: number;
  ox: number;
  oy: number;
}

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const online = params.has('online') || (!import.meta.env.DEV && !params.has('offline'));

  // ---------- simulation ----------
  const map = parseAsciiMap('Feel Lab', FEEL_LAB);
  const sim = new Sim(map);
  const spawn = tileCenter(map.spawns[0]!.col, map.spawns[0]!.row);
  let session: OnlineSession | null = null;
  let localPlayer: Ball | null = null;
  const dummies: Ball[] = [];
  if (online) {
    session = new OnlineSession(sim, serverUrl(params), playerName(params));
  } else {
    localPlayer = sim.addBall('red', spawn.x, spawn.y);
    for (const t of map.dummySpawns) dummies.push(sim.addBallAtTile('blue', t));
  }
  const myId = (): number | null => (session ? session.myId : (localPlayer?.id ?? null));

  // ---------- renderer ----------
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
  const trail = new Trail();
  scene.add(trail.mesh);

  // Ball views appear and disappear with the sim's balls (players join and leave online).
  const views = new Map<number, BallView>();
  const states = new Map<number, RenderState>();
  const syncViews = () => {
    for (const b of sim.balls) {
      if (views.has(b.id)) continue;
      const v = new BallView(b.team, b.id === myId());
      views.set(b.id, v);
      scene.add(v.group);
      const p = b.body.getPosition();
      const a = b.body.getAngle();
      states.set(b.id, { px: p.x, py: p.y, pa: a, cx: p.x, cy: p.y, ca: a, ox: 0, oy: 0 });
    }
    for (const [id, v] of views) {
      if (sim.getBall(id)) continue;
      v.dispose();
      views.delete(id);
      states.delete(id);
    }
  };
  syncViews();

  // ---------- camera + settings ----------
  const camSettings: CameraSettings = {
    view: params.get('view') === 'overhead' ? 'overhead' : 'third',
    tpDistance: 12,
    tpPitch: 50,
    tpFov: 50,
    tpAim: 0,
    tpLookAhead: 0.4,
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

  const gui = buildTuning(sim, camSettings, renderSettings, () => (sun.castShadow = renderSettings.shadows), {
    editFeel: !online,
  });

  // ---------- input ----------
  const hud = document.getElementById('hud')!;
  const banner = document.getElementById('banner')!;
  if (online) {
    document.getElementById('help')!.textContent = [
      'Arrows / WASD  move',
      'R  respawn',
      'V  view: third person ↔ overhead',
      'C  overhead: perspective ↔ ortho',
      'H  hide/show HUD',
    ].join('\n');
  }
  const keyboard = new Keyboard(window, (code) => {
    switch (code) {
      case 'KeyR':
        if (session) session.net.send({ t: 'reset' });
        else if (localPlayer) {
          sim.resetBall(localPlayer.id, spawn.x, spawn.y);
          snapRender(localPlayer.id);
        }
        break;
      case 'KeyB':
        if (!session) {
          dummies.forEach((d, i) => {
            const c = tileCenter(map.dummySpawns[i]!.col, map.dummySpawns[i]!.row);
            sim.resetBall(d.id, c.x, c.y);
            snapRender(d.id);
          });
        }
        break;
      case 'KeyG':
        if (localPlayer) localPlayer.grip = !localPlayer.grip;
        break;
      case 'KeyV':
        camSettings.view = camSettings.view === 'third' ? 'overhead' : 'third';
        break;
      case 'KeyC':
        if (camSettings.view === 'overhead') {
          camSettings.projection = camSettings.projection === 'perspective' ? 'ortho' : 'perspective';
        } else camSettings.view = 'overhead';
        break;
      case 'KeyI':
        renderSettings.interpolate = !renderSettings.interpolate;
        break;
      case 'KeyH':
        hud.classList.toggle('hidden');
        gui.show(!hud.classList.contains('hidden'));
        break;
    }
  });

  /** Jump a ball's drawing straight to its sim position (after a teleport). */
  function snapRender(id: number): void {
    const b = sim.getBall(id);
    const rs = states.get(id);
    if (!b || !rs) return;
    const p = b.body.getPosition();
    Object.assign(rs, { px: p.x, py: p.y, cx: p.x, cy: p.y, ox: 0, oy: 0 });
    views.get(id)?.resetMotion();
  }

  const captureCurrent = (shiftPrev: boolean) => {
    for (const b of sim.balls) {
      const rs = states.get(b.id);
      if (!rs) continue;
      if (shiftPrev) {
        rs.px = rs.cx;
        rs.py = rs.cy;
        rs.pa = rs.ca;
      }
      const p = b.body.getPosition();
      rs.cx = p.x;
      rs.cy = p.y;
      rs.ca = b.body.getAngle();
    }
  };

  // ---------- instruments ----------
  const graph = new SpeedGraph(document.getElementById('graph') as HTMLCanvasElement);
  const statsEl = document.getElementById('stats')!;
  const frameIntervals = new Samples(300);
  const cpuMs = new Samples(120);
  const inputLatency = new Samples(30);
  let latencyStart: number | null = null;
  let lastApplied: InputState = { x: 0, y: 0 };
  const localInputs = new Map<number, InputState>();
  let statsTimer = 0;
  let netWindow = 0;
  let netRates = { snapshots: 0, corrections: 0, kbps: 0 };
  let lastBytes = 0;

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

    // Online: fold in the newest server snapshot before predicting further.
    if (session) {
      const corrections = session.applyLatestSnapshot();
      syncViews();
      for (const c of corrections) {
        const rs = states.get(c.id);
        if (!rs) continue;
        // Move the tick history with the correction and hide the jump in the offset.
        rs.px += c.dx;
        rs.py += c.dy;
        rs.cx += c.dx;
        rs.cy += c.dy;
        rs.ox -= c.dx;
        rs.oy -= c.dy;
        if (Math.hypot(rs.ox, rs.oy) > SNAP_DISTANCE) {
          rs.ox = 0;
          rs.oy = 0;
          views.get(c.id)?.resetMotion();
        }
      }
      captureCurrent(false);
    }

    let steps = 0;
    while (acc >= TICK_MS) {
      const input = keyboard.state();
      if (input.x !== lastApplied.x || input.y !== lastApplied.y) {
        latencyStart = keyboard.takePendingSince() ?? latencyStart;
        lastApplied = input;
      }
      let events: SimEvent[];
      if (session) events = session.step(input);
      else {
        localInputs.set(localPlayer!.id, input);
        events = sim.step(localInputs);
      }
      for (const e of events) onEvent(e);
      captureCurrent(true);
      const me = myId() !== null ? sim.getBall(myId()!) : undefined;
      if (me) {
        const v = me.body.getLinearVelocity();
        graph.push(v.x, v.y);
      }
      acc -= TICK_MS;
      if (++steps >= MAX_STEPS_PER_FRAME) {
        acc = 0;
        break;
      }
    }

    // Draw between the last two ticks, plus any correction still being smoothed out.
    const alpha = renderSettings.interpolate ? acc / TICK_MS : 1;
    const decay = Math.exp(-dt / SMOOTHING_TAU);
    let px = spawn.x * S;
    let pz = spawn.y * S;
    for (const b of sim.balls) {
      const rs = states.get(b.id);
      const view = views.get(b.id);
      if (!rs || !view) continue;
      rs.ox *= decay;
      rs.oy *= decay;
      const x = (rs.px + (rs.cx - rs.px) * alpha + rs.ox) * S;
      const z = (rs.py + (rs.cy - rs.py) * alpha + rs.oy) * S;
      const a = rs.pa + (rs.ca - rs.pa) * alpha;
      view.update(x, z, a, dt);
      if (b.id === myId()) {
        px = x;
        pz = z;
      }
    }

    const me = myId() !== null ? sim.getBall(myId()!) : undefined;
    const pv = me ? me.body.getLinearVelocity() : { x: 0, y: 0 };
    if (renderSettings.trails && Math.hypot(pv.x, pv.y) > sim.feel.topSpeed * 1.15) trail.emit(px, 0.45, pz);
    trail.update(dt);

    rig.follow(px, pz, pv.x * S, pv.y * S, dt);
    [fog.near, fog.far] = rig.fog;
    sun.position.set(rig.aim.x - 9, 22, rig.aim.z + 12);
    sun.target.position.copy(rig.aim);
    level.update(time, dt, sim.boosts, sim.feel.boostCooldownTicks);

    renderer.render(scene, rig.camera);

    if (latencyStart !== null && steps > 0) {
      inputLatency.push(performance.now() - latencyStart);
      latencyStart = null;
    }
    cpuMs.push(performance.now() - cpuStart);

    // Banner for connection state.
    const status = session?.status ?? '';
    banner.hidden = !status;
    if (status) banner.textContent = status;

    netWindow += dt;
    if (session && netWindow >= 1) {
      netRates = {
        snapshots: session.snapshotsInWindow / netWindow,
        corrections: session.correctionsInWindow / netWindow,
        kbps: (session.net.bytesIn - lastBytes) / 1024 / netWindow,
      };
      lastBytes = session.net.bytesIn;
      session.snapshotsInWindow = 0;
      session.correctionsInWindow = 0;
      netWindow = 0;
    }

    statsTimer += dt;
    if (statsTimer > 0.1) {
      statsTimer = 0;
      graph.draw(sim.feel.topSpeed);
      const speed = Math.hypot(pv.x, pv.y);
      const fps = 1000 / frameIntervals.mean();
      const lines = [
        `${backendName}  ${fps.toFixed(0)} fps   frame p99 ${frameIntervals.percentile(0.99).toFixed(1)} ms`,
        `cpu/frame ${cpuMs.mean().toFixed(2)} ms (max ${cpuMs.max().toFixed(1)})`,
        `input→frame ${fmt(inputLatency.last())} ms  avg ${fmt(inputLatency.mean())}  max ${fmt(inputLatency.max())}`,
        ``,
        `speed ${speed.toFixed(2)} m/s  (${(speed * S).toFixed(1)} tiles/s)`,
      ];
      if (session) {
        lines.push(
          ``,
          `ONLINE  ${session.roster.length} player${session.roster.length === 1 ? '' : 's'}  ping ${fmt(session.net.rtt)} ms`,
          `snapshots ${netRates.snapshots.toFixed(0)}/s  down ${netRates.kbps.toFixed(1)} KB/s  unacked ${session.unacked}`,
          `corrections ${netRates.corrections.toFixed(1)}/s  avg ${fmt(session.correctionSizes.mean(), 3)} tiles`,
          ...session.roster.map((p) => `${p.id === session!.myId ? '▶' : ' '} ${p.team === 'red' ? '●' : '○'} ${p.name} (${p.team})`),
        );
      } else {
        const lp = localPlayer!;
        lines.push(`team tile ${lp.onTeamTile ? 'ON' : 'off'}   grip ${lp.grip ? 'ON' : 'off'}   PRACTICE (offline)`);
      }
      lines.push(`view ${rig.label}  interp ${renderSettings.interpolate ? 'on' : 'off'}`);
      statsEl.textContent = lines.join('\n');
    }
  });
}

function playerName(params: URLSearchParams): string {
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

function fmt(v: number, digits = 1): string {
  return Number.isFinite(v) ? v.toFixed(digits) : '–';
}

main().catch((err: unknown) => {
  const el = document.getElementById('error')!;
  el.hidden = false;
  el.textContent = `The game failed to start:\n\n${err instanceof Error ? (err.stack ?? err.message) : String(err)}`;
  console.error(err);
});
