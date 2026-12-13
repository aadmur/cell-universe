export { useAppStore, detectQuality, resolvedQuality, isReducedMotion, systemReducedMotion } from './useAppStore';
export type { Theme, Quality, QualitySetting } from './useAppStore';
export { useQuizStore, dueWrongEntries, REVIEW_INTERVALS } from './useQuizStore';
export type { AnswerRecord, WrongEntry, QuizMode } from './useQuizStore';
export { useLabStore } from './useLabStore';
export type {
  PigmentLabState,
  PhotosynthesisLabState,
  PlasmolysisLabState,
  MitosisLabState,
} from './useLabStore';

const KEYS = ['pca-app', 'pca-quiz', 'pca-lab'] as const;

export interface ExportBundle {
  app: string;
  version: 1;
  data: Record<string, unknown>;
}

/** 把错题本、进度和实验参数汇总成可导出的 JSON。 */
export function collectData(): ExportBundle {
  const data: Record<string, unknown> = {};
  for (const key of KEYS) {
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      data[key] = JSON.parse(raw);
    } catch {
      // 损坏的条目直接跳过，不影响其余数据导出。
    }
  }
  return { app: 'plant-cell-atlas', version: 1, data };
}

export function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 导入学习数据；成功后需要刷新页面让各个 store 重新读取。 */
export function importData(bundle: ExportBundle): boolean {
  if (!bundle || bundle.app !== 'plant-cell-atlas' || typeof bundle.data !== 'object') return false;
  for (const key of KEYS) {
    const value = (bundle.data as Record<string, unknown>)[key];
    if (value === undefined) continue;
    localStorage.setItem(key, JSON.stringify(value));
  }
  return true;
}

export function clearData(): void {
  for (const key of KEYS) localStorage.removeItem(key);
}
