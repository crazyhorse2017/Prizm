import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { CustomSlider } from '../ui/CustomSlider.tsx';

/** One labelled slider row. Clicking the value puts it back to its default. */
export function ProSlider({
  label,
  value,
  min = -100,
  max = 100,
  step = 1,
  defaultValue = 0,
  format,
  track,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  format?: (v: number) => string;
  track?: string;
  onChange: (v: number) => void;
}) {
  const shown = format ? format(value) : value > 0 && min < 0 ? `+${value}` : String(value);
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-2">
      <span className="text-sm text-[var(--text)] prizm-ui-noselect">{label}</span>
      <CustomSlider ariaLabel={label} value={value} min={min} max={max} step={step} showValue={false} trackBackground={track || null} onChange={onChange} />
      <button
        type="button"
        onClick={() => onChange(defaultValue)}
        title={`Reset ${label}`}
        className="text-right font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer tabular-nums"
      >
        {shown}
      </button>
    </div>
  );
}

/** A collapsible panel section with an optional reset button. */
export function ProSection({
  title,
  edited,
  onReset,
  defaultOpen = false,
  children,
}: {
  title: string;
  edited?: boolean;
  onReset?: () => void;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = `pro-sec-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section className="border-b border-[var(--border)]">
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="flex-1 flex items-center gap-2 px-4 py-3 text-left text-sm font-medium text-[var(--text)] cursor-pointer hover:bg-[var(--panel)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] prizm-ui-noselect"
        >
          <ChevronDown size={14} className={`text-[var(--text-secondary)] transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden="true" />
          {title}
          {edited ? <span className="w-1.5 h-1.5 bg-[var(--accent)]" aria-label="(edited)" /> : null}
        </button>
        {onReset && edited ? (
          <button
            type="button"
            onClick={onReset}
            aria-label={`Reset ${title}`}
            title={`Reset ${title}`}
            className="w-9 h-9 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <RotateCcw size={14} />
          </button>
        ) : null}
      </div>
      {open ? (
        <div id={id} className="px-4 pb-4 space-y-2.5">
          {children}
        </div>
      ) : null}
    </section>
  );
}

/** A row of mutually exclusive choices (channel tabs, aspect ratios). */
export function ProSegments<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 prizm-ui-noselect">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`px-2.5 min-h-8 text-xs border cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
            value === o.id
              ? 'border-[var(--text)] bg-[var(--text)] text-[var(--background)]'
              : 'border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
