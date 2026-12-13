import type { ProcessMeta, ProcessStep } from '../types';

export const photosynthesisMeta: ProcessMeta = {
  id: 'photosynthesis',
  title: '光合作用全流程',
  short: '光合作用',
  kicker: '宇宙三 · 生命过程剧场',
  lede:
    '光合作用分两个阶段：光反应在类囊体薄膜上进行，把光能变成 ATP 和 NADPH；暗反应（卡尔文循环）在叶绿体基质中进行，用 ATP 和 NADPH 把 CO₂ 变成糖。下面按真实顺序走一遍，每一步都标出试卷里对应的考点。',
  soundscape: 'light',
  simplify:
    '膜内视图里蛋白复合体的大小与间距为了看清而调整；电子、H⁺ 的数量也大幅减少。',
  theater: { label: '进入叶绿体剧场', to: '/theater/chloroplast?view=membrane' },
};

export const photosynthesisSteps: ProcessStep[] = [
  {
    id: 'ps2',
    number: '1',
    title: '光系统Ⅱ：捕光与水的光解',
    where: '类囊体薄膜 · 光系统Ⅱ',
    summary:
      '光系统Ⅱ上的光合色素吸收光能，把水分子裂解：2H₂O → O₂↑ + 4H⁺ + 4e⁻。氧气释放到细胞外，H⁺ 留在类囊体腔，电子进入电子传递链。',
    watch: '看光子飞向光系统Ⅱ，水分子在它上方裂解，氧气成对升起。',
    exam: [
      '希尔反应说明水的光解和糖的合成不是同一个反应（第 5 题）',
      '电子最终从 H₂O 中夺取（第 10、22 题）',
      '光系统Ⅱ的功能是利用光能裂解水，释放 O₂ 和电子（第 11 题）',
    ],
  },
  {
    id: 'chain',
    number: '2',
    title: '电子传递链',
    where: '类囊体薄膜 · PQ → 细胞色素 b6f → PC',
    summary:
      '电子从光系统Ⅱ出发，依次经过质体醌（PQ）、细胞色素 b6f 和质体蓝素（PC）到达光系统Ⅰ。伴随电子传递，H⁺ 被主动运输到类囊体腔，膜两侧形成 H⁺ 浓度差。',
    watch: '看珊瑚色电子珠沿着膜从左向右移动，腔内的 H⁺ 越积越多。',
    exam: [
      'H⁺ 浓度差来自水的分解、PQ 运输 H⁺、合成 NADPH 消耗 H⁺（第 5 题）',
      'H⁺ 以主动运输方式从叶绿体基质转运至类囊体腔（第 22 题）',
    ],
  },
  {
    id: 'ps1',
    number: '3',
    title: '光系统Ⅰ：NADPH 的生成',
    where: '类囊体薄膜 · 光系统Ⅰ',
    summary:
      '光系统Ⅰ再次吸收光能，把电子激发到更高能级，最终与 NADP⁺ 和 H⁺ 结合生成 NADPH。NADPH 是暗反应的还原剂。',
    watch: '看电子在光系统Ⅰ处汇入基质一侧，叶绿色 NADPH 珠从中流出。',
    exam: [
      '电子的最终受体是 NADP⁺，接受电子和质子形成 NADPH（第 5、22 题）',
      '能量变化：光能 →（电能）→ ATP 和 NADPH 中的化学能（第 10 题）',
    ],
  },
  {
    id: 'atp',
    number: '4',
    title: 'H⁺ 梯度与 ATP 合酶',
    where: '类囊体薄膜 · ATP 合酶',
    summary:
      '类囊体腔内 H⁺ 浓度高，H⁺ 顺着浓度梯度通过 ATP 合酶的 CF₀ 单元流回基质，驱动 CF₁ 单元把 ADP 和 Pi 合成 ATP。',
    watch: '看 H⁺ 从腔内穿过 ATP 合酶流下，黄油色 ATP 珠在基质一侧生成。',
    exam: [
      'CF₀ 单元多由疏水性氨基酸残基组成，体现蛋白质的运输功能（第 5 题）',
      '光反应生成的 ATP 和 NADPH 供暗反应利用（第 2 题）',
    ],
  },
  {
    id: 'fix',
    number: '5',
    title: '暗反应①：CO₂ 的固定',
    where: '叶绿体基质 · 卡尔文循环',
    summary:
      'CO₂ 进入叶绿体基质，在 Rubisco 的催化下与五碳化合物 C₅（RuBP）结合，生成两分子三碳化合物 C₃。',
    watch: '看 CO₂ 从左侧进入循环，与 C₅ 结合后变成两个 C₃。',
    exam: [
      'Rubisco 催化 CO₂ 与 C₅ 结合生成 C₃，即 CO₂ 的固定（第 8、9 题）',
      '卡尔文循环发生在叶绿体基质（第 12、22 题）',
    ],
  },
  {
    id: 'reduce',
    number: '6',
    title: '暗反应②：C₃ 的还原',
    where: '叶绿体基质 · 卡尔文循环',
    summary:
      'ATP 提供能量，NADPH 提供还原力。C₃ 经还原形成三碳糖磷酸，一部分用于合成糖类等有机物，大部分用于下一步再生 C₅。活跃的化学能由此转化为有机物里稳定的化学能。',
    watch: '看 ATP 和 NADPH 从上方汇入循环，C₃ 被还原，糖从下方输出。',
    exam: [
      'ATP 和 NADPH 中的活跃化学能 → 有机物中的稳定化学能（第 12 题）',
      '外界 CO₂ 突然升高时，短时间内 C₃ 含量升高、C₅ 含量下降（第 7 题）',
    ],
  },
  {
    id: 'regen',
    number: '7',
    title: '暗反应③：C₅ 再生与产物输出',
    where: '叶绿体基质 · 循环闭合',
    summary:
      '一部分 C₃ 重新生成 C₅，循环得以继续；另一部分离开循环，合成蔗糖、淀粉等有机物。氧气则作为光反应的副产物释放到细胞外。',
    watch: '看 C₅ 回到起点、循环重新开始，糖类向下输出。',
    exam: [
      '实际光合速率 = 净光合速率 + 呼吸速率（第 12 题）',
      '以整株为测量对象时，到达光补偿点的植株还要负担根等非光合组织的呼吸，叶肉细胞总体光合速率大于其呼吸速率（第 1 题）',
      '光合与呼吸的综合判断（第 19–21 题）',
    ],
  },
];

export const photosynthesisExtra = {
  source:
    '考点依据：《专题 03 光合作用、呼吸作用（3 大考点）（江苏专用）高考生物一模分类汇编》',
  hint: '光反应在膜上，暗反应在基质里',
  legend: [
    { label: '光子', hint: '光能' },
    { label: '电子 e⁻', hint: '沿电子传递链传递' },
    { label: 'H⁺', hint: '在类囊体腔内积累' },
    { label: 'H₂O / O₂', hint: '水的光解与氧气释放' },
    { label: 'ATP', hint: '活跃的化学能' },
    { label: 'NADPH', hint: '还原力' },
    { label: 'C₅ / C₃', hint: '卡尔文循环中间产物' },
    { label: '(CH₂O)', hint: '糖类等有机物' },
  ],
};
