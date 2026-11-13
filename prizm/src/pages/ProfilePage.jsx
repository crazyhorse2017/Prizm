import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { apiClient } from '../utils/apiClient.js';
import {
  compressImageFileToDataUrl,
  generatePromptAvatarSvg,
} from '../utils/avatarGenerator.js';
import { SocialBrandIcon } from '../components/ui/SocialBrandIcon.jsx';

export function ProfilePage() {
  const {
    user,
    setUser,
    friends,
    setFriends,
    refreshSession,
    requireAuth,
    openConfirm,
    setActivePalette,
    navigate,
    showToast,
  } = usePrizm();

  // Editable Profile State
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [socials, setSocials] = useState({ instagram: '', dribbble: '', twitter: '', website: '' });
  const [avatarPrompt, setAvatarPrompt] = useState('Midnight Prism Quartz');
  const [savingProfile, setSavingProfile] = useState(false);

  // Simulated Verification Modal
  const [verifyModal, setVerifyModal] = useState(null);
  const [verifyInput, setVerifyInput] = useState('');

  // Friends State
  const [friendHandle, setFriendHandle] = useState('');
  const [friendError, setFriendError] = useState('');

  // Personal Posts Showcase
  const [myPosts, setMyPosts] = useState([]);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName || user.username || '');
    setBio(user.bio || '');
    setAvatarUrl(user.avatarDataUrl || '');
    setSocials({
      instagram: user.socials?.instagram || '',
      dribbble: user.socials?.dribbble || '',
      twitter: user.socials?.twitter || '',
      website: user.socials?.website || '',
    });

    apiClient.getPosts('all', '').then((res) => {
      if (res.ok && Array.isArray(res.data?.posts)) {
        setMyPosts(res.data.posts.filter((p) => p.author?.id === user.id));
      }
    });
  }, [user]);

  if (!user) {
    return (
      <div className="prizm-page-enter max-w-2xl mx-auto py-12">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <User size={26} />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Your Prizm Profile</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            Create an account or sign in to customize your display name, generate a geometric prism avatar, connect with <code className="font-mono">@username</code> friends, and showcase your published palettes.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => requireAuth('Sign in or create an account to manage your profile.')}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              Sign In / Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e) => {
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
      setUser(res.data.user);
      showToast('Profile saved to Cloudflare D1', 'success');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 256);
      setAvatarUrl(dataUrl);
      showToast('Resized image to 256×256 — click Save Profile to persist');
    } catch (err) {
      showToast(err.message || 'Could not process image.', 'error');
    }
  };

  const handleGenerateSvgAvatar = () => {
    const svgUrl = generatePromptAvatarSvg(avatarPrompt);
    setAvatarUrl(svgUrl);
    showToast('Generated vector prism avatar — click Save Profile to persist');
  };

  const startVerification = async (channel) => {
    const res = await apiClient.requestVerificationCode(channel);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not request code.', 'error');
      return;
    }
    setVerifyInput('');
    setVerifyModal({ channel, simulatedCode: res.data.simulatedCode });
  };

  const submitVerification = async (e) => {
    e.preventDefault();
    const res = await apiClient.verifyCode(verifyInput.trim());
    if (!res.ok) {
      showToast(res.data?.error || 'Verification code mismatch.', 'error');
      return;
    }
    setVerifyModal(null);
    await refreshSession();
    showToast('Verification badge activated', 'success');
  };

  const handleAddFriend = async (e) => {
    e.preventDefault();
    setFriendError('');
    const res = await apiClient.addFriend(friendHandle.trim());
    if (!res.ok) {
      setFriendError(res.data?.error || 'Unable to add friend.');
      return;
    }
    setFriends(res.data.friends || []);
    setFriendHandle('');
    showToast('Friend connected', 'success');
  };

  const handleRemoveFriend = async (friend) => {
    const ok = await openConfirm({
      title: 'Remove Friend?',
      message: `Remove @${friend.username} from your friends list?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.removeFriend(friend.id);
    if (res.ok) {
      setFriends(res.data.friends || []);
      showToast(`Removed @${friend.username}`);
    }
  };

  const handleLogout = async () => {
    await apiClient.logout();
    await refreshSession();
    showToast('Signed out');
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Profile Studio</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Manage identity, custom avatar, simulated contact verification, social links, and real @username connections.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-semibold text-[var(--text)] cursor-pointer"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form + Avatar Studio */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.username}
                className="w-20 h-20 rounded-2xl object-cover border border-[var(--border)] shrink-0 shadow-md"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-2xl font-extrabold shrink-0">
                {user.username.slice(0, 1).toUpperCase()}
              </div>
            )}

            <div className="flex-1 min-w-[200px] space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-[var(--text)]">@{user.username}</span>
                {user.verifiedEmail && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/15 text-[var(--success)] text-[10px] font-bold">
                    <CheckCircle2 size={11} /> Email Verified
                  </span>
                )}
                {user.verifiedPhone && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/15 text-[var(--success)] text-[10px] font-bold">
                    <CheckCircle2 size={11} /> Phone Verified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] cursor-pointer">
                  <Upload size={13} /> Upload Image
                  <input type="file" accept="image/*" onChange={handleUploadAvatar} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={() => startVerification('email')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                >
                  <Mail size={12} /> Verify Email
                </button>
                <button
                  type="button"
                  onClick={() => startVerification('phone')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                >
                  <Phone size={12} /> Verify Phone
                </button>
              </div>
            </div>
          </div>

          {/* Prompt SVG Avatar Generator */}
          <div className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Zero-API AI Geometric Avatar Generator
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={avatarPrompt}
                onChange={(e) => setAvatarPrompt(e.target.value)}
                placeholder="Describe avatar vibe (e.g. Emerald Dusk)..."
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleGenerateSvgAvatar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] cursor-pointer"
              >
                <Sparkles size={13} className="text-[var(--accent)]" /> Generate SVG
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={48}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Bio
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={280}
                placeholder="Share your color focus, design system specialty, or portfolio note..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                { key: 'instagram', label: 'Instagram', placeholder: '@handle' },
                { key: 'dribbble', label: 'Dribbble', placeholder: 'dribbble.com/you' },
                { key: 'twitter', label: 'X / Twitter', placeholder: '@handle' },
                { key: 'website', label: 'Portfolio URL', placeholder: 'https://...' },
              ].map((s) => (
                <div key={s.key}>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mb-1">
                    <SocialBrandIcon brand={s.key} size={13} />
                    <span>{s.label}</span>
                  </label>
                  <input
                    type="text"
                    value={socials[s.key]}
                    onChange={(e) =>
                      setSocials((prev) => ({ ...prev, [s.key]: e.target.value }))
                    }
                    placeholder={s.placeholder}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>

        {/* Friends + Personal Posts Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* @username Friends */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
              <UserPlus size={16} className="text-[var(--accent)]" /> Friends ({friends.length})
            </h2>
            <form onSubmit={handleAddFriend} className="flex gap-2">
              <input
                type="text"
                value={friendHandle}
                onChange={(e) => setFriendHandle(e.target.value)}
                placeholder="Add real @username..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Add
              </button>
            </form>
            {friendError && <div className="text-xs text-[var(--danger)]">{friendError}</div>}

            {friends.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No friends added yet. Enter the exact <code className="font-mono">@username</code> of another registered account to connect.
              </p>
            ) : (
              <div className="space-y-2">
                {friends.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text)] truncate">
                        {f.displayName || f.username}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                        @{f.username}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFriend(f)}
                      aria-label={`Remove ${f.username}`}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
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
            <h2 className="text-base font-bold text-[var(--text)]">
              Your Published Posts ({myPosts.length})
            </h2>
            {myPosts.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                You haven&apos;t published any posts yet. Share from Palette Maker or Community Feed.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myPosts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-3"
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
                        className="px-2.5 py-1 rounded-lg bg-[var(--panel)] text-[11px] font-semibold text-[var(--text)] cursor-pointer shrink-0"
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

      {/* Simulated 6-Digit Verification Modal */}
      {verifyModal && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setVerifyModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4 prizm-modal-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--text)]">
                <ShieldCheck size={18} className="text-[var(--accent)]" />
                Verify {verifyModal.channel === 'phone' ? 'Phone' : 'Email'} (Simulated)
              </div>
              <button
                type="button"
                onClick={() => setVerifyModal(null)}
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)] text-center">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Simulated 6-Digit Code Banner
              </div>
              <div className="text-2xl font-mono font-extrabold text-[var(--accent)] tracking-widest mt-1">
                {verifyModal.simulatedCode}
              </div>
            </div>

            <form onSubmit={submitVerification} className="space-y-3">
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                maxLength={6}
                placeholder="Enter 6-digit code..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-center text-base tracking-widest text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Confirm Verification Code
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
