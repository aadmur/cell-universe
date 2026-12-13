import { useEffect } from 'react';
import { Activity, Info } from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { InstrumentHeader, Metric, RangeControl, decimal, type LabComponentProps } from './shared';

function response(light: number, co2: number, temp: number) {
  const co2Factor = co2 / (co2 + 18);
  const thermalActivity = Math.exp(-Math.pow((temp - 27) / 16, 2));
  const denaturation = temp > 42 ? Math.max(0, 1 - (temp - 42) / 8) : 1;
  const pMax = 28 * co2Factor * thermalActivity * denaturation;
  const halfLight = 8 + 14 * (1 - co2Factor) + 4 * (1 - thermalActivity);
  const gross = pMax * (light / (light + halfLight));
  const respiration = 0.9 * Math.pow(2, (temp - 25) / 12);
  return { gross, respiration, net: gross - respiration, pMax, halfLight };
}

const compensationPoint = (co2: number, temp: number) => {
  const model = response(0, co2, temp);
  if (model.pMax <= model.respiration) return null;
  return (model.halfLight * model.respiration) / (model.pMax - model.respiration);
};

/** 以可达到的最大总光合速率的 90% 作为教学上的光饱和判据。 */
const saturationPoint = (co2: number, temp: number) => 9 * response(0, co2, temp).halfLight;

export function PhotosynthesisLab({ onReportData }: LabComponentProps) {
  const lab = useLabStore((state) => state.photosynthesis);
  const setLab = useLabStore((state) => state.setPhotosynthesis);
  const { light, co2, temp, view } = lab;
  const current = response(light, co2, temp);
  const compensation = compensationPoint(co2, temp);
  const saturation = saturationPoint(co2, temp);

  useEffect(() => {
    onReportData({
      title: '光合强度探究实验记录',
      observations: [
        { label: '自变量设置', value: `光照 ${light}；CO₂ ${co2}（均为相对值）；温度 ${temp} ℃` },
        { label: '曲线模式', value: view === 'net' ? '净光合速率' : '总光合速率' },
        { label: '当前速率', value: `总光合 ${decimal(current.gross, 2)}；呼吸 ${decimal(current.respiration, 2)}；净光合 ${decimal(current.net, 2)}（相对单位）` },
        { label: '光补偿点', value: compensation !== null && compensation <= 100 ? `光照 ${decimal(compensation, 2)}` : '当前 0–100 量程内不存在' },
        { label: '光饱和点', value: saturation <= 100 ? `光照 ${decimal(saturation, 2)}（90% Pmax 判据）` : `大于 100（计算值 ${decimal(saturation, 1)}）` },
      ],
      conclusion:
        compensation === null
          ? '当前 CO₂ 与温度条件下，最大总光合速率不能超过呼吸速率，因此没有正的光补偿点。'
          : '净光合速率等于总光合速率减去呼吸速率；CO₂ 与温度会共同改变光响应曲线及特征点。',
    });
  }, [light, co2, temp, view, current.gross, current.respiration, current.net, compensation, saturation, onReportData]);

  const points = Array.from({ length: 101 }, (_, x) => {
    const value = response(x, co2, temp);
    return { x, y: view === 'net' ? value.net : value.gross };
  });
  const currentY = view === 'net' ? current.net : current.gross;
  const maxY = Math.max(1, ...points.map((point) => point.y), current.gross) * 1.14;
  const minY = view === 'net' ? Math.min(-0.8, ...points.map((point) => point.y)) * 1.15 : 0;
  const left = 64;
  const top = 24;
  const width = 594;
  const height = 260;
  const sx = (x: number) => left + (x / 100) * width;
  const sy = (y: number) => top + ((maxY - y) / (maxY - minY)) * height;
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${sx(point.x).toFixed(2)} ${sy(point.y).toFixed(2)}`).join(' ');
  const areaPath = `${path} L ${sx(100)} ${sy(0)} L ${sx(0)} ${sy(0)} Z`;
  const compensationY = compensation === null ? null : view === 'net' ? 0 : response(compensation, co2, temp).gross;
  const saturationY = view === 'net' ? response(saturation, co2, temp).net : response(saturation, co2, temp).gross;

  return (
    <section className="lab-instrument" aria-label="光合强度交互响应仪">
      <InstrumentHeader
        index="LAB 02"
        title="光合响应分析仪"
        subtitle="溶氧速率 · 单因子扫描 · 实时曲线"
        status={<span className="lab-live"><Activity size={13} /> LIVE</span>}
      />

      <div className="lab-segmented" aria-label="光合速率显示模式">
        <button type="button" aria-pressed={view === 'net'} onClick={() => setLab({ view: 'net' })}>净光合速率</button>
        <button type="button" aria-pressed={view === 'gross'} onClick={() => setLab({ view: 'gross' })}>总光合速率</button>
      </div>

      <div className="lab-metrics">
        <Metric label="总光合速率" value={decimal(current.gross, 2)} note="Gross / 相对单位" />
        <Metric label="呼吸速率" value={decimal(current.respiration, 2)} note="Respiration" />
        <Metric label="净光合速率" value={decimal(current.net, 2)} note="Gross − Respiration" />
      </div>

      <div className="lab-visual lab-visual--chart">
        <svg viewBox="0 0 700 350" role="img" aria-label={`${view === 'net' ? '净' : '总'}光合速率随光照变化曲线。当前光照 ${light}，速率 ${decimal(currentY, 2)}。光补偿点 ${compensation === null ? '不存在' : decimal(compensation, 1)}，光饱和点 ${decimal(saturation, 1)}。`}>
          <defs>
            <linearGradient id="photo-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--c-leaf)" stopOpacity=".24" />
              <stop offset="1" stopColor="var(--c-leaf)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: 6 }, (_, index) => {
            const y = maxY - ((maxY - minY) / 5) * index;
            return (
              <g key={index}>
                <line x1={left} x2={left + width} y1={sy(y)} y2={sy(y)} className="lab-chart-grid" />
                <text x={left - 10} y={sy(y) + 4} textAnchor="end" className="lab-chart-tick">{decimal(y, 1)}</text>
              </g>
            );
          })}
          {[0, 20, 40, 60, 80, 100].map((tick) => (
            <g key={tick}>
              <line x1={sx(tick)} x2={sx(tick)} y1={top} y2={top + height} className="lab-chart-grid" />
              <text x={sx(tick)} y={top + height + 25} textAnchor="middle" className="lab-chart-tick">{tick}</text>
            </g>
          ))}
          <line x1={left} x2={left + width} y1={sy(0)} y2={sy(0)} className="lab-chart-zero" />
          <path d={areaPath} fill="url(#photo-area)" />
          <path d={path} className="lab-chart-line" />

          {compensation !== null && compensationY !== null && compensation <= 100 && (
            <g>
              <line x1={sx(compensation)} x2={sx(compensation)} y1={top} y2={top + height} className="lab-chart-marker lab-chart-marker--comp" />
              <circle cx={sx(compensation)} cy={sy(compensationY)} r="6" className="lab-chart-point lab-chart-point--comp" />
              <text x={sx(compensation) + 8} y={top + 17} className="lab-chart-annotation">光补偿 {decimal(compensation, 1)}</text>
            </g>
          )}
          {saturation <= 100 && (
            <g>
              <line x1={sx(saturation)} x2={sx(saturation)} y1={top} y2={top + height} className="lab-chart-marker lab-chart-marker--sat" />
              <circle cx={sx(saturation)} cy={sy(saturationY)} r="6" className="lab-chart-point lab-chart-point--sat" />
              <text x={Math.min(sx(saturation) + 8, 550)} y={top + 38} className="lab-chart-annotation">光饱和 {decimal(saturation, 1)}</text>
            </g>
          )}
          <line x1={sx(light)} x2={sx(light)} y1={sy(currentY)} y2={top + height} className="lab-chart-current" />
          <circle cx={sx(light)} cy={sy(currentY)} r="9" className="lab-chart-current-halo" />
          <circle cx={sx(light)} cy={sy(currentY)} r="5" className="lab-chart-current-point" />
          <text x="16" y="160" transform="rotate(-90 16 160)" textAnchor="middle" className="lab-chart-axis">{view === 'net' ? '净光合速率' : '总光合速率'} / 相对单位</text>
          <text x={left + width / 2} y="334" textAnchor="middle" className="lab-chart-axis">光照强度 / 相对值</text>
        </svg>
      </div>

      <div className="lab-feature-readout">
        <div><span>光补偿点 Lc</span><strong>{compensation !== null && compensation <= 100 ? decimal(compensation, 2) : '量程内无'}</strong><small>净光合速率 = 0</small></div>
        <div><span>光饱和点 Ls</span><strong>{decimal(saturation, 2)}</strong><small>达到 90% Pmax</small></div>
        <div><span>当前限制提示</span><strong>{co2 < 20 ? 'CO₂ 偏低' : temp > 40 ? '高温抑制' : light >= saturation ? '接近光饱和' : '光照响应区'}</strong><small>结合三个变量判断</small></div>
      </div>

      <div className="lab-controls lab-controls--ranges">
        <RangeControl id="photo-light" label="光照强度" value={light} min={0} max={100} step={1} unit=" / 100" onChange={(value) => setLab({ light: value })} />
        <RangeControl id="photo-co2" label="CO₂ 浓度" value={co2} min={0} max={100} step={1} unit=" / 100" onChange={(value) => setLab({ co2: value })} />
        <RangeControl id="photo-temp" label="温度" value={temp} min={5} max={50} step={1} unit=" ℃" onChange={(value) => setLab({ temp: value })} />
      </div>

      <div className="lab-observation" role="note">
        <Info size={18} />
        <p><strong>模型说明：</strong>总光合采用光饱和型响应函数，并叠加 CO₂ 限制、温度最适区间和高温失活；呼吸速率随温度升高。光饱和点按 90% Pmax 定义。这是数学教学模拟，不是实测数据。</p>
      </div>
    </section>
  );
}