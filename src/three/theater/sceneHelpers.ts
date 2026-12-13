import * as THREE from 'three';
import { addOutline, toon } from '../materials';
import { COLORS } from '../palette';
import { getGlowTexture } from '../textures';

export interface TheaterLabel {
  id: string;
  text: string;
  pos: [number, number, number];
  steps: number[];
}

export interface MembraneModel {
  group: THREE.Group;
  labels: TheaterLabel[];
  highlights: Record<number, [number, number, number]>;
  update(time: number, activeStep: number): void;
}

export interface ParticleFlow {
  group: THREE.Group;
  steps: number[];
  update(time: number, emphasis: number): void;
}

export function glowSprite(scale: number): THREE.Sprite {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getGlowTexture(),
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  }));
  sprite.material.userData.theme = { riso: { opacity: 0 }, theater: { opacity: 0.8 } };
  sprite.scale.setScalar(scale);
  return sprite;
}

export function particle(color: number, radius: number, glow = false): THREE.Group {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8),
    toon(color, glow ? { emissive: color, emissiveIntensity: 0.65 } : {}),
  );
  group.add(mesh);
  if (glow) group.add(glowSprite(radius * 7));
  return group;
}

export function path(points: Array<[number, number, number]>): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
}

/** 沿曲线运动的发光粒子，活动步骤增强，其余步骤淡化。 */
export function particleFlow(options: {
  points: Array<[number, number, number]>;
  color: number;
  count: number;
  speed: number;
  steps: number[];
  radius?: number;
  glow?: boolean;
  trail?: boolean;
}): ParticleFlow {
  const group = new THREE.Group();
  const curve = path(options.points);
  const template = particle(options.color, options.radius ?? 0.34, options.glow);
  const items: Array<{ object: THREE.Group; tails: THREE.Mesh[] }> = [];
  for (let i = 0; i < options.count; i++) {
    const object = template.clone(true);
    const tails: THREE.Mesh[] = [];
    if (options.trail) {
      for (let k = 0; k < 3; k++) {
        const tail = new THREE.Mesh(
          new THREE.SphereGeometry(0.18 - k * 0.035, 8, 6),
          toon(options.color, { emissive: options.color, emissiveIntensity: 0.45 }),
        );
        group.add(tail);
        tails.push(tail);
      }
    }
    group.add(object);
    items.push({ object, tails });
  }
  return {
    group,
    steps: options.steps,
    update(time, emphasis) {
      items.forEach((item, index) => {
        const u = (time * options.speed + index / options.count) % 1;
        curve.getPointAt(u, item.object.position);
        const envelope = 0.35 + Math.sin(Math.PI * u) * 0.65;
        item.object.scale.setScalar(envelope * emphasis);
        item.tails.forEach((tail, k) => {
          const tailU = Math.max(0, u - (k + 1) * 0.018);
          curve.getPointAt(tailU, tail.position);
          tail.scale.setScalar(envelope * emphasis * (1 - k * 0.22));
        });
      });
    },
  };
}

/** 嵌膜蛋白复合体，用程序化叠层而不是贴图。 */
export function membraneComplex(x: number, color: number, radius = 1.4): THREE.Group {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(radius, 2, 8, 16), toon(color));
  addOutline(core, 0.16);
  group.add(core);
  for (const side of [-1, 1]) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.58, 14, 10), toon(color));
    lobe.position.set(side * radius * 0.9, 0.2, -0.3);
    group.add(lobe);
  }
  group.position.x = x;
  return group;
}

/** ATP 合酶：c 环与中心轴旋转，外周柄固定。 */
export function atpSynthase(x: number): { group: THREE.Group; update(time: number): void } {
  const group = new THREE.Group();
  group.position.x = x;
  const rotor = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.88,.88,2.8,24), toon(COLORS.butter));
  addOutline(base, 0.14);
  group.add(base);
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2;
    const subunit = new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,3,10), toon(i===0?COLORS.mint:COLORS.coral));
    subunit.position.set(Math.cos(angle)*1.19,0,Math.sin(angle)*1.19);
    rotor.add(subunit);
  }
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.3, 12), toon(COLORS.butter));
  stalk.position.y = -2;
  rotor.add(stalk);
  const head = new THREE.Group();
  head.position.y = -3;
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * Math.PI * 2;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10),
      toon(i % 2 ? COLORS.butter : COLORS.coral));
    knob.position.set(Math.cos(angle) * 1.1, 0, Math.sin(angle) * 1.1);
    head.add(knob);
  }
  group.add(head);
  group.add(rotor);
  const peripheral = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4.2, 8), toon(COLORS.mint));
  peripheral.position.set(1.5, -1.6, 0);
  group.add(peripheral);
  return { group, update(time) { rotor.rotation.y = time * 1.8; } };
}

/** 双层磷脂的亲水头和成对的尾。两个实例网格共享同一条波。 */
export function phospholipids(width = 44): { group: THREE.Group; update(time: number): void } {
  const group = new THREE.Group();
  const count = Math.round(width);
  const heads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.26, 8, 6),
    toon(COLORS.coral),
    count * 2,
  );
  const tails=new THREE.InstancedMesh(new THREE.CylinderGeometry(.06,.06,.66,6),
    toon(COLORS.lavender),count*4);
  const matrix = new THREE.Matrix4();
  function update(time:number){
    for(let i=0;i<count;i++){
      const x=i+.5-width/2;
      const wave=.08*Math.sin(time*1.4+i*.62);
      for(let s=0;s<2;s++){
        const sign=s?1:-1;
        heads.setMatrixAt(2*i+s,matrix.makeTranslation(x,sign*.95+wave,1.31));
        for(let k=0;k<2;k++){
          const d=k?1:-1;
          matrix.makeRotationZ(sign*d*.16+wave);
          matrix.setPosition(x+d*.12,sign*.47+wave,1.31);
          tails.setMatrixAt(4*i+s*2+k,matrix);
        }
      }
    }
    tails.instanceMatrix.needsUpdate=true;
    heads.instanceMatrix.needsUpdate=true;
  }
  update(0);
  group.add(heads,tails);
  return {group,update};
}
