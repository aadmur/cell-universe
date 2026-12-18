import { Crosshair, Download, Eye, EyeOff, Minus, RotateCcw, Plus, MoveHorizontal } from 'lucide-react';
import {useEffect,useRef} from 'react';
import {SpecimenIcon} from './SpecimenIcon';
import { journey, specimenNm, stopDepth, type JourneyStop } from '../../content/journey';
import { site } from '../../content/site';
import { formatNm } from '../../lib/format';
import { DEPTH_MAX, DEPTH_MIN, landmarkStop, type JourneyHud as Hud } from '../../three/journey/JourneyScene';

interface Props {
  hud: Hud;
  stop: JourneyStop;
  stopIndex: number;
  free: boolean;
  depth: number;
  labelsOn: boolean;
  canReplay: boolean;
  onZoom: (factor: number) => void;
  onDepth: (depth: number) => void;
  onJump: (index: number) => void;
  onToggleLabels: () => void;
  onReset:()=>void;
  onPoster: () => void;
  onReplay: () => void;
}

/** 右上角常驻的“当前尺度”标尺与旅程控制。 */
export function JourneyHud({
  hud,
  stop,
  stopIndex,
  free,
  depth,
  labelsOn,
  canReplay,
  onZoom,
  onDepth,
  onJump,
  onToggleLabels,
  onPoster,
  onReset,
  onReplay,
}: Props) {
  const strip=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=strip.current;
    if (!el) return;
    const active=el.children[stopIndex] as HTMLElement;
    el.scrollLeft=active.offsetLeft+active.offsetWidth/2-el.clientWidth/2;
  },[stopIndex]);
  const canLabel=!!landmarkStop(hud.depth);
  function tool(name:string,action:()=>void,icon:React.ReactNode,pressed?:boolean,disabled=false){
    return <button type="button" aria-label={name} title={disabled?'在玉米或植物细胞站查看结构标签':name} disabled={disabled} aria-pressed={pressed} onClick={action}>{icon}</button>
  }
  return <>
    <div className="scale-meter" role="group" aria-label={journey.hud.currentScale} title={'标本典型尺寸 · '+journey.hud.viewHeight+' '+formatNm(hud.viewNm)}>
      <div><span>{journey.hud.currentScale}</span><strong>{Math.abs(stopDepth(stop)-hud.depth)<.002?journey.hero.units[stopIndex]:formatNm(specimenNm(hud.depth))}</strong></div>
      <div><i style={{width:hud.barPx}}/><small>{formatNm(hud.barNm).replace(' 微米',' μm').replace(' 纳米',' nm').replace(' 毫米',' mm').replace(' 厘米',' cm')}</small></div>
    </div>
    <div className="lens-tools teacher-hide" role="group" aria-label="镜头工具">
      {tool(journey.hud.zoomIn,()=>onZoom(.84),<Plus/>)}
      {tool(journey.hud.zoomOut,()=>onZoom(1.19),<Minus/>)}
      {tool('重置视角',onReset,<Crosshair/>)}
      {tool('结构标签',onToggleLabels,canLabel&&labelsOn?<Eye/>:<EyeOff/>,canLabel&&labelsOn,!canLabel)}
      {tool(site.ui.poster,onPoster,<Download/>)}
      {canReplay && tool(site.ui.replayIntro,onReplay,<RotateCcw/>)}
    </div>
    {free&&<label className="lens-depth">{journey.hud.depth}<input type="range" min={DEPTH_MIN} max={DEPTH_MAX} step={.001} value={depth} onChange={e=>onDepth(+e.target.value)} /></label>}
    <div className="station-tray">
      <div className="tray-info"><span>十的次方之旅</span><b>0{stopIndex+1} <em>/ 07</em></b><MoveHorizontal className="swipe-hint" size={18}/></div>
      <div ref={strip} role="group" aria-label={journey.hud.stops} className="station-track">
        {journey.stops.map((s,i)=><button key={s.id} aria-label={`站点 ${i+1}：${s.title}`} aria-current={i===stopIndex?'step':undefined} onClick={()=>onJump(i)}>
          <SpecimenIcon index={i}/><span>{journey.hero.stops[i]}</span><small>{journey.hero.units[i]}</small>
        </button>)}
      </div>
    </div>
    <span className="sr-only">{stop.title} {stop.sizeDisplay}</span>
  </>;
}
