import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Code2,
  Crown,
  Layers,
  LogIn,
  LogOut,
  Package,
  ShieldCheck,
  Sparkles,
  Terminal,
  UserPlus,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { hasProAccess } from '../../utils/plans.ts';
import { PrizmLogo } from '../../components/ui/PrizmLogo.tsx';
import { UnderConstructionView } from '../../components/ui/UnderConstructionView.tsx';
import { ComingSoonView } from '../../components/ui/ComingSoonView.tsx';
import {
  isRouteComingSoonLocked,
  isRouteMarkedComingSoon,
  isRouteUnderConstruction,
  isSiteFreezeLocked,
} from '../../utils/siteStateHelpers.ts';
import { openBugReportEmail } from '../../components/ui/BugReportButton.tsx';
import type { LoadedPortalAsset } from './DeveloperPortalIde.tsx';
import { DeveloperPortalCatalog } from './DeveloperPortalCatalog.tsx';
import { IdeWorkspaceSkeleton } from './IdeEditorSkeleton.tsx';
import '../../styles/developerPortal.css';

// The IDE (and Monaco, which it loads) is its own async chunk: nothing editor-related is fetched
// until the visitor actually opens the IDE tab. The Marketplace is the portal's landing view.
const DeveloperPortalIde = lazy(() =>
  import('./DeveloperPortalIde.tsx').then((m) => ({ default: m.DeveloperPortalIde }))
);

type PortalViewTab = 'ide' | 'catalog';

function readInitialPortalView(): PortalViewTab {
  if (typeof window === 'undefined') return 'catalog';
  return new URLSearchParams(window.location.search || '').get('tab') === 'ide' ? 'ide' : 'catalog';
}

export function DeveloperPortalPage() {
  const {
    user,
    entitlements,
    backendStatus,
    setAuthModal,
    openCheckoutModal,
    openConfirm,
    refreshSession,
    logout,
    showToast,
    siteStatus,
    constructionBypassedPages,
  } = usePrizm();

  const [activeView, setActiveView] = useState<PortalViewTab>(readInitialPortalView);
  // Once opened, the IDE stays mounted (hidden) so switching tabs never re-initializes Monaco.
  const [ideOpened, setIdeOpened] = useState<boolean>(() => readInitialPortalView() === 'ide');
  useEffect(() => {
    if (activeView === 'ide') setIdeOpened(true);
  }, [activeView]);
  const [loadedAsset, setLoadedAsset] = useState<LoadedPortalAsset | null>(null);
  const [catalogRefreshKey, setCatalogRefreshKey] = useState<number>(0);
  /** Item count reported by the catalog once loaded (null until then; never hardcoded). */
  const [catalogCount, setCatalogCount] = useState<number | null>(null);
  const handledReturnRef = useRef<boolean>(false);
  const previousUserIdRef = useRef<string | null>(null);

  const isProUser = hasProAccess(entitlements);

  // Reset loaded source asset and active workspace tab whenever account identity changes or signs out
  useEffect(() => {
    const nextUserId = user?.id ?? null;
    const prevUserId = previousUserIdRef.current;
    if (prevUserId !== nextUserId) {
      previousUserIdRef.current = nextUserId;
      setLoadedAsset(null);
      // Marketplace is the landing view; only an explicit ?tab=ide deep link starts in the IDE.
      const initialTab = new URLSearchParams(window.location.search || '').get('tab');
      const keepIdeTab =
        Boolean(nextUserId) && prevUserId === null && !handledReturnRef.current && initialTab === 'ide';
      setActiveView(keepIdeTab ? 'ide' : 'catalog');
    }
  }, [user?.id]);

  // Set page title + the portal's own code-xml favicon for the standalone portal tab
  // (restored when leaving the portal so the Studio keeps the Prizm favicon).
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Prizm Developer Portal — Live Sandbox & Marketplace';
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    const previousIconHref = iconLink?.getAttribute('href') ?? null;
    if (iconLink) iconLink.setAttribute('href', '/developer-portal-favicon.svg');
    return () => {
      document.title = previousTitle;
      if (iconLink && previousIconHref !== null) iconLink.setAttribute('href', previousIconHref);
    };
  }, []);

  // Process portal & Pro checkout redirects returned to /developer-portal
  useEffect(() => {
    if (handledReturnRef.current) return;

    const params = new URLSearchParams(window.location.search || '');
    const tabParam = params.get('tab');
    const checkoutState = params.get('checkout');
    const itemId = params.get('item');
    const sessionId = params.get('session_id');

    if (tabParam === 'catalog') {
      setActiveView('catalog');
    }

    if (checkoutState === 'success' && sessionId) {
      handledReturnRef.current = true;
      params.delete('checkout');
      params.delete('item');
      params.delete('session_id');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`;
      window.history?.replaceState?.({}, '', nextUrl);

      setActiveView('catalog');

      (async () => {
        if (itemId) {
          const res = await apiClient.verifyPortalSession(sessionId);
          await refreshSession();
          setCatalogRefreshKey((prev) => prev + 1);
          if (res.ok) {
            showToast('Marketplace asset unlocked and ready to load or download!', 'success');
          } else {
            showToast(
              res.error?.message || 'Could not verify Developer Portal checkout session.',
              'error',
            );
          }
        } else {
          const res = await apiClient.verifyCheckoutSession(sessionId);
          await refreshSession();
          setCatalogRefreshKey((prev) => prev + 1);
          if (res.ok) {
            showToast(
              'Prizm Pro unlocked! Every Developer Marketplace item is now available.',
              'success',
            );
          } else {
            showToast(
              res.error?.message || 'Could not verify Stripe Checkout session.',
              'error',
            );
          }
        }
      })();
      return;
    }

    if (checkoutState === 'canceled') {
      handledReturnRef.current = true;
      params.delete('checkout');
      params.delete('item');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash || ''}`;
      window.history?.replaceState?.({}, '', nextUrl);
      setActiveView('catalog');
      showToast('Checkout canceled — no charges were made.', 'info');
    }
  }, [refreshSession, showToast]);

  const handleOpenSignIn = useCallback(() => {
    setAuthModal({
      open: true,
      reason: 'Sign in to access the Live Web & CSS Sandbox IDE and Developer Marketplace.',
      initialMode: 'login',
    });
  }, [setAuthModal]);

  const handleOpenCreateAccount = useCallback(() => {
    setAuthModal({
      open: true,
      reason: 'Create a free Prizm account to use the Sandbox IDE with cloud-synced drafts.',
      initialMode: 'register',
    });
  }, [setAuthModal]);

  const handleOpenProUpgrade = useCallback(() => {
    openCheckoutModal(
      'Upgrade to Prizm Pro ($10/mo) to unlock every Developer Marketplace component, template, snippet, and CLI tool.',
      {
        initialTier: 'pro_monthly',
        returnPath: '/developer-portal',
      },
    );
  }, [openCheckoutModal]);

  const handleLoadInIde = useCallback((asset: LoadedPortalAsset) => {
    setLoadedAsset(asset);
    setActiveView('ide');
  }, []);

  const handleClearLoadedAsset = useCallback(() => {
    setLoadedAsset(null);
  }, []);

  const handleSignOut = useCallback(async () => {
    const confirmed = await openConfirm({
      title: 'Sign out of Prizm Developer Portal?',
      message: 'Your local and cloud IDE drafts remain safely saved to your Prizm account.',
      confirmLabel: 'Sign Out',
      cancelLabel: 'Stay Signed In',
    });
    if (!confirmed) return;
    await logout();
  }, [openConfirm, logout]);

  const portalInitial = ((user?.displayName || user?.username || 'P').trim().charAt(0) || 'P').toUpperCase();

  // Administrator Tools -> Site Controls can put the standalone portal Under Construction or Coming
  // Soon (and a full-site freeze / full-site construction covers it too). Visitors get the same
  // screens the Studio shows; staff keep access per the admin-bypass rules.
  const portalConstructionLocked = isRouteUnderConstruction('developer-portal', siteStatus, user);
  // Visitors may "Continue Anyway" past Under Construction (never past a Site Freeze).
  const portalContinuedPastConstruction =
    portalConstructionLocked &&
    !isSiteFreezeLocked(siteStatus, user) &&
    constructionBypassedPages.includes('developer-portal');
  const portalUnderConstruction = portalConstructionLocked && !portalContinuedPastConstruction;
  const portalComingSoonLocked =
    !portalConstructionLocked && isRouteComingSoonLocked('developer-portal', siteStatus, user);

  if (portalUnderConstruction || portalComingSoonLocked) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text)] px-4 flex flex-col">
        <div className="max-w-6xl w-full mx-auto pt-5">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] prizm-ui-noselect"
          >
            <ArrowLeft size={14} /> Back to Prizm Studio
          </a>
        </div>
        {portalUnderConstruction ? (
          <UnderConstructionView pageId="developer-portal" />
        ) : (
          <ComingSoonView pageId="developer-portal" />
        )}
      </div>
    );
  }

  // What non-staff visitors currently see (for the admin preview notice below).
  const visitorsSeeConstruction = isRouteUnderConstruction('developer-portal', siteStatus, null);
  const visitorsSeeComingSoon =
    !visitorsSeeConstruction &&
    siteStatus?.comingSoonLockAccess !== false &&
    isRouteMarkedComingSoon('developer-portal', siteStatus);
  const showAdminPreviewNotice =
    Boolean(user?.adminAccess) && (visitorsSeeConstruction || visitorsSeeComingSoon);

  return (
    <div className="prizm-portal-theme min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {portalContinuedPastConstruction ? (
        <div className="bg-[#FEF3C7] border-b border-[#F59E0B]/50 px-4 py-2 text-xs text-[#78350F] flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>
            <strong>Under Construction:</strong> the Developer Portal may not work as expected right now.
          </span>
          <button
            type="button"
            onClick={() => openBugReportEmail({ pageLabel: 'Developer Portal', username: user?.username })}
            className="font-semibold underline cursor-pointer bg-transparent border-0 p-0 text-[#78350F]"
          >
            Report a bug
          </button>
        </div>
      ) : null}
      {showAdminPreviewNotice ? (
        <div className="bg-[#FEF3C7] border-b border-[#F59E0B]/50 px-4 py-2 text-xs text-[#78350F] text-center prizm-ui-noselect">
          <strong>Admin preview:</strong> visitors currently see the{' '}
          {visitorsSeeConstruction ? 'Under Construction' : 'Coming Soon'} screen instead of the Developer Portal.
        </div>
      ) : null}
      {/* Standalone Daylight Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#FFFFFF]/92 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Studio return link & Developer Portal brand */}
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-semibold text-[#334155] hover:text-[#0F172A] transition-colors shrink-0"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Back to Prizm App</span>
              <span className="sm:hidden">App</span>
            </a>

            <div className="h-5 w-px bg-[#E2E8F0] hidden sm:block" />

            <div className="flex items-center gap-2.5 min-w-0">
              <PrizmLogo size={26} showText={false} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-[#0F172A] truncate">
                    Prizm Developer Portal
                  </span>
                  <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4338CA] text-[10px] font-bold uppercase tracking-wider border border-[#C7D2FE]">
                    Daylight IDE
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Center: Authenticated View Switcher */}
          {user && (
            <nav
              aria-label="Developer Portal Views"
              className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0]"
            >
              <button
                type="button"
                onClick={() => setActiveView('catalog')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeView === 'catalog'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs border border-[#E2E8F0]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Package size={14} className={activeView === 'catalog' ? 'text-[#4F46E5]' : ''} />
                <span>Developer Marketplace</span>
                {catalogCount !== null && (
                  <span className="px-1.5 py-0.5 rounded bg-[#E2E8F0]/80 text-[#334155] text-[10px] font-bold tabular-nums">
                    {catalogCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveView('ide')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeView === 'ide'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs border border-[#E2E8F0]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Code2 size={14} className={activeView === 'ide' ? 'text-[#4F46E5]' : ''} />
                <span>Live Web & CSS IDE</span>
                {loadedAsset && (
                  <span className="px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4338CA] text-[10px] font-bold max-w-[110px] truncate">
                    {loadedAsset.title}
                  </span>
                )}
              </button>
            </nav>
          )}

          {/* Right: Plan Tier CTA & Account Identity */}
          <div className="flex items-center gap-2 shrink-0">
            {!backendStatus.checked && !user ? (
              <span className="text-xs font-medium text-[#64748B] px-2">Checking session...</span>
            ) : !user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] transition-colors"
                >
                  <LogIn size={14} />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenCreateAccount}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-xs font-semibold text-[#FFFFFF] transition-colors shadow-xs"
                >
                  <UserPlus size={14} />
                  <span className="hidden sm:inline">Create Free Account</span>
                  <span className="sm:hidden">Sign Up</span>
                </button>
              </div>
            ) : (
              <>
                {isProUser ? (
                  <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11px] font-semibold">
                    <Crown size={13} />
                    <span>Pro Active • Everything Unlocked</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenProUpgrade}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-xs font-semibold text-[#FFFFFF] transition-colors shadow-xs"
                  >
                    <Crown size={13} />
                    <span>Upgrade to Pro</span>
                  </button>
                )}

                <div className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                  {user.avatarDataUrl ? (
                    <img
                      src={user.avatarDataUrl}
                      alt={user.displayName || user.username}
                      className="w-6 h-6 rounded-[20%] object-cover border border-[#CBD5E1] shrink-0"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-[20%] bg-[#EEF2FF] border border-[#C7D2FE] text-[#4338CA] text-[11px] font-bold flex items-center justify-center shrink-0">
                      {portalInitial}
                    </span>
                  )}
                  <span className="hidden sm:inline text-xs font-semibold text-[#0F172A] max-w-[120px] truncate">
                    {user.displayName || user.username}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#FEF2F2] hover:border-[#FECACA] text-xs font-semibold text-[#475569] hover:text-[#B91C1C] transition-colors"
                >
                  <LogOut size={14} />
                  <span className="hidden xl:inline">Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile View Switcher Bar */}
        {user && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeView === 'catalog'
                  ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0] shadow-xs'
                  : 'text-[#475569]'
              }`}
            >
              <Package size={14} />
              <span>Marketplace{catalogCount !== null ? ` (${catalogCount})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ide')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeView === 'ide'
                  ? 'bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0] shadow-xs'
                  : 'text-[#475569]'
              }`}
            >
              <Code2 size={14} />
              <span>Live IDE</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {!backendStatus.checked && !user ? (
          <div className="flex-1 flex items-center justify-center px-4 py-16">
            <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-sm">
              <div className="mx-auto mb-4 w-12 h-12 rounded-[20%] bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center">
                <PrizmLogo size={28} showText={false} />
              </div>
              <h1 className="text-base font-bold text-[#0F172A]">
                Initializing Developer Portal...
              </h1>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Verifying your Prizm account session and developer entitlements.
              </p>
            </div>
          </div>
        ) : !user ? (
          /* Account Required Gate (Zero IDE / Marketplace interaction for signed-out visitors) */
          <section className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
            <div className="portal-stagger-in w-full max-w-2xl rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm overflow-hidden">
              <div className="portal-hero-shimmer px-6 sm:px-10 pt-8 pb-7 border-b border-[#E2E8F0]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#FFFFFF]/90 border border-[#C7D2FE] text-[#4338CA] text-[11px] font-bold uppercase tracking-wider">
                  <ShieldCheck size={14} />
                  <span>Account Required • Free & Pro Access</span>
                </div>

                <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                  Sign in to access the Prizm Developer Portal
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                  Build and preview isolated HTML/CSS/JS interfaces and design-system tokens in the
                  Daylight Sandbox IDE, sync drafts to the cloud, and browse documented UI
                  components, templates, snippets, and CLI tools.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleOpenSignIn}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-sm font-semibold text-[#FFFFFF] transition-colors shadow-xs"
                  >
                    <LogIn size={16} />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreateAccount}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] transition-colors"
                  >
                    <UserPlus size={16} />
                    <span>Create Free Account</span>
                  </button>
                  <a
                    href="/"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors"
                  >
                    <ArrowLeft size={14} />
                    <span>Return to Prizm App</span>
                  </a>
                </div>
              </div>

              <div className="px-6 sm:px-10 py-6 bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                  <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mb-2.5">
                    <Terminal size={16} />
                  </div>
                  <h2 className="text-xs font-bold text-[#0F172A]">Sandboxed Web & CSS IDE</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    Edit HTML/CSS/JS or CSS/SCSS/Tailwind token sheets with responsive frames and live console capture.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                  <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center mb-2.5">
                    <Layers size={16} />
                  </div>
                  <h2 className="text-xs font-bold text-[#0F172A]">Free IDE for Every Account</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    The Sandbox IDE (Monaco editor, live preview, console) is free with any Prizm account. Marketplace items are paid or included with Pro.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4">
                  <div className="w-8 h-8 rounded-lg bg-[#FFFBEB] text-[#D97706] flex items-center justify-center mb-2.5">
                    <Sparkles size={16} />
                  </div>
                  <h2 className="text-xs font-bold text-[#0F172A]">Cloud Drafts & Pro Bundle</h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    IDE workspaces sync automatically. Unlock single items ($5–$10 one-time) or the whole marketplace with Prizm Pro.
                  </p>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* Signed-in Standalone Daylight Workspace */
          <div className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
            {ideOpened && (
              <div className={activeView === 'ide' ? 'block' : 'hidden'}>
                <Suspense fallback={<IdeWorkspaceSkeleton />}>
                  <DeveloperPortalIde
                    key={user.id}
                    user={user}
                    loadedAsset={loadedAsset}
                    onClearLoadedAsset={handleClearLoadedAsset}
                    showToast={showToast}
                  />
                </Suspense>
              </div>
            )}

            <div className={activeView === 'catalog' ? 'block' : 'hidden'}>
              <DeveloperPortalCatalog
                key={user.id}
                user={user}
                refreshTrigger={catalogRefreshKey}
                onLoadInIde={handleLoadInIde}
                onOpenProUpgrade={handleOpenProUpgrade}
                onItemsCountChange={setCatalogCount}
                showToast={showToast}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
