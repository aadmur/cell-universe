import type { ProcessStep } from './types';

/** 宇宙二：双细胞器特写剧场。 */

export interface TheaterLabel {
  id: string;
  text: string;
  pos: [number, number, number];
  view: 'organelle' | 'membrane';
}

export interface TheaterMeta {
  id: 'chloroplast' | 'mitochondrion';
  title: string;
  short: string;
  kicker: string;
  lede: string;
  organelleView: string;
  membraneView: string;
  enterMembrane: string;
  backToOrganelle: string;
  simplify: string;
  other: { label: string; to: string };
  labels: TheaterLabel[];
  membraneSteps: ProcessStep[];
}

export const theaters: TheaterMeta[] = [
  {
    id: 'chloroplast',
    title: '叶绿体剧场',
    short: '叶绿体',
    kicker: '宇宙二 · 双细胞器特写剧场',
    lede:
      '这是一颗被切开的叶绿体：双层膜、基质、基粒堆叠与基质片层、环状 DNA、核糖体和淀粉粒都在眼前。把镜头推进类囊体膜，观看光系统Ⅱ → PQ → b6f → PC → 光系统Ⅰ → ATP 合酶的分子级电子传递。',
    organelleView: '剖切舞台',
    membraneView: '类囊体膜内',
    enterMembrane: '穿入类囊体膜',
    backToOrganelle: '回到叶绿体',
    simplify: '基粒数量减少、体积放大；膜内视图里蛋白复合体的大小与间距为了看清而调整。',
    other: { label: '去线粒体剧场', to: '/theater/mitochondrion' },
    labels: [
      { id: 'outer', text: '外膜', pos: [-2.62, 0.12, 0.7], view: 'organelle' },
      { id: 'inner', text: '内膜', pos: [-2.3, 0.22, 0.3], view: 'organelle' },
      { id: 'stroma', text: '基质', pos: [1.3, 0.3, 1.0], view: 'organelle' },
      { id: 'granum', text: '基粒', pos: [0.9, 0.8, -0.3], view: 'organelle' },
      { id: 'lamella', text: '基质片层', pos: [-0.9, 0.55, -0.45], view: 'organelle' },
      { id: 'dna', text: '环状 DNA', pos: [1.95, 0.25, 0.55], view: 'organelle' },
      { id: 'ribo', text: '核糖体', pos: [-1.5, 0.25, 0.8], view: 'organelle' },
      { id: 'starch', text: '淀粉粒', pos: [0.3, 0.35, 0.85], view: 'organelle' },
      { id: 'lumen', text: '类囊体腔', pos: [0.9, 0.5, 0.05], view: 'organelle' },
    ],
    membraneSteps: [
      {
        id: 'ps2', number: '1', title: '光系统Ⅱ：捕光与水的光解', where: '类囊体薄膜 · 光系统Ⅱ',
        summary: '色素吸收光能，水在光系统Ⅱ的放氧复合体处裂解，释放 O₂、H⁺ 和电子。电子沿膜上的载体继续传递，H⁺ 留在类囊体腔。',
        watch: '光子进入光系统Ⅱ，氧气从上方释放，发光电子进入传递链。',
        exam: ['光反应位于类囊体薄膜', '水的光解释放 O₂、H⁺ 和电子'],
      },
      {
        id: 'chain', number: '2', title: 'PQ、b6f 与 PC 传递电子', where: '类囊体薄膜 · 电子传递链',
        summary: '电子从光系统Ⅱ经质体醌 PQ、细胞色素 b6f 复合体和质体蓝素 PC 传向光系统Ⅰ；传递过程推动 H⁺ 在类囊体腔内积累。',
        watch: '珊瑚色电子沿膜移动，PQ 在膜内穿梭，PC 在腔侧传递电子。',
        exam: ['电子传递与 H⁺ 梯度形成相偶联', 'PQ 与 PC 是不同的电子载体'],
      },
      {
        id: 'ps1', number: '3', title: '光系统Ⅰ生成 NADPH', where: '类囊体薄膜 · 基质侧',
        summary: '光系统Ⅰ再次吸收光能，电子经传递最终交给 NADP⁺；NADP⁺ 接受电子并结合 H⁺，在基质侧形成 NADPH。',
        watch: '电子抵达光系统Ⅰ，绿色 NADPH 粒子流向基质。',
        exam: ['NADP⁺ 是非循环电子传递的最终电子受体', 'NADPH 为碳反应提供还原力'],
      },
      {
        id: 'atp', number: '4', title: 'H⁺ 回流驱动 ATP 合酶', where: '类囊体薄膜 · ATP 合酶',
        summary: 'H⁺ 顺电化学梯度经 ATP 合酶从类囊体腔回到基质，驱动 CF₀ 的 c 环和伸入 CF₁ 的中心轴转动，催化 ADP 与 Pi 合成 ATP。',
        watch: 'H⁺ 穿过 ATP 合酶，转子旋转，黄色 ATP 脉冲流向基质。',
        exam: ['ATP 合酶利用 H⁺ 梯度合成 ATP', '光反应形成 ATP 与 NADPH'],
      },
      {
        id: 'fix', number: '5', title: 'Rubisco 固定 CO₂', where: '叶绿体基质 · 卡尔文循环',
        summary: 'Rubisco 催化 CO₂ 与 C₅（RuBP）结合，产物进一步形成两分子 C₃，进入卡尔文循环。',
        watch: 'CO₂ 进入 Rubisco，循环上半环出现 C₃ 标记。',
        exam: ['CO₂ 固定发生在叶绿体基质', 'Rubisco 催化 CO₂ 与 C₅ 结合'],
      },
      {
        id: 'reduce', number: '6', title: 'ATP 与 NADPH 还原 C₃', where: '叶绿体基质 · 卡尔文循环',
        summary: 'C₃ 利用 ATP 提供的能量和 NADPH 提供的还原力被还原，部分产物用于形成糖类等有机物，其余用于再生 C₅。',
        watch: 'ATP 与 NADPH 汇入循环，糖从下方输出。',
        exam: ['ATP 与 NADPH 共同参与 C₃ 的还原', '碳反应把活跃化学能转为有机物中的稳定化学能'],
      },
      {
        id: 'regen', number: '7', title: 'C₅ 再生与产物输出', where: '叶绿体基质 · 循环闭合',
        summary: '多数三碳糖用于再生 C₅，使卡尔文循环持续；净输出的碳骨架可用于合成蔗糖、淀粉等。氧气则来自光反应的水光解。',
        watch: 'C₅ 回到循环起点，糖输出，O₂ 从光系统Ⅱ处释放。',
        exam: ['C₅ 再生使卡尔文循环持续', '光合产物中的氧与释放的 O₂ 来源不同'],
      },
    ],
  },
  {
    id: 'mitochondrion',
    title: '线粒体剧场',
    short: '线粒体',
    kicker: '宇宙二 · 双细胞器特写剧场',
    lede:
      '这是一颗被切开的线粒体：外膜、内膜与嵴、基质、环状 DNA 和核糖体。三阶段呼吸全流程依次上演：糖酵解在细胞质基质，柠檬酸循环在基质，氧化磷酸化在内膜上。',
    organelleView: '剖切舞台',
    membraneView: '线粒体内膜',
    enterMembrane: '穿入线粒体内膜',
    backToOrganelle: '回到线粒体',
    simplify: '嵴的数量减少；膜内视图里复合体的大小与间距为了看清而调整。',
    other: { label: '去叶绿体剧场', to: '/theater/chloroplast' },
    labels: [
      { id: 'outer', text: '外膜', pos: [-2.25, 0.1, 0.6], view: 'organelle' },
      { id: 'inner', text: '内膜', pos: [-1.9, 0.25, 0.2], view: 'organelle' },
      { id: 'crista', text: '嵴', pos: [0.6, 0.5, 0.1], view: 'organelle' },
      { id: 'matrix', text: '基质', pos: [1.2, 0.3, 0.7], view: 'organelle' },
      { id: 'dna', text: '环状 DNA', pos: [1.7, 0.3, -0.2], view: 'organelle' },
      { id: 'ribo', text: '核糖体', pos: [-0.9, 0.3, 0.6], view: 'organelle' },
      { id: 'atpase', text: 'ATP 合酶', pos: [0.2, 0.55, -0.5], view: 'organelle' },
    ],
    membraneSteps: [
      {
        id: 'nadh', number: '1', title: 'NADH 与 FADH₂ 提供电子', where: '线粒体内膜 · 复合体Ⅰ、Ⅱ',
        summary: 'NADH 在复合体Ⅰ交出电子，FADH₂ 经复合体Ⅱ把电子送入辅酶 Q 池。两条入口汇入同一电子传递链，但复合体Ⅱ不直接泵出 H⁺。',
        watch: 'NADH 与 FADH₂ 从基质侧到达不同入口，发光电子汇入辅酶 Q。',
        exam: ['呼吸链使用 NADH 与 FADH₂，不是 NADPH', '复合体Ⅱ不直接参与跨膜泵 H⁺'],
      },
      {
        id: 'oxygen', number: '2', title: '电子抵达氧并生成水', where: '线粒体内膜 · 复合体Ⅲ、Ⅳ',
        summary: '电子经辅酶 Q、复合体Ⅲ、细胞色素 c 传至复合体Ⅳ。O₂ 在复合体Ⅳ作为最终电子受体，结合 H⁺ 后形成 H₂O。',
        watch: '电子沿复合体Ⅲ和Ⅳ传递，O₂ 到达末端并生成 H₂O。',
        exam: ['O₂ 是有氧呼吸电子传递链的最终电子受体', '有氧呼吸第三阶段生成 H₂O'],
      },
      {
        id: 'gradient', number: '3', title: '泵出 H⁺，建立质子梯度', where: '线粒体内膜 · 膜间隙',
        summary: '复合体Ⅰ、Ⅲ、Ⅳ利用电子传递释放的能量，把 H⁺ 从基质泵到膜间隙，形成跨内膜的电化学梯度。',
        watch: 'H⁺ 从三个泵位点进入膜间隙，上方质子逐渐增多。',
        exam: ['H⁺ 在线粒体膜间隙积累', '电子传递释放的能量用于建立 H⁺ 梯度'],
      },
      {
        id: 'atp', number: '4', title: 'ATP 合酶旋转合成 ATP', where: '线粒体内膜 · ATP 合酶',
        summary: 'H⁺ 顺电化学梯度经 ATP 合酶回到基质，驱动 c 环和中心轴旋转，促使 ADP 与 Pi 合成 ATP。',
        watch: 'H⁺ 向下回流，ATP 合酶转子转动，黄色 ATP 脉冲离开。',
        exam: ['氧化磷酸化在线粒体内膜进行', 'H⁺ 回流为 ATP 合成提供动力'],
      },
      {
        id: 'output', number: '5', title: '能量转换与物质去向', where: '线粒体 · 氧化磷酸化总览',
        summary: '储存在 NADH、FADH₂ 中的能量经电子传递和 H⁺ 梯度转化为 ATP 中的化学能。O₂ 被还原成水，ADP 与 Pi 可继续循环使用。',
        watch: '同时观察电子、H⁺ 和 ATP 的流向，分辨电子受体与能量货币。',
        exam: ['呼吸释放的能量只有一部分储存在 ATP 中', 'NADH 与 NADPH 不可混写'],
      },
    ],
  },
];

export const theaterById = (id: string): TheaterMeta =>
  theaters.find((t) => t.id === id) ?? theaters[0];

/** 内共生学说：60 秒动画短片的分镜。 */
export const endosymbiosis = {
  title: '内共生学说：叶绿体与线粒体从哪里来',
  kicker: '半自主性叙事 · 60 秒短片',
  lede:
    '叶绿体和线粒体都有自己的 DNA 和核糖体，能自己合成一部分蛋白质。这不是巧合——内共生学说认为，它们原本是独立的细菌。',
  seconds: 60,
  scenes: [
    {
      id: 'engulf', title: '吞下',
      text: '在远古的内吞事件中，真核细胞的祖先吞入细菌却未将其消化。这里以蓝细菌演化为叶绿体为例；线粒体源于另一次更早的好氧细菌内共生事件。',
    },
    {
      id: 'symbiosis', title: '共生',
      text: '蓝细菌留在宿主细胞内，双方逐渐建立稳定的共生关系：蓝细菌进行光合作用，宿主提供细胞内环境。它不是被“训练”成细胞器的。',
    },
    {
      id: 'membrane', title: '双层膜',
      text: '蓝细菌本来就有内膜和外膜。叶绿体内膜源自蓝细菌的质膜，外膜保留了细菌外膜的特征，也有来自宿主的成分。两层膜在漫长的演化中都经历了改造。',
    },
    {
      id: 'genome', title: '基因搬家',
      text: '演化过程中，细菌的大部分基因丢失或转移到细胞核。叶绿体与线粒体仍保留少量环状 DNA、自身核糖体和部分蛋白质合成能力。',
    },
    {
      id: 'today', title: '今天',
      text: '内共生学说认为，叶绿体和线粒体分别源于蓝细菌和好氧细菌的两个独立演化事件。它们都保留了半自主性，但不能脱离细胞独立生活。',
    },
  ],
  exam: [
    '内共生学说认为，叶绿体和线粒体分别起源于原始真核细胞内共生的蓝细菌和好氧细菌。',
    '叶绿体和线粒体都有双层膜、环状 DNA 和核糖体，支持内共生学说。',
    '许多植物存在细胞质遗传及母系遗传现象，但具体遗传方式因物种和细胞器而异，不能一概而论。',
  ],
  simplify: '短片中的宿主细胞、细菌和时长都是示意；内共生是历经漫长演化的过程，不是几十秒内完成的直接转变。',
};
