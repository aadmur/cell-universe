import * as THREE from 'three';
import type { Organelle } from './organelles';
import { buildLoopTube } from './build';
import { uvWorld } from './cellBody';
import { addOutline, inkMaterial, toon } from './materials';
import { COLORS, WALL, deg, hexRadial, onHex, polar } from './palette';
import { mulberry32 } from './textures';

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** 切面上的局部坐标架：径向、切向、指向切口外侧的法向。 */
function cutFrame(thetaDeg: number) {
  const t = deg(thetaDeg);
  const radial = new THREE.Vector3(Math.cos(t), 0, Math.sin(t));
  const tangent = new THREE.Vector3(-Math.sin(t), 0, Math.cos(t));
  const normal = new THREE.Vector3(Math.sin(t), 0, -Math.cos(t));
  if (thetaDeg === 45) normal.negate();
  return { radial, tangent, normal };
}

interface Shuttle {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  phase: number;
  speed: number;
}

function animateShuttles(items: Shuttle[], t: number): void {
  for (const item of items) {
    const k = (t * item.speed + item.phase) % 1;
    item.mesh.position.lerpVectors(item.from, item.to, k);
    item.mesh.scale.setScalar(0.35 + 0.9 * Math.sin(Math.PI * k));
  }
}

// ------------------------------------------------- 核仁与核膜双层结构

/** 在已有的细胞核上补出双层核膜与核仁里的转录环。 */
export function buildNuclearDetails(nucleus: Organelle & { centre: THREE.Vector3 }): Organelle {
  const group = new THREE.Group();
  group.name = 'nuclear-details';
  group.position.copy(nucleus.centre);
  const R = 4.4;
  const bandMat = toon(COLORS.er, { side: THREE.DoubleSide });
  const gapMat = toon(COLORS.nucleoplasm, { side: THREE.DoubleSide });
  const cutStart = deg(135);
  const cutLength = deg(270);

  for (const cap of [
    { phi: cutStart, start: true },
    { phi: cutStart + cutLength, start: false },
  ]) {
    const normal = cap.start
      ? new THREE.Vector3(-Math.sin(cap.phi), 0, -Math.cos(cap.phi))
      : new THREE.Vector3(Math.sin(cap.phi), 0, Math.cos(cap.phi));
    // 外膜、内膜与两者之间的核周隙。
    for (const [inner, outer, mat, lift] of [
      [R - 0.16, R, bandMat, 0.05],
      [R - 0.3, R - 0.16, gapMat, 0.04],
      [R - 0.44, R - 0.3, bandMat, 0.05],
    ] as Array<[number, number, THREE.Material, number]>) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 40, 1, -Math.PI / 2, Math.PI), mat);
      ring.rotation.y = cap.phi + Math.PI;
      ring.position.copy(normal).multiplyScalar(lift);
      group.add(ring);
    }
  }

  // 核仁里的转录环：rRNA 正在被合成。
  const loops: Array<{ mesh: THREE.Mesh; phase: number; radius: number }> = [];
  for (let i = 0; i < 6; i++) {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.045, 6, 16),
      toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.4 }),
    );
    mesh.rotation.x = Math.PI / 2;
    group.add(mesh);
    loops.push({ mesh, phase: i / 6, radius: 0.75 + (i % 3) * 0.32 });
  }

  const anchor = nucleus.centre.clone().add(new THREE.Vector3(0, -1, 0));

  function update(t: number): void {
    for (const loop of loops) {
      const a = t * 0.9 + loop.phase * Math.PI * 2;
      loop.mesh.position.set(Math.cos(a) * loop.radius, -1 + Math.sin(a * 2) * 0.35, Math.sin(a) * loop.radius);
      loop.mesh.scale.setScalar(0.7 + 0.5 * Math.sin(t * 3 + loop.phase * 9));
    }
  }

  return { group, anchor, update };
}

// ------------------------------------------------- 液泡膜水通道蛋白

export function buildAquaporins(): Organelle {
  const group = new THREE.Group();
  group.name = 'aquaporin';
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 14);
  const waterGeo = new THREE.SphereGeometry(0.13, 8, 6);
  const waterMat = toon(COLORS.mint, { emissive: COLORS.mint, emissiveIntensity: 0.35 });
  const waters: Shuttle[] = [];
  let index = 0;

  for (const thetaDeg of [45, 135]) {
    const { radial, normal } = cutFrame(thetaDeg);
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, radial);
    for (const y of [-9.5, -3.5, 2.5, 8.2]) {
      const centre = polar(thetaDeg, 15.95, y).addScaledVector(normal, 0.16);
      const barrel = new THREE.Mesh(barrelGeo, toon(COLORS.butter));
      barrel.position.copy(centre);
      barrel.quaternion.copy(quat);
      addOutline(barrel, 0.08);
      group.add(barrel);
      // 相邻的通道交替向内、向外输水。
      const outward = index++ % 2 === 0;
      for (let i = 0; i < 3; i++) {
        const mesh = new THREE.Mesh(waterGeo, waterMat);
        group.add(mesh);
        const a = centre.clone().addScaledVector(radial, -1.4).addScaledVector(normal, 0.32);
        const b = centre.clone().addScaledVector(radial, 1.4).addScaledVector(normal, 0.32);
        waters.push({
          mesh,
          from: outward ? a : b,
          to: outward ? b : a,
          phase: i / 3 + Math.abs(y) * 0.11,
          speed: 0.42,
        });
      }
    }
  }

  const anchor = polar(135, 15.95, 2.5).add(new THREE.Vector3(0.6, 0, 0.6));
  return {
    group,
    anchor,
    update: (t) => animateShuttles(waters, t),
  };
}

// ------------------------------------------------- 过氧化物酶体

export function buildPeroxisomes(): Organelle {
  const group = new THREE.Group();
  group.name = 'peroxisome';
  const spots: Array<[number, number, number]> = [
    [75, 17, 9.6],
    [100, 17, -5.4],
    [250, 17, 3],
  ];
  const shuttles: Shuttle[] = [];
  const bodyGeo = new THREE.SphereGeometry(0.78, 20, 14);
  const coreGeo = new THREE.OctahedronGeometry(0.34, 0);
  const beadGeo = new THREE.SphereGeometry(0.12, 8, 6);

  spots.forEach(([theta, r, y], i) => {
    const centre = polar(theta, r, y);
    const body = new THREE.Mesh(bodyGeo, toon(COLORS.coral));
    body.position.copy(centre);
    addOutline(body, 0.1);
    group.add(body);
    // 尿酸氧化酶结晶核。
    const core = new THREE.Mesh(coreGeo, toon(COLORS.butter));
    core.position.copy(centre).add(new THREE.Vector3(0, 0.55, 0.3));
    core.rotation.set(0.4, i, 0.3);
    addOutline(core, 0.05);
    group.add(core);
    // H₂O₂ 进去，H₂O 与 O₂ 出来。
    const inBead = new THREE.Mesh(beadGeo, toon(COLORS.ink));
    const outBead = new THREE.Mesh(beadGeo, toon(COLORS.card));
    group.add(inBead, outBead);
    shuttles.push({
      mesh: inBead,
      from: centre.clone().add(new THREE.Vector3(-1.6, 0.9, 0.6)),
      to: centre.clone(),
      phase: i * 0.33,
      speed: 0.4,
    });
    shuttles.push({
      mesh: outBead,
      from: centre.clone(),
      to: centre.clone().add(new THREE.Vector3(1.6, 1.0, 0.6)),
      phase: i * 0.33 + 0.5,
      speed: 0.4,
    });
  });

  return {
    group,
    anchor: polar(75, 17, 9.6).add(new THREE.Vector3(0, 1.2, 0)),
    update: (t) => animateShuttles(shuttles, t),
  };
}

// ------------------------------------------------- 圆球体 / 油体

export function buildOleosomes(): Organelle {
  const group = new THREE.Group();
  group.name = 'oleosome';
  const spots: Array<[number, number, number, number]> = [
    [85, 17.2, -11, 0.72],
    [115, 17.1, 11.6, 0.62],
    [300, 17, -4, 0.8],
  ];
  const bodies: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const shuttles: Shuttle[] = [];
  const beadGeo = new THREE.SphereGeometry(0.1, 8, 6);

  spots.forEach(([theta, r, y, radius], i) => {
    const centre = polar(theta, r, y);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 14), toon(COLORS.butter));
    mesh.position.copy(centre);
    addOutline(mesh, 0.09);
    group.add(mesh);
    bodies.push({ mesh, phase: i * 1.7 });
    const bead = new THREE.Mesh(beadGeo, toon(COLORS.coral));
    group.add(bead);
    shuttles.push({
      mesh: bead,
      from: centre.clone(),
      to: centre.clone().add(new THREE.Vector3(0.4, 1.6, 0.5)),
      phase: i * 0.4,
      speed: 0.28,
    });
  });

  return {
    group,
    anchor: polar(85, 17.2, -11).add(new THREE.Vector3(0, 1.1, 0)),
    update(t) {
      for (const body of bodies) {
        body.mesh.scale.setScalar(1 + 0.04 * Math.sin(t * 1.6 + body.phase));
      }
      animateShuttles(shuttles, t);
    },
  };
}

// ------------------------------------------------- 质体家族

export function buildPlastidFamily(): Organelle {
  const group = new THREE.Group();
  group.name = 'plastids';
  const base = new THREE.Vector3(0, -12.4, 15.2);
  const lens = (color: number, length: number, width: number, height: number) => {
    const geo = new THREE.SphereGeometry(1, 24, 16);
    geo.scale(length / 2, height / 2, width / 2);
    const mesh = new THREE.Mesh(geo, toon(color));
    addOutline(mesh, 0.1);
    return mesh;
  };

  // 叶绿体：基粒堆叠。
  const chloroplast = lens(COLORS.leaf, 2.3, 1.3, 0.85);
  chloroplast.position.copy(base).add(new THREE.Vector3(-2.7, 0, 0));
  for (let i = 0; i < 3; i++) {
    for (let d = 0; d < 3; d++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12), toon(COLORS.granum));
      disc.position.set(-0.65 + i * 0.65, 0.3 + d * 0.09, 0);
      chloroplast.add(disc);
    }
  }

  // 白色体：储存淀粉。
  const leucoplast = lens(0xf3ead2, 2.0, 1.2, 0.8);
  leucoplast.position.copy(base);
  for (let i = 0; i < 3; i++) {
    const grain = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), toon(COLORS.card));
    grain.scale.set(1.2, 0.6, 0.9);
    grain.position.set(-0.5 + i * 0.5, 0.26, (i % 2) * 0.2 - 0.1);
    addOutline(grain, 0.04);
    leucoplast.add(grain);
  }

  // 有色体：类胡萝卜素结晶。
  const chromoplast = lens(0xff9a3d, 2.1, 1.25, 0.85);
  chromoplast.position.copy(base).add(new THREE.Vector3(2.7, 0, 0));
  for (let i = 0; i < 4; i++) {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), toon(COLORS.coral));
    crystal.scale.set(1.6, 0.5, 0.5);
    crystal.position.set(-0.6 + i * 0.4, 0.3, (i % 2) * 0.24 - 0.12);
    crystal.rotation.set(0.3, i * 0.7, 0.2);
    chromoplast.add(crystal);
  }

  group.add(chloroplast, leucoplast, chromoplast);
  group.rotation.x = 0.5;

  return {
    group,
    anchor: base.clone().add(new THREE.Vector3(0, 1.2, 0.8)),
    update(t) {
      chloroplast.rotation.y = Math.sin(t * 0.5) * 0.12;
      leucoplast.rotation.y = Math.sin(t * 0.5 + 1) * 0.12;
      chromoplast.rotation.y = Math.sin(t * 0.5 + 2) * 0.12;
    },
  };
}

// ------------------------------------------------- 肌动蛋白丝与马达蛋白

export function buildActin(): Organelle {
  const group = new THREE.Group();
  group.name = 'actin';
  const filamentMat = toon(COLORS.coral);
  const motors: Array<{
    bead: THREE.Mesh;
    vesicle: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    phase: number;
    dir: 1 | -1;
  }> = [];
  const beadGeo = new THREE.SphereGeometry(0.13, 8, 6);
  const vesicleGeo = new THREE.SphereGeometry(0.24, 10, 8);

  const tracks: Array<{ theta: number; y0: number; y1: number; r: number }> = [
    { theta: 143, y0: -12, y1: 12, r: 17.5 },
    { theta: 152, y0: -11, y1: 13, r: 17.3 },
    { theta: 37, y0: -12, y1: 12, r: 17.5 },
    { theta: 28, y0: -11, y1: 13, r: 17.3 },
  ];

  tracks.forEach((track, i) => {
    const pts: THREE.Vector3[] = [];
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const theta = track.theta + Math.sin(u * Math.PI * 3 + i) * 1.6;
      pts.push(onHex(theta, track.r, track.y0 + (track.y1 - track.y0) * u));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.05, 6), filamentMat));
    for (let m = 0; m < 2; m++) {
      const bead = new THREE.Mesh(beadGeo, toon(COLORS.butter));
      const vesicle = new THREE.Mesh(vesicleGeo, toon(COLORS.mint));
      addOutline(vesicle, 0.06);
      group.add(bead, vesicle);
      motors.push({ bead, vesicle, curve, phase: i * 0.27 + m * 0.5, dir: i % 2 === 0 ? 1 : -1 });
    }
  });

  const tmp = new THREE.Vector3();
  const anchor = onHex(143, 17.5, 2);

  return {
    group,
    anchor,
    update(t) {
      for (const motor of motors) {
        const raw = (t * 0.09 + motor.phase) % 1;
        const u = motor.dir === 1 ? raw : 1 - raw;
        motor.curve.getPointAt(u, motor.bead.position);
        motor.curve.getPointAt(Math.min(0.99, u + 0.015), tmp);
        motor.vesicle.position.copy(tmp).addScaledVector(UP, 0.3);
        // 马达蛋白“迈步”：两腿交替摆动。
        motor.bead.scale.set(1 + 0.25 * Math.sin(t * 9 + motor.phase * 7), 1, 1);
      }
    },
  };
}

// ------------------------------------------------- 蛋白酶体

export function buildProteasomes(): Organelle {
  const group = new THREE.Group();
  group.name = 'proteasome';
  const spots: Array<[number, number, number]> = [
    [65, 16.8, 3],
    [125, 16.9, 1],
    [160, 17, -8],
    [20, 17, 6],
  ];
  const shuttles: Shuttle[] = [];
  const coreGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.5, 14);
  const capGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14);
  const beadGeo = new THREE.SphereGeometry(0.09, 6, 5);

  spots.forEach(([theta, r, y], i) => {
    const centre = polar(theta, r, y);
    const core = new THREE.Mesh(coreGeo, toon(COLORS.butter));
    core.position.copy(centre);
    addOutline(core, 0.06);
    group.add(core);
    for (const dy of [0.32, -0.32]) {
      const cap = new THREE.Mesh(capGeo, toon(COLORS.coral));
      cap.position.copy(centre).add(new THREE.Vector3(0, dy, 0));
      addOutline(cap, 0.05);
      group.add(cap);
    }
    // 被泛素标记的底物进去，氨基酸出来。
    const substrate = new THREE.Mesh(beadGeo, toon(COLORS.lavender));
    substrate.scale.setScalar(1.5);
    const product = new THREE.Mesh(beadGeo, toon(COLORS.mint));
    group.add(substrate, product);
    shuttles.push({
      mesh: substrate,
      from: centre.clone().add(new THREE.Vector3(0, 1.5, 0.3)),
      to: centre.clone(),
      phase: i * 0.25,
      speed: 0.36,
    });
    shuttles.push({
      mesh: product,
      from: centre.clone(),
      to: centre.clone().add(new THREE.Vector3(0.3, -1.5, 0.3)),
      phase: i * 0.25 + 0.5,
      speed: 0.36,
    });
  });

  return {
    group,
    anchor: polar(65, 16.8, 3).add(new THREE.Vector3(0, 0.9, 0)),
    update: (t) => animateShuttles(shuttles, t),
  };
}

// ------------------------------------------------- 分泌囊泡与内吞小泡

export function buildVesicleTraffic(): Organelle {
  const group = new THREE.Group();
  group.name = 'vesicles';
  const movers: Array<{
    mesh: THREE.Mesh;
    cage: THREE.Mesh;
    from: THREE.Vector3;
    to: THREE.Vector3;
    phase: number;
    /** 分泌囊泡：到达终点后与膜融合；内吞小泡：从膜上掐下来。 */
    secretory: boolean;
  }> = [];
  const vesicleGeo = new THREE.SphereGeometry(0.26, 12, 10);
  const cageGeo = new THREE.IcosahedronGeometry(0.36, 0);

  const rows: Array<{ y: number; secretory: boolean }> = [
    { y: 1.6, secretory: true },
    { y: 4.2, secretory: true },
    { y: -1.2, secretory: false },
    { y: -5.6, secretory: false },
    { y: -8.6, secretory: true },
  ];

  for (const thetaDeg of [45, 135]) {
    const { normal } = cutFrame(thetaDeg);
    for (const row of rows) {
      const mesh = new THREE.Mesh(vesicleGeo, toon(row.secretory ? COLORS.mint : COLORS.coral));
      addOutline(mesh, 0.06);
      const cage = new THREE.Mesh(cageGeo, new THREE.MeshBasicMaterial({ color: COLORS.ink, wireframe: true }));
      cage.visible = !row.secretory;
      group.add(mesh, cage);
      const inner = onHex(thetaDeg, 14.2, row.y).addScaledVector(normal, 0.5);
      const outer = onHex(thetaDeg, 18.2, row.y).addScaledVector(normal, 0.5);
      movers.push({
        mesh,
        cage,
        from: row.secretory ? inner : outer,
        to: row.secretory ? outer : inner,
        phase: Math.abs(row.y) * 0.13 + thetaDeg * 0.01,
        secretory: row.secretory,
      });
    }
  }

  return {
    group,
    anchor: onHex(135, 16.6, 1.6).add(new THREE.Vector3(0.8, 0, 0.8)),
    update(t) {
      for (const mover of movers) {
        const k = (t * 0.2 + mover.phase) % 1;
        const e = k * k * (3 - 2 * k);
        mover.mesh.position.lerpVectors(mover.from, mover.to, e);
        // 分泌囊泡接近质膜时摊平、融合；内吞小泡刚出芽时较小。
        mover.mesh.scale.setScalar(mover.secretory ? 1 - 0.6 * e * e : 0.45 + 0.55 * e);
        mover.cage.position.copy(mover.mesh.position);
        mover.cage.rotation.set(t * 0.6, t * 0.4, 0);
        mover.cage.scale.setScalar(mover.mesh.scale.x * 1.05);
      }
    },
  };
}

// ------------------------------------------------- 细胞板（分裂期）

/** 一个正在分裂的植物细胞：细胞板由中央向四周生长。 */
export function buildDividingCell(): Organelle & { setProgress(p: number): void } {
  const group = new THREE.Group();
  group.name = 'cell-plate';
  const centre = polar(18, 31, -1);
  group.position.copy(centre);

  const wallProfile = uvWorld(new THREE.CylinderGeometry(9, 9, 17, 6, 1, true, deg(30), deg(300)), 30, 17);
  const wall = new THREE.Mesh(wallProfile, toon(COLORS.butter, { side: THREE.DoubleSide }));
  addOutline(wall, 0.3);
  group.add(wall);
  for (const y of [8.5, -8.5]) {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(9, 6, deg(30)), toon(COLORS.wallCut, { side: THREE.DoubleSide }));
    cap.rotation.x = y > 0 ? -Math.PI / 2 : Math.PI / 2;
    cap.rotation.z = deg(30);
    cap.position.y = y;
    group.add(cap);
  }

  // 两个子细胞核。
  const nuclei: THREE.Mesh[] = [];
  for (const y of [4.6, -4.6]) {
    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), toon(COLORS.lavender));
    nucleus.position.set(0, y, 0);
    addOutline(nucleus, 0.12);
    group.add(nucleus);
    nuclei.push(nucleus);
  }

  // 成膜体微管。
  const phragmo = new THREE.Group();
  const tubuleMat = toon(COLORS.microtubule);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tubule = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), tubuleMat);
    tubule.position.set(Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2);
    phragmo.add(tubule);
  }
  group.add(phragmo);

  // 细胞板：从中心向外生长的一圈小囊泡。
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 28), toon(COLORS.coral));
  addOutline(plate, 0.08);
  group.add(plate);
  const vesicles: THREE.Mesh[] = [];
  const vesicleGeo = new THREE.SphereGeometry(0.24, 10, 8);
  for (let i = 0; i < 16; i++) {
    const vesicle = new THREE.Mesh(vesicleGeo, toon(COLORS.mint));
    group.add(vesicle);
    vesicles.push(vesicle);
  }

  let progress = 0.6;
  function layout(t: number): void {
    const radius = 0.6 + progress * 7.2;
    plate.scale.set(radius, 1, radius);
    phragmo.scale.set(0.45 + progress * 0.9, 1, 0.45 + progress * 0.9);
    vesicles.forEach((vesicle, i) => {
      const a = (i / vesicles.length) * Math.PI * 2 + t * 0.25;
      vesicle.position.set(Math.cos(a) * (radius + 0.5), Math.sin(t * 2 + i) * 0.35, Math.sin(a) * (radius + 0.5));
      vesicle.scale.setScalar(0.6 + 0.5 * Math.sin(t * 3 + i));
    });
    nuclei[0].position.y = 4.6 + progress * 1.6;
    nuclei[1].position.y = -4.6 - progress * 1.6;
  }

  const anchor = centre.clone().add(new THREE.Vector3(0, 0.8, 3));
  group.visible = false;

  return {
    group,
    anchor,
    setProgress(p) {
      progress = Math.min(1, Math.max(0, p));
    },
    update(t) {
      if (!group.visible) return;
      layout(t);
    },
  };
}

// ------------------------------------------------- 纹孔与初生纹孔场

export function buildPits(): Organelle {
  const group = new THREE.Group();
  group.name = 'pit';
  const faces = [0, 60, 120, 180, 240, 300];
  const rows = [-9, -3, 3, 9];
  const spots: Array<{ pos: THREE.Vector3; normal: THREE.Vector3 }> = [];
  for (const face of faces) {
    const normal = new THREE.Vector3(Math.cos(deg(face)), 0, Math.sin(deg(face)));
    for (const y of rows) {
      // 避开已有的胞间连丝孔位。
      spots.push({ pos: onHex(face + (y > 0 ? 9 : -9), WALL.rOut, y + 2.2), normal });
    }
  }
  const rimGeo = new THREE.TorusGeometry(0.9, 0.09, 8, 28);
  const discGeo = new THREE.CircleGeometry(0.86, 24);
  const rims = new THREE.InstancedMesh(rimGeo, inkMaterial(), spots.length);
  const discs = new THREE.InstancedMesh(discGeo, toon(COLORS.card, { side: THREE.DoubleSide }), spots.length);
  const pores = new THREE.InstancedMesh(new THREE.CircleGeometry(0.12, 10), inkMaterial(), spots.length * 4);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1.5, 0.9, 1);
  const one = new THREE.Vector3(1, 1, 1);
  const tmp = new THREE.Vector3();
  spots.forEach((spot, i) => {
    q.setFromUnitVectors(Z, spot.normal);
    m.compose(tmp.copy(spot.pos).addScaledVector(spot.normal, 0.05), q, s);
    rims.setMatrixAt(i, m);
    m.compose(tmp.copy(spot.pos).addScaledVector(spot.normal, 0.03), q, s);
    discs.setMatrixAt(i, m);
    const tangent = new THREE.Vector3().crossVectors(UP, spot.normal).normalize();
    for (let k = 0; k < 4; k++) {
      const ox = ((k % 2) - 0.5) * 0.9;
      const oy = (Math.floor(k / 2) - 0.5) * 0.7;
      m.compose(
        tmp.copy(spot.pos).addScaledVector(spot.normal, 0.07).addScaledVector(tangent, ox).addScaledVector(UP, oy),
        q,
        one,
      );
      pores.setMatrixAt(k * spots.length + i, m);
    }
  });
  for (const mesh of [rims, discs, pores]) {
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }

  const anchor = onHex(0, WALL.rOut, 5.2);
  return {
    group,
    anchor,
    update(t) {
      // 纹孔膜上的小孔缓慢开合。
      const open = 0.75 + 0.25 * Math.sin(t * 1.4);
      s.set(1.5 * open, 0.9 * open, 1);
      spots.forEach((spot, i) => {
        q.setFromUnitVectors(Z, spot.normal);
        m.compose(tmp.copy(spot.pos).addScaledVector(spot.normal, 0.03), q, s);
        discs.setMatrixAt(i, m);
      });
      discs.instanceMatrix.needsUpdate = true;
    },
  };
}

// ------------------------------------------------- 游离核糖体与多聚核糖体

export function buildPolysomes(): Organelle {
  const group = new THREE.Group();
  group.name = 'polysome';
  const rand = mulberry32(311);
  const chains: Array<{
    ribosomes: THREE.Mesh[];
    peptides: THREE.Mesh[];
    curve: THREE.CatmullRomCurve3;
    phase: number;
  }> = [];
  const riboGeo = new THREE.SphereGeometry(0.2, 10, 8);
  const peptideGeo = new THREE.SphereGeometry(0.08, 6, 5);

  const spots: Array<[number, number, number]> = [
    [72, 14, 3.5],
    [104, 15, -1.5],
    [88, 12.5, 10.6],
    [118, 13.5, -8.4],
  ];

  spots.forEach(([theta, r, y], i) => {
    const centre = polar(theta, r, y);
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI * 1.6 + i;
      pts.push(centre.clone().add(new THREE.Vector3(Math.cos(a) * 1.5, Math.sin(a * 1.3) * 0.5, Math.sin(a) * 0.9)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 5), toon(COLORS.coral)));
    const ribosomes: THREE.Mesh[] = [];
    const peptides: THREE.Mesh[] = [];
    for (let k = 0; k < 6; k++) {
      const ribo = new THREE.Mesh(riboGeo, inkMaterial());
      const peptide = new THREE.Mesh(peptideGeo, toon(COLORS.butter));
      group.add(ribo, peptide);
      ribosomes.push(ribo);
      peptides.push(peptide);
    }
    chains.push({ ribosomes, peptides, curve, phase: i * 0.31 + rand() * 0.2 });
  });

  const tmp = new THREE.Vector3();
  return {
    group,
    anchor: polar(72, 14, 3.5).add(new THREE.Vector3(0, 1.2, 0)),
    update(t) {
      for (const chain of chains) {
        chain.ribosomes.forEach((ribo, k) => {
          const u = (t * 0.07 + chain.phase + k / chain.ribosomes.length) % 1;
          chain.curve.getPointAt(u, ribo.position);
          // 新生肽链随翻译进程变长。
          const length = 1 + Math.floor(u * 5);
          chain.curve.getPointAt(Math.min(0.99, u + 0.01), tmp);
          chain.peptides[k].position.copy(tmp).addScaledVector(UP, 0.28);
          chain.peptides[k].scale.setScalar(0.6 + length * 0.28);
        });
      }
    },
  };
}

// ------------------------------------------------- 细胞质环流示踪

/** 沿环流轨道运动的小颗粒，让“细胞质基质与环流”有可看的对象。 */
export function buildCytosolTracers(streamPoint: (u: number, out?: THREE.Vector3) => THREE.Vector3): Organelle {
  const group = new THREE.Group();
  group.name = 'cytosol';
  const rand = mulberry32(97);
  const items: Array<{ mesh: THREE.Mesh; phase: number; speed: number; lift: number }> = [];
  const geo = new THREE.SphereGeometry(0.1, 8, 6);
  for (let i = 0; i < 22; i++) {
    const mesh = new THREE.Mesh(geo, toon(i % 3 === 0 ? COLORS.coral : COLORS.ink));
    group.add(mesh);
    items.push({ mesh, phase: rand(), speed: 0.02 + rand() * 0.012, lift: (rand() - 0.5) * 1.4 });
  }
  const radial = new THREE.Vector3();
  return {
    group,
    anchor: streamPoint(0.3),
    update(t) {
      for (const item of items) {
        streamPoint((t * item.speed + item.phase) % 1, item.mesh.position);
        radial.set(item.mesh.position.x, 0, item.mesh.position.z).normalize();
        item.mesh.position.addScaledVector(radial, item.lift);
      }
    },
  };
}

/** 细胞壁外表面的一圈轮廓线（仅用于整细胞总览的锚点）。 */
export function wallOutline(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 72; i++) {
    const theta = (i / 72) * Math.PI * 2;
    const r = WALL.rOut * hexRadial(theta);
    pts.push(new THREE.Vector3(r * Math.cos(theta), -17, r * Math.sin(theta)));
  }
  return buildLoopTube(pts, 0.12, true);
}
