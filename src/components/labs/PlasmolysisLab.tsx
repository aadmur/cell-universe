import { useEffect } from 'react';
import { Droplet, FlaskConical, Microscope, RotateCcw } from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { InstrumentHeader, Metric, RangeControl, clamp, type LabComponentProps } from './shared';

const separationAt = (concentration: number) => clamp((concentration - 0.12) / 0.34, 0, 0.95);
const turgorAt = (concentration: number) => clamp(100 - Math.max(0, concentration - 0.08) * 320, 0, 100);
const isLethal = (concentration: number) => concentration >= 0.5;

export function PlasmolysisLab({ onReportData }: LabComponentProps) {
  const lab = useLabStore((state) => state.plasmolysis);
  const setLab = useLabStore((state) => state.setPlasmolysis);
  const { sucrose, stage } = lab;
  const dead = stage >= 1 && isLethal(sucrose);
  const plasmolyzed = stage === 1 || dead;
  const separation = plasmolyzed ? separationAt(sucrose) : 0;
  const turgor = plasmolyzed ? turgorAt(sucrose) : 100;
  const stageText = stage === 0 ? '清水装片' : stage === 1 ? '蔗糖处理' : dead ? '清水处理（死亡）' : '清水复原';

  useEffect(() => {
    onReportData({
      title: '质壁分离与复原实验记录',
      observations: [
        { label: '蔗糖浓度', value: `${sucrose.toFixed(2)} g/mL` },
        { label: '处理流程', value: stageText },
        { label: '原生质层位置', value: plasmolyzed ? (separation > 0.05 ? '与细胞壁分离' : '尚未明显分离') : '紧贴细胞壁' },
        { label: '相对膨压', value: `${Math.round(turgor)}%（模拟值）` },
        { label: '细胞活性判断', value: dead ? '高浓度失水死亡，滴加清水后不能复原' : stage === 2 ? '复原，说明细胞仍保持活性' : '尚未通过复原检验' },
      ],
      conclusion: dead
        ? '外界蔗糖浓度过高，细胞过度失水死亡；死亡细胞的原生质层失去选择透过性，不能用清水复原。'
        : stage === 2
          ? '清水处理后原生质层重新贴近细胞壁，液泡和膨压恢复，质壁分离复原说明细胞是活的。'
          : stage === 1
            ? separation > 0
              ? '外界溶液浓度大于细胞液浓度，细胞失水，液泡缩小、颜色加深，原生质层与细胞壁分离。'
              : '当前浓度低于明显质壁分离阈值，细胞壁与原生质层仍基本贴合。'
            : '清水中细胞液浓度较高，细胞吸水，原生质层紧贴细胞壁并产生膨压。',
    });
  }, [sucrose, stage, stageText, dead, plasmolyzed, separation, turgor, onReportData]);

  const cells = Array.from({ length: 15 }, (_, index) => {
    const column = index % 5;
    const row = Math.floor(index / 5);
    const variation = 0.88 + ((index * 17) % 9) / 40;
    const gap = 4 + separation * 27 * variation;
    const x = 10 + column * 150;
    const y = 15 + row * 132;
    return { index, x, y, gap };
  });

  const chartPoints = Array.from({ length: 61 }, (_, index) => ({ x: index / 100, y: turgorAt(index / 100) }));
  const chartX = (value: number) => 58 + (value / 0.6) * 590;
  const chartY = (value: number) => 22 + (100 - value) * 1.25;
  const chartPath = chartPoints.map((point, index) => `${index ? 'L' : 'M'} ${chartX(point.x)} ${chartY(point.y)}`).join(' ');
  const currentConcentration = plasmolyzed ? sucrose : 0;

  return (
    <section className="lab-instrument" aria-label="质壁分离交互显微镜">
      <InstrumentHeader
        index="LAB 03"
        title="渗透显微观察站"
        subtitle="洋葱外表皮 · 原生质层追踪 · 膨压估计"
        status={<span className={dead ? 'lab-live lab-live--danger' : 'lab-live'}><Microscope size={13} /> 400×</span>}
      />

      <div className="lab-visual lab-visual--microscope">
        <svg viewBox="0 0 760 420" role="img" aria-label={`洋葱表皮显微视野，${stageText}。${dead ? '细胞已经死亡，不能复原。' : plasmolyzed ? '原生质层随外界浓度发生收缩。' : '原生质层贴近细胞壁。'}`}>
          <defs>
            <clipPath id="onion-field"><circle cx="380" cy="210" r="198" /></clipPath>
            <radialGradient id="onion-light">
              <stop offset="0" stopColor="#fffaf2" />
              <stop offset="1" stopColor="#d8cbdc" />
            </radialGradient>
          </defs>
          <circle cx="380" cy="210" r="205" className="lab-microscope-rim" />
          <circle cx="380" cy="210" r="198" fill="url(#onion-light)" />
          <g clipPath="url(#onion-field)">
            {cells.map((cell) => {
              const width = 146;
              const height = 126;
              const innerWidth = Math.max(22, width - cell.gap * 2);
              const innerHeight = Math.max(22, height - cell.gap * 2);
              return (
                <g key={cell.index}>
                  <rect x={cell.x} y={cell.y} width={width} height={height} rx="7" fill={dead ? '#d8cdd2' : '#eee4ef'} stroke="#796b7d" strokeWidth="3" />
                  <rect
                    x={cell.x + cell.gap}
                    y={cell.y + cell.gap}
                    width={innerWidth}
                    height={innerHeight}
                    rx={Math.min(34, 8 + separation * 28)}
                    fill={dead ? '#756477' : '#a35cb5'}
                    fillOpacity={plasmolyzed ? 0.64 + separation * 0.28 : 0.5}
                    stroke={dead ? '#554759' : '#7e3f91'}
                    strokeWidth="2.5"
                    className="lab-protoplast"
                  />
                  <ellipse
                    cx={cell.x + width / 2}
                    cy={cell.y + height / 2}
                    rx={Math.max(9, innerWidth * 0.39)}
                    ry={Math.max(9, innerHeight * 0.38)}
                    fill={dead ? '#66546a' : '#8c3ca6'}
                    fillOpacity={plasmolyzed ? 0.48 + separation * 0.35 : 0.3}
                    className="lab-protoplast"
                  />
                  <circle cx={cell.x + width / 2 + innerWidth * 0.22} cy={cell.y + height / 2 - innerHeight * 0.18} r="7" fill="#61366f" opacity=".85" />
                </g>
              );
            })}
          </g>
          <path d="M585 363 H670 M585 358 V368 M670 358 V368" stroke="#332c3a" strokeWidth="3" />
          <text x="627" y="387" textAnchor="middle" fill="#332c3a" fontSize="13">50 μm（示意）</text>
          <text x="26" y="34" className="lab-svg-label lab-svg-label--dark">紫色洋葱鳞片叶外表皮</text>
        </svg>
        <div className="lab-microscope-tags" aria-hidden="true">
          <span>细胞壁</span><span>{plasmolyzed ? '膜壁间隙' : '原生质层贴壁'}</span><span>{dead ? '细胞死亡' : '活细胞'}</span>
        </div>
      </div>

      <div className="lab-metrics">
        <Metric label="相对膨压" value={`${Math.round(turgor)}%`} note="清水中定义为 100%" />
        <Metric label="液泡体积" value={`${Math.round(100 - separation * 53)}%`} note={plasmolyzed ? '失水后相对初始值' : '正常或已复原'} />
        <Metric label="细胞状态" value={dead ? '死亡' : plasmolyzed && separation > 0 ? '已分离' : '贴壁'} note={stageText} />
      </div>

      <div className="lab-controls lab-controls--ranges">
        <RangeControl
          id="plasmolysis-sucrose"
          label="蔗糖溶液浓度"
          value={sucrose}
          min={0}
          max={0.6}
          step={0.05}
          displayValue={sucrose.toFixed(2)}
          unit=" g/mL"
          disabled={stage !== 0}
          hint={stage !== 0 ? '处理期间浓度已锁定；重新制片后可调整。≥ 0.50 g/mL 会导致不可逆死亡。' : '0.30 g/mL 适合观察；≥ 0.50 g/mL 为过高浓度。'}
          onChange={(value) => setLab({ sucrose: value })}
        />
      </div>

      <div className="lab-action-row">
        <button type="button" className="lab-button lab-button--primary" disabled={stage !== 0} onClick={() => setLab({ stage: 1 })}>
          <FlaskConical size={17} /> 滴加蔗糖并吸引
        </button>
        <button type="button" className="lab-button" disabled={stage !== 1} onClick={() => setLab({ stage: 2 })}>
          <Droplet size={17} /> 滴加清水复原
        </button>
        <button type="button" className="lab-button" disabled={stage === 0} onClick={() => setLab({ stage: 0 })}>
          <RotateCcw size={17} /> 重新制片
        </button>
      </div>

      <div className="lab-turgor-chart">
        <div className="lab-subhead"><strong>膨压—外液浓度响应</strong><span>教学模拟 / 相对值</span></div>
        <svg viewBox="0 0 700 190" role="img" aria-label={`膨压响应曲线，当前相对膨压 ${Math.round(turgor)}%。`}>
          {[0, 25, 50, 75, 100].map((tick) => (
            <g key={tick}>
              <line x1="58" x2="648" y1={chartY(tick)} y2={chartY(tick)} className="lab-chart-grid" />
              <text x="48" y={chartY(tick) + 4} textAnchor="end" className="lab-chart-tick">{tick}%</text>
            </g>
          ))}
          {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((tick) => <text key={tick} x={chartX(tick)} y="170" textAnchor="middle" className="lab-chart-tick">{tick.toFixed(1)}</text>)}
          <line x1={chartX(0.5)} x2={chartX(0.5)} y1="22" y2="147" className="lab-chart-marker lab-chart-marker--comp" />
          <text x={chartX(0.5) - 5} y="18" textAnchor="end" className="lab-chart-annotation">≥0.50 致死</text>
          <path d={`${chartPath} L ${chartX(0.6)} ${chartY(0)} L ${chartX(0)} ${chartY(0)} Z`} fill="var(--c-coral)" opacity=".1" />
          <path d={chartPath} className="lab-chart-line lab-chart-line--coral" />
          <circle cx={chartX(currentConcentration)} cy={chartY(turgor)} r="8" className="lab-chart-current-halo" />
          <circle cx={chartX(currentConcentration)} cy={chartY(turgor)} r="4.5" className="lab-chart-current-point" />
          <text x="350" y="187" textAnchor="middle" className="lab-chart-axis">蔗糖浓度 / g·mL⁻¹</text>
        </svg>
      </div>

      <div className={dead ? 'lab-observation lab-observation--warning' : 'lab-observation'} role="status" aria-live="polite">
        <Droplet size={18} />
        <p><strong>{dead ? '不可逆结果：' : '实时观察：'}</strong>{dead ? '细胞因过度失水死亡。即使滴加清水，原生质层也不会重新贴壁，膨压保持为零附近。' : stage === 2 ? '液泡吸水增大，紫色变浅，原生质层重新贴近细胞壁，膨压恢复。' : stage === 1 ? (separation > 0 ? '液泡缩小、紫色加深，原生质层与细胞壁之间出现明显间隙。' : '尚未出现明显质壁分离，请提高浓度或重新制片。') : '细胞处于清水环境，液泡较大，原生质层紧贴细胞壁。'}</p>
      </div>
    </section>
  );
}