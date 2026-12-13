import { useId, type ReactNode } from 'react';
import type { ProteinRoute } from '../../content/processes';

export interface VisualProps {
  step: number;
  progress: number;
  phase: number;
  concentration: number;
  oxygen: number;
  magnification: number;
  illumination: number;
  route: ProteinRoute;
}

const TAU = Math.PI * 2;
const cycle = (phase: number, offset = 0) => (phase + offset) % 1;
const active = (step: number, ...steps: number[]) => steps.includes(step);

function Label({ x = 0, y, children, anchor = 'middle' }: {
  x?: number | string;
  y: number | string;
  children: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return <text x={x} y={y} textAnchor={anchor} className="process-svg__label">{children}</text>;
}

function Dot({ x, y, color = 'coral', r = 5 }: { x: number; y: number; color?: string; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill={`var(--viz-${color})`} stroke="var(--viz-ink)" strokeWidth="1.5" />;
}

function Arrow({ d, color = 'ink', width = 2 }: { d: string; color?: string; width?: number }) {
  return <path d={d} fill="none" stroke={`var(--viz-${color})`} strokeWidth={width} markerEnd={`url(#process-arrow-${color})`} />;
}

function Photosynthesis({ step, progress, phase }: VisualProps) {
  const electron = cycle(phase, 0.05);
  const chainX = 150 + electron * 395;
  const calvinA = phase * TAU;
  return <>
    <rect x="35" y="195" width="830" height="30" rx="15" fill="var(--viz-mint)" opacity=".4" />
    {[180, 310, 470, 610, 760].map((x, i) => <g key={x} className={active(step, i < 4 ? i + 1 : 0) ? 'is-active' : ''}>
      <rect x={x - 25} y="165" width="50" height="90" rx="20" fill={i === 4 ? 'var(--viz-butter)' : 'var(--viz-leaf)'} stroke="var(--viz-ink)" strokeWidth="3" />
      <Label x={x} y="150">{['PSⅡ', 'PQ / b₆f', 'PC', 'PSⅠ', 'ATP 合酶'][i]}</Label>
    </g>)}
    <Label x={50} y="125">类囊体腔（H⁺ 较多）</Label>
    <Label x={50} y="275">叶绿体基质</Label>
    <Arrow d="M 150 210 C 275 170, 400 255, 610 210" color="coral" />
    {Array.from({ length: 5 }, (_, i) => <Dot key={i} x={150 + cycle(phase, i / 5) * 460} y={210 + Math.sin(cycle(phase, i / 5) * TAU) * 18} r={5} />)}
    <g opacity={active(step, 1) ? 1 : 0.55}>
      <Arrow d={`M ${95 + progress * 35} 55 L 155 165`} color="butter" width={4} />
      <Label x={62} y="48">光能 + H₂O</Label>
      <Label x={120 + progress * 22} y={95 - progress * 25}>O₂ ↑</Label>
      <Label x={195} y="112">H⁺ + e⁻</Label>
    </g>
    {Array.from({ length: 8 }, (_, i) => <Dot key={i} x={260 + i * 42} y={116 + Math.sin(phase * TAU + i) * 7} color="butter" r={4} />)}
    <g opacity={active(step, 3) ? 1 : 0.45}>
      <Arrow d="M 545 265 L 610 215" color="coral" />
      <Label x={535} y="298">e⁻ → NADP⁺ → NADPH</Label>
    </g>
    <g opacity={active(step, 4) ? 1 : 0.5}>
      <Arrow d="M 760 125 L 760 275" color="butter" />
      <g transform={`translate(760 272) rotate(${phase * 360})`}><circle r="24" fill="var(--viz-coral)" stroke="var(--viz-ink)" strokeWidth="3" /><path d="M-20 0H20M0-20V20" stroke="var(--viz-ink)" strokeWidth="4" /></g>
      <Label x={760} y="318">ADP + Pi → ATP</Label>
    </g>
    <g transform="translate(445 400)">
      <circle r="77" fill="none" stroke="var(--viz-leaf)" strokeWidth="3" strokeDasharray="7 6" />
      {['CO₂ 固定', 'C₃ 还原', 'C₅ 再生'].map((text, i) => {
        const a = -Math.PI / 2 + i * TAU / 3;
        return <g key={text} transform={`translate(${Math.cos(a) * 95} ${Math.sin(a) * 65})`}><rect x="-48" y="-15" width="96" height="30" rx="15" fill={active(step, i + 5) ? 'var(--viz-butter)' : 'var(--viz-card)'} stroke="var(--viz-ink)" strokeWidth="2" /><Label y="5">{text}</Label></g>;
      })}
      <Dot x={Math.cos(calvinA) * 77} y={Math.sin(calvinA) * 77} color="butter" r={9} />
      <Label y="5">卡尔文循环</Label>
      <Label x="-115" y="-20">CO₂ →</Label>
      <Label x="90" y="55">ATP / NADPH</Label>
    </g>
    <Arrow d="M 445 480 L 445 510" color="leaf" />
    <Label x={445} y="530">糖类等有机物</Label>
    <text x="35" y="555" className="process-svg__note">光反应：类囊体薄膜　｜　碳反应（暗反应）：基质　｜　电子示意，粒子数量不代表化学计量</text>
    {active(step, 2) && <circle cx={chainX} cy="210" r="14" fill="none" stroke="var(--viz-coral)" strokeWidth="3" />}
  </>;
}

function Respiration({ step, progress, phase }: VisualProps) {
  const a = phase * TAU;
  return <>
    <rect x="35" y="85" width="350" height="400" rx="26" fill="var(--viz-mint)" opacity=".16" stroke="var(--viz-ink)" strokeWidth="2" />
    <Label x={55} y="115" anchor="start">细胞质基质</Label>
    <rect x="430" y="80" width="430" height="410" rx="180" fill="var(--viz-coral)" opacity=".18" stroke="var(--viz-ink)" strokeWidth="4" />
    <rect x="450" y="100" width="390" height="370" rx="160" fill="none" stroke="var(--viz-coral)" strokeWidth="4" />
    <Label x={640} y="120">线粒体</Label>
    <g className={active(step, 1) ? 'is-active' : ''}>
      <path d="M115 200l32-20 32 20v38l-32 20-32-20z" fill="var(--viz-butter)" stroke="var(--viz-ink)" strokeWidth="3" />
      <Label x={147} y="285">葡萄糖 C₆</Label>
      <Arrow d="M 190 220 L 280 220" />
      {[0, 1].map(i => <g key={i} transform={`translate(310 ${190 + i * 65})`}><path d="M-18 0L0-16 18 0 0 16Z" fill="var(--viz-leaf)" stroke="var(--viz-ink)" strokeWidth="2" /><Label y="38">丙酮酸 C₃</Label></g>)}
      <Label x={215} y="175">少量 ATP + NADH</Label>
    </g>
    <g opacity={step >= 2 ? 1 : 0.35}>
      <Arrow d="M 350 220 C 410 220, 420 220, 490 220" color="leaf" />
      <Label x={425} y="195">氧化脱羧</Label>
      <Label x={520} y="195">CO₂ + NADH</Label>
      <Label x={520} y="250">乙酰 CoA</Label>
    </g>
    <g transform="translate(625 310)" className={active(step, 3) ? 'is-active' : ''}>
      <circle r="83" fill="none" stroke="var(--viz-coral)" strokeWidth="3" strokeDasharray="8 6" />
      {['柠檬酸', '中间产物', '草酰乙酸'].map((s, i) => { const b = i * TAU / 3; return <Label key={s} x={Math.cos(b) * 105} y={Math.sin(b) * 68}>{s}</Label>; })}
      <Dot x={Math.cos(a) * 83} y={Math.sin(a) * 83} color="butter" r={10} />
      <Label y="-5">柠檬酸循环</Label><Label y="17">CO₂ ↑ NADH / FADH₂</Label>
    </g>
    <g className={active(step, 4) ? 'is-active' : ''}>
      <path d="M455 405Q490 360 525 405T595 405T665 405T735 405T815 405" fill="none" stroke="var(--viz-ink)" strokeWidth="5" />
      <Label x={475} y="350">NADH（不是 NADPH）</Label>
      <Arrow d="M 485 380 L 730 380" color="coral" />
      {[0, 1, 2, 3].map(i => <Dot key={i} x={490 + cycle(phase, i / 4) * 225} y={380} r={5} />)}
      <Label x={805} y="375">O₂ → H₂O</Label>
      <Arrow d="M 750 340 L 750 290" color="butter" />
      <Label x={755} y="275">H⁺ 回流 → ATP 合酶 → 大量 ATP</Label>
    </g>
    <g opacity={active(step, 5) ? 1 : 0.3}>
      <Arrow d={`M 305 275 C 300 340, ${170 + progress * 30} 350, 140 405`} color="coral" />
      <Label x={150} y="375">缺氧分支：NADH → NAD⁺</Label>
      <Label x={150} y="430">酒精 + CO₂</Label><Label x={150} y="460">或乳酸</Label>
    </g>
  </>;
}

function Protein({ step, progress, phase, route }: VisualProps) {
  const destinations = {
    secretory: { x: 790, y: 110, label: '胞吐：分泌到细胞壁', color: 'butter' },
    membrane: { x: 790, y: 270, label: '融合：膜蛋白留在质膜', color: 'coral' },
    vacuolar: { x: 775, y: 420, label: '融合：蛋白进入液泡', color: 'mint' },
  } as const;

  const moving = cycle(phase);
  return <>
    <rect x="40" y="90" width="180" height="180" rx="85" fill="var(--viz-lavender)" opacity=".4" stroke="var(--viz-ink)" strokeWidth="3" />
    <path d="M75 150q35-50 70 0t40 0M75 175q35-50 70 0t40 0" fill="none" stroke="var(--viz-ink)" strokeWidth="3" />
    <Label x={130} y="70">细胞核：DNA → mRNA</Label>
    {[0, 1, 2, 3].map(i => <Dot key={i} x={120 + cycle(phase, i / 4) * 150} y={210 - cycle(phase, i / 4) * 75} r={4} />)}
    <g className={active(step, 2) ? 'is-active' : ''}>
      {[0, 1, 2].map(i => <path key={i} d={`M270 ${170 + i * 45}q55-45 115 0t100 0`} fill="none" stroke="var(--viz-lavender)" strokeWidth="15" />)}
      {[0, 1, 2, 3].map(i => <Dot key={i} x={300 + i * 45} y={145 + (i % 2) * 90} color="ink" r={8} />)}
      <Label x={380} y="300">粗面内质网 + 核糖体</Label>
      <path d={`M320 235q${progress * 65} 45 ${progress * 115} 0`} fill="none" stroke="var(--viz-coral)" strokeWidth="4" strokeDasharray="3 5" />
    </g>
    <g className={active(step, 3) ? 'is-active' : ''}>
      <Arrow d="M 465 205 Q 505 160 545 210" color="coral" />
      <Dot x={465 + moving * 80} y={205 - Math.sin(moving * Math.PI) * 45} color="butter" r={12} />
      <Label x={510} y="145">COPII 囊泡</Label>
    </g>
    <g className={active(step, 4) ? 'is-active' : ''}>
      {[0, 1, 2, 3].map(i => <path key={i} d={`M555 ${180 + i * 24}q55-20 105 0q-55 20-105 0`} fill="var(--viz-mint)" stroke="var(--viz-ink)" strokeWidth="2" />)}
      <Label x={610} y="310">高尔基体：加工与分拣</Label>
    </g>
    <path d="M740 65V485" stroke="var(--viz-coral)" strokeWidth="5" /><path d="M758 65V485" stroke="var(--viz-butter)" strokeWidth="16" />
    <Label x={785} y="55">质膜 / 细胞壁</Label>
    <ellipse cx="755" cy="420" rx="105" ry="68" fill="var(--viz-mint)" opacity=".35" stroke="var(--viz-ink)" strokeWidth="3" />
    <Label x={755} y="505">液泡</Label>
    {(Object.keys(destinations) as ProteinRoute[]).map(key => {
      const d = destinations[key];
      return <g key={key} opacity={route === key ? 1 : 0.2}>
        <Arrow d={`M 665 225 Q 710 ${d.y - 65} ${d.x - 20} ${d.y}`} color={d.color} />
        <Dot x={step === 5 ? d.x - 25 + progress * 25 : 670 + moving * 60} y={step === 5 ? d.y : 225 + (d.y - 225) * moving * 0.4} color={d.color} r={10} />
        <Label x={d.x - 20} y={d.y + 30} anchor="end">{d.label}</Label>
      </g>;
    })}
    {route === 'membrane' && step === 5 && <rect x="731" y="250" width="18" height="40" rx="8" fill="var(--viz-coral)" stroke="var(--viz-ink)" strokeWidth="2" />}
    <Label x={55} y="540" anchor="start">选择分拣路线后，第 5 步的字幕、考点与终点同步变化。</Label>
  </>;
}

function Mitosis({step,progress,phase}:VisualProps){
  const offsets=[-115,-40,40,115];
  const pull=step===4?progress*166:step>4?166:0;
  const condense=step===2?progress:1;
  const spread=step===2?1-progress:0;
  const plate=Math.min(1,progress*1.18);
  return <>
    <rect x="100" y="48" width="700" height="448" rx="38" stroke="var(--viz-ink)" strokeWidth="5" fill="var(--viz-mint)" fillOpacity=".16"/>
    {step<=2&&<g opacity={step===1?1:1-progress}>
      <ellipse cx="450" cy="270" rx="185" ry="172" stroke="var(--viz-ink)" strokeWidth="2.5" fill="var(--viz-lavender)" fillOpacity=".28" strokeDasharray={step===2?'8 6':undefined}/>
      <circle cx="468" cy="264" r="29" fill="var(--viz-lavender)"/>
      {offsets.map((x,i)=><g key={x} stroke="var(--viz-coral)" strokeWidth="4" fill="none">
        {[0,1].map(k=><path key={k} strokeDasharray={k===1?((step===1?Math.min(1,Math.max(0,progress*3-1)):1)*340)+' 500':undefined}
          d={`M${450+x+k*10} 159 q${Math.sin(phase*TAU+i)*50} 35 0 64 t0 75 t0 85`}/>)}
      </g>)}
    </g>}
    {step===3&&<path d="M450 72V474" stroke="var(--viz-ink)" strokeDasharray="7 6" opacity=".55"/>}
    {step>=2&&step<=4&&offsets.map((y,i)=>{
      const x=450+Math.sin(2*i+1)*spread*100;
      const yy=270+y;
      return <g key={y} opacity={condense}>
        {[-1,1].map(d=><g key={d}>
          <path d={`M${450+d*300} 270Q${450+d*244} ${yy} ${x+d*pull} ${yy}`} fill="none" stroke="var(--viz-leaf)" strokeWidth="2.4"/>
          <path d={`M${x+d*pull} ${yy}l${d*(20-pull/4)} -23m${-d*(20-pull/4)} 23l${d*(20-pull/4)} 23`} stroke="var(--viz-coral)" strokeWidth="9" strokeLinecap="round" fill="none"/>
          <Dot x={x+d*pull} y={yy} r={5} color="butter"/>
        </g>)}
      </g>
    })}
    {step>=5&&[280,620].map(cx=><g key={cx}>
      <ellipse cx={cx} cy={270} rx={116} ry={149} fill="var(--viz-lavender)" fillOpacity=".2" stroke="var(--viz-ink)" strokeWidth="3" opacity={step===5?.2+.8*progress:1}/>
      {offsets.map((y,i)=><path key={y} d={`M${cx-47} ${270+y*.78}q22 ${20*Math.sin(i+phase)} 50 0t50 0`} stroke="var(--viz-coral)" strokeWidth="5" fill="none"/>)}
    </g>)}
    {step===6&&<g>
      <path d={`M450 ${272-plate*221}V${272+plate*221}`} stroke="var(--viz-butter)" strokeWidth="17" strokeLinecap="round"/>
      <path d={`M450 ${272-plate*221}V${272+plate*221}`} stroke="var(--viz-ink)" strokeWidth="2"/>
      {plate<1&&offsets.map((y,i)=><Dot key={i} x={450+Math.sin(i+phase*6)*32} y={270+y*plate} color="mint" r={7}/>)}
    </g>}
    <Label x={450} y={535}>{['间期 · 生长与 DNA 复制','前期 · 染色体凝缩','中期 · 着丝粒排列在赤道板上','后期 · 两套染色体分别移向两极','末期 · 子细胞核重建','细胞板向外扩展，与亲代细胞壁相接'][step-1]}</Label>
  </>;
}

function Water({ step, progress, phase }: VisualProps) {
  const scale = step === 1 ? 1.35 : step === 2 ? 1 : step === 3 ? 1.45 : 1.8;
  return <>
    <path d="M0 440Q220 410 440 440T900 435V560H0Z" fill="var(--viz-butter)" opacity=".22" />
    <path d="M435 440Q420 320 450 210" fill="none" stroke="var(--viz-leaf)" strokeWidth="35" />
    <path d="M450 240Q300 90 145 170Q270 285 450 240M450 250Q570 80 770 145Q650 285 450 250" fill="var(--viz-leaf)" opacity=".55" stroke="var(--viz-ink)" strokeWidth="3" />
    <path d="M435 440Q350 470 275 515M435 440Q510 485 585 525M435 440Q430 510 400 550" fill="none" stroke="var(--viz-leaf)" strokeWidth="13" />
    <path d="M280 515Q220 470 205 420" fill="none" stroke="var(--viz-leaf)" strokeWidth="3" />
    <path d="M435 435V235M435 250Q330 185 185 175M445 245Q575 180 720 155" fill="none" stroke="var(--viz-mint)" strokeWidth="9" />
    <Label x={450} y="475">木质部导管：连续水柱 ↑</Label>
    <g transform={`translate(${step === 1 ? 205 : step === 2 ? 435 : 650} ${step === 1 ? 440 : step === 2 ? 310 : step === 3 ? 205 : 160}) scale(${scale})`}>
      {step === 1 ? <><rect x="-50" y="-45" width="100" height="90" rx="25" fill="var(--viz-mint)" opacity=".4" stroke="var(--viz-ink)" strokeWidth="2" /><ellipse rx="28" ry="31" fill="var(--viz-mint)" /><Label y="70">根毛 / 液泡</Label></> :
        step === 4 ? <g fill="var(--viz-mint)" stroke="var(--viz-ink)" strokeWidth="2"><path d="M-8-35Q-80-60-65 15Q-45 55-8 25Q-28 0-8-35Z" /><path d="M8-35Q80-60 65 15Q45 55 8 25Q28 0 8-35Z" /><ellipse rx="10" ry="30" fill="var(--viz-paper)" /><Label y="75">气孔</Label></g> :
          <><rect x="-35" y="-35" width="70" height="70" rx="18" fill="var(--viz-mint)" opacity=".5" stroke="var(--viz-ink)" strokeWidth="2" /><Label y="60">{step === 2 ? '导管' : '叶肉细胞'}</Label></>}
    </g>
    {Array.from({ length: 9 }, (_, i) => {
      const u = cycle(phase * 0.7 + progress * 0.25, i / 9);
      const x = step === 1 ? 205 - (1 - u) * 85 : step === 2 ? 435 : step === 3 ? 520 + u * 120 : 650 + u * 90;
      const y = step === 1 ? 420 + u * 50 : step === 2 ? 440 - u * 270 : step === 3 ? 250 - u * 85 : 155 - u * 120;
      return <g key={i}><Dot x={x} y={y} color="mint" r={5} /><circle cx={x - 5} cy={y - 4} r="2" fill="var(--viz-card)" /><circle cx={x + 5} cy={y - 4} r="2" fill="var(--viz-card)" /></g>;
    })}
    <g fill="none" stroke="var(--viz-ink)" strokeWidth="2"><rect x={step === 1 ? 100 : step === 2 ? 375 : step === 3 ? 490 : 535} y={step === 1 ? 350 : step === 2 ? 165 : step === 3 ? 90 : 25} width={step === 4 ? 250 : 175} height={step === 4 ? 240 : 165} rx="18" strokeDasharray="7 6" /></g>
    <Label x={45} y="45" anchor="start">跨尺度观察：根毛细胞 → 导管组织 → 叶肉细胞 → 气孔</Label>
    <Label x={45} y="540" anchor="start">蒸腾拉力驱动向上运输；水由水势高处流向水势低处。</Label>
  </>;
}

function Plasmolysis({ concentration, progress }: VisualProps) {
  const shrink = Math.max(0, Math.min(1, (concentration - 0.28) / 0.65));
  const pressure = Math.max(0, 1 - concentration / 0.55);
  const rx = 245 - shrink * 85;
  const ry = 170 - shrink * 65;
  const points = Array.from({ length: 21 }, (_, i) => `${i * 20},${160 - Math.max(0, 1 - i * 0.02 / 0.55) * 115}`).join(' ');
  return <>
    <rect x="110" y="70" width="590" height="405" rx="90" fill="var(--viz-butter)" opacity=".3" stroke="var(--viz-ink)" strokeWidth="8" />
    <rect x="126" y="86" width="558" height="373" rx="76" fill="var(--viz-mint)" opacity=".2" stroke="var(--viz-coral)" strokeWidth="3" />
    <g transform={`translate(405 272) rotate(${-progress * 0.6})`}>
      <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={70 - shrink * 25} fill="var(--viz-coral)" opacity=".28" stroke="var(--viz-coral)" strokeWidth="5" />
      <rect x={-rx + 18} y={-ry + 18} width={(rx - 18) * 2} height={(ry - 18) * 2} rx={60 - shrink * 20} fill="var(--viz-mint)" opacity=".65" stroke="var(--viz-ink)" strokeWidth="2" />
      <Label y="5">{shrink > 0.08 ? '液泡缩小，颜色加深' : '中央液泡充盈'}</Label>
    </g>
    <Label x={145} y="110" anchor="start">细胞壁（保持形状）</Label>
    <Label x={405} y="515">原生质层{shrink > 0.08 ? '与细胞壁分离' : '紧贴细胞壁'}</Label>
    <g transform="translate(725 100)">
      <rect width="155" height="205" rx="12" fill="var(--viz-card)" stroke="var(--viz-ink)" strokeWidth="2" />
      <Label x={77} y="25">相对膨压</Label>
      <path d="M20 160H140M20 40V160" fill="none" stroke="var(--viz-ink)" strokeWidth="1.5" />
      <polyline points={points} fill="none" stroke="var(--viz-coral)" strokeWidth="3" />
      <Dot x={Math.min(140, concentration * 200)} y={160 - pressure * 115} r={6} />
      <Label x={80} y="185">外液浓度 →</Label>
      <Label x={78} y="225">当前 {pressure.toFixed(2)}</Label>
    </g>
    <Label x={730} y="370">外界浓度</Label><Label x={730} y="397">{concentration.toFixed(2)} mol/L</Label>
    <Label x={730} y="430">{concentration < 0.28 ? '低渗：细胞吸水' : concentration < 0.55 ? '高渗：失水、质壁分离' : '严重失水可能不可逆'}</Label>
    <text x="110" y="555" className="process-svg__note">曲线为教学示意，不是测量数据；原生质层与壁之间充满外界溶液。</text>
  </>;
}

function Photorespiration({ oxygen, phase, step }: VisualProps) {
  const oxygenShare = Math.round(oxygen);
  const co2Share = 100 - oxygenShare;
  return <>
    <path d="M75 270H300" stroke="var(--viz-ink)" strokeWidth="3" markerEnd="url(#process-arrow-ink)" />
    <Label x={100} y="240">C₅（RuBP）</Label>
    <g transform="translate(405 270)">
      <path d="M-70-50Q0-115 70-50L90 20Q50 100 0 65Q-50 100-90 20Z" fill="var(--viz-lavender)" stroke="var(--viz-ink)" strokeWidth="4" />
      <circle r="33" fill="var(--viz-paper)" stroke="var(--viz-ink)" strokeWidth="3" />
      <Label y="5">Rubisco</Label><Label y="95">同一活性位点</Label>
    </g>
    <g opacity={co2Share / 100 * 0.75 + 0.25}>
      <Arrow d={`M 480 230 Q 570 150 ${610 + co2Share * 0.6} 130`} color="leaf" width={3 + co2Share / 25} />
      <Label x={670} y="95">羧化：CO₂ + C₅ → 2 C₃</Label>
      <Label x={670} y="155">进入卡尔文循环</Label>
      <Label x={670} y="190">相对分支 {co2Share}%</Label>
      {Array.from({ length: Math.max(1, Math.round(co2Share / 20)) }, (_, i) => <Dot key={i} x={490 + cycle(phase, i / 5) * 130} y={230 - cycle(phase, i / 5) * 100} color="leaf" r={7} />)}
    </g>
    <g opacity={oxygenShare / 100 * 0.75 + 0.25}>
      <Arrow d={`M 480 310 Q 570 390 ${610 + oxygenShare * 0.6} 410`} color="coral" width={3 + oxygenShare / 25} />
      <Label x={670} y="350">加氧：O₂ + C₅ → C₃ + C₂</Label>
      <Label x={670} y="410">叶绿体 ↔ 过氧化物酶体 ↔ 线粒体</Label>
      <Label x={670} y="445">消耗 ATP / 还原力，释放 CO₂</Label>
      <Label x={670} y="480">相对分支 {oxygenShare}%</Label>
      {Array.from({ length: Math.max(1, Math.round(oxygenShare / 20)) }, (_, i) => <Dot key={i} x={490 + cycle(phase, i / 5) * 130} y={310 + cycle(phase, i / 5) * 100} color="coral" r={7} />)}
    </g>
    <g transform="translate(120 400)"><circle r="50" fill="var(--viz-leaf)" opacity=".3" stroke="var(--viz-ink)" strokeWidth="2" /><Label y="-5">CO₂</Label><Label y="18">{co2Share}</Label></g>
    <g transform="translate(120 510)"><circle r="50" fill="var(--viz-coral)" opacity=".3" stroke="var(--viz-ink)" strokeWidth="2" /><Label y="-5">O₂</Label><Label y="18">{oxygenShare}</Label></g>
    <Label x={300} y="535">{step === 4 ? '提高 Rubisco 周围 CO₂，可抑制加氧分支（C₄ / CAM 的浓缩机制）。' : '滑块表示相对竞争趋势；百分比是归一化教学示意，不是实测反应速率。'}</Label>
  </>;
}

function Streaming({ phase, magnification, illumination }: VisualProps) {
  const speed = 0.25 + illumination / 100 * 1.35;
  const zoom = magnification / 100;
  return <>
    <circle cx="450" cy="275" r="244" fill="var(--viz-paper)" stroke="var(--viz-ink)" strokeWidth="8" />
    <g transform={`translate(450 275) scale(${zoom}) translate(-450 -275)`}>
      {[0, 1, 2].map(i => <g key={i} transform={`translate(${125 + i * 230} 90)`}>
        <rect width="210" height="365" rx="25" fill="var(--viz-mint)" opacity={0.1 + illumination / 500} stroke="var(--viz-ink)" strokeWidth="4" />
        <rect x="38" y="42" width="134" height="275" rx="60" fill="var(--viz-mint)" opacity=".25" stroke="var(--viz-leaf)" strokeWidth="2" />
        {Array.from({ length: 8 }, (_, j) => {
          const a = (cycle(phase * speed, j / 8)) * TAU;
          return <g key={j} transform={`translate(${105 + Math.cos(a) * 85} ${182 + Math.sin(a) * 150}) rotate(${a * 180 / Math.PI})`}><ellipse rx="18" ry="10" fill="var(--viz-leaf)" stroke="var(--viz-ink)" strokeWidth="2" /><path d="M-9-3H9M-9 2H9" stroke="var(--viz-butter)" strokeWidth="2" /></g>;
        })}
      </g>)}
    </g>
    <circle cx="450" cy="275" r="244" fill="none" stroke="var(--viz-ink)" strokeWidth="8" />
    <path d="M190 175Q230 100 300 95" fill="none" stroke="var(--viz-coral)" strokeWidth="3" markerEnd="url(#process-arrow-coral)" />
    <Label x={50} y="45" anchor="start">黑藻叶肉细胞 · 叶绿体沿细胞周边环流</Label>
    <Label x={450} y="550">{magnification}% 放大　光照 {illumination}%　相对流速 {speed.toFixed(2)}×</Label>
    <rect x="720" y="520" width="90" height="5" fill="var(--viz-ink)" /><Label x={765} y="545">比例尺示意</Label>
  </>;
}

export function ProcessVisual(props: VisualProps & { id: string }) {
  const uid = useId().replace(/:/g, '');
  return <svg className="process-svg" viewBox="0 0 900 570" role="img" aria-label={`${props.id} 的动态程序化过程示意图`}>
    <defs>{['ink', 'coral', 'butter', 'leaf', 'mint'].map(color => <marker key={color} id={`process-arrow-${color}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" fill={`var(--viz-${color})`} /></marker>)}
      <radialGradient id={`viz-halo-${uid}`}><stop stopColor="var(--viz-butter)" stopOpacity=".5" /><stop offset="1" stopColor="var(--viz-butter)" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="900" height="570" fill="var(--viz-bg)" />
    <circle cx="450" cy="265" r="250" fill={`url(#viz-halo-${uid})`} opacity=".25" />
    {props.id === 'photosynthesis' && <Photosynthesis {...props} />}
    {props.id === 'respiration' && <Respiration {...props} />}
    {props.id === 'protein' && <Protein {...props} />}
    {props.id === 'mitosis' && <Mitosis {...props} />}
    {props.id === 'water' && <Water {...props} />}
    {props.id === 'plasmolysis' && <Plasmolysis {...props} />}
    {props.id === 'photorespiration' && <Photorespiration {...props} />}
    {props.id === 'streaming' && <Streaming {...props} />}
  </svg>;
}
