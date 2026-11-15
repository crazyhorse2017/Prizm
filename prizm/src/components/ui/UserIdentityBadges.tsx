import { resolveIdentityBadges } from '../../utils/plans.ts';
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

/**
 * Renders the canonical identity crest and optional Plus/Pro crown for any user object.
 * Strictly avoids duplicating badges (e.g., Owner/Admin/Maggie never render an extra Crown).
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

  if (!crest && !shouldShowCrown) {
    return null;
  }

  const resolvedCrownSize = crownSize ?? Math.max(10, size - 4);

  return (
    <span className={`inline-flex items-center gap-1 shrink-0 ${className}`}>
      {crest === 'owner' ? <OwnerGemBadge size={size} /> : null}
      {crest === 'maggie_rose' || crest === 'custom_shark' ? (
        <MaggieSharkBadge size={size} label={crestLabel || 'Maggie'} />
      ) : null}
      {crest === 'moderator' ? <AdminShieldBadge size={size} variant="moderator" /> : null}
      {crest === 'admin' ? <AdminShieldBadge size={size} variant="admin" /> : null}
      {shouldShowCrown ? (
        <CrownBadge label={crownLabel || 'Pro'} size={resolvedCrownSize} />
      ) : null}
    </span>
  );
}
