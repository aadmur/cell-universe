import * as THREE from 'three';
import { buildLoopTube } from './build';
import { uvWorld } from './cellBody';
import { addOutline, inkMaterial, toon } from './materials';
import { COLORS, deg, hexRadial, onHex, polar, streamPoint } from './palette';
import { getGranaTexture, mulberry32 } from './textures';

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** three.js sphere convention: phi sweeps around Y, theta from the top. */
function spherePoint(r: number, phi: number, theta: number, out = new THREE.Vector3()): THREE.Vector3 {
  return out.set(
    -r * Math.cos(phi) * Math.sin(theta),
    r * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

export interface Organelle {
  group: THREE.Group;
  anchor: THREE.Vector3;
  update(t: number): void;
}

// ---------------------------------------------------------------- nucleus

export function buildNucleus(): Organelle & { centre: THREE.Vector3 } {
  const group = new THREE.Group();
  group.name = 'nucleus';
  const R = 4.4;
  const cutStart = deg(135);
  const cutLength = deg(270);

  const envelopeGeo = uvWorld(
    new THREE.SphereGeometry(R, 48, 32, cutStart, cutLength),
    Math.PI * 2 * R,
    Math.PI * R,
  );
  const envelope = new THREE.Mesh(envelopeGeo, toon(COLORS.lavender));
  addOutline(envelope, 0.2);
  group.add(envelope);

  const capMat = toon(COLORS.nucleoplasm, { side: THREE.DoubleSide });
  const caps: Array<{ phi: number; start: boolean }> = [
    { phi: cutStart, start: true },
    { phi: cutStart + cutLength, start: false },
  ];
  for (const cap of caps) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(R, 40, -Math.PI / 2, Math.PI), capMat);
    mesh.rotation.y = cap.phi + Math.PI;
    group.add(mesh);
  }

  // Nucleolus, cut by the same wedge.
  const nucleolus = new THREE.Group();
  nucleolus.position.set(0, -1.0, 0);
  const nucleolusMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 24, 16, cutStart, cutLength),
    toon(COLORS.nucleolus),
  );
  nucleolus.add(nucleolusMesh);
  const nucleolusCapMat = toon(COLORS.nucleolus, { side: THREE.DoubleSide });
  for (const cap of caps) {
    const normal = cap.start
      ? new THREE.Vector3(-Math.sin(cap.phi), 0, -Math.cos(cap.phi))
      : new THREE.Vector3(Math.sin(cap.phi), 0, Math.cos(cap.phi));
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 28, -Math.PI / 2, Math.PI),
      nucleolusCapMat,
    );
    mesh.rotation.y = cap.phi + Math.PI;
    mesh.position.copy(normal).multiplyScalar(0.05);
    nucleolus.add(mesh);
  }
  group.add(nucleolus);

  // Chromatin loops drifting on the cut faces.
  const loops: Array<{ mesh: THREE.Mesh; base: THREE.Vector3; speed: number }> = [];
  const loopSpots: Array<[number, number, number]> = [
    [2.3, 1.5, 0.8],
    [3.0, -1.0, 0.62],
    [1.5, -2.5, 0.7],
    [2.4, 3.1, 0.55],
  ];
  for (const cap of caps) {
    const dir = new THREE.Vector3(-Math.cos(cap.phi), 0, Math.sin(cap.phi));
    const normal = cap.start
      ? new THREE.Vector3(-Math.sin(cap.phi), 0, -Math.cos(cap.phi))
      : new THREE.Vector3(Math.sin(cap.phi), 0, Math.cos(cap.phi));
    const basis = new THREE.Matrix4().makeBasis(dir, UP, new THREE.Vector3().crossVectors(dir, UP));
    const quat = new THREE.Quaternion().setFromRotationMatrix(basis);
    for (const [a, b, size] of loopSpots) {
      const geo = new THREE.TorusKnotGeometry(size, 0.07, 48, 6, 2, 3);
      geo.scale(1, 1, 0.32);
      const mesh = new THREE.Mesh(geo, toon(COLORS.chromatin));
      mesh.quaternion.copy(quat);
      const base = dir
        .clone()
        .multiplyScalar(a)
        .addScaledVector(UP, b)
        .addScaledVector(normal, 0.16);
      mesh.position.copy(base);
      group.add(mesh);
      loops.push({ mesh, base, speed: 0.25 + Math.abs(a) * 0.07 });
    }
  }

  // Nuclear pores on the kept envelope.
  const porePoints: THREE.Vector3[] = [];
  const total = 96;
  for (let i = 0; i < total; i++) {
    const y = 1 - (2 * (i + 0.5)) / total;
    const phi = (i * 2.399963) % (Math.PI * 2);
    const wrapped = phi < deg(45) ? phi + Math.PI * 2 : phi;
    if (wrapped > deg(45) && wrapped < deg(135)) continue;
    if (Math.abs(y) > 0.92) continue;
    porePoints.push(spherePoint(R, wrapped, Math.acos(y)));
  }
  const pores = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.26, 0.07, 8, 16),
    toon(COLORS.butter),
    porePoints.length,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  porePoints.forEach((p, i) => {
    const dir = p.clone().normalize();
    q.setFromUnitVectors(Z, dir);
    m.compose(dir.clone().multiplyScalar(R + 0.03), q, one);
    pores.setMatrixAt(i, m);
  });
  pores.instanceMatrix.needsUpdate = true;
  group.add(pores);

  // mRNA beads shuttling out through the pores.
  const mrna: Array<{ mesh: THREE.Mesh; dir: THREE.Vector3; phase: number }> = [];
  for (let i = 0; i < 7; i++) {
    const dir = porePoints[(i * 9 + 2) % porePoints.length].clone().normalize();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), toon(COLORS.coral));
    group.add(mesh);
    mrna.push({ mesh, dir, phase: i * 0.83 });
  }

  const centre = polar(108, 11, 5.2);
  group.position.copy(centre);

  const anchor = centre.clone().add(new THREE.Vector3(0, 5.2, 0));
  const tmp = new THREE.Vector3();

  function update(t: number): void {
    for (const loop of loops) {
      loop.mesh.rotateZ(0.004 * loop.speed * 6);
      loop.mesh.position
        .copy(loop.base)
        .addScaledVector(UP, Math.sin(t * loop.speed * 2 + loop.base.x) * 0.12);
    }
    for (const bead of mrna) {
      const k = (t * 0.32 + bead.phase) % 1;
      tmp.copy(bead.dir).multiplyScalar(R * (0.86 + k * 0.75));
      bead.mesh.position.copy(tmp);
      bead.mesh.scale.setScalar(0.7 + 0.5 * Math.sin(k * Math.PI));
    }
  }

  return { group, anchor, centre, update };
}

// ------------------------------------------------------------ chloroplast

export function buildChloroplast(cut: boolean, seed = 1): Organelle {
  const group = new THREE.Group();
  group.name = 'chloroplast';
  const rand = mulberry32(seed);
  const glints: Array<{ mesh: THREE.Mesh; phase: number }> = [];

  if (!cut) {
    const geo = new THREE.SphereGeometry(1, 28, 18);
    geo.scale(2.5, 0.85, 1.35);
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) / 5 + 0.5, pos.getZ(i) / 2.7 + 0.5);
    }
    const body = new THREE.Mesh(geo, toon(COLORS.leaf, { map: getGranaTexture() }));
    addOutline(body, 0.13);
    group.add(body);
    for (let i = 0; i < 3; i++) {
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 6),
        toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.4 }),
      );
      glint.position.set((rand() - 0.5) * 3, 0.82, (rand() - 0.5) * 1.2);
      group.add(glint);
      glints.push({ mesh: glint, phase: rand() * 6.28 });
    }
  } else {
    const half = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    half.scale(2.5, 0.85, 1.35);
    const body = new THREE.Mesh(uvWorld(half, 12, 6), toon(COLORS.leaf));
    addOutline(body, 0.14);
    group.add(body);

    const faceGeo = new THREE.CircleGeometry(1, 40);
    faceGeo.rotateX(-Math.PI / 2);
    faceGeo.scale(2.5, 1, 1.35);
    group.add(new THREE.Mesh(faceGeo, toon(COLORS.stroma)));

    // Thylakoid grana: stacks of discs, linked by stroma lamellae.
    const stacks: THREE.Vector3[] = [];
    const granumMat = toon(COLORS.granum, {
      emissive: COLORS.butter,
      emissiveIntensity: 1,
      theater: { emissiveIntensity: 1.1 },
    });
    const lamellaMat = toon(COLORS.granum);
    for (let i = 0; i < 5; i++) {
      const x = -1.7 + i * 0.85 + (rand() - 0.5) * 0.2;
      const z = (i % 2 === 0 ? -0.42 : 0.42) + (rand() - 0.5) * 0.12;
      stacks.push(new THREE.Vector3(x, 0, z));
      const discs = 3 + (i % 2);
      for (let d = 0; d < discs; d++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), granumMat);
        disc.position.set(x, 0.08 + d * 0.11, z);
        group.add(disc);
      }
    }
    for (let i = 0; i < stacks.length - 1; i++) {
      const a = stacks[i];
      const b = stacks[i + 1];
      const len = a.distanceTo(b);
      const lamella = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.2), lamellaMat);
      lamella.position.copy(a).add(b).multiplyScalar(0.5).setY(0.16);
      lamella.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      group.add(lamella);
    }

    // Electron glow travelling along the lamellae.
    const electron = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.6 }),
    );
    group.add(electron);
    const path = new THREE.CatmullRomCurve3(
      stacks.map((s) => new THREE.Vector3(s.x, 0.3, s.z)),
      false,
    );

    const anchor = new THREE.Vector3();
    function update(t: number): void {
      const flicker = 0.5 + 0.5 * Math.sin(t * 4.2);
      granumMat.userData.pulse = 0.15 + 0.5 * flicker * flicker;
      const u = (t * 0.35) % 1;
      path.getPointAt(u, electron.position);
      electron.scale.setScalar(0.8 + 0.4 * Math.sin(t * 6));
      for (const glint of glints) {
        glint.mesh.scale.setScalar(0.6 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.4 + glint.phase)));
      }
    }
    return { group, anchor, update };
  }

  const anchor = new THREE.Vector3();
  function update(t: number): void {
    for (const glint of glints) {
      glint.mesh.scale.setScalar(0.6 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.4 + glint.phase)));
    }
  }
  return { group, anchor, update };
}

// ----------------------------------------------------------- mitochondrion

export function buildMitochondrion(cut: boolean, seed = 1): Organelle {
  const group = new THREE.Group();
  group.name = 'mitochondrion';
  const rand = mulberry32(seed);
  const sparks: Array<{ mesh: THREE.Mesh; base: THREE.Vector3; phase: number }> = [];

  if (!cut) {
    const geo = uvWorld(new THREE.CapsuleGeometry(0.55, 1.3, 8, 16), 6, 3);
    geo.rotateZ(Math.PI / 2);
    const body = new THREE.Mesh(geo, toon(COLORS.mito));
    addOutline(body, 0.12);
    group.add(body);
    for (let i = 0; i < 3; i++) {
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.5 }),
      );
      const base = new THREE.Vector3((rand() - 0.5) * 1.6, 0.62, (rand() - 0.5) * 0.5);
      spark.position.copy(base);
      group.add(spark);
      sparks.push({ mesh: spark, base, phase: rand() * 6.28 });
    }
  } else {
    const R = 0.55;
    const half = 0.65;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (Math.PI / 2) * (i / 8);
      pts.push(new THREE.Vector2(R * Math.cos(a), -half + R * Math.sin(a)));
    }
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI / 2) * (i / 8);
      pts.push(new THREE.Vector2(R * Math.cos(a), half + R * Math.sin(a)));
    }
    const lathe = uvWorld(new THREE.LatheGeometry(pts, 20, 0, Math.PI), 6, 3);
    lathe.rotateZ(Math.PI / 2);
    const body = new THREE.Mesh(lathe, toon(COLORS.mito));
    addOutline(body, 0.12);
    group.add(body);

    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)));
    const faceGeo = new THREE.ShapeGeometry(shape);
    faceGeo.rotateY(Math.PI / 2);
    faceGeo.rotateZ(Math.PI / 2);
    group.add(new THREE.Mesh(faceGeo, toon(COLORS.mitoMatrix, { side: THREE.DoubleSide })));

    // Cristae: folded ridges of the inner membrane.
    const cristaMat = toon(COLORS.butter);
    for (let i = 0; i < 7; i++) {
      const x = -0.9 + i * 0.3;
      const crista = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.78), cristaMat);
      crista.position.set(x, 0.18, i % 2 === 0 ? 0.06 : -0.06);
      group.add(crista);
    }
    for (let i = 0; i < 7; i++) {
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.6 }),
      );
      const base = new THREE.Vector3(-0.9 + i * 0.3 + (rand() - 0.5) * 0.1, 0.52, (rand() - 0.5) * 0.6);
      spark.position.copy(base);
      group.add(spark);
      sparks.push({ mesh: spark, base, phase: rand() * 6.28 });
    }
  }

  const anchor = new THREE.Vector3();
  function update(t: number): void {
    for (const spark of sparks) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.5 + spark.phase);
      spark.mesh.scale.setScalar(0.55 + 0.75 * pulse);
      spark.mesh.position.copy(spark.base);
      spark.mesh.position.y += 0.1 * pulse;
      spark.mesh.rotation.y = t * 1.5 + spark.phase;
    }
  }
  return { group, anchor, update };
}

// -------------------------------------------------------------- rough ER

export function buildRoughER(nucleusCentre: THREE.Vector3): Organelle {
  const group = new THREE.Group();
  group.name = 'rough-er';
  group.position.copy(nucleusCentre);
  const radii = [5.4, 6.3, 7.2];
  const phiStart = deg(140);
  const phiLength = deg(110);
  const thetaStart = deg(55);
  const thetaLength = deg(80);
  const sheetMat = toon(COLORS.er, { side: THREE.DoubleSide });
  const rand = mulberry32(77);

  for (const r of radii) {
    const sheet = new THREE.Mesh(
      uvWorld(
        new THREE.SphereGeometry(r, 28, 14, phiStart, phiLength, thetaStart, thetaLength),
        r * 2,
        r * 1.4,
      ),
      sheetMat,
    );
    group.add(sheet);

    const border: THREE.Vector3[] = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      border.push(spherePoint(r, phiStart, thetaStart + (thetaLength * i) / steps));
    }
    for (let i = 1; i <= steps; i++) {
      border.push(spherePoint(r, phiStart + (phiLength * i) / steps, thetaStart + thetaLength));
    }
    for (let i = 1; i <= steps; i++) {
      border.push(spherePoint(r, phiStart + phiLength, thetaStart + thetaLength * (1 - i / steps)));
    }
    for (let i = 1; i < steps; i++) {
      border.push(spherePoint(r, phiStart + phiLength * (1 - i / steps), thetaStart));
    }
    group.add(new THREE.Mesh(buildLoopTube(border, 0.09, true), inkMaterial()));
  }

  // Ribosomes studding the sheets.
  const riboCount = radii.length * 38;
  const ribosomes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    inkMaterial(),
    riboCount,
  );
  const m = new THREE.Matrix4();
  let idx = 0;
  for (const r of radii) {
    for (let i = 0; i < 38; i++) {
      const phi = phiStart + rand() * phiLength;
      const theta = thetaStart + rand() * thetaLength;
      m.makeTranslation(...spherePoint(r + 0.1, phi, theta).toArray());
      ribosomes.setMatrixAt(idx++, m);
    }
  }
  ribosomes.instanceMatrix.needsUpdate = true;
  group.add(ribosomes);

  // Nascent peptide chains strung along the sheets.
  const chains: Array<{
    beads: THREE.Mesh[];
    r: number;
    from: [number, number];
    to: [number, number];
    phase: number;
  }> = [];
  const beadGeo = new THREE.SphereGeometry(0.13, 8, 6);
  for (let i = 0; i < 6; i++) {
    const r = radii[i % radii.length];
    const from: [number, number] = [
      phiStart + rand() * phiLength * 0.6,
      thetaStart + rand() * thetaLength,
    ];
    const to: [number, number] = [from[0] + phiLength * 0.35, from[1] + (rand() - 0.5) * 0.5];
    const beads: THREE.Mesh[] = [];
    for (let b = 0; b < 6; b++) {
      const bead = new THREE.Mesh(
        beadGeo,
        toon(b % 2 === 0 ? COLORS.coral : COLORS.butter),
      );
      group.add(bead);
      beads.push(bead);
    }
    chains.push({ beads, r, from, to, phase: i * 0.37 });
  }

  const anchor = spherePoint(6.4, deg(190), deg(80)).add(nucleusCentre);

  function update(t: number): void {
    for (const chain of chains) {
      const head = (t * 0.16 + chain.phase) % 1;
      chain.beads.forEach((bead, i) => {
        const u = head - i * 0.07;
        if (u < 0 || u > 1) {
          bead.visible = false;
          return;
        }
        bead.visible = true;
        const phi = chain.from[0] + (chain.to[0] - chain.from[0]) * u;
        const theta = chain.from[1] + (chain.to[1] - chain.from[1]) * u;
        spherePoint(chain.r + 0.24, phi, theta, bead.position);
        bead.scale.setScalar(0.75 + 0.35 * Math.sin(t * 5 + i));
      });
    }
  }

  return { group, anchor, update };
}

// -------------------------------------------------------------- smooth ER

export function buildSmoothER(): Organelle {
  const group = new THREE.Group();
  group.name = 'smooth-er';
  const centre = polar(78, 13.6, -1.4);
  group.position.copy(centre);
  const rand = mulberry32(131);
  const tubeMat = toon(COLORS.tubule);
  const curves: THREE.CatmullRomCurve3[] = [];

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rand() * 0.4;
    const lift = (rand() - 0.5) * 1.6;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 1.0, lift * 0.4, Math.sin(a) * 1.0),
      new THREE.Vector3(
        Math.cos(a + 0.5) * 2.0,
        lift,
        Math.sin(a + 0.5) * 2.0,
      ),
      new THREE.Vector3(Math.cos(a + 1.0) * 2.7, lift * 1.4, Math.sin(a + 1.0) * 2.7),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    curves.push(curve);
    const tube = new THREE.Mesh(uvWorld(new THREE.TubeGeometry(curve, 24, 0.3, 8), 8, 2), tubeMat);
    addOutline(tube, 0.09);
    group.add(tube);
  }

  const lipids: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 6),
      toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.45 }),
    );
    group.add(mesh);
    lipids.push({ mesh, curve: curves[i % curves.length], phase: i * 0.29 });
  }

  const anchor = centre.clone().add(new THREE.Vector3(0, 2.4, 0));

  function update(t: number): void {
    for (const lipid of lipids) {
      const u = (t * 0.22 + lipid.phase) % 1;
      lipid.curve.getPointAt(u, lipid.mesh.position);
      lipid.mesh.scale.setScalar(0.7 + 0.5 * Math.sin(u * Math.PI));
    }
  }

  return { group, anchor, update };
}

// ------------------------------------------------------------------ Golgi

export function buildGolgi(): Organelle & { vesicles: THREE.Mesh[] } {
  const group = new THREE.Group();
  group.name = 'golgi';
  const centre = polar(58, 14.4, -3.6);
  const target = onHex(45, 18.9, -3.6);
  const axis = target.clone().sub(centre).normalize();
  group.position.copy(centre);
  group.quaternion.setFromUnitVectors(UP, axis);

  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.1, 0),
    new THREE.Vector2(1.28, 0.05),
    new THREE.Vector2(1.34, 0.11),
    new THREE.Vector2(1.28, 0.17),
    new THREE.Vector2(1.1, 0.22),
    new THREE.Vector2(0, 0.22),
  ];
  const scales = [0.92, 1.06, 1.14, 1.06, 0.92];
  const cisternaMat = toon(COLORS.golgi);
  scales.forEach((scale, i) => {
    const geo = uvWorld(new THREE.LatheGeometry(profile, 28), 8, 2);
    const mesh = new THREE.Mesh(geo, cisternaMat);
    mesh.position.y = -0.82 + i * 0.36;
    mesh.scale.setScalar(scale);
    addOutline(mesh, 0.08);
    group.add(mesh);
  });

  // Vesicles budding from the trans face and heading for the membrane.
  const localTarget = target.clone().sub(centre).applyQuaternion(group.quaternion.clone().invert());
  const vesicles: THREE.Mesh[] = [];
  const vesicleMat = toon(COLORS.mint);
  for (let i = 0; i < 5; i++) {
    const vesicle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), vesicleMat);
    addOutline(vesicle, 0.06);
    group.add(vesicle);
    vesicles.push(vesicle);
  }

  const anchor = centre.clone().add(new THREE.Vector3(0, 2.1, 0));

  function update(t: number): void {
    vesicles.forEach((vesicle, i) => {
      const u = (t * 0.2 + i * 0.2) % 1;
      const start = new THREE.Vector3(Math.cos(i * 1.9) * 0.5, 1.1, Math.sin(i * 1.9) * 0.5);
      if (u < 0.3) {
        // Swelling on the trans face.
        vesicle.position.copy(start);
        vesicle.scale.setScalar(0.25 + (u / 0.3) * 0.75);
      } else {
        const k = (u - 0.3) / 0.7;
        vesicle.position.lerpVectors(start, localTarget, k * k * (3 - 2 * k));
        vesicle.scale.setScalar(1 - 0.55 * k);
      }
    });
  }

  return { group, anchor, vesicles, update };
}

// ----------------------------------------------------------- cytoskeleton

export function buildCytoskeleton(): Organelle {
  const group = new THREE.Group();
  group.name = 'cytoskeleton';
  const microMat = toon(COLORS.microtubule);
  const motors: Array<{
    bead: THREE.Mesh;
    vesicle: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    phase: number;
  }> = [];

  [10.5, 11.9, 13.3].forEach((y, row) => {
    const pts: THREE.Vector3[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const theta = deg(137) + (deg(266) * i) / steps;
      const r = 15.9 * hexRadial(theta);
      pts.push(new THREE.Vector3(r * Math.cos(theta), y + Math.sin(i * 0.4) * 0.12, r * Math.sin(theta)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.075, 6), microMat));

    for (let i = 0; i < 2; i++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), toon(COLORS.butter));
      const vesicle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), toon(COLORS.coral));
      addOutline(vesicle, 0.06);
      group.add(bead, vesicle);
      motors.push({ bead, vesicle, curve, phase: row * 0.31 + i * 0.5 });
    }
  });

  const anchor = new THREE.Vector3(0, 12.2, 0);
  const tmp = new THREE.Vector3();

  function update(t: number): void {
    for (const motor of motors) {
      const u = 0.08 + 0.84 * (0.5 + 0.5 * Math.sin(t * 0.5 + motor.phase * 6));
      motor.curve.getPointAt(u, motor.bead.position);
      motor.curve.getPointAt(Math.min(0.99, u + 0.02), tmp);
      motor.vesicle.position.copy(tmp).y -= 0.34;
      motor.vesicle.scale.setScalar(0.9 + 0.15 * Math.sin(t * 4 + motor.phase * 9));
    }
  }

  return { group, anchor, update };
}

// -------------------------------------------------------------- ribosomes

export function buildRibosomes(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'ribosomes';
  const rand = mulberry32(203);
  const count = 84;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), inkMaterial(), count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const inRoom = i % 3 === 0;
    let p: THREE.Vector3;
    if (inRoom) {
      p = polar(140 + rand() * 260, 2 + rand() * 13, 10.3 + rand() * 4);
    } else {
      p = polar(50 + rand() * 80, 11 + rand() * 6.5, -14 + rand() * 28);
    }
    m.makeTranslation(p.x, p.y, p.z);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);
  return group;
}

// ------------------------------------------------------- streaming vesicles

export function buildStreamVesicles(): Organelle {
  const group = new THREE.Group();
  group.name = 'stream-vesicles';
  const colors = [COLORS.mint, COLORS.coral, COLORS.butter];
  const items: Array<{ mesh: THREE.Mesh; phase: number; speed: number }> = [];
  for (let i = 0; i < 7; i++) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 + (i % 3) * 0.05, 12, 10),
      toon(colors[i % colors.length]),
    );
    addOutline(mesh, 0.06);
    group.add(mesh);
    items.push({ mesh, phase: i * 0.143, speed: 0.03 + (i % 4) * 0.006 });
  }
  const anchor = new THREE.Vector3();
  function update(t: number): void {
    for (const item of items) {
      streamPoint((t * item.speed + item.phase) % 1, item.mesh.position);
    }
  }
  return { group, anchor, update };
}
