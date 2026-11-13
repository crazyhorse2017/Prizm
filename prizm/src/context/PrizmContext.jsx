import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../utils/apiClient.js';
import { generateHarmony, hslToRgb, normalizeHex, rgbToHex, rgbToHsl, hexToRgb } from '../utils/colorMath.js';
import { resolveKeyboardShortcut } from '../utils/keyboardShortcuts.js';

const PrizmContext = createContext(null);

const GUEST_STORAGE_KEY = 'prizm_v1_guest_state';

const DEFAULT_GUEST = {
  activeColor: '#8B75C9',
  activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
  theme: 'dark',
  accent: 'gold',
};

function readGuestState() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return DEFAULT_GUEST;
    const parsed = JSON.parse(raw);
    return {
      activeColor: normalizeHex(parsed?.activeColor) || DEFAULT_GUEST.activeColor,
      activePalette:
        Array.isArray(parsed?.activePalette) && parsed.activePalette.length >= 2
          ? parsed.activePalette.map((c) => normalizeHex(c)).filter(Boolean).slice(0, 5)
          : DEFAULT_GUEST.activePalette,
      theme: parsed?.theme === 'light' ? 'light' : 'dark',
      accent: ['purple', 'coral', 'green', 'blue', 'gold'].includes(parsed?.accent)
        ? parsed.accent
        : DEFAULT_GUEST.accent,
    };
  } catch {
    return DEFAULT_GUEST;
  }
}

export function PrizmProvider({ children }) {
  const initialGuest = readGuestState();

  const [currentPage, setCurrentPage] = useState('home');
  const [activeColor, setActiveColorState] = useState(initialGuest.activeColor);
  const [activePalette, setActivePaletteState] = useState(initialGuest.activePalette);
  const [settings, setSettings] = useState({
    theme: initialGuest.theme,
    accent: initialGuest.accent,
  });

  // Backend & Account State
  const [backendStatus, setBackendStatus] = useState({ checked: false, d1Bound: false });
  const [user, setUser] = useState(null);
  const [savedColors, setSavedColors] = useState([]);
  const [savedPalettes, setSavedPalettes] = useState([]);
  const [friends, setFriends] = useState([]);

  // Global UI Modals & Notifications
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [pickerState, setPickerState] = useState(null);
  const [mixerState, setMixerState] = useState({ open: false, initialColors: null });
  const [authModal, setAuthModal] = useState({ open: false, reason: '' });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Persist guest preferences locally
  useEffect(() => {
    try {
      localStorage.setItem(
        GUEST_STORAGE_KEY,
        JSON.stringify({
          activeColor,
          activePalette,
          theme: settings.theme,
          accent: settings.accent,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [activeColor, activePalette, settings]);

  // Apply Dark/Light theme and Accent attribute globally
  useEffect(() => {
    const html = document.documentElement;
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.setAttribute('data-accent', settings.accent);
  }, [settings]);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const h = await apiClient.health();
      setBackendStatus({ checked: true, d1Bound: Boolean(h?.data?.d1Bound) });
      if (h?.data?.d1Bound) {
        const me = await apiClient.getMe();
        if (me.ok && me.data?.authenticated && me.data?.user) {
          setUser(me.data.user);
          setSavedColors(me.data.savedColors || []);
          setSavedPalettes(me.data.savedPalettes || []);
          setFriends(me.data.friends || []);
        } else {
          setUser(null);
          setSavedColors([]);
          setSavedPalettes([]);
          setFriends([]);
        }
      }
    } catch {
      setBackendStatus({ checked: true, d1Bound: false });
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setActiveColor = useCallback((hex) => {
    const norm = normalizeHex(hex);
    if (norm) setActiveColorState(norm);
  }, []);

  const setActivePalette = useCallback((colors) => {
    const clean = (Array.isArray(colors) ? colors : []).map((c) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    if (clean.length >= 2) setActivePaletteState(clean);
  }, []);

  const navigate = useCallback((pageId) => {
    setCurrentPage(pageId);
    setMobileDrawerOpen(false);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, []);

  const openConfirm = useCallback((config) => {
    return new Promise((resolve) => {
      setConfirmState({
        ...config,
        resolve: (accepted) => {
          setConfirmState(null);
          resolve(accepted);
        },
      });
    });
  }, []);

  const openColorPicker = useCallback((initialHex, onApply) => {
    setPickerState({
      initialHex: normalizeHex(initialHex) || activeColor,
      onApply,
    });
  }, [activeColor]);

  const openColorMixer = useCallback((initialColors = null) => {
    setMixerState({ open: true, initialColors });
  }, []);

  const closeColorMixer = useCallback(() => {
    setMixerState({ open: false, initialColors: null });
  }, []);

  const requireAuth = useCallback(
    (reason = 'Sign in or create a free Prizm account to unlock saving and community actions.') => {
      if (user) return true;
      setAuthModal({ open: true, reason });
      return false;
    },
    [user]
  );

  // Account Actions
  const saveColorToAccount = useCallback(
    async (hexInput, customName = '') => {
      const hex = normalizeHex(hexInput || activeColor);
      if (!hex) return false;
      if (!requireAuth('Save individual colors to your personal Prizm library.')) return false;
      const res = await apiClient.saveColor({ hex, name: customName || hex });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save color.', 'error');
        return false;
      }
      setSavedColors(res.data.savedColors || []);
      showToast(`Saved ${hex} to account`, 'success');
      return true;
    },
    [activeColor, requireAuth, showToast]
  );

  const savePaletteToAccount = useCallback(
    async (colorsInput, name = 'Custom Palette') => {
      const clean = (Array.isArray(colorsInput) ? colorsInput : activePalette)
        .map((c) => normalizeHex(c))
        .filter(Boolean)
        .slice(0, 5);
      if (clean.length < 2) {
        showToast('Palettes need at least 2 colors.', 'error');
        return false;
      }
      if (!requireAuth('Save palettes to access, export, and share them anytime.')) return false;
      const res = await apiClient.savePalette({ name, colors: clean });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save palette.', 'error');
        return false;
      }
      setSavedPalettes(res.data.savedPalettes || []);
      showToast(`Saved "${name}" palette`, 'success');
      return true;
    },
    [activePalette, requireAuth, showToast]
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next = prev.theme === 'dark' ? 'light' : 'dark';
      showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} mode`);
      return { ...prev, theme: next };
    });
  }, [showToast]);

  const randomizeActiveColor = useCallback(() => {
    const h = Math.floor(Math.random() * 360);
    const s = 55 + Math.floor(Math.random() * 35);
    const l = 42 + Math.floor(Math.random() * 28);
    const hex = rgbToHex(hslToRgb({ h, s, l }));
    setActiveColorState(hex);
    showToast(`Active color -> ${hex}`);
  }, [showToast]);

  // Global Keyboard Shortcut Listener
  useEffect(() => {
    const isAnyOverlayOpen = Boolean(
      confirmState || pickerState || mixerState.open || authModal.open || shortcutsOpen || mobileDrawerOpen
    );

    const onKeyDown = (e) => {
      const cmd = resolveKeyboardShortcut(e, isAnyOverlayOpen);
      if (!cmd) return;

      switch (cmd.action) {
        case 'CLOSE_OVERLAY':
          if (confirmState) confirmState.resolve(false);
          else if (pickerState) setPickerState(null);
          else if (mixerState.open) closeColorMixer();
          else if (authModal.open) setAuthModal({ open: false, reason: '' });
          else if (shortcutsOpen) setShortcutsOpen(false);
          else if (mobileDrawerOpen) setMobileDrawerOpen(false);
          break;
        case 'NAVIGATE':
          e.preventDefault();
          navigate(cmd.pageId);
          break;
        case 'OPEN_SHORTCUTS':
          e.preventDefault();
          setShortcutsOpen((prev) => !prev);
          break;
        case 'COPY_HEX':
          e.preventDefault();
          navigator.clipboard?.writeText?.(activeColor).catch(() => {});
          showToast(`Copied ${activeColor}`);
          break;
        case 'SAVE_COLOR':
          e.preventDefault();
          saveColorToAccount(activeColor);
          break;
        case 'OPEN_PICKER':
          e.preventDefault();
          openColorPicker(activeColor, (chosen) => setActiveColor(chosen));
          break;
        case 'OPEN_MIXER':
          e.preventDefault();
          openColorMixer();
          break;
        case 'RANDOM_COLOR':
          e.preventDefault();
          randomizeActiveColor();
          break;
        case 'TOGGLE_THEME':
          e.preventDefault();
          toggleTheme();
          break;
        case 'HUE_DOWN':
        case 'HUE_UP': {
          e.preventDefault();
          const hsl = rgbToHsl(hexToRgb(activeColor));
          const nextH = (hsl.h + (cmd.action === 'HUE_UP' ? 5 : -5) + 360) % 360;
          setActiveColorState(rgbToHex(hslToRgb({ ...hsl, h: nextH })));
          break;
        }
        case 'LIGHTNESS_DOWN':
        case 'LIGHTNESS_UP': {
          e.preventDefault();
          const hsl = rgbToHsl(hexToRgb(activeColor));
          const nextL = Math.min(96, Math.max(4, hsl.l + (cmd.action === 'LIGHTNESS_UP' ? 4 : -4)));
          setActiveColorState(rgbToHex(hslToRgb({ ...hsl, l: nextL })));
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmState,
    pickerState,
    mixerState.open,
    authModal.open,
    shortcutsOpen,
    mobileDrawerOpen,
    activeColor,
    navigate,
    showToast,
    saveColorToAccount,
    openColorPicker,
    setActiveColor,
    openColorMixer,
    closeColorMixer,
    randomizeActiveColor,
    toggleTheme,
  ]);

  const applyHarmonyToPalette = useCallback(
    (mode) => {
      const generated = generateHarmony(activeColor, mode);
      const next = generated.length >= 2 ? generated.slice(0, 5) : [activeColor, '#65BFA5'];
      setActivePaletteState(next);
      showToast('Applied harmony swatches to Palette Maker');
    },
    [activeColor, showToast]
  );

  const value = {
    currentPage,
    navigate,
    activeColor,
    setActiveColor,
    activePalette,
    setActivePalette,
    applyHarmonyToPalette,
    settings,
    setSettings,
    toggleTheme,
    randomizeActiveColor,
    backendStatus,
    user,
    setUser,
    savedColors,
    setSavedColors,
    savedPalettes,
    setSavedPalettes,
    friends,
    setFriends,
    refreshSession,
    requireAuth,
    saveColorToAccount,
    savePaletteToAccount,
    toasts,
    showToast,
    dismissToast,
    confirmState,
    openConfirm,
    pickerState,
    setPickerState,
    openColorPicker,
    mixerState,
    openColorMixer,
    closeColorMixer,
    authModal,
    setAuthModal,
    shortcutsOpen,
    setShortcutsOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  };

  return <PrizmContext.Provider value={value}>{children}</PrizmContext.Provider>;
}

export function usePrizm() {
  const ctx = useContext(PrizmContext);
  if (!ctx) throw new Error('usePrizm must be used within PrizmProvider');
  return ctx;
}
