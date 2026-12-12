import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { PrismMark } from './PrismMark.tsx';

const PrizmAiPage = lazy(() => import('../../pages/PrizmAiPage.tsx').then((m) => ({ default: m.PrizmAiPage })));

/*
 * Prizm AI as a floating chat (2026-12-12): a launcher in the bottom-right corner opens a panel,
 * about 400 px wide on desktop and a full-screen sheet on phones. Mounted in the Studio shell only,
 * so it never appears in the Developer Portal. Quiet until clicked: no greeting, no bounce, no dot.
 * The panel stays mounted after the first open, so closing it keeps the conversation.
 */
export function FloatingAiChat() {
  const { aiChatOpen: open, setAiChatOpen: setOpen, cookieBannerOpen } = usePrizm();
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(open);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (open) setLoaded(true);
  }, [open]);

  // Focus the message box on open (once the lazy chat has rendered); give focus back to the launcher on close.
  useEffect(() => {
    if (open) {
      let tries = 0;
      const focusComposer = () => {
        const box = panelRef.current?.querySelector<HTMLTextAreaElement>('textarea');
        if (box) box.focus();
        else if (tries++ < 20) timer = window.setTimeout(focusComposer, 50);
      };
      let timer = window.setTimeout(focusComposer, 0);
      wasOpen.current = true;
      return () => window.clearTimeout(timer);
    }
    if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = false;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && panelRef.current?.contains(document.activeElement)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  return (
    <>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="prizm-ai-panel-title"
        inert={!open}
        className={`fixed z-[52] inset-0 sm:inset-auto sm:right-4 sm:bottom-[5.5rem] flex flex-col bg-[var(--surface)] sm:border sm:border-[var(--border)] shadow-2xl overflow-hidden origin-bottom-right transition-[opacity,transform,visibility] motion-reduce:transition-opacity ${
          expanded
            ? 'sm:w-[min(60rem,calc(100vw-2rem))] sm:h-[calc(100dvh-7.5rem)]'
            : 'sm:w-[25rem] sm:h-[min(40rem,calc(100dvh-7.5rem))]'
        } ${
          open
            ? 'opacity-100 scale-100 visible duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]'
            : 'opacity-0 scale-[0.97] motion-reduce:scale-100 invisible pointer-events-none duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]'
        }`}
      >
        {loaded ? (
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center" role="status" aria-label="Loading Prizm AI">
                <PrismMark busy size={48} />
              </div>
            }
          >
            <PrizmAiPage
              variant="panel"
              expanded={expanded}
              onToggleExpand={() => setExpanded((v) => !v)}
              onClose={() => setOpen(false)}
              onBusyChange={setBusy}
            />
          </Suspense>
        ) : null}
      </div>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Close Prizm AI' : 'Ask Prizm AI'}
        title="Prizm AI"
        className={`fixed z-[52] right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] w-14 h-14 items-center justify-center bg-[var(--panel)] border shadow-2xl cursor-pointer transition-[transform,border-color] duration-150 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect ${
          open ? 'hidden sm:inline-flex border-[var(--accent)]' : `${cookieBannerOpen ? 'hidden sm:inline-flex' : 'inline-flex'} border-[var(--border)] hover:border-[var(--accent)]`
        }`}
      >
        <PrismMark busy={busy} size={36} />
      </button>
    </>
  );
}
