import GUI from 'lil-gui';
import { DEFAULT_FEEL, type Sim } from '@game/sim';
import type { CameraSettings } from './cameraRig.ts';

export interface RenderSettings {
  interpolate: boolean;
  shadows: boolean;
  trails: boolean;
}

/**
 * Live tuning panel. Edits sim.feel directly; anything that touches fixtures is pushed
 * through sim.setFeel so existing contacts pick it up. "Copy feel JSON" exports the
 * values so a tuning session can become a reviewed change to feel.ts.
 */
export function buildTuning(
  sim: Sim,
  camera: CameraSettings,
  render: RenderSettings,
  onShadows: () => void,
  opts: { editFeel: boolean },
): GUI {
  const gui = new GUI({ title: opts.editFeel ? 'Feel Lab tuning' : 'Settings' });
  const push = () => sim.setFeel({});
  // Online, the server owns the feel: editing it locally would only cause mispredictions.
  if (opts.editFeel) addFeelControls(gui, sim, push);
  addViewControls(gui, camera, render, onShadows);
  return gui;
}

function addFeelControls(gui: GUI, sim: Sim, push: () => void): void {
  const move = gui.addFolder('Movement');
  move.add(sim.feel, 'accel', 0.005, 0.08, 0.001).name('accel (m/s per tick)');
  move.add(sim.feel, 'topSpeed', 1, 6, 0.05).name('top speed (m/s, per axis)');
  move.add(sim.feel, 'linearDamping', 0, 2, 0.01).name('damping (1/s)');
  move.add(sim.feel, 'capMode', ['stopAccel', 'hardClamp']).name('top-speed rule');
  move.add(sim.feel, 'gripAccelBonus', 0, 0.03, 0.001).name('Grip accel bonus');
  move.add(sim.feel, 'teamTileAccelBonus', 0, 0.05, 0.001).name('team tile accel bonus');
  move.add(sim.feel, 'teamTileTopSpeed', 2, 8, 0.1).name('team tile top speed');
  move.add(sim.feel, 'boostSpeed', 3, 12, 0.1).name('boost speed (m/s)');

  const col = gui.addFolder('Collisions');
  col.add(sim.feel, 'ballRestitution', 0, 1, 0.01).name('ball bounce').onChange(push);
  col.add(sim.feel, 'ballFriction', 0, 1, 0.01).name('ball friction').onChange(push);
  col.add(sim.feel, 'wallRestitution', 0, 1, 0.01).name('wall bounce').onChange(push);
  col.add(sim.feel, 'wallFriction', 0, 1, 0.01).name('wall friction').onChange(push);
  col.add(sim.feel, 'angularDamping', 0, 3, 0.01).name('spin damping');
  col.close();

  gui.add(
    {
      reset: () => {
        sim.setFeel({ ...DEFAULT_FEEL });
        gui.controllersRecursive().forEach((c) => c.updateDisplay());
      },
    },
    'reset',
  ).name('↺ Reset feel to spec');
  gui.add(
    { copy: () => void navigator.clipboard?.writeText(JSON.stringify(sim.feel, null, 2)) },
    'copy',
  ).name('⧉ Copy feel JSON');
}

function addViewControls(gui: GUI, camera: CameraSettings, render: RenderSettings, onShadows: () => void): void {
  const cam = gui.addFolder('Camera');
  cam.add(camera, 'view', { 'Third person (V)': 'third', 'Overhead (V)': 'overhead' }).name('view').listen();

  const tp = cam.addFolder('Third person');
  tp.add(camera, 'tpDistance', 5, 30, 0.5).name('distance (tiles)');
  tp.add(camera, 'tpPitch', 20, 85, 1).name('pitch (°)');
  tp.add(camera, 'tpFov', 30, 80, 1).name('FOV (°)');
  tp.add(camera, 'tpAim', -4, 6, 0.25).name('aim north of ball (tiles)');
  tp.add(camera, 'tpLookAhead', 0, 1, 0.05).name('look-ahead (s)');

  const oh = cam.addFolder('Overhead (A/B)');
  oh.add(camera, 'projection', ['perspective', 'ortho']).name('projection').listen();
  oh.add(camera, 'pitch', 30, 90, 1).name('pitch (°)');
  oh.add(camera, 'fov', 10, 70, 1).name('FOV (°, persp)');
  oh.add(camera, 'centerFootprint').name('centre ground view');
  oh.add(camera, 'viewTilesW', 16, 60, 1).name('min view width (tiles)');
  oh.add(camera, 'viewTilesH', 10, 40, 1).name('min view height (tiles)');
  oh.close();

  const ren = gui.addFolder('Render');
  ren.add(render, 'interpolate').name('interpolate ticks').listen();
  ren.add(render, 'shadows').onChange(onShadows);
  ren.add(render, 'trails').name('speed trails');
  ren.close();
}
