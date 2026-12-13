/** 主线：十的次方之旅。深度 d = −log10(视野高度 / 米)。 */

export interface JourneyStop {
  id: 'leaf' | 'tissue' | 'cell' | 'chloroplast' | 'granum' | 'molecule';
  title: string;
  /** 尺度量级名。 */
  scale: string;
  /** 对象的特征尺寸。 */
  sizeDisplay: string;
  sizeNm: number;
  /** 这一站停留时的视野高度（纳米）。 */
  viewNm: number;
  caption: string;
  exam: string[];
  /** 深入入口。 */
  to: { label: string; href: string };
}

export const journey = {
  kicker: '主线 · 十的次方之旅',
  title: '从一片叶子，推近到一台旋转的分子机器',
  lede:
    '滚动就是推进显微镜的细准焦螺旋：每往下一屏，视野缩小大约一个数量级。右上角始终显示当前尺度；随时可以切换到自由探索，自己拖动深度。',
  hero: {
    kicker: '标本图集 · 实时 3D',
    lead:
      '从植物细胞上切下四分之一楔形，整个隐藏的“车间”就露出来了：坚硬的细胞壁、薄薄的质膜，以及把其他一切都挤到边缘薄层里的巨大液泡。环绕它、放大它，在观察的同时看细胞继续运转。',
    stats: [
      { label: '整细胞', value: '≈ 40 微米' },
      { label: '液泡占比', value: '细胞体积的大部分' },
      { label: '结构', value: '22 组可探索' },
    ],
    start: '开始十的次方之旅',
    explore: '自由探索',
  },
  intro: {
    title: '从叶片潜入细胞',
    hint: '可跳过 · 任意操作即接管',
  },
  hud: {
    currentScale: '当前尺度',
    viewHeight: '视野高度',
    depth: '缩放深度',
    zoomIn: '推近',
    zoomOut: '拉远',
    stops: '站点',
  },
  note:
    '每一层都是完整的 3D 场景，可以随时拖动环绕；层与层之间用粒子交接，没有黑屏，也没有加载空窗。',

  stops: [
    {
      id: 'leaf',
      title: '叶片',
      scale: '厘米',
      sizeDisplay: '≈ 5 厘米',
      sizeNm: 5e7,
      viewNm: 5e7,
      caption:
        '一切从一片叶子开始。叶片由表皮、叶肉和叶脉组成：上下表皮像透明的皮肤，中间夹着进行光合作用的叶肉，叶脉里的导管把水送进来、筛管把糖送出去。',
      exam: ['叶肉细胞是光合作用的主要场所', '气孔是气体交换的门户', '导管运输水和无机盐，筛管运输有机物'],
      to: { label: '看水分之旅', href: '/processes/water' },
    },
    {
      id: 'tissue',
      title: '叶肉组织',
      scale: '毫米',
      sizeDisplay: '≈ 1 毫米',
      sizeNm: 1e6,
      viewNm: 1e6,
      caption:
        '把叶片横切一刀：上面是一排排柱状的栅栏组织细胞，下面是疏松的海绵组织，细胞之间留着通气的空腔。每一个绿色的细胞里，都装着几十个叶绿体。',
      exam: [
        '栅栏组织细胞含叶绿体多，是光合作用的主要部位',
        '海绵组织细胞排列疏松，利于气体交换',
        '叶绿体随细胞质环流在细胞内运动',
      ],
      to: { label: '看细胞质环流', href: '/processes/streaming' },
    },
    {
      id: 'cell',
      title: '单个植物细胞',
      scale: '微米',
      sizeDisplay: '≈ 40 微米',
      sizeNm: 4e4,
      viewNm: 4.6e4,
      caption:
        '现在只看得见一个细胞了。植物细胞是带圆角的棱柱：细胞壁撑起形状，巨大的液泡占据体积的大部分，把细胞质挤成贴着壁的一层薄薄的“车间”。',
      exam: ['成熟植物细胞有中央大液泡', '细胞壁具有支持和保护作用', '高等植物细胞没有中心体和溶酶体'],
      to: { label: '进入细胞全景图谱', href: '/atlas' },
    },
    {
      id: 'chloroplast',
      title: '叶绿体',
      scale: '微米',
      sizeDisplay: '≈ 5 微米',
      sizeNm: 5e3,
      viewNm: 6.2e3,
      caption:
        '叶绿体有两层膜。里面的类囊体像一摞摞硬币堆成基粒，基粒之间由基质片层相连；基质里还有环状 DNA、核糖体和淀粉粒。',
      exam: [
        '叶绿体具有双层膜',
        '光反应在类囊体薄膜上进行，暗反应在叶绿体基质中进行',
        '叶绿体含环状 DNA 和核糖体，是半自主性细胞器',
      ],
      to: { label: '进入叶绿体剧场', href: '/theater/chloroplast' },
    },
    {
      id: 'granum',
      title: '类囊体基粒',
      scale: '亚微米',
      sizeDisplay: '≈ 0.3 微米',
      sizeNm: 300,
      viewNm: 420,
      caption:
        '一个基粒由十几个类囊体叠成。每个类囊体都是一个扁平的膜囊：膜上嵌着捕光的色素和传递电子的蛋白，腔里积累着 H⁺。',
      exam: [
        '类囊体薄膜上分布着光合色素和光反应所需的酶',
        '类囊体堆叠成基粒，极大增加了膜面积',
        'H⁺ 在类囊体腔内积累，形成膜两侧的浓度差',
      ],
      to: { label: '看光合作用全流程', href: '/processes/photosynthesis' },
    },
    {
      id: 'molecule',
      title: '光系统与 ATP 合酶',
      scale: '纳米',
      sizeDisplay: '≈ 10 纳米',
      sizeNm: 10,
      viewNm: 31.6,
      caption:
        '终于到了分子尺度。光系统Ⅱ 裂解水放出 O₂，电子沿着膜上的传递链跑到光系统Ⅰ，生成 NADPH；H⁺ 穿过 ATP 合酶，驱动它旋转合成 ATP。',
      exam: [
        '光系统Ⅱ：水的光解，释放 O₂',
        '电子的最终受体是 NADP⁺，生成 NADPH',
        'H⁺ 顺浓度梯度通过 CF₀，驱动 CF₁ 合成 ATP',
      ],
      to: { label: '进入叶绿体剧场', href: '/theater/chloroplast?view=membrane' },
    },
  ] as JourneyStop[],
};

/** 深度（十的幂指数），由视野高度换算。 */
export const depthOfViewNm = (nm: number): number => -Math.log10(nm * 1e-9);

export const stopDepth = (stop: JourneyStop): number => depthOfViewNm(stop.viewNm);
