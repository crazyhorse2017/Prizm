import { useId } from 'react';

export interface MaggieRoseBadgeProps {
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Custom pink rose crest badge for designated staff (e.g., Maggie).
 * Displays a tactile multi-petal rose SVG with emerald sepal accents and an accessible tooltip.
 */
export function MaggieRoseBadge({
  size = 15,
  label = 'Maggie',
  className = '',
}: MaggieRoseBadgeProps) {
  const uid = useId().replace(/:/g, '');
  const resolvedLabel = typeof label === 'string' && label.trim() ? label.trim() : 'Maggie';
  const outerGradId = `prizm-rose-outer-${uid}`;
  const innerGradId = `prizm-rose-inner-${uid}`;
  const sepalGradId = `prizm-rose-sepal-${uid}`;

  return (
    <span
      role="img"
      aria-label={resolvedLabel}
      tabIndex={0}
      className={`prizm-rose-badge relative inline-flex items-center justify-center group align-middle prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] rounded-sm ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_1px_4px_rgba(236,72,153,0.45)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={outerGradId} cx="42%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#F9A8D4" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#BE185D" />
          </radialGradient>
          <linearGradient id={innerGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="50%" stopColor="#F472B6" />
            <stop offset="100%" stopColor="#DB2777" />
          </linearGradient>
          <linearGradient id={sepalGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {/* Emerald sepal leaves & tiny stem */}
        <path
          d="M12 16.5C9.5 16.5 6.8 17.4 5.5 19.2C7.4 19.8 9.9 19.3 11.4 18.1L12 21.5L12.6 18.1C14.1 19.3 16.6 19.8 18.5 19.2C17.2 17.4 14.5 16.5 12 16.5Z"
          fill={`url(#${sepalGradId})`}
        />

        {/* Outer sculpted petals */}
        <path
          d="M12 3.2C9.2 3.2 7.2 5 6.7 6.8C4.8 7.1 3.7 8.9 4.2 11C4.7 13.4 6.7 15.8 9.2 16.7C10.1 17 11.1 17.1 12 17.1C12.9 17.1 13.9 17 14.8 16.7C17.3 15.8 19.3 13.4 19.8 11C20.3 8.9 19.2 7.1 17.3 6.8C16.8 5 14.8 3.2 12 3.2Z"
          fill={`url(#${outerGradId})`}
        />

        {/* Left & right cupped petals */}
        <path
          d="M6.4 8.6C5.6 10.9 7.1 14 10.1 14.9C10.5 13.4 9.7 11.1 8.1 9.4C7.5 8.8 6.9 8.5 6.4 8.6Z"
          fill={`url(#${innerGradId})`}
          opacity="0.92"
        />
        <path
          d="M17.6 8.6C18.4 10.9 16.9 14 13.9 14.9C13.5 13.4 14.3 11.1 15.9 9.4C16.5 8.8 17.1 8.5 17.6 8.6Z"
          fill={`url(#${innerGradId})`}
          opacity="0.92"
        />

        {/* Inner spiral bud & petal highlight */}
        <path
          d="M12 5.4C9.9 5.4 8.5 7 8.9 9C9.3 10.9 10.8 12.1 12.4 12C14.1 11.9 15.2 10.4 15 8.5C14.8 6.8 13.6 5.4 12 5.4Z"
          fill={`url(#${innerGradId})`}
        />
        <path
          d="M11.6 7C10.7 7.2 10.2 8.1 10.6 9C11 9.8 12 10.1 12.8 9.6C13.5 9.1 13.6 8.1 13 7.4C12.6 7 12.1 6.9 11.6 7Z"
          fill="#FCE7F3"
          opacity="0.72"
        />
      </svg>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
      >
        {resolvedLabel}
      </span>
    </span>
  );
}
