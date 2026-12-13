import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Download,
  FileJson,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { site } from '../../content/site';
import { clearData, collectData, downloadJson, importData } from '../../store';
import { validateBackupFile, validateBundle } from './dataValidation';

type Feedback = { kind: 'success' | 'error' | 'info'; text: string } | null;

const actionButton =
  'riso-pill ink-press inline-flex min-h-[52px] items-center justify-center ' +
  'gap-2 px-4 py-3 text-sm font-bold';

export function DataManager() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [importing, setImporting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const exportLearningData = () => {
    try {
      downloadJson('plant-cell-atlas-learning.json', collectData());
      setFeedback({
        kind: 'success',
        text: '学习数据已导出为 JSON 文件，可用于备份或换机。',
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: '导出失败：浏览器无法读取本地数据或创建下载文件。',
      });
    }
  };

  const readImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setImporting(true);
    setConfirmClear(false);
    setFeedback({ kind: 'info', text: `正在校验 ${file.name}…` });
    try {
      validateBackupFile(file.name, file.size);
      let parsed: unknown;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        throw new Error('文件不是有效的 JSON，请检查内容是否完整。');
      }
      const bundle = validateBundle(parsed);
      if (!importData(bundle)) throw new Error('数据校验未通过，未写入任何内容。');

      setFeedback({
        kind: 'success',
        text:
          `导入成功：已恢复 ${Object.keys(bundle.data).length} 个数据分区，` +
          '页面即将刷新以应用数据。',
      });
      window.setTimeout(() => window.location.reload(), 800);
    } catch (error) {
      setFeedback({
        kind: 'error',
        text:
          `导入失败：${error instanceof Error ? error.message : '无法读取这个文件。'} ` +
          '校验未通过的文件不会修改现有数据。',
      });
    } finally {
      setImporting(false);
      input.value = '';
    }
  };

  const clearLearningData = () => {
    try {
      clearData();
      setConfirmClear(false);
      setFeedback({ kind: 'success', text: '本地学习数据已清除，页面即将刷新。' });
      window.setTimeout(() => window.location.reload(), 500);
    } catch {
      setFeedback({
        kind: 'error',
        text: '清除失败：浏览器未允许修改本地存储，请检查隐私设置后重试。',
      });
    }
  };

  return (
    <section aria-labelledby="data-manager-title" className="riso-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">
            本地学习档案
          </p>
          <h3 id="data-manager-title" className="mt-1 font-display text-2xl font-bold">
            备份、恢复与清除
          </h3>
        </div>
        <FileJson className="h-7 w-7 text-leaf" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink/75">
        汇总学习路径、访问记录、答题与错题、实验参数。数据只保存在当前浏览器，导出文件不含账号信息。
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={exportLearningData}
          className={`${actionButton} bg-butter on-accent`}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {site.ui.exportData}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={importing}
          className={`${actionButton} bg-card`}
        >
          {importing ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-4 w-4" aria-hidden="true" />
          )}
          {importing ? '正在校验' : site.ui.importData}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          onChange={(event) => void readImportFile(event)}
          className="sr-only"
          tabIndex={-1}
          aria-label="选择学习数据 JSON 文件"
        />
      </div>

      <div className="mt-5 rounded-xl border-2 border-dashed border-coral/70 bg-coral/5 p-4">
        <div className="flex items-start gap-3">
          <Trash2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h4 className="font-display text-lg font-bold">危险操作</h4>
            <p className="mt-1 text-xs leading-relaxed text-ink/75">
              清空会删除当前浏览器中的路径进度、答题记录和实验数据，无法撤销。建议先导出备份。
            </p>
          </div>
        </div>
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => {
              setConfirmClear(true);
              setFeedback({
                kind: 'info',
                text: '清空尚未执行，请阅读提示并再次确认。',
              });
            }}
            aria-expanded={false}
            aria-controls="clear-data-confirmation"
            className={
              'riso-pill ink-press mt-4 inline-flex min-h-[44px] items-center ' +
              'gap-2 bg-card px-4 py-2 text-sm font-semibold'
            }
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {site.ui.resetData}
          </button>
        ) : (
          <div
            id="clear-data-confirmation"
            className="mt-4 rounded-lg border-2 border-ink bg-card p-4"
            role="alert"
          >
            <p className="flex items-start gap-2 text-sm font-bold">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              确认永久清空全部本地学习数据吗？
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={clearLearningData}
                className="riso-pill ink-press min-h-[44px] bg-coral px-4 py-2 text-sm font-bold on-accent"
              >
                确认清空，不再保留
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  setFeedback(null);
                }}
                className="riso-pill ink-press min-h-[44px] bg-card px-4 py-2 text-sm font-semibold"
              >
                取消，保留数据
              </button>
            </div>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-lg border-2 p-3 text-sm leading-relaxed ${
            feedback.kind === 'error'
              ? 'border-coral bg-coral/10'
              : feedback.kind === 'success'
                ? 'border-leaf bg-mint/15'
                : 'border-ink/25 bg-paper'
          }`}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {feedback.kind === 'success' ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </section>
  );
}