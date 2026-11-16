import { UserIdentityBadges } from '../ui/UserIdentityBadges.tsx';
import { isMaggieCrestUser } from '../../utils/plans.ts';

/** Maggie's signature profile color, used for her avatar border and display name. */
export const MAGGIE_PROFILE_COLOR = '#008996';

export interface ProfileAvatarProps {
  user: any;
  /** Optional avatar override (e.g. an unsaved avatar draft on the Profile Studio form). */
  src?: string;
  sizeClass?: string;
  textClass?: string;
  badgeSize?: number;
  showBadges?: boolean;
}

/**
 * Profile-page avatar: a rounded-square picture with the user's public badges
 * stacked BELOW it. Maggie's profile (and only hers) gets a thin #008996 border.
 */
export function ProfileAvatar({
  user,
  src,
  sizeClass = 'w-20 h-20',
  textClass = 'text-2xl',
  badgeSize = 16,
  showBadges = true,
}: ProfileAvatarProps) {
  const isMaggie = isMaggieCrestUser(user);
  const imageSrc = src ?? user?.avatarDataUrl ?? '';
  const frameClass = isMaggie
    ? 'border-[2.5px] border-[#008996] shadow-[0_0_0_3px_rgba(0,137,150,0.18)]'
    : 'border border-[var(--border)]';
  const initial = String(user?.displayName || user?.username || '?').slice(0, 1).toUpperCase();

  return (
    <div className="flex flex-col items-center gap-2 shrink-0">
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={user?.username || 'Profile picture'}
          className={`${sizeClass} rounded-[20%] object-cover shadow-md ${frameClass}`}
        />
      ) : (
        <div
          className={`${sizeClass} rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center font-extrabold ${textClass} ${frameClass}`}
        >
          {initial}
        </div>
      )}
      {showBadges ? (
        <UserIdentityBadges
          user={user}
          size={badgeSize}
          crownSize={Math.max(10, badgeSize - 4)}
          className="justify-center max-w-[8rem]"
        />
      ) : null}
    </div>
  );
}

/**
 * Display name styling for profile headers: Maggie's display name renders in #008996
 * as plain colored text (no pill). Usernames are never recolored.
 */
export function profileDisplayNameClass(user: any, base: string = 'text-base font-bold'): string {
  return isMaggieCrestUser(user) ? `${base} text-[#008996]` : `${base} text-[var(--text)]`;
}
