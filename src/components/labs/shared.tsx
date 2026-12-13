import type { ReactNode } from 'react';

export type LabId = 'pigment' | 'photosynthesis' | 'plasmolysis' | 'mitosis';

export interface LabObservation {
  label: string;
  value: string;
}

export interface LabReportData {
  title: string;
  observations: LabObservation[];
  conclusion: string;
}

export interface LabComponentProps {
  onReportData: (data: LabReportData) => void;
}

interface RangeControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  displayValue?: string;
  hint?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** 统一的大热区滑块：label、读数与键盘方向键均可操作。 */
export function RangeControl({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  displayValue,
  hint,
  disabled = false,
  onChange,
}: RangeControlProps) {
  const hintId = `${id}-hint`;
  return (
    <div className="lab-range">
      <div className="lab-range__label">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} aria-live="polite">
          {displayValue ?? value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-describedby={hint ? hintId : undefined}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="lab-range__scale" aria-hidden="true">
        <span>{min}</span>
        <span>{max}</span>
      </div>
      {hint && (
        <p id={hintId} className="lab-range__hint">
          {hint}
        </p>
      )}
    </div>
  );
}

export function InstrumentHeader({
  index,
  title,
  subtitle,
  status,
}: {
  index: string;
  title: string;
  subtitle: string;
  status?: ReactNode;
}) {
  return (
    <div className="lab-instrument__header">
      <div className="lab-instrument__heading">
        <span className="lab-instrument__index">{index}</span>
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      {status && <div className="lab-instrument__status">{status}</div>}
    </div>
  );
}

export function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="lab-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const decimal = (value: number, digits = 1) =>
  Number.isFinite(value) ? value.toFixed(digits) : '—';