import { useCallback, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';

export interface CustomSliderProps {
  label?: string;
  ariaLabel?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onChange?: (val: number) => void;
  trackBackground?: string | null;
  showValue?: boolean;
  disabled?: boolean;
  className?: string;
}

export function CustomSlider({
  label,
  ariaLabel,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  onChange,
  trackBackground = null,
  showValue = true,
  disabled = false,
  className = '',
}: CustomSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const clamped = Math.min(max, Math.max(min, Number.isFinite(Number(value)) ? Number(value) : min));
  const pct = max === min ? 0 : ((clamped - min) / (max - min)) * 100;

  const commitFromClientX = useCallback(
    (clientX: number) => {
      if (disabled) return;
      const el = trackRef.current;
      if (!el || !onChange) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const raw = min + ratio * (max - min);
      const snapped = Math.round(raw / step) * step;
      const fixed = Number(Math.min(max, Math.max(min, snapped)).toFixed(step < 1 ? 2 : 0));
      onChange(fixed);
    },
    [disabled, min, max, step, onChange]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    commitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.buttons !== 1 && e.pointerType === 'mouse') return;
    if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    commitFromClientX(e.clientX);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled || !onChange) return;
    let delta = 0;
    const bigStep = (max - min) >= 50 ? step * 5 : step * 2;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -step;
    else if (e.key === 'PageUp') delta = bigStep;
    else if (e.key === 'PageDown') delta = -bigStep;
    else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
      return;
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
      return;
    } else {
      return;
    }
    e.preventDefault();
    const next = Number(Math.min(max, Math.max(min, clamped + delta)).toFixed(step < 1 ? 2 : 0));
    onChange(next);
  };

  return (
    <div className={`space-y-1.5 prizm-ui-noselect select-none ${className}`}>
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs prizm-ui-noselect">
          {label && <span className="font-medium text-[var(--text-secondary)]">{label}</span>}
          {showValue && (
            <span className="font-mono text-[var(--text)] font-medium">
              {clamped}{unit}
            </span>
          )}
        </div>
      )}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel || label || 'Slider control'}
        aria-disabled={disabled || undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
        className={`group relative h-7 flex items-center touch-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <div
          className="w-full h-2.5 rounded-full overflow-hidden border border-[var(--border)] relative prizm-ui-noselect"
          style={{
            background: trackBackground || 'var(--background)',
          }}
        >
          {!trackBackground && (
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${pct}%`,
                backgroundColor: 'var(--accent)',
              }}
            />
          )}
        </div>
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center w-5 h-5 pointer-events-none transition-[left] duration-75 motion-reduce:transition-none"
          style={{
            left: `${pct}%`,
          }}
        >
          <svg
            width={20}
            height={20}
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className={`transition-transform duration-150 motion-reduce:transition-none ${
              disabled
                ? ''
                : 'group-hover:scale-110 group-focus-visible:scale-110 group-active:scale-95'
            }`}
            style={{
              filter:
                'drop-shadow(0 0 1.4px rgba(10, 14, 23, 0.88)) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45))',
            }}
          >
            <polygon
              points="18,4 5,28 31,28"
              stroke="#BBBCBD"
              strokeWidth="2.5"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M18 4V21.5M5 28L18 21.5M31 28L18 21.5"
              stroke="#BBBCBD"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
