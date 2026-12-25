import * as THREE from 'three/webgpu';
import { SPIKE_RADIUS, tileCenter, type MapData, type Team } from '@game/sim';
import { PALETTE, S, litMaterial } from './world3d.ts';

const COLOR: Record<Team, number> = { red: PALETTE.red, blue: PALETTE.blue, neutral: 0xffe08a };
/** Height of a ball's top, where a carried flag stands, tiles. */
const BALL_TOP = 0.9;
const POLE = 1.5;

/** Spikes and flag stands: the parts of a match map that never move. */
export function buildFixtures(map: MapData): THREE.Group {
  const group = new THREE.Group();
  if (map.spikes.length > 0) {
    const r = SPIKE_RADIUS * S;
    const metal = litMaterial({ color: 0xc9ccd6, roughness: 0.35, metalness: 0.4 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    for (const s of map.spikes) {
      const { x, y } = tileCenter(s.col, s.row);
      const spike = new THREE.Group();
      spike.position.set(x * S, 0, y * S);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r + 0.04, r + 0.12, 32).rotateX(-Math.PI / 2), glow);
      ring.position.y = 0.012;
      spike.add(ring);
      for (let i = 0; i < 7; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, i === 0 ? 0.8 : 0.5, 6), metal);
        if (i > 0) {
          const a = (i * Math.PI) / 3;
          cone.position.set(Math.cos(a) * r * 0.62, 0.2, Math.sin(a) * r * 0.62);
          cone.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
        } else cone.position.y = 0.4;
        cone.castShadow = true;
        spike.add(cone);
      }
      group.add(spike);
    }
  }
  for (const team of ['red', 'blue', 'neutral'] as const) {
    const at = map.flags[team];
    if (!at) continue;
    const { x, y } = tileCenter(at.col, at.row);
    const stand = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.72, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: COLOR[team], transparent: true, opacity: 0.8 }),
    );
    stand.position.set(x * S, 0.014, y * S);
    group.add(stand);
  }
  return group;
}

/** A flag on a pole. Its cloth waves; carried flags ride on top of the ball. */
export class FlagView3D {
  readonly group = new THREE.Group();
  private readonly cloth: THREE.Mesh;

  constructor(team: Team) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, POLE, 8),
      litMaterial({ color: 0xe8ebf2, roughness: 0.5 }),
    );
    pole.position.y = POLE / 2;
    pole.castShadow = true;
    const shape = new THREE.Shape([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.95, -0.27), new THREE.Vector2(0, -0.6),
    ]);
    this.cloth = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({ color: COLOR[team], side: THREE.DoubleSide }),
    );
    this.cloth.position.y = POLE;
    this.cloth.castShadow = true;
    this.group.add(pole, this.cloth);
  }

  update(x: number, z: number, carried: boolean, time: number): void {
    this.group.position.set(x, carried ? BALL_TOP : 0, z);
    this.group.scale.setScalar(carried ? 0.8 : 1);
    this.cloth.rotation.y = Math.sin(time * 4) * 0.25;
  }
}

const PIECES = 96;
const PIECES_PER_POP = 24;
const BURST_LIFE = 0.7;

/** Shards that fly out where a ball popped. */
export class Bursts {
  readonly mesh: THREE.InstancedMesh;
  private readonly pieces = Array.from({ length: PIECES }, () => ({
    at: new THREE.Vector3(), v: new THREE.Vector3(), age: BURST_LIFE,
  }));
  private next = 0;
  private readonly m = new THREE.Matrix4();

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial(), PIECES);
    this.mesh.frustumCulled = false;
    const nothing = this.m.makeScale(0, 0, 0);
    for (let i = 0; i < PIECES; i++) {
      this.mesh.setMatrixAt(i, nothing);
      this.mesh.setColorAt(i, new THREE.Color(0xffffff));
    }
  }

  pop(x: number, z: number, team: Team): void {
    const color = new THREE.Color(COLOR[team]);
    for (let k = 0; k < PIECES_PER_POP; k++) {
      const i = this.next;
      this.next = (this.next + 1) % PIECES;
      const p = this.pieces[i]!;
      const a = Math.random() * Math.PI * 2;
      const out = 2 + Math.random() * 5;
      p.at.set(x, 0.5, z);
      p.v.set(Math.cos(a) * out, 2 + Math.random() * 4, Math.sin(a) * out);
      p.age = 0;
      this.mesh.setColorAt(i, color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number): void {
    let moving = false;
    for (let i = 0; i < PIECES; i++) {
      const p = this.pieces[i]!;
      if (p.age >= BURST_LIFE) continue;
      moving = true;
      p.age += dt;
      p.v.y -= 14 * dt;
      p.at.addScaledVector(p.v, dt);
      p.at.y = Math.max(0.05, p.at.y);
      const s = Math.max(0, 1 - p.age / BURST_LIFE);
      this.mesh.setMatrixAt(i, this.m.makeScale(s, s, s).setPosition(p.at));
    }
    if (moving) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Free a removed part of the scene on the graphics card. */
export function disposeTree(root: THREE.Object3D): void {
  root.removeFromParent();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      (m as THREE.MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}
