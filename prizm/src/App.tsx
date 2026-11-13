import React, { useEffect } from 'react';
import { PrizmProvider, usePrizm } from './context/PrizmContext';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ui/ToastContainer';
import { ConfirmModal } from './components/ui/ConfirmModal';
import { ColorPickerModal } from './components/ui/ColorPickerModal';
import { ColorMixerModal } from './components/ui/ColorMixerModal';
import { clamp, hexToHsl, hslToHex, normalizeHue } from './utils/colorMath';
import { isEditableTarget, resolveKeyboardShortcut } from './utils/keyboardShortcuts';
import { HomePage } from './pages/HomePage';
import { ColorExplorerPage } from './pages/ColorExplorerPage';
import { ColorHarmonyPage } from './pages/ColorHarmonyPage';
import { ColorPairingPage } from './pages/ColorPairingPage';
import { ColorTheoryPage } from './pages/ColorTheoryPage';
import { ColorCatalogPage } from './pages/ColorCatalogPage';
import { ColorOfTheDayPage } from './pages/ColorOfTheDayPage';
import { QuickCreatePage } from './pages/QuickCreatePage';
import { PaletteMakerPage } from './pages/PaletteMakerPage';
import { ImageExtractorPage } from './pages/ImageExtractorPage';
import { GradientGeneratorPage } from './pages/GradientGeneratorPage';
import { ContrastCheckerPage } from './pages/ContrastCheckerPage';
import { GamutInspectorPage } from './pages/GamutInspectorPage';
import { DesignPreviewPage } from './pages/DesignPreviewPage';
import { CssGeneratorPage } from './pages/CssGeneratorPage';
import { SavedPalettesPage } from './pages/SavedPalettesPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { PrizmAiPage } from './pages/PrizmAiPage';

const PrizmShell: React.FC = () => {
  const {
    activePage,
    setActivePage,
    activeColor,
    setActiveColor,
    copyText,
    saveColor,
    openColorPicker,
    openColorMixer,
    settings,
    setTheme,
    showToast,
    pickerRequest,
    mixerOpen,
    confirmDialog,
  } = usePrizm();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const hasOpenModal = Boolean(pickerRequest || mixerOpen || confirmDialog);
      const shortcut = resolveKeyboardShortcut({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        hasOpenModal,
        isEditable: isEditableTarget(e.target),
      });
      if (!shortcut?.action) return;

      e.preventDefault();
      const action = shortcut.action;
      switch (action.type) {
        case 'copy-active-hex':
          copyText(activeColor, 'Active HEX');
          break;
        case 'save-active-color':
          saveColor(activeColor);
          break;
        case 'open-picker':
          openColorPicker(activeColor, setActiveColor, 'Choose Active Color');
          break;
        case 'open-mixer':
          openColorMixer();
          break;
        case 'random-color': {
          const next = hslToHex({
            h: Math.floor(Math.random() * 360),
            s: 52 + Math.floor(Math.random() * 34),
            l: 42 + Math.floor(Math.random() * 24),
          });
          setActiveColor(next);
          showToast(`Active color set to ${next}`, 'default');
          break;
        }
        case 'toggle-theme': {
          const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
          setTheme(nextTheme);
          showToast(`Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} Mode`, 'default');
          break;
        }
        case 'hue-step': {
          const hsl = hexToHsl(activeColor);
          const next = hslToHex({ ...hsl, h: normalizeHue(hsl.h + action.delta) });
          setActiveColor(next);
          break;
        }
        case 'lightness-step': {
          const hsl = hexToHsl(activeColor);
          const next = hslToHex({ ...hsl, l: clamp(hsl.l + action.delta, 6, 94) });
          setActiveColor(next);
          break;
        }
        case 'navigate':
          setActivePage(action.page);
          if (action.scrollToShortcuts) {
            setTimeout(() => {
              document
                .getElementById('keyboard-controls-section')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 60);
          }
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeColor,
    confirmDialog,
    copyText,
    mixerOpen,
    openColorMixer,
    openColorPicker,
    pickerRequest,
    saveColor,
    setActiveColor,
    setActivePage,
    setTheme,
    settings.theme,
    showToast,
  ]);

  const renderPage = () => {
    switch (activePage) {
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
      case 'color-of-the-day':
        return <ColorOfTheDayPage />;
      case 'quick-create':
        return <QuickCreatePage />;
      case 'palette-maker':
        return <PaletteMakerPage />;
      case 'image-extractor':
        return <ImageExtractorPage />;
      case 'gradient-generator':
        return <GradientGeneratorPage />;
      case 'contrast':
        return <ContrastCheckerPage />;
      case 'gamut-inspector':
        return <GamutInspectorPage />;
      case 'design-preview':
        return <DesignPreviewPage />;
      case 'css-generator':
        return <CssGeneratorPage />;
      case 'saved':
        return <SavedPalettesPage />;
      case 'settings':
        return <SettingsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'prizm-ai':
        return <PrizmAiPage />;
      default:
        return <ColorExplorerPage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--background)] text-[var(--text)]">
      <Sidebar />
      <main className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8">{renderPage()}</main>
      <ColorPickerModal />
      <ColorMixerModal />
      <ConfirmModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <PrizmProvider>
      <PrizmShell />
    </PrizmProvider>
  );
}
