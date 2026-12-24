import * as THREE from 'three/webgpu';

/** 'third' = close, low third-person view. 'overhead' = the original-style wide view. */
export type ViewMode = 'third' | 'overhead';
export type Projection = 'perspective' | 'ortho';

export interface CameraSettings {
  view: ViewMode;

  // ----- Third person: close and low, but still fixed orientation (up is always north) -----
  /** Distance from the aim point to the camera, tiles. */
  tpDistance: number;
  /** Angle below the horizon, degrees. Lower = more behind-the-ball. */
  tpPitch: number;
  /** Vertical field of view, degrees. */
  tpFov: number;
  /** Aim this many tiles north (+) or south (−) of the ball. */
  tpAim: number;
  /** Velocity look-ahead, seconds: the view leans toward where you're heading. 0 = locked. */
  tpLookAhead: number;

  // ----- Overhead: the wide, fair view (≥ viewTilesW × viewTilesH visible) -----
  projection: Projection;
  /** Angle below the horizon, degrees. 90 = straight down. */
  pitch: number;
  /** Vertical field of view for perspective, degrees. */
  fov: number;
  /** Minimum ground area every player sees, in tiles (the original showed 32 × 20). */
  viewTilesW: number;
  viewTilesH: number;
  /** Perspective only: shift the view so the ground footprint, not the ball, is centred. */
  centerFootprint: boolean;
}

export const DEFAULT_CAMERA: Readonly<CameraSettings> = {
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

const DEG = Math.PI / 180;
const BLEND_SECONDS = 0.35;
const MAX_LOOK_AHEAD_TILES = 5;
const LOOK_AHEAD_SMOOTHING = 0.25; // seconds

interface Pose {
  pos: THREE.Vector3;
  aim: THREE.Vector3;
  fov: number;
}

/**
 * Follow camera with two views (IMPLEMENTATION_PLAN.md §6.1). Neither view ever rotates,
 * so the arrow keys always mean the same screen direction. Switching views blends the
 * camera over ~0.35 s; the ball itself is never delayed.
 */
export class CameraRig {
  readonly perspective = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  readonly ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  /** Ground point the camera is looking at (for shadows). */
  readonly aim = new THREE.Vector3();

  private aspect = 1;
  private readonly lookAhead = new THREE.Vector2();
  private readonly current: Pose = { pos: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 30 };
  private readonly target: Pose = { pos: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 30 };
  private readonly from: Pose = { pos: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 30 };
  private blend = 1;
  private lastKey = '';
  private wasPerspective = true;
  private readonly back = new THREE.Vector3();

  constructor(readonly settings: CameraSettings) {
    // "Up" in world space is north (−z); works for every pitch including straight down.
    this.perspective.up.set(0, 0, -1);
    this.ortho.up.set(0, 0, -1);
  }

  get usesOrtho(): boolean {
    return this.settings.view === 'overhead' && this.settings.projection === 'ortho';
  }

  get camera(): THREE.Camera {
    return this.usesOrtho ? this.ortho : this.perspective;
  }

  get label(): string {
    return this.settings.view === 'third' ? 'third person' : `overhead (${this.settings.projection})`;
  }

  /** Fog range for the current view: only the low view looks far enough to need it. */
  get fog(): [near: number, far: number] {
    if (this.settings.view !== 'third') return [1e4, 2e4];
    const d = this.settings.tpDistance;
    return [d * 1.6, d * 3.6];
  }

  setAspect(aspect: number): void {
    this.aspect = aspect;
  }

  /** Forget look-ahead and blending, e.g. after a teleport or a hard cut. */
  reset(): void {
    this.lookAhead.set(0, 0);
    this.lastKey = '';
  }

  /**
   * Call every frame with the ball's rendered ground position and its velocity
   * (both in render units) and the frame time.
   */
  follow(x: number, z: number, vx: number, vz: number, dt: number): void {
    const s = this.settings;
    const key = `${s.view}/${s.projection}`;
    if (key !== this.lastKey) {
      // Blend between perspective views; a projection change has to cut.
      const nowPerspective = !this.usesOrtho;
      if (this.lastKey && this.wasPerspective && nowPerspective) {
        this.from.pos.copy(this.current.pos);
        this.from.aim.copy(this.current.aim);
        this.from.fov = this.current.fov;
        this.blend = 0;
      } else {
        this.blend = 1;
      }
      this.lastKey = key;
      this.wasPerspective = nowPerspective;
    }

    // Velocity look-ahead (third person only), eased so the framing never jerks.
    let lx = 0;
    let lz = 0;
    if (s.view === 'third' && s.tpLookAhead > 0) {
      lx = vx * s.tpLookAhead;
      lz = vz * s.tpLookAhead;
      const len = Math.hypot(lx, lz);
      if (len > MAX_LOOK_AHEAD_TILES) {
        lx *= MAX_LOOK_AHEAD_TILES / len;
        lz *= MAX_LOOK_AHEAD_TILES / len;
      }
    }
    const k = 1 - Math.exp(-dt / LOOK_AHEAD_SMOOTHING);
    this.lookAhead.x += (lx - this.lookAhead.x) * k;
    this.lookAhead.y += (lz - this.lookAhead.y) * k;

    if (this.usesOrtho) {
      this.followOrtho(x, z);
      this.aim.set(x, 0, z);
      return;
    }

    if (s.view === 'third') this.thirdPersonPose(x + this.lookAhead.x, z + this.lookAhead.y);
    else this.overheadPose(x, z);

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / BLEND_SECONDS);
      const e = this.blend * this.blend * (3 - 2 * this.blend); // smoothstep
      this.current.pos.lerpVectors(this.from.pos, this.target.pos, e);
      this.current.aim.lerpVectors(this.from.aim, this.target.aim, e);
      this.current.fov = this.from.fov + (this.target.fov - this.from.fov) * e;
    } else {
      this.current.pos.copy(this.target.pos);
      this.current.aim.copy(this.target.aim);
      this.current.fov = this.target.fov;
    }

    const cam = this.perspective;
    cam.fov = this.current.fov;
    cam.aspect = this.aspect;
    cam.position.copy(this.current.pos);
    cam.lookAt(this.current.aim);
    cam.updateProjectionMatrix();
    this.aim.copy(this.current.aim);
  }

  private backVector(pitchDeg: number): THREE.Vector3 {
    const p = THREE.MathUtils.clamp(pitchDeg, 15, 90) * DEG;
    return this.back.set(0, Math.sin(p), Math.cos(p)); // from aim point back up to the camera
  }

  private thirdPersonPose(x: number, z: number): void {
    const s = this.settings;
    this.target.aim.set(x, 0, z - s.tpAim);
    this.target.pos.copy(this.target.aim).addScaledVector(this.backVector(s.tpPitch), s.tpDistance);
    this.target.fov = s.tpFov;
  }

  private overheadPose(x: number, z: number): void {
    const s = this.settings;
    const pitch = THREE.MathUtils.clamp(s.pitch, 20, 90) * DEG;
    const half = (THREE.MathUtils.clamp(s.fov, 5, 90) * DEG) / 2;
    const near = Math.min(pitch + half, Math.PI / 2 - 1e-4);
    const far = Math.max(pitch - half, 2 * DEG);
    // Ground depth visible per unit of camera distance, and width at the target line.
    const depthPerDist = Math.sin(pitch) * (1 / Math.tan(far) - 1 / Math.tan(near));
    const widthPerDist = 2 * Math.tan(half) * this.aspect;
    const dist = Math.max(s.viewTilesH / depthPerDist, s.viewTilesW / widthPerDist);

    let tz = z;
    if (s.centerFootprint) {
      const h = dist * Math.sin(pitch);
      const footprintCenter = (h / Math.tan(near) + h / Math.tan(far)) / 2;
      tz = z + (footprintCenter - h / Math.tan(pitch));
    }
    this.target.aim.set(x, 0, tz);
    this.target.pos.copy(this.target.aim).addScaledVector(this.backVector(s.pitch), dist);
    this.target.fov = s.fov;
  }

  private followOrtho(x: number, z: number): void {
    const s = this.settings;
    const pitch = THREE.MathUtils.clamp(s.pitch, 20, 90) * DEG;
    const viewH = Math.max(s.viewTilesH * Math.sin(pitch), s.viewTilesW / this.aspect);
    const viewW = viewH * this.aspect;
    this.ortho.left = -viewW / 2;
    this.ortho.right = viewW / 2;
    this.ortho.top = viewH / 2;
    this.ortho.bottom = -viewH / 2;
    this.ortho.position.set(x, 0, z).addScaledVector(this.backVector(s.pitch), 120);
    this.ortho.lookAt(x, 0, z);
    this.ortho.updateProjectionMatrix();
  }
}
