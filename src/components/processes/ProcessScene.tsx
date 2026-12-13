import { Gauge, Microscope, Sun, Waves } from 'lucide-react';
import { proteinRoutes, type ProteinRoute } from '../../content/processes';
import { ProcessVisual, type VisualProps } from './ProcessVisuals';

interface Props extends VisualProps {
  id: string;
  title: string;
  onConcentration: (value: number) => void;
  onOxygen: (value: number) => void;
  onMagnification: (value: number) => void;
  onIllumination: (value: number) => void;
  onRoute: (route: ProteinRoute) => void;
}

function Slider({ label, value, min, max, step = 1, unit, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  return <label className="process-slider">
    <span>{label}<output>{value.toFixed(step < 1 ? 2 : 0)}{unit}</output></span>
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={event => onChange(Number(event.target.value))} />
  </label>;
}

export function ProcessScene(props: Props) {
  return <section className="process-visual riso-card" aria-label={`${props.title}可视化场景`}>
    <div className="process-visual__top">
      <span className="chip"><Waves size={13} aria-hidden="true" />程序化动态示意</span>
      <span className="process-visual__step">步骤 {props.step} · {Math.round(props.progress * 100)}%</span>
    </div>
    <ProcessVisual {...props} />
    {props.id === 'protein' && <div className="process-routes" role="group" aria-label="蛋白质分拣路线">
      {proteinRoutes.map(route => <button key={route.id} type="button"
        className="riso-pill" data-active={props.route === route.id}
        aria-pressed={props.route === route.id} title={route.hint}
        onClick={() => props.onRoute(route.id)}>{route.label}</button>)}
    </div>}
    {props.id === 'plasmolysis' && <div className="process-sliders">
      <Slider label="外界溶液浓度" value={props.concentration} min={0.05} max={1.2}
        step={0.01} unit=" mol/L" onChange={props.onConcentration} />
      <p>0.28 mol/L 为演示用等渗参考；降低浓度可观察复原。</p>
    </div>}
    {props.id === 'photorespiration' && <div className="process-sliders">
      <Slider label="O₂ 相对竞争比例" value={props.oxygen} min={5} max={95}
        unit="%" onChange={props.onOxygen} />
      <p>CO₂ 相对比例为 {100 - props.oxygen}%；滑块改变分支强弱，百分比不代表实测速率。</p>
    </div>}
    {props.id === 'streaming' && <div className="process-sliders process-sliders--two">
      <Slider label="放大倍数" value={props.magnification} min={60} max={160}
        unit="%" onChange={props.onMagnification} />
      <Slider label="光照强度" value={props.illumination} min={10} max={100}
        unit="%" onChange={props.onIllumination} />
    </div>}
    <div className="process-visual__foot">
      <span><Microscope size={14} aria-hidden="true" />结构与粒子数量经教学简化</span>
      <span><Gauge size={14} aria-hidden="true" />控制即时生效</span>
      <Sun size={14} aria-hidden="true" />
    </div>
  </section>;
}