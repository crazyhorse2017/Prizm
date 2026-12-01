import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';

export function CookieConsentBanner() {
  const {
    cookieBannerOpen,
    cookieConsent,
    acceptAllCookies,
    declineCookies,
    saveCustomCookies,
    showToast,
  } = usePrizm();

  const [customizeOpen, setCustomizeOpen] = useState<boolean>(false);
  const [preferences, setPreferences] = useState<boolean>(() => Boolean(cookieConsent?.preferences ?? true));
  const [analytics, setAnalytics] = useState<boolean>(() => Boolean(cookieConsent?.analytics ?? true));

  // Re-sync local toggle state whenever banner is reopened or consent updates
  useEffect(() => {
    if (cookieBannerOpen) {
      setPreferences(Boolean(cookieConsent?.preferences ?? true));
      setAnalytics(Boolean(cookieConsent?.analytics ?? true));
    }
  }, [cookieBannerOpen, cookieConsent]);

  if (!cookieBannerOpen) return null;

  const handleAcceptAll = () => {
    acceptAllCookies();
    showToast('Preferences and analytics storage enabled', 'success');
  };

  const handleDeclineAll = () => {
    declineCookies();
    showToast('Optional cookies and local storage declined');
  };

  const handleSaveCustom = () => {
    saveCustomCookies({ preferences, analytics });
    showToast('Custom cookie preferences saved', 'success');
  };

  return (
    <div
      role="region"
      aria-label="Cookie consent banner"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-lg z-50 bg-[var(--panel)] border border-[var(--border)] rounded-2xl shadow-2xl p-4 sm:p-5 prizm-toast-enter prizm-ui-noselect"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] shrink-0 mt-0.5">
          <Cookie size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-medium text-[var(--text)]">
            Cookie & storage choices
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
            Prizm uses essential session cookies for authentication, plus optional local storage to preserve your active palette, colors, and theme between visits.
          </p>
        </div>
      </div>

      {customizeOpen && (
        <div className="mt-3.5 pt-3.5 border-t border-[var(--border)] space-y-3 prizm-modal-enter">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <div className="min-w-0 pr-3">
              <div className="text-xs font-medium text-[var(--text)]">Essential session state</div>
              <div className="text-xs text-[var(--text-secondary)]">Required for login sessions and API security.</div>
            </div>
            <span className="shrink-0 text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 rounded-full flex items-center gap-1">
              <ShieldCheck size={12} />
              Always active
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <div className="min-w-0 pr-3">
              <div id="cookie-pref-label" className="text-xs font-medium text-[var(--text)]">
                Workspace preferences
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                Preserves active color, palette, and theme locally.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences}
              aria-labelledby="cookie-pref-label"
              onClick={() => setPreferences((v) => !v)}
              className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                preferences ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform absolute top-1 ${
                  preferences ? 'left-5' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <div className="min-w-0 pr-3">
              <div id="cookie-analytics-label" className="text-xs font-medium text-[var(--text)]">
                Anonymous telemetry
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                Helps diagnose performance and color rendering.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={analytics}
              aria-labelledby="cookie-analytics-label"
              onClick={() => setAnalytics((v) => !v)}
              className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                analytics ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform absolute top-1 ${
                  analytics ? 'left-5' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCustomizeOpen((o) => !o)}
          className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors cursor-pointer py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg px-1.5 min-h-10"
        >
          <span>Customize</span>
          {customizeOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <div className="flex items-center gap-2 ml-auto">
          {customizeOpen ? (
            <button
              type="button"
              onClick={handleSaveCustom}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
            >
              <Check size={14} />
              Save choices
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleDeclineAll}
                className="px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="px-3.5 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
              >
                Accept all
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
