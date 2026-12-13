import * as THREE from 'three';
import { addOutline, inkMaterial, toon } from '../materials';
import { COLORS } from '../palette';
import { mulberry32 } from '../textures';
import { atpSynthase, particle, particleFlow, type ParticleFlow } from './sceneHelpers';

export interface OrganelleModel {
  group: THREE.Group;
  update(time: number): void;
}

/**
 * 独立的剖切线粒体：单位按教学示意缩放。
 * 水平剖切保留下半壳，切面展示内外膜、嵴、基质、环状 DNA 与核糖体。
 */
export function buildMitochondrionTheater(): OrganelleModel {
  const group = new THREE.Group();
  group.name = 'mitochondrion-theater';
  const width = 4.5;
  const height = 1.35;
  const depth = 1.7;
  const cutY = 0.12;
  const cutScale = Math.sqrt(1 - (cutY / height) ** 2);
  const start = Math.acos(cutY / height);
  const outerGeo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, start, Math.PI - start);
  outerGeo.scale(width, height, depth);
  const outer = new THREE.Mesh(outerGeo, toon(COLORS.mito));
  addOutline(outer, 0.13);
  group.add(outer);

  const face = (geometry: THREE.BufferGeometry, color: number, y: number) => {
    geometry.rotateX(-Math.PI / 2);
    geometry.scale(width * cutScale, 1, depth * cutScale);
    const mesh = new THREE.Mesh(geometry, toon(color, { side: THREE.DoubleSide }));
    mesh.position.y = y;
    group.add(mesh);
  };
  face(new THREE.CircleGeometry(0.89, 64), COLORS.mitoMatrix, cutY + 0.003);
  face(new THREE.RingGeometry(0.89, 0.925, 64), COLORS.butter, cutY + 0.006);
  face(new THREE.RingGeometry(0.925, 0.947, 64), COLORS.card, cutY + 0.007);
  face(new THREE.RingGeometry(0.947, 1, 64), COLORS.mito, cutY + 0.008);

  // 内膜向基质折叠形成管状嵴，不是游离的膜泡。
  const cristae: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const x = -2.5 + i;
    const ridge = new THREE.Group();
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.78, 6, 12), toon(COLORS.butter));
      wall.rotation.x = Math.PI / 2;
      wall.position.set(x + side * 0.12, cutY + 0.12, 0);
      ridge.add(wall);
    }
    const bend = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.07, 8, 16, Math.PI), toon(COLORS.butter));
    bend.rotation.x = Math.PI / 2;
    bend.position.set(x, cutY + 0.12, -0.43);
    ridge.add(bend);
    group.add(ridge);
    cristae.push(ridge);
  }

  // 基质中的环状 DNA 和细菌型核糖体。
  for (const [x, z, radius] of [[2.7, 0.7, 0.25], [-3.25, -0.65, 0.18]]) {
    const dna = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 8, 36), toon(COLORS.coral));
    dna.rotation.x = Math.PI / 2;
    dna.position.set(x, cutY + 0.06, z);
    group.add(dna);
  }
  const random = mulberry32(68);
  const ribosomes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 7, 6), inkMaterial(), 45);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 45; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 0.83;
    matrix.makeTranslation(
      Math.cos(angle) * width * radius,
      cutY + 0.055,
      Math.sin(angle) * depth * radius,
    );
    ribosomes.setMatrixAt(i, matrix);
  }
  ribosomes.instanceMatrix.needsUpdate = true;
  group.add(ribosomes);

  const synthases: Array<ReturnType<typeof atpSynthase>> = [];
  for (const x of [-2.45, -0.4, 1.65]) {
    const synthase = atpSynthase(x);
    synthase.group.scale.setScalar(0.12);
    synthase.group.position.set(x, cutY + 0.38, -0.65);
    group.add(synthase.group);
    synthases.push(synthase);
  }
  const flows: ParticleFlow[] = [];
  const electron = particleFlow({
    points: [[-3.1, 0.48, 0.2], [-1.5, 0.5, 0.4], [0.3, 0.5, 0.15], [2.9, 0.46, 0.1]],
    color: COLORS.coral, count: 6, speed: 0.14, steps: [1, 2, 3, 4], radius: 0.065,
    glow: true, trail: true,
  });
  group.add(electron.group);
  flows.push(electron);
  const protons = particleFlow({
    points: [[-1.8, 0.6, -0.3], [-0.8, 0.68, -0.4], [0.8, 0.55, -0.3]],
    color: COLORS.card, count: 8, speed: 0.17, steps: [3, 4], radius: 0.045,
  });
  group.add(protons.group);
  flows.push(protons);
  const atpPulse = particle(COLORS.butter, 0.12, true);
  group.add(atpPulse);

  return {
    group,
    update(time) {
      for (const synthase of synthases) synthase.update(time);
      for (const flow of flows) flow.update(time, 1);
      atpPulse.position.set(1.65, 0.15 + Math.sin(time * 2) * 0.08, -0.65);
      atpPulse.scale.setScalar(0.65 + Math.sin(time * 4) * 0.2);
      cristae.forEach((ridge, i) => { ridge.position.y = Math.sin(time + i) * 0.01; });
    },
  };
}