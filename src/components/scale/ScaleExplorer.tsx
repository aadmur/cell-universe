import { useMemo, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, MapPin } from 'lucide-react';
import { scaleAxis, scaleItems, scalePage } from '../../content/scale';
import type { ScaleItem } from '../../content/types';
import { formatNm, logPosition } from '../../lib/format';

const MIN_LOG = -1;
const MAX_LOG = 8;
const orderedItems = [...scaleItems].sort((a, b) => a.nm - b.nm);

function itemCode(item: ScaleItem): string {
  return String(orderedItems.findIndex((candidate) => candidate.id === item.id) + 1).padStart(2, '0');
}

export function ScaleExplorer() {
  const [cursor, setCursor] = useState(Math.log10(40000));
  const [chosen,setChosen]=useState('');
  const cursorNm = 10 ** cursor;
  const nearest = useMemo(
    () => orderedItems.reduce((best, item) => {
      const itemDistance = Math.abs(Math.log10(item.nm) - cursor);
      const bestDistance = Math.abs(Math.log10(best.nm) - cursor);
      return itemDistance < bestDistance || (itemDistance===bestDistance && item.id===chosen) ? item : best;
    }, orderedItems[0]),
    [cursor,chosen],
  );

  const selectItem = (item: ScaleItem) => {
    setChosen(item.id);
    setCursor(Math.log10(item.nm));
  };
  const nudge = (amount: number) => setCursor((value) => Math.min(MAX_LOG, Math.max(MIN_LOG, value + amount)));

  return (
    <div className="scale-explorer">
      <section className="riso-card scale-instrument" aria-labelledby="scale-instrument-title">
        <div className="scale-instrument__header">
          <div>
            <p className="scale-folio">LOGARITHMIC FIELD RULER · 0.1 nm—10 cm</p>
            <h2 id="scale-instrument-title">{scalePage.cursor} / 对数观测尺</h2>
          </div>
          <output className="scale-readout" htmlFor="scale-range" aria-live="off">
            <span>游标读数</span>
            <strong>≈ {formatNm(cursorNm)}</strong>
            <small>10<sup>{cursor.toFixed(2)}</sup> nm</small>
          </output>
        </div>

        <div className="scale-ruler" aria-hidden="true">
          <div className="scale-ruler__objects">
            {orderedItems.map((item) => {
              const distance = Math.abs(Math.log10(item.nm) - cursor);
              const proximity = Math.max(0, 1 - distance / 2.2);
              const style = {
                left: `${logPosition(item.nm)}%`,
                '--scale-proximity': proximity,
                opacity: 0.24 + proximity * 0.76,
              } as CSSProperties;
              return (
                <span
                  key={item.id}
                  className="scale-object"
                  data-lit={distance <= 0.48}
                  data-nearest={nearest.id === item.id}
                  data-kind={item.kind}
                  style={style}
                  title={`${item.name} · ${item.display}`}
                >
                  <i>{itemCode(item)}</i>
                  <b>{item.name}</b>
                </span>
              );
            })}
          </div>
          <div className="scale-ruler__line" />
          <div className="scale-ruler__ticks">
            {scaleAxis.map((tick) => (
              <span key={tick.nm} style={{ left: `${logPosition(tick.nm)}%` }}><i />{tick.label}</span>
            ))}
          </div>
        </div>

        <div className="scale-range-wrap">
          <label htmlFor="scale-range">拖动游标，或使用方向键逐格观察</label>
          <input
            id="scale-range"
            className="scale-range"
            type="range"
            min={MIN_LOG}
            max={MAX_LOG}
            step={0.01}
            value={cursor}
            onChange={(event) => setCursor(Number(event.target.value))}
            aria-valuetext={`约 ${formatNm(cursorNm)}，最接近${nearest.name}，${nearest.display}`}
          />
          <div className="scale-range__controls">
            <button
              type="button"
              className="riso-pill"
              onClick={() => nudge(-0.1)}
              aria-label="游标向小尺寸移动"
            >
              <ChevronLeft aria-hidden="true" /> 小一点
            </button>
            <p><b>键盘</b> ← → 微调 · Page Up / Down 大步移动 · Home / End 到两端</p>
            <button
              type="button"
              className="riso-pill"
              onClick={() => nudge(0.1)}
              aria-label="游标向大尺寸移动"
            >
              大一点 <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section
        className="riso-card scale-nearest"
        aria-labelledby="scale-nearest-title"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="scale-nearest__pin" aria-hidden="true"><MapPin /></div>
        <div className="scale-nearest__main">
          <p className="scale-folio">{scalePage.nearest} / SPECIMEN {itemCode(nearest)}</p>
          <h2 id="scale-nearest-title">{nearest.name}</h2>
          <p className="scale-nearest__en">{nearest.en}</p>
          <p className="scale-nearest__note">{nearest.note}</p>
        </div>
        <dl className="scale-nearest__measurements">
          <div><dt>典型尺寸</dt><dd>{nearest.display}</dd></div>
          <div><dt>纳米读数</dt><dd>{nearest.nm.toLocaleString('en-US')} nm</dd></div>
          <div><dt>采集类别</dt><dd>{nearest.kind}</dd></div>
          <div><dt>对数位置</dt><dd>{logPosition(nearest.nm).toFixed(1)}%</dd></div>
        </dl>
      </section>

      <section className="scale-catalogue" aria-labelledby="scale-list-title">
        <div className="scale-section-heading">
          <div>
            <p className="scale-folio">COMPLETE FIELD CATALOGUE · 21 RECORDS</p>
            <h2 id="scale-list-title">{scalePage.list}</h2>
          </div>
          <p><Crosshair aria-hidden="true" /> 点选任一记录，将游标送到它的真实位置</p>
        </div>
        <ol className="scale-list">
          {orderedItems.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="riso-card scale-list__item"
                data-active={nearest.id === item.id}
                aria-pressed={nearest.id === item.id}
                onClick={() => selectItem(item)}
              >
                <span className="scale-list__code">{itemCode(item)}</span>
                <span className="scale-list__identity"><b>{item.name}</b><small>{item.en}</small></span>
                <span className="scale-list__kind">{item.kind}</span>
                <strong>{item.display}</strong>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
