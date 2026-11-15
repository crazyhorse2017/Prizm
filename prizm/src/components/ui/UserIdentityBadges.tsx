import { Eye } from 'lucide-react';
import { getPublicBadgeTooltip } from '../../utils/badgeIcons.ts';
import { resolveIdentityBadges, sortAssignedBadges } from '../../utils/plans.ts';
import type { UserAssignedBadge } from '../../types/prizm.ts';
import { OwnerGemBadge } from './OwnerGemBadge.tsx';
import { AdminShieldBadge } from './AdminShieldBadge.tsx';
import { MaggieSharkBadge } from './MaggieSharkBadge.tsx';
import { CrownBadge } from './CrownBadge.tsx';
import { BadgeGlyphIcon } from './badgeIconRegistry.tsx';

export { getPublicBadgeTooltip };

export interface UserIdentityBadgesProps {
  user: any;
  size?: number;
  crownSize?: number;
  showCrown?: boolean;
  className?: string;
}

/**
 * Renders any preset or catalog badge as an unhighlighted icon with an optional hover tooltip.
 */
export function PublicBadgeIcon({
  badge,
  size = 15,
  className = '',
}: {
  badge: Pick<
    UserAssignedBadge,
    'badgeId' | 'svgMarkup' | 'iconName' | 'colorHex' | 'description' | 'customLabel'
  >;
  size?: number;
  className?: string;
}) {
  const tooltipText = getPublicBadgeTooltip(badge);
  const glyph = (
    <BadgeGlyphIcon
      svgMarkup={badge.svgMarkup}
      iconName={badge.iconName}
      colorHex={badge.colorHex}
      size={size}
    />
  );

  if (!tooltipText) {
    return (
      <span
        className={`inline-flex items-center justify-center align-middle shrink-0 prizm-ui-noselect ${className}`}
      >
        {glyph}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={tooltipText}
      tabIndex={0}
      className={`relative inline-flex items-center justify-center group align-middle shrink-0 prizm-ui-noselect focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm ${className}`}
    >
      {glyph}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
      >
        {tooltipText}
      </span>
    </span>
  );
}

/**
 * Renders a user's rank-sorted public badges (editable presets & custom icons), optional Plus/Pro crown,
 * fallback crest when assignedBadges is unavailable on partial objects, and staff-only Watchlist indicator.
 */
export function UserIdentityBadges({
  user,
  size = 15,
  crownSize,
  showCrown = true,
  className = '',
}: UserIdentityBadgesProps) {
  const { crest, crestLabel, showCrown: shouldShowCrown, crownLabel } = resolveIdentityBadges(
    user,
    { showCrown }
  );

  const hasExplicitAssigned = Array.isArray(user?.assignedBadges);
  const customAssigned = sortAssignedBadges(user?.assignedBadges);
  const showCrestFallback = Boolean(crest) && !hasExplicitAssigned;
  const showWatchlist = Boolean(user?.watchlisted);

  if (!showCrestFallback && !shouldShowCrown && customAssigned.length === 0 && !showWatchlist) {
    return null;
  }

  const resolvedCrownSize = crownSize ?? Math.max(10, size - 4);

  return (
    <span className={`inline-flex items-center flex-wrap gap-1.5 shrink-0 ${className}`}>
      {showCrestFallback && crest === 'owner' ? <OwnerGemBadge size={size} /> : null}
      {showCrestFallback && (crest === 'maggie_rose' || crest === 'custom_shark') ? (
        <MaggieSharkBadge size={size} label={crestLabel || 'Maggie'} />
      ) : null}
      {showCrestFallback && crest === 'moderator' ? (
        <AdminShieldBadge size={size} variant="moderator" />
      ) : null}
      {showCrestFallback && crest === 'admin' ? (
        <AdminShieldBadge size={size} variant="admin" />
      ) : null}
      {customAssigned.map((b) => (
        <PublicBadgeIcon key={b.badgeId} badge={b} size={size} />
      ))}
      {shouldShowCrown ? (
        <CrownBadge label={crownLabel || 'Pro'} size={resolvedCrownSize} />
      ) : null}
      {showWatchlist ? (
        <span
          title="Watchlisted user (visible only to staff)"
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none bg-amber-500/20 text-amber-300 border border-amber-400/50 shrink-0"
        >
          <Eye size={10} />
          <span>Watchlist</span>
        </span>
      ) : null}
    </span>
  );
}
