import { Suspense, lazy, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';

// Same chunk the Messages route uses, so opening the modal also warms the full page (and vice versa).
const MessagesPage = lazy(() =>
  import('../../pages/MessagesPage.tsx').then((m) => ({ default: m.MessagesPage }))
);

/**
 * Quick Messages modal, opened from the topbar's chat icon: the real inbox in its compact layout
 * (large, not full screen), with a small button at the bottom that opens the full Messages page.
 */
export function MessagesQuickModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { currentPage, navigate, setDmOpenPeerUsername } = usePrizm();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const openedOnPage = useRef(currentPage);

  // Navigating anywhere closes it.
  useEffect(() => {
    if (open) openedOnPage.current = currentPage;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (open && currentPage !== openedOnPage.current) onClose();
  }, [open, currentPage, onClose]);

  // Escape closes it, unless something opened on top of it (emoji picker, image viewer...) handles it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (dialogs.length && dialogs[dialogs.length - 1] !== rootRef.current) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Lock the page scroll behind it; return focus to the opener when it closes.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const openFullPage = (peerUsername: string | null) => {
    if (peerUsername) setDmOpenPeerUsername(peerUsername);
    onClose();
    navigate('messages');
  };

  return createPortal(
    <div
      ref={rootRef}
      className="fixed inset-0 z-[55] flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-messages-modal-title"
      data-prizm-blocks-shortcuts=""
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[min(46rem,calc(100dvh-1.5rem))] sm:h-[min(46rem,calc(100dvh-3rem))] rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl flex flex-col overflow-hidden prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-3 prizm-ui-noselect">
          <div className="flex items-center gap-2 min-w-0">
            <h2 id="prizm-messages-modal-title" className="text-base font-bold text-[var(--text)] truncate">
              Messages
            </h2>
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-xs font-medium text-emerald-300"
              title="End-to-end encrypted with ECDH P-256 + AES-GCM. Prizm stores only ciphertext."
            >
              <ShieldCheck size={11} />
              End-to-end encrypted
            </span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close messages"
            className="p-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 min-h-0 p-3 sm:p-4">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-secondary)]">
                Loading messages...
              </div>
            }
          >
            <MessagesPage variant="compact" onOpenFullPage={openFullPage} />
          </Suspense>
        </div>
      </div>
    </div>,
    document.body
  );
}
