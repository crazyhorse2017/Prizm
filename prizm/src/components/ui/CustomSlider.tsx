import React from 'react';

interface CustomSliderProps {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  trackBackground?: string;
  onChange: (value: number) => void;
}

export const CustomSlider: React.FC<CustomSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  trackBackground,
  onChange,
}) => {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  const computedBg =
    trackBackground ??
    `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, var(--panel) ${pct}%, var(--panel) 100%)`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium text-[var(--text-secondary)]">
          {label}
        </label>
        <span className="font-mono tabular-nums font-medium text-[var(--text)]">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="prizm-slider"
        style={{ background: computedBg }}
        aria-label={label}
      />
    </div>
  );
};
