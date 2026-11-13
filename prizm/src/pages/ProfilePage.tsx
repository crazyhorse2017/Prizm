import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  ImagePlus,
  Link2,
  LogOut,
  Plus,
  Send,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { ACCENT_PRESETS, usePrizm } from '../context/PrizmContext';
import { getRecommendedTextColor } from '../utils/colorMath';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    updateProfile,
    posts,
    addPost,
    likePost,
    activeColor,
    activePalette,
    settings,
    loginWithGoogle,
    logoutFirebase,
    firebaseUser,
    firebaseConfigured,
    showToast,
  } = usePrizm();

  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signup');
  const [identifier, setIdentifier] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState(profile.displayName);
  const [usernameInput, setUsernameInput] = useState(profile.username);
  const [emailInput, setEmailInput] = useState(profile.email);
  const [phoneInput, setPhoneInput] = useState(profile.phone);

  const [verifyModal, setVerifyModal] = useState<{
    type: 'email' | 'sms';
    expectedCode: string;
  } | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');

  const [friendUsername, setFriendUsername] = useState('');
  const [avatarPrompt, setAvatarPrompt] = useState('refractive prism crystal portrait');
  const [generatingAvatar, setGeneratingAvatar] = useState(false);

  const [postTitle, setPostTitle] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [postType, setPostType] = useState<'color' | 'palette'>('palette');

  const accentHex =
    ACCENT_PRESETS.find((a) => a.id === settings.accent)?.hex ?? '#8B75C9';

  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authTab === 'signup' && (!usernameInput.trim() || !displayNameInput.trim())) {
      showToast('Username and display name are required', 'warning');
      return;
    }
    if (authTab === 'signin' && !identifier.trim()) {
      showToast('Enter your email, phone number, or username', 'warning');
      return;
    }
    updateProfile({
      signedIn: true,
      username: usernameInput.trim() || identifier.trim(),
      displayName: displayNameInput.trim() || identifier.trim(),
      email: emailInput.trim() || (identifier.includes('@') ? identifier.trim() : profile.email),
      phone: phoneInput.trim(),
      authProvider: 'email',
    });
    showToast(authTab === 'signup' ? 'Profile created' : 'Signed in to Prizm', 'success');
  };

  const handleProviderAuth = (provider: 'apple' | 'microsoft') => {
    updateProfile({
      signedIn: true,
      authProvider: provider,
      emailVerified: true,
    });
    showToast(`Signed in with ${provider === 'apple' ? 'Apple' : 'Microsoft'}`, 'success');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ avatarUrl: reader.result });
        showToast('Profile picture uploaded', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiAvatar = async () => {
    if (!avatarPrompt.trim()) {
      showToast('Enter a prompt to generate an AI avatar', 'warning');
      return;
    }
    setGeneratingAvatar(true);
    try {
      const res = await fetch('/api/generate-avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: avatarPrompt, accent: accentHex }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Avatar generation failed');
      updateProfile({ avatarUrl: data.dataUrl });
      showToast('Generated profile avatar', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to generate avatar', 'danger');
    } finally {
      setGeneratingAvatar(false);
    }
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const handle = friendUsername.trim().replace(/^@/, '');
    if (!handle) return;
    if (profile.friends.includes(handle)) {
      showToast(`@${handle} is already in your friends list`, 'warning');
      return;
    }
    updateProfile({ friends: [...profile.friends, handle] });
    setFriendUsername('');
    showToast(`Added @${handle} as a friend`, 'success');
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim()) {
      showToast('Give your post a title', 'warning');
      return;
    }
    addPost({
      authorUsername: profile.username,
      authorName: profile.displayName,
      authorAvatar: profile.avatarUrl,
      title: postTitle.trim(),
      caption: postCaption.trim(),
      type: postType,
      colors: postType === 'color' ? [activeColor] : activePalette.slice(0, 5),
    });
    setPostTitle('');
    setPostCaption('');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Creator Profile &amp; Community
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {firebaseConfigured
              ? 'Google Sign-In & Firestore synchronization ready'
              : 'Local profile session active (configure Firebase project permissions for cloud sync)'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loginWithGoogle}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <span>
              {firebaseUser
                ? `Connected: ${firebaseUser.displayName || firebaseUser.email}`
                : 'Sign in with Google'}
            </span>
          </button>
          {(profile.signedIn || firebaseUser) && (
            <button
              type="button"
              onClick={logoutFirebase}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Account, Avatar, Verification, Socials & Friends */}
        <div className="lg:col-span-5 space-y-6">
          {/* Profile Identity + Avatar Upload / AI Generator */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
            <div className="flex items-center gap-4">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border border-[var(--border)] shrink-0"
                />
              ) : (
                <div
                  className="w-16 h-16 rounded-2xl border border-[var(--border)] flex items-center justify-center font-display text-xl font-bold shrink-0"
                  style={{ backgroundColor: accentHex, color: getRecommendedTextColor(accentHex) }}
                >
                  {profile.displayName.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="font-display text-lg font-bold text-[var(--text)] truncate">
                  {profile.displayName}
                </div>
                <div className="font-mono text-xs text-[var(--text-secondary)]">
                  @{profile.username}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {profile.emailVerified ? 'Email verified' : 'Email unverified'} ·{' '}
                  {profile.smsVerified ? 'SMS verified' : 'SMS unverified'}
                </div>
              </div>
            </div>

            {/* Avatar Controls */}
            <div className="space-y-2.5 pt-3 border-t border-[var(--border)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Profile Picture (Upload or AI Prompt)
                </span>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer">
                  <ImagePlus size={13} />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={avatarPrompt}
                  onChange={(e) => setAvatarPrompt(e.target.value)}
                  placeholder="Describe an AI prism avatar..."
                  aria-label="AI avatar prompt"
                  className="flex-1 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={handleGenerateAiAvatar}
                  disabled={generatingAvatar}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Sparkles size={13} />
                  <span>{generatingAvatar ? 'Generating...' : 'AI Avatar'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Sign In / Sign Up & Verification */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                Account &amp; Verification
              </h2>
              <div className="inline-flex p-1 rounded-lg bg-[var(--panel)] border border-[var(--border)]">
                {(['signup', 'signin'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setAuthTab(t)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      authTab === t ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
                    }`}
                    style={authTab === t ? { backgroundColor: 'var(--accent)' } : undefined}
                  >
                    {t === 'signup' ? 'Sign Up' : 'Sign In'}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAccountSubmit} className="space-y-3 text-xs">
              {authTab === 'signin' ? (
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Email, Phone Number, or Username"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={displayNameInput}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      placeholder="Display Name"
                      className="px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      placeholder="Username"
                      className="px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Email Address"
                      className="px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="Phone Number"
                      className="px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {authTab === 'signup' ? 'Save Account Details' : 'Sign In'}
              </button>
            </form>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={loginWithGoogle}
                className="py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Google
              </button>
              <button
                type="button"
                onClick={() => handleProviderAuth('apple')}
                className="py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Apple
              </button>
              <button
                type="button"
                onClick={() => handleProviderAuth('microsoft')}
                className="py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Microsoft
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  setVerifyCodeInput('');
                  setVerifyModal({ type: 'email', expectedCode: '482910' });
                }}
                className="py-2 px-3 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {profile.emailVerified && <CheckCircle2 size={13} className="text-[var(--success)]" />}
                <span>Verify Email Code</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setVerifyCodeInput('');
                  setVerifyModal({ type: 'sms', expectedCode: '739204' });
                }}
                className="py-2 px-3 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {profile.smsVerified && <CheckCircle2 size={13} className="text-[var(--success)]" />}
                <span>Verify SMS Code</span>
              </button>
            </div>
          </section>

          {/* Social Links & Friends */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--text)] inline-flex items-center gap-2">
              <Link2 size={16} className="text-[var(--accent)]" />
              <span>Social Links &amp; Friends</span>
            </h2>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {(['instagram', 'dribbble', 'twitter', 'website'] as const).map((field) => (
                <input
                  key={field}
                  type="text"
                  value={profile.socials[field]}
                  onChange={(e) =>
                    updateProfile({
                      socials: { ...profile.socials, [field]: e.target.value },
                    })
                  }
                  placeholder={field === 'twitter' ? 'Twitter / X handle' : `${field} URL/handle`}
                  aria-label={`${field} link`}
                  className="px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              ))}
            </div>

            <form onSubmit={handleAddFriend} className="flex gap-2 pt-2 border-t border-[var(--border)]">
              <input
                type="text"
                value={friendUsername}
                onChange={(e) => setFriendUsername(e.target.value)}
                placeholder="Add friend by @username"
                aria-label="Friend username"
                className="flex-1 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <UserPlus size={13} />
                <span>Add</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
              {profile.friends.map((friend) => (
                <span key={friend} className="font-mono">
                  @{friend}
                </span>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Create Post + Community Feed */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                Publish Color or Palette Post
              </h2>
              <div className="inline-flex p-1 rounded-lg bg-[var(--panel)] border border-[var(--border)]">
                {(['palette', 'color'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPostType(t)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      postType === t ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
                    }`}
                    style={postType === t ? { backgroundColor: 'var(--accent)' } : undefined}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handlePublishPost} className="space-y-3">
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Post title (e.g. Dusk UI Spectrum)"
                className="w-full px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
              <textarea
                rows={2}
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                placeholder="Share notes about contrast, mood, or color theory..."
                className="w-full px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {(postType === 'color' ? [activeColor] : activePalette.slice(0, 5)).map(
                    (c, idx) => (
                      <span
                        key={`${c}-${idx}`}
                        className="w-6 h-6 rounded-md border border-[var(--border)]"
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    )
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Send size={13} />
                  <span>Publish Post</span>
                </button>
              </div>
            </form>
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Recent Color Posts
            </h2>
            {posts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text)]">{post.title}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {post.authorName} · @{post.authorUsername} · {post.type}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => likePost(post.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer tabular-nums"
                  >
                    <Heart size={13} className="text-[var(--accent)]" />
                    <span>{post.likes}</span>
                  </button>
                </div>

                {post.caption && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {post.caption}
                  </p>
                )}

                <div className="grid grid-cols-5 gap-1.5 h-12">
                  {post.colors.map((hex, i) => (
                    <div
                      key={`${hex}-${i}`}
                      className="rounded-lg border border-[var(--border)] flex items-end justify-center p-1 font-mono text-[10px] font-semibold"
                      style={{ backgroundColor: hex, color: getRecommendedTextColor(hex) }}
                    >
                      {hex}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>

      {/* Email / SMS Verification Code Modal */}
      {verifyModal && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setVerifyModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[var(--text)]">
                {verifyModal.type === 'email' ? 'Email' : 'SMS'} Verification Code
              </h3>
              <button
                type="button"
                onClick={() => setVerifyModal(null)}
                className="p-1 text-[var(--text-secondary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Enter the 6-digit verification code (<span className="font-mono text-[var(--text)]">{verifyModal.expectedCode}</span>) to confirm your {verifyModal.type}.
            </p>
            <input
              type="text"
              value={verifyCodeInput}
              onChange={(e) => setVerifyCodeInput(e.target.value)}
              placeholder="6-digit code"
              className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono text-sm text-[var(--text)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyModal(null)}
                className="px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (verifyCodeInput.trim() === verifyModal.expectedCode) {
                    updateProfile(
                      verifyModal.type === 'email' ? { emailVerified: true } : { smsVerified: true }
                    );
                    showToast(
                      `${verifyModal.type === 'email' ? 'Email' : 'SMS'} verified`,
                      'success'
                    );
                    setVerifyModal(null);
                  } else {
                    showToast('Verification code did not match', 'danger');
                  }
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Verify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
