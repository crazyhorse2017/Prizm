import { useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  Megaphone,
  Sparkles,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { normalizeHex } from '../utils/colorMath.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import {
  filterVisibleAnnouncements,
  isSafeAnnouncementUrl,
  markAnnouncementDismissed,
  readDismissedAnnouncementMap,
} from '../utils/siteStateHelpers.ts';
import { MentionText } from './ui/MentionText.tsx';
import { UserIdentityBadges } from './ui/UserIdentityBadges.tsx';
import type { AnnouncementLayout, AnnouncementRecord } from '../types/prizm.ts';

export interface AnnouncementBannerProps {
  previewAnnouncement?: AnnouncementRecord | null;
  previewMode?: boolean;
}

function resolveColorStyle(hex: string | undefined, fallback: string): string {
  const normalized = hex ? normalizeHex(hex) : null;
  return normalized || fallback;
}

function getTitleSizeClass(scale?: 'sm' | 'md' | 'lg', layout?: AnnouncementLayout): string {
  if (scale === 'sm') return 'text-sm sm:text-base';
  if (scale === 'lg') return 'text-lg sm:text-xl';
  if (scale === 'md') return 'text-base sm:text-lg';
  return layout === 'alert_strip' ? 'text-sm sm:text-base' : 'text-base sm:text-lg';
}

function getLayoutBadgeIcon(layout: AnnouncementLayout) {
  if (layout === 'alert_strip') return AlertTriangle;
  if (layout === 'changelog') return FileText;
  if (layout === 'accent_card') return Sparkles;
  return Megaphone;
}

function getInitials(name: string): string {
  const parts = String(name || 'P').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'PZ').toUpperCase();
}

export function AnnouncementBanner({
  previewAnnouncement = null,
  previewMode = false,
}: AnnouncementBannerProps) {
  const { announcements, setActiveColor, showToast, openUserProfile } = usePrizm();
  const [dismissedMap, setDismissedMap] = useState<Record<string, string>>(() =>
    readDismissedAnnouncementMap()
  );

  const visibleItems: AnnouncementRecord[] = previewAnnouncement
    ? [previewAnnouncement]
    : filterVisibleAnnouncements(announcements, dismissedMap);

  if (visibleItems.length === 0) {
    return null;
  }

  const handleDismiss = (item: AnnouncementRecord) => {
    if (previewMode || !item.dismissible) return;
    const nextMap = markAnnouncementDismissed(item.id, item.updatedAt);
    setDismissedMap(nextMap);
  };

  const handleSwatchClick = async (hex: string) => {
    const normalized = normalizeHex(hex);
    if (!normalized) return;
    setActiveColor(normalized);
    await copyTextToClipboard(normalized);
    showToast(`Copied ${normalized} & loaded into active studio color`, 'success');
  };

  return (
    <section
      aria-label={previewMode ? 'Announcement preview' : 'Announcements'}
      className={previewMode ? 'space-y-3' : 'mb-6 space-y-3'}
    >
      {visibleItems.map((item) => {
        const styleCfg = item.style || { layout: 'hero_banner' };
        const layout: AnnouncementLayout = styleCfg.layout || 'hero_banner';
        const surfaceBg = resolveColorStyle(styleCfg.surfaceBg, 'var(--panel)');
        const gradientEnd = styleCfg.gradientEnd ? normalizeHex(styleCfg.gradientEnd) : null;
        const borderColor = resolveColorStyle(styleCfg.borderColor, 'var(--border)');
        const accentColor = resolveColorStyle(styleCfg.accentColor, 'var(--accent)');
        const textColor = resolveColorStyle(styleCfg.textColor, 'var(--text)');
        const mutedTextColor = resolveColorStyle(styleCfg.mutedTextColor, 'var(--text-secondary)');

        const backgroundStyle = gradientEnd
          ? `linear-gradient(135deg, ${surfaceBg} 0%, ${gradientEnd} 100%)`
          : surfaceBg;

        const containerStyle: Record<string, string> = {
          background: backgroundStyle,
          borderColor,
          color: textColor,
        };
        if (layout === 'accent_card') {
          containerStyle.borderLeftWidth = '4px';
          containerStyle.borderLeftColor = accentColor;
        } else if (layout === 'alert_strip') {
          containerStyle.borderBottomWidth = '2px';
          containerStyle.borderBottomColor = accentColor;
        }

        const BadgeIcon = getLayoutBadgeIcon(layout);
        const titleClass = getTitleSizeClass(styleCfg.titleScale, layout);
        const safeCta =
          Boolean(item.ctaLabel?.trim()) &&
          Boolean(item.ctaUrl?.trim()) &&
          isSafeAnnouncementUrl(item.ctaUrl);
        const isExternalCta = safeCta && /^https?:\/\//i.test(item.ctaUrl.trim());
        const colors = Array.isArray(item.colors)
          ? item.colors.map((c) => normalizeHex(c)).filter(Boolean) as string[]
          : [];
        const showAuthor = styleCfg.showAuthor !== false && Boolean(item.author);

        if (layout === 'alert_strip') {
          return (
            <div
              key={item.id}
              className="rounded-xl border px-4 py-3 shadow-sm transition-colors"
              style={containerStyle}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <span
                    className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border"
                    style={{
                      backgroundColor: `${accentColor}1F`,
                      borderColor: `${accentColor}4D`,
                      color: accentColor,
                    }}
                  >
                    <BadgeIcon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.badgeLabel ? (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium uppercase tracking-wider border"
                          style={{
                            backgroundColor: `${accentColor}24`,
                            borderColor: `${accentColor}55`,
                            color: accentColor,
                          }}
                        >
                          {item.badgeLabel}
                        </span>
                      ) : null}
                      <h3 className={`font-medium leading-snug ${titleClass}`}>{item.title}</h3>
                    </div>
                    {item.body ? (
                      <p className="text-xs sm:text-sm mt-0.5 leading-relaxed" style={{ color: mutedTextColor }}>
                        <MentionText
                          text={item.body}
                          mentionedUsernames={item.mentionedUsernames}
                        />
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {colors.slice(0, 5).map((hex, idx) => (
                    <button
                      key={`${hex}-${idx}`}
                      type="button"
                      onClick={() => handleSwatchClick(hex)}
                      title={`Copy ${hex} & apply to studio`}
                      className="w-6 h-6 rounded-md border border-white/20 shadow-xs hover:scale-110 transition-transform cursor-pointer"
                      style={{ backgroundColor: hex }}
                      aria-label={`Select announcement color ${hex}`}
                    />
                  ))}
                  {safeCta ? (
                    <a
                      href={item.ctaUrl.trim()}
                      target={isExternalCta ? '_blank' : undefined}
                      rel={isExternalCta ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: accentColor,
                        color: '#0D0E12',
                      }}
                    >
                      <span>{item.ctaLabel}</span>
                      {isExternalCta ? <ExternalLink size={12} /> : null}
                    </a>
                  ) : null}
                  {item.dismissible && !previewMode ? (
                    <button
                      type="button"
                      onClick={() => handleDismiss(item)}
                      aria-label={`Dismiss ${item.title}`}
                      className="p-1.5 rounded-lg border border-white/15 hover:bg-white/10 transition-colors cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                      style={{ color: mutedTextColor }}
                    >
                      <X size={14} />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        }

        const paddingClass = layout === 'hero_banner' ? 'p-5 sm:p-6' : 'p-4 sm:p-5';

        return (
          <article
            key={item.id}
            className={`rounded-2xl border shadow-sm transition-colors ${paddingClass}`}
            style={containerStyle}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium uppercase tracking-wider border"
                    style={{
                      backgroundColor: `${accentColor}24`,
                      borderColor: `${accentColor}55`,
                      color: accentColor,
                    }}
                  >
                    <BadgeIcon size={12} />
                    <span>{item.badgeLabel || (layout === 'changelog' ? 'Changelog' : 'Announcement')}</span>
                  </span>
                  {layout === 'changelog' && item.updatedAt ? (
                    <span className="text-xs font-mono" style={{ color: mutedTextColor }}>
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </span>
                  ) : null}
                </div>

                <h3
                  className={`font-medium tracking-tight leading-snug ${titleClass} ${
                    layout === 'changelog' ? 'font-mono' : ''
                  }`}
                >
                  {item.title}
                </h3>

                {item.body ? (
                  <p
                    className={`text-sm leading-relaxed whitespace-pre-line ${
                      layout === 'changelog' ? 'font-mono text-xs sm:text-sm' : ''
                    }`}
                    style={{ color: mutedTextColor }}
                  >
                    <MentionText
                      text={item.body}
                      mentionedUsernames={item.mentionedUsernames}
                    />
                  </p>
                ) : null}

                {colors.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {colors.map((hex, idx) => (
                      <button
                        key={`${hex}-${idx}`}
                        type="button"
                        onClick={() => handleSwatchClick(hex)}
                        title={`Copy ${hex} & apply to studio`}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-mono transition-transform hover:scale-[1.03] cursor-pointer min-h-10"
                        style={{
                          borderColor: `${borderColor}`,
                          backgroundColor: 'rgba(0, 0, 0, 0.22)',
                          color: textColor,
                        }}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        <span>{hex}</span>
                      </button>
                    ))}
                  </div>
                ) : null}

                {(showAuthor || safeCta) ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5">
                    {showAuthor && item.author ? (
                      <button
                        type="button"
                        onClick={() => openUserProfile(item.author!.username)}
                        className="flex items-center gap-2 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer"
                        title={`View @${item.author.username}'s profile`}
                      >
                        {item.author.avatarDataUrl ? (
                          <img
                            src={item.author.avatarDataUrl}
                            alt={item.author.displayName || item.author.username}
                            className="w-7 h-7 rounded-[20%] object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-7 h-7 rounded-[20%] flex items-center justify-center text-xs font-medium border border-white/15 shrink-0"
                            style={{
                              backgroundColor: `${accentColor}29`,
                              color: textColor,
                            }}
                          >
                            {getInitials(item.author.displayName || item.author.username)}
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-xs min-w-0">
                          <span className="font-medium truncate">
                            {item.author.displayName || item.author.username}
                          </span>
                          <UserIdentityBadges user={item.author} size={12} crownSize={10} />
                          <span className="truncate hover:underline" style={{ color: mutedTextColor }}>
                            @{item.author.username}
                          </span>
                        </div>
                      </button>
                    ) : (
                      <span />
                    )}

                    {safeCta ? (
                      <a
                        href={item.ctaUrl.trim()}
                        target={isExternalCta ? '_blank' : undefined}
                        rel={isExternalCta ? 'noopener noreferrer' : undefined}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: accentColor,
                          color: '#0D0E12',
                        }}
                      >
                        <span>{item.ctaLabel}</span>
                        {isExternalCta ? <ExternalLink size={12} /> : null}
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {item.dismissible && !previewMode ? (
                <button
                  type="button"
                  onClick={() => handleDismiss(item)}
                  aria-label={`Dismiss ${item.title}`}
                  className="p-1.5 rounded-lg border border-white/15 hover:bg-white/10 transition-colors shrink-0 cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  style={{ color: mutedTextColor }}
                >
                  <X size={15} />
                </button>
              ) : null}
            </div>
          </article>
        );
      })}
    </section>
  );
}
