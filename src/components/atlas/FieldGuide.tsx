import {ScaleBar} from '../ScaleBar';
import {useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Crosshair, Eye, RotateCcw, Search, X } from 'lucide-react';
import { FUNCTION_TAGS, structures } from '../../content/atlas';
import type { FunctionTag, Structure, StructureId } from '../../content/types';
import { MicroDiagram } from './MicroDiagram';

interface FieldGuideProps {
  activeId: StructureId;
  onFocus: (id: StructureId) => void;
  onInspect: (id: StructureId) => void;
}

type TagFilter = FunctionTag | '全部';

function searchText(structure: Structure): string {
  return [
    structure.index,
    structure.name,
    structure.short,
    structure.en,
    structure.summary,
    structure.watch,
    structure.simplify,
    structure.closeup.label,
    ...structure.functions,
    ...structure.tags,
    ...structure.exam,
    structure.size.label,
    structure.size.display,
    ...structure.also.flatMap((item) => [item.label, item.display]),
  ]
    .join(' ')
    .toLocaleLowerCase();
}

function GuideCard({
  structure,
  active,
  onFocus,
  onInspect,
}: {
  structure: Structure;
  active: boolean;
  onFocus: (id: StructureId) => void;
  onInspect: (id: StructureId) => void;
}) {
  return (
    <article
      id={`atlas-card-${structure.id}`}
      className="riso-card atlas-card"
      data-active={active}
      data-tint={structure.micro.tint}
      tabIndex={-1}
      aria-labelledby={`atlas-card-title-${structure.id}`}
    >
      <div className="atlas-card__topline">
        <span className="atlas-card__number">SPECIMEN {structure.index}</span>
        <div className="atlas-card__functions" aria-label="功能分类">
          {structure.functions.map((item) => <span key={item}>{item}</span>)}
        </div>
      </div>

      <button
        type="button"
        className="atlas-card__figure"
        onClick={() => window.innerWidth<1050?onInspect(structure.id):onFocus(structure.id)}
        aria-label={`在三维标本中定位${structure.name}`}
        aria-pressed={active}
      >
        <MicroDiagram kind={structure.micro.kind} tint={structure.micro.tint} name={structure.name} />
        <span><Crosshair aria-hidden="true" /> {active ? '已在标本台定位' : '在标本台定位'}</span>
      </button>

      <div className="atlas-card__body">
        <header className="atlas-card__header">
          <p>{structure.en}</p>
          <h3 id={`atlas-card-title-${structure.id}`}><span>{structure.index}</span>{structure.name}</h3>
        </header>
        <p className="atlas-card__summary">{structure.summary}</p>
        <p className="atlas-card__watch"><Eye aria-hidden="true" /><span><b>观察任务</b>{structure.watch}</span></p>

        <dl className="atlas-card__sizes">
          <div className="atlas-card__size-primary">
            <dt>{structure.size.label}</dt>
            <dd>{structure.size.display}</dd>
          </div>
          {structure.also.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.display}</dd>
            </div>
          ))}
        </dl>

        <ScaleBar metric={structure.size} also={[]}/>
        <section className="atlas-card__exam" aria-label={`${structure.short}高考考点`}>
          <h4>高考考点 / FIELD NOTES</h4>
          <ol>
            {structure.exam.map((item, index) => <li key={item}><span>{index + 1}</span>{item}</li>)}
          </ol>
        </section>

        <div className="atlas-card__tags" aria-label="检索标签">
          {structure.tags.map((tag) => <span key={tag}>#{tag}</span>)}
        </div>
        <p className="atlas-card__simplify"><b>模型简化</b>{structure.simplify}</p>
        <footer className="atlas-card__footer">
          <span>记录完毕 · {structure.index}/22</span>
          {structure.closeup.to === 'stage' ? (
            <button type="button" className="riso-pill atlas-card__closeup" onClick={() => onInspect(structure.id)}>
              {structure.closeup.label} <ArrowUpRight aria-hidden="true" />
            </button>
          ) : (
            <Link className="riso-pill atlas-card__closeup" to={structure.closeup.to}>
              {structure.closeup.label} <ArrowUpRight aria-hidden="true" />
            </Link>
          )}
        </footer>
      </div>
    </article>
  );
}

export function FieldGuide({ activeId, onFocus, onInspect }: FieldGuideProps) {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<TagFilter>('全部');
  const normalized = query.trim().toLocaleLowerCase();
  const filtered = useMemo(
    () => structures.filter((item) => {
      const matchesTag = tag === '全部' || item.functions.includes(tag);
      const matchesQuery = !normalized || searchText(item).includes(normalized);
      return matchesTag && matchesQuery;
    }),
    [normalized, tag],
  );

  useEffect(()=>{
    let timer=0;
    const follow=()=>{
      if(window.innerWidth<1050 || document.documentElement.dataset.motion==='off')return;
      clearTimeout(timer);
      timer=window.setTimeout(()=>{
        const mid=window.innerHeight*.52;
        const selected=filtered.find(item=>{
          const rect=document.getElementById('atlas-card-'+item.id)?.getBoundingClientRect();
          return rect && rect.top<=mid && rect.bottom>mid;
        });
        if(selected&&selected.id!==activeId)onFocus(selected.id);
      },130);
    };
    window.addEventListener('scroll',follow,{passive:true});
    return ()=>{clearTimeout(timer);window.removeEventListener('scroll',follow)};
  },[filtered,onFocus,activeId]);
  const reset = () => {
    setQuery('');
    setTag('全部');
  };

  return (
    <section id="field-guide" className="atlas-section atlas-guide" aria-labelledby="guide-title">
      <div className="atlas-section__heading atlas-guide__heading">
        <div>
          <p className="atlas-folio">INDEX OF SPECIMENS / 01—22</p>
          <h2 id="guide-title">二十二张采集卡</h2>
        </div>
        <p>中文、English、摘要、考点与 #标签 均可检索</p>
      </div>

      <div className="riso-card atlas-guide__tools">
        <label className="atlas-search">
          <span className="sr-only">全文搜索标本</span>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="检索结构、功能或考点，例如：核孔 / DNA / 运输"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="清空搜索"><X aria-hidden="true" /></button>
          )}
        </label>
        <div className="atlas-filter" role="group" aria-label="按功能标签筛选">
          {(['全部', ...FUNCTION_TAGS] as TagFilter[]).map((item) => {
            const count = item === '全部'
              ? structures.length
              : structures.filter((s) => s.functions.includes(item)).length;
            return (
              <button
                key={item}
                type="button"
                className="riso-pill"
                data-active={tag === item}
                aria-pressed={tag === item}
                onClick={() => setTag(item)}
              >
                {item} <span>{count}</span>
              </button>
            );
          })}
        </div>
        <p className="atlas-guide__result" role="status" aria-live="polite">
          <span>{String(filtered.length).padStart(2, '0')}</span> 张卡片符合当前检索
          {(query || tag !== '全部') && (
            <button type="button" onClick={reset}>
              <RotateCcw aria-hidden="true" /> 重置
            </button>
          )}
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="atlas-guide__grid">
          {filtered.map((structure) => (
            <GuideCard
              key={structure.id}
              structure={structure}
              active={activeId === structure.id}
              onFocus={onFocus}
              onInspect={onInspect}
            />
          ))}
        </div>
      ) : (
        <div className="riso-card atlas-guide__empty">
          <span aria-hidden="true">∅</span>
          <h3>这页采集簿还没有匹配项</h3>
          <p>试试更短的中文或英文关键词，也可以清除功能筛选。</p>
          <button type="button" className="riso-pill" onClick={reset}>查看全部二十二张卡片</button>
        </div>
      )}
    </section>
  );
}
