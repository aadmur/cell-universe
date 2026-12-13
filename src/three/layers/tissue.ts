import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { outlineMaterial, toon } from '../materials';
import { COLORS } from '../palette';
import { mulberry32 } from '../textures';

const UP = new THREE.Vector3(0, 1, 0);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/** 主角细胞（细胞层）的中心在组织块里的位置（毫米）。 */
export const HERO_CELL_CENTRE = new THREE.Vector3(0, -0.0425, 0.483);

type Kind = 'epi' | 'pal' | 'spo' | 'lep';
type Facing = 'z+' | 'z-' | 'x+' | 'x-';

interface Row {
  kind: Kind;
  y: number;
  h: number;
  w: number;
}

const ROWS: Row[] = [
  { kind: 'epi', y: -0.01, h: 0.02, w: 0.05 },
  { kind: 'pal', y: -0.0425, h: 0.045, w: 0.034 },
  { kind: 'pal', y: -0.0875, h: 0.045, w: 0.034 },
  { kind: 'spo', y: -0.123, h: 0.026, w: 0.036 },
  { kind: 'spo', y: -0.148, h: 0.024, w: 0.034 },
  { kind: 'spo', y: -0.171, h: 0.022, w: 0.036 },
  { kind: 'lep', y: -0.192, h: 0.02, w: 0.05 },
];

const KIND_COLORS: Record<Kind, { wall: number; inner: number }> = {
  epi: { wall: 0xe6f2cf, inner: COLORS.cytosol },
  pal: { wall: 0xb9e2a4, inner: 0x7fcf9f },
  spo: { wall: 0xcbe7b2, inner: 0xa5dcb4 },
  lep: { wall: 0xe6f2cf, inner: COLORS.cytosol },
};

const VEIN_X = 0.33;

export interface TissueModel {
  group: THREE.Group;
  update(t: number): void;
  /** 组织块里与细胞层焦点对齐的点（毫米）。 */
  focus: THREE.Vector3;
  /** 细胞层接手后，把组织块里的主角细胞让出来。 */
  setHeroVisible(visible: boolean): void;
}

/**
 * 叶肉组织块：1 毫米见方、0.2 毫米厚。上下表皮、栅栏组织、海绵组织、
 * 叶脉和气孔都是真实的三维细胞，四个侧面都是切面。坐标单位为毫米。
 */
export function buildTissue(heroChloroplastInCell: THREE.Vector3): TissueModel {
  const group = new THREE.Group();
  group.name = 'tissue';
  const rand = mulberry32(19);

  const wallGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.2);
  const plateGeo = new THREE.BoxGeometry(1, 1, 1);
  const dotGeo = new THREE.IcosahedronGeometry(1, 0);

  const walls: Record<Kind, THREE.Matrix4[]> = { epi: [], pal: [], spo: [], lep: [] };
  const inners: Record<Kind, THREE.Matrix4[]> = { epi: [], pal: [], spo: [], lep: [] };
  const dots: THREE.Matrix4[] = [];
  const hero: Array<{ list: THREE.Matrix4[]; index: number; matrix: THREE.Matrix4 }> = [];

  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const facingNormal = (facing: Facing, out: THREE.Vector3) =>
    out.set(facing === 'x+' ? 1 : facing === 'x-' ? -1 : 0, 0, facing === 'z+' ? 1 : facing === 'z-' ? -1 : 0);

  function addCell(
    kind: Kind,
    a: number,
    row: Row,
    facing: Facing,
    opts: { depth?: number; w?: number; rot?: number; isHero?: boolean; plate?: boolean } = {},
  ): void {
    const w = opts.w ?? row.w;
    const d = opts.depth ?? w;
    const alongX = facing[0] === 'z';
    const sign = facing[1] === '+' ? 1 : -1;
    if (alongX) pos.set(a, row.y, sign * (0.5 - d / 2));
    else pos.set(sign * (0.5 - d / 2), row.y, a);
    quat.setFromAxisAngle(UP, opts.rot ?? 0);
    if (alongX) size.set(w, row.h, d);
    else size.set(d, row.h, w);
    const wall = new THREE.Matrix4().compose(pos, quat, size);
    walls[kind].push(wall);
    if (opts.isHero) hero.push({ list: walls[kind], index: walls[kind].length - 1, matrix: wall });

    facingNormal(facing, normal);
    const plateMatrix = new THREE.Matrix4();
    const plateSize = alongX ? size.set(w * 0.8, row.h * 0.76, 0.004) : size.set(0.004, row.h * 0.76, w * 0.8);
    plateMatrix.compose(pos.clone().addScaledVector(normal, d / 2 + 0.0008), quat, plateSize);
    inners[kind].push(plateMatrix);
    if (opts.isHero) hero.push({ list: inners[kind], index: inners[kind].length - 1, matrix: plateMatrix });

    if (kind === 'pal' || kind === 'spo') {
      for (let k = 0; k < 4; k++) {
        const ox = ((k % 2) - 0.5) * w * 0.5;
        const oy = (Math.floor(k / 2) - 0.5) * row.h * 0.46;
        const dot = new THREE.Matrix4();
        const dotPos = pos.clone().addScaledVector(normal, d / 2 + 0.0035);
        if (alongX) dotPos.x += ox;
        else dotPos.z += ox;
        dotPos.y += oy;
        dot.compose(dotPos, quat, new THREE.Vector3(0.0042, 0.0042, 0.0022));
        dots.push(dot);
        if (opts.isHero) hero.push({ list: dots, index: dots.length - 1, matrix: dot });
      }
    }
  }

  // ---- 四个侧面：表皮、栅栏组织、海绵组织
  const facings: Facing[] = ['z+', 'z-', 'x+', 'x-'];
  ROWS.forEach((row, rowIndex) => {
    for (const facing of facings) {
      const alongX = facing[0] === 'z';
      const crossesVein = alongX;
      if (row.kind === 'epi') {
        // 上表皮由顶面的整片网格提供，这里只补切面上的内部。
        for (let i = 0; i < 20; i++) {
          addCell('epi', -0.475 + 0.05 * i, row, facing, { depth: 0.05 });
          walls.epi.pop();
        }
        continue;
      }
      if (row.kind === 'lep') {
        for (let i = 0; i < 20; i++) addCell('lep', -0.475 + 0.05 * i, row, facing, { depth: 0.05 });
        continue;
      }
      if (row.kind === 'pal') {
        const offset = rowIndex === 1 ? 0.0189 : 0;
        for (let i = 0; i < 28; i++) {
          const a = -0.483 + offset + 0.0357 * i;
          if (crossesVein && Math.abs(Math.abs(a) - VEIN_X) < 0.07 + row.w / 2) continue;
          const isHero = facing === 'z+' && rowIndex === 1 && Math.abs(a) < 0.017;
          if (isHero) {
            addCell('pal', 0, row, facing, { w: 0.04, depth: 0.034, isHero: true });
            continue;
          }
          addCell('pal', a, row, facing, { depth: 0.034 });
        }
        continue;
      }
      // 海绵组织：细胞大小不一，之间留有气腔。
      let a = -0.5 + 0.004;
      while (a < 0.5 - 0.02) {
        const w = 0.026 + rand() * 0.018;
        const centre = a + w / 2;
        a += w + 0.004 + rand() * 0.012;
        if (centre + w / 2 > 0.5) break;
        if (crossesVein && Math.abs(Math.abs(centre) - VEIN_X) < 0.07 + w / 2) continue;
        addCell('spo', centre, row, facing, { w, depth: w * (0.8 + rand() * 0.3), rot: (rand() - 0.5) * 0.3 });
      }
    }
  });

  // ---- 顶面：上表皮的一整片扁平细胞
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 20; j++) {
      const x = -0.475 + 0.05 * i + (rand() - 0.5) * 0.006;
      const z = -0.475 + 0.05 * j + (rand() - 0.5) * 0.006;
      quat.setFromAxisAngle(UP, (rand() - 0.5) * 0.22);
      pos.set(x, -0.01, z);
      size.set(0.047 + rand() * 0.004, 0.02, 0.047 + rand() * 0.004);
      walls.epi.push(new THREE.Matrix4().compose(pos, quat, size));
    }
  }

  // ---- 组装实例化网格
  const meshes = new Map<THREE.Matrix4[], THREE.InstancedMesh>();
  const assemble = (list: THREE.Matrix4[], geo: THREE.BufferGeometry, color: number, outline: number) => {
    const mesh = new THREE.InstancedMesh(geo, toon(color), list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    meshes.set(list, mesh);
    if (outline > 0) {
      const hull = new THREE.InstancedMesh(geo, outlineMaterial(outline), list.length);
      hull.instanceMatrix = mesh.instanceMatrix;
      hull.name = 'ink-outline';
      mesh.add(hull);
    }
    return mesh;
  };
  for (const kind of Object.keys(walls) as Kind[]) {
    assemble(walls[kind], wallGeo, KIND_COLORS[kind].wall, 0.07);
    assemble(inners[kind], plateGeo, KIND_COLORS[kind].inner, 0);
  }
  assemble(dots, dotGeo, COLORS.leaf, 0);

  // ---- 内部填充：让细胞之间的缝隙看起来是深处的组织
  const filler = new THREE.Mesh(new THREE.BoxGeometry(0.966, 0.158, 0.92), toon(0x8fc79b));
  filler.position.set(0, -0.101, 0);
  group.add(filler);

  // ---- 叶脉：维管束鞘、木质部导管、韧皮部
  const vein = new THREE.Group();
  const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 1.0, 24), toon(0xdcefc6));
  sheath.rotation.x = Math.PI / 2;
  sheath.position.set(VEIN_X, -0.108, 0);
  vein.add(sheath);
  // A ring of bundle sheath cells around each longitudinal vein.
  for(let i=0;i<12;i++){
    const a=Math.PI*i/6;
    const cell=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1.004,10),toon(0x6ac17b));
    cell.rotation.x=Math.PI/2;
    cell.position.set(VEIN_X+.053*Math.cos(a),-.108+.053*Math.sin(a),0);
    vein.add(cell);
  }
  const xylemMat = toon(0xffb38a);
  for (const [dx, dy, r] of [
    [-0.016, 0.014, 0.012],
    [0.012, 0.016, 0.011],
    [0.0, -0.004, 0.009],
    [-0.022, -0.008, 0.008],
  ]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.003, 12), xylemMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(VEIN_X + dx, -0.108 + dy, 0);
    vein.add(tube);
  }
  const phloemMat = toon(COLORS.lavender);
  for (let i = 0; i < 7; i++) {
    const cell = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), phloemMat);
    cell.position.set(VEIN_X - 0.027 + i * 0.009, -0.132 - (i % 2) * 0.008, 0.5);
    vein.add(cell);
  }
  group.add(vein);
  const other=vein.clone();
  other.position.x=-2*VEIN_X;
  group.add(other);

  // ---- 气孔：下表皮上的保卫细胞对
  const guards: THREE.Mesh[] = [];
  for (const x of [-0.22, 0.12]) {
    for (const side of [-1, 1]) {
      const guard = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), toon(COLORS.leaf));
      guard.scale.set(0.0105, 0.016, 0.004);
      guard.position.set(x + side * 0.0095, -0.192, 0.5016);
      guard.userData.side = side;
      guard.userData.baseX = x;
      guards.push(guard);
      group.add(guard);
    }
  }

  const focus = HERO_CELL_CENTRE.clone().addScaledVector(heroChloroplastInCell, 0.001);
  let heroVisible = true;

  return {
    group,
    focus,
    setHeroVisible(visible: boolean) {
      if (visible === heroVisible) return;
      heroVisible = visible;
      for (const item of hero) {
        const mesh = meshes.get(item.list);
        if (!mesh) continue;
        mesh.setMatrixAt(item.index, visible ? item.matrix : ZERO);
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    update(t: number) {
      // 保卫细胞一开一合。
      const open = 0.5 + 0.5 * Math.sin(t * 1.3);
      for (const guard of guards) {
        const side = guard.userData.side as number;
        const baseX = guard.userData.baseX as number;
        guard.position.x = baseX + side * (0.0075 + open * 0.004);
        guard.scale.x = 0.0105 - open * 0.002;
      }
    },
  };
}
