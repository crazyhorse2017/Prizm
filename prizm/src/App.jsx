import { useEffect } from 'react';
import { Menu } from 'lucide-react';
import { PrizmProvider, usePrizm } from './context/PrizmContext.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { PrizmLogo } from './components/ui/PrizmLogo.jsx';
import { ToastContainer } from './components/ui/ToastContainer.jsx';
import { ConfirmModal } from './components/ui/ConfirmModal.jsx';
import { AuthPromptModal } from './components/ui/AuthPromptModal.jsx';
import { KeyboardShortcutsModal } from './components/ui/KeyboardShortcutsModal.jsx';
import { ColorPickerModal } from './components/ui/ColorPickerModal.jsx';
import { ColorMixerModal } from './components/ui/ColorMixerModal.jsx';

import { HomePage } from './pages/HomePage.jsx';
import { ColorExplorerPage } from './pages/ColorExplorerPage.jsx';
import { ColorHarmonyPage } from './pages/ColorHarmonyPage.jsx';
import { ColorPairingPage } from './pages/ColorPairingPage.jsx';
import { ColorTheoryPage } from './pages/ColorTheoryPage.jsx';
import { ColorCatalogPage } from './pages/ColorCatalogPage.jsx';
import { QuickCreatePage } from './pages/QuickCreatePage.jsx';
import { PaletteMakerPage } from './pages/PaletteMakerPage.jsx';
import { GradientGeneratorPage } from './pages/GradientGeneratorPage.jsx';
import { ContrastCheckerPage } from './pages/ContrastCheckerPage.jsx';
import { DesignPreviewPage } from './pages/DesignPreviewPage.jsx';
import { CssGeneratorPage } from './pages/CssGeneratorPage.jsx';
import { FeedPage } from './pages/FeedPage.jsx';
import { SavedPalettesPage } from './pages/SavedPalettesPage.jsx';
import { PrizmAiPage } from './pages/PrizmAiPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

function PageView() {
  const { currentPage } = usePrizm();

  switch (currentPage) {
    case 'home':
      return <HomePage />;
    case 'explorer':
      return <ColorExplorerPage />;
    case 'harmony':
      return <ColorHarmonyPage />;
    case 'pairing':
      return <ColorPairingPage />;
    case 'theory':
      return <ColorTheoryPage />;
    case 'catalog':
      return <ColorCatalogPage />;
    case 'quick-create':
      return <QuickCreatePage />;
    case 'palette-maker':
      return <PaletteMakerPage />;
    case 'gradient-generator':
      return <GradientGeneratorPage />;
    case 'contrast':
      return <ContrastCheckerPage />;
    case 'design-preview':
      return <DesignPreviewPage />;
    case 'css-generator':
      return <CssGeneratorPage />;
    case 'feed':
      return <FeedPage />;
    case 'saved':
      return <SavedPalettesPage />;
    case 'ai':
      return <PrizmAiPage />;
    case 'profile':
      return <ProfilePage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <HomePage />;
  }
}

const PAGE_TITLES = {
  home: 'Prizm',
  explorer: 'Color Explorer',
  harmony: 'Color Harmony',
  pairing: 'Color Pairing',
  theory: 'Color Theory',
  catalog: 'Color Catalog',
  'quick-create': 'Quick Create',
  'palette-maker': 'Palette Maker',
  'gradient-generator': 'Gradient Generator',
  contrast: 'Contrast Checker',
  'design-preview': 'Design Preview',
  'css-generator': 'CSS Generator',
  feed: 'Community Feed',
  saved: 'Saved Palettes',
  ai: 'Prizm AI',
  profile: 'Profile',
  settings: 'Settings',
};

function AppShell() {
  const { currentPage, activeColor, openColorPicker, setActiveColor, setMobileDrawerOpen } = usePrizm();

  useEffect(() => {
    document.title = PAGE_TITLES[currentPage] || 'Prizm';
  }, [currentPage]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--background)] text-[var(--text)]">
      {/* Mobile Header Bar */}
      <header className="lg:hidden sticky top-0 z-20 h-14 px-4 flex items-center justify-between bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] cursor-pointer"
          >
            <Menu size={18} />
          </button>
          <PrizmLogo size={24} />
        </div>

        <button
          type="button"
          onClick={() => openColorPicker(activeColor, setActiveColor)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-mono font-semibold text-[var(--text)] cursor-pointer"
        >
          <span className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: activeColor }} />
          {activeColor}
        </button>
      </header>

      <Sidebar />

      <main className="flex-1 min-w-0 px-4 sm:px-8 pt-6 sm:pt-8">
        <div className="max-w-7xl mx-auto">
          <PageView />
        </div>
      </main>

      {/* Global Overlays */}
      <ColorMixerModal />
      <ColorPickerModal />
      <AuthPromptModal />
      <KeyboardShortcutsModal />
      <ConfirmModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <PrizmProvider>
      <AppShell />
    </PrizmProvider>
  );
}
