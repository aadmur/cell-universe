import { useState } from 'react';
import { Columns2, Highlighter, Layers2 } from 'lucide-react';
import { comparePage, compareRows } from '../../content/compare';

const differences = new Set(['wall', 'chloroplast', 'vacuole', 'centrosome', 'lysosome', 'shape']);

type CellType = 'plant' | 'animal';

function partProps(id: string, active: string) {
  return {
    className: 'compare-part',
    'data-part': id,
    'data-difference': differences.has(id),
    'data-active': active === id,
  } as const;
}

function SharedOrganelles({ type, active }: { type: CellType; active: string }) {
  const nucleusX = type === 'plant' ? 103 : 172;
  const chromatinPath = type === 'plant'
    ? 'M78 120q14-20 26 0t25-3'
    : 'M147 119q14-20 26 0t25-3';
  const erPath = type === 'plant'
    ? 'M65 70q-34 25 4 53M55 62q-47 38 1 72M45 57q-55 47 0 84'
    : 'M131 74q-35 25 2 51M119 65q-47 39 1 72';
  const golgiPath = type === 'plant'
    ? 'M213 211q28 17 56 0M209 222q32 17 64 0M214 233q25 14 51 0'
    : 'M187 199q28 17 56 0M183 210q32 17 64 0M188 221q25 14 51 0';
  const skeletonPath = type === 'plant'
    ? 'M48 190 285 61M63 245 293 135M123 39 287 250'
    : 'M49 156 285 56M73 231 290 144M127 45 272 243';

  return (
    <>
      <g {...partProps('nucleus', active)}>
        <circle className="compare-nucleus" cx={nucleusX} cy="105" r="36" />
        <circle className="compare-nucleolus" cx={nucleusX - 7} cy="99" r="11" />
        <path className="compare-chromatin" d={chromatinPath} />
      </g>
      <g {...partProps('mitochondria', active)}>
        <g transform={type === 'plant' ? 'translate(265 210) rotate(-18)' : 'translate(258 94) rotate(20)'}>
          <rect className="compare-mito" x="-31" y="-14" width="62" height="28" rx="14" />
          <path className="compare-cristae" d="M-21 0l8-8 9 16L5-8l9 16 8-8" />
        </g>
        <g transform={type === 'plant' ? 'translate(84 221) rotate(16)' : 'translate(100 210) rotate(-20)'}>
          <rect className="compare-mito" x="-25" y="-12" width="50" height="24" rx="12" />
          <path className="compare-cristae" d="M-16 0l6-7 8 14L6-7l9 13" />
        </g>
      </g>
      <g {...partProps('endomembrane', active)}>
        <path className="compare-er" d={erPath} />
        <path className="compare-golgi" d={golgiPath} />
        {[0, 1, 2, 3, 4].map((item) => (
          <circle
            key={item}
            className="compare-ribosome"
            cx={type === 'plant' ? 44 + item * 9 : 130 + item * 11}
            cy={type === 'plant' ? 160 + (item % 2) * 10 : 157 + (item % 2) * 10}
            r="3"
          />
        ))}
      </g>
      <g {...partProps('cytoskeleton', active)}>
        <path className="compare-cytoskeleton" d={skeletonPath} />
      </g>
    </>
  );
}

function PlantCell({ active, highlight }: { active: string; highlight: boolean }) {
  return (
    <svg
      className="compare-illustration compare-illustration--plant"
      data-highlight={highlight}
      viewBox="0 0 340 290"
      role="img"
      aria-label="植物细胞程序化剖面图"
    >
      <title>植物细胞：细胞壁、中央大液泡、叶绿体及共有细胞器</title>
      <g {...partProps('wall', active)}>
        <path
          className="compare-wall"
          d="M65 28Q48 29 43 49L24 219q-3 28 23 37l213 13q28 2 34-25l24-171q3-28-25-34Z"
        />
        <path
          className="compare-membrane"
          d="M70 43q-12 0-15 16L40 216q-2 18 15 23l201 13q17 1 21-16l23-158q2-17-15-20Z"
        />
      </g>
      <path className="compare-cytosol" d="M70 49 280 63 258 237 52 224Z" />
      <g {...partProps('vacuole', active)}>
        <path
          className="compare-vacuole"
          d="M132 79q66-25 119 18l-12 103q-61 39-139 5L84 131q7-38 48-52Z"
        />
        <path className="compare-sap" d="M112 142q57-35 119 2M108 165q58-30 123 0" />
      </g>
      <SharedOrganelles type="plant" active={active} />
      <g {...partProps('chloroplast', active)}>
        {[
          [104, 54, 7],
          [268, 80, 65],
          [274, 174, 82],
          [147, 231, -5],
          [58, 179, 74],
        ].map(([x, y, rotation]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rotation})`}>
            <ellipse className="compare-chloroplast" rx="25" ry="12" />
            <path className="compare-grana" d="M-14-4h9M-14 1h9M-14 6h9M3-4h9M3 1h9M3 6h9" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function AnimalCell({ active, highlight }: { active: string; highlight: boolean }) {
  return (
    <svg
      className="compare-illustration compare-illustration--animal"
      data-highlight={highlight}
      viewBox="0 0 340 290"
      role="img"
      aria-label="动物细胞程序化剖面图"
    >
      <title>动物细胞：柔软质膜、中心体、溶酶体及共有细胞器</title>
      <g {...partProps('shape', active)}>
        <path
          className="compare-animal-membrane"
          d="M169 25c52-13 107 22 126 68 19 45 5 111-36 143-38 30-102 39-150 19-50-21-83-69-72-119
            C48 79 107 39 169 25Z"
        />
      </g>
      <path
        className="compare-animal-cytosol"
        d="M169 39c46-11 94 18 111 59 17 41 5 96-31 125-35 27-90 34-133 17-44-18-74-60-64-103C62 88 114 50 169 39Z"
      />
      <SharedOrganelles type="animal" active={active} />
      <g {...partProps('centrosome', active)} transform="translate(239 157)">
        <rect className="compare-centriole" x="-20" y="-7" width="39" height="14" rx="5" />
        <rect
          className="compare-centriole"
          x="-7"
          y="-23"
          width="14"
          height="39"
          rx="5"
          transform="rotate(-18)"
        />
        <path className="compare-centriole-lines" d="M-14-6v12M-5-6v12M4-6v12M13-6v12" />
      </g>
      <g {...partProps('lysosome', active)}>
        <circle className="compare-lysosome" cx="151" cy="203" r="17" />
        <circle className="compare-lysosome-dot" cx="146" cy="198" r="3" />
        <circle className="compare-lysosome-dot" cx="157" cy="207" r="4" />
        <circle className="compare-lysosome" cx="79" cy="104" r="12" />
      </g>
      <g className="compare-small-vesicles">
        <circle cx="213" cy="62" r="7" />
        <circle cx="271" cy="205" r="6" />
        <circle cx="119" cy="158" r="5" />
      </g>
    </svg>
  );
}

function CellFigure({ type, active, highlight }: { type: CellType; active: string; highlight: boolean }) {
  const title = type === 'plant' ? comparePage.plant : comparePage.animal;
  return (
    <figure className={`compare-figure compare-figure--${type}`}>
      <figcaption><span>{type === 'plant' ? 'A' : 'B'}</span>{title}</figcaption>
      {type === 'plant' ? (
        <PlantCell active={active} highlight={highlight} />
      ) : (
        <AnimalCell active={active} highlight={highlight} />
      )}
      <p>{type === 'plant' ? '固定外形 · 纤维素外壁 · 质体' : '柔软外形 · 中心体 · 糖原储存'}</p>
    </figure>
  );
}

export function CellCompare() {
  const [mode, setMode] = useState<'side' | 'overlay'>('side');
  const [highlight, setHighlight] = useState(true);
  const [active, setActive] = useState('wall');

  return (
    <section className="atlas-section atlas-compare" aria-labelledby="compare-title">
      <div className="atlas-section__heading">
        <div>
          <p className="atlas-folio">{comparePage.kicker} / COMPARATIVE PLATE</p>
          <h2 id="compare-title">{comparePage.title}</h2>
        </div>
        <p>先找共同结构，再圈出真正不同的设计</p>
      </div>
      <p className="atlas-compare__lede">{comparePage.lede}</p>

      <div className="riso-card atlas-compare__board">
        <div className="atlas-compare__toolbar">
          <div role="group" aria-label={comparePage.mode}>
            <button
              type="button"
              className="riso-pill"
              data-active={mode === 'side'}
              aria-pressed={mode === 'side'}
              onClick={() => setMode('side')}
            >
              <Columns2 aria-hidden="true" />{comparePage.sideBySide}
            </button>
            <button
              type="button"
              className="riso-pill"
              data-active={mode === 'overlay'}
              aria-pressed={mode === 'overlay'}
              onClick={() => setMode('overlay')}
            >
              <Layers2 aria-hidden="true" />{comparePage.overlay}
            </button>
          </div>
          <button
            type="button"
            className="riso-pill"
            data-active={highlight}
            aria-pressed={highlight}
            onClick={() => setHighlight((value) => !value)}
          >
            <Highlighter aria-hidden="true" />{comparePage.highlight}
          </button>
        </div>
        <div className="compare-canvas" data-mode={mode} data-highlight={highlight}>
          <CellFigure type="plant" active={active} highlight={highlight} />
          <CellFigure type="animal" active={active} highlight={highlight} />
        </div>
        <div className="atlas-compare__legend" aria-label="对照图例">
          <span><i data-kind="shared" />共有结构</span>
          <span><i data-kind="different" />差异结构</span>
          <span>
            <i data-kind="selected" />
            表中当前项：{compareRows.find((row) => row.id === active)?.name}
          </span>
        </div>
        <p className="atlas-compare__note">{comparePage.note}</p>
      </div>

      <div
        className="riso-card atlas-compare__table-wrap"
        tabIndex={0}
        role="region"
        aria-label="动植物细胞十三项对照表，可横向滚动"
      >
        <table className="atlas-compare__table">
          <caption>{comparePage.table} · 点击左侧项目名称，在图中定位</caption>
          <thead>
            <tr>
              <th scope="col">观察项目</th>
              <th scope="col">{comparePage.plant}</th>
              <th scope="col">{comparePage.animal}</th>
            </tr>
          </thead>
          <tbody>
            {compareRows.map((row, index) => (
              <tr key={row.id} data-active={active === row.id} data-differs={row.differs}>
                <th scope="row">
                  <button
                    type="button"
                    onClick={() => {
                      setActive(row.id);
                      setHighlight(true);
                    }}
                    aria-pressed={active === row.id}
                  >
                    <span>{String(index + 1).padStart(2, '0')}</span>{row.name}
                  </button>
                </th>
                <td>{row.plant}</td>
                <td>{row.animal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}