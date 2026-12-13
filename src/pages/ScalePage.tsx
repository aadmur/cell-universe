import { ArrowLeft, MoveHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/layout/Chrome';
import { ScaleExplorer } from '../components/scale/ScaleExplorer';
import { scalePage } from '../content/scale';
import '../components/scale/scale.css';

export default function ScalePage() {
  return (
    <main className="scale-page">
      <div className="scale-shell">
        <Breadcrumbs items={[{ label: '细胞全景图谱', to: '/atlas' }, { label: '尺度宇宙' }]} />
        <header className="scale-hero" aria-labelledby="scale-title">
          <div className="scale-hero__copy">
            <p className="scale-kicker">{scalePage.kicker} / FIELD RULER</p>
            <h1 id="scale-title">
              从纳米，<br />
              一路量到<span>厘米。</span>
            </h1>
            <p>{scalePage.lede}</p>
          </div>
          <div className="scale-hero__dial" aria-hidden="true">
            <span>10<sup>−9</sup></span>
            <MoveHorizontal />
            <span>10<sup>−2</sup> m</span>
            <b>×10</b>
          </div>
        </header>
        <ScaleExplorer />
        <footer className="scale-colophon">
          <p>
            <b>读尺须知</b>：图中符号不代表实际大小；位置才编码尺寸。距离相等的两格，始终相差十倍。
          </p>
          <Link to="/atlas" className="riso-pill scale-back-link">
            <ArrowLeft aria-hidden="true" /> 返回标本索引
          </Link>
        </footer>
      </div>
    </main>
  );
}
