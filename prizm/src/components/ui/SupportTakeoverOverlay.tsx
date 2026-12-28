import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, MousePointer2, ShieldAlert, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import type { SupportSessionInfo, SupportTakeoverClickEvent } from '../../types/prizm.ts';

function describeClickedElement(target: EventTarget | null): string {
  if (!(target instanceof Element)) return 'Page';
  const interactive = target.closest('button, a, [role="button"], input, textarea, select, label') || target;
  const aria = interactive.getAttribute('aria-label');
  if (aria && aria.trim()) return aria.trim().slice(0, 60);
  const title = interactive.getAttribute('title');
  if (title && title.trim()) return title.trim().slice(0, 60);
  const text = (interactive.textContent || '').replace(/\s+/g, ' ').trim();
  if (text) return text.slice(0, 60);
  if (interactive instanceof HTMLInputElement || interactive instanceof HTMLTextAreaElement) {
    return (interactive.placeholder || interactive.name || interactive.type || 'Input').slice(0, 60);
  }
  return interactive.tagName.toLowerCase();
}

function describeInputField(el: Element): { label: string; preview: string } {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const label =
      el.getAttribute('aria-label') ||
      el.placeholder ||
      el.name ||
      (el instanceof HTMLTextAreaElement ? 'Text area' : el.type || 'Input');
    // Never broadcast plaintext password fields over telemetry.
    const isSecret = el instanceof HTMLInputElement && el.type === 'password';
    const rawVal = el.value || '';
    const preview = isSecret
      ? rawVal.length > 0
        ? '•'.repeat(Math.min(rawVal.length, 16))
        : ''
      : rawVal.slice(-120);
    return { label: label.trim().slice(0, 50), preview };
  }
  const aria = el.getAttribute('aria-label') || 'Editor';
  const text = (el.textContent || '').trim().slice(-120);
  return { label: aria.slice(0, 50), preview: text };
}

/**
 * Global live session takeover overlay:
 * - On the client screen: shows approval modal when requested, red border glow + live admin cursor,
 *   click ripples, live typing preview, and instant "End Takeover" control while active.
 * - On the admin screen: broadcasts cursor movement, clicks, page, and typing telemetry while in an
 *   active support takeover, and exits immediately if the client ends the takeover.
 */
export function SupportTakeoverOverlay() {
  const {
    user,
    currentPage,
    supportSession,
    refreshSession,
    navigate,
    showToast,
  } = usePrizm();

  const [clientTakeover, setClientTakeover] = useState<SupportSessionInfo | null>(null);
  const [responding, setResponding] = useState<boolean>(false);
  const [ending, setEnding] = useState<boolean>(false);
  const [recentClick, setRecentClick] = useState<SupportTakeoverClickEvent | null>(null);
  const lastSeenClickIdRef = useRef<string>('');
  const prevClientStatusRef = useRef<string | null>(null);
  const prevAdminUsernameRef = useRef<string>('');

  // ---- CLIENT SIDE: Poll for incoming pending/active takeover & live telemetry ----
  const pollClientStatus = useCallback(async () => {
    if (!user?.id || supportSession?.active) {
      setClientTakeover(null);
      return;
    }
    const res = await apiClient.getSupportTakeoverStatus();
    if (!res.ok) return;
    if (res.data?.role !== 'client' || !res.data?.takeover) {
      if (prevClientStatusRef.current === 'active') {
        showToast(
          prevAdminUsernameRef.current
            ? `@${prevAdminUsernameRef.current} ended the session takeover.`
            : 'Session takeover ended.',
          'info'
        );
      }
      prevClientStatusRef.current = null;
      setClientTakeover(null);
      return;
    }

    const next: SupportSessionInfo = res.data.takeover;
    if (next.status === 'active') {
      prevAdminUsernameRef.current = next.adminUsername;
    }
    if (prevClientStatusRef.current === 'active' && (next.status === 'ended' || next.status === 'declined')) {
      if (next.endedBy !== 'client') {
        showToast(`@${next.adminUsername} ended the session takeover.`, 'info');
      }
      prevClientStatusRef.current = null;
      setClientTakeover(null);
      return;
    }

    if (next.status === 'pending' || next.status === 'active') {
      prevClientStatusRef.current = next.status;
      setClientTakeover(next);
      const clickEvt = next.telemetry?.lastClick;
      if (next.status === 'active' && clickEvt?.id && clickEvt.id !== lastSeenClickIdRef.current) {
        lastSeenClickIdRef.current = clickEvt.id;
        setRecentClick(clickEvt);
      }
    } else {
      prevClientStatusRef.current = null;
      setClientTakeover(null);
    }
  }, [user?.id, supportSession?.active, showToast]);

  useEffect(() => {
    if (!user?.id || supportSession?.active) {
      setClientTakeover(null);
      prevClientStatusRef.current = null;
      return;
    }
    void pollClientStatus();
    const intervalMs = clientTakeover?.status === 'active' ? 450 : 3500;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollClientStatus();
      }
    }, intervalMs);
    const onFocus = () => {
      if (document.visibilityState === 'visible') void pollClientStatus();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [user?.id, supportSession?.active, clientTakeover?.status, pollClientStatus]);

  // Clear click ripple badge after a short fade window
  useEffect(() => {
    if (!recentClick) return;
    const t = window.setTimeout(() => setRecentClick(null), 2200);
    return () => window.clearTimeout(t);
  }, [recentClick]);

  // ---- ADMIN SIDE: Broadcast cursor, clicks, route, and live typing while in active takeover ----
  const latestTelemetryRef = useRef<{
    xPct: number;
    yPct: number;
    page: string;
    path: string;
    lastClick: SupportTakeoverClickEvent | null;
    typing: { active: boolean; label: string; preview: string; updatedAt: string } | null;
  }>({
    xPct: 50,
    yPct: 50,
    page: currentPage,
    path: typeof window !== 'undefined' ? window.location.pathname : '/profile',
    lastClick: null,
    typing: null,
  });

  useEffect(() => {
    if (!supportSession?.active) return;
    latestTelemetryRef.current.page = currentPage;
    latestTelemetryRef.current.path =
      typeof window !== 'undefined' ? window.location.pathname : '/profile';
  }, [supportSession?.active, currentPage]);

  useEffect(() => {
    if (!supportSession?.active) return;

    let cancelled = false;
    let dirty = true;
    let inFlight = false;
    let typingIdleTimer: number | null = null;
    const targetUsername = supportSession.targetUsername;

    const flush = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      dirty = false;
      try {
        const res = await apiClient.sendSupportTakeoverTelemetry({
          ...latestTelemetryRef.current,
          path: window.location.pathname,
        });
        if (!cancelled && (res.status === 410 || res.data?.ended)) {
          cancelled = true;
          await refreshSession();
          showToast(
            res.data?.endedBy === 'client'
              ? `@${targetUsername} ended the session takeover.`
              : 'Support session takeover ended.',
            'info'
          );
          navigate('developer');
        }
      } finally {
        inFlight = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      latestTelemetryRef.current.xPct = Math.max(0, Math.min(100, (e.clientX / vw) * 100));
      latestTelemetryRef.current.yPct = Math.max(0, Math.min(100, (e.clientY / vh) * 100));
      dirty = true;
    };

    const onClick = (e: MouseEvent) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const xPct = Math.max(0, Math.min(100, (e.clientX / vw) * 100));
      const yPct = Math.max(0, Math.min(100, (e.clientY / vh) * 100));
      latestTelemetryRef.current.xPct = xPct;
      latestTelemetryRef.current.yPct = yPct;
      latestTelemetryRef.current.lastClick = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        xPct,
        yPct,
        label: describeClickedElement(e.target),
        at: new Date().toISOString(),
      };
      dirty = true;
      void flush();
    };

    const onInput = (e: Event) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const isField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target.getAttribute('contenteditable') === 'true';
      if (!isField) return;
      const { label, preview } = describeInputField(target);
      latestTelemetryRef.current.typing = {
        active: true,
        label,
        preview,
        updatedAt: new Date().toISOString(),
      };
      dirty = true;
      if (typingIdleTimer) window.clearTimeout(typingIdleTimer);
      typingIdleTimer = window.setTimeout(() => {
        latestTelemetryRef.current.typing = null;
        dirty = true;
      }, 3000);
      void flush();
    };

    const onFocusOut = () => {
      if (latestTelemetryRef.current.typing) {
        latestTelemetryRef.current.typing = null;
        dirty = true;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick, true);
    document.addEventListener('input', onInput, true);
    document.addEventListener('focusout', onFocusOut, true);

    void flush();
    const tickTimer = window.setInterval(() => {
      if (dirty) void flush();
    }, 320);
    // Heartbeat so admin notices promptly if client ends the takeover even when cursor is still.
    const heartbeatTimer = window.setInterval(() => {
      void flush();
    }, 1500);

    return () => {
      cancelled = true;
      if (typingIdleTimer) window.clearTimeout(typingIdleTimer);
      window.clearInterval(tickTimer);
      window.clearInterval(heartbeatTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick, true);
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('focusout', onFocusOut, true);
    };
  }, [supportSession?.active, supportSession?.targetUsername, refreshSession, navigate, showToast]);

  const handleClientRespond = async (decision: 'approve' | 'decline') => {
    if (!clientTakeover) return;
    setResponding(true);
    try {
      const res = await apiClient.respondSupportTakeover({
        takeoverId: clientTakeover.id,
        decision,
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not respond to takeover request.', 'error');
        setClientTakeover(null);
        return;
      }
      if (decision === 'decline') {
        prevClientStatusRef.current = null;
        setClientTakeover(null);
        showToast('Takeover request declined.', 'info');
      } else if (res.data?.takeover) {
        prevClientStatusRef.current = 'active';
        prevAdminUsernameRef.current = res.data.takeover.adminUsername;
        setClientTakeover(res.data.takeover);
        showToast(`Approved live takeover by @${res.data.takeover.adminUsername}.`, 'info');
      }
    } finally {
      setResponding(false);
    }
  };

  const handleClientEndTakeover = async () => {
    setEnding(true);
    try {
      const res = await apiClient.endSupportTakeover();
      if (!res.ok) {
        showToast(res.data?.error || 'Could not end takeover.', 'error');
        return;
      }
      prevClientStatusRef.current = null;
      setClientTakeover(null);
      setRecentClick(null);
      showToast('Session takeover closed.', 'success');
    } finally {
      setEnding(false);
    }
  };

  if (!user || supportSession?.active || !clientTakeover) return null;

  // 1. Client approval modal before takeover begins
  if (clientTakeover.status === 'pending') {
    const roleLabel =
      clientTakeover.adminRole === 'owner'
        ? 'Owner'
        : clientTakeover.adminRole === 'co_owner'
          ? 'Co-Owner'
          : 'Admin';
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="prizm-takeover-request-title"
        className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-red-500/50 shadow-2xl p-6 space-y-4 prizm-modal-enter">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
              <ShieldAlert size={20} />
            </div>
            <div>
              <h2 id="prizm-takeover-request-title" className="text-base font-bold text-[var(--text)]">
                Approve live session takeover?
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                <strong className="text-[var(--text)] font-mono">@{clientTakeover.adminUsername}</strong> ({roleLabel}) is requesting access to your active session.
              </p>
            </div>
          </div>

          {clientTakeover.reason ? (
            <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)]">
              <span className="text-[var(--text-secondary)]">Reason: </span>
              {clientTakeover.reason}
            </div>
          ) : null}

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            If you approve, a red glow will appear around the edge of your screen, and you will see their cursor, clicks, and typing in real time. You can end the takeover at any time.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={responding}
              onClick={() => void handleClientRespond('decline')}
              className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] disabled:opacity-50 cursor-pointer min-h-10"
            >
              Decline
            </button>
            <button
              type="button"
              disabled={responding}
              onClick={() => void handleClientRespond('approve')}
              className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 cursor-pointer min-h-10"
            >
              {responding ? 'Approving...' : 'Approve Takeover'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Active takeover on client screen: red border glow + live admin cursor, clicks, typing + instant Close button
  if (clientTakeover.status === 'active') {
    const telemetry = clientTakeover.telemetry;
    const xPct = telemetry?.xPct ?? 50;
    const yPct = telemetry?.yPct ?? 50;
    const typing = telemetry?.typing?.active ? telemetry.typing : null;

    return (
      <>
        {/* Red glow around viewport border edge */}
        <div aria-hidden="true" className="prizm-takeover-glow" />

        {/* Live admin click ripple */}
        {recentClick ? (
          <div
            key={recentClick.id}
            aria-hidden="true"
            className="prizm-takeover-ripple z-[92]"
            style={{ left: `${recentClick.xPct}%`, top: `${recentClick.yPct}%` }}
          />
        ) : null}

        {/* Live admin cursor + nametag + click/typing callouts */}
        <div
          aria-hidden="true"
          className="fixed z-[93] pointer-events-none select-none"
          style={{
            left: `${xPct}%`,
            top: `${yPct}%`,
            transition: 'left 260ms linear, top 260ms linear',
          }}
        >
          <div className="relative">
            <MousePointer2
              size={20}
              className="text-red-500 fill-red-600 drop-shadow"
              style={{ transform: 'translate(-2px, -2px)' }}
            />
            <div className="ml-4 -mt-1 flex flex-col items-start gap-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-xs font-semibold whitespace-nowrap">
                @{clientTakeover.adminUsername}
              </span>
              {recentClick ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--surface)] border border-red-500/60 text-xs text-[var(--text)] whitespace-nowrap max-w-[240px] truncate">
                  Clicked: {recentClick.label}
                </span>
              ) : null}
              {typing ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-red-500/60 text-xs text-[var(--text)] max-w-[280px] truncate">
                  <Keyboard size={12} className="text-red-500 shrink-0" />
                  <span className="truncate">
                    <strong className="font-medium">{typing.label}:</strong>{' '}
                    {typing.preview || 'typing...'}
                  </span>
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Client's persistent instant-close control bar */}
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[95] max-w-[calc(100vw-2rem)] rounded-2xl border border-red-500/70 bg-[var(--surface)] px-4 py-2.5 shadow-2xl flex flex-wrap items-center gap-3"
        >
          <div className="flex items-center gap-2 text-xs text-[var(--text)] min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" aria-hidden="true" />
            <span className="truncate">
              <strong className="font-semibold font-mono">@{clientTakeover.adminUsername}</strong> is viewing your session
              {telemetry?.path ? (
                <span className="text-[var(--text-secondary)]"> ({telemetry.path})</span>
              ) : null}
            </span>
          </div>
          {typing ? (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-500/12 text-xs text-[var(--text)] max-w-[220px] truncate">
              <Keyboard size={12} className="text-red-500 shrink-0" />
              <span className="truncate">{typing.preview || `Typing in ${typing.label}...`}</span>
            </span>
          ) : null}
          <button
            type="button"
            disabled={ending}
            onClick={() => void handleClientEndTakeover()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0 min-h-10"
          >
            <X size={13} />
            <span>{ending ? 'Closing...' : 'End Takeover'}</span>
          </button>
        </div>
      </>
    );
  }

  return null;
}
