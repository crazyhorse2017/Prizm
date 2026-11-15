import { useId } from 'react';

export interface MaggieSharkBadgeProps {
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Custom #97AFBD Shark crest badge for designated staff (e.g., Maggie).
 * Displays a sculpted oceanic shark SVG in #97AFBD steel-slate blue with countershaded belly,
 * shortened backward-swept dorsal fin, pectoral fin, crescent tail fluke, gill slits, and tooltip.
 */
export function MaggieSharkBadge({
  size = 15,
  label = 'Maggie',
  className = '',
}: MaggieSharkBadgeProps) {
  const uid = useId().replace(/:/g, '');
  const resolvedLabel = typeof label === 'string' && label.trim() ? label.trim() : 'Maggie';
  const bodyGradId = `prizm-shark-body-${uid}`;
  const bellyGradId = `prizm-shark-belly-${uid}`;
  const finGradId = `prizm-shark-fin-${uid}`;

  return (
    <span
      role="img"
      aria-label={resolvedLabel}
      tabIndex={0}
      className={`prizm-shark-badge relative inline-flex items-center justify-center group align-middle prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97AFBD] rounded-sm ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_1px_4px_rgba(151,175,189,0.5)]"
        aria-hidden="true"
      >
        <defs>
          {/* Primary #97AFBD shark body gradient */}
          <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B8CAD4" />
            <stop offset="48%" stopColor="#97AFBD" />
            <stop offset="100%" stopColor="#6D8796" />
          </linearGradient>

          {/* Countershaded silver-mist belly highlight */}
          <linearGradient id={bellyGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E6EEF2" />
            <stop offset="100%" stopColor="#BFD0DA" />
          </linearGradient>

          {/* Dorsal & pectoral fin shading */}
          <linearGradient id={finGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#97AFBD" />
            <stop offset="100%" stopColor="#5C7584" />
          </linearGradient>
        </defs>

        {/* Swept Dorsal Fin (shortened & curved slightly back) */}
        <path
          d="M9.4 9.0C10.0 7.1 11.3 5.7 13.0 5.3C12.5 6.6 12.6 7.9 13.2 9.1L9.4 9.0Z"
          fill={`url(#${finGradId})`}
        />

        {/* Hydrodynamic Shark Torso, Snout & Crescent Tail Fluke */}
        <path
          d="M2.2 12.2C4.1 9.7 7.6 8.4 11.6 8.5C14.7 8.6 17.3 9.7 19.2 11.1L22.3 7.8C21.9 9.9 21.7 11.2 21.7 12.3C21.7 13.4 21.9 14.7 22.3 16.6L19.1 13.4C17.2 14.7 14.6 15.6 11.5 15.6C7.5 15.6 4.1 14.3 2.2 12.2Z"
          fill={`url(#${bodyGradId})`}
        />

        {/* Countershaded Underbelly */}
        <path
          d="M3.2 12.7C5.2 13.6 8.2 14.1 11.5 14C14.1 13.9 16.4 13.3 18.1 12.5C16.4 14.3 14.1 15.3 11.3 15.3C7.7 15.3 4.8 14.2 3.2 12.7Z"
          fill={`url(#${bellyGradId})`}
          opacity="0.92"
        />

        {/* Swept Pectoral Fin */}
        <path
          d="M9.4 13.2L12.7 13.4L10.3 18.6C9.3 17.2 8.9 15.2 9.4 13.2Z"
          fill={`url(#${finGradId})`}
        />

        {/* Eye & Gill Slits */}
        <circle cx="5.6" cy="11.2" r="0.85" fill="#1E293B" />
        <circle cx="5.4" cy="11.0" r="0.3" fill="#F8FAFC" />
        <path
          d="M7.9 10.6V12.5M9.0 10.5V12.6M10.1 10.6V12.5"
          stroke="#475E6B"
          strokeWidth="0.65"
          strokeLinecap="round"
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
export default MaggieSharkBadge;
