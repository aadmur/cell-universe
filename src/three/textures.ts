import * as THREE from 'three';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

function finish(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

let grain: THREE.CanvasTexture | null = null;
let fibre: THREE.CanvasTexture | null = null;
let grana: THREE.CanvasTexture | null = null;
let glow: THREE.CanvasTexture | null = null;
let gradient: THREE.DataTexture | null = null;
let leaf: THREE.CanvasTexture | null = null;

/** 叶片表面：主脉、侧脉与细密的网状脉，全部程序化绘制。 */
export function getLeafTexture(): THREE.CanvasTexture {
  if (leaf) return leaf;
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const rand = mulberry32(53);

  const base = ctx.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, '#3aa56c');
  base.addColorStop(0.55, '#2e9e6b');
  base.addColorStop(1, '#27895c');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // 细密网状脉
  ctx.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const a = rand() * Math.PI * 2;
    const len = 10 + rand() * 26;
    ctx.strokeStyle = `rgba(210, 240, 190, ${0.1 + rand() * 0.16})`;
    ctx.lineWidth = 1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (rand() - 0.5) * 10, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // 侧脉：从主脉斜向叶缘
  const veins = 11;
  for (let i = 0; i < veins; i++) {
    const x0 = w * (0.08 + (0.82 * i) / veins);
    for (const side of [-1, 1]) {
      const reach = h * 0.5;
      const x1 = x0 + w * 0.12;
      ctx.strokeStyle = 'rgba(225, 245, 200, 0.75)';
      ctx.lineWidth = 4.5 - i * 0.18;
      ctx.beginPath();
      ctx.moveTo(x0, h / 2);
      ctx.quadraticCurveTo(x0 + w * 0.07, h / 2 + side * reach * 0.55, x1, h / 2 + side * reach);
      ctx.stroke();
      // 次级分支
      for (let k = 1; k <= 3; k++) {
        const u = k / 4;
        const bx = x0 + (x1 - x0) * u * 0.9;
        const by = h / 2 + side * reach * u;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + w * 0.04, by + side * reach * 0.16);
        ctx.stroke();
      }
    }
  }

  // 主脉
  ctx.strokeStyle = 'rgba(235, 248, 205, 0.95)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  // 孔版颗粒
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(30, 27, 58, ${0.04 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 0.8 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  leaf = finish(c, 1, 1);
  leaf.wrapS = THREE.ClampToEdgeWrapping;
  leaf.wrapT = THREE.ClampToEdgeWrapping;
  return leaf;
}

/** Screen-print grain: near-white base with ink speckles, multiplied over fills. */
export function getGrainTexture(): THREE.CanvasTexture {
  if (grain) return grain;
  const size = 256;
  const [c, ctx] = canvas(size);
  const rand = mulberry32(7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 26; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(30, 27, 58, 0.05)');
    g.addColorStop(1, 'rgba(30, 27, 58, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 1100; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.4 + rand() * 3.6;
    ctx.fillStyle = `rgba(30, 27, 58, ${0.05 + rand() * 0.12})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  grain = finish(c, 0.125, 0.125);
  return grain;
}

/** Cellulose fibre weave for the cell wall. */
export function getFibreTexture(): THREE.CanvasTexture {
  if (fibre) return fibre;
  const size = 512;
  const [c, ctx] = canvas(size);
  const rand = mulberry32(11);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round';

  for (let i = 0; i < 300; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dir = i % 2 === 0 ? 0.35 : -0.5;
    const angle = dir + (rand() - 0.5) * 0.7;
    const len = 34 + rand() * 80;
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;
    ctx.strokeStyle = `rgba(150, 96, 20, ${0.14 + rand() * 0.2})`;
    ctx.lineWidth = 1.5 + rand() * 2.5;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(
          x + ox + dx * 0.5 + (rand() - 0.5) * 10,
          y + oy + dy * 0.5 + (rand() - 0.5) * 10,
          x + ox + dx,
          y + oy + dy,
        );
        ctx.stroke();
      }
    }
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = `rgba(30, 27, 58, ${0.04 + rand() * 0.1})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 0.5 + rand() * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  fibre = finish(c, 0.125, 0.125);
  return fibre;
}

/** Painted hint of grana stacks for the whole (uncut) chloroplasts. */
export function getGranaTexture(): THREE.CanvasTexture {
  if (grana) return grana;
  const size = 256;
  const [c, ctx] = canvas(size);
  const rand = mulberry32(23);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(20, 90, 60, 0.35)';
  ctx.lineWidth = 3;
  const spots: Array<[number, number]> = [];
  for (let i = 0; i < 9; i++) {
    spots.push([40 + rand() * 176, 46 + rand() * 164]);
  }
  for (let i = 0; i < spots.length; i++) {
    const [x, y] = spots[i];
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = 'rgba(16, 92, 60, 0.42)';
      ctx.beginPath();
      ctx.ellipse(x, y + k * 7 - 7, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const [nx, ny] = spots[(i + 1) % spots.length];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
  }
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = `rgba(30, 27, 58, ${0.05 + rand() * 0.12})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1 + rand() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  grana = finish(c, 1, 1);
  return grana;
}

/** Soft coral-gold halo for the cargo bead and ATP sparks. */
export function getGlowTexture(): THREE.CanvasTexture {
  if (glow) return glow;
  const size = 128;
  const [c, ctx] = canvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 214, 107, 0.95)');
  g.addColorStop(0.45, 'rgba(255, 123, 107, 0.55)');
  g.addColorStop(1, 'rgba(255, 123, 107, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glow = finish(c, 1, 1);
  glow.wrapS = THREE.ClampToEdgeWrapping;
  glow.wrapT = THREE.ClampToEdgeWrapping;
  return glow;
}

/** Four-step ramp that gives the cel-shaded, screen-printed look. */
export function getGradientMap(): THREE.DataTexture {
  if (gradient) return gradient;
  const data = new Uint8Array([152, 202, 240, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  gradient = tex;
  return tex;
}
