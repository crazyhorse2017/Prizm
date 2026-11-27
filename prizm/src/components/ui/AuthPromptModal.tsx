import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, UserPlus, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import {
  ensureUserE2EEKeys,
  restoreOrProvisionE2EEKeysWithPassword,
} from '../../utils/e2ee.ts';
import { SocialBrandIcon } from './SocialBrandIcon.tsx';

export function AuthPromptModal() {
  const {
    authModal,
    setAuthModal,
    backendStatus,
    siteStatus,
    applyAuthSessionBundle,
    showToast,
    navigate,
    setSuspendedLock,
    setUsernameWarning,
  } = usePrizm();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [openGeneration, setOpenGeneration] = useState<number>(0);
  const [identifier, setIdentifier] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [forgotIdentifier, setForgotIdentifier] = useState<string>('');
  const [resetCode, setResetCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [simulatedResetCode, setSimulatedResetCode] = useState<string>('');
  const [resetInfo, setResetInfo] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  const [providerPending, setProviderPending] = useState<string | null>(null);
  const [providerHandle, setProviderHandle] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const isOpen = Boolean(authModal?.open);

  const resetFormState = (nextMode?: 'login' | 'register' | 'forgot') => {
    setIdentifier('');
    setUsername('');
    setDisplayName('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setForgotStep('request');
    setForgotIdentifier('');
    setResetCode('');
    setNewPassword('');
    setShowNewPassword(false);
    setSimulatedResetCode('');
    setResetInfo('');
    setResendCooldown(0);
    setProviderPending(null);
    setProviderHandle('');
    setError('');
    setSubmitting(false);
    if (nextMode) {
      setMode(nextMode);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setOpenGeneration((prev) => prev + 1);
      resetFormState(authModal.initialMode || 'login');
    } else {
      resetFormState('login');
    }
  }, [isOpen, authModal.initialMode]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  const close = () => {
    resetFormState('login');
    setAuthModal({ open: false, reason: '' });
  };

  const switchMode = (nextMode: 'login' | 'register' | 'forgot') => {
    setOpenGeneration((prev) => prev + 1);
    resetFormState(nextMode);
  };

  const applyBundle = (data: any, welcomeMsg: string) => {
    applyAuthSessionBundle(data);
    showToast(welcomeMsg, 'success');
    close();
  };

  const syncE2eeAfterAuth = async (bundle: any, accountPassword?: string) => {
    const authUser = bundle?.user;
    if (!authUser?.id) return bundle;
    try {
      if (accountPassword) {
        const provisioned = await restoreOrProvisionE2EEKeysWithPassword({
          userId: authUser.id,
          password: accountPassword,
          serverPublicKey: authUser.e2eePublicKey || null,
          serverKeyBackup: authUser.e2eeKeyBackup || null,
        });
        if (provisioned.needsServerSync) {
          const syncRes = await apiClient.updateE2EEKey(
            provisioned.e2eePublicKey,
            provisioned.e2eeKeyBackup ?? undefined
          );
          if (syncRes.ok) {
            return {
              ...bundle,
              user: {
                ...authUser,
                e2eePublicKey: provisioned.e2eePublicKey,
                ...(provisioned.e2eeKeyBackup
                  ? { e2eeKeyBackup: provisioned.e2eeKeyBackup }
                  : {}),
              },
            };
          }
        }
        return {
          ...bundle,
          user: {
            ...authUser,
            e2eePublicKey: provisioned.e2eePublicKey,
          },
        };
      }

      const { bundle: keyBundle, needsServerSync } = await ensureUserE2EEKeys(
        authUser.id,
        authUser.e2eePublicKey || null
      );
      if (keyBundle && needsServerSync) {
        const syncRes = await apiClient.updateE2EEKey(keyBundle.publicJwk);
        if (syncRes.ok) {
          return {
            ...bundle,
            user: {
              ...authUser,
              e2eePublicKey: keyBundle.publicJwk,
            },
          };
        }
      }
    } catch {
      // Web Crypto may be unavailable in restricted contexts
    }
    return bundle;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await apiClient.login({ identifier: identifier.trim(), password });
        if (!res.ok) {
          if (res.data?.suspendedAccount?.suspended) {
            setSuspendedLock(res.data.suspendedAccount);
            close();
            return;
          }
          setError(res.data?.error || 'Could not sign in.');
          return;
        }
        const synced = await syncE2eeAfterAuth(res.data, password);
        applyBundle(synced, `Welcome back, @${synced.user.username}`);
      } else if (mode === 'register') {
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
        if (res.data?.usernameWarning?.flagged) {
          setUsernameWarning(res.data.usernameWarning);
        }
        const synced = await syncE2eeAfterAuth(res.data, password);
        applyBundle(synced, `Account @${synced.user.username} created`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const requestResetCode = async () => {
    setError('');
    const lookup = forgotIdentifier.trim();
    if (!lookup) {
      setError('Enter your @username or email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.forgotPassword(lookup);
      if (!res.ok) {
        if (res.data?.retryAfterSeconds) {
          setResendCooldown(Number(res.data.retryAfterSeconds));
        }
        setError(res.data?.error || 'Could not send reset code.');
        return;
      }
      setForgotStep('reset');
      setResendCooldown(Number(res.data?.cooldownSeconds || 60));
      setSimulatedResetCode(res.data?.simulatedCode ? String(res.data.simulatedCode) : '');
      if (res.data?.maskedEmail) {
        setResetInfo(`A 6-digit recovery code was sent to ${res.data.maskedEmail}.`);
      } else {
        setResetInfo(
          res.data?.message ||
            'If an account matching that handle or email has a recovery email, a 6-digit reset code has been sent.'
        );
      }
      showToast('Password recovery code dispatched', 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (forgotStep === 'request') {
      await requestResetCode();
      return;
    }

    setError('');
    const cleanCode = resetCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError('Enter the 6-digit password reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.resetPassword({
        email: forgotIdentifier.trim(),
        code: cleanCode,
        newPassword,
      });
      if (!res.ok) {
        setError(res.data?.error || 'Could not reset password.');
        return;
      }
      showToast(res.data?.message || 'Password updated. You can now sign in.', 'success');
      switchMode('login');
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
        const synced = await syncE2eeAfterAuth(loginAttempt.data);
        applyBundle(synced, `Signed in as @${synced.user.username}`);
        return;
      }
      if (loginAttempt.data?.suspendedAccount?.suspended) {
        setSuspendedLock(loginAttempt.data.suspendedAccount);
        close();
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
      if (regAttempt.data?.usernameWarning?.flagged) {
        setUsernameWarning(regAttempt.data.usernameWarning);
      }
      const synced = await syncE2eeAfterAuth(regAttempt.data);
      applyBundle(synced, `Created @${synced.user.username}`);
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle =
    mode === 'forgot'
      ? 'Reset your password'
      : mode === 'login'
      ? 'Sign in to Prizm'
      : 'Create your Prizm account';

  const modalSubtitle =
    mode === 'forgot'
      ? forgotStep === 'request'
        ? 'Enter your email or @username to receive a 6-digit recovery code.'
        : 'Enter your 6-digit code and choose a new studio password.'
      : authModal.reason || 'Save colors, sync palettes, and share on the Community Feed.';

  return (
    <div
      data-clarity-mask="true"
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
              {mode === 'forgot' ? (
                <KeyRound size={19} />
              ) : mode === 'login' ? (
                <Lock size={19} />
              ) : (
                <UserPlus size={19} />
              )}
            </div>
            <div>
              <h3 id="prizm-auth-title" className="text-base font-semibold text-[var(--text)]">
                {modalTitle}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{modalSubtitle}</p>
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
            Account database is currently offline. Guest color tools remain available.
          </div>
        )}

        {siteStatus?.siteFrozen && (
          <div className="mt-3 p-3 rounded-xl bg-[var(--danger)]/10 border border-[var(--danger)]/30 text-xs text-[var(--text)] leading-relaxed">
            Site Freeze is active: only administrator accounts can sign in or recover passwords right now.
          </div>
        )}

        {providerPending ? (
          <form
            key={`provider-${providerPending}-${openGeneration}`}
            onSubmit={handleProviderContinue}
            autoComplete="off"
            className="mt-4 space-y-3"
          >
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Local {providerPending.charAt(0).toUpperCase() + providerPending.slice(1)} handle setup
            </div>
            <input
              type="text"
              autoComplete="off"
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
                  setProviderHandle('');
                  setError('');
                  setOpenGeneration((prev) => prev + 1);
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
        ) : mode === 'forgot' ? (
          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to Sign In</span>
            </button>

            <form
              key={`forgot-${forgotStep}-${openGeneration}`}
              onSubmit={handleForgotSubmit}
              autoComplete="off"
              className="space-y-3"
            >
              {forgotStep === 'request' ? (
                <>
                  <input
                    type="text"
                    autoComplete="off"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="Email or @username"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    required
                    autoFocus
                  />
                  {error && <div className="text-xs text-[var(--danger)]">{error}</div>}
                  <button
                    type="submit"
                    disabled={submitting || !backendStatus.d1Bound || resendCooldown > 0}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                  >
                    {submitting
                      ? 'Sending code...'
                      : resendCooldown > 0
                      ? `Wait ${resendCooldown}s to send code`
                      : 'Send Reset Code'}
                  </button>
                </>
              ) : (
                <>
                  {resetInfo && (
                    <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text-secondary)] leading-relaxed">
                      {resetInfo}
                    </div>
                  )}

                  {simulatedResetCode && (
                    <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 flex items-center justify-between gap-3">
                      <div className="text-xs text-[var(--text)]">
                        Sandbox delivery: Code{' '}
                        <span className="font-mono font-semibold tracking-wider">{simulatedResetCode}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setResetCode(simulatedResetCode)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold shrink-0 cursor-pointer hover:opacity-90"
                      >
                        Fill Code
                      </button>
                    </div>
                  )}

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit recovery code"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm font-mono tracking-[0.25em] text-[var(--text)] placeholder:text-[var(--text-secondary)] placeholder:tracking-normal placeholder:font-sans focus:border-[var(--accent)] focus:outline-none"
                    required
                  />

                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New Password (min 6 characters)"
                      minLength={6}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      aria-pressed={showNewPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        setForgotIdentifier('');
                        setResetCode('');
                        setNewPassword('');
                        setSimulatedResetCode('');
                        setResetInfo('');
                        setShowNewPassword(false);
                        setError('');
                        setOpenGeneration((prev) => prev + 1);
                      }}
                      className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      Change email / @username
                    </button>
                    <button
                      type="button"
                      disabled={submitting || resendCooldown > 0}
                      onClick={requestResetCode}
                      className="text-[var(--accent)] hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                    >
                      {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}
                    </button>
                  </div>

                  {error && <div className="text-xs text-[var(--danger)]">{error}</div>}

                  <button
                    type="submit"
                    disabled={submitting || !backendStatus.d1Bound}
                    className="w-full py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                  >
                    {submitting ? 'Updating password...' : 'Reset Password'}
                  </button>
                </>
              )}
            </form>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <button
                type="button"
                onClick={() => switchMode('login')}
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
                onClick={() => switchMode('register')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                Create Account
              </button>
            </div>

            {mode === 'register' && siteStatus?.disableRegistrations && (
              <div className="mt-3 p-2.5 rounded-xl bg-[var(--warning)]/10 border border-[var(--warning)]/30 text-xs text-[var(--text)]">
                New account registrations are temporarily paused by studio administrators.
              </div>
            )}

            <form
              key={`${mode}-${openGeneration}`}
              onSubmit={handleSubmit}
              autoComplete="off"
              className="mt-4 space-y-3"
            >
              {mode === 'login' ? (
                <input
                  type="text"
                  autoComplete="off"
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
                    autoComplete="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose @username (3–24 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      autoComplete="off"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Display name (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <input
                      type="email"
                      autoComplete="off"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Password' : 'Password (min 6 characters)'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {mode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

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
                      resetFormState();
                      setProviderPending(p.id);
                      setOpenGeneration((prev) => prev + 1);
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
