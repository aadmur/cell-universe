import * as THREE from 'three';
import { uvWorld } from '../cellBody';
import { addOutline, inkMaterial, toon } from '../materials';
import { COLORS } from '../palette';
import { getGlowTexture } from '../textures';

export interface ThylakoidLabel {
  id: string;
  text: string;
  pos: [number, number, number];
  steps: number[];
}

export interface ThylakoidModel {
  group: THREE.Group;
  /** activeStep 为 0 时显示全流程，1–7 聚焦某一步。 */
  update(t: number, activeStep: number): void;
  labels: ThylakoidLabel[];
  /** 每一步的高亮位置。 */
  highlights: Record<number, [number, number, number]>;
}

interface Flow {
  steps: number[];
  update(t: number, emphasis: number): void;
}

export const MEMBRANE_LABELS: ThylakoidLabel[] = [
  { id: 'ps2', text: '光系统Ⅱ', pos: [-15, 4.5, 0], steps: [1] },
  { id: 'pq', text: '质体醌 PQ', pos: [-10.5, -2.3, 0], steps: [2] },
  { id: 'cyt', text: '细胞色素 b6f', pos: [-6, 3.7, 0], steps: [2] },
  { id: 'pc', text: '质体蓝素 PC', pos: [-1.5, 4.0, 0], steps: [2] },
  { id: 'ps1', text: '光系统Ⅰ', pos: [3, 4.5, 0], steps: [3] },
  { id: 'atpase', text: 'ATP 合酶', pos: [12, -5.0, 0], steps: [4] },
  { id: 'lumen', text: '类囊体腔', pos: [-9, 9.2, 0], steps: [1, 2, 4] },
  { id: 'stroma', text: '叶绿体基质', pos: [11, -12.5, 0], steps: [5, 6, 7] },
  { id: 'o2', text: 'O₂', pos: [-14.4, 13.2, 0], steps: [1, 7] },
  { id: 'atp', text: 'ATP', pos: [14.2, -6.2, 0], steps: [4, 6] },
  { id: 'nadph', text: 'NADPH', pos: [5.6, -4.4, 0], steps: [3, 6] },
];

export const CALVIN_LABELS: ThylakoidLabel[] = [
  { id: 'calvin', text: '卡尔文循环', pos: [-2, -9.5, 0], steps: [5, 6, 7] },
  { id: 'rubisco', text: 'Rubisco', pos: [-6.4, -6.5, 0], steps: [5] },
  { id: 'sugar', text: '(CH₂O) 糖', pos: [-1, -18.6, 0], steps: [6, 7] },
];

export const HIGHLIGHTS: Record<number, [number, number, number]> = {
  1: [-15, 1.4, 0],
  2: [-6, 0.6, 0],
  3: [3, 0.6, 0],
  4: [12, -0.9, 0],
  5: [-6.4, -8.6, 0],
  6: [2.2, -9.5, 0],
  7: [-2, -14.2, 0],
};

function arcPoints(cx: number, cy: number, r: number, from: number, to: number, n: number, z = 0): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), z));
  }
  return pts;
}

function glowSprite(scale: number): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sprite.scale.setScalar(scale);
  sprite.renderOrder = 10;
  // 孔版模式下不显示辉光，只有微观剧场里才发光。
  sprite.material.userData.theme = { riso: { opacity: 0 }, theater: { opacity: 0.85 } };
  return sprite;
}

function causticTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 26; i++) {
    const x = (i * 97) % 512;
    const y = 8 + ((i * 53) % 48);
    const r = 10 + ((i * 31) % 22);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255, 236, 170, 0.55)');
    g.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (x < r) ctx.fillRect(x - r + 512, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * 类囊体膜上的分子机器：光系统Ⅱ → PQ → 细胞色素 b6f → PC → 光系统Ⅰ → ATP 合酶。
 * 坐标单位为纳米，膜宽 44。calvin 为 true 时在基质一侧加上卡尔文循环。
 */
export function buildThylakoid(opts: { calvin: boolean }): ThylakoidModel {
  const group = new THREE.Group();
  group.name = 'thylakoid';
  const flows: Flow[] = [];

  // ------------------------------------------------------------- 膜
  const slab = new THREE.Mesh(uvWorld(new THREE.BoxGeometry(44, 2.2, 2.4), 44, 4), toon(COLORS.cytosol));
  slab.name = 'thylakoid-membrane';
  const clock={value:0};
  // Traveling excitation follows PSII → cytochrome b6f → PSI. The ATP
  // pulse has a separate phase because protons, not electrons, drive it.
  slab.material.onBeforeCompile=shader=>{
    shader.uniforms.uTime=clock;
    shader.vertexShader='varying vec3 lipidPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlipidPos=position;');
    shader.fragmentShader='uniform float uTime; varying vec3 lipidPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float x=lipidPos.x;
      float e=fract((x+15.)/18.-uTime*.42);
      float excitation=step(-15.,x)*step(x,3.)*exp(-10.*e);
      float flash=exp(-pow(abs(x-12.)*.65,2.))*pow(max(sin(uTime*4.),0.),6.);
      outgoingLight+=vec3(1.,.49,.12)*(excitation+flash)*.75;
      #include <opaque_fragment>
    `);
  };
  addOutline(slab, 0.22);
  group.add(slab);

  // 流动镶嵌：磷脂双分子层，脂质分子各自起伏。
  const lipidCount = 44;
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), inkMaterial(), lipidCount * 2);
  const tails = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 5), inkMaterial(), lipidCount * 4);
  group.add(heads, tails);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const euler = new THREE.Euler();
  const updateLipids = (t: number) => {
    for (let i = 0; i < lipidCount; i++) {
      const x = -21.5 + i;
      const wob = Math.sin(t * 1.4 + i * 0.7) * 0.07;
      const tilt = Math.sin(t * 1.1 + i * 1.3) * 0.16;
      for (let row = 0; row < 2; row++) {
        const sign = row === 0 ? 1 : -1;
        const y = sign * (0.98 + wob);
        m4.makeTranslation(x, y, 1.25);
        heads.setMatrixAt(i * 2 + row, m4);
        for (let k = 0; k < 2; k++) {
          euler.set(0, 0, tilt + (k === 0 ? 0.18 : -0.18));
          q.setFromEuler(euler);
          p.set(x + (k === 0 ? -0.14 : 0.14), sign * (0.5 + wob * 0.6), 1.25);
          m4.compose(p, q, s);
          tails.setMatrixAt(i * 4 + row * 2 + k, m4);
        }
      }
    }
    heads.instanceMatrix.needsUpdate = true;
    tails.instanceMatrix.needsUpdate = true;
  };
  updateLipids(0);

  // 剧场模式下的光斑焦散。
  const caustics = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 7),
    new THREE.MeshBasicMaterial({
      map: causticTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  caustics.position.set(0, 0.6, 1.4);
  caustics.material.userData.theme = { riso: { opacity: 0 }, theater: { opacity: 0.5 } };
  group.add(caustics);

  // --------------------------------------------------------- 蛋白复合体
  const drifters: Array<{ obj: THREE.Object3D; baseX: number; phase: number }> = [];
  const complex = (x: number, color: number, radius: number, length: number) => {
    const holder = new THREE.Group();
    const body = new THREE.Mesh(uvWorld(new THREE.CapsuleGeometry(radius, length, 8, 18), 8, 6), toon(color));
    addOutline(body, 0.18);
    holder.add(body);
    holder.position.set(x, 0, 0);
    group.add(holder);
    drifters.push({ obj: holder, baseX: x, phase: x * 0.37 });
    return holder;
  };

  const antenna = (parent: THREE.Group, color: number) => {
    const discs: THREE.Mesh[] = [];
    const mat = toon(color, { emissive: COLORS.butter, emissiveIntensity: 1 });
    for (let i = 0; i < 5; i++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16), mat);
      const a = (i / 5) * Math.PI * 2;
      disc.position.set(Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25);
      disc.rotation.set(Math.PI / 2 - 0.5, 0, 0);
      disc.rotation.y = -a;
      addOutline(disc, 0.08);
      parent.add(disc);
      discs.push(disc);
    }
    return { discs, mat };
  };

  const core = (parent: THREE.Group, color: number) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), toon(color));
    mesh.position.set(0, 0.4, 1.45);
    addOutline(mesh, 0.08);
    parent.add(mesh);
    return mesh;
  };

  const ps2 = complex(-15, COLORS.leaf, 1.5, 1.8);
  const ps2Antenna = antenna(ps2, COLORS.leaf);
  core(ps2, COLORS.coral);
  const ps1 = complex(3, COLORS.microtubule, 1.5, 1.8);
  const ps1Antenna = antenna(ps1, COLORS.microtubule);
  core(ps1, COLORS.coral);
  const b6f = complex(-6, COLORS.er, 1.2, 1.4);
  // b6f 是二聚体：并排两个亚基。
  const b6fTwin = new THREE.Mesh(uvWorld(new THREE.CapsuleGeometry(1.2, 1.4, 8, 18), 8, 6), toon(COLORS.er));
  addOutline(b6fTwin, 0.18);
  b6fTwin.position.set(1.7, 0, -0.5);
  b6f.add(b6fTwin);

  const fnr = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), toon(COLORS.er));
  fnr.position.set(3, -1.9, 0.7);
  addOutline(fnr, 0.08);
  group.add(fnr);

  // ATP 合酶：嵌膜的 CF₀ 环、旋转的中心柄、基质一侧的 CF₁ 六聚体和外周柄。
  const atpase = new THREE.Group();
  atpase.position.set(12, 0, 0);
  group.add(atpase);
  drifters.push({ obj: atpase, baseX: 12, phase: 2.1 });
  const cf0 = new THREE.Mesh(new THREE.CylinderGeometry(.88, .88, 2.9, 20), toon(COLORS.butter));
  addOutline(cf0, 0.14);
  atpase.add(cf0);
  const cRing = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const subunit = new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,3.1,10), toon(i===0?COLORS.mint:COLORS.coral));
    subunit.position.set(Math.cos(a) * 1.19, 0, Math.sin(a) * 1.19);
    cRing.add(subunit);
  }
  atpase.add(cRing);
  const cf1 = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.74, 14, 10),
      toon(i % 2 === 0 ? COLORS.coral : COLORS.butter),
    );
    knob.position.set(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3);
    addOutline(knob, 0.08);
    cf1.add(knob);
  }
  cf1.position.set(0, -2.7, 0);
  atpase.add(cf1);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.4, 12), toon(COLORS.butter));
  stalk.position.set(0, -1.8, 0);
  atpase.add(stalk);
  const stripe=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,1.38,8),toon(COLORS.coral));
  stripe.position.x=.406;
  stalk.add(stripe);
  const peripheral = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 8), toon(COLORS.butter));
  peripheral.position.set(1.5, -1.4, -0.4);
  atpase.add(peripheral);

  // 移动载体。
  const pq = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10), toon(COLORS.butter));
  addOutline(pq, 0.08);
  group.add(pq);
  const pc = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10), toon(COLORS.coral));
  addOutline(pc, 0.08);
  group.add(pc);

  // ------------------------------------------------------------- 流动
  const bead = (color: number, radius: number, emissive = 0) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 10),
      toon(color, emissive ? { emissive: color, emissiveIntensity: emissive } : {}),
    );
    addOutline(mesh, 0.06);
    return mesh;
  };

  /** 一个中心原子带两个小氢原子：H₂O 与 CO₂。 */
  const molecule = (center: number, centerRadius: number, armRadius: number) => {
    const holder = new THREE.Group();
    holder.add(bead(center, centerRadius));
    for (const side of [-1, 1]) {
      const arm = bead(COLORS.card, armRadius);
      arm.position.set(side * (centerRadius + armRadius * 0.6), centerRadius * 0.5, 0);
      holder.add(arm);
    }
    return holder;
  };

  const oxygenPair = () => {
    const holder = new THREE.Group();
    for (const side of [-1, 1]) {
      const atom = bead(COLORS.mint, 0.42);
      atom.position.set(side * 0.4, 0, 0);
      holder.add(atom);
    }
    return holder;
  };

  const curve = (points: Array<[number, number, number]>) =>
    new THREE.CatmullRomCurve3(points.map((pt) => new THREE.Vector3(pt[0], pt[1], pt[2])));

  const pathFlow = (o: {
    curve: THREE.Curve<THREE.Vector3>;
    count: number;
    speed: number;
    template: THREE.Object3D;
    steps: number[];
    baseScale?: number;
    fade?: boolean;
    /** 发光拖尾：沿路径跟在后面的几颗小珠。 */
    trail?: number;
    glow?: number;
  }): Flow => {
    const holder = new THREE.Group();
    const items: Array<{ obj: THREE.Object3D; trail: THREE.Mesh[]; glow: THREE.Sprite | null }> = [];
    for (let i = 0; i < o.count; i++) {
      const obj = o.template.clone(true);
      const trail: THREE.Mesh[] = [];
      for (let k = 0; k < (o.trail ?? 0); k++) {
        const tail = new THREE.Mesh(
          new THREE.SphereGeometry(0.2 - k * 0.035, 8, 6),
          toon(COLORS.coral, { emissive: COLORS.coral, emissiveIntensity: 0.5 }),
        );
        holder.add(tail);
        trail.push(tail);
      }
      const glow = o.glow ? glowSprite(o.glow) : null;
      if (glow) holder.add(glow);
      holder.add(obj);
      items.push({ obj, trail, glow });
    }
    group.add(holder);
    const base = o.baseScale ?? 1;
    return {
      steps: o.steps,
      update(t, emphasis) {
        items.forEach((item, i) => {
          const u = (t * o.speed + i / o.count) % 1;
          o.curve.getPointAt(u, item.obj.position);
          const fade = o.fade === false ? 1 : Math.sin(Math.PI * u);
          item.obj.scale.setScalar(base * (0.3 + 0.7 * fade) * emphasis);
          item.trail.forEach((tail, k) => {
            const uk = (u - (k + 1) * 0.012 + 1) % 1;
            o.curve.getPointAt(uk, tail.position);
            tail.scale.setScalar(emphasis * (0.4 + 0.6 * Math.sin(Math.PI * uk)));
          });
          if (item.glow) {
            item.glow.position.copy(item.obj.position);
            item.glow.scale.setScalar((o.glow ?? 1) * (0.7 + 0.3 * fade));
          }
        });
      },
    };
  };

  // 光子飞向两个光系统。
  const photon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.44, 0),
    toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.7 }),
  );
  addOutline(photon, 0.06);
  flows.push(
    pathFlow({
      curve: curve([
        [-24, 14, 2],
        [-19, 9, 1.2],
        [-15, 3.4, 0.4],
      ]),
      count: 3,
      speed: 0.32,
      template: photon,
      steps: [1],
      glow: 2.6,
    }),
    pathFlow({
      curve: curve([
        [-4, 14, 2],
        [0, 9, 1.2],
        [3, 3.4, 0.4],
      ]),
      count: 3,
      speed: 0.32,
      template: photon,
      steps: [3],
      glow: 2.6,
    }),
  );

  // 水的光解与氧气释放。
  flows.push(
    pathFlow({
      curve: curve([
        [-22, 9.5, 1.6],
        [-18.5, 6.2, 1.3],
        [-15.6, 3.1, 0.9],
      ]),
      count: 3,
      speed: 0.22,
      template: molecule(COLORS.mint, 0.5, 0.3),
      steps: [1],
    }),
    pathFlow({
      curve: curve([
        [-14.4, 3.2, 0.9],
        [-14.4, 8, 0.9],
        [-14.4, 13.4, 0.9],
      ]),
      count: 2,
      speed: 0.2,
      template: oxygenPair(),
      steps: [1, 7],
    }),
  );

  // H⁺：在光系统Ⅱ处释放，在腔内积累，再穿过 ATP 合酶。
  const proton = bead(COLORS.card, 0.34);
  flows.push(
    pathFlow({
      curve: curve([
        [-14.6, 3.2, 0.6],
        [-12.5, 5.4, 0.4],
        [-9.5, 6.6, 0.2],
      ]),
      count: 4,
      speed: 0.24,
      template: proton,
      steps: [1, 2],
    }),
    pathFlow({
      curve: curve([
        [12, 6.2, 1.5],
        [12, 2.4, 1.5],
        [12, -1.4, 1.5],
        [12, -3.6, 1.3],
      ]),
      count: 5,
      speed: 0.26,
      template: proton,
      steps: [4],
    }),
  );

  const poolItems: Array<{ mesh: THREE.Mesh; base: THREE.Vector3; phase: number }> = [];
  const pool = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const mesh = proton.clone(true) as THREE.Mesh;
    const base = new THREE.Vector3(-19 + ((i * 7) % 30), 4.2 + ((i * 5) % 4) * 1.1, -0.6 + ((i * 3) % 3) * 0.6);
    mesh.position.copy(base);
    pool.add(mesh);
    poolItems.push({ mesh, base, phase: i * 0.7 });
  }
  group.add(pool);
  flows.push({
    steps: [2, 4],
    update(t, emphasis) {
      for (const item of poolItems) {
        item.mesh.position.set(
          item.base.x + Math.sin(t * 0.9 + item.phase) * 0.35,
          item.base.y + Math.cos(t * 1.1 + item.phase) * 0.3,
          item.base.z,
        );
        item.mesh.scale.setScalar(emphasis);
      }
    },
  });

  // 电子传递链：发光电子带着拖尾沿膜流动。
  flows.push(
    pathFlow({
      curve: curve([
        [-15, 0.3, 1.7],
        [-10.5, 0.3, 1.7],
        [-6, 0.3, 1.7],
        [-1.5, 1.9, 1.5],
        [3, 0.3, 1.7],
        [3, -1.9, 1.3],
      ]),
      count: 8,
      speed: 0.14,
      template: bead(COLORS.coral, 0.36, 0.35),
      steps: [2, 3],
      trail: 4,
      glow: 2.4,
    }),
  );

  // ATP 与 NADPH 流向基质，ADP 回来。
  flows.push(
    pathFlow({
      curve: curve([
        [12, -3.7, 1.2],
        [8.5, -6.6, 1],
        [4.2, -8.8, 0.8],
      ]),
      count: 4,
      speed: 0.22,
      template: bead(COLORS.butter, 0.46, 0.4),
      steps: [4, 6],
      glow: 2.2,
    }),
    pathFlow({
      curve: curve([
        [3, -2.7, 1.2],
        [1.4, -5.8, 1],
        [0.2, -8.2, 0.8],
      ]),
      count: 4,
      speed: 0.22,
      template: bead(COLORS.leaf, 0.46),
      steps: [3, 6],
    }),
    pathFlow({
      curve: curve([
        [5.5, -8.2, 0.6],
        [9, -5.4, 0.8],
        [11.4, -3.4, 1],
      ]),
      count: 3,
      speed: 0.18,
      template: bead(COLORS.card, 0.3),
      steps: [4, 6],
    }),
  );

  // --------------------------------------------------------- 卡尔文循环
  if (opts.calvin) {
    const rubisco = new THREE.Group();
    for (const [dx, dy, r] of [
      [0, 0, 0.95],
      [0.9, 0.35, 0.7],
    ] as Array<[number, number, number]>) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), toon(COLORS.lavender));
      lobe.position.set(dx, dy, 0);
      addOutline(lobe, 0.08);
      rubisco.add(lobe);
    }
    rubisco.position.set(-6.4, -8.0, 0.4);
    group.add(rubisco);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.09, 8, 64), inkMaterial());
    ring.position.set(-2, -9.5, 0);
    group.add(ring);

    const token = (color: number, radius: number) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.34, 20), toon(color));
      disc.rotation.x = Math.PI / 2;
      addOutline(disc, 0.07);
      const holder = new THREE.Group();
      holder.add(disc);
      return holder;
    };

    flows.push(
      pathFlow({
        curve: curve([
          [-15, -9.5, 0.6],
          [-10.5, -9.2, 0.6],
          [-6.9, -9.5, 0.6],
        ]),
        count: 3,
        speed: 0.2,
        template: molecule(COLORS.coral, 0.42, 0.28),
        steps: [5],
      }),
      pathFlow({
        curve: new THREE.CatmullRomCurve3(arcPoints(-2, -9.5, 4.6, Math.PI, 0, 10, 0.5)),
        count: 3,
        speed: 0.1,
        template: token(COLORS.mint, 0.62),
        steps: [5, 6],
        fade: false,
      }),
      pathFlow({
        curve: new THREE.CatmullRomCurve3(arcPoints(-2, -9.5, 4.6, 0, -Math.PI, 10, 0.5)),
        count: 3,
        speed: 0.1,
        template: token(COLORS.leaf, 0.76),
        steps: [7],
        fade: false,
      }),
    );

    const sugar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.36, 6), toon(COLORS.butter));
    sugar.rotation.x = Math.PI / 2;
    addOutline(sugar, 0.08);
    const sugarHolder = new THREE.Group();
    sugarHolder.add(sugar);
    flows.push(
      pathFlow({
        curve: curve([
          [2.6, -9.5, 0.6],
          [1.2, -13, 0.6],
          [-1, -17.6, 0.6],
        ]),
        count: 2,
        speed: 0.16,
        template: sugarHolder,
        steps: [6, 7],
      }),
    );
  }

  // 移动载体在膜内往返，ATP 合酶旋转。
  flows.push({
    steps: [2],
    update(t, emphasis) {
      pq.position.set(-10.5 + Math.sin(t * 1.1) * 2.6, 0.3, 1.6);
      pc.position.set(-1.5 + Math.sin(t * 1.1 + 1.2) * 2.6, 1.9, 1.5);
      pq.scale.setScalar(emphasis);
      pc.scale.setScalar(emphasis);
    },
  });

  const causticsMap = caustics.material.map as THREE.CanvasTexture;

  return {
    group,
    labels: opts.calvin ? [...MEMBRANE_LABELS, ...CALVIN_LABELS] : MEMBRANE_LABELS.filter((l) => l.steps.some((n) => n <= 4)),
    highlights: HIGHLIGHTS,
    update(t: number, activeStep: number) {
      for (const flow of flows) {
        const emphasis = activeStep > 0 && flow.steps.includes(activeStep) ? 1.35 : 1;
        flow.update(t, emphasis);
      }
      clock.value=t;
      updateLipids(t);
      // 蛋白复合体在膜里缓慢漂移。
      for (const d of drifters) d.obj.position.x = d.baseX + Math.sin(t * 0.3 + d.phase) * 0.28;
      // 捕光天线随光子闪烁。
      const flash = 0.5 + 0.5 * Math.sin(t * 5.2);
      ps2Antenna.mat.userData.pulse = 0.15 + 0.5 * flash * flash;
      ps1Antenna.mat.userData.pulse = 0.15 + 0.5 * (1 - flash) * (1 - flash);
      // The c ring and the central shaft rotate inside the stationary CF1 head.
      const spin = t * 1.1;
      for(let i=0;i<cf1.children.length;i++){
        const q=1+.07*Math.cos(spin*3+i*Math.PI/3);
        cf1.children[i].scale.y=q;
      }
      cRing.rotation.y = spin;
      stalk.rotation.y = spin;
      causticsMap.offset.x = (t * 0.02) % 1;
    },
  };
}
