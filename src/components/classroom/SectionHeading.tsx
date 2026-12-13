import type { ReactNode } from 'react';

interface SectionHeadingProps {
  index: string;
  eyebrow: string;
  titleId: string;
  title: string;
  description: string;
  aside?: ReactNode;
}

/** 备课本式的章节抬头：编号、页签与说明共享同一基线。 */
export function SectionHeading({
  index,
  eyebrow,
  titleId,
  title,
  description,
  aside,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-4 border-b-2 border-ink pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={
            'mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full ' +
            'border-2 border-ink bg-butter font-mono text-sm font-bold on-accent'
          }
        >
          {index}
        </span>
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">
            {eyebrow}
          </p>
          <h2
            id={titleId}
            className="mt-1 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
          >
            {title}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink/75 sm:text-base">
            {description}
          </p>
        </div>
      </div>
      {aside && <div className="shrink-0 sm:pb-1">{aside}</div>}
    </div>
  );
}