import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface TooltipPosition {
  left: number;
  top: number;
  above: boolean;
}

export interface BadgeTooltipProps {
  /** Tooltip text shown on hover / keyboard focus. Also used as the accessible label. */
  label: string;
  children: ReactNode;
  className?: string;
  /** Tailwind focus ring color class, e.g. `focus-visible:ring-[var(--accent)]`. */
  ringClass?: string;
}

const TOOLTIP_EST_HEIGHT = 30;
const EDGE_MARGIN = 8;
const HALF_TOOLTIP_CLAMP = 90;

/**
 * Wraps a badge glyph with an unhighlighted hover/focus tooltip.
 * The tooltip is portaled to `document.body` with fixed positioning, so it is never
 * clipped by scroll areas, cards, or overflow-hidden headers (e.g. the DMs thread header).
 * It opens DOWNWARD by default and only flips upward when there is no room below.
 */
export function BadgeTooltip({
  label,
  children,
  className = '',
  ringClass = 'focus-visible:ring-[var(--accent)]',
}: BadgeTooltipProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<TooltipPosition | null>(null);

  const show = useCallback(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const noRoomBelow = rect.bottom + TOOLTIP_EST_HEIGHT + EDGE_MARGIN > window.innerHeight;
    const roomAbove = rect.top > TOOLTIP_EST_HEIGHT + EDGE_MARGIN;
    const above = noRoomBelow && roomAbove;
    const center = rect.left + rect.width / 2;
    const left = Math.max(
      HALF_TOOLTIP_CLAMP,
      Math.min(window.innerWidth - HALF_TOOLTIP_CLAMP, center)
    );
    setPos({
      left,
      top: above ? rect.top - 6 : rect.bottom + 6,
      above,
    });
  }, []);

  const hide = useCallback(() => setPos(null), []);

  useEffect(() => {
    if (!pos) return;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [pos, hide]);

  return (
    <span
      ref={ref}
      role="img"
      aria-label={label}
      tabIndex={0}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      className={`relative inline-flex items-center justify-center align-middle shrink-0 prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 ${ringClass} rounded-sm ${className}`}
    >
      {children}
      {pos && typeof document !== 'undefined'
        ? createPortal(
            <span
              aria-hidden="true"
              style={{
                position: 'fixed',
                left: pos.left,
                top: pos.top,
                transform: pos.above ? 'translate(-50%, -100%)' : 'translateX(-50%)',
              }}
              className="pointer-events-none z-[300] px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg"
            >
              {label}
            </span>,
            document.body
          )
        : null}
    </span>
  );
}
