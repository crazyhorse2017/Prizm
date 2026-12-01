import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { apiClient } from '../../utils/apiClient.ts';
import { dateToDayKey } from '../../utils/auditLogDates.ts';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseDayKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatDayHeading(key: string): string {
  const date = parseDayKey(key);
  if (!date) return key;
  const todayKey = dateToDayKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const label = date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  if (key === todayKey) return `Today, ${label}`;
  if (key === dateToDayKey(yesterday)) return `Yesterday, ${label}`;
  return label;
}

/**
 * Date picker for the audit log: a trigger button plus a month calendar popover that marks
 * days with audit entries (counts come from the server in the viewer's local timezone).
 * Selecting a day filters the log to that day; "All dates" clears the filter.
 */
export function AuditLogCalendar({
  value,
  onChange,
  tzOffset,
}: {
  value: string | null;
  onChange: (dayKey: string | null) => void;
  tzOffset: number;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const base = (value && parseDayKey(value)) || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [focusKey, setFocusKey] = useState<string>(() => value || dateToDayKey(new Date()));
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loadingCounts, setLoadingCounts] = useState(false);

  const monthStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const monthEnd = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
  const todayKey = dateToDayKey(new Date());

  // Fetch per-day entry counts for the visible month.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingCounts(true);
    apiClient
      .adminAuditLogDays({ from: dateToDayKey(monthStart), to: dateToDayKey(monthEnd), tzOffset })
      .then((res) => {
        if (!cancelled && res.ok && res.data?.days && typeof res.data.days === 'object') {
          setCounts(res.data.days);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCounts(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, viewMonth.getFullYear(), viewMonth.getMonth(), tzOffset]);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Close on outside click / resize / scroll.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onReflow = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', onReflow);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', onReflow);
    };
  }, [open]);

  // Focus the active day when the panel opens or the focused day changes.
  useEffect(() => {
    if (!open) return;
    const btn = panelRef.current?.querySelector<HTMLButtonElement>(`button[data-day="${focusKey}"]`);
    btn?.focus();
  }, [open, focusKey, viewMonth]);

  const openPanel = () => {
    const base = (value && parseDayKey(value)) || new Date();
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setFocusKey(value || todayKey);
    setAnchor(triggerRef.current?.getBoundingClientRect() || null);
    setOpen(true);
  };

  const moveFocus = (deltaDays: number) => {
    const current = parseDayKey(focusKey) || new Date();
    const next = new Date(current.getFullYear(), current.getMonth(), current.getDate() + deltaDays);
    setFocusKey(dateToDayKey(next));
    if (next.getMonth() !== viewMonth.getMonth() || next.getFullYear() !== viewMonth.getFullYear()) {
      setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const onGridKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) {
      e.preventDefault();
      moveFocus(map[e.key]);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const cur = parseDayKey(focusKey) || new Date();
      const next = new Date(cur.getFullYear(), cur.getMonth() + (e.key === 'PageUp' ? -1 : 1), 1);
      setViewMonth(next);
      setFocusKey(dateToDayKey(next));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const pick = (key: string | null) => {
    onChange(key);
    close();
  };

  // Build a 6-row grid starting on Sunday.
  const firstWeekday = monthStart.getDay();
  const cells: Array<{ key: string; day: number; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1 - firstWeekday + i);
    cells.push({ key: dateToDayKey(d), day: d.getDate(), inMonth: d.getMonth() === monthStart.getMonth() });
  }
  const monthTotal = Object.entries(counts)
    .filter(([k]) => k.startsWith(dateToDayKey(monthStart).slice(0, 7)))
    .reduce((s, [, n]) => s + n, 0);

  const triggerLabel = value
    ? (parseDayKey(value) || new Date()).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'All dates';

  const PANEL_WIDTH = 296;
  const panelLeft = anchor
    ? Math.max(8, Math.min(window.innerWidth - PANEL_WIDTH - 8, anchor.right - PANEL_WIDTH))
    : 8;
  const panelTop = anchor ? anchor.bottom + 6 : 8;

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPanel())}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors prizm-ui-noselect min-h-10 ${
          value
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--background)] text-[var(--text)] hover:border-[var(--accent)]'
        }`}>
        <CalendarDays size={14} />
        <span>{triggerLabel}</span>
      </button>
      {value ? (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Show all dates"
          title="Show all dates"
          className="p-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
        >
          <X size={13} />
        </button>
      ) : null}

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="Choose an audit log date"
              style={{ position: 'fixed', top: panelTop, left: panelLeft, width: PANEL_WIDTH }}
              className="z-[300] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-3 space-y-2 prizm-ui-noselect prizm-modal-enter"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                  aria-label="Previous month"
                  className="p-1.5 rounded-lg hover:bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <ChevronLeft size={15} />
                </button>
                <div className="text-center">
                  <div className="text-xs font-bold text-[var(--text)]" aria-live="polite">
                    {viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {loadingCounts ? 'Loading…' : `${monthTotal} entr${monthTotal === 1 ? 'y' : 'ies'} this month`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                  aria-label="Next month"
                  className="p-1.5 rounded-lg hover:bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-0.5 text-center" aria-hidden="true">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="text-xs font-medium text-[var(--text-secondary)] py-1">
                    {w}
                  </div>
                ))}
              </div>
              <div role="grid" className="grid grid-cols-7 gap-0.5" onKeyDown={onGridKeyDown}>
                {cells.map((cell) => {
                  const count = counts[cell.key] || 0;
                  const selected = value === cell.key;
                  const isToday = cell.key === todayKey;
                  const focused = focusKey === cell.key;
                  const dateLabel = (parseDayKey(cell.key) || new Date()).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  });
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      data-day={cell.key}
                      tabIndex={focused ? 0 : -1}
                      aria-pressed={selected}
                      aria-label={`${dateLabel}, ${count} audit entr${count === 1 ? 'y' : 'ies'}`}
                      onClick={() => pick(cell.key)}
                      onFocus={() => setFocusKey(cell.key)}
                      className={`relative h-9 rounded-lg text-xs font-medium cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                        selected
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-bold'
                          : cell.inMonth
                            ? 'text-[var(--text)] hover:bg-[var(--panel)]'
                            : 'text-[var(--text-secondary)]/50 hover:bg-[var(--panel)]'
                      } ${isToday && !selected ? 'ring-1 ring-[var(--accent)]/60' : ''}`}
                    >
                      {cell.day}
                      {count > 0 ? (
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                            selected ? 'bg-[var(--accent-contrast)]' : 'bg-[var(--accent)]'
                          }`}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => pick(null)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
                >
                  All dates
                </button>
                <button
                  type="button"
                  onClick={() => pick(todayKey)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer min-h-10"
                >
                  Today
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
