import * as THREE from 'three';
import type { StructureId } from '../content/types';
import { buildCellBody } from './cellBody';
import {
  buildChloroplast,
  buildCytoskeleton,
  buildGolgi,
  buildMitochondrion,
  buildNucleus,
  buildRibosomes,
  buildRoughER,
  buildSmoothER,
  buildStreamVesicles,
  type Organelle,
} from './organelles';
import {
  buildActin,
  buildAquaporins,
  buildCytosolTracers,
  buildDividingCell,
  buildNuclearDetails,
  buildOleosomes,
  buildPeroxisomes,
  buildPits,
  buildPlastidFamily,
  buildPolysomes,
  buildProteasomes,
  buildVesicleTraffic,
} from './organelles2';
import { onHex, polar, streamPoint } from './palette';

interface Streamer {
  obj: Organelle;
  phase: number;
  speed: number;
  lift: number;
}

export interface Specimen {
  group: THREE.Group;
  update(t: number): void;
  /** 每组结构在标本坐标中的标签锚点。 */
  anchors: Record<StructureId, () => THREE.Vector3>;
  nucleusCentre: THREE.Vector3;
  golgiPosition: THREE.Vector3;
  /** 高尔基体朝向质膜的方向（跟随蛋白质的路径用）。 */
  golgiAxis: THREE.Vector3;
  heroMitochondrion: Organelle;
  /** 分裂期细胞：只在查看“细胞板”时显示。 */
  dividing: Organelle & { setProgress(p: number): void };
  /** 标本里是否带有游走的剖切叶绿体。 */
  hasHeroChloroplast: boolean;
}

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();
const tmpD = new THREE.Vector3();
const basis = new THREE.Matrix4();

/**
 * 完整的植物细胞标本：原有 10 组结构 + 新增 12 组。
 * 坐标单位为微米，细胞直径 40。
 */
export function buildSpecimen(opts: { heroChloroplast?: boolean } = {}): Specimen {
  const group = new THREE.Group();
  group.name = 'specimen';

  const body = buildCellBody();
  const nucleus = buildNucleus();
  const roughER = buildRoughER(nucleus.centre);
  const smoothER = buildSmoothER();
  const golgi = buildGolgi();
  const cytoskeleton = buildCytoskeleton();
  const streamVesicles = buildStreamVesicles();
  const nuclearDetails = buildNuclearDetails(nucleus);
  const aquaporins = buildAquaporins();
  const peroxisomes = buildPeroxisomes();
  const oleosomes = buildOleosomes();
  const plastids = buildPlastidFamily();
  const actin = buildActin();
  const proteasomes = buildProteasomes();
  const vesicles = buildVesicleTraffic();
  const dividing = buildDividingCell();
  const pits = buildPits();
  const polysomes = buildPolysomes();
  const tracers = buildCytosolTracers(streamPoint);

  group.add(
    body.group,
    nucleus.group,
    roughER.group,
    smoothER.group,
    golgi.group,
    cytoskeleton.group,
    streamVesicles.group,
    buildRibosomes(),
    nuclearDetails.group,
    aquaporins.group,
    peroxisomes.group,
    oleosomes.group,
    plastids.group,
    actin.group,
    proteasomes.group,
    vesicles.group,
    dividing.group,
    pits.group,
    polysomes.group,
    tracers.group,
  );

  const heroMitochondrion = buildMitochondrion(true, 9);
  const heroChloroplast = opts.heroChloroplast === false ? null : buildChloroplast(true, 5);
  const streamers: Streamer[] = [];
  if (heroChloroplast) {
    streamers.push({ obj: heroChloroplast, phase: 0.86, speed: 0.014, lift: 0 });
  }
  streamers.push({ obj: heroMitochondrion, phase: 0.42, speed: 0.017, lift: 0 });
  for (let i = 0; i < 4; i++) {
    streamers.push({
      obj: buildChloroplast(false, 20 + i),
      phase: 0.06 + i * 0.24,
      speed: 0.024 + i * 0.002,
      lift: i % 2 === 0 ? 0.25 : -0.25,
    });
    streamers.push({
      obj: buildMitochondrion(false, 40 + i),
      phase: 0.17 + i * 0.23,
      speed: 0.031 + i * 0.003,
      lift: i % 2 === 0 ? -0.2 : 0.2,
    });
  }
  for (const s of streamers) group.add(s.obj.group);

  function placeStreamer(s: Streamer, t: number): void {
    const u = (t * s.speed + s.phase) % 1;
    streamPoint(u, tmpA);
    streamPoint((u + 0.004) % 1, tmpB);
    const forward = tmpB.sub(tmpA).normalize();
    const radial = tmpC.set(tmpA.x, 0, tmpA.z).normalize();
    const up = tmpD.copy(radial).addScaledVector(forward, -radial.dot(forward)).normalize();
    const right = new THREE.Vector3().crossVectors(forward, up);
    basis.makeBasis(forward, up, right);
    s.obj.group.quaternion.setFromRotationMatrix(basis);
    s.obj.group.position.copy(tmpA).addScaledVector(up, s.lift);
  }

  const parts: Organelle[] = [
    nucleus,
    roughER,
    smoothER,
    golgi,
    cytoskeleton,
    streamVesicles,
    nuclearDetails,
    aquaporins,
    peroxisomes,
    oleosomes,
    plastids,
    actin,
    proteasomes,
    vesicles,
    dividing,
    pits,
    polysomes,
    tracers,
  ];

  const chloroplastLabel = new THREE.Vector3();
  const mitochondriaLabel = new THREE.Vector3();
  const golgiAxis = onHex(45, 18.9, -3.6).sub(golgi.group.position).normalize();

  const anchors: Record<StructureId, () => THREE.Vector3> = {
    overview: () => tmpA.set(0, 17.4, 9),
    wall: () => onHex(135, 19.9, 9.5),
    membrane: () => onHex(45, 18.9, 8),
    vacuole: () => polar(135, 9.5, -7),
    chloroplast: () => chloroplastLabel,
    nucleus: () => nucleus.anchor,
    roughER: () => roughER.anchor,
    smoothER: () => smoothER.anchor,
    golgi: () => golgi.anchor,
    mitochondria: () => mitochondriaLabel,
    nucleolus: () => nuclearDetails.anchor,
    aquaporin: () => aquaporins.anchor,
    peroxisome: () => peroxisomes.anchor,
    oleosome: () => oleosomes.anchor,
    plastids: () => plastids.anchor,
    actin: () => actin.anchor,
    proteasome: () => proteasomes.anchor,
    vesicles: () => vesicles.anchor,
    cellPlate: () => dividing.anchor,
    pit: () => pits.anchor,
    polysome: () => polysomes.anchor,
    cytosol: () => tracers.anchor,
  };

  return {
    group,
    nucleusCentre: nucleus.centre,
    golgiPosition: golgi.group.position,
    golgiAxis,
    heroMitochondrion,
    dividing,
    hasHeroChloroplast: heroChloroplast !== null,
    anchors,
    update(t: number) {
      body.update(t);
      for (const part of parts) part.update(t);
      for (const s of streamers) {
        placeStreamer(s, t);
        s.obj.update(t);
      }
      if (heroChloroplast) chloroplastLabel.copy(heroChloroplast.group.position).setY(heroChloroplast.group.position.y + 2.4);
      mitochondriaLabel.copy(heroMitochondrion.group.position).setY(heroMitochondrion.group.position.y + 2.0);
    },
  };
}
