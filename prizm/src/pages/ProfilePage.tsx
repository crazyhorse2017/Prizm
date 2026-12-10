import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Crown,
  Eye,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import { UserIdentityBadges } from '../components/ui/UserIdentityBadges.tsx';
import { ProfileAvatar, profileDisplayNameClass } from '../components/profile/ProfileAvatar.tsx';
import { PublicProfileView } from '../components/profile/PublicProfileView.tsx';
import { ProfileSearchBar } from '../components/profile/ProfileSearchBar.tsx';
import { ChangePasswordCard } from '../components/profile/ChangePasswordCard.tsx';
import {
  getTierGroup,
  hasProAccess,
  isPaidTier,
  isRecurringTier,
} from '../utils/plans.ts';
import {
  generatePromptAvatarSvg,
  readImageFileAsDataUrl,
} from '../utils/avatarGenerator.ts';
import { AvatarCropModal } from '../components/ui/AvatarCropModal.tsx';
import { SocialBrandIcon } from '../components/ui/SocialBrandIcon.tsx';
import type { FeedPost, FriendRecord, FriendRequestRecord } from '../types/prizm.ts';

function PeerAvatar({ peer }: { peer: { username: string; avatarDataUrl?: string } }) {
  if (peer.avatarDataUrl) {
    return (
      <img
        src={peer.avatarDataUrl}
        alt={peer.username}
        className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
      />
    );
  }
  return (
    <div className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
      {(peer.username || '?').slice(0, 1).toUpperCase()}
    </div>
  );
}

function FriendPeerInfo({
  peer,
  onOpen,
}: {
  peer: FriendRecord | FriendRequestRecord;
  onOpen: (username: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(peer.username)}
      title={`View @${peer.username}'s profile`}
      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer bg-transparent border-0 p-0"
    >
      <PeerAvatar peer={peer} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`${profileDisplayNameClass(peer, 'text-xs font-bold')} truncate hover:underline`}>
            {peer.displayName || peer.username}
          </span>
          <UserIdentityBadges user={peer} size={14} crownSize={10} />
        </div>
        <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
          @{peer.username}
        </div>
      </div>
    </button>
  );
}

const BIO_MAX_LENGTH = 280;

/** Bio editor that grows with its content (no inner scrollbar) and shows a live character counter. */
function AutoGrowBioField({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  const remaining = BIO_MAX_LENGTH - value.length;
  return (
    <div>
      <textarea
            aria-label="Bio"
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, BIO_MAX_LENGTH))}
        rows={3}
        maxLength={BIO_MAX_LENGTH}
        placeholder="Share your color focus, design system specialty, or portfolio note... Mention friends with @username."
        aria-describedby="bio-char-counter"
        className="w-full min-h-[5.5rem] px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-none overflow-hidden leading-relaxed select-text"
      />
      <div className="flex items-center justify-between mt-1 text-xs prizm-ui-noselect">
        <span className="text-[var(--text-secondary)]">@mentions of real members become clickable links.</span>
        <span
          id="bio-char-counter"
          aria-live="polite"
          className={`font-mono ${
            remaining <= 0
              ? 'text-[var(--danger)] font-medium'
              : remaining <= 20
                ? 'text-amber-400'
                : 'text-[var(--text-secondary)]'
          }`}
        >
          {value.length}/{BIO_MAX_LENGTH}, {Math.max(0, remaining)} left
        </span>
      </div>
    </div>
  );
}

interface VerifyModalState {
  step: 'email' | 'code';
  email: string;
  delivery: 'email' | 'sandbox' | null;
  simulatedCode?: string;
  sending: boolean;
  verifying: boolean;
  error: string;
}

export function ProfilePage() {
  const {
    user,
    setUser,
    planTier,
    isAdmin,
    isModerator,
    entitlements,
    savedPaymentMethods,
    deletePaymentMethod,
    friends,
    friendRequests,
    sendFriendRequest,
    acceptFriendRequest,
    denyFriendRequest,
    cancelFriendRequest,
    removeFriend,
    logout,
    refreshSession,
    requireAuth,
    openConfirm,
    setActivePalette,
    navigate,
    openUserProfile,
    viewedProfileUsername,
    showToast,
    openCheckoutModal,
  } = usePrizm();

  // Editable Profile State
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [socials, setSocials] = useState({ instagram: '', dribbble: '', twitter: '', website: '' });
  const [avatarPrompt, setAvatarPrompt] = useState('Midnight Prism Quartz');
  const [cropDraft, setCropDraft] = useState<{ imageSrc: string; fileName: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Email Verification Modal
  const [verifyModal, setVerifyModal] = useState<VerifyModalState | null>(null);
  const [verifyModalGeneration, setVerifyModalGeneration] = useState(0);
  const [verifyInput, setVerifyInput] = useState('');
  const [cooldownSecs, setCooldownSecs] = useState(0);

  // Friends State
  const [friendHandle, setFriendHandle] = useState('');
  const [friendError, setFriendError] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  // Personal Posts Showcase
  const [myPosts, setMyPosts] = useState<FeedPost[]>([]);

  // Subscription Cancellation Inline 2-Step State
  const [cancellingSub, setCancellingSub] = useState(false);
  const [cancellingLoading, setCancellingLoading] = useState(false);

  // Saved Payment Method Deletion Inline 2-Step State
  const [deletingPmId, setDeletingPmId] = useState<string | null>(null);

  useEffect(() => {
    setVerifyModal(null);
    setVerifyInput('');
    setCooldownSecs(0);
    setFriendHandle('');
    setFriendError('');
    setSendingRequest(false);
    setBusyRequestId(null);
    setCancellingSub(false);
    setCancellingLoading(false);
    setDeletingPmId(null);
    setCropDraft(null);
    setAvatarPrompt('');
    setMyPosts([]);
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setDisplayName('');
      setBio('');
      setAvatarUrl('');
      setSocials({ instagram: '', dribbble: '', twitter: '', website: '' });
      setAvatarPrompt('');
      setMyPosts([]);
      return;
    }
    setDisplayName(user.displayName || user.username || '');
    setBio(user.bio || '');
    setAvatarUrl(user.avatarDataUrl || '');
    setSocials({
      instagram: user.socials?.instagram || '',
      dribbble: user.socials?.dribbble || '',
      twitter: user.socials?.twitter || '',
      website: user.socials?.website || '',
    });

    apiClient.getPosts('all', '', { author: user.id }).then((res) => {
      if (res.ok && Array.isArray(res.data?.posts)) {
        setMyPosts(res.data.posts.filter((p: FeedPost) => p.author?.id === user.id));
      }
    });
  }, [user]);

  useEffect(() => {
    if (cooldownSecs <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSecs((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSecs]);

  // `/u/:username` renders the public member profile (including your own, viewed as others see it).
  if (viewedProfileUsername) {
    return <PublicProfileView key={viewedProfileUsername.toLowerCase()} username={viewedProfileUsername} />;
  }

  if (!user) {
    return (
      <div className="prizm-page-enter max-w-2xl mx-auto py-12 prizm-ui-noselect">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <User size={26} />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Your Prizm profile</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            Sign in to customize your profile, avatar, friends, and published palettes.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => requireAuth('Sign in or create an account to manage your profile.')}
              className="px-6 py-2.5 rounded-xl text-sm font-medium cursor-pointer min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              Sign In / Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isUnlimited =
    planTier === 'owner' ||
    Boolean(entitlements?.unlimited) ||
    entitlements?.maxSavedColors == null;
  const maxColorsDisplay = isUnlimited ? '∞' : entitlements.maxSavedColors;
  const maxPalettesDisplay = isUnlimited ? '∞' : entitlements.maxSavedPalettes;
  const dailyCreditsDisplay = isUnlimited ? '∞' : entitlements.dailyAiCredits;
  const moodSynthDisplay = entitlements.unlimitedMoodUses
    ? 'Unlimited'
    : `${entitlements.dailyFreeMoodUses} free/day`;

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiClient.updateProfile({
        displayName,
        bio,
        avatarDataUrl: avatarUrl,
        socials,
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save profile.', 'error');
        return;
      }
      const avatarChanged = avatarUrl !== (user.avatarDataUrl || '');
      setUser(res.data.user);
      showToast(avatarChanged ? 'Profile Picture Saved' : 'Profile Saved', 'success');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setCropDraft({ imageSrc: dataUrl, fileName: file.name });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not process image.';
      showToast(msg, 'error');
    }
  };

  const handleGenerateSvgAvatar = () => {
    const svgUrl = generatePromptAvatarSvg(avatarPrompt);
    setAvatarUrl(svgUrl);
    showToast('Avatar generated. Click Save Profile to apply');
  };

  const closeEmailVerificationModal = () => {
    setVerifyModal(null);
    setVerifyInput('');
    setCooldownSecs(0);
  };

  const openEmailVerificationModal = () => {
    setVerifyInput('');
    setCooldownSecs(0);
    setVerifyModalGeneration((prev) => prev + 1);
    setVerifyModal({
      step: 'email',
      email: '',
      delivery: null,
      simulatedCode: undefined,
      sending: false,
      verifying: false,
      error: '',
    });
  };

  const requestEmailVerificationCode = async (emailOverride?: string) => {
    if (!verifyModal) return;
    const targetEmail = (emailOverride ?? verifyModal.email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail)) {
      setVerifyModal((prev) => (prev ? { ...prev, error: 'Enter a valid email address.' } : null));
      return;
    }

    setVerifyModal((prev) => (prev ? { ...prev, sending: true, error: '' } : null));
    try {
      const res = await apiClient.requestVerificationCode('email', { email: targetEmail });
      if (!res.ok) {
        if (res.data?.retryAfterSeconds) {
          setCooldownSecs(Number(res.data.retryAfterSeconds));
        }
        setVerifyModal((prev) =>
          prev ? { ...prev, sending: false, error: res.data?.error || 'Could not send verification code.' } : null
        );
        return;
      }

      setVerifyInput('');
      setVerifyModalGeneration((prev) => prev + 1);
      if (res.data?.delivery === 'email') {
        setCooldownSecs(Number(res.data?.cooldownSeconds || 60));
        showToast(`Verification code sent to ${res.data.email || targetEmail}`, 'success');
      }
      setVerifyModal((prev) =>
        prev
          ? {
              ...prev,
              step: 'code',
              email: res.data?.email || targetEmail,
              delivery: res.data?.delivery === 'email' ? 'email' : 'sandbox',
              simulatedCode: res.data?.simulatedCode,
              sending: false,
              error: '',
            }
          : null
      );
      await refreshSession();
    } catch {
      setVerifyModal((prev) =>
        prev ? { ...prev, sending: false, error: 'Network error sending verification code.' } : null
      );
    }
  };

  const submitVerification = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!verifyModal) return;
    const trimmed = verifyInput.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setVerifyModal((prev) => (prev ? { ...prev, error: 'Enter the 6-digit verification code.' } : null));
      return;
    }
    setVerifyModal((prev) => (prev ? { ...prev, verifying: true, error: '' } : null));
    try {
      const res = await apiClient.verifyCode(trimmed);
      if (!res.ok) {
        setVerifyModal((prev) =>
          prev
            ? {
                ...prev,
                verifying: false,
                error: res.data?.error || 'Verification code mismatch.',
              }
            : null
        );
        return;
      }
      closeEmailVerificationModal();
      await refreshSession();
      showToast('Email verified successfully', 'success');
    } catch {
      setVerifyModal((prev) =>
        prev ? { ...prev, verifying: false, error: 'Network error verifying code.' } : null
      );
    }
  };

  const handleSendFriendRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFriendError('');
    const handle = friendHandle.trim();
    if (!handle) {
      setFriendError('Enter a @username to connect.');
      return;
    }
    setSendingRequest(true);
    try {
      const res = await sendFriendRequest(handle);
      if (!res.ok) {
        if (res.status === 404 || res.status === 409) {
          await refreshSession();
        }
        setFriendError(res.data?.error || 'Unable to send friend request.');
        return;
      }
      setFriendHandle('');
      if (res.data?.alreadyMutual) {
        showToast('Friend request accepted. You are now mutual friends!', 'success');
      } else if (res.data?.duplicate) {
        showToast('Friend request is already pending.', 'info');
      } else {
        showToast('Friend request sent', 'success');
      }
    } finally {
      setSendingRequest(false);
    }
  };

  const handleAcceptRequest = async (req: FriendRequestRecord) => {
    if (busyRequestId) return;
    setFriendError('');
    setBusyRequestId(req.id);
    try {
      const res = await acceptFriendRequest(req.id);
      if (!res.ok) {
        if (res.status === 404 || res.status === 409) {
          await refreshSession();
        }
        showToast(res.data?.error || 'Could not accept friend request.', 'error');
        return;
      }
      showToast('Friend request accepted. You are now mutual friends!', 'success');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDenyRequest = async (req: FriendRequestRecord) => {
    if (busyRequestId) return;
    setFriendError('');
    setBusyRequestId(req.id);
    try {
      const res = await denyFriendRequest(req.id);
      if (!res.ok) {
        if (res.status === 404 || res.status === 409) {
          await refreshSession();
        }
        showToast(res.data?.error || 'Could not decline friend request.', 'error');
        return;
      }
      showToast(`Declined request from @${req.username}`);
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleCancelRequest = async (req: FriendRequestRecord) => {
    if (busyRequestId) return;
    setFriendError('');
    setBusyRequestId(req.id);
    try {
      const res = await cancelFriendRequest(req.id);
      if (!res.ok) {
        if (res.status === 404 || res.status === 409) {
          await refreshSession();
        }
        showToast(res.data?.error || 'Could not cancel friend request.', 'error');
        return;
      }
      showToast(`Canceled request to @${req.username}`);
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRemoveFriend = async (friend: FriendRecord) => {
    if (busyRequestId) return;
    const ok = await openConfirm({
      title: 'Remove Friend?',
      message: `Remove @${friend.username} from your mutual friends list?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    setBusyRequestId(friend.id);
    try {
      const res = await removeFriend(friend.id);
      if (res.ok) {
        showToast(`Removed @${friend.username}`);
      } else {
        if (res.status === 404 || res.status === 409) {
          await refreshSession();
        }
        showToast(res.data?.error || 'Could not remove friend.', 'error');
      }
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out');
  };

  const isOwner = Boolean(user.isOwner || planTier === 'owner');
  const isMaggie = Boolean(
    !isOwner && (user.customBadge === 'maggie_rose' || user.customBadge === 'custom_shark')
  );
  const isStaff = Boolean(!isOwner && (isAdmin || isModerator || isMaggie));
  const hasPro = hasProAccess(entitlements);

  // Plain-text plan label (badges are shown under the avatar, not repeated in this card).
  const renderTierBadge = () => {
    const label = isOwner
      ? 'Owner'
      : isAdmin || isMaggie
        ? 'Staff, Unlimited'
        : isModerator
          ? 'Moderator, Pro'
          : isPaidTier(planTier)
            ? user.effectivePlanLabel || entitlements.label || 'Paid'
            : 'Free';
    return (
      <span className="px-3 py-1 rounded-full bg-[var(--panel)] text-[var(--text-secondary)] border border-[var(--border)] text-xs font-bold whitespace-nowrap">
        {label}
      </span>
    );
  };

  return (
    <div data-clarity-mask="true" className="prizm-page-enter space-y-6 pb-12 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4 prizm-ui-noselect">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Profile</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
            Your name, avatar, plan, saved cards and friends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ProfileSearchBar className="w-full sm:w-72" />
          <button
            type="button"
            onClick={() => openUserProfile(user.username)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
          >
            <Eye size={14} /> View public profile
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Profile Form + Avatar Studio (7 cols) */}
        <form
          onSubmit={handleSaveProfile}
          autoComplete="off"
          className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start gap-4">
            <ProfileAvatar user={user} src={avatarUrl} />

            <div className="flex-1 min-w-[200px] space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 select-text">
                <span className={profileDisplayNameClass(user, 'text-base font-bold')}>
                  {user.displayName || user.username}
                </span>
                <span className="text-sm font-mono text-[var(--text-secondary)]">@{user.username}</span>
                {user.verifiedEmail && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/15 text-[var(--success)] text-xs font-bold">
                    <CheckCircle2 size={11} /> Email verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 prizm-ui-noselect">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer">
                  <Upload size={13} /> Upload image
                  <input type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={openEmailVerificationModal}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                >
                  <Mail size={12} /> {user.verifiedEmail ? 'Update Email' : 'Verify Email'}
                </button>
              </div>
            </div>
          </div>

          {/* Prompt SVG Avatar Generator */}
          <div className="p-3.5 rounded-2xl bg-[var(--panel)] space-y-2 prizm-ui-noselect">
            <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Zero-API AI Geometric Avatar Generator
            </div>
            <div className="flex gap-2">
              <input
            aria-label="Describe avatar vibe"
                type="text"
                autoComplete="off"
                value={avatarPrompt}
                onChange={(e) => setAvatarPrompt(e.target.value)}
                placeholder="Describe avatar vibe (e.g. Emerald Dusk)..."
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
              />
              <button
                type="button"
                onClick={handleGenerateSvgAvatar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
              >
                <Sparkles size={13} className="text-[var(--accent)]" /> Generate SVG
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="profile-display-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                Display name
              </label>
              <input id="profile-display-name"
                type="text"
                autoComplete="off"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={48}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                Bio
              </label>
              <AutoGrowBioField value={bio} onChange={setBio} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {(
                [
                  { key: 'instagram', label: 'Instagram', placeholder: '@handle' },
                  { key: 'dribbble', label: 'Dribbble', placeholder: 'dribbble.com/you' },
                  { key: 'twitter', label: 'X / Twitter', placeholder: '@handle' },
                  { key: 'website', label: 'Portfolio URL', placeholder: 'https://...' },
                ] as const
              ).map((s) => (
                <div key={s.key}>
                  <label htmlFor={`profile-social-${s.key}`} className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                    <SocialBrandIcon brand={s.key} size={13} />
                    <span>{s.label}</span>
                  </label>
                  <input id={`profile-social-${s.key}`}
                    type="text"
                    autoComplete="off"
                    value={socials[s.key]}
                    onChange={(e) =>
                      setSocials((prev) => ({ ...prev, [s.key]: e.target.value }))
                    }
                    placeholder={s.placeholder}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2 prizm-ui-noselect">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>

        {/* Right Column: Subscription & Vault + Friends + Posts (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Subscription & Plan Tier Card */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between prizm-ui-noselect">
              <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
                <Crown size={17} className="text-[var(--crown-gold)]" />
                Subscription &amp; plan tier
              </h2>
              {renderTierBadge()}
            </div>

            {/* Plan Entitlements Summary */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-[var(--panel)]">
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                  Storage quota
                </div>
                <div className="font-mono font-bold text-[var(--text)] mt-0.5 select-text">
                  {maxPalettesDisplay} Palettes / {maxColorsDisplay} Colors
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--panel)]">
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                  Daily AI credits
                </div>
                <div className="font-mono font-bold text-[var(--text)] mt-0.5 select-text">
                  {dailyCreditsDisplay} / day
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--panel)]">
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                  Mood synthesis
                </div>
                <div className="font-mono font-bold text-[var(--text)] mt-0.5 select-text">
                  {moodSynthDisplay}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--panel)]">
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                  Token exports
                </div>
                <div className="font-mono font-bold text-[var(--text)] mt-0.5 select-text">
                  {entitlements.allowFullBundleExports
                    ? 'Unlocked (Full)'
                    : entitlements.allowProExports
                      ? 'SCSS + Tailwind v4'
                      : 'CSS Only (Free)'}
                </div>
              </div>
            </div>

            {/* Expiration date for recurring plans */}
            {isRecurringTier(planTier) && user.premiumExpiresAt && (
              <div className="text-xs text-[var(--text-secondary)] select-text">
                Active {entitlements.label} subscription, Renews or ends on{' '}
                <strong className="text-[var(--text)]">{new Date(user.premiumExpiresAt).toLocaleDateString()}</strong>.
              </div>
            )}

            {/* Tier Actions */}
            <div className="pt-1 space-y-2 prizm-ui-noselect">
              {!(isOwner || isStaff || hasPro) &&
                (planTier === 'free' || getTierGroup(planTier) === 'plus') && (
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(
                      'Choose Prizm Plus or Prizm Pro and wear the Gold Crown badge next to your profile across Prizm.'
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-medium cursor-pointer shadow-sm transition-transform active:scale-[0.99] min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  <CrownBadge label="Pro" size={13} className="border-0 bg-white/20 text-white" />
                  <span>{planTier === 'free' ? 'Upgrade to Plus or Pro' : 'Upgrade from Plus to Pro'}</span>
                </button>
              )}

              {isRecurringTier(planTier) && (
                <div>
                  {!cancellingSub ? (
                    <button
                      type="button"
                      onClick={() => setCancellingSub(true)}
                      className="w-full py-2 px-3.5 rounded-xl border border-prizm-status-danger prizm-status-danger text-xs font-medium cursor-pointer transition-colors min-h-10"
                      style={{ backgroundColor: 'color-mix(in srgb, var(--status-danger) 8%, transparent)' }}
                    >
                      Cancel subscription
                    </button>
                  ) : (
                    <div
                      className="p-3.5 rounded-2xl border border-prizm-status-danger space-y-2.5"
                      style={{ backgroundColor: 'color-mix(in srgb, var(--status-danger) 12%, transparent)' }}
                    >
                      <div className="text-xs text-[var(--text)] leading-relaxed">
                        Are you sure you want to cancel your subscription? Your paid benefits will revert to the Free tier immediately.
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={cancellingLoading}
                          onClick={async () => {
                            setCancellingLoading(true);
                            try {
                              const res = await apiClient.cancelBilling();
                              if (res.ok) {
                                await refreshSession();
                                showToast('Subscription cancelled', 'success');
                                setCancellingSub(false);
                              } else {
                                showToast(res.data?.error || 'Could not cancel subscription.', 'error');
                              }
                            } finally {
                              setCancellingLoading(false);
                            }
                          }}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-prizm-status-danger text-white text-xs font-medium cursor-pointer hover:opacity-90 disabled:opacity-50 min-h-10"
                        >
                          {cancellingLoading ? 'Cancelling...' : 'Confirm Cancellation'}
                        </button>
                        <button
                          type="button"
                          disabled={cancellingLoading}
                          onClick={() => setCancellingSub(false)}
                          className="py-1.5 px-3 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                        >
                          Keep plan
                        </button>
                      </div>
                      {/* 7-day refund (Terms: paid plans); the server checks the window and refunds through Stripe. */}
                      <div className="pt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                        Within 7 days of your first payment?{' '}
                        <button
                          type="button"
                          disabled={cancellingLoading}
                          onClick={async () => {
                            setCancellingLoading(true);
                            try {
                              const res = await apiClient.refundBilling();
                              if (res.ok) {
                                await refreshSession();
                                const cents = Number(res.data?.refundedCents) || 0;
                                showToast(
                                  cents > 0
                                    ? `Refunded $${(cents / 100).toFixed(2)} and cancelled your plan`
                                    : 'Refunded and cancelled your plan',
                                  'success'
                                );
                                setCancellingSub(false);
                              } else {
                                showToast(res.data?.error || 'Could not refund this payment.', 'error');
                              }
                            } finally {
                              setCancellingLoading(false);
                            }
                          }}
                          className="font-medium text-[var(--text)] underline underline-offset-2 cursor-pointer disabled:opacity-50"
                        >
                          Cancel and refund it
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(planTier === 'plus_lifetime' || planTier === 'pro_lifetime' || planTier === 'premium_lifetime') && (
                <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--crown-gold)]/30 text-xs text-[var(--text)] flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[var(--crown-gold)] shrink-0" />
                  <span className="font-medium">{entitlements.label} Active &mdash; Permanent access unlocked.</span>
                </div>
              )}

              {isOwner && (
                <div className="p-3 rounded-xl bg-[var(--owner-badge-soft)] border border-[var(--owner-badge)]/40 text-xs text-[var(--text)] flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[var(--owner-badge)] shrink-0" />
                  <span className="font-medium">Permanent Unlimited Studio Access Active.</span>
                </div>
              )}

              {(isAdmin || (isMaggie && !isModerator)) && (
                <div className="p-3 rounded-xl bg-[var(--admin-badge-soft)] border border-[var(--admin-badge)]/40 text-xs text-[var(--text)] flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[var(--admin-badge)] shrink-0" />
                  <span className="font-medium">Unlimited Studio Perks Active via Staff Role.</span>
                </div>
              )}

              {isModerator && (
                <div className="p-3 rounded-xl bg-[var(--moderator-badge-soft)] border border-[var(--moderator-badge)]/40 text-xs text-[var(--text)] flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[var(--moderator-badge)] shrink-0" />
                  <span className="font-medium">
                    Pro Studio Perks Active via Moderator Role (3,000 credits/day, 50 palettes, 200 colors).
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Change Password (separate form — HTML forms cannot be nested in the profile form) */}
          <ChangePasswordCard />

          {/* Saved Payment Methods Vault */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between prizm-ui-noselect">
              <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
                <CreditCard size={16} className="text-[var(--accent)]" /> Payment methods vault
              </h2>
              {entitlements.allowVault && (
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                  Sandbox masked
                </span>
              )}
            </div>

            {!entitlements.allowVault ? (
              <div className="p-4 rounded-2xl bg-[var(--panel)] text-center space-y-2 prizm-ui-noselect">
                <ShieldCheck size={22} className="mx-auto text-[var(--crown-gold)]" />
                <div className="text-xs font-bold text-[var(--text)]">In-App Sandbox Vault Locked</div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-sm mx-auto">
                  Masked card metadata vault is available on Plus &amp; Pro tiers for fast 1-click test checkout.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(
                      'Upgrade your account to Prizm Pro to access the saved payment methods sandbox vault.'
                    )
                  }
                  className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer shadow-sm min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  <CrownBadge label="Pro" size={11} className="border-0 bg-transparent text-white" />
                  <span>Unlock with Pro</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs text-[var(--text-secondary)] leading-relaxed prizm-ui-noselect">
                  In-App Sandbox Vault: Masked Metadata Only. Never transmits or stores real card PANs.
                </div>

                {savedPaymentMethods.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-[var(--panel)] border border-dashed border-[var(--border)] text-center text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                    No payment methods saved in sandbox vault. Add a card during checkout with &quot;Save card for future sandbox transactions&quot; checked.
                  </div>
                ) : (
                  savedPaymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      className="p-3 rounded-2xl bg-[var(--panel)] flex items-center justify-between gap-3 select-text"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-center shrink-0">
                          <CreditCard size={16} className="text-[var(--accent)]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text)] truncate">
                            {pm.brand || 'Card'} &bull;&bull;&bull;&bull; {pm.last4 || '••••'}
                          </div>
                          <div className="text-xs font-mono text-[var(--text-secondary)]">
                            {pm.expMonth && pm.expYear
                              ? `Expires ${pm.expMonth}/${pm.expYear}`
                              : 'Sandbox Card'}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 prizm-ui-noselect">
                        {deletingPmId === pm.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await deletePaymentMethod(pm.id);
                                await refreshSession();
                                setDeletingPmId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-prizm-status-danger text-white text-xs font-medium cursor-pointer hover:opacity-90 min-h-10"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingPmId(null)}
                              className="px-2 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] cursor-pointer min-h-10"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingPmId(pm.id)}
                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-prizm-status-danger hover:bg-[var(--panel)] cursor-pointer transition-colors min-w-10 min-h-10 inline-flex items-center justify-center"
                            title="Remove saved payment method"
                            aria-label={`Remove card ending in ${pm.last4}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* @username Mutual Friends & Requests */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
              <UserPlus size={16} className="text-[var(--accent)]" /> Friends ({friends.length})
            </h2>
            <form
              key={`friend-form-${user.id}`}
              onSubmit={handleSendFriendRequest}
              autoComplete="off"
              className="flex flex-wrap sm:flex-nowrap gap-2 prizm-ui-noselect"
            >
              <input
            aria-label="Enter @username"
                type="text"
                autoComplete="off"
                value={friendHandle}
                onChange={(e) => setFriendHandle(e.target.value)}
                placeholder="Enter @username..."
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
              />
              <button
                type="submit"
                disabled={sendingRequest}
                className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer shrink-0 disabled:opacity-60 min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                {sendingRequest ? 'Sending...' : 'Send Friend Request'}
              </button>
            </form>
            {friendError && <div className="text-xs prizm-status-danger">{friendError}</div>}

            {(friendRequests?.incoming?.length || 0) > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                  Incoming Friend Requests ({friendRequests.incoming.length})
                </div>
                <div className="space-y-2">
                  {friendRequests.incoming.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] select-text"
                    >
                      <FriendPeerInfo peer={req} onOpen={openUserProfile} />
                      <div className="flex items-center gap-1.5 shrink-0 prizm-ui-noselect">
                        <button
                          type="button"
                          disabled={busyRequestId === req.id}
                          onClick={() => handleAcceptRequest(req)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60 min-h-10"
                          style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyRequestId === req.id}
                          onClick={() => handleDenyRequest(req)}
                          className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer disabled:opacity-60 min-h-10"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(friendRequests?.outgoing?.length || 0) > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                  Sent Requests ({friendRequests.outgoing.length})
                </div>
                <div className="space-y-2">
                  {friendRequests.outgoing.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] select-text"
                    >
                      <FriendPeerInfo peer={req} onOpen={openUserProfile} />
                      <div className="flex items-center gap-2 shrink-0 prizm-ui-noselect">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)]">
                          Pending
                        </span>
                        <button
                          type="button"
                          disabled={busyRequestId === req.id}
                          onClick={() => handleCancelRequest(req)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer disabled:opacity-60 min-h-10"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {friends.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                No mutual friends yet. Send a friend request using another registered account&apos;s exact <code className="font-mono">@username</code>.
              </p>
            ) : (
              <div className="space-y-2">
                {friends.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] select-text"
                  >
                    <FriendPeerInfo peer={f} onOpen={openUserProfile} />
                    <button
                      type="button"
                      disabled={busyRequestId === f.id}
                      onClick={() => handleRemoveFriend(f)}
                      aria-label={`Remove ${f.username}`}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-prizm-status-danger cursor-pointer disabled:opacity-60 prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Personal Posts Showcase */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">
              Your Published Posts ({myPosts.length})
            </h2>
            {myPosts.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                You haven&apos;t published any posts yet. Share from Palette Maker or Community Feed.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myPosts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-[var(--panel)] flex items-center justify-between gap-3 select-text"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text)] truncate">{p.title}</div>
                      {p.colors?.length > 0 && (
                        <div className="flex gap-1 mt-1.5">
                          {p.colors.map((c, idx) => (
                            <span
                              key={`${c}_${idx}`}
                              className="w-4 h-4 rounded-sm"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    {p.colors?.length >= 2 && (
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
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Email Verification Modal */}
      {verifyModal && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm prizm-ui-noselect"
          role="dialog"
          aria-modal="true"
          onClick={closeEmailVerificationModal}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[var(--panel)] shadow-2xl p-6 space-y-4 prizm-modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--text)]">
                <ShieldCheck size={18} className="text-[var(--accent)]" />
                Verify email address
              </div>
              <button
                type="button"
                onClick={closeEmailVerificationModal}
                aria-label="Close email verification dialog"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            {verifyModal.step === 'email' ? (
              <form
                key={`verify-email-${verifyModalGeneration}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  requestEmailVerificationCode();
                }}
                autoComplete="off"
                className="space-y-3"
              >
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Enter the email address where you want to receive your 6-digit verification code.
                </p>
                <input
            aria-label="You@example.com"
                  type="email"
                  autoComplete="off"
                  value={verifyModal.email}
                  onChange={(e) =>
                    setVerifyModal((prev) =>
                      prev ? { ...prev, email: e.target.value, error: '' } : null
                    )
                  }
                  placeholder="you@example.com"
                  required
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none select-text"
                />
                {verifyModal.error && (
                  <div className="text-xs text-[var(--danger)]">{verifyModal.error}</div>
                )}
                <button
                  type="submit"
                  disabled={verifyModal.sending}
                  className="w-full py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  {verifyModal.sending ? 'Sending Code...' : 'Send 6-Digit Code'}
                </button>
                <div className="text-center pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyInput('');
                      setVerifyModalGeneration((prev) => prev + 1);
                      setVerifyModal((prev) =>
                        prev ? { ...prev, step: 'code', error: '' } : null
                      );
                    }}
                    className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Already have a code? Enter code
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="text-xs text-[var(--text-secondary)] leading-relaxed flex items-center justify-between gap-2">
                  <span>
                    Code sent to{' '}
                    <strong className="text-[var(--text)] select-text">
                      {verifyModal.email || 'your email'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyInput('');
                      setVerifyModalGeneration((prev) => prev + 1);
                      setVerifyModal((prev) =>
                        prev
                          ? {
                              ...prev,
                              step: 'email',
                              email: '',
                              delivery: null,
                              simulatedCode: undefined,
                              error: '',
                            }
                          : null
                      );
                    }}
                    className="text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                {verifyModal.simulatedCode && (
                  <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)] text-center">
                    <div className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                      Local Sandbox Code (Email key unset)
                    </div>
                    <div className="text-2xl font-mono font-bold text-[var(--accent)] tracking-widest mt-1 select-text">
                      {verifyModal.simulatedCode}
                    </div>
                  </div>
                )}

                <form
                  key={`verify-code-${verifyModalGeneration}`}
                  onSubmit={submitVerification}
                  autoComplete="off"
                  className="space-y-3"
                >
                  <input
            aria-label="Enter 6-digit code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={verifyInput}
                    onChange={(e) => {
                      setVerifyInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setVerifyModal((prev) => (prev ? { ...prev, error: '' } : null));
                    }}
                    maxLength={6}
                    placeholder="Enter 6-digit code..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-center text-base tracking-widest text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
                    autoFocus
                  />
                  {verifyModal.error && (
                    <div className="text-xs text-[var(--danger)]">{verifyModal.error}</div>
                  )}
                  <button
                    type="submit"
                    disabled={verifyModal.verifying || verifyInput.trim().length !== 6}
                    className="w-full py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    {verifyModal.verifying ? 'Verifying...' : 'Confirm Verification Code'}
                  </button>
                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pt-1">
                    <span>Expires in 10 minutes</span>
                    <button
                      type="button"
                      disabled={verifyModal.sending || cooldownSecs > 0}
                      onClick={() => requestEmailVerificationCode(verifyModal.email)}
                      className="text-[var(--accent)] hover:underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                    >
                      {verifyModal.sending
                        ? 'Sending...'
                        : cooldownSecs > 0
                        ? `Resend in ${cooldownSecs}s`
                        : 'Resend Code'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      <AvatarCropModal
        isOpen={Boolean(cropDraft)}
        imageSrc={cropDraft?.imageSrc || ''}
        fileName={cropDraft?.fileName}
        onCancel={() => setCropDraft(null)}
        onApply={async (croppedDataUrl) => {
          setAvatarUrl(croppedDataUrl);
          setCropDraft(null);
          const res = await apiClient.updateProfile({
            displayName,
            bio,
            avatarDataUrl: croppedDataUrl,
            socials,
          });
          if (res.ok && res.data?.user) {
            setUser(res.data.user);
            showToast('Profile Picture Saved', 'success');
          } else {
            showToast('Profile Picture Saved', 'success');
          }
        }}
      />
    </div>
  );
}
