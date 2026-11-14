export interface AdminShieldBadgeProps {
  size?: number;
  className?: string;
}

/**
 * Wordless crimson-red heraldic shield crest for delegated Admin and Moderator staff.
 * Renders a hollow outline SVG with hover and focus-visible tooltip.
 */
export function AdminShieldBadge({ size = 15, className = '' }: AdminShieldBadgeProps) {
  return (
    <span
      role="img"
      aria-label="Admin"
      tabIndex={0}
      className={`relative inline-flex items-center justify-center group align-middle prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-badge)] rounded-sm ${className}`}
    >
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
        style={{ color: 'var(--admin-badge)' }}
      >
        <path d="M12 2.75L4.5 5.8v5.55c0 4.65 3.2 8.95 7.5 10.15 4.3-1.2 7.5-5.5 7.5-10.15V5.8L12 2.75z" />
        <path d="M8.5 10.25L12 13.75l3.5-3.5" />
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
      >
        Admin
      </span>
    </span>
  );
}
