import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../../utils/apiClient.ts';

/**
 * Cloudflare Turnstile bot check for the sign-up form (launch checklist: spam protection).
 *
 * Off until the owner sets BOTH Worker settings: TURNSTILE_SITE_KEY (variable) and
 * TURNSTILE_SECRET_KEY (secret). The site key comes from GET /api/site-status, so no rebuild is
 * needed. While off, this renders nothing and sign-up works as before. When on, the Worker rejects
 * sign-ups without a valid token (see verifyTurnstileToken in src/worker/router.ts).
 *
 * Turnstile is a security check, not tracking, so it loads regardless of the cookie choice.
 */

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let siteKeyPromise: Promise<string | null> | null = null;
function loadSiteKey(): Promise<string | null> {
  if (!siteKeyPromise) {
    siteKeyPromise = apiClient
      .getSiteStatus()
      .then((res: any) => (typeof res?.data?.turnstileSiteKey === 'string' ? res.data.turnstileSiteKey : null))
      .catch(() => null);
  }
  return siteKeyPromise;
}

let scriptPromise: Promise<TurnstileApi | null> | null = null;
function loadTurnstileScript(): Promise<TurnstileApi | null> {
  const w = window as unknown as { turnstile?: TurnstileApi };
  if (w.turnstile) return Promise.resolve(w.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onload = () => resolve(w.turnstile || null);
      script.onerror = () => {
        scriptPromise = null;
        resolve(null);
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

interface TurnstileWidgetProps {
  /** Called with the token when solved, and with '' when it expires or errors. */
  onToken: (token: string) => void;
  /** Called once we know whether the check is switched on for this site. */
  onRequiredChange?: (required: boolean) => void;
}

export function TurnstileWidget({ onToken, onRequiredChange }: TurnstileWidgetProps) {
  const holder = useRef<HTMLDivElement | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // In interaction-only mode the widget stays invisible unless Cloudflare needs the visitor to click.
  const [needsInteraction, setNeedsInteraction] = useState(false);
  // Keep the latest callbacks without re-rendering the widget.
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const onRequiredRef = useRef(onRequiredChange);
  onRequiredRef.current = onRequiredChange;

  useEffect(() => {
    let cancelled = false;
    loadSiteKey().then((key) => {
      if (cancelled) return;
      setSiteKey(key);
      onRequiredRef.current?.(Boolean(key));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!siteKey || !holder.current) return;
    let widgetId: string | null = null;
    let cancelled = false;
    loadTurnstileScript().then((api) => {
      if (cancelled || !holder.current) return;
      if (!api) {
        setLoadFailed(true);
        return;
      }
      const dark = document.documentElement.classList.contains('dark');
      widgetId = api.render(holder.current, {
        sitekey: siteKey,
        theme: dark ? 'dark' : 'light',
        size: 'flexible',
        action: 'register',
        // The widget's inside is Cloudflare's cross-origin frame and can't be restyled, so keep it
        // hidden: it checks in the background and only appears when it really needs a click.
        appearance: 'interaction-only',
        'before-interactive-callback': () => setNeedsInteraction(true),
        'after-interactive-callback': () => setNeedsInteraction(false),
        callback: (token: string) => onTokenRef.current(token),
        'expired-callback': () => onTokenRef.current(''),
        'error-callback': () => onTokenRef.current(''),
      });
    });
    return () => {
      cancelled = true;
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (widgetId && api) {
        try {
          api.remove(widgetId);
        } catch {
          /* already gone */
        }
      }
    };
  }, [siteKey]);

  if (!siteKey) return null;
  return (
    <div>
      {/* Collapses to nothing while the check runs invisibly; when a click is needed, the frame
          is shown with rounded corners to sit closer to the form's inputs. */}
      <div
        ref={holder}
        className={needsInteraction ? 'rounded-xl overflow-hidden [&_iframe]:block' : '[&_iframe]:block'}
      />
      {needsInteraction && (
        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">Quick security check: tick the box to continue.</p>
      )}
      {loadFailed && (
        <p className="mt-1 text-xs text-[var(--danger)]">
          The security check couldn&apos;t load. Check your connection or ad blocker, then reopen this window.
        </p>
      )}
    </div>
  );
}
