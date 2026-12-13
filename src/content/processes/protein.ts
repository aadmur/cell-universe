import type { ProcessMeta, ProcessStep } from '../types';

export type ProteinRoute = 'secretory' | 'membrane' | 'vacuolar';

export const proteinMeta: ProcessMeta = {
  id: 'protein',
  title: '跟随一个蛋白质：从 DNA 到细胞壁',
  short: '蛋白质路径',
  kicker: '宇宙三 · 生命过程剧场',
  lede:
    '细胞是一座永不停工的工厂。按下播放，跟着一个发光的货物珠走完真实的生物学路线：从细胞核里的一个基因，到细胞壁上的一个位置。分拣站高尔基体决定它的去向——分泌、留在膜上，还是进入液泡。',
  soundscape: 'flow',
  controls: '三条分拣路线：分泌蛋白 / 膜蛋白 / 液泡驻留蛋白',
  simplify: '只画出一条信使 RNA 和一个货物蛋白；真实细胞里同时有成千上万个核糖体在工作。',
};

export const proteinSteps: ProcessStep[] = [
  {
    id: 'transcription',
    number: '1',
    title: '核内 DNA 转录',
    where: '细胞核',
    summary:
      '细胞开始读取基因。酶把一小段 DNA 解开，合成一份信使 RNA 拷贝；染色质环在一旁缓慢移动，拷贝则漂向核孔。',
    watch: '看货物珠离开染色质，游向一个核孔。',
    exam: ['转录以 DNA 的一条链为模板合成信使 RNA', '转录的场所是细胞核'],
  },
  {
    id: 'ribosome',
    number: '2',
    title: '粗面内质网上的核糖体折叠',
    where: '粗面内质网',
    summary:
      '粗面内质网上的核糖体读取信息，把氨基酸串成一条链。新生蛋白质在内质网腔内折叠，分子伴侣从旁协助。',
    watch: '看核糖体珠子沿着内质网片层串起不断变长的肽链。',
    exam: [
      '粗面内质网上的核糖体合成分泌蛋白',
      '内质网是蛋白质合成和加工的车间',
    ],
  },
  {
    id: 'copii',
    number: '3',
    title: 'COPII 囊泡转运',
    where: '运输囊泡',
    summary:
      '折叠好的蛋白质被装进一个叫 COPII 的小膜泡。它从内质网出芽，驶向高尔基体——细胞的“发货部门”。',
    watch: '看货物跳进出芽的囊泡，离开内质网。',
    exam: ['囊泡运输需要膜的流动性并消耗能量', '内质网与高尔基体之间通过囊泡运输物质'],
  },
  {
    id: 'golgi',
    number: '4',
    title: '高尔基体加糖基与分拣',
    where: '高尔基体堆叠',
    summary:
      '高尔基体堆叠给蛋白质加上糖基标签、进行修饰并分拣。每一层扁囊都是一个不同的加工站，成品从反面离开。',
    watch: '看货物珠穿过整个堆叠，同时囊泡从另一侧出芽。',
    exam: [
      '高尔基体对来自内质网的蛋白质进行加工、分类和包装',
      '高尔基体是细胞内蛋白质运输的发送站',
    ],
  },
  {
    id: 'exocytosis',
    number: '5',
    title: '质膜外排，进入细胞壁',
    where: '质膜 → 细胞壁',
    summary:
      '分泌囊泡与质膜融合，把蛋白质释放到细胞外，并被装配进细胞壁。几秒钟内，膜重新闭合。',
    watch: '看囊泡融合、打开，把货物送进细胞壁。',
    exam: ['分泌蛋白通过胞吐排出细胞', '囊泡膜与质膜融合后成为质膜的一部分'],
  },
];

/** 第 5 步在三条分拣路线上的不同结局。 */
export const proteinRouteEnds: Record<ProteinRoute, ProcessStep> = {
  secretory: proteinSteps[4],
  membrane: {
    id: 'membrane-insertion',
    number: '5',
    title: '囊泡与质膜融合，蛋白留在膜上',
    where: '质膜',
    summary:
      '膜蛋白的分拣信号让它留在囊泡膜上。囊泡与质膜融合后，囊泡膜变成质膜的一部分，蛋白质就嵌在质膜里，成为通道、载体或受体。',
    watch: '看囊泡与质膜融合，货物珠嵌进膜里，不再释放到细胞外。',
    exam: [
      '膜蛋白由内质网和高尔基体加工后，经囊泡运输到质膜',
      '囊泡膜与质膜融合，蛋白质成为质膜的组成部分',
    ],
  },
  vacuolar: {
    id: 'vacuolar-targeting',
    number: '5',
    title: '囊泡与液泡膜融合，蛋白进入液泡',
    where: '液泡膜 → 液泡',
    summary:
      '液泡驻留蛋白带着分拣信号，被高尔基体反面出芽的囊泡送往液泡。囊泡与液泡膜融合，蛋白质进入液泡腔，成为水解酶或储存蛋白。',
    watch: '看囊泡离开高尔基体后转向液泡，与液泡膜融合。',
    exam: [
      '液泡内的水解酶由内质网和高尔基体加工后经囊泡运入液泡',
      '囊泡与液泡膜融合，蛋白质进入液泡腔',
    ],
  },
};

export const proteinRoutes: Array<{ id: ProteinRoute; label: string; hint: string }> = [
  { id: 'secretory', label: '分泌蛋白', hint: '释放到细胞外，参与细胞壁的构建' },
  { id: 'membrane', label: '膜蛋白', hint: '嵌在质膜上，成为通道、载体或受体' },
  { id: 'vacuolar', label: '液泡驻留蛋白', hint: '进入液泡，成为水解酶或储存蛋白' },
];
