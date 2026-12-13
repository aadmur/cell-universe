/** 宇宙六：教室与工具。 */

export interface PathStop {
  id: string;
  label: string;
  to: string;
  minutes: number;
  note: string;
}

export interface LearningPath {
  id: 'class45' | 'sprint120' | 'free';
  title: string;
  minutes: number;
  lede: string;
  stops: PathStop[];
}

export const learningPaths: LearningPath[] = [
  {
    id: 'class45',
    title: '45 分钟课堂',
    minutes: 45,
    lede: '一节课走完主线：从细胞到叶绿体，再看光合与呼吸，最后用 5 道题收尾。',
    stops: [
      { id: 'c1', label: '十的次方之旅：细胞 → 叶绿体', to: '/?stop=cell', minutes: 10, note: '先建立尺度感。' },
      { id: 'c2', label: '图谱：叶绿体、线粒体、细胞核', to: '/atlas?focus=chloroplast', minutes: 10, note: '三张指南卡，各看一遍微动画。' },
      { id: 'c3', label: '光合作用全流程', to: '/processes/photosynthesis', minutes: 10, note: '播放 7 步，重点讲光反应与暗反应的场所。' },
      { id: 'c4', label: '有氧呼吸三阶段', to: '/processes/respiration', minutes: 8, note: '对照光合，强调 NADH 与 NADPH 的区别。' },
      { id: 'c5', label: '随堂 5 题快测', to: '/exam?mode=quick', minutes: 7, note: '当堂反馈。' },
    ],
  },
  {
    id: 'sprint120',
    title: '考前 2 小时冲刺',
    minutes: 120,
    lede: '按考点顺序刷题，看曲线题，再清错题本。',
    stops: [
      { id: 's1', label: '光合作用专项', to: '/exam?mode=topic&topic=photosynthesis', minutes: 25, note: '先做后看解析。' },
      { id: 's2', label: '呼吸作用专项', to: '/exam?mode=topic&topic=respiration', minutes: 25, note: '注意三阶段场所。' },
      { id: 's3', label: '综合专项', to: '/exam?mode=topic&topic=integrated', minutes: 20, note: '净光合与总光合的关系。' },
      { id: 's4', label: '曲线题专项', to: '/exam?mode=curve', minutes: 15, note: '补偿点、饱和点、面积法。' },
      { id: 's5', label: '错题本复习', to: '/exam?mode=wrong', minutes: 20, note: '按间隔重复的顺序复习。' },
      { id: 's6', label: '限时挑战', to: '/exam?mode=timed', minutes: 15, note: '模拟考场节奏。' },
    ],
  },
  {
    id: 'free',
    title: '自由探索',
    minutes: 0,
    lede: '没有顺序，想看哪里就点哪里。',
    stops: [
      { id: 'f1', label: '十的次方之旅全程', to: '/', minutes: 0, note: '从叶片一路推到分子。' },
      { id: 'f2', label: '叶绿体剧场', to: '/theater/chloroplast', minutes: 0, note: '穿入类囊体膜。' },
      { id: 'f3', label: '线粒体剧场', to: '/theater/mitochondrion', minutes: 0, note: '看 ATP 合酶旋转。' },
      { id: 'f4', label: '虚拟实验室', to: '/lab/pigment', minutes: 0, note: '犯几个错试试。' },
      { id: 'f5', label: '尺度宇宙', to: '/scale', minutes: 0, note: '拖动对数标尺。' },
      { id: 'f6', label: '词汇表', to: '/classroom#glossary', minutes: 0, note: '查一个术语。' },
    ],
  },
];

export const pathById = (id: string): LearningPath =>
  learningPaths.find((p) => p.id === id) ?? learningPaths[0];

export const teacherMode = {
  title: '教师投影模式',
  lede:
    '投影模式下字号放大、对比度提高，交互控件收到角落，适合站在讲台上讲解。键盘就是遥控器。',
  keys: [
    { key: '→ / 空格', action: '下一步' },
    { key: '←', action: '上一步' },
    { key: 'F', action: '全屏' },
    { key: 'Esc', action: '退出投影模式' },
  ],
  on: '进入投影模式',
  off: '退出投影模式',
  note: '投影模式下自动关闭自动环绕与入场镜头，避免画面自己动起来。',
};

export const classroomPage = {
  kicker: '宇宙六 · 教室与工具',
  title: '教室与工具',
  lede: '给讲台上的老师和自学的你：投影模式、词汇表、学习路径，以及可以导出的学习数据。',
  paths: '学习路径',
  glossary: '词汇表',
  data: '学习数据',
  searchTerms: '搜索术语',
  progress: '进度',
  start: '开始这条路径',
  continue: '继续',
  done: '已完成',
};
