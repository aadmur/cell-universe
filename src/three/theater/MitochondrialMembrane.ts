import * as THREE from 'three';
import { addOutline, toon } from '../materials';
import { COLORS } from '../palette';
import {
  atpSynthase,
  membraneComplex,
  particleFlow,
  phospholipids,
  type MembraneModel,
  type ParticleFlow,
} from './sceneHelpers';

/** 线粒体内膜：上方为膜间隙，下方为基质；电子沿 I → III → IV 传递。 */
export function buildMitochondrialMembrane(): MembraneModel {
  const group = new THREE.Group();
  group.name = 'mitochondrial-inner-membrane';
  const slab = new THREE.Mesh(new THREE.BoxGeometry(44, 2.2, 2.4), toon(COLORS.mitoMatrix));
  addOutline(slab, 0.18);
  group.add(slab);
  const lipids = phospholipids();
  group.add(lipids.group);

  const complexPositions = [-15, -8, 0, 8];
  const colors = [COLORS.leaf, COLORS.er, COLORS.lavender, COLORS.mint];
  const proteins=complexPositions.map((x,i)=>membraneComplex(x,colors[i]));
  group.add(...proteins);
  const synthase = atpSynthase(16);
  group.add(synthase.group);

  const flows: ParticleFlow[] = [];
  const add = (flow: ParticleFlow) => {
    flows.push(flow);
    group.add(flow.group);
  };
  add(particleFlow({
    points: [[-20, -7, 1], [-17, -4, 1], [-15, 0.3, 1.7]],
    color: COLORS.leaf, count: 4, speed: 0.2, steps: [1], radius: 0.48,
  }));
  add(particleFlow({
    points: [[-10, -7, 1], [-8, -4, 1], [-8, 0.3, 1.7]],
    color: COLORS.mint, count: 3, speed: 0.18, steps: [1], radius: 0.48,
  }));
  add(particleFlow({
    points: [[-15, 0.4, 1.7], [-11.5, 0.4, 1.7], [-8, 0.4, 2.25],
      [-4, 0.4, 1.7], [0, 0.4, 1.7], [4, 2.2, 1.5], [8, 0.4, 1.7]],
    color: COLORS.coral, count: 9, speed: 0.13, steps: [1, 2], radius: 0.36,
    glow: true, trail: true,
  }));
  add(particleFlow({
    points: [[20, 8, 1], [13, 5, 1], [8, 1, 1.7], [8, -5, 1]],
    color: COLORS.mint, count: 4, speed: 0.17, steps: [2], radius: 0.4,
  }));
  for (const x of [-15, 0, 8]) {
    add(particleFlow({
      points: [[x, -3, 1.4], [x, 0, 1.5], [x, 5.5, 1]],
      color: COLORS.card, count: 4, speed: 0.2, steps: [1, 2, 3], radius: 0.34,
    }));
  }
  add(particleFlow({
    points: [[16, 7, 1.3], [16, 2.2, 1.5], [16, -4.4, 1.3]],
    color: COLORS.card, count: 6, speed: 0.22, steps: [4], radius: 0.34,
  }));
  add(particleFlow({
    points: [[16, -4.2, 1.4], [12, -7, 1.2], [5, -9, 1]],
    color: COLORS.butter, count: 5, speed: 0.22, steps: [4, 5], radius: 0.48,
    glow: true,
  }));
  add(particleFlow({
    points: [[4, -10, 1], [11, -8, 1], [16, -4.4, 1.4]],
    color: COLORS.lavender, count: 3, speed: 0.17, steps: [4], radius: 0.33,
  }));

  return {
    group,
    labels: [
      { id: 'complex1', text: '复合体Ⅰ · NADH', pos: [-15, 3.4, 0], steps: [1] },
      { id: 'complex2', text: '复合体Ⅱ · FADH₂', pos: [-8, -3.4, 0], steps: [1] },
      { id: 'q', text: '辅酶 Q', pos: [-11.5, -2, 0], steps: [1, 2] },
      { id: 'complex3', text: '复合体Ⅲ', pos: [0, 3.5, 0], steps: [2, 3] },
      { id: 'cytc', text: '细胞色素 c', pos: [4, 4, 0], steps: [2] },
      { id: 'complex4', text: '复合体Ⅳ · O₂ → H₂O', pos: [8, -3.5, 0], steps: [2] },
      { id: 'intermembrane', text: '膜间隙 · H⁺ 较多', pos: [-5, 10, 0], steps: [3, 4] },
      { id: 'matrix', text: '线粒体基质', pos: [-5, -12, 0], steps: [1, 5] },
      { id: 'atpase', text: 'ATP 合酶', pos: [16, -5.4, 0], steps: [4] },
      { id: 'atp', text: 'ATP', pos: [7, -10, 0], steps: [4, 5] },
    ],
    highlights: {
      1: [-13, 0, 0], 2: [4, 0, 0], 3: [-2, 5, 0], 4: [16, -1, 0], 5: [2, -6, 0],
    },
    update(time, activeStep) {
      for (const flow of flows) {
        const emphasis = activeStep === 0 || flow.steps.includes(activeStep) ? 1 : 0.35;
        flow.update(time, emphasis);
      }
      lipids.update(time);
      proteins.forEach((protein,i)=>protein.position.x=complexPositions[i]+.15*Math.sin(time*.7+i));
      synthase.update(time);
    },
  };
}
