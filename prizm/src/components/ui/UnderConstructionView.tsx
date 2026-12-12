import { ArrowRight, Clock, Home, Lock, Terminal, Wrench } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import {
  BUG_REPORT_EMAIL,
  DEFAULT_FREEZE_MESSAGE,
  DEFAULT_FREEZE_TITLE,
  getRouteOptionLabel,
  isSiteFreezeLocked,
} from '../../utils/siteStateHelpers.ts';
import { BugReportLink } from './BugReportButton.tsx';

export function UnderConstructionView({ pageId }: { pageId?: string } = {}) {
  const { siteStatus, user, navigate, setAuthModal, continueToConstructionPage } = usePrizm();

  // A Global Site Freeze shows its own title / message / ETA on every page for non-admins.
  const frozen = isSiteFreezeLocked(siteStatus, user);
  // A per-page lock (not the whole site) uses the Per-Page Construction text from Administrator Tools.
  const pageOnly = !frozen && !siteStatus?.underConstructionAll;
  const title = frozen
    ? siteStatus?.freezeTitle?.trim() || DEFAULT_FREEZE_TITLE
    : (pageOnly ? siteStatus?.pageConstructionTitle : siteStatus?.constructionTitle)?.trim() || 'Under Construction';
  const message = frozen
    ? siteStatus?.freezeMessage?.trim() || DEFAULT_FREEZE_MESSAGE
    : (pageOnly ? siteStatus?.pageConstructionMessage : siteStatus?.constructionMessage)?.trim() ||
      'This studio workspace is currently undergoing scheduled maintenance. Check back shortly.';
  const eta =
    (frozen ? siteStatus?.freezeEta : pageOnly ? siteStatus?.pageConstructionEta : siteStatus?.constructionEta)?.trim() || '';
  const wholeSiteLocked = frozen || Boolean(siteStatus?.underConstructionAll);

  return (
    <section
      aria-label="Under construction"
      className="min-h-[65vh] flex items-center justify-center py-10 px-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-xl text-center space-y-5">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-center relative overflow-hidden">
          <svg
            viewBox="0 0 64 64"
            className="w-11 h-11"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="prizm-maint-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--accent)" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <polygon
              points="32,8 56,50 8,50"
              stroke="url(#prizm-maint-grad)"
              strokeWidth="3"
              fill="rgba(255,255,255,0.03)"
              strokeLinejoin="round"
            />
          </svg>
          <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-lg bg-[var(--warning)]/20 border border-[var(--warning)]/40 text-[var(--warning)] flex items-center justify-center">
            <Wrench size={12} />
          </span>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--warning)]/12 border border-[var(--warning)]/30 text-[var(--warning)]">
            <Wrench size={12} />
            <span>{frozen ? 'Site Freeze' : 'Studio Maintenance'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] tracking-tight">{title}</h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto">
            {message}
          </p>
        </div>

        {eta ? (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)]">
            <Clock size={13} className="text-[var(--accent)]" />
            <span>Estimated return: {eta}</span>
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
                    'Sign in with an administrator account to bypass maintenance mode or update site controls.',
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <Lock size={14} />
              <span>Admin sign in</span>
            </button>
          ) : null}

          {!wholeSiteLocked ? (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <Home size={14} />
              <span>Return to home</span>
            </button>
          ) : null}

          {/* Visitors may still enter a page under construction (never during a Site Freeze). */}
          {!frozen && pageId ? (
            <button
              type="button"
              onClick={() => continueToConstructionPage(pageId)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border border-[var(--warning)]/45 bg-[var(--warning)]/10 hover:bg-[var(--warning)]/20 text-[var(--text)] cursor-pointer transition-colors min-h-10"
            >
              <span>Continue anyway</span>
              <ArrowRight size={14} />
            </button>
          ) : null}
        </div>

        {!frozen && pageId ? (
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto select-text">
            Parts of this page may not work while we build it. If something goes wrong, we&apos;d greatly
            appreciate a bug report at{' '}
            <BugReportLink pageLabel={getRouteOptionLabel(pageId)}>{BUG_REPORT_EMAIL}</BugReportLink>.
          </p>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Slim reminder shown above a page the visitor entered with "Continue Anyway".
 */
export function ConstructionContinueNotice({ pageId }: { pageId: string }) {
  const { siteStatus } = usePrizm();
  const pageLabel = getRouteOptionLabel(pageId);
  const title = siteStatus?.pageConstructionTitle?.trim() || 'Under Construction';
  const eta = siteStatus?.pageConstructionEta?.trim() || '';
  return (
    <div className="mb-4 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text)]">
      <div className="flex items-center gap-2">
        <Wrench size={14} className="text-[var(--warning)] shrink-0" />
        <span>
          <strong className="font-medium">{title}:</strong> {pageLabel} may not work as expected right now.
        </span>
      </div>
      {eta ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text-secondary)]">
          <Clock size={11} />
          <span>{eta}</span>
        </span>
      ) : null}
      <BugReportLink pageLabel={pageLabel} className="shrink-0">
        Report a bug
      </BugReportLink>
    </div>
  );
}
