import { useState } from 'react';
import type { FormEvent } from 'react';
import { Lock, UserPlus, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { SocialBrandIcon } from './SocialBrandIcon.tsx';

export function AuthPromptModal() {
  const {
    authModal,
    setAuthModal,
    backendStatus,
    setUser,
    setSavedColors,
    setSavedPalettes,
    setFriends,
    setAiQuota,
    setSavedPaymentMethods,
    showToast,
    navigate,
  } = usePrizm();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [providerPending, setProviderPending] = useState<string | null>(null);
  const [providerHandle, setProviderHandle] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  if (!authModal?.open) return null;

  const close = () => {
    setError('');
    setProviderPending(null);
    setAuthModal({ open: false, reason: '' });
  };

  const applyBundle = (data: any, welcomeMsg: string) => {
    setUser(data.user);
    setSavedColors(data.savedColors || []);
    setSavedPalettes(data.savedPalettes || []);
    setFriends(data.friends || []);
    if (data?.aiQuota) {
      setAiQuota(data.aiQuota);
    }
    if (data?.savedPaymentMethods || data?.user?.savedPaymentMethods) {
      setSavedPaymentMethods(data.savedPaymentMethods || data.user.savedPaymentMethods);
    }
    showToast(welcomeMsg, 'success');
    close();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await apiClient.login({ identifier: identifier.trim(), password });
        if (!res.ok) {
          setError(res.data?.error || 'Could not sign in.');
          return;
        }
        applyBundle(res.data, `Welcome back, @${res.data.user.username}`);
      } else {
        const res = await apiClient.register({
          username: username.trim(),
          displayName: displayName.trim() || username.trim(),
          email: email.trim() || undefined,
          password,
          provider: 'local',
        });
        if (!res.ok) {
          setError(res.data?.error || 'Could not create account.');
          return;
        }
        applyBundle(res.data, `Account @${res.data.user.username} created`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleProviderContinue = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!providerPending) return;
    setError('');
    const handle = providerHandle.trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(handle)) {
      setError('Choose a 3–24 character @username (letters, numbers, underscores).');
      return;
    }
    setSubmitting(true);
    try {
      const loginAttempt = await apiClient.login({ identifier: handle, provider: providerPending });
      if (loginAttempt.ok) {
        applyBundle(loginAttempt.data, `Signed in as @${loginAttempt.data.user.username}`);
        return;
      }
      const regAttempt = await apiClient.register({
        username: handle,
        displayName: handle,
        provider: providerPending,
      });
      if (!regAttempt.ok) {
        setError(regAttempt.data?.error || 'Unable to continue with provider.');
        return;
      }
      applyBundle(regAttempt.data, `Created @${regAttempt.data.user.username}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-auth-title"
      onClick={close}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              {mode === 'login' ? <Lock size={19} /> : <UserPlus size={19} />}
            </div>
            <div>
              <h3 id="prizm-auth-title" className="text-base font-semibold text-[var(--text)]">
                {mode === 'login' ? 'Sign in to Prizm' : 'Create your Prizm account'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {authModal.reason || 'Save colors, sync palettes, and share on the Community Feed.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {!backendStatus.d1Bound && (
          <div className="mt-4 p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text-secondary)] leading-relaxed">
            Cloudflare D1 database is not linked yet on this deployment (`DB` binding missing). Guest color tools remain unlocked; link `prizm-db` via `DEPLOY.md` to enable persistent accounts.
          </div>
        )}

        {providerPending ? (
          <form onSubmit={handleProviderContinue} className="mt-4 space-y-3">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Local {providerPending.charAt(0).toUpperCase() + providerPending.slice(1)} handle setup
            </div>
            <input
              type="text"
              value={providerHandle}
              onChange={(e) => setProviderHandle(e.target.value)}
              placeholder="@username (existing or new)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              autoFocus
            />
            {error && <div className="text-xs text-[var(--danger)]">{error}</div>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setProviderPending(null);
                  setError('');
                }}
                className="flex-1 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm text-[var(--text)] cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting || !backendStatus.d1Bound}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {submitting ? 'Connecting...' : 'Continue'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'login' ? (
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Username, email, or phone"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                  required
                />
              ) : (
                <>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose @username (3–24 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Display name (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Password' : 'Password (min 6 characters)'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                required
              />

              {error && <div className="text-xs text-[var(--danger)]">{error}</div>}

              <button
                type="submit"
                disabled={submitting || !backendStatus.d1Bound}
                className="w-full py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {submitting ? 'Working...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-[var(--border)]">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-2 text-center">
                Or quick handle via local provider profile
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'google', label: 'Google' },
                  { id: 'apple', label: 'Apple' },
                  { id: 'microsoft', label: 'Microsoft' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!backendStatus.d1Bound}
                    onClick={() => {
                      setError('');
                      setProviderPending(p.id);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    <SocialBrandIcon brand={p.id} size={14} />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  close();
                  navigate('profile');
                }}
                className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
              >
                Open full Profile & Verification view &rarr;
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
