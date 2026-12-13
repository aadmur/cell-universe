import { useLayoutEffect, useRef, useState, type DependencyList, type ReactNode } from 'react';
import { cellDiagramMarkup, risoDiagramColors, theaterDiagramColors } from '../components/ui/cellDiagram';
import { site } from '../content/site';
import { useAppStore } from '../store/useAppStore';

export interface StageElements {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  labelLayer: HTMLElement;
}

export interface StageApi {
  dispose(): void;
}

/**
 * 挂载一个 3D 舞台。WebGL 不可用或上下文丢失时 failed 为 true，
 * 调用方应显示程序化静态剖面图与文字版说明。
 */
export function useStage<T extends StageApi>(
  factory: (els: StageElements) => T,
  deps: DependencyList = [],
): {
  containerRef: React.RefObject<HTMLDivElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  labelRef: React.RefObject<HTMLDivElement>;
  apiRef: React.MutableRefObject<T | null>;
  failed: boolean;
} {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<T | null>(null);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const labelLayer = labelRef.current;
    if (!container || !canvas || !labelLayer) return;
    let api: T | null = null;
    const onLost = () => setFailed(true);
    const onRestored = () => setFailed(false);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    try {
      api = factory({ canvas, container, labelLayer });
      apiRef.current = api;
      setFailed(false);
    } catch (err) {
      console.warn('3D 舞台无法初始化，已切换为静态剖面图。', err);
      setFailed(true);
    }
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      api?.dispose();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { containerRef, canvasRef, labelRef, apiRef, failed };
}

/** WebGL 不可用时的降级：程序化静态剖面图 + 说明。 */
export function StageFallback({ text }: { text: string }) {
  const theme = useAppStore((s) => s.theme);
  const colors = theme === 'theater' ? theaterDiagramColors : risoDiagramColors;
  return (
    <div className="stage-fallback absolute inset-0 z-10 flex flex-col items-center gap-2 overflow-auto bg-paper p-4 text-center" tabIndex={0}>
      <div
        className="mt-auto w-full max-w-[300px] shrink-0"
        role="img"
        aria-label="植物细胞横切面的程序化静态示意图：细胞壁、质膜、液泡、细胞核、叶绿体、线粒体、内质网与高尔基体。"
        dangerouslySetInnerHTML={{ __html: cellDiagramMarkup(colors) }}
      />
      <p className="max-w-md text-xs leading-relaxed text-ink/80">{site.ui.noWebgl}</p>
      <p className="mb-auto max-w-md text-xs leading-relaxed text-ink/80">{text}</p>
    </div>
  );
}

/** 舞台容器：画布 + 标签层 + 降级内容。 */
export function StageView({
  containerRef,
  canvasRef,
  labelRef,
  failed,
  ariaLabel,
  fallbackText,
  children,
}: {
  containerRef: React.RefObject<HTMLDivElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  labelRef: React.RefObject<HTMLDivElement>;
  failed: boolean;
  ariaLabel: string;
  fallbackText: string;
  children?: ReactNode;
}) {
  return (
    <div ref={containerRef} className="cell-stage">
      <canvas
        ref={canvasRef}
        aria-hidden={failed}
        className="cell-stage__canvas"
        tabIndex={failed?-1:0}
        role="img"
        aria-label={ariaLabel}
      />
      <div ref={labelRef} className="cell-stage__labels" hidden={failed} />
      {failed && <StageFallback text={fallbackText} />}
      {!failed && children}
    </div>
  );
}
