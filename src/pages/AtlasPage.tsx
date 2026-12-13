import { useCallback, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Ruler } from 'lucide-react';
import { CellCompare } from '../components/atlas/CellCompare';
import { FieldGuide } from '../components/atlas/FieldGuide';
import { SpecimenStage } from '../components/atlas/SpecimenStage';
import { Breadcrumbs } from '../components/layout/Chrome';
import { structureById, structures } from '../content/atlas';
import type { StructureId } from '../content/types';
import { isReducedMotion } from '../store/useAppStore';
import '../components/atlas/atlas.css';

export default function AtlasPage() {
  const [params, setParams] = useSearchParams();
  const focus = params.get('focus');
  const activeId: StructureId = structures.some((item) => item.id === focus)
    ? (focus as StructureId)
    : 'overview';
  const skipUrlScroll = useRef(false);

  const scrollTo = useCallback((id: string) => {
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: isReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 40);
  }, []);

  useEffect(() => {
    if (skipUrlScroll.current) {
      skipUrlScroll.current = false;
      return;
    }
    if (!focus || !structures.some((item) => item.id === focus)) return;
    const timer = window.setTimeout(() => {
      const card = document.getElementById(`atlas-card-${focus}`);
      card?.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      card?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focus]);

  const updateFocus = useCallback(
    (id: StructureId) => {
      if (params.get('focus') === id) {
        skipUrlScroll.current = false;
        return;
      }
      skipUrlScroll.current = true;
      const next = new URLSearchParams(params);
      next.set('focus', id);
      setParams(next,{replace:true,preventScrollReset:true});
    },
    [params, setParams],
  );

  const inspect = useCallback(
    (id: StructureId) => {
      updateFocus(id);
      scrollTo('atlas-specimen');
    },
    [scrollTo, updateFocus],
  );

  const active = structureById(activeId);

  return (
    <main className="atlas-page">
      <div className="atlas-shell">
        <Breadcrumbs items={[{ label: '细胞全景图谱' }]} />

        <header className="atlas-hero" aria-labelledby="atlas-title">
          <div className="atlas-hero__registration" aria-hidden="true">
            <span>PLANTAE / CELLULA</span>
            <span>FIELD PLATE · 01</span>
          </div>
          <div className="atlas-hero__copy">
            <p className="atlas-kicker">
              <BookOpen aria-hidden="true" /> 标本索引 · 野外手册
            </p>
            <h1 id="atlas-title">
              <span>细胞全景</span>
              <em>野外手册</em>
            </h1>
            <p className="atlas-hero__lede">
              把一座活着的植物细胞摊开在纸面上。沿着编号采集二十二组结构，核对真实尺寸、观察提示与高考考点，再返回立体标本验证你的发现。
            </p>
            <div className="atlas-hero__actions">
              <a className="riso-pill atlas-primary-action" href="#field-guide">
                打开标本索引 <ArrowRight aria-hidden="true" />
              </a>
              <Link className="riso-pill atlas-secondary-action" to="/scale">
                <Ruler aria-hidden="true" /> 进入尺度宇宙
              </Link>
            </div>
          </div>
          <aside className="atlas-hero__plate" aria-label="本册收录二十二组植物细胞结构">
            <span className="atlas-hero__plate-label">COMPLETE COLLECTION</span>
            <strong>22</strong>
            <span className="atlas-hero__plate-caption">组结构 / 一册收齐</span>
            <div className="atlas-hero__scale" aria-hidden="true">
              <i />
              <span>0</span>
              <span>10</span>
              <span>20</span>
              <span>40 μm</span>
            </div>
          </aside>
          <p className="atlas-hero__footnote">
            当前翻至 <b>{active.index}</b> · {active.short} <span>图例：墨线为结构，彩色为功能</span>
          </p>
        </header>

        <div className="field-desk">
        <section id="atlas-specimen" className="atlas-section atlas-specimen-section" aria-labelledby="specimen-title">
          <div className="atlas-section__heading">
            <div>
              <p className="atlas-folio">OBSERVATION DESK / 立体观察台</p>
              <h2 id="specimen-title">先环绕，再推近</h2>
            </div>
            <p>拖动旋转 · 方向键环绕 · +/− 缩放 · Esc 复位</p>
          </div>
          <SpecimenStage activeId={activeId} onSelect={updateFocus} />
        </section>

        <FieldGuide activeId={activeId} onFocus={updateFocus} onInspect={inspect} />
        </div>
        <CellCompare />

        <section className="atlas-scale-invitation" aria-labelledby="atlas-scale-title">
          <div>
            <p className="atlas-folio">NEXT FIELD TRIP / 下一项观测</p>
            <h2 id="atlas-scale-title">这些标本，究竟相差多少倍？</h2>
            <p>从水分子到完整叶片，用同一条对数标尺重新排列二十一件采集物。</p>
          </div>
          <Link to="/scale" className="riso-pill atlas-primary-action">
            拿起对数游标 <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      </div>
    </main>
  );
}
