import * as THREE from 'three/webgpu';

const POOL = 160;
const LIFE = 0.35; // seconds

/** Speed wisps left behind a ball moving faster than top speed (after a boost). */
export class Trail {
  readonly mesh: THREE.InstancedMesh;
  private readonly pos = new Float32Array(POOL * 3);
  private readonly age = new Float32Array(POOL).fill(LIFE);
  private next = 0;
  private readonly m = new THREE.Matrix4();

  constructor(color = 0xfff2c4) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }),
      POOL,
    );
    this.mesh.frustumCulled = false;
    for (let i = 0; i < POOL; i++) this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0));
  }

  emit(x: number, y: number, z: number): void {
    const i = this.next;
    this.next = (this.next + 1) % POOL;
    this.pos.set([x, y, z], i * 3);
    this.age[i] = 0;
  }

  update(dt: number): void {
    for (let i = 0; i < POOL; i++) {
      const a = this.age[i]!;
      if (a >= LIFE) continue;
      const na = a + dt;
      this.age[i] = na;
      const s = Math.max(0, 1 - na / LIFE);
      this.m.makeScale(s, s, s).setPosition(this.pos[i * 3]!, this.pos[i * 3 + 1]!, this.pos[i * 3 + 2]!);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
