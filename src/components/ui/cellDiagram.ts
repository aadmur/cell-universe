/**
 * 程序化静态剖面图：WebGL 不可用时的降级图，也用作 OG 海报与文字版说明的配图。
 * 返回一段带字面颜色的 SVG 标记，既能直接渲染，也能画到 2D 画布上。
 */

export interface DiagramColors {
  paper: string;
  ink: string;
  card: string;
  coral: string;
  mint: string;
  butter: string;
  leaf: string;
  lavender: string;
  cytosol: string;
  sap: string;
  mito: string;
  er: string;
  golgi: string;
}

export const risoDiagramColors: DiagramColors = {
  paper: '#FAF4E8',
  ink: '#1E1B3A',
  card: '#FFFDF7',
  coral: '#FF7B6B',
  mint: '#6FD3B8',
  butter: '#FFD66B',
  leaf: '#2E9E6B',
  lavender: '#C79AD9',
  cytosol: '#F7EFDC',
  sap: '#B9EEDD',
  mito: '#FFA46D',
  er: '#BCA9EE',
  golgi: '#3FC2A0',
};

export const theaterDiagramColors: DiagramColors = {
  paper: '#0A0E1A',
  ink: '#EAF0FF',
  card: '#111A30',
  coral: '#FF9485',
  mint: '#86EAD0',
  butter: '#FFE08A',
  leaf: '#5FD9A0',
  lavender: '#B79AE8',
  cytosol: '#16203C',
  sap: '#123A46',
  mito: '#FF9C6B',
  er: '#9E8BE8',
  golgi: '#4FD6B4',
};

function roundedPolygon(points: Array<[number, number]>, radius: number): string {
  const n = points.length;
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[(i + n - 1) % n];
    const cur = points[i];
    const next = points[(i + 1) % n];
    const d1 = Math.hypot(prev[0] - cur[0], prev[1] - cur[1]);
    const d2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
    const t = Math.min(radius, d1 / 2, d2 / 2);
    const a: [number, number] = [cur[0] + ((prev[0] - cur[0]) / d1) * t, cur[1] + ((prev[1] - cur[1]) / d1) * t];
    const b: [number, number] = [cur[0] + ((next[0] - cur[0]) / d2) * t, cur[1] + ((next[1] - cur[1]) / d2) * t];
    parts.push(`${i === 0 ? 'M' : 'L'}${a[0].toFixed(1)} ${a[1].toFixed(1)}`);
    parts.push(`Q${cur[0].toFixed(1)} ${cur[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`);
  }
  return `${parts.join(' ')} Z`;
}

function hexagon(cx: number, cy: number, inradius: number, rotationDeg = 30): Array<[number, number]> {
  const rc = inradius / Math.cos(Math.PI / 6);
  const pts: Array<[number, number]> = [];
  for (let k = 0; k < 6; k++) {
    const a = ((rotationDeg + 60 * k) * Math.PI) / 180;
    pts.push([cx + rc * Math.cos(a), cy + rc * Math.sin(a)]);
  }
  return pts;
}

const f = (n: number) => n.toFixed(1);

/** 返回 600×600 视口内的 SVG 内部标记。 */
export function cellDiagramMarkup(c: DiagramColors, labels = true): string {
  const wall = roundedPolygon(hexagon(300, 300, 236), 44);
  const membrane = roundedPolygon(hexagon(300, 300, 218), 36);
  const vacuole = roundedPolygon(hexagon(300, 306, 176), 70);

  const chloroplasts: Array<[number, number, number]> = [
    [300, 104, -8],
    [456, 196, 52],
    [462, 404, -58],
    [300, 498, 6],
    [142, 410, 62],
    [146, 196, -48],
  ];
  const mitos: Array<[number, number, number]> = [
    [388, 128, 28],
    [500, 300, 90],
    [214, 474, -24],
    [104, 300, 84],
  ];

  const parts: string[] = [];
  parts.push(`<path d="${wall}" fill="${c.butter}" stroke="${c.ink}" stroke-width="6"/>`);
  parts.push(`<path d="${membrane}" fill="${c.cytosol}" stroke="${c.coral}" stroke-width="8"/>`);
  parts.push(`<path d="${vacuole}" fill="${c.sap}" stroke="${c.mint}" stroke-width="7"/>`);

  // 液泡里的细胞液纹理
  parts.push(
    `<path d="M210 300 Q300 250 390 300 T210 300" fill="none" stroke="${c.mint}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity="0.7"/>`,
  );

  // 粗面内质网：环绕细胞核的片层
  for (let i = 0; i < 3; i++) {
    const r = 62 + i * 14;
    parts.push(
      `<path d="M${f(196 - r * 0.5)} ${f(196 - r * 0.86)} A${r} ${r} 0 0 1 ${f(196 + r * 0.86)} ${f(196 + r * 0.5)}" fill="none" stroke="${c.er}" stroke-width="8" stroke-linecap="round"/>`,
    );
  }

  // 细胞核与核仁
  parts.push(`<circle cx="196" cy="196" r="46" fill="${c.lavender}" stroke="${c.ink}" stroke-width="4"/>`);
  parts.push(`<circle cx="188" cy="190" r="16" fill="${c.ink}" opacity="0.55"/>`);
  parts.push(
    `<path d="M170 214 q10 -14 22 0 t22 0" fill="none" stroke="${c.coral}" stroke-width="4" stroke-linecap="round"/>`,
  );

  // 高尔基体
  for (let i = 0; i < 4; i++) {
    const y = 404 + i * 12;
    parts.push(
      `<path d="M${404 - i * 4} ${y} Q440 ${y + 12} ${476 + i * 4} ${y}" fill="none" stroke="${c.golgi}" stroke-width="7" stroke-linecap="round"/>`,
    );
  }

  for (const [x, y, rot] of chloroplasts) {
    parts.push(`<g transform="translate(${x} ${y}) rotate(${rot})">`);
    parts.push(`<ellipse rx="34" ry="18" fill="${c.leaf}" stroke="${c.ink}" stroke-width="3"/>`);
    for (let k = -1; k <= 1; k++) {
      parts.push(
        `<path d="M${k * 16 - 6} -6 h12 M${k * 16 - 6} 0 h12 M${k * 16 - 6} 6 h12" stroke="${c.ink}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>`,
      );
    }
    parts.push('</g>');
  }

  for (const [x, y, rot] of mitos) {
    parts.push(`<g transform="translate(${x} ${y}) rotate(${rot})">`);
    parts.push(`<rect x="-22" y="-11" width="44" height="22" rx="11" fill="${c.mito}" stroke="${c.ink}" stroke-width="3"/>`);
    parts.push(
      `<path d="M-14 0 l5 -6 l5 12 l5 -12 l5 12 l5 -6" fill="none" stroke="${c.ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.6"/>`,
    );
    parts.push('</g>');
  }

  // 过氧化物酶体与核糖体
  for (const [x, y] of [
    [372, 470],
    [238, 128],
    [520, 250],
  ]) {
    parts.push(`<circle cx="${x}" cy="${y}" r="9" fill="${c.coral}" stroke="${c.ink}" stroke-width="2.5"/>`);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 198 + (i % 3) * 5;
    parts.push(`<circle cx="${f(300 + r * Math.cos(a))}" cy="${f(300 + r * Math.sin(a))}" r="2.4" fill="${c.ink}" opacity="0.6"/>`);
  }

  if (labels) {
    const label = (x: number, y: number, text: string, tx: number, ty: number) =>
      `<g font-family="'Plus Jakarta Sans','PingFang SC','Microsoft YaHei',sans-serif" font-size="17" font-weight="600" fill="${c.ink}">` +
      `<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="${c.ink}" stroke-width="2"/>` +
      `<circle cx="${x}" cy="${y}" r="3.5" fill="${c.ink}"/>` +
      `<text x="${tx + (tx > x ? 6 : -6)}" y="${ty + 6}" text-anchor="${tx > x ? 'start' : 'end'}">${text}</text></g>`;
    parts.push(label(300, 62, '细胞壁', 300, 28));
    parts.push(label(300, 342, '液泡', 300, 342));
    parts.push(label(196, 196, '细胞核', 96, 150));
    parts.push(label(456, 196, '叶绿体', 548, 150));
    parts.push(label(500, 300, '线粒体', 560, 330));
    parts.push(label(440, 428, '高尔基体', 548, 470));
    parts.push(label(214, 474, '质膜', 96, 520));
  }

  return parts.join('');
}

export function cellDiagramSvg(c: DiagramColors, size = 600, labels = true): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="${size}" height="${size}">${cellDiagramMarkup(c, labels)}</svg>`;
}

/** 把静态剖面图画到 2D 画布上（海报与 OG 图片用）。 */
export async function drawCellDiagram(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  c: DiagramColors,
  labels = false,
): Promise<void> {
  const svg = cellDiagramSvg(c, size, labels);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  ctx.drawImage(img, x, y, size, size);
}
