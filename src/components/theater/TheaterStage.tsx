import { useRef } from 'react';
import { Download, Minus, Plus, RotateCcw } from 'lucide-react';
import { useStage } from '../../lib/useStage';
import type { TheaterMeta } from '../../content/theaters';
import { createTheaterScene } from '../../three/theater/TheaterScene';

interface Props {
  meta: TheaterMeta;
  view: 'organelle' | 'membrane';
  activeStep: number;
  playing: boolean;
  time?:number;
  labelsOn: boolean;
  onSelectStep: (step: number) => void;
  focus?:string;
  onFocus?:(id:string)=>void;
}

function TheaterFallback({ meta, view }: { meta: TheaterMeta; view: Props['view'] }) {
  const chloroplast = meta.id === 'chloroplast';
  return <div className="theater-fallback" role="img" aria-label={`${meta.title}${view}静态降级示意图`}>
    <svg viewBox="0 0 600 330" aria-hidden="true">
      <rect width="600" height="330" fill="var(--c-card)" />
      {view === 'organelle' ? <>
        <ellipse cx="300" cy="170" rx="235" ry="125"
          fill={chloroplast ? 'var(--c-mint)' : 'var(--c-coral)'} opacity=".45"
          stroke="var(--c-ink)" strokeWidth="5" />
        <ellipse cx="300" cy="170" rx="220" ry="110" fill="none" stroke="var(--c-ink)" strokeWidth="3" />
        {chloroplast ? [165, 230, 295, 360, 425].map(x => <g key={x}>
          {[0, 1, 2, 3, 4].map(i => <rect key={i} x={x} y={115 + i * 14} width="45" height="9" rx="4"
            fill="var(--c-leaf)" stroke="var(--c-ink)" />)}
        </g>) : <path d="M120 180Q160 90 200 180T280 180T360 180T440 180"
          fill="none" stroke="var(--c-butter)" strokeWidth="14" />}
        <circle cx="390" cy="230" r="19" fill="none" stroke="var(--c-coral)" strokeWidth="5" />
        {[140, 185, 360, 445].map(x => <circle key={x} cx={x} cy="230" r="4" fill="var(--c-ink)" />)}
      </> : <>
        <rect x="30" y="135" width="540" height="36" rx="18" fill="var(--c-mint)" stroke="var(--c-ink)" strokeWidth="3" />
        {[90, 180, 270, 370, 480].map((x, i) => <rect key={x} x={x} y="105" width="40" height="100" rx="17"
          fill={i === 4 ? 'var(--c-butter)' : 'var(--c-leaf)'} stroke="var(--c-ink)" strokeWidth="3" />)}
        <path d="M100 150H490" stroke="var(--c-coral)" strokeWidth="4" strokeDasharray="4 12" />
        {[140, 200, 260, 320, 380].map(x => <text key={x} x={x} y={70 + (x % 3) * 8}
          fill="var(--c-ink)" fontSize="18">H⁺</text>)}
        <text x="40" y="55" fill="var(--c-ink)" fontSize="16">{chloroplast ? '类囊体腔' : '膜间隙'}</text>
        <text x="40" y="260" fill="var(--c-ink)" fontSize="16">{chloroplast ? '叶绿体基质' : '线粒体基质'}</text>
        <text x="370" y="290" fill="var(--c-ink)" fontSize="16">ATP 合酶旋转 → ATP</text>
      </>}
    </svg>
    <p>当前设备无法使用 WebGL，已切换为静态示意图。步骤文字与播放控制仍可完整使用。</p>
  </div>;
}

export function TheaterStage(props: Props) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const { containerRef, canvasRef, labelRef, apiRef, failed } = useStage(
    elements => createTheaterScene(elements, () => ({ ...propsRef.current, onLost: () => undefined })),
    [props.meta.id],
  );
  return <div className="theater-stage-wrap">
    <div ref={containerRef} className="cell-stage theater-stage">
      <canvas ref={canvasRef} className="cell-stage__canvas" tabIndex={failed?-1:0} aria-hidden={failed} role="img"
        aria-label={`${props.meta.title}实时三维场景，可拖动旋转，使用加减按钮缩放`} />
      <div ref={labelRef} className="cell-stage__labels" hidden={failed} />
      {(failed) && <TheaterFallback meta={props.meta} view={props.view} />}
    </div>
    {!failed && <div className="theater-stage-tools hud">
      <button type="button" onClick={() => apiRef.current?.zoom(0.84)} aria-label="放大三维场景"><Plus size={17} /></button>
      <button type="button" onClick={() => apiRef.current?.zoom(1.18)} aria-label="缩小三维场景"><Minus size={17} /></button>
      <button type="button" onClick={() => apiRef.current?.reset()} aria-label="重置视角"><RotateCcw size={15} /></button>
      <button onClick={()=>void apiRef.current?.poster()} aria-label="导出海报"><Download size={16}/></button>
    </div>}
  </div>;
}
