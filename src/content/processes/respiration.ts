import type { ProcessMeta, ProcessStep } from '../types';

export const respirationMeta: ProcessMeta = {
  id: 'respiration',
  title: '有氧呼吸三阶段与无氧呼吸分支',
  short: '呼吸作用',
  kicker: '宇宙三 · 生命过程剧场',
  lede:
    '有氧呼吸分三个阶段：糖酵解在细胞质基质，柠檬酸循环在线粒体基质，氧化磷酸化在线粒体内膜。缺氧时，丙酮酸在细胞质基质里走发酵分支。整条路线消耗的是 NADH，而不是光合作用里的 NADPH。',
  soundscape: 'pulse',
  simplify: '每个阶段只画出代表性的中间产物；真实的代谢途径有十几步反应。',
  theater: { label: '进入线粒体剧场', to: '/theater/mitochondrion?view=membrane' },
};

export const respirationSteps: ProcessStep[] = [
  {
    id: 'glycolysis',
    number: '1',
    title: '糖酵解',
    where: '细胞质基质',
    summary:
      '一分子葡萄糖在细胞质基质中分解成两分子丙酮酸，同时产生少量 ATP 和 NADH。这一步不需要氧气，是有氧呼吸和无氧呼吸共有的第一阶段。',
    watch: '看葡萄糖六碳环断成两个三碳的丙酮酸，NADH 和 ATP 从旁边冒出来。',
    exam: [
      '有氧呼吸第一阶段在细胞质基质中进行',
      '糖酵解产生丙酮酸、NADH 和少量 ATP',
      '葡萄糖不能直接进入线粒体',
    ],
  },
  {
    id: 'acetyl',
    number: '2',
    title: '丙酮酸进入线粒体与乙酰 CoA',
    where: '线粒体基质',
    summary:
      '丙酮酸穿过线粒体双层膜进入基质，氧化脱羧生成乙酰 CoA，同时释放 CO₂ 并产生 NADH。乙酰 CoA 是糖类、脂肪和氨基酸代谢的共同枢纽。',
    watch: '看丙酮酸穿过线粒体膜，变成乙酰 CoA，CO₂ 从上方飘走。',
    exam: [
      '丙酮酸进入线粒体后氧化脱羧生成乙酰 CoA',
      '有氧呼吸产生的 CO₂ 中的氧来自葡萄糖和水',
    ],
  },
  {
    id: 'tca',
    number: '3',
    title: '柠檬酸循环',
    where: '线粒体基质',
    summary:
      '乙酰 CoA 与草酰乙酸结合成柠檬酸，经过一系列反应重新生成草酰乙酸，同时释放 CO₂，产生 NADH、FADH₂ 和少量 ATP。',
    watch: '看循环上的中间产物转一圈回到起点，CO₂ 和 NADH 不断输出。',
    exam: [
      '柠檬酸循环在线粒体基质中进行',
      '柠檬酸循环是糖类、脂肪、蛋白质代谢的枢纽',
      '柠檬酸循环产生 CO₂、NADH、FADH₂ 和少量 ATP',
    ],
  },
  {
    id: 'oxphos',
    number: '4',
    title: '氧化磷酸化',
    where: '线粒体内膜',
    summary:
      'NADH 和 FADH₂ 把电子交给内膜上的电子传递链，氧气是最终的电子受体，生成水。电子传递把 H⁺ 泵到膜间隙，H⁺ 顺浓度梯度通过 ATP 合酶，驱动它旋转合成大量 ATP。',
    watch: '看电子沿内膜流动，H⁺ 在膜间隙积累，ATP 合酶旋转，ATP 大量生成。',
    exam: [
      '有氧呼吸第三阶段在线粒体内膜上进行',
      '氧气是最终的电子受体，生成水',
      '线粒体内膜折叠成嵴，增大膜面积，附着第三阶段的酶',
      '呼吸作用消耗的是 NADH，不是光合作用里的 NADPH',
    ],
  },
  {
    id: 'fermentation',
    number: '5',
    title: '无氧呼吸与发酵分支',
    where: '细胞质基质',
    summary:
      '缺氧时，丙酮酸不再进入线粒体，而是在细胞质基质中继续转化：酵母菌产生酒精和 CO₂，乳酸菌和骨骼肌细胞产生乳酸。NADH 在这一步被再生为 NAD⁺，糖酵解才能继续，但只产生少量 ATP。',
    watch: '看丙酮酸在缺氧时拐进岔路，分别变成酒精加 CO₂，或变成乳酸。',
    exam: [
      '无氧呼吸的场所是细胞质基质',
      '酵母菌无氧呼吸产生酒精和 CO₂',
      '乳酸菌和骨骼肌细胞无氧呼吸产生乳酸',
      '无氧呼吸只在第一阶段产生少量 ATP',
    ],
  },
];

export const respirationExtra = {
  legend: [
    { label: '葡萄糖', hint: '六碳底物' },
    { label: '丙酮酸', hint: '三碳中间产物' },
    { label: '乙酰 CoA', hint: '进入柠檬酸循环' },
    { label: 'NADH', hint: '还原型辅酶Ⅰ' },
    { label: 'FADH₂', hint: '还原型黄素二核苷酸' },
    { label: 'ATP', hint: '能量货币' },
    { label: 'CO₂', hint: '呼吸产物' },
    { label: 'O₂ / H₂O', hint: '最终电子受体与产物' },
  ],
  note: 'NADH 与 NADPH 是两种不同的辅酶：呼吸作用用 NADH，光合作用光反应生成 NADPH。',
};
