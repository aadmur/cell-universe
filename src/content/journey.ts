/** 主线：十的次方之旅。深度 d = −log10(视野高度 / 米)。 */

export const maizeParts = {
  tassel: {name:'雄穗', detail:'看植株最顶端的分枝。花药成熟后会散出花粉，风能把花粉带到另一株玉米的花丝上。'},
  blade: {name:'叶片', detail:'顺着浅色的主脉看，两侧还有许多平行的叶脉。再向里看，叶肉细胞和维管束鞘细胞分工完成 C₄ 光合作用。到第三站就能看到它们怎样排列。'},
  ear: {name:'果穗', detail:'果穗从叶腋长出。每一根花丝都与一朵雌花相连，受精后子房发育成一粒玉米。模型剥开了部分苞叶，方便观察籽粒。'},
  stem: {name:'茎', detail:'叶片着生的位置叫节，相邻两节之间叫节间。茎支撑叶片和果穗，里面的维管束负责运输水、无机盐和有机物。'},
  sheath: {name:'叶鞘', detail:'顺着叶片往下找，包住茎的部分就是叶鞘。叶鞘和向外展开的叶片属于同一片叶。'},
  roots: {name:'支持根', detail:'茎基部的节上长出一圈斜向下的根，帮助植株站稳。模型只画出地面附近的部分。'},
} as const;
export type MaizePart = keyof typeof maizeParts;

export interface JourneyStop {
  id: 'maize' | 'leaf' | 'tissue' | 'cell' | 'chloroplast' | 'granum' | 'molecule';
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
  title: '从一株玉米，推近到一台旋转的分子机器',
  lede:
    '滚动就是推进显微镜的细准焦螺旋：每一站的推进距离由实际尺度决定。右上角始终显示当前尺度；随时可以切换到自由探索，自己拖动深度。',
  hero: {
    kicker: '标本图集 · 实时 3D',
    lead:
      '从上方切开这枚植物细胞，整个隐藏的“车间”就露出来了：坚硬的细胞壁、薄薄的质膜，以及把其他一切都挤到边缘薄层里的巨大液泡。环绕它、放大它，在观察的同时看细胞继续运转。',
    stats: [
      { label: '整细胞', value: '≈ 40 微米' },
      { label: '液泡占比', value: '细胞体积的大部分' },
      { label: '结构', value: '22 组可探索' },
    ],
    start: '开始旅程',
    heading: ['走进', '植物细胞'],
    edition: '宇宙版',
    guide: '从一株玉米到旋转的 ATP 合酶，跨越八个数量级，探索植物细胞里的微观世界。',
    prompt: '滚动推进 · 拖拽旋转',
    swipe: '上滑到下一站',
    annotation: '简化教学模型',
    stops: ['玉米植株','叶片','叶肉组织','植物细胞','叶绿体','类囊体基粒','ATP 合酶'],
    units: ['2 m','5 cm','1 mm','40 μm','5 μm','0.3 μm','10 nm'],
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
    '尺度取典型值，标尺按焦平面换算。细胞壁、膜和微小结构经放大，分子距离与转速为示意。植株站取玉米，细胞与分子站展示通用模型。',

  stops: [
    {
      id: 'maize', title: '一株玉米', scale: '米', sizeDisplay: '≈ 2 米',
      sizeNm: 2e9, viewNm: 2.4e9,
      caption: '一株玉米能长到两米左右。顺着茎向上看，狭长的叶片沿茎交替伸出。我们选取一段叶片，看看阳光怎样变成种子里储存的能量。',
      exam: ['绿色叶片是主要的光合器官', '顶端分枝的是雄穗，结籽的果穗长在叶腋。模型局部剥开苞叶，露出成排的籽粒。', '果穗和籽粒为观察方便放大，株高随品种而异'],
      to: {label:'对照尺度',href:'/scale'}
    },
    {
      id: 'leaf',
      title: '叶片',
      scale: '厘米',
      sizeDisplay: '≈ 5 厘米',
      sizeNm: 5e7,
      viewNm: 6e7,
      caption:
        '这里取一段约五厘米的叶片。叶片由表皮、叶肉和叶脉组成：上下表皮像透明的皮肤，中间夹着进行光合作用的叶肉，叶脉里的导管把水送进来、筛管把糖送出去。',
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
        '横切玉米叶，维管束鞘细胞围着叶脉，外面是叶肉细胞。两类细胞分工完成 C₄ 光合作用。下站用通用的成熟叶肉细胞模型放大内部细节。',
      exam: [
        '对照许多双子叶植物，栅栏组织细胞含叶绿体多，光合作用旺盛',
        '这类叶片的海绵组织排列疏松，利于气体交换',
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
        '一个基粒可由十几个类囊体叠成。每个类囊体都是一个扁平的膜囊：膜上嵌着捕光的色素和传递电子的蛋白，腔里积累着 H⁺。',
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
        '这里的 10 纳米表示合酶头部的尺寸量级。光系统Ⅱ 裂解水放出 O₂，电子沿着膜上的传递链跑到光系统Ⅰ，生成 NADPH；H⁺ 穿过 ATP 合酶，驱动它旋转合成 ATP。',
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

/** 分镜间对标本的特征尺寸作对数插值，独立于焦平面的可视范围。 */
export function specimenNm(d:number):number {
  const stops=journey.stops;
  const index=stops.findIndex(stop=>stopDepth(stop)>=d);
  if(index===0 || index===-1){
    const edge=index===0?stops[0]:stops[stops.length-1];
    return edge.sizeNm*10**(stopDepth(edge)-d);
  }
  const a=stops[index-1],b=stops[index];
  const u=(d-stopDepth(a))/(stopDepth(b)-stopDepth(a));
  return a.sizeNm*(b.sizeNm/a.sizeNm)**u;
}
