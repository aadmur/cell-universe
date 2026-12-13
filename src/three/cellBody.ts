import * as THREE from 'three';
import { buildCap, buildRevolved, cupProfile, rectProfile } from './build';
import { addOutline, inkMaterial, toon } from './materials';
import {
  CELL,
  COLORS,
  CUT_END,
  CUT_START,
  CYTOSOL,
  MEMBRANE,
  VACUOLE,
  WALL,
  deg,
  hexRadial,
  onHex,
  vacuoleRadial,
} from './palette';
import { getFibreTexture } from './textures';

export interface CellBody {
  group: THREE.Group;
  vacuole: THREE.Group;
  update(t: number): void;
}

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** Cylinder stretched between two points. */
export function tubeBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
): THREE.BufferGeometry {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(radius, radius, len, 10, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

/** Rescale a geometry's UVs so the shared grain map keeps one density. */
export function uvWorld(
  geometry: THREE.BufferGeometry,
  su: number,
  sv: number,
): THREE.BufferGeometry {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geometry;
}

interface Gate {
  left: THREE.Mesh;
  right: THREE.Mesh;
  centre: THREE.Vector3;
  tangent: THREE.Vector3;
  phase: number;
}

interface Traveller {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  phase: number;
  speed: number;
}

export function buildCellBody(): CellBody {
  const group = new THREE.Group();
  group.name = 'cell-body';

  // ------------------------------------------------------------------ wall
  const wallProfile = cupProfile({
    rOut: WALL.rOut,
    rIn: WALL.rIn,
    yB: CELL.yBottom,
    yT: CELL.yTop,
    tB: CELL.wallThickness,
    tT: CELL.wallThickness,
    crOut: 2.2,
    crIn: 1.2,
  });
  const wall = buildRevolved({
    profile: wallProfile,
    thetaStart: CUT_START,
    thetaLength: CELL.cutLength,
    radial: hexRadial,
    segments: 96,
    rims: true,
    rimRadius: 0.15,
  });
  const wallMesh = new THREE.Mesh(wall.side, toon(COLORS.butter, { map: getFibreTexture() }));
  wallMesh.name = 'cell-wall';
  addOutline(wallMesh, 0.34);
  group.add(wallMesh);

  const wallCapMat = toon(COLORS.wallCut, { side: THREE.DoubleSide });
  for (const cap of [wall.capStart, wall.capEnd]) {
    if (cap) group.add(new THREE.Mesh(cap, wallCapMat));
  }
  for (const rim of [wall.rimStart, wall.rimEnd]) {
    if (rim) group.add(new THREE.Mesh(rim, inkMaterial()));
  }

  // -------------------------------------------------------------- membrane
  const membraneProfile = cupProfile({
    rOut: MEMBRANE.rOut,
    rIn: MEMBRANE.rIn,
    yB: MEMBRANE.yB,
    yT: MEMBRANE.yT,
    tB: CELL.membraneThickness,
    tT: CELL.membraneThickness,
    crOut: 1.14,
    crIn: 0.7,
  });
  const membrane = buildRevolved({
    profile: membraneProfile,
    thetaStart: CUT_START,
    thetaLength: CELL.cutLength,
    radial: hexRadial,
    segments: 96,
    rims: true,
    rimRadius: 0.09,
  });
  const membraneMesh = new THREE.Mesh(membrane.side, toon(COLORS.coral));
  membraneMesh.name = 'plasma-membrane';
  group.add(membraneMesh);
  const membraneCapMat = toon(COLORS.membraneCut, { side: THREE.DoubleSide });
  for (const cap of [membrane.capStart, membrane.capEnd]) {
    if (cap) group.add(new THREE.Mesh(cap, membraneCapMat));
  }
  for (const rim of [membrane.rimStart, membrane.rimEnd]) {
    if (rim) group.add(new THREE.Mesh(rim, inkMaterial()));
  }

  // --------------------------------------------------------------- cytosol
  const cytosolProfile = rectProfile({
    r0: CYTOSOL.rIn,
    r1: CYTOSOL.rOut,
    yB: CYTOSOL.yB,
    yT: CYTOSOL.yT,
    cr: 0.6,
  });
  const cytosol = buildRevolved({
    profile: cytosolProfile,
    thetaStart: CUT_START,
    thetaLength: CELL.cutLength,
    radial: hexRadial,
    segments: 96,
    rims: true,
    rimRadius: 0.09,
  });
  const cytosolMesh = new THREE.Mesh(cytosol.side, toon(COLORS.cytosol));
  cytosolMesh.name = 'cytosol';
  group.add(cytosolMesh);
  const cytosolCapMat = toon(COLORS.cytosol, { side: THREE.DoubleSide });
  for (const cap of [cytosol.capStart, cytosol.capEnd]) {
    if (cap) group.add(new THREE.Mesh(cap, cytosolCapMat));
  }
  for (const rim of [cytosol.rimStart, cytosol.rimEnd]) {
    if (rim) group.add(new THREE.Mesh(rim, inkMaterial()));
  }

  // --------------------------------------------------------------- vacuole
  const vacuole = new THREE.Group();
  vacuole.name = 'vacuole';
  const vacProfile = rectProfile({
    r0: 0,
    r1: VACUOLE.radius,
    yB: VACUOLE.yB,
    yT: VACUOLE.yT,
    cr: VACUOLE.corner,
    seg: 8,
  });
  const vac = buildRevolved({
    profile: vacProfile,
    thetaStart: CUT_START,
    thetaLength: CELL.cutLength,
    radial: vacuoleRadial,
    segments: 96,
    rims: true,
    rimRadius: 0.15,
    rimOpen: true,
  });
  const vacMesh = new THREE.Mesh(vac.side, toon(COLORS.tonoplast));
  addOutline(vacMesh, 0.3);
  vacuole.add(vacMesh);

  const sapProfile = rectProfile({
    r0: 0,
    r1: VACUOLE.radius - 0.6,
    yB: VACUOLE.yB + 0.6,
    yT: VACUOLE.yT - 0.6,
    cr: VACUOLE.corner - 0.6,
    seg: 8,
  });
  const tonoplastCapMat = toon(COLORS.tonoplast, { side: THREE.DoubleSide });
  const sapCapMat = toon(COLORS.sap, { side: THREE.DoubleSide });
  const cutAngles: Array<[number, 1 | -1]> = [
    [CUT_START, 1],
    [CUT_END, -1],
  ];
  for (const [theta, sign] of cutAngles) {
    vacuole.add(new THREE.Mesh(buildCap(vacProfile, theta, vacuoleRadial, sign), tonoplastCapMat));
    vacuole.add(new THREE.Mesh(buildCap(sapProfile, theta, vacuoleRadial, sign, 0.06), sapCapMat));
  }
  for (const rim of [vac.rimStart, vac.rimEnd]) {
    if (rim) vacuole.add(new THREE.Mesh(rim, inkMaterial()));
  }
  group.add(vacuole);

  // ------------------------------------ plasmodesmata and channels on the cuts
  const travellers: Traveller[] = [];
  const gates: Gate[] = [];
  const channelMat = toon(COLORS.coral);
  const beadGeo = new THREE.SphereGeometry(0.2, 10, 8);
  const beadMat = toon(COLORS.butter, { emissive: COLORS.butter, emissiveIntensity: 0.25 });

  for (const thetaDeg of [45, 135]) {
    const t = deg(thetaDeg);
    const radial = new THREE.Vector3(Math.cos(t), 0, Math.sin(t));
    const tangent = new THREE.Vector3(-Math.sin(t), 0, Math.cos(t));
    const normal = new THREE.Vector3(Math.sin(t), 0, -Math.cos(t));
    if (thetaDeg === 45) normal.negate();
    const basis = new THREE.Matrix4().makeBasis(
      tangent,
      radial,
      new THREE.Vector3().crossVectors(tangent, radial),
    );
    const cutQuat = new THREE.Quaternion().setFromRotationMatrix(basis);

    for (const y of [-10.5, -4, 2.5, 9]) {
      const a = onHex(thetaDeg, 18.9, y);
      const b = onHex(thetaDeg, 20.8, y);
      const channel = new THREE.Mesh(tubeBetween(a, b, 0.17), channelMat);
      channel.position.addScaledVector(normal, 0.05);
      group.add(channel);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.08, 8, 18), inkMaterial());
      ring.position.copy(b).addScaledVector(normal, 0.05);
      ring.quaternion.setFromUnitVectors(Z, radial);
      group.add(ring);

      const bead = new THREE.Mesh(beadGeo, beadMat);
      group.add(bead);
      travellers.push({
        mesh: bead,
        from: a.clone().addScaledVector(normal, 0.22),
        to: b.clone().addScaledVector(normal, 0.22).addScaledVector(radial, 1.1),
        phase: Math.abs(y) * 0.37 + thetaDeg * 0.01,
        speed: 0.45,
      });
    }

    for (const y of [-10, -6, -2, 2, 6, 10]) {
      const centre = onHex(thetaDeg, (MEMBRANE.rIn + MEMBRANE.rOut) / 2, y).addScaledVector(
        normal,
        0.12,
      );
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 1.25, 12),
        toon(COLORS.butter),
      );
      barrel.quaternion.copy(cutQuat);
      barrel.position.copy(centre);
      addOutline(barrel, 0.08);
      group.add(barrel);

      const gateGeo = new THREE.BoxGeometry(0.14, 0.5, 0.46);
      const left = new THREE.Mesh(gateGeo, inkMaterial());
      const right = new THREE.Mesh(gateGeo, inkMaterial());
      left.quaternion.copy(cutQuat);
      right.quaternion.copy(cutQuat);
      group.add(left, right);
      gates.push({ left, right, centre, tangent: tangent.clone(), phase: y * 0.4 + thetaDeg * 0.02 });

      const bead = new THREE.Mesh(beadGeo, toon(COLORS.mint));
      group.add(bead);
      travellers.push({
        mesh: bead,
        from: centre.clone().addScaledVector(radial, -1.6),
        to: centre.clone().addScaledVector(radial, 1.6),
        phase: y * 0.21 + thetaDeg * 0.013,
        speed: 0.6,
      });
    }
  }

  // ------------------------------- channel proteins on the floor membrane
  for (const thetaDeg of [62, 80, 100, 118]) {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 1.1, 12),
      toon(COLORS.butter),
    );
    barrel.position.set(
      11 * Math.cos(deg(thetaDeg)),
      MEMBRANE.yB + CELL.membraneThickness + 0.35,
      11 * Math.sin(deg(thetaDeg)),
    );
    addOutline(barrel, 0.08);
    group.add(barrel);
  }

  // --------------------------------- plasmodesmata pores on the outer wall
  const poreSpots: Array<{ pos: THREE.Vector3; normal: THREE.Vector3; phase: number }> = [];
  const faceColumns: Array<{ centre: number; cols: number[] }> = [
    { centre: 0, cols: [-20, -8, 8, 20] },
    { centre: 60, cols: [-21] },
    { centre: 120, cols: [21] },
    { centre: 180, cols: [-20, -8, 8, 20] },
    { centre: 240, cols: [-20, -8, 8, 20] },
    { centre: 300, cols: [-20, -8, 8, 20] },
  ];
  const rows = [-12, -7.2, -2.4, 2.4, 7.2, 12];
  for (const face of faceColumns) {
    const normal = new THREE.Vector3(Math.cos(deg(face.centre)), 0, Math.sin(deg(face.centre)));
    for (const col of face.cols) {
      for (const y of rows) {
        poreSpots.push({
          pos: onHex(face.centre + col, WALL.rOut, y),
          normal,
          phase: (face.centre + col) * 0.05 + y * 0.3,
        });
      }
    }
  }

  const rings = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.36, 0.085, 8, 20),
    inkMaterial(),
    poreSpots.length,
  );
  const discs = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.3, 18),
    toon(COLORS.coral, { side: THREE.DoubleSide }),
    poreSpots.length,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const tmp = new THREE.Vector3();
  poreSpots.forEach((pore, i) => {
    q.setFromUnitVectors(Z, pore.normal);
    m.compose(tmp.copy(pore.pos).addScaledVector(pore.normal, 0.06), q, s);
    rings.setMatrixAt(i, m);
    m.compose(tmp.copy(pore.pos).addScaledVector(pore.normal, 0.03), q, s);
    discs.setMatrixAt(i, m);
  });
  rings.instanceMatrix.needsUpdate = true;
  discs.instanceMatrix.needsUpdate = true;
  group.add(rings, discs);

  for (let i = 0; i < 12; i++) {
    const pore = poreSpots[(i * 7 + 3) % poreSpots.length];
    const bead = new THREE.Mesh(beadGeo, beadMat);
    group.add(bead);
    travellers.push({
      mesh: bead,
      from: pore.pos.clone().addScaledVector(pore.normal, -1.4),
      to: pore.pos.clone().addScaledVector(pore.normal, 1.5),
      phase: i * 0.61,
      speed: 0.5,
    });
  }

  function update(t: number): void {
    // Turgor breathing of the vacuole.
    const breath = 1 + 0.012 * Math.sin(t * 0.9) + 0.004 * Math.sin(t * 2.3);
    vacuole.scale.set(breath, 1 + (breath - 1) * 0.6, breath);

    // Channel gates slide open and shut.
    for (const gate of gates) {
      const open = 0.5 + 0.5 * Math.sin(t * 1.8 + gate.phase);
      const offset = 0.16 + open * 0.22;
      gate.left.position.copy(gate.centre).addScaledVector(gate.tangent, -offset);
      gate.right.position.copy(gate.centre).addScaledVector(gate.tangent, offset);
    }

    // Small molecules shuttle through channels and plasmodesmata.
    for (const tr of travellers) {
      const k = 0.5 + 0.5 * Math.sin(t * tr.speed * 2 + tr.phase);
      tr.mesh.position.lerpVectors(tr.from, tr.to, k);
      tr.mesh.scale.setScalar(0.8 + 0.3 * Math.sin(t * 3 + tr.phase));
    }

    // Plasmodesmata gate on the outer wall.
    for (let i = 0; i < poreSpots.length; i++) {
      const pore = poreSpots[i];
      const open = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + pore.phase));
      s.set(open, open, 1);
      tmp.copy(pore.pos).addScaledVector(pore.normal, 0.03);
      m.compose(tmp, q.setFromUnitVectors(Z, pore.normal), s);
      discs.setMatrixAt(i, m);
    }
    discs.instanceMatrix.needsUpdate = true;
  }

  update(0);
  return { group, vacuole, update };
}
