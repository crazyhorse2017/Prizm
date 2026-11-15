import { useId } from 'react';

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const parse = (raw: string) => {
    const clean = raw.replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ] as const;
  };
  const a = parse(hexA);
  const b = parse(hexB);
  if (!a || !b) return hexA;
  const w = Math.max(0, Math.min(1, weightB));
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${toHex(a[0] * (1 - w) + b[0] * w)}${toHex(a[1] * (1 - w) + b[1] * w)}${toHex(a[2] * (1 - w) + b[2] * w)}`;
}

export interface MaggieSharkGlyphProps {
  size?: number;
  color?: string;
  className?: string;
}

/**
 * Pure sculpted oceanic shark SVG glyph for Maggie's Shark preset badge.
 * Uses #97AFBD steel-slate gradient palette by default, or derives harmonious shading
 * when customized to another hex color in Badge Studio.
 */
export function MaggieSharkGlyph({
  size = 15,
  color,
  className = '',
}: MaggieSharkGlyphProps) {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `prizm-shark-body-${uid}`;
  const bellyGradId = `prizm-shark-belly-${uid}`;
  const finGradId = `prizm-shark-fin-${uid}`;

  const normalizedColor = typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color.trim())
    ? color.trim().toUpperCase()
    : '#97AFBD';
  const isDefaultPalette = normalizedColor === '#97AFBD';

  const bodyStart = isDefaultPalette ? '#B8CAD4' : mixHex(normalizedColor, '#FFFFFF', 0.25);
  const bodyMid = normalizedColor;
  const bodyEnd = isDefaultPalette ? '#6D8796' : mixHex(normalizedColor, '#0F172A', 0.3);
  const bellyStart = isDefaultPalette ? '#E6EEF2' : mixHex(normalizedColor, '#FFFFFF', 0.72);
  const bellyEnd = isDefaultPalette ? '#BFD0DA' : mixHex(normalizedColor, '#FFFFFF', 0.38);
  const finEnd = isDefaultPalette ? '#5C7584' : mixHex(normalizedColor, '#0F172A', 0.36);
  const outlineStroke = isDefaultPalette ? '#4E6675' : mixHex(normalizedColor, '#0F172A', 0.45);
  const detailStroke = isDefaultPalette ? '#475E6B' : mixHex(normalizedColor, '#0F172A', 0.52);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-[0_1px_4px_rgba(151,175,189,0.45)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bodyStart} />
          <stop offset="48%" stopColor={bodyMid} />
          <stop offset="100%" stopColor={bodyEnd} />
        </linearGradient>

        <linearGradient id={bellyGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={bellyStart} />
          <stop offset="100%" stopColor={bellyEnd} />
        </linearGradient>

        <linearGradient id={finGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={bodyMid} />
          <stop offset="100%" stopColor={finEnd} />
        </linearGradient>
      </defs>

      <path
        d="M3.2 13.0 A10.5 10.5 0 0 1 4.4 6.5 C3.5 4.2 2.1 2.1 2.1 2.1 C4.0 2.1 5.8 2.6 7.3 3.7 C8.8 2.7 10.5 2.1 12.6 2.1 H20.1 C21.4 2.1 22.0 2.8 22.0 3.9 C22.0 6.8 18.8 9.0 16.9 10.0 L11.1 13.3 A1.94 1.94 0 1 0 13.0 16.8 L20.9 12.3 C20.8 14.3 20.0 16.0 18.9 17.5 C20.9 19.0 21.9 21.9 21.9 21.9 C19.0 21.9 15.3 20.2 15.3 20.2 A9.05 9.05 0 0 1 3.7 14.9 L2.1 14.9 C2.1 14.9 2.5 13.8 3.2 13.0 Z"
        fill={`url(#${bodyGradId})`}
        stroke={outlineStroke}
        strokeWidth="0.55"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      <path
        d="M20.7 6.3 C19.5 6.3 17.8 6.4 16.2 6.8 C14.5 7.2 12.8 8.0 10.2 9.4 C7.9 10.7 6.3 12.5 6.0 14.8 C6.5 17.3 9.2 19.5 14.2 20.0 C11.1 18.5 9.3 16.3 9.7 13.8 C10.0 12.3 11.4 11.1 13.3 10.0 L16.9 8.0 C18.5 7.2 19.8 6.7 20.7 6.3 Z"
        fill={`url(#${bellyGradId})`}
        opacity="0.92"
      />

      <path
        d="M2.1 2.1 C4.0 2.1 5.8 2.6 7.3 3.7 C6.1 4.5 5.1 5.5 4.4 6.5 C3.5 4.2 2.1 2.1 2.1 2.1 Z"
        fill={`url(#${finGradId})`}
      />
      <path
        d="M9.6 9.7 C5.2 10.6 2.8 12.9 2.1 14.9 H6.1 C6.8 12.9 8.1 11.2 9.6 9.7 Z"
        fill={`url(#${finGradId})`}
        stroke={outlineStroke}
        strokeWidth="0.5"
        strokeLinejoin="round"
      />

      <path
        d="M17.2 6.4 C18.8 6.1 20.0 5.6 20.8 4.9"
        stroke={detailStroke}
        strokeWidth="0.55"
        strokeLinecap="round"
      />

      <circle cx="18.1" cy="4.0" r="0.92" fill="#1E293B" />
      <circle cx="17.8" cy="3.75" r="0.32" fill="#F8FAFC" />

      <path
        d="M12.2 3.9 C11.8 4.7 11.8 5.5 12.1 6.3 M13.7 3.7 C13.3 4.5 13.3 5.3 13.6 6.1 M15.2 3.5 C14.8 4.3 14.8 5.1 15.1 5.9"
        stroke={detailStroke}
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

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
  const resolvedLabel = typeof label === 'string' && label.trim() ? label.trim() : 'Maggie';

  return (
    <span
      role="img"
      aria-label={resolvedLabel}
      tabIndex={0}
      className={`prizm-shark-badge relative inline-flex items-center justify-center group align-middle prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97AFBD] rounded-sm ${className}`}
    >
      <MaggieSharkGlyph size={size} />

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
