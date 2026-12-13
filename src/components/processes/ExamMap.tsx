import {Link} from 'react-router-dom';
import {BookOpenCheck} from 'lucide-react';
import {examMap} from '../../content/examMap';

export function ExamMap({respiration}:{respiration:boolean}){
  return <section id="exam-map" className="mt-8" aria-labelledby="exam-map-heading">
    <h2 id="exam-map-heading" className="flex items-center gap-2 text-2xl font-bold"><BookOpenCheck/>{examMap.title}</h2>
    <p className="mt-2 text-sm leading-relaxed">{examMap.help}</p>
    <p className="mt-2 text-xs leading-relaxed text-ink/80">{examMap.source}</p>
    {examMap.groups.map(group=>
      <details key={group.code} className="riso-card mt-4 px-4" open={group.topic===(respiration?'respiration':'photosynthesis')}>
        <summary className="cursor-pointer py-4 font-bold">
          <span className="mr-2 font-mono text-xs">{group.code}</span>{group.name}
          <span className="ml-2 text-xs font-normal">{group.range}</span>
        </summary>
        <ol>{group.rows.map(row=>
          <li key={row.question+row.refs} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-dashed py-3">
            <div className="w-full min-w-0 sm:flex-1">
              <p className="text-sm leading-relaxed">{row.text}</p>
              <small className="text-ink/80">{row.refs}</small>
            </div>
            {row.review&&<Link to={row.review} className="riso-pill inline-flex min-h-[44px] items-center px-3 text-xs" onClick={()=>{
              document.getElementById('stage')?.scrollIntoView({behavior:'instant'});
            }}>看第 {row.step} 步</Link>}
            <Link className="riso-pill on-accent inline-flex min-h-[44px] items-center bg-mint px-3 text-xs" to={row.exercise}>练一题 →</Link>
          </li>
        )}</ol>
      </details>
    )}
  </section>
}
