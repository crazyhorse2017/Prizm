import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface CustomSelectProps {
  label?: string;
  value: string;
  options?: (string | SelectOption)[];
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** Accessible name for the trigger button when there is no visible label. */
  ariaLabel?: string;
}

export function CustomSelect({
  label,
  value,
  options = [],
  onChange,
  placeholder = 'Select...',
  className = '',
  ariaLabel,
}: CustomSelectProps) {
  const [open, setOpen] = useState<boolean>(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const normalized: SelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );
  const current = normalized.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative prizm-ui-noselect ${className}`}>
      {label && (
        <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 prizm-ui-noselect">
          {label}
        </div>
      )}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-label={ariaLabel || label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer text-left prizm-ui-noselect min-h-10"
      >
        <span className="truncate">{current ? current.label : placeholder}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[var(--text-secondary)] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-50 left-0 right-0 mt-1.5 max-h-60 overflow-y-auto rounded-xl bg-[var(--panel)] border border-[var(--border)] shadow-2xl p-1 prizm-modal-enter prizm-ui-noselect"
        >
          {normalized.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer prizm-ui-noselect min-h-10 ${
                    selected
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                      : 'text-[var(--text)] hover:bg-[var(--surface)]'
                  }`}>
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check size={15} className="shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
