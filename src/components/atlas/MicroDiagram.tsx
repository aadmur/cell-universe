import type { MicroAnimKind, Tint } from '../../content/types';

interface MicroDiagramProps {
  kind: MicroAnimKind;
  tint: Tint;
  name: string;
}

function FlowBeads() {
  return (
    <g className="micro-flow__beads">
      {[0, 1, 2].map((item) => (
        <circle key={item} className={`micro-bead micro-bead--${item + 1}`} cx="72" cy="98" r="7" />
      ))}
    </g>
  );
}

export function MicroDiagram({ kind, tint, name }: MicroDiagramProps) {
  return (
    <svg
      className="micro-diagram"
      data-kind={kind}
      data-tint={tint}
      viewBox="0 0 320 190"
      role="img"
      aria-label={`${name}的程序化动态剖面示意`}
    >
      <path className="micro-grid" d="M20 35H300M20 95H300M20 155H300M60 18V172M160 18V172M260 18V172" />
      <path className="micro-cross" d="M25 25h16M33 17v16M279 165h16M287 157v16" />

      {kind === 'breathe' && (
        <g className="micro-breathe">
          <path className="micro-outline" d="M75 95C75 43 115 29 160 29s85 14 85 66-40 66-85 66-85-14-85-66Z" />
          <ellipse className="micro-fill micro-breathe__inner" cx="160" cy="98" rx="58" ry="45" />
          <path className="micro-detail" d="M115 97c25-22 64 23 94-3M127 118c23-13 43 12 67-2" />
        </g>
      )}

      {kind === 'gate' && (
        <g>
          <path className="micro-membrane" d="M42 74c55-28 94 28 142 0s72 9 94 0M42 112c55-28 94 28 142 0s72 9 94 0" />
          <g className="micro-gate">
            <rect className="micro-fill" x="140" y="55" width="15" height="82" rx="7" />
            <rect className="micro-fill" x="168" y="55" width="15" height="82" rx="7" />
          </g>
          <FlowBeads />
        </g>
      )}

      {kind === 'flow' && (
        <g>
          <path className="micro-outline" d="M46 119c30-71 63 43 102-24s71 53 126-20" />
          <path className="micro-detail" d="M48 137c31-62 66 39 103-22s70 47 121-17" />
          <FlowBeads />
          <path className="micro-thread" d="M181 77q18-22 35 0t35 0" />
        </g>
      )}

      {kind === 'flicker' && (
        <g>
          <rect className="micro-fill" x="63" y="48" width="194" height="96" rx="48" />
          <path className="micro-outline" d="M63 96h194" />
          <path className="micro-detail" d="M91 97l17-24 20 47 21-48 21 48 21-48 21 47 19-22" />
            {[0, 1, 2, 3].map((item) => (
            <path
              key={item}
              className={`micro-spark micro-spark--${item + 1}`}
              d="M0-8 3-2 9 0 3 3 0 9-3 3-9 0-3-2Z"
              transform={`translate(${105 + item * 38} ${38 + (item % 2) * 116})`}
            />
          ))}
        </g>
      )}

      {(kind === 'spin' || kind === 'ring') && (
        <g className="micro-spin">
          <circle className="micro-fill" cx="160" cy="95" r="61" />
          <circle className="micro-outline" cx="160" cy="95" r="44" />
          <circle className="micro-detail" cx="160" cy="95" r="23" />
          {[0, 1, 2, 3, 4, 5].map((item) => {
            const angle = (item * Math.PI) / 3;
            return (
              <circle
                key={item}
                className="micro-orbit-dot"
                cx={160 + Math.cos(angle) * 52}
                cy={95 + Math.sin(angle) * 52}
                r="7"
              />
            );
          })}
        </g>
      )}

      {kind === 'stack' && (
        <g>
          <ellipse className="micro-fill" cx="160" cy="96" rx="119" ry="63" />
          <path className="micro-outline" d="M55 111c58-28 141 31 211-11" />
          {[0, 1, 2].map((stack) => (
            <g
              key={stack}
              className="micro-stack"
              transform={`translate(${105 + stack * 55} ${72 + (stack % 2) * 13})`}
            >
              {[0, 1, 2, 3].map((line) => (
                <path key={line} d={`M-18 ${line * 9}h36`} />
              ))}
            </g>
          ))}
          <FlowBeads />
        </g>
      )}

      {kind === 'divide' && (
        <g>
          <path
            className="micro-fill"
            d="M157 38C104 13 52 47 52 95s52 82 105 57M163 38c53-25 105 9 105 57s-52 82-105 57"
          />
          <path
            className="micro-outline"
            d="M157 38C104 13 52 47 52 95s52 82 105 57M163 38c53-25 105 9 105 57s-52 82-105 57"
          />
          <path className="micro-cell-plate" d="M160 48v94" />
          {[0, 1, 2, 3, 4].map((item) => (
            <circle key={item} className="micro-vesicle" cx="160" cy={62 + item * 17} r="6" />
          ))}
        </g>
      )}

      {kind === 'drift' && (
        <g>
          <path
            className="micro-outline"
            d="M48 96c0-53 40-72 83-45s68 29 96 2 48 26 21 64-75 50-113 22-87 10-87-43Z"
          />
          <g className="micro-drift micro-drift--one">
            <ellipse className="micro-fill" cx="90" cy="68" rx="25" ry="13" />
            <path className="micro-detail" d="M75 68h30" />
          </g>
          <g className="micro-drift micro-drift--two">
            <rect className="micro-fill" x="174" y="99" width="42" height="22" rx="11" />
            <path className="micro-detail" d="M182 110l7-6 7 12 7-12 7 6" />
          </g>
          <circle className="micro-orbit-dot" cx="140" cy="143" r="7" />
        </g>
      )}

      {kind === 'trio' && (
        <g className="micro-trio">
          {[
            { x: 82, c: 'one' },
            { x: 160, c: 'two' },
            { x: 238, c: 'three' },
          ].map(({ x, c }) => (
            <g key={c} className={`micro-trio__${c}`} transform={`translate(${x} 95)`}>
              <ellipse rx="31" ry="57" />
              <path d="M-15-20h30M-15-7h30M-15 6h30M-15 19h30" />
            </g>
          ))}
        </g>
      )}
      <text className="micro-caption" x="22" y="177">LIVE SPECIMEN / NOT TO SCALE</text>
    </svg>
  );
}