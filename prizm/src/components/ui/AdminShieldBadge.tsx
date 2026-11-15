export interface AdminShieldGlyphProps {
  size?: number;
  variant?: 'admin' | 'moderator';
  color?: string;
  className?: string;
}

/**
 * Pure chevron-shield SVG glyph for Admin and Moderator preset badges.
 */
export function AdminShieldGlyph({
  size = 15,
  variant = 'admin',
  color,
  className = '',
}: AdminShieldGlyphProps) {
  const defaultColor = variant === 'moderator' ? 'var(--moderator-badge)' : 'var(--admin-badge)';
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
      style={{ color: color || defaultColor }}
    >
      <path d="M12 2.75L4.5 5.8v5.55c0 4.65 3.2 8.95 7.5 10.15 4.3-1.2 7.5-5.5 7.5-10.15V5.8L12 2.75z" />
      <path d="M8.5 10.25L12 13.75l3.5-3.5" />
    </svg>
  );
}

export interface AdminShieldBadgeProps {
  size?: number;
  variant?: 'admin' | 'moderator';
  className?: string;
}

/**
 * Heraldic shield crest for delegated Admin (crimson) and Moderator (emerald) staff.
 * Renders a hollow outline SVG with hover and focus-visible tooltip.
 */
export function AdminShieldBadge({
  size = 15,
  variant = 'admin',
  className = '',
}: AdminShieldBadgeProps) {
  const isModerator = variant === 'moderator';
  const label = isModerator ? 'Moderator' : 'Admin';
  const ringClass = isModerator
    ? 'focus-visible:ring-[var(--moderator-badge)]'
    : 'focus-visible:ring-[var(--admin-badge)]';

  return (
    <span
      role="img"
      aria-label={label}
      tabIndex={0}
      className={`relative inline-flex items-center justify-center group align-middle prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 ${ringClass} rounded-sm ${className}`}
    >
      <AdminShieldGlyph size={size} variant={variant} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
      >
        {label}
      </span>
    </span>
  );
}
