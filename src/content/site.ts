import {processes} from './processes';
import {labs} from './labs';
/** 全站信息：品牌、章节导航、页脚、每章 SEO。 */

export interface Chapter {
  id: string;
  label: string;
  short: string;
  to: string;
  desc: string;
  /** 该章的宇宙编号。 */
  universe: string;
}

export const site = {
  brand: '细胞世界树',
  title: '走进植物细胞 · 宇宙版',
  subtitle: '从一片叶子到旋转的 ATP 合酶：一条连续缩放的微观世界长镜头。',
  courseTag: 'BIO-102 · 微观剧场',

  chapters: [
    {
      id: 'journey',
      label: '十的次方之旅',
      short: '缩放之旅',
      to: '/',
      universe: '主线',
      desc: '玉米 → 叶片 → 叶肉 → 细胞 → 叶绿体 → 基粒 → 分子机器，跨越约八个数量级的连续缩放。',
    },
    {
      id: 'atlas',
      label: '细胞全景图谱',
      short: '细胞图谱',
      to: '/atlas',
      universe: '宇宙一',
      desc: '二十二组结构的野外指南卡、动植物细胞对照与尺度宇宙。',
    },
    {
      id: 'theater',
      label: '双细胞器剧场',
      short: '细胞器剧场',
      to: '/theater/chloroplast',
      universe: '宇宙二',
      desc: '叶绿体与线粒体的剖切舞台，镜头可以穿入膜内看分子机器。',
    },
    {
      id: 'processes',
      label: '生命过程剧场',
      short: '生命过程',
      to: '/processes/photosynthesis',
      universe: '宇宙三',
      desc: '八条动态过程：光合、呼吸、蛋白质分拣、分裂、水分、质壁分离、光呼吸、环流。',
    },
    {
      id: 'lab',
      label: '虚拟实验室',
      short: '实验室',
      to: '/lab/pigment',
      universe: '宇宙四',
      desc: '四个可以犯错的实验：色素提取分离、光合强度、质壁分离、观察有丝分裂。',
    },
    {
      id: 'exam',
      label: '考试实战',
      short: '题库',
      to: '/exam',
      universe: '宇宙五',
      desc: '六十多道题的题库、快测、限时挑战、专项刷题与错题本。',
    },
    {
      id: 'classroom',
      label: '教室与工具',
      short: '教室工具',
      to: '/classroom',
      universe: '宇宙六',
      desc: '教师投影模式、词汇表、学习路径与数据导出。',
    },
  ] as Chapter[],

  footer: {
    disclaimer:
      '本站是简化教学模型：比例尺上的数值来自教科书，模型中的大小、距离与速度为了看清而放大或放慢。所有简化都在对应位置标注。',
    credit: '© 细胞世界树 · 全部三维资产与图表均为本项目程序化生成',
    accuracy: '科学准确性承诺',
    accuracyItems: [
      '高等植物细胞不出现溶酶体与中心粒。',
      '液泡占据细胞体积的大部分，细胞为带圆角的棱柱体。',
      'NADH 与 NADPH 严格区分；植物胞质分裂通过细胞板完成。',
    ],
    backTop: '回到顶部',
  },

  ui: {
    menu: '打开章节菜单',
    close: '关闭',
    theme: '主题',
    themeRiso: '孔版纸感',
    themeTheater: '微观剧场',
    sound: '声音',
    soundOn: '声音开',
    soundOff: '声音关',
    quality: '画质',
    qualityAuto: '自动',
    qualityCinema: '影院',
    qualityBalanced: '均衡',
    qualityEco: '省电',
    motion: '动画',
    motionOn: '动画开',
    motionOff: '动画关',
    teacher: '投影模式',
    search: '搜索（Ctrl+K）',
    home: '首页',
    breadcrumb: '面包屑',
    toc: '本页目录',
    loading: '正在加载这一章…',
    noWebgl: '当前设备无法启用 WebGL，已切换为程序化静态剖面图与文字版说明。',
    textEquivalent: '文字版说明',
    poster: '导出海报',
    exportData: '导出学习数据',
    importData: '导入学习数据',
    resetData: '清空学习数据',
    freeExplore: '自由探索',
    scrollDrive: '滚动推进',
    skipIntro: '跳过入场',
    replayIntro: '重播入场',
    playIntro: '播放入场镜头',
    keyboardHint: '方向键环绕 · +/− 缩放 · Esc 重置',
  },
};

export interface SeoMeta {
  title: string;
  description: string;
}

const base = site.title;

/** 每章独立的 title / description，用于文档头与 OG / Twitter Card。 */
export const seo: Record<string, SeoMeta> = {
  ...Object.fromEntries(processes.map(({meta})=>['/processes/'+meta.id,{title:meta.title+'｜'+base,description:meta.lede}])),
  ...Object.fromEntries(labs.map(lab=>['/lab/'+lab.id,{title:lab.title+'｜'+base,description:lab.purpose}])),
  '/': {
    title: `${base}｜从叶片到分子的十的次方之旅`,
    description:
      '一条连续缩放的长镜头：从米级的玉米植株经叶片一路推近到 10 纳米级的光系统与 ATP 合酶，沿途经过叶肉组织、单个植物细胞、叶绿体与类囊体基粒。',
  },
  '/atlas': {
    title: `细胞全景图谱｜${base}`,
    description:
      '二十二组细胞结构的野外指南卡：通俗说明、实时微动画、对数比例尺与高考考点标签，支持搜索、按功能筛选与动植物细胞对照。',
  },
  '/scale': {
    title: `尺度宇宙｜${base}`,
    description:
      '从纳米到厘米的交互式对数标尺：病毒、核糖体、膜厚、细胞器、细胞与组织依次点亮，全部使用真实的教科书数值。',
  },
  '/theater/chloroplast': {
    title: `叶绿体剧场｜${base}`,
    description:
      '叶绿体剖切舞台：双层膜、基质、基粒与基质片层、环状 DNA 与淀粉粒；镜头可穿入类囊体膜，观看光系统间的电子传递与 ATP 合酶的旋转。',
  },
  '/theater/mitochondrion': {
    title: `线粒体剧场｜${base}`,
    description:
      '线粒体剖切舞台：外膜、内膜与嵴、基质、环状 DNA；三阶段呼吸全流程与内膜上的电子传递链、ATP 合酶旋转。',
  },
  '/processes': {
    title: `生命过程剧场｜${base}`,
    description:
      '八条动态生命过程：光合作用、有氧呼吸与发酵、蛋白质分拣、有丝分裂、水分运输、质壁分离、光呼吸与细胞质环流。',
  },
  '/lab': {
    title: `虚拟实验室｜${base}`,
    description:
      '四个可以犯错的虚拟实验：色素提取与分离、探究光合强度、质壁分离、观察有丝分裂，可生成可打印的实验报告。',
  },
  '/exam': {
    title: `考试实战题库｜${base}`,
    description:
      '覆盖光合作用、呼吸作用与综合三大考点的题库：随堂快测、限时挑战、考点专项、错题本与学习数据面板。',
  },
  '/classroom': {
    title: `教室与工具｜${base}`,
    description:
      '教师投影模式、中英对照词汇表、三条学习路径与学习数据导出。',
  },
};

export function seoFor(pathname: string): SeoMeta {
  pathname=pathname.replace(/\/$/,'')||'/';
  if (seo[pathname]) return seo[pathname];
  const hit = Object.keys(seo)
    .filter((key) => key !== '/' && pathname.startsWith(key))
    .sort((a, b) => b.length - a.length)[0];
  return hit ? seo[hit] : seo['/'];
}
