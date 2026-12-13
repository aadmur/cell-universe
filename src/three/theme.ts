import * as THREE from 'three';

/** 两套主题在 3D 里的参数。mix = 0 为孔版纸感，mix = 1 为微观剧场。 */
export const THEME_3D = {
  riso: {
    background: 0xfaf4e8,
    ambient: 0xffffff,
    ambientIntensity: 1.55,
    sun: 0xffffff,
    sunIntensity: 1.75,
    fogDensity: 0,
    bloom: 0,
    bloomThreshold: 1,
    blur: 0,
    grain: 0.005,
  },
  theater: {
    background: 0x0a0e1a,
    ambient: 0x86a2ff,
    ambientIntensity: 0.5,
    sun: 0xcfdcff,
    sunIntensity: 0.78,
    fogDensity: 0.011,
    bloom: 0.37,
    bloomThreshold: 0.56,
    blur: 5,
    grain: 0.004,
  },
} as const;

export interface MatThemeEnd {
  color?: number;
  emissive?: number;
  emissiveIntensity?: number;
  opacity?: number;
}

export interface MatTheme {
  riso: MatThemeEnd;
  theater: MatThemeEnd;
}

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * 把一个孔版色换算成微观剧场里的生物发光版本：
 * 底色压暗、饱和度略降，自发光取同一色相的亮色。
 */
export function toTheater(
  color: number,
  override?: { color?: number; emissive?: number; emissiveIntensity?: number },
): { color: number; emissive: number; emissiveIntensity: number } {
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(color).getHSL(hsl);
  const paperLike = hsl.l > 0.82;
  const base = paperLike
    ? new THREE.Color().setHSL(0.63, 0.5, 0.1)
    : new THREE.Color().setHSL(hsl.h, hsl.s * 0.92, hsl.l * 0.24);
  const glow = paperLike
    ? new THREE.Color().setHSL(hsl.h, 0.55, 0.3)
    : new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.08), Math.min(0.6, hsl.l * 0.82 + 0.08));
  return {
    color: override?.color ?? base.getHex(),
    emissive: override?.emissive ?? glow.getHex(),
    emissiveIntensity: override?.emissiveIntensity ?? (paperLike ? 0.06 : 0.31),
  };
}

function applyMaterial(m: THREE.Material, mix: number): void {
  const t = m.userData.theme as MatTheme | undefined;
  if (!t) return;
  m.userData.mix = mix;
  const lit = m as THREE.MeshToonMaterial;
  if (lit.color && t.riso.color !== undefined && t.theater.color !== undefined) {
    lit.color.lerpColors(tmpA.setHex(t.riso.color), tmpB.setHex(t.theater.color), mix);
  }
  if (lit.emissive && t.riso.emissive !== undefined && t.theater.emissive !== undefined) {
    lit.emissive.lerpColors(tmpA.setHex(t.riso.emissive), tmpB.setHex(t.theater.emissive), mix);
    lit.emissiveIntensity = emissiveFor(m, mix);
  }
  if (t.riso.opacity !== undefined || t.theater.opacity !== undefined) {
    const o = opacityFor(m, mix);
    if (o !== null) m.opacity = o;
  }
}

function applyLight(light: THREE.Light, mix: number): void {
  const t = light.userData.theme as MatTheme | undefined;
  if (!t) return;
  if (t.riso.color !== undefined && t.theater.color !== undefined) {
    light.color.lerpColors(tmpA.setHex(t.riso.color), tmpB.setHex(t.theater.color), mix);
  }
  if (t.riso.emissiveIntensity !== undefined && t.theater.emissiveIntensity !== undefined) {
    light.intensity = lerp(t.riso.emissiveIntensity, t.theater.emissiveIntensity, mix);
  }
}

export interface ThemeTargets {
  scene: THREE.Scene;
  /** 后处理参数由运行时按 mix 插值。 */
  post?: (mix: number) => void;
}

/**
 * 材质的自发光强度 = 主题插值 × 场景动画的脉冲系数。
 * 场景只改写 userData.pulse，主题切换时由运行时统一重算。
 */
export function emissiveFor(m: THREE.Material, mix: number): number {
  const t = m.userData.theme as MatTheme | undefined;
  if (!t) return 1;
  return lerp(t.riso.emissiveIntensity ?? 1, t.theater.emissiveIntensity ?? 1, mix) * (m.userData.pulse ?? 1);
}

/** 登记一个带脉冲动画的材质：运行时每帧按主题重算它的自发光强度。 */
export function trackPulse<T extends THREE.Material>(material: T): T {
  material.userData.tracked = true;
  return material;
}

/** 不透明度 = 主题插值 × 场景给出的淡入淡出系数（userData.fade）。 */
export function opacityFor(m: THREE.Material, mix: number): number | null {
  const t = m.userData.theme as MatTheme | undefined;
  if (!t || (t.riso.opacity === undefined && t.theater.opacity === undefined)) return null;
  return lerp(t.riso.opacity ?? 1, t.theater.opacity ?? 1, mix) * (m.userData.fade ?? 1);
}

/** 把场景里的材质、灯光、背景与雾按主题混合值插值；不重建场景。 */
export function applyTheme(scene: THREE.Scene, mix: number): void {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (mat) {
      if (Array.isArray(mat)) for (const m of mat) applyMaterial(m, mix);
      else applyMaterial(mat, mix);
    }
    const light = obj as THREE.Light;
    if (light.isLight) applyLight(light, mix);
  });
  const bg = scene.background as THREE.Color | null;
  if (bg && bg.isColor) {
    bg.lerpColors(tmpA.setHex(THEME_3D.riso.background), tmpB.setHex(THEME_3D.theater.background), mix);
  }
  const fog = scene.fog as THREE.FogExp2 | null;
  if (fog && fog.isFogExp2) {
    fog.color.lerpColors(
      tmpA.setHex(THEME_3D.riso.background),
      tmpB.setHex(THEME_3D.theater.background),
      mix,
    );
    fog.density = lerp(THEME_3D.riso.fogDensity, THEME_3D.theater.fogDensity, mix);
  }
}

export const themeMixValue = (theme: 'riso' | 'theater'): number => (theme === 'theater' ? 1 : 0);
