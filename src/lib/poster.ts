import type {Stage} from '../three/runtime';
import {useAppStore} from '../store/useAppStore';
import { site } from '../content/site';
import type { Theme } from '../store/useAppStore';
import { formatNm } from './format';

export interface PosterOptions {
  /** 3D 舞台按当前视角渲染出的图版（正方形）。 */
  image: HTMLCanvasElement;
  kicker: string;
  title: string;
  subtitle: string;
  /** 比例尺代表的真实长度（纳米）与在图版上的像素长度。 */
  barNm: number;
  barPx: number;
  theme: Theme;
  fileName: string;
}

const W = 2400;
const H = 3200;
const PLATE = 2080;
const PLATE_X = 160;
const PLATE_Y = 640;

const COLORS = {
  riso: { bg: '#FAF4E8', ink: '#1E1B3A', card: '#FFFDF7', accent: '#FF7B6B', shadow: '#1E1B3A' },
  theater: { bg: '#0A0E1A', ink: '#EAF0FF', card: '#111A30', accent: '#86EAD0', shadow: '#000000' },
};

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else {
      line += ch;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * 标本海报：任意 3D 视角导出高分辨率 PNG，含标题、比例尺与孔版颗粒。
 * 输出 2400×3200。
 */
export async function exportPoster(options: PosterOptions): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const palette = COLORS[options.theme];
  const mono = `'JetBrains Mono', 'PingFang SC', 'Microsoft YaHei', monospace`;
  const display = `'Fraunces', 'Source Han Serif SC', 'Songti SC', 'SimSun', serif`;

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // 孔版颗粒
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    ctx.fillStyle = options.theme === 'riso' ? `rgba(30,27,58,${0.03 + Math.random() * 0.07})` : `rgba(160,185,255,${0.02 + Math.random() * 0.05})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + Math.random() * 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = palette.ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 46px ${mono}`;
  ctx.fillText(options.kicker, PLATE_X, 190);

  ctx.font = `700 150px ${display}`;
  const titleLines = wrap(ctx, options.title, PLATE, 2);
  titleLines.forEach((line, i) => ctx.fillText(line, PLATE_X, 340 + i * 170));

  ctx.font = `500 54px ${mono}`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(options.subtitle, PLATE_X, 340 + titleLines.length * 170 + 10);

  // 图版：圆角、墨线、偏移硬阴影
  ctx.fillStyle = palette.shadow;
  roundRect(ctx, PLATE_X + 26, PLATE_Y + 26, PLATE, PLATE, 48);
  ctx.fill();
  ctx.save();
  roundRect(ctx, PLATE_X, PLATE_Y, PLATE, PLATE, 48);
  ctx.clip();
  ctx.drawImage(options.image, PLATE_X, PLATE_Y, PLATE, PLATE);
  ctx.restore();
  ctx.lineWidth = 10;
  ctx.strokeStyle = palette.ink;
  roundRect(ctx, PLATE_X, PLATE_Y, PLATE, PLATE, 48);
  ctx.stroke();

  // 比例尺
  const barY = PLATE_Y + PLATE + 110;
  const barW = Math.min(PLATE, Math.max(120, options.barPx));
  ctx.fillStyle = palette.ink;
  ctx.fillRect(PLATE_X, barY, barW, 18);
  ctx.fillRect(PLATE_X, barY - 22, 8, 62);
  ctx.fillRect(PLATE_X + barW - 8, barY - 22, 8, 62);
  ctx.font = `500 56px ${mono}`;
  ctx.fillText(formatNm(options.barNm), PLATE_X + barW + 36, barY + 24);

  ctx.font = `500 40px ${mono}`;
  ctx.globalAlpha = 0.75;
  ctx.fillText(`${site.brand} · ${site.title}`, PLATE_X, H - 110);
  ctx.globalAlpha = 1;

  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = options.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function saveStage(stage:Stage,title:string,subject:string,nmPerUnit:number) {
  const view=stage.viewHeightUnits()*nmPerUnit;
  const target=view*.19;
  const step=10**Math.floor(Math.log10(target));
  const barNm=([5,2,1].find(k=>k*step<=target)??1)*step;
  return exportPoster({
    image:stage.capture(PLATE,PLATE),kicker:site.title,title,
    subtitle:subject+' · 焦平面参考尺，局部结构经教学放大',
    barNm,barPx:PLATE*barNm/view,theme:useAppStore.getState().theme,
    fileName:subject+'-标本海报.png'
  });
}
