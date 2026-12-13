/** 共享数据类型：所有章节文案、题库、词汇表、比例数据都遵守这里的结构。 */

export interface ScaleMetric {
  label: string;
  display: string;
  /** 尺寸（纳米），用于在对数标尺上定位。 */
  nm: number;
}

// ------------------------------------------------------------------ 图谱

export type FunctionTag = '能量' | '合成' | '运输' | '支撑' | '遗传' | '代谢' | '储存';

export type StructureId =
  | 'overview'
  | 'wall'
  | 'membrane'
  | 'vacuole'
  | 'chloroplast'
  | 'nucleus'
  | 'roughER'
  | 'smoothER'
  | 'golgi'
  | 'mitochondria'
  | 'nucleolus'
  | 'aquaporin'
  | 'peroxisome'
  | 'oleosome'
  | 'plastids'
  | 'actin'
  | 'proteasome'
  | 'vesicles'
  | 'cellPlate'
  | 'pit'
  | 'polysome'
  | 'cytosol';

export type Tint = 'coral' | 'mint' | 'butter' | 'leaf' | 'lavender';

/** 野外指南卡上的实时微动画类型。 */
export type MicroAnimKind =
  | 'breathe'
  | 'gate'
  | 'flow'
  | 'flicker'
  | 'spin'
  | 'stack'
  | 'ring'
  | 'divide'
  | 'drift'
  | 'trio';

export interface Structure {
  id: StructureId;
  index: string;
  name: string;
  short: string;
  en: string;
  /** 通俗说明。 */
  summary: string;
  /** 实时微动画的观察提示。 */
  watch: string;
  micro: { kind: MicroAnimKind; tint: Tint };
  size: ScaleMetric;
  also: ScaleMetric[];
  functions: FunctionTag[];
  /** 高考考点标签（短语）。 */
  tags: string[];
  /** 考点说明（完整句子）。 */
  exam: string[];
  /** “进入特写”入口：stage 表示在本舞台推近，其余为站内路由。 */
  closeup: { label: string; to: string };
  /** 简化说明：模型为了看清而做的夸张。 */
  simplify: string;
}

// ------------------------------------------------------------- 生命过程

export interface ProcessStep {
  id: string;
  number: string;
  title: string;
  where: string;
  summary: string;
  watch: string;
  exam: string[];
}

export interface ProcessMeta {
  id: string;
  title: string;
  short: string;
  kicker: string;
  lede: string;
  /** 过程专属音景。 */
  soundscape: 'light' | 'pulse' | 'flow' | 'spin' | 'water';
  /** 交互控件说明（滑块等）。 */
  controls?: string;
  simplify: string;
  /** 接入的剧场或舞台。 */
  theater?: { label: string; to: string };
}

// ---------------------------------------------------------------- 实验室

export interface LabStep {
  id: string;
  title: string;
  detail: string;
  /** 这一步做错时的后果演示文案。 */
  mistake: string;
}

export interface LabMeta {
  id: string;
  title: string;
  short: string;
  kicker: string;
  purpose: string;
  materials: string[];
  steps: LabStep[];
  result: string;
  exam: string[];
  simplify: string;
}

// ------------------------------------------------------------------ 题库

export type QuizTopic = 'photosynthesis' | 'respiration' | 'integrated';
export type QuizType = 'single' | 'multiple' | 'judge' | 'curve';
export type Difficulty = 1 | 2 | 3;
export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface CurvePoint {
  x: number;
  y: number;
}

export interface CurveSeries {
  label: string;
  color: Tint | 'ink';
  points: CurvePoint[];
  dashed?: boolean;
}

export interface ChartMarker {
  x: number;
  y: number;
  label: string;
}

/** 程序化 SVG 图表：曲线题配图。 */
export interface ChartSpec {
  kind: 'curve' | 'bar';
  caption: string;
  xLabel: string;
  yLabel: string;
  xDomain: [number, number];
  yDomain: [number, number];
  xTicks: number[];
  yTicks: number[];
  series: CurveSeries[];
  markers?: ChartMarker[];
  /** 柱状图的分类与数值。 */
  bars?: Array<{ label: string; value: number; color: Tint | 'ink'; note?: string }>;
}

export interface QuizQuestion {
  id: string;
  topic: QuizTopic;
  type: QuizType;
  difficulty: Difficulty;
  stem: string;
  /** 判断题固定为 A 正确 / B 错误。 */
  options: Array<{ key: OptionKey; text: string }>;
  answer: OptionKey[];
  /** 通俗解析。 */
  explain: string;
  /** 考点标签。 */
  points: string[];
  chart?: ChartSpec;
  /** 资料名（只写资料名，不写年份）。 */
  source?: string;
  /** 薄弱考点推荐跳转。 */
  link?: { label: string; to: string };
}

// ---------------------------------------------------------------- 词汇表

export interface GlossaryTerm {
  id: string;
  zh: string;
  en: string;
  explain: string;
  /** 首次出现的场景路由。 */
  to: string;
}

// ---------------------------------------------------------------- 尺度宇宙

export interface ScaleItem {
  id: string;
  name: string;
  en: string;
  display: string;
  nm: number;
  kind: '分子' | '亚细胞结构' | '细胞器' | '细胞' | '组织' | '器官' | '病毒';
  note: string;
}
