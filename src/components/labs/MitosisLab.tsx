import { useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, Shuffle, Target, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useLabStore } from '../../store/useLabStore';
import { InstrumentHeader, Metric, type LabComponentProps } from './shared';

type Phase = 'interphase' | 'prophase' | 'metaphase' | 'anaphase' | 'telophase';

interface Cell {
  id: number;
  x: number;
  y: number;
  rotation: number;
  phase: Phase;
}

const phases: Array<{ id: Phase; name: string; clue: string }> = [
  { id: 'interphase', name: '间期', clue: '核膜完整，染色质呈细丝状，尚未形成清晰染色体。' },
  { id: 'prophase', name: '前期', clue: '染色质高度螺旋化，染色体散在核区，核膜逐渐消失。' },
  { id: 'metaphase', name: '中期', clue: '染色体的着丝粒排列在细胞中央的赤道板上。' },
  { id: 'anaphase', name: '后期', clue: '姐妹染色单体分开，分别移向细胞两极。' },
  { id: 'telophase', name: '末期', clue: '两极出现两个新细胞核，中央形成细胞板。' },
];

function mulberry32(seed: number) {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function makeField(seed: number): Cell[] {
  const random = mulberry32(seed);
  const weighted: Phase[] = [
    ...Array<Phase>(12).fill('interphase'),
    ...Array<Phase>(4).fill('prophase'),
    ...Array<Phase>(3).fill('metaphase'),
    ...Array<Phase>(3).fill('anaphase'),
    ...Array<Phase>(2).fill('telophase'),
  ];
  const phaseList: Phase[] = ['interphase', 'prophase', 'metaphase', 'anaphase', 'telophase'];
  while (phaseList.length < 24) phaseList.push(weighted[Math.floor(random() * weighted.length)]);
  for (let index = phaseList.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [phaseList[index], phaseList[target]] = [phaseList[target], phaseList[index]];
  }
  return phaseList.map((phase, index) => ({
    id: index + 1,
    phase,
    x: 60 + (index % 6) * 120 + (random() - 0.5) * 22,
    y: 56 + Math.floor(index / 6) * 112 + (random() - 0.5) * 18,
    rotation: (random() - 0.5) * 18,
  }));
}

function Chromosome({ x, y, vertical = false }: { x: number; y: number; vertical?: boolean }) {
  return (
    <path
      d={vertical ? `M ${x - 4} ${y - 7} L ${x} ${y} L ${x - 4} ${y + 7} M ${x + 4} ${y - 7} L ${x} ${y} L ${x + 4} ${y + 7}` : `M ${x - 7} ${y - 4} L ${x} ${y} L ${x + 7} ${y - 4} M ${x - 7} ${y + 4} L ${x} ${y} L ${x + 7} ${y + 4}`}
      className="mitosis-chromosome"
    />
  );
}

function CellMorphology({ cell }: { cell: Cell }) {
  if (cell.phase === 'interphase') {
    return (
      <g>
        <circle r="27" className="mitosis-nucleus" />
        {[[-10, -8], [8, -12], [12, 7], [-8, 12], [0, 1], [-16, 3]].map(([x, y], index) => <circle key={index} cx={x} cy={y} r="3" className="mitosis-chromatin" />)}
      </g>
    );
  }
  if (cell.phase === 'prophase') {
    return (
      <g>
        <circle r="28" className="mitosis-nucleus mitosis-nucleus--fading" />
        {[[-13, -13], [10, -15], [-16, 9], [12, 10], [0, 0], [2, 20]].map(([x, y], index) => <Chromosome key={index} x={x} y={y} vertical={index % 2 === 0} />)}
      </g>
    );
  }
  if (cell.phase === 'metaphase') {
    return (
      <g>
        {[-24, -8, 8, 24].map((y) => <g key={y}><path d={`M-36 0 L0 ${y} M36 0 L0 ${y}`} className="mitosis-spindle" /><Chromosome x={0} y={y} /></g>)}
        <circle cx="-38" r="3" className="mitosis-pole" /><circle cx="38" r="3" className="mitosis-pole" />
      </g>
    );
  }
  if (cell.phase === 'anaphase') {
    return (
      <g>
        {[-20, 0, 20].map((y) => <g key={y}><path d={`M-39 0 L-20 ${y} M39 0 L20 ${y}`} className="mitosis-spindle" /><Chromosome x={-20} y={y} vertical /><Chromosome x={20} y={y} vertical /></g>)}
        <circle cx="-40" r="3" className="mitosis-pole" /><circle cx="40" r="3" className="mitosis-pole" />
      </g>
    );
  }
  return (
    <g>
      <circle cx="-22" r="18" className="mitosis-nucleus" /><circle cx="22" r="18" className="mitosis-nucleus" />
      <path d="M0-37 V37" className="mitosis-cell-plate" />
      {[-29, -19, 17, 27].map((x, index) => <circle key={x} cx={x} cy={index % 2 ? 5 : -5} r="2.8" className="mitosis-chromatin" />)}
    </g>
  );
}

export function MitosisLab({ onReportData }: LabComponentProps) {
  const lab = useLabStore((state) => state.mitosis);
  const setLab = useLabStore((state) => state.setMitosis);
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedSeed = Number(searchParams.get('seed'));
  const seed = Number.isInteger(parsedSeed) && parsedSeed > 0 ? parsedSeed : 20250308;
  const cells = useMemo(() => makeField(seed), [seed]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [answered, setAnswered] = useState<Record<number, { guess: Phase; correct: boolean }>>({});
  const selected = cells.find((cell) => cell.id === selectedId) ?? null;
  const selectedAnswer = selectedId === null ? undefined : answered[selectedId];
  const answeredCount = Object.keys(answered).length;

  useEffect(() => {
    setSelectedId(null);
    setAnswered({});
  }, [seed]);

  useEffect(() => {
    onReportData({
      title: '有丝分裂观察实验记录',
      observations: [
        { label: '视野种子', value: `#${seed}（相同种子可复现同一视野）` },
        { label: '本视野判读', value: `已判读 ${answeredCount} 个细胞，共 ${cells.length} 个细胞` },
        { label: '累计成绩', value: `${lab.score} 分 / ${lab.rounds} 次；历史最高累计分 ${lab.best}` },
        { label: '累计正确率', value: lab.rounds ? `${Math.round((lab.score / lab.rounds) * 100)}%` : '尚无判读记录' },
        { label: '当前选择', value: selected ? `细胞 ${selected.id} 号${selectedAnswer ? `，实际为${phases.find((phase) => phase.id === selected.phase)?.name}` : '，待判读'}` : '未选择' },
      ],
      conclusion: lab.rounds
        ? '判读依据是染色体行为与位置，而不是细胞大小。间期细胞数量通常最多；中期看赤道板排列，后期看姐妹染色单体分离，末期看两个新核和细胞板。'
        : '尚未开始判读。点击视野细胞，再根据核膜、染色体排列和细胞板选择时期。',
    });
  }, [seed, answeredCount, cells.length, lab.score, lab.rounds, lab.best, selected, selectedAnswer, onReportData]);

  const choosePhase = (guess: Phase) => {
    if (!selected || selectedAnswer) return;
    const correct = guess === selected.phase;
    const nextScore = lab.score + (correct ? 1 : 0);
    const nextRounds = lab.rounds + 1;
    setAnswered((current) => ({ ...current, [selected.id]: { guess, correct } }));
    setLab({ score: nextScore, rounds: nextRounds, best: Math.max(lab.best, nextScore) });
  };

  const newField = () => setSearchParams({ seed: String(seed >= 999999 ? 1 : seed + 1) });

  return (
    <section className="lab-instrument" aria-label="有丝分裂时期识别显微镜">
      <InstrumentHeader
        index="LAB 04"
        title="根尖分生区判读视野"
        subtitle="点击细胞 · 判断时期 · 自动计分"
        status={<span className="lab-live"><Target size={13} /> 种子 #{seed}</span>}
      />

      <div className="lab-metrics">
        <Metric label="累计得分" value={`${lab.score}`} note="答对 1 个细胞得 1 分" />
        <Metric label="判读轮次" value={`${lab.rounds}`} note={`正确率 ${lab.rounds ? Math.round((lab.score / lab.rounds) * 100) : 0}%`} />
        <Metric label="最佳累计分" value={`${lab.best}`} note="成绩已由实验档案保存" />
      </div>

      <div className="lab-visual lab-visual--mitosis">
        <svg viewBox="0 0 720 448" role="group" aria-label={`洋葱根尖细胞视野，种子 ${seed}。使用 Tab 选择细胞，Enter 或空格确认。`}>
          <defs>
            <radialGradient id="mitosis-light">
              <stop offset="0" stopColor="#fff9ec" />
              <stop offset="1" stopColor="#d8c9dc" />
            </radialGradient>
          </defs>
          <rect width="720" height="448" rx="18" fill="url(#mitosis-light)" />
          {cells.map((cell) => {
            const answer = answered[cell.id];
            const isSelected = selectedId === cell.id;
            return (
              <g
                key={`${seed}-${cell.id}`}
                transform={`translate(${cell.x} ${cell.y}) rotate(${cell.rotation})`}
                className={`mitosis-cell${isSelected ? ' is-selected' : ''}${answer ? (answer.correct ? ' is-correct' : ' is-wrong') : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`细胞 ${cell.id} 号${answer ? `，已判读${answer.correct ? '正确' : '错误'}` : '，点击选择时期'}`}
                onClick={() => setSelectedId(cell.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelectedId(cell.id);
                  }
                }}
              >
                <rect x="-60" y="-58" width="120" height="116" rx="18" fill="transparent" />
                <rect x="-48" y="-42" width="96" height="84" rx="17" className="mitosis-cell__wall" />
                <CellMorphology cell={cell} />
                <text x="-40" y="-27" className="mitosis-cell__number">{cell.id}</text>
                {answer && <g transform="translate(35 -30)"><circle r="10" className={answer.correct ? 'mitosis-answer mitosis-answer--correct' : 'mitosis-answer mitosis-answer--wrong'} /><path d={answer.correct ? 'M-4 0 L-1 4 L5-4' : 'M-4-4 L4 4 M4-4 L-4 4'} className="mitosis-answer-mark" /></g>}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="lab-action-row">
        <button type="button" className="lab-button" onClick={() => setSelectedId(null)}><RefreshCw size={17} /> 刷新本视野</button>
        <button type="button" className="lab-button lab-button--primary" onClick={newField}><Shuffle size={17} /> 新视野</button>
        <span className="lab-action-note">刷新保留相同种子；新视野种子 +1，可用网址中的 seed 复现。</span>
      </div>

      <div className="mitosis-judge" aria-live="polite">
        {selected ? (
          <>
            <div className="lab-subhead">
              <strong>细胞 {selected.id} 号 · 选择所处时期</strong>
              <span>{selectedAnswer ? '已完成判读' : '观察染色体形态与位置'}</span>
            </div>
            <div className="mitosis-phase-buttons">
              {phases.map((phase) => (
                <button key={phase.id} type="button" className="lab-button" disabled={Boolean(selectedAnswer)} onClick={() => choosePhase(phase.id)}>{phase.name}</button>
              ))}
            </div>
            {selectedAnswer && (
              <div className={selectedAnswer.correct ? 'mitosis-feedback mitosis-feedback--correct' : 'mitosis-feedback mitosis-feedback--wrong'} role="status">
                {selectedAnswer.correct ? <Check size={20} /> : <X size={20} />}
                <div>
                  <strong>{selectedAnswer.correct ? '判读正确' : `判读有误，正确答案是${phases.find((phase) => phase.id === selected.phase)?.name}`}</strong>
                  <p>{phases.find((phase) => phase.id === selected.phase)?.clue}</p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="mitosis-empty"><Target size={24} /><div><strong>请选择一个细胞</strong><p>点击视野，或用 Tab 聚焦后按 Enter。判读后显示解析，同一细胞不会重复计分。</p></div></div>
        )}
      </div>
    </section>
  );
}