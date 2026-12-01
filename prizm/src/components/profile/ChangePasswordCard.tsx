import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import {
  findStoredE2EEKeyForPublicKey,
  unwrapE2EEKeypairWithPassword,
  wrapE2EEKeypairWithPassword,
} from '../../utils/e2ee.ts';
import type { EncryptedE2eeBackup } from '../../types/prizm.ts';

const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 200;

/**
 * Profile -> Change Password. Uses the existing Prizm password auth (PBKDF2 on the Worker):
 * the current password is verified server-side, other sessions are signed out, and the
 * end-to-end message key backup is re-encrypted with the new password so messages can still be
 * unlocked on other browsers. Passwords live only in this component's state and are cleared
 * after every attempt.
 */
export function ChangePasswordCard() {
  const { user, setUser, showToast } = usePrizm();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Never keep passwords around when the signed-in account changes.
  useEffect(() => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
  }, [user?.id]);

  if (!user || (user.authProvider && user.authProvider !== 'local')) return null;

  const tooShort = newPassword.length > 0 && newPassword.length < MIN_PASSWORD_LENGTH;
  const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;
  const sameAsCurrent = newPassword.length > 0 && newPassword === currentPassword;
  const canSubmit =
    !submitting &&
    currentPassword.length > 0 &&
    newPassword.length >= MIN_PASSWORD_LENGTH &&
    newPassword.length <= MAX_PASSWORD_LENGTH &&
    confirmPassword === newPassword &&
    !sameAsCurrent;

  /** Re-encrypt the message-key backup with the new password (best effort, client-side only). */
  const buildRewrappedBackup = async (): Promise<EncryptedE2eeBackup | null> => {
    try {
      const fromBackup = await unwrapE2EEKeypairWithPassword(
        user.id,
        currentPassword,
        user.e2eeKeyBackup || null
      );
      const keypair = fromBackup || findStoredE2EEKeyForPublicKey(user.id, user.e2eePublicKey || null);
      if (!keypair) return null;
      return await wrapE2EEKeypairWithPassword(keypair, newPassword);
    } catch {
      return null;
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!canSubmit) {
      if (!currentPassword) setError('Enter your current password.');
      else if (newPassword.length < MIN_PASSWORD_LENGTH)
        setError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      else if (newPassword.length > MAX_PASSWORD_LENGTH)
        setError(`New password must be ${MAX_PASSWORD_LENGTH} characters or fewer.`);
      else if (confirmPassword !== newPassword) setError('The new passwords do not match.');
      else if (sameAsCurrent) setError('Choose a new password that is different from your current one.');
      return;
    }
    setSubmitting(true);
    try {
      const e2eeKeyBackup = await buildRewrappedBackup();
      const res = await apiClient.changePassword({
        currentPassword,
        newPassword,
        ...(e2eeKeyBackup ? { e2eeKeyBackup } : {}),
      });
      if (!res.ok) {
        setError(res.data?.error || 'Could not change your password. Please try again.');
        if (res.data?.code === 'INCORRECT_PASSWORD' || res.data?.code === 'TOO_MANY_ATTEMPTS') {
          setCurrentPassword('');
        }
        return;
      }
      if (e2eeKeyBackup && res.data?.keyBackupUpdated) {
        setUser((prev) => (prev && prev.id === user.id ? { ...prev, e2eeKeyBackup } : prev));
      }
      const others = Number(res.data?.otherSessionsRevoked || 0);
      const msg =
        others > 0
          ? `Password updated. Signed out of ${others} other session${others === 1 ? '' : 's'}.`
          : 'Password updated.';
      setSuccess(msg);
      showToast(msg, 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setError('Network error. Your password was not changed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputType = showPasswords ? 'text' : 'password';
  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text';

  return (
    <section
      aria-labelledby="change-password-title"
      className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 prizm-ui-noselect">
        <h2 id="change-password-title" className="text-base font-bold text-[var(--text)] flex items-center gap-2">
          <KeyRound size={16} className="text-[var(--accent)]" /> Change password
        </h2>
        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          aria-pressed={showPasswords}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
        >
          {showPasswords ? <EyeOff size={12} /> : <Eye size={12} />}
          {showPasswords ? 'Hide' : 'Show'}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
        <div>
          <label htmlFor="cp-current" className="block text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
            Current password
          </label>
          <input
            id="cp-current"
            type={inputType}
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              setError('');
            }}
            className={`${inputClass} border-[var(--border)]`}
          />
        </div>
        <div>
          <label htmlFor="cp-new" className="block text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
            New password
          </label>
          <input
            id="cp-new"
            type={inputType}
            autoComplete="new-password"
            value={newPassword}
            maxLength={MAX_PASSWORD_LENGTH}
            aria-invalid={tooShort || sameAsCurrent}
            aria-describedby="cp-new-hint"
            onChange={(e) => {
              setNewPassword(e.target.value);
              setError('');
            }}
            className={`${inputClass} ${tooShort || sameAsCurrent ? 'border-[var(--danger)]' : 'border-[var(--border)]'}`}
          />
          <div id="cp-new-hint" className="mt-1 text-xs text-[var(--text-secondary)]">
            {sameAsCurrent
              ? 'Must be different from your current password.'
              : `At least ${MIN_PASSWORD_LENGTH} characters.`}
          </div>
        </div>
        <div>
          <label htmlFor="cp-confirm" className="block text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
            Confirm new password
          </label>
          <input
            id="cp-confirm"
            type={inputType}
            autoComplete="new-password"
            value={confirmPassword}
            maxLength={MAX_PASSWORD_LENGTH}
            aria-invalid={mismatch}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setError('');
            }}
            className={`${inputClass} ${mismatch ? 'border-[var(--danger)]' : 'border-[var(--border)]'}`}
          />
          {mismatch ? (
            <div className="mt-1 text-xs text-[var(--danger)]">The new passwords do not match.</div>
          ) : null}
        </div>

        {error ? (
          <div role="alert" className="text-xs text-[var(--danger)]">
            {error}
          </div>
        ) : null}
        {success ? (
          <div role="status" className="flex items-center gap-1.5 text-xs text-[var(--success)]">
            <CheckCircle2 size={13} /> {success}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-[var(--text-secondary)]">
            You&apos;ll stay signed in here; other devices are signed out.
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 shrink-0 prizm-ui-noselect min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            {submitting ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </form>
    </section>
  );
}
