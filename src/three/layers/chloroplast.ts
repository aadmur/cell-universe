import * as THREE from 'three';
import { uvWorld } from '../cellBody';
import { addOutline, inkMaterial, outlineMaterial, toon } from '../materials';
import { COLORS } from '../palette';
import { mulberry32 } from '../textures';

/** 类囊体圆盘的真实尺寸（微米）。 */
export const THYLAKOID = {
  radius: 0.2,
  thickness: 0.018,
  pitch: 0.0215,
  membrane: 0.005,
  heroDiscs: 14,
} as const;

const LUMEN = 0xd6f2e6;
const ONE = new THREE.Vector3(1, 1, 1);
const X_AXIS = new THREE.Vector3(1, 0, 0);

/** 给实例化网格加一层共享实例矩阵的墨线外壳。 */
export function addInstancedOutline(mesh: THREE.InstancedMesh, thickness: number): THREE.InstancedMesh {
  const hull = new THREE.InstancedMesh(mesh.geometry, outlineMaterial(thickness), mesh.count);
  hull.instanceMatrix = mesh.instanceMatrix;
  hull.name = 'ink-outline';
  mesh.add(hull);
  return hull;
}

/**
 * 一个基粒：若干类囊体圆盘叠成一摞，朝向相机的四分之一被切开，
 * 露出每个圆盘里的类囊体腔。顶面圆盘的上表面位于 y = 0。
 */
export function buildGranumStack(discs: number): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  const { radius: R, thickness: h, pitch, membrane: m } = THYLAKOID;
  const discGeo = new THREE.CylinderGeometry(R, R, h, 36, 1, false, Math.PI / 4, Math.PI * 1.5);
  const discMat = toon(COLORS.granum, {
    emissive: COLORS.butter,
    emissiveIntensity: 1,
    theater: { emissive:0x50ffc4,emissiveIntensity: 2.2 },
  });
  const discsMesh = new THREE.InstancedMesh(discGeo, discMat, discs);
  const faces = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(R, h),
    toon(COLORS.microtubule, { side: THREE.DoubleSide }),
    discs * 2,
  );
  const lumens = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(R - m, h - 2 * m),
    toon(LUMEN, { side: THREE.DoubleSide }),
    discs * 2,
  );

  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const dir = new THREE.Vector3();
  const pos = new THREE.Vector3();

  for (let i = 0; i < discs; i++) {
    const y = -(i * pitch + h / 2);
    mat4.makeTranslation(0, y, 0);
    discsMesh.setMatrixAt(i, mat4);
    for (let k = 0; k < 2; k++) {
      const theta = k === 0 ? Math.PI / 4 : -Math.PI / 4;
      dir.set(Math.sin(theta), 0, Math.cos(theta));
      quat.setFromUnitVectors(X_AXIS, dir);
      pos.copy(dir).multiplyScalar(R / 2).setY(y);
      mat4.compose(pos, quat, ONE);
      faces.setMatrixAt(i * 2 + k, mat4);
      // 腔面沿切口法向略微抬起，避免与膜面共面闪烁。
      const nx = k === 0 ? -Math.cos(theta) : Math.cos(theta);
      const nz = k === 0 ? Math.sin(theta) : -Math.sin(theta);
      pos.copy(dir).multiplyScalar(m + (R - m) / 2).setY(y);
      pos.x += nx * 0.0005;
      pos.z += nz * 0.0005;
      mat4.compose(pos, quat, ONE);
      lumens.setMatrixAt(i * 2 + k, mat4);
    }
  }
  for (const mesh of [discsMesh, faces, lumens]) {
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }
  addInstancedOutline(discsMesh, 0.002);

  return {
    group,
    update(t: number) {
      // 受光闪烁：整摞类囊体随光斑明暗起伏。
      const flicker = 0.5 + 0.5 * Math.sin(t * 3.1);
      discMat.userData.pulse = 0.14 + 0.27 * flicker * flicker;
    },
  };
}

/** 基质片层：连接相邻基粒的扁平膜片。 */
function buildLamella(a: THREE.Vector3, b: THREE.Vector3, heights: number[]): THREE.Group {
  const group = new THREE.Group();
  const len = a.distanceTo(b);
  const mat = toon(COLORS.granum);
  for (const y of heights) {
    const lamella = new THREE.Mesh(new THREE.BoxGeometry(len, 0.008, 0.11), mat);
    lamella.position.copy(a).add(b).multiplyScalar(0.5).setY(y);
    lamella.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    group.add(lamella);
  }
  return group;
}

const STACK_SPOTS: Array<[number, number, number]> = [
  [-1.75, -0.38, 8],
  [-1.1, 0.36, 9],
  [-0.5, -0.4, 8],
  [0.1, 0.34, THYLAKOID.heroDiscs],
  [0.72, -0.36, 9],
  [1.32, 0.38, 8],
  [1.85, -0.3, 7],
];
const HERO_INDEX = 3;

export interface ChloroplastModel {
  group: THREE.Group;
  update(t: number): void;
  /** 主基粒顶面中心（下一层“类囊体基粒”的焦点）。 */
  focus: THREE.Vector3;
}

/**
 * 剖切叶绿体：双层膜、基质、基粒堆叠与基质片层、环状 DNA、核糖体、淀粉粒。
 * 坐标单位为微米，长轴 5。
 */
export function buildChloroplastModel(): ChloroplastModel {
  const group = new THREE.Group();
  group.name = 'chloroplast-model';
  const A = 2.5;
  const B = 0.85;
  const C = 1.35;
  const Y0 = 0.12;
  const k = Math.sqrt(1 - (Y0 / B) ** 2);
  const rand = mulberry32(41);

  // 外膜：保留下半壳。
  const thetaStart = Math.acos(Y0 / B);
  const shellGeo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, thetaStart, Math.PI - thetaStart);
  shellGeo.scale(A, B, C);
  const shell = new THREE.Mesh(uvWorld(shellGeo, 14, 6), toon(COLORS.leaf,
    {theater:{color:0x0b384b,emissive:0x12ceac,emissiveIntensity:.34}}));
  addOutline(shell, 0.045);
  group.add(shell);

  // 切面：基质、内膜、膜间隙、外膜。
  const flat = (geo: THREE.BufferGeometry, color: number, lift: number) => {
    geo.rotateX(-Math.PI / 2);
    geo.scale(A * k, 1, C * k);
    const mesh = new THREE.Mesh(geo, toon(color,{theater:color===COLORS.stroma?
      {color:0x062239,emissive:0x0b6071,emissiveIntensity:.39}:
      {color:0x1b8065,emissive:color===COLORS.granum?0x44ffe4:0x70edac,emissiveIntensity:color===COLORS.leaf?.32:1.18}}));
    mesh.position.y = Y0 + lift;
    group.add(mesh);
  };
  flat(new THREE.CircleGeometry(0.915, 72), COLORS.stroma, 0.001);
  flat(new THREE.RingGeometry(0.915, 0.94, 72, 1), COLORS.leaf, 0.002);
  flat(new THREE.RingGeometry(0.94, 0.965, 72, 1), 0xe6f6ec, 0.002);
  flat(new THREE.RingGeometry(0.965, 1.0, 72, 1), COLORS.granum, 0.002);
  group.children.forEach(mesh => { mesh.userData.envelope = true });

  // 基粒与基质片层。
  const stacks: Array<{ stack: ReturnType<typeof buildGranumStack>; base: THREE.Vector3; top: THREE.Vector3 }> = [];
  for (const [x, z, discs] of STACK_SPOTS) {
    const stack = buildGranumStack(discs);
    const base = new THREE.Vector3(x, Y0 + 0.001, z);
    stack.group.position.copy(base).setY(base.y + discs * THYLAKOID.pitch);
    group.add(stack.group);
    stacks.push({ stack, base, top: stack.group.position.clone() });
  }
  const lamellaHeights = [Y0+.04,Y0+.09,Y0+.14];
  for (let i = 0; i < stacks.length - 1; i++) {
    group.add(buildLamella(stacks[i].base, stacks[i + 1].base, lamellaHeights));
  }

  // 环状 DNA。
  for (const [x, z, r] of [
    [1.55, 0.8, 0.2],
    [-1.9, -0.2, 0.14],
  ]) {
    const dna = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 28), toon(COLORS.coral,{theater:{emissiveIntensity:1.35}}));
    dna.rotation.x = Math.PI / 2;
    dna.position.set(x, Y0 + 0.035, z);
    addOutline(dna, 0.02);
    group.add(dna);
  }

  // 核糖体：散在基质里的小颗粒。
  const riboGeo = new THREE.SphereGeometry(0.035, 6, 5);
  const riboCount = 40;
  const ribosomes = new THREE.InstancedMesh(riboGeo, inkMaterial(), riboCount);
  const mat4 = new THREE.Matrix4();
  for (let i = 0; i < riboCount; i++) {
    let x = 0;
    let z = 0;
    do {
      x = (rand() * 2 - 1) * A * k * 0.9;
      z = (rand() * 2 - 1) * C * k * 0.9;
    } while ((x / (A * k)) ** 2 + (z / (C * k)) ** 2 > 0.8);
    mat4.makeTranslation(i?x:-.42, Y0 + 0.03, i?z:.85);
    ribosomes.setMatrixAt(i, mat4);
  }
  ribosomes.instanceMatrix.needsUpdate = true;
  group.add(ribosomes);

  // 淀粉粒。
  for (const [x, z] of [
    [-1.3, 0.78],
    [0.9, -0.85],
  ]) {
    const grain = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), toon(COLORS.card,
      {theater:{color:0x8e92ed,emissive:0x939bff,emissiveIntensity:.56}}));
    grain.scale.set(0.4, 0.17, 0.27);
    grain.position.set(x, Y0 + 0.1, z);
    addOutline(grain, 0.03);
    group.add(grain);
  }

  // 沿基质片层流动的电子微光。
  const electron = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.6 }),
  );
  group.add(electron);
  const path = new THREE.CatmullRomCurve3(
    stacks.map((s) => s.top.clone().add(new THREE.Vector3(0, 0.05, 0))),
    false,
  );

  const focus = stacks[HERO_INDEX].top.clone();

  return {
    group,
    focus,
    update(t: number) {
      for (const s of stacks) s.stack.update(t + s.base.x);
      path.getPointAt((t * 0.3) % 1, electron.position);
      electron.scale.setScalar(0.8 + 0.4 * Math.sin(t * 6));
    },
  };
}

/**
 * 类囊体基粒层：主基粒 + 相邻基粒 + 基质片层。
 * 原点位于主基粒顶面圆盘的上表面中心（下一层“分子机器”的焦点）。
 */
export function buildGranumNeighborhood(): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  group.name = 'granum';
  const hero = buildGranumStack(THYLAKOID.heroDiscs);
  group.add(hero.group);

  const neighbors: Array<[number, number, number]> = [
    [-0.6, -0.74, 9],
    [0.62, -0.7, 9],
  ];
  const stacks = [hero];
  const bases: THREE.Vector3[] = [new THREE.Vector3(0, -THYLAKOID.heroDiscs * THYLAKOID.pitch, 0)];
  for (const [x, z, discs] of neighbors) {
    const stack = buildGranumStack(discs);
    stack.group.position.set(x, -0.05, z);
    group.add(stack.group);
    stacks.push(stack);
    bases.push(new THREE.Vector3(x, -0.05 - discs * THYLAKOID.pitch, z));
  }
  const heights = [-0.24, -0.16, -0.08];
  for (let i = 1; i < bases.length; i++) group.add(buildLamella(bases[0], bases[i], heights));

  // 顶面上的核糖体与电子微光。
  const rand = mulberry32(77);
  const riboGeo = new THREE.SphereGeometry(0.006, 6, 5);
  const ribosomes = new THREE.InstancedMesh(riboGeo, inkMaterial(), 18);
  const mat4 = new THREE.Matrix4();
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const r = 0.05 + rand() * 0.13;
    mat4.makeTranslation(Math.cos(a) * r, 0.004, -Math.abs(Math.sin(a) * r));
    ribosomes.setMatrixAt(i, mat4);
  }
  ribosomes.instanceMatrix.needsUpdate = true;
  group.add(ribosomes);

  const electron = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 10, 8),
    toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.6 }),
  );
  group.add(electron);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 0.012, -0.06),
    new THREE.Vector3(-0.06, 0.012, -0.1),
    new THREE.Vector3(0.08, 0.012, -0.07),
    new THREE.Vector3(0.2, 0.012, -0.1),
  ]);

  return {
    group,
    update(t: number) {
      for (let i = 0; i < stacks.length; i++) stacks[i].update(t + i * 0.7);
      path.getPointAt((t * 0.35) % 1, electron.position);
    },
  };
}
