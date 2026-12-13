export type OrganelleId =
  | 'overview'
  | 'wall'
  | 'membrane'
  | 'vacuole'
  | 'chloroplast'
  | 'nucleus'
  | 'roughER'
  | 'smoothER'
  | 'golgi'
  | 'mitochondria';

export interface ScaleMetric {
  label: string;
  display: string;
  /** Size in nanometres, used to place the marker on the log scale. */
  nm: number;
}

export interface Organelle {
  id: OrganelleId;
  index: string;
  name: string;
  short: string;
  summary: string;
  watch: string;
  size: ScaleMetric;
  also: ScaleMetric[];
  tags: string[];
}

export interface ProteinStep {
  id: string;
  number: string;
  title: string;
  where: string;
  summary: string;
  watch: string;
}

export interface PhotoStep {
  id: string;
  number: string;
  title: string;
  where: string;
  summary: string;
  watch: string;
  exam: string[];
}

export interface ExamItem {
  text: string;
  refs: string;
  /** Step of the 3D demo that covers this point, if any. */
  step: number | null;
}

export interface ExamPoint {
  code: string;
  name: string;
  range: string;
  items: ExamItem[];
}

export const content = {
  brand: '细胞世界树',
  title: '走进植物细胞',
  subtitle: '一张可以环绕、缩放、实时观看的孔版印刷剖面标本图。',
  courseTag: 'BIO-102 · 剖面标本图集',

  nav: [
    { id: 'atlas', label: '3D 图谱', href: '#atlas' },
    { id: 'guide', label: '细胞器指南', href: '#guide' },
    { id: 'pathway', label: '蛋白质路径', href: '#pathway' },
    { id: 'photosynthesis', label: '光合作用', href: '#photosynthesis' },
  ],

  stage: {
    labelsOn: '标签开',
    labelsOff: '标签关',
    followProtein: '跟随一个蛋白质',
    followingProtein: '正在跟随…',
    resetView: '重置视角',
    dragHint: '拖动环绕 · 双指或 Ctrl + 滚轮缩放',
    zoomIn: '放大',
    zoomOut: '缩小',
    caption: '简化教学模型 — 比例为清晰起见已放大',
    plateLabel: '图版 01 — 剖面标本，实时',
    scaleReference: '整细胞 ≈ 40 微米',
    canvasLabel:
      '可交互的植物细胞 3D 剖面模型。拖动环绕，使用缩放按钮或按住 Ctrl 滚动滚轮缩放。',
    prevStep: '上一步',
    nextStep: '下一步',
  },

  hero: {
    kicker: '标本图集 · 实时 3D',
    lead:
      '从植物细胞上切下四分之一楔形，整个隐藏的“车间”就露出来了：坚硬的细胞壁、薄薄的质膜，以及把其他一切都挤到边缘薄层里的巨大液泡。环绕它、放大它，在观察的同时看细胞继续运转。',
    stats: [
      { label: '整细胞', value: '≈ 40 微米' },
      { label: '液泡占比', value: '细胞体积的大部分' },
      { label: '结构', value: '10 组可探索' },
    ],
  },

  accuracy: {
    title: '简化教学模型',
    body:
      '比例为清晰起见已放大。细胞壁画得比实际厚得多，膜被夸大以便看清层次，细胞器也被拉开排布，而不是挤满细胞质。比例尺上标注的数值是真实的教科书数据。',
    bullets: [
      '高等植物细胞没有中心粒，也没有溶酶体——水解功能由液泡承担。',
      '在 40 微米的细胞里，细胞壁实际只有约 0.2 微米厚；这里把它加宽，以便看清各层。',
      '细胞质环流是真实存在的，但比这里展示的要缓慢、平稳得多。',
    ],
  },

  guide: {
    kicker: '图鉴',
    title: '十组结构，一个活着的细胞',
    lede:
      '点开任意一张卡片，相机就会直接飞到对应结构。每个停留点都有一段通俗说明、一条与 40 微米整细胞对比的尺寸标尺，以及在 3D 标本里实时运行的微动画。',
    scaleTitle: '它有多大？',
    scaleAxis: ['1 纳米', '10 纳米', '100 纳米', '1 微米', '10 微米', '100 微米'],
    scaleCell: '整细胞',
    scaleYou: '该结构',
    ratioPrefix: '约为整细胞的',
    indexLabel: '细胞器索引',
  },

  pathway: {
    kicker: '引导路径',
    title: '跟随一个蛋白质：从 DNA 到细胞壁',
    lede:
      '细胞是一座永不停工的工厂。按下播放，跟着一个发光的货物珠走完真实的生物学路线：从细胞核里的一个基因，到细胞壁上的一个位置。',
    play: '播放路径',
    pause: '暂停',
    replay: '重播路径',
    stepLabel: '步骤',
    exit: '退出路径',
    steps: [
      {
        id: 'transcription',
        number: '1',
        title: '核内 DNA 转录',
        where: '细胞核',
        summary:
          '细胞开始读取基因。酶把一小段 DNA 解开，合成一份信使 RNA 拷贝；染色质环在一旁缓慢移动，拷贝则漂向核孔。',
        watch: '看货物珠离开染色质，游向一个核孔。',
      },
      {
        id: 'ribosome',
        number: '2',
        title: '粗面内质网上的核糖体折叠',
        where: '粗面内质网',
        summary:
          '粗面内质网上的核糖体读取信息，把氨基酸串成一条链。新生蛋白质在内质网腔内折叠，分子伴侣从旁协助。',
        watch: '看核糖体珠子沿着内质网片层串起不断变长的肽链。',
      },
      {
        id: 'copii',
        number: '3',
        title: 'COPII 囊泡转运',
        where: '运输囊泡',
        summary:
          '折叠好的蛋白质被装进一个叫 COPII 的小膜泡。它从内质网出芽，驶向高尔基体——细胞的“发货部门”。',
        watch: '看货物跳进出芽的囊泡，离开内质网。',
      },
      {
        id: 'golgi',
        number: '4',
        title: '高尔基体加糖基与分拣',
        where: '高尔基体堆叠',
        summary:
          '高尔基体堆叠给蛋白质加上糖基标签、进行修饰并分拣。每一层扁囊都是一个不同的加工站，成品从反面离开。',
        watch: '看货物珠穿过整个堆叠，同时囊泡从另一侧出芽。',
      },
      {
        id: 'exocytosis',
        number: '5',
        title: '质膜外排，进入细胞壁',
        where: '质膜 → 细胞壁',
        summary:
          '分泌囊泡与质膜融合，把蛋白质释放到细胞外，并被装配进细胞壁。几秒钟内，膜重新闭合。',
        watch: '看囊泡融合、打开，把货物送进细胞壁。',
      },
    ] as ProteinStep[],
  },

  photosynthesis: {
    kicker: '光合作用全流程 · 3D 演示',
    title: '从光子到糖：光合作用全流程',
    lede:
      '光合作用分两个阶段：光反应在类囊体薄膜上进行，把光能变成 ATP 和 NADPH；暗反应（卡尔文循环）在叶绿体基质中进行，用 ATP 和 NADPH 把 CO₂ 变成糖。下面按真实顺序走一遍，每一步都标出试卷里对应的考点。',
    source:
      '考点依据：《专题 03 光合作用、呼吸作用（3 大考点）（江苏专用）2026 年高考生物一模分类汇编》',
    canvasLabel:
      '光合作用全流程 3D 演示：类囊体膜上的光反应与叶绿体基质中的卡尔文循环。',
    plateLabel: '图版 02 — 光合作用全流程，实时',
    hint: '光反应在膜上，暗反应在基质里',
    labelsOn: '标签开',
    labelsOff: '标签关',
    examLabel: '对应考点',
    seeStep: '看第',
    play: '播放全流程',
    pause: '暂停',
    replay: '重播',
    stepLabel: '步骤',
    overview: '全流程总览',
    legendTitle: '图例',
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
    steps: [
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
          'C₃ 接受 ATP 提供的能量和 NADPH 的还原，一部分转化为糖类等有机物，另一部分被还原为 C₅。这一步把活跃的化学能转化成有机物里稳定的化学能。',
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
          '光补偿点时，叶肉细胞的光合速率大于呼吸速率（第 1 题）',
          '光合与呼吸的综合判断（第 19–21 题）',
        ],
      },
    ] as PhotoStep[],
    exam: {
      title: '试卷考点拆解',
      lede: '这份汇编共 3 大考点、22 道题。下面按考点归类，并标注它对应左侧 3D 演示的哪一步。',
      points: [
        {
          code: '考点 01',
          name: '光合作用',
          range: '第 1–12 题',
          items: [
            {
              text: '光反应的场所与条件：类囊体薄膜、必须有光、需光合色素和酶',
              refs: '第 9、10、11、21、22 题',
              step: 1,
            },
            {
              text: '水的光解与氧气来源：希尔反应只能说明水光解产氧，同位素标记才证明 O₂ 全部来自 H₂O',
              refs: '第 4、5、12 题',
              step: 1,
            },
            {
              text: '电子传递链与最终电子受体 NADP⁺',
              refs: '第 5、10、22 题',
              step: 2,
            },
            {
              text: 'H⁺ 浓度差与 ATP 合酶（CF₀ 疏水、具运输功能；CF₁ 催化合成 ATP）',
              refs: '第 5、22 题',
              step: 4,
            },
            {
              text: '光反应产物 ATP 和 NADPH 供暗反应 C₃ 的还原',
              refs: '第 2、7、11 题',
              step: 6,
            },
            {
              text: '卡尔文循环：CO₂ 固定 → C₃ 还原 → C₅ 再生，场所是叶绿体基质',
              refs: '第 7、8、9、12、22 题',
              step: 5,
            },
            {
              text: 'Rubisco 的双重催化与光呼吸：O₂ 与 CO₂ 竞争同一活性位点',
              refs: '第 8、9、10 题',
              step: 5,
            },
            {
              text: '色素：叶绿素 a/b 主要吸收红光和蓝紫光；提取色素用无水乙醇',
              refs: '第 7、9、10 题',
              step: 1,
            },
            {
              text: '气孔、CO₂ 供应与光补偿点：气孔关闭 → CO₂ 不足 → 暗反应减慢',
              refs: '第 1、11、12 题',
              step: 7,
            },
            {
              text: '实验方法：差速离心、密度梯度离心、同位素标记',
              refs: '第 4、6 题',
              step: null,
            },
          ],
        },
        {
          code: '考点 02',
          name: '呼吸作用',
          range: '第 13–18 题',
          items: [
            {
              text: '有氧呼吸三阶段场所：细胞质基质 → 线粒体基质 → 线粒体内膜',
              refs: '第 13、17、20、21 题',
              step: null,
            },
            {
              text: '柠檬酸循环（TCA）：场所线粒体基质、底物乙酰 CoA，是糖类、脂肪、氨基酸代谢的枢纽',
              refs: '第 14 题',
              step: null,
            },
            {
              text: '线粒体内膜折叠成嵴，增大膜面积，附着有氧呼吸第三阶段的酶',
              refs: '第 15 题',
              step: null,
            },
            {
              text: '无氧呼吸与发酵：酵母产酒精和 CO₂、乳酸循环、NADH 再生',
              refs: '第 13、16、17、18 题',
              step: null,
            },
            {
              text: '呼吸作用消耗的是 NADH，而不是光合作用里的 NADPH',
              refs: '第 18、20 题',
              step: null,
            },
          ],
        },
        {
          code: '考点 03',
          name: '光合作用和呼吸作用综合',
          range: '第 19–22 题',
          items: [
            {
              text: '净光合速率 = 总光合速率 − 呼吸速率；实际光合速率 = 净光合速率 + 呼吸速率',
              refs: '第 12、19、21 题',
              step: 7,
            },
            {
              text: '光补偿点与光饱和点：补偿点时整株光合等于呼吸，叶肉细胞光合大于呼吸',
              refs: '第 1、12 题',
              step: 7,
            },
            {
              text: '物质联系：光合产 O₂ 供呼吸，呼吸产 CO₂ 供光合；NADPH 与 NADH 不是同一物质',
              refs: '第 20、21 题',
              step: 6,
            },
            {
              text: '农业生产应用：合理密植、控温、摘除多余蔓枝、人工辅助授粉',
              refs: '第 19 题',
              step: null,
            },
            {
              text: '逆境（高温、干旱、强光）损伤光合结构，以及 D1 蛋白周转等保护机制',
              refs: '第 9、10、11、22 题',
              step: null,
            },
          ],
        },
      ] as ExamPoint[],
    },
  },

  organelles: [
    {
      id: 'overview',
      index: '01',
      name: '整细胞总览',
      short: '整细胞',
      summary:
        '植物细胞是一个圆角棱柱，而不是一个球。坚硬的细胞壁给它形状，巨大的液泡占据内部大部分空间，活着的“机器”则被挤成贴着壁的一层薄薄的细胞质。切掉四分之一楔形，三层就能同时看到。',
      watch: '环绕标本观察：细胞壁、质膜和液泡是一起被切开的，所以各层严丝合缝。',
      size: { label: '整个植物细胞', display: '≈ 40 微米', nm: 40000 },
      also: [
        { label: '常见范围', display: '10–100 微米', nm: 10000 },
        { label: '液泡', display: '≈ 30 微米', nm: 30000 },
      ],
      tags: ['棱柱外形', '剖面', '参照基准'],
    },
    {
      id: 'wall',
      index: '02',
      name: '细胞壁与胞间连丝',
      short: '细胞壁',
      summary:
        '细胞壁是由纤维素纤维编织成的坚韧外壳。它防止细胞在水分涌入时涨破，并被胞间连丝——细小的通道——贯穿，让相邻细胞共享糖分、信号，甚至小分子蛋白质。',
      watch: '看细胞壁上的通道一开一合地脉动，小颗粒从中穿过。',
      size: { label: '细胞壁厚度', display: '≈ 0.2 微米', nm: 200 },
      also: [
        { label: '胞间连丝', display: '≈ 40 纳米', nm: 40 },
        { label: '整细胞', display: '≈ 40 微米', nm: 40000 },
      ],
      tags: ['纤维素', '胞间连丝', '支撑'],
    },
    {
      id: 'membrane',
      index: '03',
      name: '质膜、通道蛋白与皮层细胞骨架',
      short: '质膜',
      summary:
        '紧贴细胞壁内侧的是质膜，一层薄薄的油脂双分子层，决定什么能进出。通道蛋白是它的门，皮层微管则是轨道，既引导细胞形状，也沿着边缘运送货物。',
      watch: '看通道蛋白在膜上开合，同时马达蛋白沿着微管搬运囊泡。',
      size: { label: '质膜厚度', display: '≈ 8 纳米', nm: 8 },
      also: [
        { label: '通道蛋白', display: '≈ 10 纳米', nm: 10 },
        { label: '微管', display: '≈ 25 纳米', nm: 25 },
      ],
      tags: ['通道蛋白', '微管', '运输'],
    },
    {
      id: 'vacuole',
      index: '04',
      name: '中央大液泡与液泡膜',
      short: '液泡',
      summary:
        '液泡是细胞的储水罐和仓库。它充满细胞液并向外挤压细胞壁，这种压力就是膨压——正是它让植物挺立。液泡自己的膜叫液泡膜，控制着进出。',
      watch: '看液泡膜随膨压一呼一吸地起伏。',
      size: { label: '中央大液泡', display: '≈ 30 微米', nm: 30000 },
      also: [
        { label: '液泡膜', display: '≈ 8 纳米', nm: 8 },
        { label: '整细胞', display: '≈ 40 微米', nm: 40000 },
      ],
      tags: ['膨压', '液泡膜', '储存'],
    },
    {
      id: 'chloroplast',
      index: '05',
      name: '叶绿体与类囊体基粒',
      short: '叶绿体',
      summary:
        '叶绿体是太阳能板。每个叶绿体内部，类囊体膜像一摞摞硬币那样堆成基粒，基粒之间由扁平的基质片层相连。光照在基粒上，水被分解，能量以糖的形式储存下来。',
      watch: '看基粒在光照下闪烁，并跟随电子的微光沿基质片层流动。',
      size: { label: '叶绿体长度', display: '≈ 5 微米', nm: 5000 },
      also: [
        { label: '基粒堆叠', display: '≈ 0.3 微米', nm: 300 },
        { label: '类囊体膜', display: '≈ 5 纳米', nm: 5 },
      ],
      tags: ['基粒', '光合作用', '光'],
    },
    {
      id: 'nucleus',
      index: '06',
      name: '细胞核与核孔',
      short: '细胞核',
      summary:
        '细胞核是图书馆。DNA 缠绕成染色质环，整座图书馆被双层膜包着，膜上布满核孔——这是细胞核与细胞其余部分之间唯一的门。',
      watch: '看染色质环缓慢漂移，信使 RNA 珠子从核孔穿梭而出。',
      size: { label: '细胞核', display: '≈ 10 微米', nm: 10000 },
      also: [
        { label: '核孔', display: '≈ 100 纳米', nm: 100 },
        { label: '整细胞', display: '≈ 40 微米', nm: 40000 },
      ],
      tags: ['染色质', '核孔', 'DNA'],
    },
    {
      id: 'roughER',
      index: '07',
      name: '粗面内质网与核糖体',
      short: '粗面内质网',
      summary:
        '粗面内质网是与核膜相连的折叠“车间”。核糖体密布其表面，每一个都在读取信息、合成蛋白质链，并把它送进内质网腔内折叠。',
      watch: '看核糖体珠子沿着内质网片层串起不断变长的新生肽链。',
      size: { label: '内质网腔', display: '≈ 0.1 微米', nm: 100 },
      also: [
        { label: '核糖体', display: '≈ 25 纳米', nm: 25 },
        { label: '运输囊泡', display: '≈ 80 纳米', nm: 80 },
      ],
      tags: ['核糖体', '蛋白质折叠', '车间'],
    },
    {
      id: 'smoothER',
      index: '08',
      name: '滑面内质网',
      short: '滑面内质网',
      summary:
        '滑面内质网上没有核糖体。它是一张由小管组成的网络，负责合成脂质、储存钙，并帮助细胞应对药物和毒物。在植物细胞里，它还为质膜和细胞壁供应脂质。',
      watch: '看脂质在小管分支里发光并流动。',
      size: { label: '小管直径', display: '≈ 0.1 微米', nm: 100 },
      also: [
        { label: '膜厚度', display: '≈ 8 纳米', nm: 8 },
        { label: '整细胞', display: '≈ 40 微米', nm: 40000 },
      ],
      tags: ['脂质', '钙', '解毒'],
    },
    {
      id: 'golgi',
      index: '09',
      name: '高尔基体（分散高尔基体）',
      short: '高尔基体',
      summary:
        '植物细胞里有很多小型高尔基体堆叠，每一组称为一个分散高尔基体。蛋白质从内质网运来，被加上糖基标签、分拣，然后由反面出芽的囊泡送往质膜。',
      watch: '看囊泡在反面鼓起、掐断，然后漂向质膜。',
      size: { label: '高尔基体堆叠', display: '≈ 1.5 微米', nm: 1500 },
      also: [
        { label: '运输囊泡', display: '≈ 80 纳米', nm: 80 },
        { label: '整细胞', display: '≈ 40 微米', nm: 40000 },
      ],
      tags: ['分散高尔基体', '分拣', '囊泡'],
    },
    {
      id: 'mitochondria',
      index: '10',
      name: '线粒体与嵴',
      short: '线粒体',
      summary:
        '线粒体是发电站。它的内膜折叠成嵴，把巨大的工作面积塞进极小的空间。在这里，食物与氧气一起“燃烧”，为 ATP——细胞的能量货币——充电。',
      watch: '看金色的 ATP 火花随着线粒体漂移，在嵴的周围脉动。',
      size: { label: '线粒体长度', display: '≈ 2 微米', nm: 2000 },
      also: [
        { label: '嵴间距', display: '≈ 0.1 微米', nm: 100 },
        { label: '整细胞', display: '≈ 40 微米', nm: 40000 },
      ],
      tags: ['嵴', 'ATP', '呼吸'],
    },
  ] as Organelle[],
};

export type Content = typeof content;
