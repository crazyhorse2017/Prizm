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
  if (badge.svgMarkup && typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(badge.svgMarkup, 'image/svg+xml');
      const svgEl = doc.documentElement;
      if (svgEl && svgEl.tagName.toLowerCase() === 'svg') {
        const viewBox = svgEl.getAttribute('viewBox') || '0 0 24 24';
        const allowedTags = new Set(['path', 'circle', 'rect', 'polygon', 'polyline', 'line']);
        const nodes: React.ReactNode[] = [];
        let idx = 0;
        svgEl.childNodes.forEach((child) => {
          if (child.nodeType !== 1) return;
          const el = child as Element;
          const tag = el.tagName.toLowerCase();
          if (!allowedTags.has(tag)) return;
          const commonProps: Record<string, any> = { key: idx++ };
          for (const attr of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity']) {
            const val = el.getAttribute(attr);
            if (val !== null) {
              const reactKey =
                attr === 'stroke-width'
                  ? 'strokeWidth'
                  : attr === 'stroke-linecap'
                    ? 'strokeLinecap'
                    : attr === 'stroke-linejoin'
                      ? 'strokeLinejoin'
                      : attr;
              commonProps[reactKey] = val;
            }
          }
          if (!commonProps.fill && !commonProps.stroke) {
            commonProps.fill = 'currentColor';
          }
          if (tag === 'path') {
            const d = el.getAttribute('d');
            if (d) nodes.push(<path {...commonProps} d={d} />);
          } else if (tag === 'circle') {
            nodes.push(
              <circle
                {...commonProps}
                cx={el.getAttribute('cx') || '12'}
                cy={el.getAttribute('cy') || '12'}
                r={el.getAttribute('r') || '4'}
              />
            );
          } else if (tag === 'rect') {
            nodes.push(
              <rect
                {...commonProps}
                x={el.getAttribute('x') || '0'}
                y={el.getAttribute('y') || '0'}
                width={el.getAttribute('width') || '12'}
                height={el.getAttribute('height') || '12'}
                rx={el.getAttribute('rx') || undefined}
              />
            );
          } else if (tag === 'polygon') {
            const pts = el.getAttribute('points');
            if (pts) nodes.push(<polygon {...commonProps} points={pts} />);
          } else if (tag === 'polyline') {
            const pts = el.getAttribute('points');
            if (pts) nodes.push(<polyline {...commonProps} points={pts} />);
          } else if (tag === 'line') {
            nodes.push(
              <line
                {...commonProps}
                x1={el.getAttribute('x1') || '0'}
                y1={el.getAttribute('y1') || '0'}
                x2={el.getAttribute('x2') || '24'}
                y2={el.getAttribute('y2') || '24'}
              />
            );
          }
        });
        if (nodes.length > 0) {
          return (
            <svg
              width={size}
              height={size}
              viewBox={viewBox}
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              {nodes}
            </svg>
          );
        }
      }
    } catch {
      // fallback to Lucide icon
    }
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
