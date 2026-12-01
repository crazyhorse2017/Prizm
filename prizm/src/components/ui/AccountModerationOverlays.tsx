import { createPortal } from 'react-dom';
import { AlertTriangle, Lock, LogOut, Mail, ShieldAlert, Snowflake } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { APPEAL_EMAIL, buildGmailComposeUrl, buildMailtoUrl } from '../../utils/contactEmails.ts';

export function FrozenAccountBanner() {
  const { user } = usePrizm();
  if (!user || user.accountStatus !== 'frozen') return null;

  // Appeals open a Gmail compose tab by default (not the computer's default mail app).
  const mailHref = buildGmailComposeUrl(APPEAL_EMAIL, `Account Freeze Appeal: @${user.username}`);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-4 mt-4 lg:mx-8 rounded-2xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      style={{
        backgroundColor: 'rgba(14, 165, 233, 0.10)',
        borderColor: 'rgba(56, 189, 248, 0.45)',
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          style={{
            backgroundColor: 'rgba(56, 189, 248, 0.18)',
            color: '#38BDF8',
          }}
        >
          <Snowflake size={18} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-[var(--text)]">Account frozen</span>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-400/30">
              Colors &amp; palettes active
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
            You can continue creating and saving colors and palettes. Creating posts, commenting, adding friends, and sending direct messages are disabled while your account is frozen.
            {user.frozenReason ? ` Reason: ${user.frozenReason}` : ''}
          </p>
        </div>
      </div>

      <a
        href={mailHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Opens Gmail in a new tab"
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-sky-400/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 transition-colors shrink-0"
      >
        <Mail size={14} />
        Appeal via {APPEAL_EMAIL}
      </a>
    </div>
  );
}

export function SuspendedLockOverlay() {
  const { user, suspendedLock, clearSuspendedLock, logout, setAuthModal } = usePrizm();

  const isSuspended =
    Boolean(suspendedLock?.suspended) || user?.accountStatus === 'suspended';

  if (!isSuspended || typeof document === 'undefined') return null;

  const username = suspendedLock?.username || user?.username || 'account';
  const displayName = suspendedLock?.displayName || user?.displayName || `@${username}`;
  const reason =
    suspendedLock?.reason ||
    user?.suspendedReason ||
    'Your account has been suspended by a Prizm administrator.';
  const appealEmail = suspendedLock?.appealEmail || APPEAL_EMAIL;
  const suspendedAt = suspendedLock?.suspendedAt || user?.suspendedAt || null;

  const subject = `Account Suspension Appeal: @${username}`;
  // Gmail compose tab by default; a small link below offers the computer's own email app.
  const mailHref = buildGmailComposeUrl(appealEmail, subject);
  const otherAppHref = buildMailtoUrl(appealEmail, subject);

  const handleSwitchAccount = async () => {
    clearSuspendedLock();
    if (user) {
      await logout();
    }
    setAuthModal({
      open: true,
      reason: 'Sign in with a different Prizm account.',
      initialMode: 'login',
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-suspended-lock-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[var(--surface)] border border-red-500/40 shadow-2xl p-6 sm:p-8 prizm-modal-enter">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-red-500/15 text-red-400 border border-red-500/30">
            <Lock size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 mb-2">
              <ShieldAlert size={12} />
              Account suspended
            </div>
            <h2
              id="prizm-suspended-lock-title"
              className="text-xl font-bold text-[var(--text)]"
            >
              Every page is locked
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {displayName} (@{username})
              {suspendedAt ? `, Since ${new Date(suspendedAt).toLocaleDateString()}` : ''}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-[var(--panel)] border border-[var(--border)] p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-1">
            Suspension reason
          </p>
          <p className="text-sm text-[var(--text)] leading-relaxed">{reason}</p>
        </div>

        <p className="mt-4 text-xs text-[var(--text-secondary)] leading-relaxed">
          Suspended accounts cannot access Prizm tools, palettes, posts, or direct messages while locked.
          If you believe this was a mistake, you may submit an appeal via email to{' '}
          <span className="font-medium text-[var(--text)]">{appealEmail}</span>.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <a
            href={mailHref}
            target="_blank"
            rel="noopener noreferrer"
            title="Opens Gmail in a new tab"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Mail size={16} />
            Appeal to {appealEmail}
          </a>
          <button
            type="button"
            onClick={handleSwitchAccount}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer min-h-10"
          >
            <LogOut size={15} />
            Switch account
          </button>
        </div>
        <p className="mt-3 text-xs text-[var(--text-secondary)] text-center sm:text-left">
          Don&apos;t use Gmail?{' '}
          <a href={otherAppHref} className="font-medium underline text-[var(--text)] hover:text-[var(--accent)]">
            Use another email app
          </a>
        </p>
      </div>
    </div>,
    document.body
  );
}

export function FlaggedUsernameModal() {
  const { usernameWarning, setUsernameWarning } = usePrizm();

  if (!usernameWarning || typeof document === 'undefined') return null;

  const keywords = Array.isArray(usernameWarning.matchedKeywords)
    ? usernameWarning.matchedKeywords
    : [];

  return createPortal(
    <div
      className="fixed inset-0 z-[115] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-username-warning-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-amber-500/45 shadow-2xl p-6 prizm-modal-enter">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <AlertTriangle size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="prizm-username-warning-title"
              className="text-base font-medium text-[var(--text)]"
            >
              {usernameWarning.title || 'Username Safety Notice'}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
              {usernameWarning.message}
            </p>
            {keywords.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {keywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded-md text-xs font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setUsernameWarning(null)}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer min-h-10"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            I Understand: Continue
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
