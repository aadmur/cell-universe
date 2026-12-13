import type { ProcessMeta, ProcessStep } from '../types';

export const plasmolysisMeta: ProcessMeta = {
  id: 'plasmolysis',
  title: '质壁分离与复原',
  short: '质壁分离',
  kicker: '宇宙三 · 生命过程剧场',
  lede:
    '拖动外界溶液浓度滑块，实时观看原生质层收缩与复原。右下角的膨压曲线会告诉你细胞此刻有多“胀”。',
  soundscape: 'water',
  controls: '外界溶液浓度滑块 · 实时膨压曲线',
  simplify: '细胞壁与原生质层的厚度被放大；真实细胞里两者贴得很紧。',
};

export const plasmolysisSteps: ProcessStep[] = [
  {
    id: 'turgid',
    number: '1',
    title: '正常细胞：膨压饱满',
    where: '清水或低渗溶液',
    summary:
      '外界溶液浓度低于细胞液浓度，水进入细胞，液泡充盈，原生质层紧贴细胞壁，膨压最大。',
    watch: '看液泡鼓胀，原生质层紧贴细胞壁。',
    exam: [
      '成熟植物细胞的原生质层相当于一层半透膜',
      '细胞液浓度大于外界溶液浓度时，细胞吸水',
    ],
  },
  {
    id: 'plasmolysis',
    number: '2',
    title: '质壁分离',
    where: '高渗溶液',
    summary:
      '外界溶液浓度升高，水流出细胞，原生质层与细胞壁逐渐分离，液泡变小、颜色变深。原生质层与细胞壁之间的空隙充满外界溶液。',
    watch: '看原生质层从细胞壁上脱开，向内收缩成圆形。',
    exam: [
      '质壁分离的条件：活的成熟植物细胞、外界溶液浓度大于细胞液浓度',
      '质壁分离过程中液泡体积变小、颜色加深',
      '原生质层与细胞壁之间的空隙充满外界溶液',
    ],
  },
  {
    id: 'recovery',
    number: '3',
    title: '质壁分离复原',
    where: '清水',
    summary:
      '换成清水后，水重新进入细胞，原生质层恢复原状。能复原，说明细胞是活的。',
    watch: '看原生质层重新贴回细胞壁，液泡恢复大小。',
    exam: [
      '质壁分离复原说明细胞是活的',
      '质壁分离复原后液泡体积恢复、颜色变浅',
      '外界溶液浓度过高时，细胞失水过多会死亡，无法复原',
    ],
  },
];
