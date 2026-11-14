import { Clock, Home, Lock, Terminal, Wrench } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';

export function UnderConstructionView() {
  const { siteStatus, user, navigate, setAuthModal } = usePrizm();

  const title = siteStatus?.constructionTitle?.trim() || 'Under Construction';
  const message =
    siteStatus?.constructionMessage?.trim() ||
    'This studio workspace is currently undergoing scheduled maintenance. Check back shortly.';
  const eta = siteStatus?.constructionEta?.trim() || '';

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
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wider bg-[var(--warning)]/12 border border-[var(--warning)]/30 text-[var(--warning)]">
            <Wrench size={12} />
            <span>Studio Maintenance</span>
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors"
            >
              <Lock size={14} />
              <span>Admin Sign In</span>
            </button>
          ) : null}

          {!siteStatus?.underConstructionAll ? (
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer transition-colors"
            >
              <Home size={14} />
              <span>Return to Home</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
