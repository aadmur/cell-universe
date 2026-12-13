import type { ProcessMeta, ProcessStep } from '../types';

export const streamingMeta: ProcessMeta = {
  id: 'streaming',
  title: '细胞质环流显微镜',
  short: '细胞质环流',
  kicker: '宇宙三 · 生命过程剧场',
  lede:
    '把黑藻叶片放到显微镜下：叶绿体随着细胞质绕着液泡流动。调节放大倍数和光照，观察环流的速度与方向。',
  soundscape: 'flow',
  controls: '放大倍数 · 光照强度',
  simplify: '环流速度被放慢到肉眼可见；真实环流每秒只移动几微米。',
};

export const streamingSteps: ProcessStep[] = [
  {
    id: 'mount',
    number: '1',
    title: '观察黑藻叶片',
    where: '显微镜 · 低倍镜',
    summary:
      '把黑藻叶片放在载玻片上，加清水盖片，在显微镜下观察。先用低倍镜找到叶片边缘的细胞，再换高倍镜。',
    watch: '看视野里一排排长方形细胞，每个细胞里都有绿色的叶绿体。',
    exam: [
      '显微镜观察时先低倍镜找到目标，再换高倍镜',
      '黑藻叶片薄而透明，细胞排列清晰，适合观察细胞质环流',
    ],
  },
  {
    id: 'track',
    number: '2',
    title: '细胞质环流的轨迹',
    where: '细胞质',
    summary:
      '叶绿体随细胞质绕液泡流动，在黑藻细胞里常沿细胞周边流动。流向受细胞形态和光照方向影响。',
    watch: '看叶绿体沿着细胞壁内侧缓缓移动，绕液泡一圈。',
    exam: [
      '细胞质环流是活细胞的特征',
      '叶绿体随细胞质流动，可以更充分地接受光照',
      '环流由细胞骨架和马达蛋白驱动，需要能量',
    ],
  },
  {
    id: 'light',
    number: '3',
    title: '光照与温度的影响',
    where: '细胞质',
    summary:
      '适当提高光照和温度，环流加快；低温或缺氧时环流变慢甚至停止。',
    watch: '调高光照，看叶绿体移动得更快。',
    exam: [
      '光照增强，环流加快',
      '温度过低或过高，酶的活性降低，环流减慢',
      '可用黑藻观察细胞质环流，标志物是叶绿体',
    ],
  },
];
