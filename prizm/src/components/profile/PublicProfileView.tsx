import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Lock,
  MessageSquare,
  Pencil,
  Send,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { MentionText } from '../ui/MentionText.tsx';
import { SocialBrandIcon } from '../ui/SocialBrandIcon.tsx';
import { ProfileAvatar, profileDisplayNameClass } from './ProfileAvatar.tsx';
import { ProfileSearchBar } from './ProfileSearchBar.tsx';
import type { PublicProfileResponse } from '../../types/prizm.ts';

const SOCIAL_KEYS = [
  { key: 'instagram', label: 'Instagram', base: 'https://instagram.com/' },
  { key: 'dribbble', label: 'Dribbble', base: 'https://dribbble.com/' },
  { key: 'twitter', label: 'X / Twitter', base: 'https://x.com/' },
  { key: 'website', label: 'Portfolio', base: '' },
] as const;

function resolveSocialHref(value: string, base: string): string | null {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(raw)) return `https://${raw}`;
  if (!base) return null;
  return `${base}${encodeURIComponent(raw.replace(/^@/, ''))}`;
}

/**
 * Public member profile (`/u/:username`). Anyone can see the avatar, badges, display name,
 * bio (with clickable @mentions), and follower counts. Socials, stats, and posts unlock
 * only for mutual friends (and the profile owner).
 */
export function PublicProfileView({ username }: { username: string }) {
  const {
    user,
    friends,
    badgeRevision,
    clearViewedProfile,
    requireAuth,
    sendFriendRequest,
    acceptFriendRequest,
    cancelFriendRequest,
    refreshSession,
    openDirectMessage,
    openDmShare,
    showToast,
    setActivePalette,
    navigate,
  } = usePrizm();

  const [data, setData] = useState<PublicProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (showSpinner: boolean) => {
      if (showSpinner) setLoading(true);
      try {
        const res = await apiClient.getPublicProfile(username);
        if (res.ok && res.data?.user) {
          setData(res.data as PublicProfileResponse);
          setError('');
        } else {
          setData(null);
          setError(res.data?.error || 'Profile not found.');
        }
      } catch {
        setError('Network error loading profile.');
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [username]
  );

  useEffect(() => {
    void load(true);
  }, [load, user?.id]);

  // Live refresh when badges, friendships, or follows change elsewhere.
  useEffect(() => {
    if (badgeRevision > 0) void load(false);
  }, [badgeRevision, friends.length, load]);

  if (loading && !data) {
    return (
      <div className="prizm-page-enter max-w-4xl py-16 text-center text-sm text-[var(--text-secondary)]">
        Loading @{username}...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="prizm-page-enter max-w-xl mx-auto py-12 space-y-4 text-center">
        <div className="text-lg font-bold text-[var(--text)]">Profile unavailable</div>
        <p className="text-sm text-[var(--text-secondary)]">{error || `@${username} could not be found.`}</p>
        <button
          type="button"
          onClick={clearViewedProfile}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
        >
          <ArrowLeft size={14} /> Back to my profile
        </button>
      </div>
    );
  }

  const profile = data.user;
  const isSelf = data.isSelf;
  const signedIn = Boolean(user);

  const runAction = async (fn: () => Promise<any>, success?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fn();
      if (res && res.ok === false) {
        showToast(res.data?.error || 'Action failed.', 'error');
      } else if (success) {
        showToast(success, 'success');
      }
      await load(false);
    } finally {
      setBusy(false);
    }
  };

  const handleFollowToggle = () => {
    if (!requireAuth('Sign in to follow Prizm members.')) return;
    if (data.isFollowing) {
      void runAction(() => apiClient.unfollowUser(profile.username), `Unfollowed @${profile.username}`);
    } else {
      void runAction(() => apiClient.followUser(profile.username), `Following @${profile.username}`);
    }
  };

  const handleFriendAction = () => {
    if (!requireAuth('Sign in to add friends.')) return;
    if (data.friendRequestStatus === 'incoming_pending' && data.friendRequestId) {
      void runAction(
        () => acceptFriendRequest(String(data.friendRequestId)),
        `You and @${profile.username} are now friends`
      );
      return;
    }
    if (data.friendRequestStatus === 'outgoing_pending' && data.friendRequestId) {
      void runAction(
        () => cancelFriendRequest(String(data.friendRequestId)),
        `Canceled request to @${profile.username}`
      );
      return;
    }
    void runAction(async () => {
      const res = await sendFriendRequest(profile.username);
      if (res?.ok) await refreshSession();
      return res;
    }, `Friend request sent to @${profile.username}`);
  };

  const friendLabel = data.isFriend
    ? 'Friends'
    : data.friendRequestStatus === 'incoming_pending'
      ? 'Accept Request'
      : data.friendRequestStatus === 'outgoing_pending'
        ? 'Cancel Request'
        : 'Add Friend';

  return (
    <div className="prizm-page-enter space-y-5 pb-12 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={clearViewedProfile}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
        >
          <ArrowLeft size={14} /> {signedIn ? 'My Profile' : 'Back'}
        </button>
        <ProfileSearchBar className="w-full sm:w-80" />
      </div>

      {/* Identity Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row gap-5">
          <ProfileAvatar user={profile} sizeClass="w-24 h-24" textClass="text-3xl" badgeSize={17} />

          <div className="flex-1 min-w-0 space-y-3">
            <div className="select-text">
              <h1 className={profileDisplayNameClass(profile, 'text-2xl font-bold leading-tight break-words')}>
                {profile.displayName || profile.username}
              </h1>
              <div className="text-sm font-mono text-[var(--text-secondary)]">@{profile.username}</div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] prizm-ui-noselect">
              <span>
                <strong className="text-[var(--text)]">{data.followersCount}</strong> followers
              </span>
              <span>
                <strong className="text-[var(--text)]">{data.followingCount}</strong> following
              </span>
              {data.followsMe ? (
                <span className="px-2 py-0.5 rounded-full bg-[var(--panel)] border border-[var(--border)] text-xs font-medium">
                  Follows you
                </span>
              ) : null}
            </div>

            {profile.bio ? (
              <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-wrap break-words select-text">
                <MentionText text={profile.bio} mentionedUsernames={profile.bioMentions} />
              </p>
            ) : (
              <p className="text-sm text-[var(--text-secondary)] italic">No bio yet.</p>
            )}

            <div className="flex flex-wrap gap-2 pt-1 prizm-ui-noselect">
              {isSelf ? (
                <button
                  type="button"
                  onClick={clearViewedProfile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  <Pencil size={13} /> Edit profile
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleFollowToggle}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-60 min-h-10 ${
                      data.isFollowing
                        ? 'border border-[var(--border)] bg-[var(--panel)] text-[var(--text)]'
                        : ''
                    }`}
                    style={
                      data.isFollowing
                        ? undefined
                        : { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                    }
                  >
                    {data.isFollowing ? <UserMinus size={13} /> : <UserPlus size={13} />}
                    {data.isFollowing ? 'Unfollow' : 'Follow'}
                  </button>

                  {data.isFriend ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--accent)]">
                      <UserCheck size={13} /> Friends
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleFriendAction}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer disabled:opacity-60 min-h-10"
                    >
                      {data.friendRequestStatus === 'incoming_pending' ? (
                        <Check size={13} />
                      ) : data.friendRequestStatus === 'outgoing_pending' ? (
                        <X size={13} />
                      ) : (
                        <Users size={13} />
                      )}
                      {friendLabel}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openDirectMessage(profile.username)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <MessageSquare size={13} /> Message
                  </button>

                  {data.isFriend ? (
                    <button
                      type="button"
                      onClick={() =>
                        openDmShare({
                          type: 'profile',
                          userId: profile.id,
                          username: profile.username,
                          displayName: profile.displayName || profile.username,
                          bio: profile.bio || '',
                          avatarDataUrl: profile.avatarDataUrl || '',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Send size={13} /> Share profile
                    </button>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {data.profileLocked ? (
        <section className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2 prizm-ui-noselect">
          <Lock size={22} className="mx-auto text-[var(--accent)]" />
          <div className="text-sm font-bold text-[var(--text)]">
            Socials, stats, and posts are private
          </div>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            {signedIn
              ? `Become friends with @${profile.username} to see the rest of their profile. Following is public and doesn't need approval.`
              : `Sign in and become friends with @${profile.username} to see the rest of their profile.`}
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[var(--text)] prizm-ui-noselect">About</h2>
            {data.stats ? (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {(
                  [
                    ['Posts', data.stats.postsCount],
                    ['Friends', data.stats.friendsCount],
                    ['Saved Colors', data.stats.savedColorsCount],
                    ['Saved Palettes', data.stats.savedPalettesCount],
                  ] as const
                ).map(([label, value]) => (
                  <div
                    key={label}
                    className="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                  >
                    <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                      {label}
                    </div>
                    <div className="font-mono font-bold text-[var(--text)] mt-0.5">{value}</div>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="space-y-2">
              {SOCIAL_KEYS.map((s) => {
                const value = profile.socials?.[s.key] || '';
                if (!value) return null;
                const href = resolveSocialHref(value, s.base);
                return (
                  <div key={s.key} className="flex items-center gap-2 text-xs">
                    <SocialBrandIcon brand={s.key} size={13} />
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--accent)] hover:underline truncate"
                      >
                        {value}
                      </a>
                    ) : (
                      <span className="text-[var(--text)] truncate select-text">{value}</span>
                    )}
                  </div>
                );
              })}
              {profile.createdAt ? (
                <div className="text-xs text-[var(--text-secondary)]">
                  Member since {new Date(profile.createdAt).toLocaleDateString()}
                </div>
              ) : null}
            </div>
          </section>

          <section className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--text)] prizm-ui-noselect">
              Recent posts
            </h2>
            {(data.recentPosts || []).length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No posts yet.</p>
            ) : (
              <div className="space-y-2.5">
                {(data.recentPosts || []).map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs font-bold text-[var(--text)] break-words select-text">
                        <MentionText text={p.title} mentionedUsernames={p.mentionedUsernames} />
                      </div>
                      {p.colors?.length >= 2 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActivePalette(p.colors);
                            navigate('palette-maker');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 prizm-ui-noselect min-h-10"
                        >
                          Open
                        </button>
                      ) : null}
                    </div>
                    {p.caption ? (
                      <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap break-words line-clamp-3 select-text">
                        <MentionText text={p.caption} mentionedUsernames={p.mentionedUsernames} />
                      </p>
                    ) : null}
                    {p.colors?.length > 0 ? (
                      <div className="flex gap-1">
                        {p.colors.map((c, idx) => (
                          <span
                            key={`${c}_${idx}`}
                            className="w-4 h-4 rounded-sm"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
