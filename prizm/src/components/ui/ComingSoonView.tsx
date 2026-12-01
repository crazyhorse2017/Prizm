import { Clock, History, Home, Lock, Sparkles, Terminal } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import {
  getRouteOptionLabel,
  isRouteComingSoonLocked,
  isRouteUnderConstruction,
  normalizeRouteId,
} from '../../utils/siteStateHelpers.ts';

interface ComingSoonProps {
  pageId: string;
}

export function ComingSoonView({ pageId }: ComingSoonProps) {
  const { siteStatus, user, navigate, setAuthModal } = usePrizm();

  const canonical = normalizeRouteId(pageId);
  const pageLabel = getRouteOptionLabel(pageId);
  const title = siteStatus?.comingSoonTitle?.trim() || 'Coming Soon';
  const message =
    siteStatus?.comingSoonMessage?.trim() ||
    'This studio page is currently in the works and will launch soon. Check back shortly.';
  const eta = siteStatus?.comingSoonEta?.trim() || '';

  const updatesAccessible =
    canonical !== 'updates' &&
    !isRouteUnderConstruction('updates', siteStatus, user) &&
    !isRouteComingSoonLocked('updates', siteStatus, user);

  return (
    <section
      aria-label={`${pageLabel} coming soon`}
      className="min-h-[65vh] flex items-center justify-center py-10 px-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-xl text-center space-y-5">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-center relative overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent)] flex items-center justify-center">
            <Sparkles size={22} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium uppercase tracking-wider bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent)]">
            <Sparkles size={12} />
            <span>{pageLabel}, Coming Soon</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] tracking-tight">{title}</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto">
            {message}
          </p>
        </div>

        {eta ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)]">
            <Clock size={13} className="text-[var(--accent)]" />
            <span>Expected launch: {eta}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {user?.adminAccess ? (
            <button
              type="button"
              onClick={() => navigate('developer')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-opacity hover:opacity-90 min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Terminal size={14} />
              <span>Open Administrator Tools</span>
            </button>
          ) : !user ? (
            <button
              type="button"
              onClick={() =>
                setAuthModal({
                  open: true,
                  reason:
                    'Sign in with an administrator account to preview Coming Soon pages or adjust site settings.',
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <Lock size={14} />
              <span>Admin sign in</span>
            </button>
          ) : null}

          {updatesAccessible ? (
            <button
              type="button"
              onClick={() => navigate('updates')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <History size={14} />
              <span>View updates</span>
            </button>
          ) : null}

          {canonical !== 'home' ? (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <Home size={14} />
              <span>Return to home</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function ComingSoonInlineNotice({ pageId }: ComingSoonProps) {
  const { siteStatus } = usePrizm();
  const pageLabel = getRouteOptionLabel(pageId);
  const title = siteStatus?.comingSoonTitle?.trim() || 'Coming Soon';
  const eta = siteStatus?.comingSoonEta?.trim() || '';

  return (
    <div className="mb-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text)]">
      <div className="flex items-center gap-2">
        <Sparkles size={14} className="text-[var(--accent)] shrink-0" />
        <span>
          <strong className="font-medium text-[var(--accent)]">{title}:</strong>{' '}
          {pageLabel} is marked as Coming Soon while new updates are prepared.
        </span>
      </div>
      {eta ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text-secondary)]">
          <Clock size={11} />
          <span>{eta}</span>
        </span>
      ) : null}
    </div>
  );
}
