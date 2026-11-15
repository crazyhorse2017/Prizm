import React from 'react';
import {
  Award,
  Crown,
  Eye,
  Flame,
  Gem,
  Heart,
  Shield,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { resolveIdentityBadges, sortAssignedBadges } from '../../utils/plans.ts';
import { parseBadgeSvgSpec } from '../../utils/svgBadge.ts';
import type { UserAssignedBadge } from '../../types/prizm.ts';
import { OwnerGemBadge } from './OwnerGemBadge.tsx';
import { AdminShieldBadge } from './AdminShieldBadge.tsx';
import { MaggieSharkBadge } from './MaggieSharkBadge.tsx';
import { CrownBadge } from './CrownBadge.tsx';

export interface UserIdentityBadgesProps {
  user: any;
  size?: number;
  crownSize?: number;
  showCrown?: boolean;
  className?: string;
}

const BADGE_ICON_COMPONENTS: Record<string, any> = {
  award: Award,
  star: Star,
  sparkles: Sparkles,
  shield: Shield,
  flame: Flame,
  heart: Heart,
  zap: Zap,
  crown: Crown,
  gem: Gem,
  eye: Eye,
};

function SafeBadgeGraphic({
  badge,
  size,
}: {
  badge: UserAssignedBadge;
  size: number;
}) {
  const spec = badge.svgMarkup ? parseBadgeSvgSpec(badge.svgMarkup) : null;
  if (spec) {
    return (
      <svg
        width={size}
        height={size}
        viewBox={spec.viewBox}
        {...spec.rootProps}
        aria-hidden="true"
        className="shrink-0"
      >
        {spec.shapes.map((shape, idx) =>
          React.createElement(shape.tag, { key: idx, ...shape.props })
        )}
      </svg>
    );
  }

  const IconComp = BADGE_ICON_COMPONENTS[String(badge.iconName || 'award').toLowerCase()] || Award;
  return <IconComp size={Math.max(10, size - 3)} strokeWidth={2.2} />;
}

/**
 * Renders the canonical identity crest, optional Plus/Pro crown, up to 3 rank-sorted
 * custom badges, and (for staff viewers only) the Watchlist badge.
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

  const customAssigned = sortAssignedBadges(user?.assignedBadges);
  const showWatchlist = Boolean(user?.watchlisted);

  if (!crest && !shouldShowCrown && customAssigned.length === 0 && !showWatchlist) {
    return null;
  }

  const resolvedCrownSize = crownSize ?? Math.max(10, size - 4);
  const pillGlyphSize = Math.max(11, size - 2);

  return (
    <span className={`inline-flex items-center flex-wrap gap-1 shrink-0 ${className}`}>
      {crest === 'owner' ? <OwnerGemBadge size={size} /> : null}
      {crest === 'maggie_rose' || crest === 'custom_shark' ? (
        <MaggieSharkBadge size={size} label={crestLabel || 'Maggie'} />
      ) : null}
      {crest === 'moderator' ? <AdminShieldBadge size={size} variant="moderator" /> : null}
      {crest === 'admin' ? <AdminShieldBadge size={size} variant="admin" /> : null}
      {shouldShowCrown ? (
        <CrownBadge label={crownLabel || 'Pro'} size={resolvedCrownSize} />
      ) : null}
      {customAssigned.map((b) => {
        const displayLabel = b.customLabel || b.name;
        return (
          <span
            key={b.badgeId}
            title={b.description ? `${displayLabel} — ${b.description}` : displayLabel}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none border shrink-0"
            style={{
              backgroundColor: b.bgHex || '#1F1B2E',
              color: b.colorHex || '#8B75C9',
              borderColor: `${b.colorHex || '#8B75C9'}55`,
            }}
          >
            <SafeBadgeGraphic badge={b} size={pillGlyphSize} />
            <span className="max-w-[84px] truncate">{displayLabel}</span>
          </span>
        );
      })}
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
