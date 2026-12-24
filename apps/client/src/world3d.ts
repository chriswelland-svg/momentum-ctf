import * as THREE from 'three/webgpu';
import { TILE, Tile, tileAt, type BoostPad, type MapData } from '@game/sim';

/** Render units per sim metre: 1 tile = 1 render unit. */
export const S = 1 / TILE;
/** Wall height in tiles: low, so walls never hide much at our camera pitch. */
export const WALL_H = 0.6;

export const PALETTE = {
  background: 0x0b0f17,
  floor: 0x222a38,
  wallTop: 0x6b7690,
  wallSide: 0x323a4c,
  red: 0xe0483f,
  blue: 0x3d86e8,
  neutral: 0x9aa3b2,
  boost: 0xffc93c,
} as const;

export type LitMaterial = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;

let cheapMaterials = false;

/** Use simple matte shading from now on: far less work per pixel, for drawing without a graphics card. */
export function useCheapMaterials(): void {
  cheapMaterials = true;
}

export function litMaterial(params: THREE.MeshStandardMaterialParameters): LitMaterial {
  if (!cheapMaterials) return new THREE.MeshStandardMaterial(params);
  const { roughness: _roughness, metalness: _metalness, ...rest } = params;
  return new THREE.MeshLambertMaterial(rest);
}

/** The static level: floor, walls, diagonals, team tiles and boost pads. */
export class LevelView {
  readonly group = new THREE.Group();
  private readonly pads: PadView[] = [];
  private readonly stripeTexture: THREE.CanvasTexture;

  constructor(map: MapData, boosts: readonly BoostPad[]) {
    this.group.add(buildFloor(map));
    this.group.add(buildWalls(map));
    for (const mesh of buildDiagonals(map)) this.group.add(mesh);

    this.stripeTexture = stripeTexture();
    this.group.add(buildTeamTiles(map, Tile.RedTile, PALETTE.red, this.stripeTexture));
    this.group.add(buildTeamTiles(map, Tile.BlueTile, PALETTE.blue, this.stripeTexture));

    for (const pad of boosts) {
      const view = new PadView(pad.x * S, pad.y * S);
      this.pads.push(view);
      this.group.add(view.group);
    }
  }

  update(time: number, dt: number, boosts: readonly BoostPad[], cooldownTicks: number): void {
    this.stripeTexture.offset.x = (time * 0.25) % 1;
    boosts.forEach((pad, i) => this.pads[i]?.update(time, dt, pad.cooldown, cooldownTicks));
  }

  flashPad(index: number): void {
    this.pads[index]?.flash();
  }
}

class PadView {
  readonly group = new THREE.Group();
  private readonly glow: THREE.Mesh;
  private readonly glowMat: LitMaterial;
  private flashTime = -1;

  constructor(x: number, z: number) {
    this.group.position.set(x, 0, z);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.5, 0.05, 40),
      litMaterial({ color: 0x151a24, roughness: 0.6 }),
    );
    base.position.y = 0.025;
    base.receiveShadow = true;
    // The glowing disc matches the boost sensor (0.15 m = 0.375 tiles radius).
    this.glowMat = litMaterial({
      color: PALETTE.boost,
      emissive: PALETTE.boost,
      emissiveIntensity: 1.2,
      roughness: 0.4,
    });
    this.glow = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.07, 40), this.glowMat);
    this.glow.position.y = 0.035;
    this.group.add(base, this.glow);
  }

  flash(): void {
    this.flashTime = 0;
  }

  update(time: number, dt: number, cooldown: number, total: number): void {
    const ready = cooldown === 0;
    // Recharging: the disc grows back from nothing and stays dim.
    const fill = ready ? 1 : 1 - cooldown / total;
    this.glow.scale.set(Math.max(0.05, fill), 1, Math.max(0.05, fill));
    let intensity = ready ? 1.0 + 0.35 * Math.sin(time * 5) : 0.15;
    if (this.flashTime >= 0) {
      this.flashTime += dt;
      intensity += 4 * Math.max(0, 1 - this.flashTime / 0.25);
      if (this.flashTime > 0.25) this.flashTime = -1;
    }
    this.glowMat.emissiveIntensity = intensity;
  }
}

// ---------------------------------------------------------------------------

function buildFloor(map: MapData): THREE.Mesh {
  const tex = gridTexture();
  tex.repeat.set(map.width, map.height);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(map.width, map.height),
    litMaterial({ map: tex, roughness: 0.95, metalness: 0 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(map.width / 2, 0, map.height / 2);
  mesh.receiveShadow = true;
  return mesh;
}

/** Colours every vertex by whether its face points up (top) or sideways (side). */
function paintTopAndSides(geo: THREE.BufferGeometry): void {
  const normals = geo.getAttribute('normal');
  const top = new THREE.Color(PALETTE.wallTop);
  const side = new THREE.Color(PALETTE.wallSide);
  const colors = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) {
    const c = normals.getY(i) > 0.5 ? top : side;
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

const wallMaterial = () => litMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });

function buildWalls(map: MapData): THREE.InstancedMesh {
  const cells: Array<[number, number]> = [];
  for (let row = 0; row < map.height; row++)
    for (let col = 0; col < map.width; col++) if (tileAt(map, col, row) === Tile.Wall) cells.push([col, row]);

  const geo = new THREE.BoxGeometry(1, WALL_H, 1);
  paintTopAndSides(geo);
  const mesh = new THREE.InstancedMesh(geo, wallMaterial(), cells.length);
  const m = new THREE.Matrix4();
  cells.forEach(([col, row], i) => mesh.setMatrixAt(i, m.makeTranslation(col + 0.5, WALL_H / 2, row + 0.5)));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Triangle corners (x, z) in tile-local units, matching the physics triangles. */
const DIAG_CORNERS: Partial<Record<Tile, Array<[number, number]>>> = {
  [Tile.DiagBL]: [[-0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]],
  [Tile.DiagBR]: [[0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]],
  [Tile.DiagTL]: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]],
  [Tile.DiagTR]: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5]],
};

function buildDiagonals(map: MapData): THREE.InstancedMesh[] {
  const meshes: THREE.InstancedMesh[] = [];
  for (const [key, corners] of Object.entries(DIAG_CORNERS)) {
    const kind = Number(key) as Tile;
    const cells: Array<[number, number]> = [];
    for (let row = 0; row < map.height; row++)
      for (let col = 0; col < map.width; col++) if (tileAt(map, col, row) === kind) cells.push([col, row]);
    if (cells.length === 0 || !corners) continue;
    const geo = prismGeometry(corners, WALL_H);
    paintTopAndSides(geo);
    const mesh = new THREE.InstancedMesh(geo, wallMaterial(), cells.length);
    const m = new THREE.Matrix4();
    cells.forEach(([col, row], i) => mesh.setMatrixAt(i, m.makeTranslation(col + 0.5, 0, row + 0.5)));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes.push(mesh);
  }
  return meshes;
}

/** A convex prism from a footprint polygon, with outward-facing flat normals. */
function prismGeometry(footprint: Array<[number, number]>, height: number): THREE.BufferGeometry {
  const pts = footprint.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const centroid = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
  centroid.y = height / 2;
  const tris: THREE.Vector3[][] = [];
  const top = pts.map((p) => p.clone().setY(height));
  tris.push([top[0]!, top[1]!, top[2]!]);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const at = top[i]!;
    const bt = top[(i + 1) % pts.length]!;
    tris.push([a, b, bt], [a, bt, at]);
  }
  const positions: number[] = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();
  const mid = new THREE.Vector3();
  for (const tri of tris) {
    let [a, b, c] = tri as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
    mid.copy(a).add(b).add(c).divideScalar(3).sub(centroid);
    if (n.dot(mid) < 0) [b, c] = [c, b]; // make the face point away from the centre
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildTeamTiles(map: MapData, kind: Tile, color: number, stripes: THREE.Texture): THREE.InstancedMesh {
  const cells: Array<[number, number]> = [];
  for (let row = 0; row < map.height; row++)
    for (let col = 0; col < map.width; col++) if (tileAt(map, col, row) === kind) cells.push([col, row]);
  const geo = new THREE.PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2);
  const mat = litMaterial({ color, map: stripes, roughness: 0.8, transparent: true, opacity: 0.55 });
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, cells.length));
  mesh.count = cells.length;
  const m = new THREE.Matrix4();
  cells.forEach(([col, row], i) => mesh.setMatrixAt(i, m.makeTranslation(col + 0.5, 0.004, row + 0.5)));
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- procedural textures (no external art) ----------

function gridTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#' + PALETTE.floor.toString(16).padStart(6, '0');
  g.fillRect(0, 0, size, size);
  g.strokeStyle = 'rgba(255,255,255,0.07)';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, size - 3, size - 3);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(size / 2 - 3, size / 2 - 3, 6, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function stripeTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, size, size);
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 10;
  for (let i = -size; i < size * 2; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + size, size);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
