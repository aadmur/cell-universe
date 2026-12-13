import {useReducedMotion} from '../processes/useProcessPlayback';
import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Droplets, Filter, Paintbrush, Play } from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { InstrumentHeader, type LabComponentProps } from './shared';

const stageNames = ['准备材料', '研磨完成', '进入画线', '细线完成', '层析中', '观察完成'];
const mistakeNames: Record<string, string> = {
  calcium: '未加碳酸钙',
  silica: '未加二氧化硅',
  ethanol: '用清水代替无水乙醇',
  unfiltered: '未过滤直接画线',
  thick: '滤液细线过粗',
  flooded: '层析液没过滤液细线',
};

const bands = [
  { name: '胡萝卜素', color: '#ed8b32', y: 88 },
  { name: '叶黄素', color: '#f1cf45', y: 132 },
  { name: '叶绿素 a', color: '#2d9a78', y: 176 },
  { name: '叶绿素 b', color: '#8aaa45', y: 220 },
];

export function PigmentLab({ onReportData }: LabComponentProps) {
  const [drag,setDrag]=useState<{x:number;y:number}|null>(null);
  const reduced=useReducedMotion();
  const lab = useLabStore((state) => state.pigment);
  const setLab = useLabStore((state) => state.setPigment);
  const { stage, mistakes, calcium, silica, ethanol, thick, flooded } = lab;
  const unfiltered = mistakes.includes('unfiltered');

  useEffect(() => {
    if (stage !== 4) return;
    const timer = window.setTimeout(() => setLab({ stage: 5 }), reduced ? 0 : 1100);
    return () => window.clearTimeout(timer);
  }, [stage, setLab,reduced]);

  useEffect(() => {
    const bandResult = flooded
      ? '色素直接溶入层析液，纸条上没有四条带'
      : !ethanol
        ? '提取液接近无色，纸条上没有清晰色素带'
        : stage >= 4
          ? '可见胡萝卜素、叶黄素、叶绿素 a、叶绿素 b（从上到下）'
          : '尚未层析';
    onReportData({
      title: '色素提取与分离实验记录',
      observations: [
        { label: '当前进度', value: stageNames[stage] ?? '未知' },
        {
          label: '研磨条件',
          value: `碳酸钙${calcium ? '已加' : '未加'}；二氧化硅${silica ? '已加' : '未加'}；溶剂${ethanol ? '无水乙醇' : '清水'}`,
        },
        { label: '过滤与画线', value: `${unfiltered ? '未过滤' : '已过滤或尚未跳过过滤'}；${stage >= 3 ? (thick ? '粗线' : '细线') : '未画线'}` },
        { label: '层析液位置', value: stage >= 4 ? (flooded ? '没过滤液细线' : '低于滤液细线') : '未层析' },
        { label: '观察结果', value: bandResult },
        { label: '错误操作记录', value: mistakes.length ? mistakes.map((id) => mistakeNames[id] ?? id).join('、') : '无' },
      ],
      conclusion: flooded
        ? '本次操作不能形成色素带，应使层析液液面低于滤液细线后重做。'
        : !ethanol
          ? '光合色素不溶于清水，应使用无水乙醇提取后重做。'
          : !calcium || !silica || thick || unfiltered
            ? '已观察到错误操作造成的色素含量、颜色或分离质量变化，需对照正确流程分析。'
            : stage >= 4
              ? '四条色素带顺序正确，说明不同色素在层析液中的溶解度与扩散速度不同。'
              : '实验尚未完成，请继续操作并记录最终结果。',
    });
  }, [stage, mistakes, calcium, silica, ethanol, thick, flooded, unfiltered, onReportData]);

  const addMistakes = (ids: string[]) => Array.from(new Set([...mistakes, ...ids]));

  const grind = () => {
    const errors = [
      ...(!calcium ? ['calcium'] : []),
      ...(!silica ? ['silica'] : []),
      ...(!ethanol ? ['ethanol'] : []),
    ];
    setLab({ stage: 1, mistakes: addMistakes(errors) });
  };

  const filter = () => setLab({ stage: 2 });
  const skipFilter = () => setLab({ stage: 2, mistakes: addMistakes(['unfiltered']) });
  const drawLine = (isThick: boolean) =>
    setLab({ stage: 3, thick: isThick, mistakes: isThick ? addMistakes(['thick']) : mistakes });
  const develop = (willFlood: boolean) =>
    setLab({
      stage: 4,
      flooded: willFlood,
      mistakes: willFlood ? addMistakes(['flooded']) : mistakes,
    });

  const solutionColor = !ethanol ? '#c8d9d2' : !calcium ? '#b99a45' : '#409557';
  const solutionOpacity = !ethanol ? 0.25 : !silica ? 0.48 : 0.92;
  const showBands = stage >= 4 && !flooded && ethanol;
  const action = [
    {start:[254,82],end:[161,175],hint:'拖动研杵到叶片上研磨',run:grind},
    {start:[168,169],end:[341,143],hint:'将提取液拖到漏斗中过滤',run:filter},
    {start:[336,311],end:[530,258],hint:'将滤液拖到滤纸下端画线',run:()=>drawLine(false)},
    {start:[529,72],end:[543,307],hint:'把滤纸拖向层析液，细线需保持在液面上方',run:()=>develop(false)}
  ][stage];
  const svgPoint=(event:React.PointerEvent<SVGSVGElement>)=>{
    const matrix=event.currentTarget.getScreenCTM();
    return matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
  };
  const consequences = [
    stage >= 1 && !calcium ? '滤液偏黄：叶绿素在研磨过程中受到破坏。' : '',
    stage >= 1 && !silica ? '滤液颜色偏浅：研磨不充分，色素提取量降低。' : '',
    stage >= 1 && !ethanol ? '滤液几乎无色：光合色素不溶于清水。' : '',
    unfiltered ? '滤液中有残渣：画线不均，并可能堵塞毛细吸管。' : '',
    stage >= 3 && thick ? '滤液线过粗：层析后色带变宽、重叠并拖尾。' : '',
    stage >= 4 && flooded ? '滤液细线被层析液浸没：色素溶走，纸条上没有色带。' : '',
  ].filter(Boolean);

  return (
    <section className="lab-instrument" aria-label="色素提取与分离交互仪器">
      <InstrumentHeader
        index="LAB 01"
        title="色素分离工作台"
        subtitle="研钵 · 过滤装置 · 纸层析槽"
        status={<span className={stage === 5 ? 'lab-live lab-live--done' : 'lab-live'}>{stageNames[stage]}</span>}
      />

      <div className="lab-progress" aria-label="实验进度">
        {['研磨', '过滤', '画线', '层析'].map((label, index) => {
          const threshold = index + 1;
          return (
            <div key={label} data-done={stage >= threshold} data-active={stage === index || (index === 3 && stage >= 4)}>
              <span>{stage >= threshold ? <Check size={13} /> : index + 1}</span>
              {label}
            </div>
          );
        })}
      </div>

      <div className="lab-visual lab-visual--pigment">
        {action&&<p className="px-4 pt-3 text-sm font-semibold" aria-live="polite">{action.hint}，也可使用下方操作按钮。</p>}
        <svg viewBox="0 0 720 410" role="img"
          style={{userSelect:'none'}}
          onDragStart={event=>event.preventDefault()}
          onPointerDown={event=>{
            const p=svgPoint(event);
            if(!p||!action||Math.hypot(p.x-action.start[0],p.y-action.start[1])>76)return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            setDrag({x:p.x,y:p.y});
          }}
          onPointerMove={event=>{if(!drag)return;const p=svgPoint(event);if(p)setDrag({x:p.x,y:p.y})}}
          onPointerUp={event=>{
            const p=svgPoint(event);
            if(drag&&p&&action&&Math.hypot(p.x-action.end[0],p.y-action.end[1])<70){
              if(stage===3&&p.y>328)develop(true);
              else action.run();
            }
            setDrag(null);
          }}
          onPointerCancel={()=>setDrag(null)} aria-label={`实验台示意图，${stageNames[stage]}。${consequences.join('')}`}>
          <defs>
            <filter id="pigment-blur">
              <feGaussianBlur stdDeviation="2.2" />
            </filter>
            <linearGradient id="mortar-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--c-card)" />
              <stop offset="1" stopColor="var(--c-mint)" stopOpacity=".32" />
            </linearGradient>
          </defs>
          <path d="M20 352 H700" className="lab-svg-bench" />
          <text x="32" y="34" className="lab-svg-label">A / 提取与过滤</text>
          <text x="414" y="34" className="lab-svg-label">B / 纸层析</text>

          <g aria-hidden="true">
            <path d="M55 170 Q70 310 190 310 Q310 310 325 170 Z" fill="url(#mortar-body)" className="lab-svg-outline" />
            <ellipse cx="190" cy="170" rx="135" ry="35" className="lab-svg-outline lab-svg-paper" />
            {stage >= 1 && <ellipse cx="190" cy="179" rx="112" ry="24" fill={solutionColor} opacity={solutionOpacity} />}
            {stage === 0 && (
              <g fill="#4c9c55">
                <path d="M108 165 l45-28 38 26-43 26z" />
                <path d="M182 157 l43-24 48 28-48 27z" />
                <path d="M153 184 l42-20 34 24-45 14z" />
              </g>
            )}
            <path d={stage === 0 ? 'M254 82 L204 213' : 'M274 70 L218 209'} className="lab-svg-pestle" />
            <text x="130" y="336" className="lab-svg-caption">研钵与研杵</text>

            {stage >= 1 && (
              <g>
                <path d="M294 112 H390 L350 190 V264 H330 V190 Z" className="lab-svg-outline lab-svg-paper" />
                <path d="M305 124 H379 L346 183 H333 Z" fill={unfiltered ? '#a99b76' : '#e8e1cb'} opacity=".9" />
                <path d="M340 193 V264" stroke={solutionColor} strokeWidth="4" strokeDasharray="5 8" opacity={solutionOpacity} />
                <path d="M292 264 H388 L375 338 H305 Z" className="lab-svg-outline lab-svg-paper" />
                <path d="M305 294 H375 L370 327 H310 Z" fill={solutionColor} opacity={solutionOpacity} />
                {unfiltered && (
                  <g fill="#75694c">
                    <circle cx="326" cy="310" r="4" /><circle cx="347" cy="318" r="3" /><circle cx="361" cy="305" r="4" />
                  </g>
                )}
                <text x="302" y="363" className="lab-svg-caption">{unfiltered ? '未过滤滤液' : '色素滤液'}</text>
              </g>
            )}

            <path d="M410 92 H674 L652 350 H432 Z" className="lab-svg-outline lab-svg-glass" />
            <path d={stage >= 4 && flooded ? 'M419 112 H665 L652 340 H432 Z' : 'M428 278 H656 L652 340 H432 Z'} fill={stage >= 4 && flooded && ethanol ? '#8cab67' : '#c8d7b5'} opacity=".48" />
            <path d="M495 52 H563 V292 H495 Z" className="lab-svg-paper lab-svg-outline" />
            {stage >= 3 && (
              <line x1="500" y1="258" x2="558" y2="258" stroke={solutionColor} strokeWidth={thick ? 15 : 4} opacity={solutionOpacity} />
            )}
            {showBands &&
              bands.map((band, index) => {
                const damaged = !calcium && index >= 2;
                return (
                  <g key={band.name} className={stage === 4 ? 'lab-band lab-band--running' : 'lab-band'}>
                    <rect
                      x={thick ? 493 : 502}
                      y={band.y - (thick ? 9 : 0)}
                      width={thick ? 72 : 54}
                      height={thick ? 32 : 13}
                      rx="6"
                      fill={damaged ? (index === 2 ? '#9b8c42' : '#829147') : band.color}
                      opacity={solutionOpacity}
                      filter={thick ? 'url(#pigment-blur)' : undefined}
                    />
                    <text x="577" y={band.y + 10} className="lab-svg-band-label">{band.name}</text>
                  </g>
                );
              })}
            {stage < 4 && <text x="575" y="184" className="lab-svg-caption">等待层析</text>}
            {stage >= 4 && !ethanol && !flooded && <text x="558" y="184" className="lab-svg-warning">色素未被提取</text>}
            {stage >= 4 && flooded && <text x="573" y="184" className="lab-svg-warning">色素溶入层析液</text>}
            <path d="M477 52 H581" className="lab-svg-outline" />
            <text x="488" y="385" className="lab-svg-caption">{stage >= 4 ? (flooded ? '液面高于细线' : '液面低于细线') : '层析装置'}</text>
          </g>
          {action&&<g aria-hidden="true">
            <circle cx={action.end[0]} cy={action.end[1]} r="42" stroke="var(--c-ink)" strokeDasharray="7 6" strokeWidth="3" fill="var(--c-mint)" fillOpacity=".35"/>
            <g transform={`translate(${drag?.x??action.start[0]},${drag?.y??action.start[1]})`} style={{cursor:drag?'grabbing':'grab',touchAction:'none'}}>
              <circle r="45" fill="transparent"/>
              <circle r="27" fill="var(--c-butter)" stroke="var(--c-ink)" strokeWidth="3"/>
              <path d="M-14 0H14M-14 0l6-6m-6 6l6 6M14 0l-6-6m6 6l-6 6M0-14V14M0-14l6 6m-6-6l-6 6M0 14l6-6m-6 6l-6-6" stroke="#1e1b3a" fill="none" strokeWidth="2.6" strokeLinecap="round"/>
            </g>
          </g>}
        </svg>
      </div>

      <div className="lab-controls">
        <fieldset className="lab-fieldset" disabled={stage > 0}>
          <legend>01 研磨配料（可主动尝试错误条件）</legend>
          <div className="lab-button-grid lab-button-grid--three">
            <button type="button" className="lab-button lab-button--toggle" aria-pressed={calcium} onClick={() => setLab({ calcium: !calcium })}>
              碳酸钙 · {calcium ? '已加入' : '未加入'}
            </button>
            <button type="button" className="lab-button lab-button--toggle" aria-pressed={silica} onClick={() => setLab({ silica: !silica })}>
              二氧化硅 · {silica ? '已加入' : '未加入'}
            </button>
            <button type="button" className="lab-button lab-button--toggle" aria-pressed={ethanol} onClick={() => setLab({ ethanol: !ethanol })}>
              {ethanol ? '无水乙醇' : '清水（错误溶剂）'}
            </button>
          </div>
        </fieldset>

        <div className="lab-action-row" aria-label="色素实验操作">
          <button type="button" className="lab-button lab-button--primary" disabled={stage !== 0} onClick={grind}>
            <Play size={17} /> 开始研磨
          </button>
          <button type="button" className="lab-button" disabled={stage !== 1} onClick={filter}>
            <Filter size={17} /> 过滤滤液
          </button>
          <button type="button" className="lab-button lab-button--danger" disabled={stage !== 1} onClick={skipFilter}>
            不过滤，直接画线
          </button>
          <button type="button" className="lab-button" disabled={stage !== 2} onClick={() => drawLine(false)}>
            <Paintbrush size={17} /> 画细线（重复 2–3 次）
          </button>
          <button type="button" className="lab-button lab-button--danger" disabled={stage !== 2} onClick={() => drawLine(true)}>
            画粗线（错误）
          </button>
          <button type="button" className="lab-button lab-button--primary" disabled={stage !== 3} onClick={() => develop(false)}>
            <Droplets size={17} /> 正确层析
          </button>
          <button type="button" className="lab-button lab-button--danger" disabled={stage !== 3} onClick={() => develop(true)}>
            层析液没过滤液细线
          </button>
        </div>
      </div>

      <div className={consequences.length ? 'lab-observation lab-observation--warning' : 'lab-observation'} role="status" aria-live="polite">
        <AlertTriangle size={18} aria-hidden="true" />
        <div>
          <strong>{consequences.length ? '现象与后果' : '观察窗'}</strong>
          <p>{consequences.length ? consequences.join(' ') : stage === 5 ? '色带清晰且顺序正确。可重置后改变一个条件进行对照。' : '选择配料并按顺序操作；所有按钮均支持 Tab 与 Enter/空格键。'}</p>
        </div>
      </div>
    </section>
  );
}
