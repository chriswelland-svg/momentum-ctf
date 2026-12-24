import * as THREE from 'three/webgpu';
import { BALL_RADIUS, type Team } from '@game/sim';
import { PALETTE, S, litMaterial, type LitMaterial } from './world3d.ts';

const R = BALL_RADIUS * S; // 0.475 tiles

/**
 * A ball: a sphere whose rolling is derived from how far it moved (axis = up × motion,
 * angle = distance / radius), plus the physics spin as yaw. The markings exist so the
 * roll is visible. Impacts squash it briefly; the simulated radius never changes.
 */
export class BallView {
  readonly group = new THREE.Group();
  private readonly sphere: THREE.Mesh;
  private readonly marker: THREE.Mesh | null;
  private readonly q = new THREE.Quaternion();
  private readonly dq = new THREE.Quaternion();
  private readonly axis = new THREE.Vector3();
  private lastX = NaN;
  private lastZ = NaN;
  private lastAngle = 0;
  private squash = 0;

  constructor(team: Team, isPlayer: boolean) {
    const color = team === 'red' ? PALETTE.red : team === 'blue' ? PALETTE.blue : PALETTE.neutral;
    this.sphere = new THREE.Mesh(
      new THREE.SphereGeometry(R, 40, 24),
      litMaterial({ map: ballTexture(color), roughness: 0.35, metalness: 0.05 }),
    );
    this.sphere.castShadow = true;
    this.group.add(this.sphere);

    if (isPlayer) {
      this.marker = new THREE.Mesh(
        new THREE.RingGeometry(R + 0.08, R + 0.16, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
      );
      this.marker.position.y = 0.01;
      this.group.add(this.marker);
    } else {
      this.marker = null;
    }
  }

  /** x, z in render units; angle = sim body angle (radians). */
  update(x: number, z: number, angle: number, dt: number): void {
    if (!Number.isNaN(this.lastX)) {
      const dx = x - this.lastX;
      const dz = z - this.lastZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0 && dist < 2) {
        // Rolling without slipping on the floor.
        this.axis.set(dz, 0, -dx).divideScalar(dist);
        this.dq.setFromAxisAngle(this.axis, dist / R);
        this.q.premultiply(this.dq);
      }
      // Physics spin about the vertical axis (sim +x→+y is render +x→+z, i.e. about −Y).
      const dA = angle - this.lastAngle;
      if (dA !== 0 && Math.abs(dA) < 1) {
        this.axis.set(0, 1, 0);
        this.dq.setFromAxisAngle(this.axis, -dA);
        this.q.premultiply(this.dq);
      }
    }
    this.lastX = x;
    this.lastZ = z;
    this.lastAngle = angle;

    this.squash = Math.max(0, this.squash - dt * 1.6);
    const s = this.squash;
    this.sphere.quaternion.copy(this.q);
    this.sphere.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    this.sphere.position.y = R * (1 - s);
    this.group.position.set(x, 0, z);
  }

  /** Brief squash on impact; strength from closing speed (m/s). */
  impact(speed: number): void {
    if (speed < 0.8) return;
    this.squash = Math.max(this.squash, Math.min(0.16, speed * 0.035));
  }

  /** Forget the last position (after a teleport) so it doesn't spin wildly. */
  resetMotion(): void {
    this.lastX = NaN;
  }

  /** Show the ring only in its own player's picture. */
  showMarker(on: boolean): void {
    if (this.marker) this.marker.visible = on;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const m = o.material as LitMaterial;
        m.map?.dispose();
        m.dispose();
      }
    });
  }
}

/** Team colour with three darker great circles (two meridians + equator) to show rolling. */
function ballTexture(color: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const base = new THREE.Color(color);
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, w, h);
  const dark = base.clone().multiplyScalar(0.55);
  g.fillStyle = `#${dark.getHexString()}`;
  const band = 12;
  g.fillRect(0, h / 2 - band / 2, w, band); // equator
  g.fillRect(w * 0.25 - band / 2, 0, band, h); // meridian
  g.fillRect(w * 0.75 - band / 2, 0, band, h); // opposite meridian
  // A light spot so spin reads even head-on.
  const light = base.clone().lerp(new THREE.Color(0xffffff), 0.55);
  g.fillStyle = `#${light.getHexString()}`;
  g.beginPath();
  g.arc(w * 0.5, h * 0.3, 14, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
