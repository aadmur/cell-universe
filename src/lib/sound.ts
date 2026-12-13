import { Howl, Howler } from 'howler';
import { useAppStore } from '../store/useAppStore';

/**
 * 声音：全部程序化合成（运行时生成 WAV），默认静音、显式开启。
 * 环境底噪 + 各过程专属音景 + 交互反馈。
 */

export type SoundName =
  | 'tick'
  | 'good'
  | 'bad'
  | 'zoom'
  | 'step'
  | 'ambient'
  | 'light'
  | 'pulse'
  | 'flow'
  | 'spin'
  | 'water';

type Wave = (t: number, i: number, rate: number) => number;

const TAU = Math.PI * 2;

/** 把一段波形渲染成 16 位单声道 WAV 的 data URI。 */
function renderWav(seconds: number, rate: number, wave: Wave): string {
  const count = Math.floor(seconds * rate);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + count * 2, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, count * 2, true);
  for (let i = 0; i < count; i++) {
    const t = i / rate;
    const v = Math.max(-1, Math.min(1, wave(t, i, rate)));
    view.setInt16(44 + i * 2, Math.round(v * 32767), true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

/** 首尾相接的淡入淡出包络，让循环音景没有接缝。 */
const loopEnv = (t: number, seconds: number) => {
  const edge = 0.25;
  return Math.min(1, t / edge, (seconds - t) / edge);
};

const noise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};

const RATE = 22050;

const RECIPES: Record<SoundName, { seconds: number; loop: boolean; volume: number; wave: Wave }> = {
  tick: {
    seconds: 0.07,
    loop: false,
    volume: 0.35,
    wave: (t) => Math.sin(TAU * 880 * t) * Math.exp(-t * 60),
  },
  step: {
    seconds: 0.12,
    loop: false,
    volume: 0.3,
    wave: (t) => Math.sin(TAU * (520 + 260 * (t / 0.12)) * t) * Math.exp(-t * 28),
  },
  good: {
    seconds: 0.42,
    loop: false,
    volume: 0.4,
    wave: (t) => {
      const f = t < 0.14 ? 660 : t < 0.28 ? 880 : 1320;
      return Math.sin(TAU * f * t) * Math.exp(-((t % 0.14) * 14)) * 0.8;
    },
  },
  bad: {
    seconds: 0.3,
    loop: false,
    volume: 0.35,
    wave: (t) => Math.sin(TAU * 150 * t) * (1 - t / 0.3) * (0.6 + 0.4 * Math.sin(TAU * 30 * t)),
  },
  zoom: {
    seconds: 0.5,
    loop: false,
    volume: 0.25,
    wave: (t, i) => {
      const sweep = Math.sin(TAU * (200 + 900 * t) * t);
      return (sweep * 0.5 + noise(i) * 0.25) * Math.sin((Math.PI * t) / 0.5);
    },
  },
  ambient: {
    seconds: 6,
    loop: true,
    volume: 0.22,
    wave: (t) =>
      (Math.sin(TAU * 55 * t) * 0.5 +
        Math.sin(TAU * 82.5 * t) * 0.25 +
        Math.sin(TAU * 110 * t + Math.sin(TAU * 0.5 * t)) * 0.2) *
      loopEnv(t, 6) *
      (0.8 + 0.2 * Math.sin(TAU * 0.33 * t)),
  },
  light: {
    seconds: 5,
    loop: true,
    volume: 0.2,
    wave: (t) => {
      const chime = (f: number, at: number) =>
        t > at ? Math.sin(TAU * f * (t - at)) * Math.exp(-(t - at) * 3.2) : 0;
      return (chime(1046, 0.2) + chime(1318, 1.1) + chime(1568, 2.3) + chime(1174, 3.4)) * 0.35 +
        Math.sin(TAU * 220 * t) * 0.06;
    },
  },
  pulse: {
    seconds: 4,
    loop: true,
    volume: 0.3,
    wave: (t) => {
      const beat = (t % 1) / 1;
      const thump = Math.sin(TAU * 70 * t) * Math.exp(-beat * 9);
      const breath = Math.sin(TAU * 0.25 * t) * 0.12;
      return (thump + breath) * loopEnv(t, 4);
    },
  },
  flow: {
    seconds: 5,
    loop: true,
    volume: 0.16,
    wave: (t, i) => {
      const n = noise(Math.floor(i / 6));
      return n * 0.25 * (0.5 + 0.5 * Math.sin(TAU * 0.4 * t)) * loopEnv(t, 5);
    },
  },
  spin: {
    seconds: 3,
    loop: true,
    volume: 0.2,
    wave: (t) => {
      const tick = (t % 0.75) / 0.75;
      return Math.sin(TAU * (tick < 0.5 ? 420 : 320) * t) * Math.exp(-tick * 18) * loopEnv(t, 3);
    },
  },
  water: {
    seconds: 5,
    loop: true,
    volume: 0.22,
    wave: (t) => {
      const drop = (at: number, f: number) =>
        t > at ? Math.sin(TAU * (f + 400 * (t - at)) * (t - at)) * Math.exp(-(t - at) * 12) : 0;
      return (drop(0.3, 700) + drop(1.6, 900) + drop(2.9, 620) + drop(3.8, 820)) * 0.5;
    },
  },
};

const cache = new Map<SoundName, Howl>();
let current: { name: SoundName; howl: Howl } | null = null;

function get(name: SoundName): Howl {
  const cached = cache.get(name);
  if (cached) return cached;
  const recipe = RECIPES[name];
  const howl = new Howl({
    src: [renderWav(recipe.seconds, RATE, recipe.wave)],
    format: ['wav'],
    loop: recipe.loop,
    volume: recipe.volume,
  });
  cache.set(name, howl);
  return howl;
}

const enabled = (): boolean => useAppStore.getState().sound;

/** 交互反馈：短音效。 */
export function play(name: SoundName): void {
  if (!enabled()) return;
  Howler.mute(false);
  get(name).play();
}

/** 切换音景：传入 null 回到环境底噪。 */
export function setSoundscape(name: SoundName | null): void {
  if (!enabled()) return;
  const next = name ?? 'ambient';
  if (current?.name === next) return;
  if (current) current.howl.stop();
  const howl = get(next);
  howl.play();
  current = { name: next, howl };
}

export function stopAll(): void {
  if (current) {
    current.howl.stop();
    current = null;
  }
  Howler.mute(true);
}

/** 声音开关变化时调用：开启时启动环境底噪，关闭时全部静音。 */
export function syncSound(on: boolean): void {
  if (!on) {
    stopAll();
    return;
  }
  Howler.mute(false);
  setSoundscape('ambient');
}
