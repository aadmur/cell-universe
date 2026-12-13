/** 宇宙一 · 动植物细胞对照。 */

export interface CompareRow {
  id: string;
  name: string;
  plant: string;
  animal: string;
  /** true 表示这是动植物细胞的差异结构。 */
  differs: boolean;
  /** 差异结构在 3D 舞台中对应的结构 id（用于高亮）。 */
  plantRef?: string;
  animalRef?: string;
}

export const compareRows: CompareRow[] = [
  {
    id: 'wall',
    name: '细胞壁',
    plant: '有，主要由纤维素和果胶构成',
    animal: '没有',
    differs: true,
    plantRef: 'wall',
  },
  {
    id: 'chloroplast',
    name: '叶绿体',
    plant: '有（绿色细胞），进行光合作用',
    animal: '没有',
    differs: true,
    plantRef: 'chloroplast',
  },
  {
    id: 'vacuole',
    name: '中央大液泡',
    plant: '有，占细胞体积的大部分',
    animal: '没有，只有小液泡或不明显',
    differs: true,
    plantRef: 'vacuole',
  },
  {
    id: 'centrosome',
    name: '中心体（中心粒）',
    plant: '没有（低等植物有）',
    animal: '有，与纺锤体形成有关',
    differs: true,
  },
  {
    id: 'lysosome',
    name: '溶酶体',
    plant: '没有，水解功能由液泡承担',
    animal: '有，含多种水解酶',
    differs: true,
  },
  {
    id: 'cytokinesis',
    name: '胞质分裂方式',
    plant: '在赤道板位置形成细胞板',
    animal: '细胞膜从中部向内凹陷缢裂',
    differs: true,
  },
  {
    id: 'storage',
    name: '主要储存物质',
    plant: '淀粉',
    animal: '糖原',
    differs: true,
  },
  {
    id: 'shape',
    name: '形态',
    plant: '较固定，常为带圆角的多面体',
    animal: '形态多样，较柔软',
    differs: true,
  },
  {
    id: 'membrane',
    name: '细胞膜',
    plant: '有',
    animal: '有',
    differs: false,
    plantRef: 'membrane',
  },
  {
    id: 'nucleus',
    name: '细胞核',
    plant: '有',
    animal: '有',
    differs: false,
    plantRef: 'nucleus',
  },
  {
    id: 'mitochondria',
    name: '线粒体',
    plant: '有',
    animal: '有',
    differs: false,
    plantRef: 'mitochondria',
  },
  {
    id: 'endomembrane',
    name: '内质网、高尔基体、核糖体',
    plant: '有',
    animal: '有',
    differs: false,
    plantRef: 'roughER',
  },
  {
    id: 'cytoskeleton',
    name: '细胞骨架',
    plant: '有',
    animal: '有',
    differs: false,
    plantRef: 'actin',
  },
];

export const comparePage = {
  kicker: '宇宙一 · 动植物细胞对照',
  title: '同一个细胞，两种设计',
  lede:
    '动植物细胞都是真核细胞，共享细胞膜、细胞核、线粒体和内质网。差异集中在细胞壁、叶绿体、大液泡、中心体和溶酶体上。切换到对照模式，差异结构会自动高亮。',
  plant: '植物细胞',
  animal: '动物细胞',
  mode: '对照模式',
  sideBySide: '并排',
  overlay: '叠加',
  highlight: '差异结构',
  table: '对照表',
  note: '植物侧不出现溶酶体与中心粒；动物侧不出现细胞壁、叶绿体与大液泡。',
};
