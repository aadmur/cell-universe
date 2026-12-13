import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { AlertTriangle, BookOpen, FileText, FlaskConical, Info, Printer, RotateCcw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { labById, labPage, labs } from '../content/labs';
import { PigmentLab } from '../components/labs/PigmentLab';
import { PhotosynthesisLab } from '../components/labs/PhotosynthesisLab';
import { PlasmolysisLab } from '../components/labs/PlasmolysisLab';
import { MitosisLab } from '../components/labs/MitosisLab';
import type { LabComponentProps, LabId, LabReportData } from '../components/labs/shared';
import { useLabStore } from '../store/useLabStore';
import '../components/labs/labs.css';

const labComponents: Record<LabId, ComponentType<LabComponentProps>> = {
  pigment: PigmentLab,
  photosynthesis: PhotosynthesisLab,
  plasmolysis: PlasmolysisLab,
  mitosis: MitosisLab,
};

export default function LabPage() {
  const { id = 'pigment' } = useParams();
  const activeId: LabId = labs.some((lab) => lab.id === id) ? (id as LabId) : 'pigment';
  const meta = labById(activeId);
  const ActiveLab = labComponents[activeId];
  const resetLab = useLabStore((state) => state.resetLab);
  const [reportData, setReportData] = useState<LabReportData | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [generatedAt, setGeneratedAt] = useState('');
  const [resetVersion, setResetVersion] = useState(0);
  const reportRef = useRef<HTMLElement>(null);
  const onReportData = useCallback((data: LabReportData) => setReportData(data), []);

  useEffect(() => {
    setShowReport(false);

    setGeneratedAt('');
  }, [activeId]);

  useEffect(() => {
    if (!showReport) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reportRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [showReport]);

  const generateReport = () => {
    setGeneratedAt('本地实验记录 · 未上传');
    setShowReport(true);
  };

  const reset = () => {
    resetLab(activeId);
    setResetVersion((version) => version + 1);
    setShowReport(false);
    setReportData(null);
    setGeneratedAt('');
  };

  return (
    <main className="lab-page">
      <section className="lab-hero no-print">
        <div className="lab-hero__copy">
          <p className="lab-kicker"><FlaskConical size={15} /> {meta.kicker}</p>
          <h1>{meta.title}</h1>
          <p className="lab-hero__purpose"><strong>{labPage.purpose}</strong>{meta.purpose}</p>
        </div>
        <div className="lab-hero__actions">
          <button type="button" className="lab-button" onClick={reset}><RotateCcw size={17} /> {labPage.reset}</button>
          <button type="button" className="lab-button lab-button--primary" onClick={generateReport}><FileText size={17} /> {labPage.report}</button>
        </div>
      </section>

      <nav className="lab-switcher no-print" aria-label="切换实验">
        {labs.map((lab, index) => (
          <Link key={lab.id} to={`/lab/${lab.id}`} aria-current={activeId === lab.id ? 'page' : undefined}>
            <span>0{index + 1}</span>{lab.short}
          </Link>
        ))}
      </nav>

      <div className="lab-workspace no-print">
        <ActiveLab key={`${activeId}-${resetVersion}`} onReportData={onReportData} />

        <aside className="lab-notebook" aria-label="实验指导记录">
          <section className="lab-notebook__section">
            <div className="lab-notebook__title"><BookOpen size={17} /><h2>{labPage.materials}</h2></div>
            <ul className="lab-materials">
              {meta.materials.map((material) => <li key={material}>{material}</li>)}
            </ul>
          </section>
          <section className="lab-notebook__section">
            <div className="lab-notebook__title"><span className="lab-notebook__number">S</span><h2>{labPage.steps}</h2></div>
            <div className="lab-step-list">
              {meta.steps.map((step, index) => (
                <details key={step.id} open={index === 0}>
                  <summary><span>{String(index + 1).padStart(2, '0')}</span>{step.title}</summary>
                  <div>
                    <p>{step.detail}</p>
                    <p className="lab-step-mistake"><AlertTriangle size={14} /><span><strong>{labPage.mistake}</strong>{step.mistake}</span></p>
                  </div>
                </details>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <section className="lab-reference no-print" aria-label="实验结论与考点">
        <article className="lab-reference__result">
          <span className="lab-reference__index">R / RESULT</span>
          <h2>{labPage.result}</h2>
          <p>{meta.result}</p>
        </article>
        <article>
          <span className="lab-reference__index">E / EXAM</span>
          <h2>{labPage.exam}</h2>
          <ol>{meta.exam.map((point) => <li key={point}>{point}</li>)}</ol>
        </article>
        <article className="lab-reference__simplify">
          <Info size={20} />
          <div><h2>{labPage.simplify}</h2><p>{meta.simplify}</p></div>
        </article>
      </section>

      {showReport && (
        <section ref={reportRef} className="lab-report" aria-label="可打印实验报告">
          <div className="lab-report__toolbar no-print">
            <div><FileText size={20} /><span>报告已汇总当前实验状态与操作结果</span></div>
            <button type="button" className="lab-button lab-button--primary" onClick={() => window.print()}><Printer size={17} /> {labPage.print}</button>
          </div>
          <header className="lab-report__header">
            <div><span>PLANT CELL ATLAS · LABORATORY RECORD</span><h2>{meta.title} · 实验报告</h2></div>
            <div className="lab-report__serial">PCA—{activeId.toUpperCase()}<br />{generatedAt}</div>
          </header>
          <div className="lab-report__identity"><span>姓名：____________</span><span>班级：____________</span><span>日期：____________</span></div>
          <section><h3>一、实验目的</h3><p>{meta.purpose}</p></section>
          <section><h3>二、实验材料</h3><p>{meta.materials.join('；')}。</p></section>
          <section>
            <h3>三、实验步骤与易错点</h3>
            <ol className="lab-report__steps">{meta.steps.map((step) => <li key={step.id}><strong>{step.title}：</strong>{step.detail}<br /><span>易错点：{step.mistake}</span></li>)}</ol>
          </section>
          <section>
            <h3>四、本次操作与观察记录</h3>
            <div className="lab-report__observations">
              {(reportData?.observations ?? []).map((observation) => <div key={observation.label}><strong>{observation.label}</strong><span>{observation.value}</span></div>)}
            </div>
          </section>
          <section><h3>五、本次结果分析</h3><p>{reportData?.conclusion ?? '正在读取实验记录。'}</p><p>{meta.result}</p></section>
          <section><h3>六、对应考点</h3><ol className="lab-report__exam">{meta.exam.map((point) => <li key={point}>{point}</li>)}</ol></section>
          <section><h3>七、模型与简化说明</h3><p>{meta.simplify} 本报告中的交互读数来自教学模型，不替代真实实验测量。</p></section>
          <div className="lab-report__signature"><span>实验自评：________________________</span><span>教师评语：________________________</span></div>
          <footer>植物细胞图谱 · 虚拟实验室 / 实验档案自动生成</footer>
        </section>
      )}
    </main>
  );
}
