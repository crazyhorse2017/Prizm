import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, UserPlus, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import {
  ensureUserE2EEKeys,
  restoreOrProvisionE2EEKeysWithPassword,
} from '../../utils/e2ee.ts';
import { TurnstileWidget } from './TurnstileWidget.tsx';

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

  const [forgotStep, setForgotStep] = useState<'request' | 'verify' | 'reset'>('request');
  const [forgotIdentifier, setForgotIdentifier] = useState<string>('');
  const [resetCode, setResetCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState<boolean>(false);
  const [verifyingCode, setVerifyingCode] = useState<boolean>(false);
  const [simulatedResetCode, setSimulatedResetCode] = useState<string>('');
  const [resetInfo, setResetInfo] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState<number>(0);

  const verifySeqRef = useRef<number>(0);
  const lastVerifiedAttemptRef = useRef<string>('');

  const [error, setError] = useState<string>('');
  const [forcedResetIdentifier, setForcedResetIdentifier] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  // Turnstile bot check on sign-up (only when the owner has switched it on; see TurnstileWidget).
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileRequired, setTurnstileRequired] = useState<boolean>(false);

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
    setConfirmNewPassword('');
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
    setVerifyingCode(false);
    verifySeqRef.current += 1;
    lastVerifiedAttemptRef.current = '';
    setSimulatedResetCode('');
    setResetInfo('');
    setResendCooldown(0);
    setError('');
    setForcedResetIdentifier('');
    setSubmitting(false);
    setTurnstileToken('');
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
        setForcedResetIdentifier('');
        const res = await apiClient.login({ identifier: identifier.trim(), password });
        if (!res.ok) {
          if (res.data?.suspendedAccount?.suspended) {
            setSuspendedLock(res.data.suspendedAccount);
            close();
            return;
          }
          if (res.data?.code === 'PASSWORD_RESET_REQUIRED') {
            setForcedResetIdentifier(String(res.data?.identifier || identifier.trim()));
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
          turnstileToken: turnstileToken || undefined,
        });
        if (!res.ok) {
          setError(res.data?.error || 'Could not create account.');
          // A Turnstile token works only once; the widget hands out a fresh one after a failed try.
          setTurnstileToken('');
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
      setForgotStep('verify');
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
      setShowConfirmNewPassword(false);
      setVerifyingCode(false);
      verifySeqRef.current += 1;
      lastVerifiedAttemptRef.current = '';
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

  const verifyResetCode = async (rawCode: string, force = false) => {
    const cleanCode = rawCode.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleanCode)) {
      if (force) {
        setError('Enter the 6-digit password reset code.');
      }
      return;
    }
    if (!backendStatus.d1Bound) return;
    if (!force && lastVerifiedAttemptRef.current === cleanCode) return;

    lastVerifiedAttemptRef.current = cleanCode;
    const seq = ++verifySeqRef.current;
    setError('');
    setVerifyingCode(true);
    try {
      const res = await apiClient.verifyResetCode({
        email: forgotIdentifier.trim(),
        code: cleanCode,
      });
      if (verifySeqRef.current !== seq) return;
      if (!res.ok) {
        setError(res.data?.error || 'Invalid or expired password reset code.');
        return;
      }
      setForgotStep('reset');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowNewPassword(false);
      setShowConfirmNewPassword(false);
      setError('');
    } finally {
      if (verifySeqRef.current === seq) {
        setVerifyingCode(false);
      }
    }
  };

  const handleResetCodeChange = (rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '').slice(0, 6);
    setResetCode(cleaned);
    if (cleaned.length < 6) {
      verifySeqRef.current += 1;
      setVerifyingCode(false);
      lastVerifiedAttemptRef.current = '';
      if (error) setError('');
      return;
    }
    void verifyResetCode(cleaned);
  };

  const handleForgotSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (forgotStep === 'request') {
      await requestResetCode();
      return;
    }
    if (forgotStep === 'verify') {
      await verifyResetCode(resetCode, true);
      return;
    }

    setError('');
    const cleanCode = resetCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setForgotStep('verify');
      setError('Enter the 6-digit password reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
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
        const msg = res.data?.error || 'Could not reset password.';
        if (/code|expired|attempts/i.test(msg)) {
          setForgotStep('verify');
          lastVerifiedAttemptRef.current = '';
        }
        setError(msg);
        return;
      }
      showToast(res.data?.message || 'Password updated. You can now sign in.', 'success');
      switchMode('login');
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
        : forgotStep === 'verify'
        ? 'Paste or enter your 6-digit recovery code to continue.'
        : 'Choose and confirm your new studio password.'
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
              <h3 id="prizm-auth-title" className="text-base font-medium text-[var(--text)]">
                {modalTitle}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{modalSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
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

        {mode === 'forgot' ? (
          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back to sign in</span>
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
            aria-label="Email or @username"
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
                    className="w-full py-2.5 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    {submitting
                      ? 'Sending code...'
                      : resendCooldown > 0
                      ? `Wait ${resendCooldown}s to send code`
                      : 'Send Reset Code'}
                  </button>
                </>
              ) : forgotStep === 'verify' ? (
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
                        <span className="font-mono font-medium">{simulatedResetCode}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleResetCodeChange(simulatedResetCode)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium shrink-0 cursor-pointer hover:opacity-90 min-h-10"
                      >
                        Fill code
                      </button>
                    </div>
                  )}

                  <input
                    aria-label="6-digit recovery code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={resetCode}
                    onChange={(e) => handleResetCodeChange(e.target.value)}
                    placeholder="6-digit recovery code"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm font-mono text-[var(--text)] placeholder:text-[var(--text-secondary)] placeholder:tracking-normal placeholder:font-sans focus:border-[var(--accent)] focus:outline-none"
                    required
                    autoFocus
                  />

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        setForgotIdentifier('');
                        setResetCode('');
                        setNewPassword('');
                        setConfirmNewPassword('');
                        setSimulatedResetCode('');
                        setResetInfo('');
                        setShowNewPassword(false);
                        setShowConfirmNewPassword(false);
                        setVerifyingCode(false);
                        verifySeqRef.current += 1;
                        lastVerifiedAttemptRef.current = '';
                        setError('');
                        setOpenGeneration((prev) => prev + 1);
                      }}
                      className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      Change email / @username
                    </button>
                    <button
                      type="button"
                      disabled={submitting || verifyingCode || resendCooldown > 0}
                      onClick={requestResetCode}
                      className="text-[var(--accent)] hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                    >
                      {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}
                    </button>
                  </div>

                  {error && <div className="text-xs text-[var(--danger)]">{error}</div>}

                  <button
                    type="submit"
                    disabled={submitting || verifyingCode || resetCode.length < 6 || !backendStatus.d1Bound}
                    className="w-full py-2.5 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    {verifyingCode ? 'Verifying code...' : 'Verify code'}
                  </button>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] leading-relaxed flex items-center gap-2">
                    <CheckCircle2 size={15} className="text-[var(--status-success)] shrink-0" aria-hidden="true" />
                    <span>Recovery code verified. Enter your new password below.</span>
                  </div>

                  <div className="relative">
                    <input
                      aria-label="New password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="New password (min 6 characters)"
                      minLength={6}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                      required
                      autoFocus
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

                  <div className="relative">
                    <input
                      aria-label="Confirm new password"
                      type={showConfirmNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmNewPassword}
                      onChange={(e) => {
                        setConfirmNewPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Confirm new password"
                      minLength={6}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmNewPassword((prev) => !prev)}
                      aria-label={showConfirmNewPassword ? 'Hide confirm new password' : 'Show confirm new password'}
                      aria-pressed={showConfirmNewPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      {showConfirmNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  {confirmNewPassword.length > 0 && newPassword !== confirmNewPassword && !error && (
                    <div className="text-xs text-[var(--danger)]">Passwords do not match.</div>
                  )}

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        setForgotIdentifier('');
                        setResetCode('');
                        setNewPassword('');
                        setConfirmNewPassword('');
                        setSimulatedResetCode('');
                        setResetInfo('');
                        setShowNewPassword(false);
                        setShowConfirmNewPassword(false);
                        setVerifyingCode(false);
                        verifySeqRef.current += 1;
                        lastVerifiedAttemptRef.current = '';
                        setError('');
                        setOpenGeneration((prev) => prev + 1);
                      }}
                      className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      Change email / @username
                    </button>
                  </div>

                  {error && <div className="text-xs text-[var(--danger)]">{error}</div>}

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      !backendStatus.d1Bound ||
                      newPassword.length < 6 ||
                      confirmNewPassword !== newPassword
                    }
                    className="w-full py-2.5 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    {submitting ? 'Updating password...' : 'Reset Password'}
                  </button>
                </>
              )}
            </form>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--panel)]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                  mode === 'login'
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}>
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                  mode === 'register'
                    ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}>
                Create account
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
            aria-label="Username, email, or phone"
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
            aria-label="Choose @username"
                    type="text"
                    autoComplete="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose @username (3 to 24 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
            aria-label="Display name"
                      type="text"
                      autoComplete="off"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Display name (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <input
            aria-label="Email"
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

              {mode === 'register' && (
                // Cloudflare Turnstile bot check; renders nothing until the owner switches it on.
                <TurnstileWidget
                  key={`turnstile-${openGeneration}`}
                  onToken={setTurnstileToken}
                  onRequiredChange={setTurnstileRequired}
                />
              )}

              {error && <div className="text-xs text-[var(--danger)]">{error}</div>}

              {mode === 'login' && forcedResetIdentifier && (
                <button
                  type="button"
                  onClick={() => {
                    const prefill = forcedResetIdentifier;
                    switchMode('forgot');
                    setForgotIdentifier(prefill);
                  }}
                  className="w-full py-2 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent)] hover:opacity-90 cursor-pointer min-h-10"
                >
                  Reset password now
                </button>
              )}

              <button
                type="submit"
                disabled={
                  submitting || !backendStatus.d1Bound || (mode === 'register' && turnstileRequired && !turnstileToken)
                }
                className="w-full py-2.5 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                {submitting
                  ? 'Working...'
                  : mode === 'login'
                    ? 'Sign In'
                    : turnstileRequired && !turnstileToken
                      ? 'Verifying you’re human…'
                      : 'Create Account'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  close();
                  navigate('profile');
                }}
                className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
              >
                Open your profile and verification
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
