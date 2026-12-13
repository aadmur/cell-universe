import * as THREE from 'three';
import { COLORS } from './palette';
import { opacityFor, toTheater, trackPulse, type MatTheme } from './theme';
import { getGradientMap, getGrainTexture } from './textures';

export interface ToonOptions {
  map?: THREE.Texture | null;
  side?: THREE.Side;
  emissive?: number;
  emissiveIntensity?: number;
  /** 微观剧场主题下的颜色覆盖。 */
  theater?: { color?: number; emissive?: number; emissiveIntensity?: number };
}

/**
 * 材质作用域：同一个作用域内共享缓存的材质。
 * 十的次方之旅的每一层都有自己的作用域，这样各层可以独立淡入淡出。
 */
let scope = 'global';

export function withScope<T>(name: string, fn: () => T): T {
  const prev = scope;
  scope = name;
  try {
    return fn();
  } finally {
    scope = prev;
  }
}

/** Cel-shaded fill with a riso grain map multiplied over the ink colour. */
export function toon(color: number, opts: ToonOptions = {}): THREE.MeshToonMaterial {
  const material = new THREE.MeshToonMaterial({
    color,
    gradientMap: getGradientMap(),
    map: opts.map === undefined ? getGrainTexture() : opts.map,
    side: opts.side ?? THREE.FrontSide,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });
  const theater = toTheater(color, opts.theater);
  material.userData.theme = {
    riso: {
      color,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 1,
    },
    theater,
  } satisfies MatTheme;
  // Emission falls to zero in paper mode. At grazing angles the same
  // programmed pigment feeds the theater's bloom pass.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edgeLight = pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.), 2.5);
      outgoingLight += edgeLight * totalEmissiveRadiance * 3.1;
      #include <opaque_fragment>
    `);
  };
  // 带自发光的材质多半有闪烁动画，交给运行时按主题统一重算强度。
  if (opts.emissive !== undefined) trackPulse(material);
  return material;
}

const outlineCache = new Map<string, THREE.MeshBasicMaterial>();

/** Inverted-hull ink outline: back faces pushed out along the normals. */
export function outlineMaterial(thickness: number): THREE.MeshBasicMaterial {
  const key = `${scope}:${Math.round(thickness * 1000)}`;
  const cached = outlineCache.get(key);
  if (cached) return cached;
  const material = new THREE.MeshBasicMaterial({ color: COLORS.ink, side: THREE.BackSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uOutline = { value: thickness };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uOutline;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float outlineLen = length( normal );
        transformed += ( outlineLen > 0.0001 ? normal / outlineLen : vec3( 0.0 ) ) * uOutline;`,
      );
  };
  material.customProgramCacheKey = () => `ink-outline-${key}`;
  // 剧场模式下墨线退成近黑的深蓝，只在发光体之间勾出轮廓。
  material.userData.theme = {
    riso: { color: COLORS.ink },
    theater: { color: 0x04060d },
  } satisfies MatTheme;
  outlineCache.set(key, material);
  return material;
}

export function addOutline(mesh: THREE.Mesh, thickness: number): THREE.Mesh {
  const hull = new THREE.Mesh(mesh.geometry, outlineMaterial(thickness));
  hull.name = 'ink-outline';
  mesh.add(hull);
  return hull;
}

const inkCache = new Map<string, THREE.MeshBasicMaterial>();

export function inkMaterial(): THREE.MeshBasicMaterial {
  const cached = inkCache.get(scope);
  if (cached) return cached;
  const material = new THREE.MeshBasicMaterial({ color: COLORS.ink });
  material.userData.theme = {
    riso: { color: COLORS.ink },
    theater: { color: 0x6278bd },
  } satisfies MatTheme;
  inkCache.set(scope, material);
  return material;
}

/** 淡入淡出用的材质列表（去重）。 */
export function collectMaterials(root: THREE.Object3D): THREE.Material[] {
  const set = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!mat) return;
    if (Array.isArray(mat)) for (const m of mat) set.add(m);
    else set.add(mat);
  });
  return [...set];
}

/** 打开随机抖动透明：opacity 变小时画面呈现颗粒溶解，而不是整体变淡。 */
export function prepareFade(root: THREE.Object3D): THREE.Material[] {
  const materials = collectMaterials(root);
  for (const m of materials) {
    if (m.userData.noFade) continue;
    // Alpha-blended highlights already have a texture mask and a theme opacity.
    m.userData.originalOpacity=m.opacity;
    if(!m.transparent)m.alphaHash = true;
  }
  return materials;
}

export function setFade(materials: THREE.Material[], opacity: number): void {
  for (const m of materials) {
    if(m.userData.noFade)continue;
    m.userData.fade=opacity;
    m.opacity=opacityFor(m,m.userData.mix??0)??(m.userData.originalOpacity??1)*opacity;
  }
}

/** 释放作用域里的缓存材质。 */
export function releaseScope(name: string): void {
  for (const [key, material] of outlineCache) {
    if (key.startsWith(`${name}:`)) {
      material.dispose();
      outlineCache.delete(key);
    }
  }
  const ink = inkCache.get(name);
  if (ink) {
    ink.dispose();
    inkCache.delete(name);
  }
}
