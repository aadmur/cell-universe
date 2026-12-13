import { useEffect, useRef, useState } from 'react';
import { Dna, Pause, Play, RotateCcw } from 'lucide-react';
import { endosymbiosis } from '../../content/theaters';
import { useReducedMotion } from '../processes/useProcessPlayback';

function StoryDrawing({ scene, progress }: { scene: number; progress: number }) {
  const entry = Math.min(1, progress * 1.5);
  const bacteriaX = scene === 0 ? 750 - entry * 415 : 335;
  return <svg className="endosymbiosis-drawing" viewBox="0 0 900 340"
    role="img" aria-label="内共生起源分镜示意：以叶绿体起源为例，线粒体另有独立起源事件">
    <defs>
      <marker id="story-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0 0L10 5 0 10Z" fill="var(--c-ink)" />
      </marker>
    </defs>
    <rect width="900" height="340" fill="var(--c-paper)" />
    <ellipse cx={scene === 4 ? 450 : 340} cy="180" rx={scene === 4 ? 405 : 235} ry="130" fill="var(--c-mint)" opacity=".2"
      stroke="var(--c-ink)" strokeWidth="4" />
    {scene === 0 && <path d="M510 120Q410 105 405 185Q410 245 490 225" fill="none"
      stroke="var(--c-ink)" strokeWidth="4" strokeDasharray="8 7" />}
    <ellipse cx="275" cy="175" rx="65" ry="58" fill="#c79ad9" opacity=".5"
      stroke="var(--c-ink)" strokeWidth="3" />
    <text x="275" y="181" textAnchor="middle" fill="var(--c-ink)" fontSize="15">细胞核</text>
    {scene < 4 && <g transform={`translate(${bacteriaX} ${scene === 0 ? 165 : 235})`}>
      <rect x="-67" y="-32" width="134" height="64" rx="32" fill="var(--c-leaf)" opacity=".8"
        stroke="var(--c-ink)" strokeWidth="3" />
      {scene >= 2 && <rect x="-78" y="-42" width="156" height="84" rx="42" fill="none"
        stroke="var(--c-coral)" strokeWidth="4" />}
      <circle r="17" fill="none" stroke="var(--c-butter)" strokeWidth="4" />
      <text y="58" textAnchor="middle" fill="var(--c-ink)" fontSize="14">
        {scene === 0 ? '蓝细菌（叶绿体支线）' : '内共生的蓝细菌'}
      </text>
    </g>}
    {scene === 2 && <g fill="var(--c-ink)" fontSize="14">
      <text x="605" y="135">外膜保留细菌特征和宿主成分</text>
      <text x="605" y="170">蓝细菌质膜 → 内膜</text>
      <path d="M590 130L455 185" stroke="var(--c-ink)" strokeWidth="2" markerEnd="url(#story-arrow)" />
    </g>}
    {scene === 3 && <g>
      <path d="M410 210Q370 120 325 145" fill="none" stroke="var(--c-coral)" strokeWidth="4"
        strokeDasharray="7 5" markerEnd="url(#story-arrow)" />
      <text x="600" y="120" fill="var(--c-ink)" fontSize="16">多数基因丢失或转移至细胞核</text>
      <text x="600" y="160" fill="var(--c-ink)" fontSize="16">仍保留少量环状 DNA</text>
      <text x="600" y="200" fill="var(--c-ink)" fontSize="16">保留自身核糖体与双层膜</text>
    </g>}
    {scene === 4 && <g>
      <g transform="translate(490 140)">
        <ellipse rx="85" ry="48" fill="var(--c-mint)" stroke="var(--c-ink)" strokeWidth="3" />
        {[0, 1, 2].map(i => <rect key={i} x={-45 + i * 30} y="-20" width="15" height="40"
          fill="var(--c-leaf)" stroke="var(--c-ink)" />)}
        <text y="78" textAnchor="middle" fill="var(--c-ink)" fontSize="15">叶绿体 · 蓝细菌起源</text>
      </g>
      <g transform="translate(690 140)">
        <ellipse rx="85" ry="48" fill="var(--c-coral)" opacity=".65" stroke="var(--c-ink)" strokeWidth="3" />
        <path d="M-60 0Q-40-35-20 0T20 0T60 0" fill="none" stroke="var(--c-butter)" strokeWidth="8" />
        <text y="78" textAnchor="middle" fill="var(--c-ink)" fontSize="15">线粒体 · 好氧细菌起源</text>
      </g>
      <text x="590" y="275" textAnchor="middle" fill="var(--c-ink)" fontSize="14">两个独立的演化事件，不是线粒体变成叶绿体</text>
    </g>}
    <text x="30" y="35" fill="var(--c-ink)" fontSize="13">宿主细胞（演化示意）</text>
    <text x="30" y="315" fill="var(--c-ink)" fontSize="12" opacity=".7">结构与演化时长均为示意，箭头不表示直接观察到的瞬间。</text>
  </svg>;
}

export function EndosymbiosisPlayer() {
  const [seconds, setSeconds] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const frame = useRef(0);
  const sceneIndex = Math.min(endosymbiosis.scenes.length - 1, Math.floor(seconds / 12));
  const scene = endosymbiosis.scenes[sceneIndex];
  const sceneProgress = seconds >= 60 ? 1 : (seconds % 12) / 12;

  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  useEffect(() => {
    if (!playing || reduced) return;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      setSeconds(value => {
        const next = Math.min(60, value + delta);
        if (next >= 60) setPlaying(false);
        return next;
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, reduced]);

  const toggle = () => {
    if (reduced) return;
    if (seconds >= 60) setSeconds(0);
    setPlaying(value => !value);
  };

  return <section className="endosymbiosis riso-card" aria-labelledby="endosymbiosis-title">
    <div className="endosymbiosis__heading">
      <div>
        <p className="font-mono text-[11px] tracking-[0.08em] text-ink/70">{endosymbiosis.kicker}</p>
        <h2 id="endosymbiosis-title">{endosymbiosis.title}</h2>
      </div>
      <Dna size={30} aria-hidden="true" />
    </div>
    <p className="endosymbiosis__lede">{endosymbiosis.lede}</p>
    <StoryDrawing scene={sceneIndex} progress={sceneProgress} />
    <div className="endosymbiosis__caption" aria-live="polite">
      <span>{String(sceneIndex + 1).padStart(2, '0')} / 05</span>
      <h3>{scene.title}</h3>
      <p>{scene.text}</p>
    </div>
    <div className="endosymbiosis__transport">
      <button type="button" className="riso-pill" onClick={toggle}
        aria-label={playing ? '暂停内共生短片' : '播放内共生短片'} disabled={reduced}>
        {playing ? <Pause size={17} /> : <Play size={17} />}{playing ? '暂停' : '播放'}
      </button>
      <button type="button" className="riso-pill" aria-label="短片回到开头"
        onClick={() => { setPlaying(false); setSeconds(0); }}><RotateCcw size={15} /></button>
      <label htmlFor="endosymbiosis-progress">短片进度</label>
      <input id="endosymbiosis-progress" type="range" min="0" max="60" step="0.01"
        value={seconds} onChange={event => { setPlaying(false); setSeconds(Number(event.target.value)); }} />
      <output>{Math.floor(seconds).toString().padStart(2, '0')} / 60 秒</output>
    </div>
    <div className="endosymbiosis__chapters">
      {endosymbiosis.scenes.map((item, index) => <button key={item.id} type="button"
        data-active={index === sceneIndex} onClick={() => { setPlaying(false); setSeconds(index * 12); }}>
        {index * 12}″ {item.title}</button>)}
    </div>
    <details className="endosymbiosis__notes">
      <summary>考点与简化说明</summary>
      <ul>{endosymbiosis.exam.map(point => <li key={point}>{point}</li>)}</ul>
      <p>{endosymbiosis.simplify}</p>
      {reduced && <p>已尊重减少动态效果偏好：请拖动进度或选择分镜，画面不会自动播放。</p>}
    </details>
  </section>;
}
