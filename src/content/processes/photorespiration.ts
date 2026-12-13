import type { ProcessMeta, ProcessStep } from '../types';

export const photorespirationMeta: ProcessMeta = {
  id: 'photorespiration',
  title: '光呼吸：Rubisco 的双重催化',
  short: '光呼吸',
  kicker: '宇宙三 · 生命过程剧场',
  lede:
    'Rubisco 是地球上含量最多的酶，却有一个“坏习惯”：它既能固定 CO₂，也会把 O₂ 加到 C₅ 上。拖动 O₂ / CO₂ 比例滑块，看竞争如何改变分支走向。',
  soundscape: 'light',
  controls: 'O₂ / CO₂ 比例滑块 · 实时分支比例',
  simplify: '只画出 Rubisco 的一个活性位点；真实酶分子每秒能完成几次催化。',
};

export const photorespirationSteps: ProcessStep[] = [
  {
    id: 'carboxylation',
    number: '1',
    title: 'Rubisco 的羧化：CO₂ 的固定',
    where: '叶绿体基质',
    summary:
      'Rubisco 把 CO₂ 加到五碳化合物 C₅（RuBP）上，生成两分子三碳化合物 C₃，进入卡尔文循环。这是光合作用里最关键的一步。',
    watch: '看 CO₂ 与 C₅ 在 Rubisco 的活性位点结合，生成两个 C₃。',
    exam: ['Rubisco 催化 CO₂ 与 C₅ 结合生成 C₃', 'Rubisco 位于叶绿体基质'],
  },
  {
    id: 'oxygenation',
    number: '2',
    title: 'Rubisco 的加氧：O₂ 竞争',
    where: '叶绿体基质',
    summary:
      '当 O₂ 浓度高、CO₂ 浓度低时，Rubisco 把 O₂ 加到 C₅ 上，生成一分子 C₃ 和一分子二碳化合物（磷酸乙醇酸）。CO₂ 和 O₂ 竞争的是同一个活性位点。',
    watch: '看 O₂ 挤进活性位点，C₅ 被切成 C₃ 和一个二碳化合物。',
    exam: [
      'Rubisco 既能催化羧化反应，也能催化加氧反应',
      'O₂ 与 CO₂ 竞争 Rubisco 的同一活性位点',
      '高温、干旱时气孔关闭，CO₂ 供应不足，光呼吸增强',
    ],
  },
  {
    id: 'cost',
    number: '3',
    title: '光呼吸的代价',
    where: '叶绿体 → 过氧化物酶体 → 线粒体',
    summary:
      '磷酸乙醇酸经过叶绿体、过氧化物酶体和线粒体的接力，重新变成 C₃。这个过程消耗 ATP 和还原力，并释放 CO₂，降低光合效率。',
    watch: '看二碳化合物在三个细胞器之间接力，CO₂ 被释放，ATP 被消耗。',
    exam: [
      '光呼吸的场所：叶绿体、过氧化物酶体、线粒体',
      '光呼吸消耗 ATP 和 NADPH，并释放 CO₂',
      '光呼吸会降低光合效率',
    ],
  },
  {
    id: 'strategy',
    number: '4',
    title: '降低光呼吸的策略',
    where: 'C₄ 植物与 CAM 植物',
    summary:
      'C₄ 植物和 CAM 植物通过 CO₂ 浓缩机制，提高 Rubisco 周围的 CO₂ 浓度，抑制加氧反应。C₃ 植物则可以通过遮光、喷灌降低叶温来减轻光呼吸。',
    watch: '看 CO₂ 被泵到 Rubisco 周围，O₂ 被挤出去。',
    exam: [
      'C₄ 植物具有 CO₂ 浓缩机制，光呼吸弱',
      'CAM 植物夜间开放气孔吸收 CO₂',
      '合理密植、适时灌溉可提高光合效率',
    ],
  },
];
