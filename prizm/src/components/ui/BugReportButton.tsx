import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Bug, ExternalLink, Mail } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import {
  buildBugReportUrl,
  getRouteOptionLabel,
} from '../../utils/siteStateHelpers.ts';
import type { BugReportContext, BugReportProvider } from '../../utils/siteStateHelpers.ts';

/**
 * Open a pre-filled bug report to BUG_REPORT_EMAIL (bugs@prizmstudios.app) (recipient, subject, template body with
 * page / account / browser details). Gmail and Outlook open their web compose screen in a new
 * tab; 'default' hands off to the computer's default email app via mailto:.
 */
export function openBugReportEmail(
  ctx: BugReportContext = {},
  provider: BugReportProvider = 'default'
): void {
  if (typeof window === 'undefined') return;
  const href = buildBugReportUrl(provider, {
    pageUrl: window.location.href,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    timestampIso: new Date().toISOString(),
    ...ctx,
  });
  if (provider === 'default') {
    window.location.href = href;
  } else {
    window.open(href, '_blank', 'noopener,noreferrer');
  }
}

const PROVIDER_OPTIONS: Array<{ id: BugReportProvider; label: string; hint: string }> = [
  { id: 'gmail', label: 'Gmail', hint: 'Opens Gmail in a new tab' },
  { id: 'outlook', label: 'Outlook', hint: 'Opens Outlook on the web in a new tab' },
  { id: 'default', label: 'Default email app', hint: "Your computer's email app" },
];

const MENU_WIDTH = 232;

/** Small "send with…" menu, portaled + fixed below its trigger so it is never clipped. */
function BugReportMenu({
  anchor,
  ctx,
  onClose,
}: {
  anchor: DOMRect;
  ctx: BugReportContext;
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const onDocDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onClose, true);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  const left = Math.max(
    8,
    Math.min(window.innerWidth - MENU_WIDTH - 8, anchor.left + anchor.width / 2 - MENU_WIDTH / 2)
  );

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Send bug report with"
      style={{ position: 'fixed', top: anchor.bottom + 6, left, width: MENU_WIDTH }}
      className="z-[300] rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-1.5 prizm-ui-noselect prizm-modal-enter"
    >
      <div className="px-2.5 pt-1 pb-1.5 text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
        Send bug report with
      </div>
      {PROVIDER_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            openBugReportEmail(ctx, opt.id);
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-[var(--panel)] focus:bg-[var(--panel)] focus:outline-none cursor-pointer min-h-10"
        >
          {opt.id === 'default' ? (
            <Mail size={14} className="text-[var(--text-secondary)] shrink-0" />
          ) : (
            <ExternalLink size={14} className="text-[var(--text-secondary)] shrink-0" />
          )}
          <span className="min-w-0">
            <span className="block text-xs font-medium text-[var(--text)]">{opt.label}</span>
            <span className="block text-xs text-[var(--text-secondary)]">{opt.hint}</span>
          </span>
        </button>
      ))}
    </div>,
    document.body
  );
}

/** Current page's readable name for the bug report subject. */
function useBugReportContext(pageLabelOverride?: string): BugReportContext {
  const { user, currentPage, viewedProfileUsername } = usePrizm();
  const routeLabel = getRouteOptionLabel(currentPage);
  const pageLabel =
    pageLabelOverride ||
    (currentPage === 'profile' && viewedProfileUsername
      ? `Profile, @${viewedProfileUsername}`
      : routeLabel === 'This Page'
        ? currentPage || 'Prizm'
        : routeLabel);
  return { pageLabel, username: user?.username };
}

const TOOLTIP_LABEL = 'Bug Reports';

/**
 * Small bug icon button for the top bar. Hover/focus shows a "Bug Reports" tooltip; click opens
 * the Gmail / Outlook / default-email-app menu.
 */
export function BugReportButton({ className = '' }: { className?: string }) {
  const ctx = useBugReportContext();
  const ref = useRef<HTMLButtonElement>(null);
  const [tip, setTip] = useState<{ left: number; top: number } | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<DOMRect | null>(null);

  const showTip = useCallback(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    setTip({ left: Math.max(60, Math.min(window.innerWidth - 60, center)), top: rect.bottom + 6 });
  }, []);
  const hideTip = useCallback(() => setTip(null), []);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);

  useEffect(() => {
    if (!tip) return;
    window.addEventListener('scroll', hideTip, true);
    window.addEventListener('resize', hideTip);
    return () => {
      window.removeEventListener('scroll', hideTip, true);
      window.removeEventListener('resize', hideTip);
    };
  }, [tip, hideTip]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={TOOLTIP_LABEL}
        aria-haspopup="menu"
        aria-expanded={Boolean(menuAnchor)}
        onMouseEnter={() => {
          if (!menuAnchor) showTip();
        }}
        onMouseLeave={hideTip}
        onFocus={() => {
          if (!menuAnchor) showTip();
        }}
        onBlur={hideTip}
        onMouseDown={(e) => {
          // Keep the outside-click handler from closing then instantly reopening the menu.
          if (menuAnchor) e.stopPropagation();
        }}
        onClick={() => {
          hideTip();
          setMenuAnchor((prev) => (prev ? null : ref.current?.getBoundingClientRect() || null));
        }}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer shrink-0 prizm-ui-noselect ${className}`}
      >
        <Bug size={15} />
      </button>
      {tip && !menuAnchor && typeof document !== 'undefined'
        ? createPortal(
            <span
              aria-hidden="true"
              style={{ position: 'fixed', left: tip.left, top: tip.top, transform: 'translateX(-50%)' }}
              className="pointer-events-none z-[300] px-2 py-0.5 rounded-md text-xs font-medium tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg"
            >
              {TOOLTIP_LABEL}
            </span>,
            document.body
          )
        : null}
      {menuAnchor ? <BugReportMenu anchor={menuAnchor} ctx={ctx} onClose={closeMenu} /> : null}
    </>
  );
}

/**
 * Inline text link (e.g. "Report a bug" / the email address) that opens the same provider menu.
 */
export function BugReportLink({
  children,
  pageLabel,
  className = '',
}: {
  children: ReactNode;
  pageLabel?: string;
  className?: string;
}) {
  const ctx = useBugReportContext(pageLabel);
  const ref = useRef<HTMLButtonElement>(null);
  const [menuAnchor, setMenuAnchor] = useState<DOMRect | null>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-haspopup="menu"
        aria-expanded={Boolean(menuAnchor)}
        onMouseDown={(e) => {
          if (menuAnchor) e.stopPropagation();
        }}
        onClick={() =>
          setMenuAnchor((prev) => (prev ? null : ref.current?.getBoundingClientRect() || null))
        }
        className={`font-medium text-[var(--accent)] hover:underline cursor-pointer bg-transparent border-0 p-0 ${className}`}
      >
        {children}
      </button>
      {menuAnchor ? <BugReportMenu anchor={menuAnchor} ctx={ctx} onClose={closeMenu} /> : null}
    </>
  );
}
