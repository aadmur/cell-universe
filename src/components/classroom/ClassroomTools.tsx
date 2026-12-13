import { ArrowRight, Image, Pause, Play, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { site } from '../../content/site';
import { useAppStore } from '../../store/useAppStore';

const toolButton =
  'riso-pill ink-press inline-flex min-h-[48px] items-center gap-2 px-4 py-2 ' +
  'text-sm font-bold';

/** 与课堂相关的全局偏好及已有首页海报工具入口。 */
export function ClassroomTools() {
  const motion = useAppStore((state) => state.motion);
  const setMotion = useAppStore((state) => state.setMotion);

  return (
    <aside aria-label="课堂偏好与海报工具" className="flex flex-col gap-4">
      <section className="riso-card p-5 sm:p-6">
        <p
          className={
            'flex items-center gap-2 font-mono text-[11px] font-semibold ' +
            'uppercase tracking-[0.14em] text-ink/65'
          }
        >
          <Settings2 className="h-4 w-4" aria-hidden="true" />
          全站偏好
        </p>
        <h3 className="mt-2 font-display text-2xl font-bold">全局动画</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">
          关闭后，全站过渡、入场镜头与微动画按“减少动态效果”处理；设置会保存在此浏览器。
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={motion}
          onClick={() => setMotion(!motion)}
          data-active={motion}
          className={`${toolButton} mt-4 bg-card`}
        >
          {motion ? (
            <Pause className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {motion ? site.ui.motionOn : site.ui.motionOff}
          <span className="font-mono text-[10px] font-normal opacity-70">点击切换</span>
        </button>
      </section>

      <section className="riso-card relative overflow-hidden bg-butter/20 p-5 sm:p-6">
        <div
          className={
            'absolute -right-5 -top-5 h-20 w-20 rounded-full border-2 ' +
            'border-ink/15 bg-butter/50'
          }
          aria-hidden="true"
        />
        <Image className="relative h-7 w-7" aria-hidden="true" />
        <p
          className={
            'relative mt-4 font-mono text-[11px] font-semibold uppercase ' +
            'tracking-[0.14em] text-ink/65'
          }
        >
          课后讲义
        </p>
        <h3 className="relative mt-1 font-display text-2xl font-bold">首页海报工具</h3>
        <p className="relative mt-2 text-sm leading-relaxed text-ink/75">
          首页任一站的左上控制面板都提供“{site.ui.poster}”。海报会保留场景标题、观察尺度与比例尺，适合打印或发给学生。
        </p>
        <Link
          to="/?stop=cell"
          className={`${toolButton} relative mt-4 bg-butter on-accent`}
        >
          去“单个植物细胞”导出
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </aside>
  );
}