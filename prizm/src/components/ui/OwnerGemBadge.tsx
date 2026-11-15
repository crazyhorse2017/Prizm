export interface OwnerGemGlyphProps {
  size?: number;
  color?: string;
  className?: string;
}

/**
 * Pure geometric sapphire diamond SVG glyph for the Owner preset badge.
 */
export function OwnerGemGlyph({
  size = 16,
  color = 'var(--owner-badge)',
  className = '',
}: OwnerGemGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={{ color }}
    >
      <polygon points="6,4 18,4 22,9.5 12,21 2,9.5" />
      <line x1="2" y1="9.5" x2="22" y2="9.5" />
      <polyline points="6,4 9,9.5 12,21" />
      <polyline points="18,4 15,9.5 12,21" />
      <polyline points="9,9.5 12,4 15,9.5" />
    </svg>
  );
}

export interface OwnerGemBadgeProps {
  size?: number;
  className?: string;
}

/**
 * Wordless geometric sapphire diamond crest for the platform Owner.
 * Renders an adaptive sapphire outline SVG with hover and focus-visible tooltip.
 */
export function OwnerGemBadge({ size = 16, className = '' }: OwnerGemBadgeProps) {
  return (
    <span
      role="img"
      aria-label="Owner"
      tabIndex={0}
      className={`relative inline-flex items-center justify-center group align-middle prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--owner-badge)] rounded-sm ${className}`}
    >
      <OwnerGemGlyph size={size} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
      >
        Owner
      </span>
    </span>
  );
}
