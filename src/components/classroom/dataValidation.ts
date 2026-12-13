import type { ExportBundle } from '../../store';

const DATA_KEYS = ['pca-app', 'pca-quiz', 'pca-lab'];
const MAX_FILE_SIZE = 2 * 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateBackupFile(name: string, size: number): void {
  if (!name.toLocaleLowerCase().endsWith('.json')) {
    throw new Error('请选择扩展名为 .json 的备份文件。');
  }
  if (size === 0) throw new Error('文件为空，没有可导入的数据。');
  if (size > MAX_FILE_SIZE) {
    throw new Error('文件超过 2 MB，不是有效的学习数据备份。');
  }
}

/** 在任何 localStorage 写入之前完成整包校验，避免半包导入。 */
export function validateBundle(value: unknown): ExportBundle {
  if (!isRecord(value)) throw new Error('JSON 顶层必须是对象。');
  if (value.app !== 'plant-cell-atlas') {
    throw new Error('这不是细胞世界树的学习数据备份。');
  }
  if (value.version !== 1) {
    throw new Error('备份版本不受支持，请使用版本 1 的 JSON 文件。');
  }
  if (!isRecord(value.data)) throw new Error('备份缺少有效的 data 数据区。');

  for (const [key, partition] of Object.entries(value.data)) {
    if (!DATA_KEYS.includes(key)) {
      throw new Error(`备份包含无法识别的数据分区：${key}。`);
    }
    if (!isRecord(partition)) throw new Error(`数据分区 ${key} 的格式不正确。`);
    if ('state' in partition && !isRecord(partition.state)) {
      throw new Error(`数据分区 ${key} 缺少有效的 state 对象。`);
    }
  }
  return { app: 'plant-cell-atlas', version: 1, data: value.data };
}