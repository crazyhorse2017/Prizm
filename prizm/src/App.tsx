import { Suspense, lazy, useEffect, useState } from 'react';
import { AlertTriangle, Shield } from 'lucide-react';
import { getStudioPagePath, isDeveloperPortalRoute, NOT_FOUND_PAGE, PrizmProvider, STUDIO_PATH_TO_PAGE, usePrizm } from './context/PrizmContext.tsx';
import ProjectFileHandler from './components/ProjectFileHandler.tsx';
import { Topbar } from './components/Topbar.tsx';
import { AnnouncementBanner } from './components/AnnouncementBanner.tsx';
import {
  ConstructionContinueNotice,
  UnderConstructionView,
} from './components/ui/UnderConstructionView.tsx';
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
import { CookieConsentBanner } from './components/ui/CookieConsentBanner.tsx';
import { FloatingAiChat } from './components/ai/FloatingAiChat.tsx';
import { CvdScreenFilterSvg } from './components/ui/CvdScreenFilterSvg.tsx';

import { HomePage } from './pages/HomePage.tsx';
import { SiteFooter } from './components/SiteFooter.tsx';
import { seoForPage } from './data/seoPages.ts';
import { applySeoMeta } from './utils/seoMeta.ts';
import {
  FrozenAccountBanner,
  SuspendedLockOverlay,
  FlaggedUsernameModal,
} from './components/ui/AccountModerationOverlays.tsx';
import { SupportTakeoverOverlay } from './components/ui/SupportTakeoverOverlay.tsx';
import { PageLink } from './components/ui/PageLink.tsx';

// Every page except Home loads on demand, so the first download (what phones and Google's
// PageSpeed measure) is only the app shell + Home. The same loaders are prefetched in idle time
// after the page settles, so moving to another page is still instant.
const PAGE_LOADERS = {
  colorHome: () => import('./pages/ColorHomePage.tsx').then((m) => ({ default: m.ColorHomePage })),
  designHome: () => import('./pages/DesignHomePage.tsx').then((m) => ({ default: m.DesignHomePage })),
  paletteGrader: () => import('./pages/PaletteGraderPage.tsx').then((m) => ({ default: m.PaletteGraderPage })),
  paletteExport: () => import('./pages/PaletteExportPage.tsx').then((m) => ({ default: m.PaletteExportPage })),
  explorer: () => import('./pages/ColorExplorerPage.tsx').then((m) => ({ default: m.ColorExplorerPage })),
  harmony: () => import('./pages/ColorHarmonyPage.tsx').then((m) => ({ default: m.ColorHarmonyPage })),
  pairing: () => import('./pages/ColorPairingPage.tsx').then((m) => ({ default: m.ColorPairingPage })),
  catalog: () => import('./pages/ColorCatalogPage.tsx').then((m) => ({ default: m.ColorCatalogPage })),
  dailyColor: () => import('./pages/ColorOfTheDayPage.tsx').then((m) => ({ default: m.ColorOfTheDayPage })),
  dailyPalette: () => import('./pages/PaletteOfTheDayPage.tsx').then((m) => ({ default: m.PaletteOfTheDayPage })),
  quickCreate: () => import('./pages/QuickCreatePage.tsx').then((m) => ({ default: m.QuickCreatePage })),
  paletteMaker: () => import('./pages/PaletteMakerPage.tsx').then((m) => ({ default: m.PaletteMakerPage })),
  gradients: () => import('./pages/GradientGeneratorPage.tsx').then((m) => ({ default: m.GradientGeneratorPage })),
  eyedropper: () => import('./pages/ImageEyedropperPage.tsx').then((m) => ({ default: m.ImageEyedropperPage })),
  photoEditor: () => import('./pages/PhotoEditorPage.tsx').then((m) => ({ default: m.PhotoEditorPage })),
  photoEditorPro: () => import('./pages/PhotoEditorProPage.tsx').then((m) => ({ default: m.PhotoEditorProPage })),
  contrast: () => import('./pages/ContrastCheckerPage.tsx').then((m) => ({ default: m.ContrastCheckerPage })),
  designPreview: () => import('./pages/DesignPreviewPage.tsx').then((m) => ({ default: m.DesignPreviewPage })),
  stylesheetStudio: () => import('./pages/StylesheetStudioPage.tsx').then((m) => ({ default: m.StylesheetStudioPage })),
  feed: () => import('./pages/FeedPage.tsx').then((m) => ({ default: m.FeedPage })),
  messages: () => import('./pages/MessagesPage.tsx').then((m) => ({ default: m.MessagesPage })),
  updates: () => import('./pages/UpdatesPage.tsx').then((m) => ({ default: m.UpdatesPage })),
  saved: () => import('./pages/SavedPalettesPage.tsx').then((m) => ({ default: m.SavedPalettesPage })),
  ai: () => import('./pages/PrizmAiPage.tsx').then((m) => ({ default: m.PrizmAiPage })),
  profile: () => import('./pages/ProfilePage.tsx').then((m) => ({ default: m.ProfilePage })),
  settings: () => import('./pages/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage })),
  developer: () => import('./pages/DeveloperPage.tsx').then((m) => ({ default: m.DeveloperPage })),
  about: () => import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })),
  privacy: () => import('./pages/PrivacyPage.tsx').then((m) => ({ default: m.PrivacyPage })),
  terms: () => import('./pages/TermsPage.tsx').then((m) => ({ default: m.TermsPage })),
  pricing: () => import('./pages/PricingPage.tsx').then((m) => ({ default: m.PricingPage })),
  faq: () => import('./pages/FaqPage.tsx').then((m) => ({ default: m.FaqPage })),
  credits: () => import('./pages/CreditsPage.tsx').then((m) => ({ default: m.CreditsPage })),
  notFound: () => import('./pages/NotFoundPage.tsx').then((m) => ({ default: m.NotFoundPage })),
};

const ColorHomePage = lazy(PAGE_LOADERS.colorHome);
const DesignHomePage = lazy(PAGE_LOADERS.designHome);
const PaletteGraderPage = lazy(PAGE_LOADERS.paletteGrader);
const PaletteExportPage = lazy(PAGE_LOADERS.paletteExport);
const ColorExplorerPage = lazy(PAGE_LOADERS.explorer);
const ColorHarmonyPage = lazy(PAGE_LOADERS.harmony);
const ColorPairingPage = lazy(PAGE_LOADERS.pairing);
const ColorCatalogPage = lazy(PAGE_LOADERS.catalog);
const ColorOfTheDayPage = lazy(PAGE_LOADERS.dailyColor);
const PaletteOfTheDayPage = lazy(PAGE_LOADERS.dailyPalette);
const QuickCreatePage = lazy(PAGE_LOADERS.quickCreate);
const PaletteMakerPage = lazy(PAGE_LOADERS.paletteMaker);
const GradientGeneratorPage = lazy(PAGE_LOADERS.gradients);
const ImageEyedropperPage = lazy(PAGE_LOADERS.eyedropper);
const PhotoEditorPage = lazy(PAGE_LOADERS.photoEditor);
const PhotoEditorProPage = lazy(PAGE_LOADERS.photoEditorPro);
const ContrastCheckerPage = lazy(PAGE_LOADERS.contrast);
const DesignPreviewPage = lazy(PAGE_LOADERS.designPreview);
const StylesheetStudioPage = lazy(PAGE_LOADERS.stylesheetStudio);
const FeedPage = lazy(PAGE_LOADERS.feed);
const MessagesPage = lazy(PAGE_LOADERS.messages);
const UpdatesPage = lazy(PAGE_LOADERS.updates);
const SavedPalettesPage = lazy(PAGE_LOADERS.saved);
const PrizmAiPage = lazy(PAGE_LOADERS.ai);
const ProfilePage = lazy(PAGE_LOADERS.profile);
const SettingsPage = lazy(PAGE_LOADERS.settings);
const DeveloperPage = lazy(PAGE_LOADERS.developer);
const AboutPage = lazy(PAGE_LOADERS.about);
const PrivacyPage = lazy(PAGE_LOADERS.privacy);
const TermsPage = lazy(PAGE_LOADERS.terms);
const PricingPage = lazy(PAGE_LOADERS.pricing);
const FaqPage = lazy(PAGE_LOADERS.faq);
const CreditsPage = lazy(PAGE_LOADERS.credits);
const NotFoundPage = lazy(PAGE_LOADERS.notFound);
const DeveloperPortalPage = lazy(() =>
  import('./pages/developer-portal/DeveloperPortalPage.tsx').then((m) => ({
    default: m.DeveloperPortalPage,
  }))
);

// Pop-up windows also load the first time they open (they render nothing while closed), and are
// prefetched in idle time with the pages so opening one is still instant.
const MODAL_LOADERS = {
  colorPicker: () => import('./components/ui/ColorPickerModal.tsx').then((m) => ({ default: m.ColorPickerModal })),
  colorMixer: () => import('./components/ui/ColorMixerModal.tsx').then((m) => ({ default: m.ColorMixerModal })),
  auth: () => import('./components/ui/AuthPromptModal.tsx').then((m) => ({ default: m.AuthPromptModal })),
  checkout: () => import('./components/ui/PremiumCheckoutModal.tsx').then((m) => ({ default: m.PremiumCheckoutModal })),
  shortcuts: () => import('./components/ui/KeyboardShortcutsModal.tsx').then((m) => ({ default: m.KeyboardShortcutsModal })),
};
const ColorPickerModal = lazy(MODAL_LOADERS.colorPicker);
const ColorMixerModal = lazy(MODAL_LOADERS.colorMixer);
const AuthPromptModal = lazy(MODAL_LOADERS.auth);
const PremiumCheckoutModal = lazy(MODAL_LOADERS.checkout);
const KeyboardShortcutsModal = lazy(MODAL_LOADERS.shortcuts);

/**
 * Mounts each pop-up only while it is open. Each has its own Suspense boundary, so loading one
 * (e.g. the color picker opened from inside the mixer) never hides another that is already open.
 */
function LazyModals({ studio }: { studio: boolean }) {
  const { pickerState, mixerState, authModal, checkoutModal, shortcutsOpen } = usePrizm();
  return (
    <>
      {studio && mixerState?.open ? (
        <Suspense fallback={null}>
          <ColorMixerModal />
        </Suspense>
      ) : null}
      {studio && pickerState ? (
        <Suspense fallback={null}>
          <ColorPickerModal />
        </Suspense>
      ) : null}
      {authModal?.open ? (
        <Suspense fallback={null}>
          <AuthPromptModal />
        </Suspense>
      ) : null}
      {checkoutModal?.open ? (
        <Suspense fallback={null}>
          <PremiumCheckoutModal />
        </Suspense>
      ) : null}
      {studio && shortcutsOpen ? (
        <Suspense fallback={null}>
          <KeyboardShortcutsModal />
        </Suspense>
      ) : null}
    </>
  );
}

/** Warm up the other pages once the visit has settled (doesn't compete with the first load). */
function usePrefetchPagesWhenIdle(skip: boolean) {
  useEffect(() => {
    if (skip || typeof window === 'undefined') return;
    const loaders = [...Object.values(MODAL_LOADERS), ...Object.values(PAGE_LOADERS)];
    let cancelled = false;
    let timer = 0;
    const idle = (cb: () => void) => {
      const ric = (window as any).requestIdleCallback;
      if (typeof ric === 'function') ric(cb, { timeout: 2000 });
      else window.setTimeout(cb, 200);
    };
    const next = (i: number) => {
      if (cancelled || i >= loaders.length) return;
      idle(() => {
        loaders[i]().catch(() => {}).finally(() => next(i + 1));
      });
    };
    timer = window.setTimeout(() => next(0), 6000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [skip]);
}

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
  const { currentPage, sessionRestoring, announcementsReady } = usePrizm();

  // Prizm Color and Design Studio show their own tab icon; the rest of the site keeps Prizm's.
  // (The Developer Portal renders outside PageView and sets its own.)
  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!icon) return;
    const path = getStudioPagePath(currentPage);
    const inside = (root: string) => path === root || path.startsWith(`${root}/`);
    icon.setAttribute('href', inside('/color') ? '/color-favicon.svg' : inside('/design') ? '/design-favicon.svg' : '/favicon.svg');
  }, [currentPage]);

  // Signed in last time: wait for the account to load instead of flashing Guest Mode.
  if (sessionRestoring) return <PageLoading label="Signing you back in…" />;
  // Wait (briefly) for the announcement banner so it doesn't push the page down after it draws.
  if (!announcementsReady) return <PageLoading />;

  return (
    <Suspense fallback={<PageLoading />}>
      <PageSwitch currentPage={currentPage} />
    </Suspense>
  );
}

function PageSwitch({ currentPage }: { currentPage: string }) {
  // Unknown URL (not a route, so it isn't a `case` below).
  if (currentPage === NOT_FOUND_PAGE) return <NotFoundPage />;
  switch (currentPage) {
    case 'home':
      return <HomePage />;
    case 'explorer':
      return <ColorExplorerPage />;
    case 'harmony':
      return <ColorHarmonyPage />;
    case 'pairing':
      return <ColorPairingPage />;
    case 'color-home':
      return <ColorHomePage />;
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
    case 'photo-editor-pro':
      return <PhotoEditorProPage />;
    case 'contrast':
      return <ContrastCheckerPage />;
    case 'design-preview':
      return <DesignPreviewPage />;
    case 'design-home':
      return <DesignHomePage />;
    case 'palette-grader':
      return <PaletteGraderPage />;
    case 'palette-export':
      return <PaletteExportPage />;
    case 'stylesheet-studio':
      return <StylesheetStudioPage />;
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
    case 'about':
      return <AboutPage />;
    case 'privacy':
      return <PrivacyPage />;
    case 'terms':
      return <TermsPage />;
    case 'pricing':
      return <PricingPage />;
    case 'faq':
      return <FaqPage />;
    case 'credits':
      return <CreditsPage />;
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
  'photo-editor-pro': 'Photo Editor Pro',
  contrast: 'Contrast Checker',
  'design-preview': 'Design Preview',
  'color-home': 'Prizm Color',
  'design-home': 'Design Studio',
  'palette-grader': 'Palette Grader',
  'palette-export': 'Palette Export',
  'stylesheet-studio': 'Stylesheet Studio',
  'css-generator': 'CSS Generator',
  feed: 'Community Feed',
  messages: 'Messages — Prizm',
  updates: 'Updates — Prizm',
  saved: 'Saved Palettes',
  ai: 'Prizm AI',
  profile: 'Profile',
  settings: 'Settings',
  developer: 'Administrator Tools — Prizm',
  about: 'About Us',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  'not-found': 'Page Not Found',
};

/**
 * Links to site pages inside CMS text (rendered by components/content/Markdown.tsx with
 * data-internal-link) open in the app instead of reloading it. Unknown paths load normally.
 */
function useInternalLinkRouting(navigate: (page: string) => void) {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[data-internal-link]');
      if (!(link instanceof HTMLAnchorElement) || link.origin !== window.location.origin) return;
      const page = STUDIO_PATH_TO_PAGE[link.pathname.replace(/\/+$/, '') || '/'];
      if (!page) return;
      e.preventDefault();
      navigate(page);
      if (link.hash) {
        window.history.replaceState(window.history.state, '', `${link.pathname}${link.hash}`);
        // The page may still be loading its code: wait for the section (up to about 2 s), then go to it.
        const id = decodeURIComponent(link.hash.slice(1));
        let tries = 0;
        const reveal = () => {
          const target = document.getElementById(id);
          if (target) target.scrollIntoView();
          else if (++tries < 40) window.setTimeout(reveal, 50);
        };
        window.setTimeout(reveal, 50);
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);
}

function AppShell() {
  const {
    currentPage,
    viewedProfileUsername,
    navigate,
    settings,
    setSettings,
    siteStatus,
    user,
    supportSession,
    exitSupportSession,
    setAuthModal,
    constructionBypassedPages,
  } = usePrizm();

  usePrefetchPagesWhenIdle(false);
  useInternalLinkRouting(navigate);

  const canonicalPage = normalizeRouteId(currentPage);
  // Visitors can "Continue Anyway" past an Under Construction page (but never past a Site Freeze).
  const constructionLocked = isRouteUnderConstruction(currentPage, siteStatus, user);
  const continuedPastConstruction =
    constructionLocked &&
    !isSiteFreezeLocked(siteStatus, user) &&
    (constructionBypassedPages.includes(canonicalPage) ||
      (!siteStatus?.underConstructionAll && siteStatus?.pageConstructionLockAccess === false));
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

  // Search metadata per page (title, description, canonical, robots, social tags): src/data/seoPages.ts.
  useEffect(() => {
    if (currentPage === 'profile' && viewedProfileUsername) {
      const handle = viewedProfileUsername;
      applySeoMeta({
        title: `@${handle} — Prizm Profile`,
        description: `See @${handle}'s color palettes, gradients and posts on Prizm, the free color studio for designers and developers.`,
        path: `/u/${encodeURIComponent(handle)}`,
        index: true,
      });
    } else {
      applySeoMeta(seoForPage(currentPage));
    }
  }, [currentPage, viewedProfileUsername]);

  // Pages composed as full-width sheets (Hallmark Grid redesign); everything else keeps the boxed column.
  const isFullSheetPage =
    ['home', 'about', 'privacy', 'terms', 'pricing', 'faq', 'credits', 'photo-editor-pro', NOT_FOUND_PAGE].includes(currentPage) && !underConstruction && !comingSoonLocked;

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
        {/* Horizontal topbar: categorized mega menus, account menu, compact nav below desktop. On the landing
            page it is a lighter bar (Products and Resources) laid over the hero. */}
        <Topbar />

        {/* Same max width and side padding as the topbar so content lines up with the navigation.
            Full-sheet pages (the home page) run edge to edge and set their own container. */}
        <main className={isFullSheetPage ? 'flex-1 min-w-0 w-full' : 'flex-1 min-w-0 w-full px-3 sm:px-5 pt-6 sm:pt-8'}>
          <div className={isFullSheetPage ? '' : 'max-w-[1600px] mx-auto'}>
            {/* Desktop page title (bug report + active color now live in the topbar) */}
            {/* Hidden on every page (Grid redesign): each screen opens with its own h1, so this label only
                repeated it (Hallmark 54). Kept in the markup for the profile handle it can show. */}
            <div className="hidden items-center gap-4 mb-5 pb-3 border-b border-[var(--border)]/60 prizm-ui-noselect">
              <div className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                {currentPage === 'profile' && viewedProfileUsername
                  ? `Profile, @${viewedProfileUsername}`
                  : PAGE_TITLES[currentPage] || 'Prizm Studio'}
              </div>
            </div>

            {/* Every notice above the page in one block: over the home hero, index.css floats it just
                under the topbar so the see-through bar still sits on the hero. */}
            <div className="prizm-page-notices">
              {supportSession?.active ? (
                <div
                  role="status"
                  className="mb-4 rounded-xl border border-red-500/60 bg-red-500/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[var(--text)]">
                    <Shield size={16} className="text-red-500 shrink-0" />
                    <span>
                      <strong className="font-semibold">Live Takeover Active:</strong> Viewing as{' '}
                      <span className="font-mono font-semibold">@{supportSession.targetUsername}</span> (authorized by{' '}
                      <span className="font-mono">@{supportSession.adminUsername}</span>). Your cursor, clicks, and typing are visible to them.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void exitSupportSession()}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer shrink-0 min-h-10"
                  >
                    End Takeover
                  </button>
                </div>
              ) : null}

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
                        <PageLink
                          page="developer"
                          className="px-3 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          Manage Controls
                        </PageLink>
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
                  <PageLink
                    page="developer"
                    className="text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                  >
                    Administrator Tools
                  </PageLink>
                </div>
              ) : !underConstruction && !comingSoonLocked && isComingSoonBypassActive ? (
                <div className="mb-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text)]">
                  <div className="flex items-center gap-2">
                    <Shield size={14} className="text-[var(--accent)] shrink-0" />
                    <span>
                      <strong>Coming Soon Preview Bypass Active:</strong> Visitors currently see the Coming Soon screen for this page.
                    </span>
                  </div>
                  <PageLink
                    page="developer"
                    className="text-[var(--accent)] font-semibold hover:underline cursor-pointer"
                  >
                    Administrator Tools
                  </PageLink>
                </div>
              ) : null}

              {!underConstruction && !comingSoonLocked ? (
                <>
                  {continuedPastConstruction ? <ConstructionContinueNotice pageId={canonicalPage} /> : null}
                  <AnnouncementBanner />
                  {comingSoonMarked && siteStatus?.comingSoonLockAccess === false ? (
                    <ComingSoonInlineNotice pageId={canonicalPage} />
                  ) : null}
                  <FrozenAccountBanner />
                </>
              ) : null}
            </div>

            {underConstruction ? (
              <UnderConstructionView pageId={canonicalPage} />
            ) : comingSoonLocked ? (
              <ComingSoonView pageId={canonicalPage} />
            ) : (
              <PageView />
            )}
          </div>
        </main>
        <SiteFooter />
      </div>

      {/* Floating Exit Pill for Screen-Wide CVD Simulation (OUTSIDE filtered container to prevent containing-block trap and keep sharp) */}
      {isScreenCvdActive && (
        <div className="fixed bottom-4 left-4 z-[65] prizm-ui-noselect pointer-events-auto">
          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, cvdSimulateScreen: false }))
            }
            aria-label={`Exit ${settings.cvdMode} screen simulation`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-black/90 text-white border border-white/30 text-xs font-semibold shadow-none hover:bg-black cursor-pointer active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            title="Exit full-screen color vision simulation"
          >
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--crown-gold)]" />
            <span>
              Vision Simulation: <span className="capitalize">{settings.cvdMode}</span> &middot; Exit
            </span>
          </button>
        </div>
      )}

      {/* Global Overlays & Modals (OUTSIDE filtered container so position: fixed anchors strictly to viewport) */}
      <LazyModals studio />
      <ConfirmModal />
      <FlaggedUsernameModal />
      <SuspendedLockOverlay />
      <SupportTakeoverOverlay />
      <CookieConsentBanner />
      <FloatingAiChat />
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
      <LazyModals studio={false} />
      <ConfirmModal />
      <FlaggedUsernameModal />
      <SuspendedLockOverlay />
      <SupportTakeoverOverlay />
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
      <ProjectFileHandler />
      {isPortalRoute ? <PortalShell /> : <AppShell />}
    </PrizmProvider>
  );
}
