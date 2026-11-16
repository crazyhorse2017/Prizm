import { Suspense, lazy, useEffect, useState } from 'react';
import { AlertTriangle, Shield } from 'lucide-react';
import { isDeveloperPortalRoute, PrizmProvider, usePrizm } from './context/PrizmContext.tsx';
import { Topbar } from './components/Topbar.tsx';
import { AnnouncementBanner } from './components/AnnouncementBanner.tsx';
import {
  ConstructionContinueNotice,
  UnderConstructionView,
} from './components/ui/UnderConstructionView.tsx';
import { BugReportButton } from './components/ui/BugReportButton.tsx';
import {
  ComingSoonInlineNotice,
  ComingSoonView,
} from './components/ui/ComingSoonView.tsx';
import {
  isRouteComingSoonLocked,
  isRouteMarkedComingSoon,
  isRouteUnderConstruction,
  isSiteFreezeLocked,
  normalizeRouteId,
} from './utils/siteStateHelpers.ts';
import { ToastContainer } from './components/ui/ToastContainer.tsx';
import { ConfirmModal } from './components/ui/ConfirmModal.tsx';
import { AuthPromptModal } from './components/ui/AuthPromptModal.tsx';
import { PremiumCheckoutModal } from './components/ui/PremiumCheckoutModal.tsx';
import { KeyboardShortcutsModal } from './components/ui/KeyboardShortcutsModal.tsx';
import { ColorPickerModal } from './components/ui/ColorPickerModal.tsx';
import { ColorMixerModal } from './components/ui/ColorMixerModal.tsx';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner.tsx';
import { CvdScreenFilterSvg } from './components/ui/CvdScreenFilterSvg.tsx';

import { HomePage } from './pages/HomePage.tsx';
import { ColorExplorerPage } from './pages/ColorExplorerPage.tsx';
import { ColorHarmonyPage } from './pages/ColorHarmonyPage.tsx';
import { ColorPairingPage } from './pages/ColorPairingPage.tsx';
import { ColorCatalogPage } from './pages/ColorCatalogPage.tsx';
import { ColorOfTheDayPage } from './pages/ColorOfTheDayPage.tsx';
import { PaletteOfTheDayPage } from './pages/PaletteOfTheDayPage.tsx';
import { QuickCreatePage } from './pages/QuickCreatePage.tsx';
import { PaletteMakerPage } from './pages/PaletteMakerPage.tsx';
import { GradientGeneratorPage } from './pages/GradientGeneratorPage.tsx';
import { ImageEyedropperPage } from './pages/ImageEyedropperPage.tsx';
import { ContrastCheckerPage } from './pages/ContrastCheckerPage.tsx';
import { DesignPreviewPage } from './pages/DesignPreviewPage.tsx';
import { CssGeneratorPage } from './pages/CssGeneratorPage.tsx';
import { FeedPage } from './pages/FeedPage.tsx';
import { SavedPalettesPage } from './pages/SavedPalettesPage.tsx';
import { PrizmAiPage } from './pages/PrizmAiPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { UpdatesPage } from './pages/UpdatesPage.tsx';
import {
  FrozenAccountBanner,
  SuspendedLockOverlay,
  FlaggedUsernameModal,
} from './components/ui/AccountModerationOverlays.tsx';

// The three largest pages (Administrator Tools, Messages with its emoji data, and the Developer
// Portal IDE) load on demand, so every other page downloads and starts faster.
const DeveloperPage = lazy(() =>
  import('./pages/DeveloperPage.tsx').then((m) => ({ default: m.DeveloperPage }))
);
const MessagesPage = lazy(() =>
  import('./pages/MessagesPage.tsx').then((m) => ({ default: m.MessagesPage }))
);
const PhotoEditorPage = lazy(() =>
  import('./pages/PhotoEditorPage.tsx').then((m) => ({ default: m.PhotoEditorPage }))
);
const DeveloperPortalPage = lazy(() =>
  import('./pages/developer-portal/DeveloperPortalPage.tsx').then((m) => ({
    default: m.DeveloperPortalPage,
  }))
);

function PageLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-[var(--text-secondary)] prizm-ui-noselect"
    >
      <span className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] animate-spin motion-reduce:animate-none" />
      <span className="text-xs font-semibold">{label}</span>
    </div>
  );
}

function PageView() {
  const { currentPage, sessionRestoring } = usePrizm();

  // Signed in last time: wait for the account to load instead of flashing Guest Mode.
  if (sessionRestoring) return <PageLoading label="Signing you back in…" />;

  return (
    <Suspense fallback={<PageLoading />}>
      <PageSwitch currentPage={currentPage} />
    </Suspense>
  );
}

function PageSwitch({ currentPage }: { currentPage: string }) {
  switch (currentPage) {
    case 'home':
      return <HomePage />;
    case 'explorer':
      return <ColorExplorerPage />;
    case 'harmony':
      return <ColorHarmonyPage />;
    case 'pairing':
      return <ColorPairingPage />;
    case 'catalog':
      return <ColorCatalogPage />;
    case 'daily-color':
      return <ColorOfTheDayPage />;
    case 'daily-palette':
      return <PaletteOfTheDayPage />;
    case 'quick-create':
      return <QuickCreatePage />;
    case 'palette-maker':
      return <PaletteMakerPage />;
    case 'gradient-generator':
      return <GradientGeneratorPage />;
    case 'eyedropper':
      return <ImageEyedropperPage />;
    case 'photo-editor':
      return <PhotoEditorPage />;
    case 'contrast':
      return <ContrastCheckerPage />;
    case 'design-preview':
      return <DesignPreviewPage />;
    case 'css-generator':
      return <CssGeneratorPage />;
    case 'feed':
      return <FeedPage />;
    case 'messages':
      return <MessagesPage />;
    case 'updates':
      return <UpdatesPage />;
    case 'saved':
      return <SavedPalettesPage />;
    case 'ai':
      return <PrizmAiPage />;
    case 'profile':
      return <ProfilePage />;
    case 'settings':
      return <SettingsPage />;
    case 'developer':
      return <DeveloperPage />;
    default:
      return <HomePage />;
  }
}

const PAGE_TITLES: Record<string, string> = {
  home: 'Prizm',
  explorer: 'Color Explorer',
  harmony: 'Color Harmony',
  pairing: 'Color Pairing',
  catalog: 'Color Catalog',
  'daily-color': 'Color of the Day',
  'daily-palette': 'Palette of the Day',
  'quick-create': 'Quick Create',
  'palette-maker': 'Palette Maker',
  'gradient-generator': 'Gradient Generator',
  eyedropper: 'Image Eyedropper',
  'photo-editor': 'Photo Editor',
  contrast: 'Contrast Checker',
  'design-preview': 'Design Preview',
  'css-generator': 'CSS Generator',
  feed: 'Community Feed',
  messages: 'Messages — Prizm',
  updates: 'Updates — Prizm',
  saved: 'Saved Palettes',
  ai: 'Prizm AI',
  profile: 'Profile',
  settings: 'Settings',
  developer: 'Administrator Tools — Prizm',
};

function AppShell() {
  const {
    currentPage,
    viewedProfileUsername,
    navigate,
    activeColor,
    openColorPicker,
    setActiveColor,
    settings,
    setSettings,
    siteStatus,
    user,
    setAuthModal,
    constructionBypassedPages,
  } = usePrizm();

  const canonicalPage = normalizeRouteId(currentPage);
  // Visitors can "Continue Anyway" past an Under Construction page (but never past a Site Freeze).
  const constructionLocked = isRouteUnderConstruction(currentPage, siteStatus, user);
  const continuedPastConstruction =
    constructionLocked &&
    !isSiteFreezeLocked(siteStatus, user) &&
    constructionBypassedPages.includes(canonicalPage);
  const underConstruction = constructionLocked && !continuedPastConstruction;
  const comingSoonMarked = isRouteMarkedComingSoon(currentPage, siteStatus);
  const comingSoonLocked =
    !underConstruction && isRouteComingSoonLocked(currentPage, siteStatus, user);
  const isBypassActive =
    Boolean(user?.adminAccess) &&
    Boolean(siteStatus?.allowAdminBypass) &&
    canonicalPage !== 'developer' &&
    !siteStatus?.siteFrozen &&
    (Boolean(siteStatus?.underConstructionAll) ||
      (Array.isArray(siteStatus?.underConstructionPages) &&
        siteStatus.underConstructionPages.some((p) => normalizeRouteId(p) === canonicalPage)));
  const isComingSoonBypassActive =
    Boolean(user?.adminAccess) &&
    Boolean(siteStatus?.allowAdminBypass) &&
    canonicalPage !== 'developer' &&
    !isBypassActive &&
    comingSoonMarked &&
    siteStatus?.comingSoonLockAccess !== false;

  useEffect(() => {
    if (currentPage === 'profile' && viewedProfileUsername) {
      document.title = `@${viewedProfileUsername} — Prizm Profile`;
    } else {
      // Branded titles (shown in browser tabs and Google results), e.g. "Color Explorer — Prizm".
      const pageTitle = PAGE_TITLES[currentPage] || 'Prizm';
      document.title =
        currentPage === 'home'
          ? 'Prizm — Color Studio'
          : pageTitle.includes('Prizm')
            ? pageTitle
            : `${pageTitle} — Prizm`;
    }
  }, [currentPage, viewedProfileUsername]);

  const isScreenCvdActive = Boolean(
    settings?.cvdMode &&
      settings.cvdMode !== 'normal' &&
      settings.cvdSimulateScreen
  );

  return (
    <>
      <CvdScreenFilterSvg />

      {/* Main Workspace (Filtered during full-screen CVD simulation) */}
      <div
        className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--text)] relative"
        style={{
          filter: isScreenCvdActive ? 'url(#prizm-cvd-screen-filter)' : undefined,
        }}
      >
        {/* Horizontal topbar: categorized mega menus, account menu, compact nav below desktop */}
        <Topbar />

        {/* Same max width and side padding as the topbar so content lines up with the navigation. */}
        <main className="flex-1 min-w-0 w-full px-3 sm:px-5 pt-6 sm:pt-8">
          <div className="max-w-[1600px] mx-auto">
            {/* Desktop Top Workspace Bar (Active Color Picker) */}
            <div className="hidden lg:flex items-center justify-between gap-4 mb-5 pb-3 border-b border-[var(--border)]/60 prizm-ui-noselect">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)] truncate">
                {currentPage === 'profile' && viewedProfileUsername
                  ? `Profile · @${viewedProfileUsername}`
                  : PAGE_TITLES[currentPage] || 'Prizm Studio'}
              </div>
              <div className="flex items-center gap-2 shrink-0">
              <BugReportButton />
              <button
                type="button"
                onClick={() => openColorPicker(activeColor, (chosen) => setActiveColor(chosen))}
                title="Change active workspace color"
                aria-label={`Active color ${activeColor}. Click to change`}
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer text-left shrink-0"
              >
                <span
                  className="w-4 h-4 rounded-md border border-[var(--border)] shrink-0 shadow-sm"
                  style={{ backgroundColor: activeColor }}
                />
                <span className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Active Color
                </span>
                <span className="text-xs font-mono font-semibold text-[var(--text)]">
                  {activeColor}
                </span>
              </button>
              </div>
            </div>

            {/* Non-admins get the full-page freeze screen on every page; staff see this reminder. */}
            {siteStatus?.siteFrozen && user?.adminAccess ? (
              <div className="mb-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text)]">
                  <AlertTriangle size={16} className="text-[var(--danger)] shrink-0" />
                  <span>
                    <strong className="font-semibold">Site Freeze Active:</strong> Visitors see the
                    &ldquo;{siteStatus.freezeTitle || 'Site Temporarily Frozen'}&rdquo; screen on every page. You
                    still have full access.
                  </span>
                </div>
                {user?.adminAccess ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-xs font-semibold text-[var(--accent)]">
                      Admin Mode Active
                    </span>
                    {currentPage !== 'developer' ? (
                      <button
                        type="button"
                        onClick={() => navigate('developer')}
                        className="px-3 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Manage Controls
                      </button>
                    ) : null}
                  </div>
                ) : !user ? (
                  <button
                    type="button"
                    onClick={() =>
                      setAuthModal({ open: true, reason: 'Sign in to access Prizm.' })
                    }
                    className="px-3 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer shrink-0"
                  >
                    Sign In
                  </button>
                ) : null}
              </div>
            ) : null}

            {!underConstruction && isBypassActive ? (
              <div className="mb-4 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text)]">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-[var(--warning)] shrink-0" />
                  <span>
                    <strong>Maintenance Preview Bypass Active:</strong> Visitors currently see the Under Construction screen on this page.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('developer')}
                  className="text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                >
                  Administrator Tools
                </button>
              </div>
            ) : !underConstruction && !comingSoonLocked && isComingSoonBypassActive ? (
              <div className="mb-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text)]">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-[var(--accent)] shrink-0" />
                  <span>
                    <strong>Coming Soon Preview Bypass Active:</strong> Visitors currently see the Coming Soon screen for this page.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('developer')}
                  className="text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                >
                  Administrator Tools
                </button>
              </div>
            ) : null}

            {underConstruction ? (
              <UnderConstructionView pageId={canonicalPage} />
            ) : comingSoonLocked ? (
              <ComingSoonView pageId={canonicalPage} />
            ) : (
              <>
                {continuedPastConstruction ? <ConstructionContinueNotice pageId={canonicalPage} /> : null}
                <AnnouncementBanner />
                {comingSoonMarked && siteStatus?.comingSoonLockAccess === false ? (
                  <ComingSoonInlineNotice pageId={canonicalPage} />
                ) : null}
                <FrozenAccountBanner />
                <PageView />
              </>
            )}
          </div>
        </main>
      </div>

      {/* Floating Exit Pill for Screen-Wide CVD Simulation (OUTSIDE filtered container to prevent containing-block trap and keep sharp) */}
      {isScreenCvdActive && (
        <div className="fixed bottom-4 right-4 z-[65] prizm-ui-noselect pointer-events-auto">
          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, cvdSimulateScreen: false }))
            }
            aria-label={`Exit ${settings.cvdMode} screen simulation`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/90 text-white border border-white/30 text-xs font-semibold shadow-2xl hover:bg-black cursor-pointer transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            title="Exit full-screen color vision simulation"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--crown-gold)] animate-pulse" />
            <span>
              Vision Simulation: <span className="capitalize">{settings.cvdMode}</span> &middot; Exit
            </span>
          </button>
        </div>
      )}

      {/* Global Overlays & Modals (OUTSIDE filtered container so position: fixed anchors strictly to viewport) */}
      <ColorMixerModal />
      <ColorPickerModal />
      <AuthPromptModal />
      <PremiumCheckoutModal />
      <KeyboardShortcutsModal />
      <ConfirmModal />
      <FlaggedUsernameModal />
      <SuspendedLockOverlay />
      <CookieConsentBanner />
      <ToastContainer />
    </>
  );
}

function PortalShell() {
  return (
    <>
      <Suspense fallback={<PageLoading />}>
        <DeveloperPortalPage />
      </Suspense>
      <AuthPromptModal />
      <PremiumCheckoutModal />
      <ConfirmModal />
      <FlaggedUsernameModal />
      <SuspendedLockOverlay />
      <CookieConsentBanner />
      <ToastContainer />
    </>
  );
}

export default function App() {
  const [isPortalRoute, setIsPortalRoute] = useState<boolean>(() => isDeveloperPortalRoute());

  useEffect(() => {
    const handlePopState = () => {
      setIsPortalRoute(isDeveloperPortalRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return (
    <PrizmProvider>
      {isPortalRoute ? <PortalShell /> : <AppShell />}
    </PrizmProvider>
  );
}
