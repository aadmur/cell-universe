import * as THREE from 'three';
import { addOutline, toon } from '../materials';
import { COLORS } from '../palette';
import { getLeafTexture } from '../textures';

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 叶片半宽（厘米）：基部圆钝、先端渐尖。 */
const halfWidth = (u: number) => 1.75 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.72) * (1 - 0.28 * u) + 0.015;

/**
 * 叶片层：一片约 6 厘米长的叶子，坐标单位为厘米。
 * 原点附近是平的，组织块就坐落在这里；叶面比原点低 0.03 毫米，避免与组织块顶面重叠。
 */
export function buildLeaf(): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  group.name = 'leaf';

  const nu = 120;
  const nv = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const x = -3 + 6 * u;
    const w = halfWidth(u);
    for (let j = 0; j <= nv; j++) {
      const v = -1 + (2 * j) / nv;
      const z = v * w;
      const arch = 0.16 * Math.sin(Math.PI * u);
      const droop = -0.24 * v * v * (w / 1.75);
      const ridge = -0.035 * Math.abs(v);
      const flat = smoothstep(0.12, 0.7, Math.hypot(x, z));
      positions.push(x, flat * (arch + droop + ridge) - 0.003, z);
      uvs.push(u, (v + 1) / 2);
    }
  }
  const row = nv + 1;
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * row + j;
      const b = a + 1;
      const c = (i + 1) * row + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const bladeMat = toon(COLORS.leaf, {
    map: getLeafTexture(),
    side: THREE.DoubleSide,
    emissive: 0x000000,
  });
  const blade = new THREE.Mesh(geo, bladeMat);
  group.add(blade);

  // 叶柄
  const petiole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 1.5, 12), toon(COLORS.leaf));
  petiole.rotation.z = Math.PI / 2 - 0.16;
  petiole.position.set(-3.72, -0.14, 0);
  addOutline(petiole, 0.03);
  group.add(petiole);

  // 叶缘的墨线
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      const w = halfWidth(u);
      const v = side;
      const flat = smoothstep(0.12, 0.7, Math.hypot(-3 + 6 * u, w));
      pts.push(new THREE.Vector3(-3 + 6 * u, flat * (0.16 * Math.sin(Math.PI * u) - 0.24 * (w / 1.75) - 0.035) - 0.003, v * w));
    }
    const edge = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.018, 6),
      new THREE.MeshBasicMaterial({ color: COLORS.ink }),
    );
    edge.material.userData.theme = { riso: { color: COLORS.ink }, theater: { color: 0x6278bd } };
    group.add(edge);
  }

  return {
    group,
    update(t: number) {
      // 叶面受光闪烁。
      bladeMat.userData.pulse = 0.9 + 0.25 * Math.sin(t * 0.8);
    },
  };
}
