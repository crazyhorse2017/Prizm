import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  signInWithGooglePopup,
  signOutFirebase,
} from '../lib/firebase';
import type {
  AccentPresetId,
  ConfirmDialogOptions,
  PrizmPage,
  PrizmSettings,
  ProfilePost,
  SavedColorItem,
  SavedPaletteItem,
  ThemeMode,
  ToastMessage,
  UserProfile,
} from '../types/prizm';
import { describeColor, getRecommendedTextColor, normalizeHex } from '../utils/colorMath';
import { classifyColorOklch } from '../utils/colorClassification';
import {
  encodePrizmShareUrl,
  parsePrizmShareUrl,
  type ShareableGradientState,
  type ShareablePrizmState,
} from '../utils/shareUrl';

export const ACCENT_PRESETS: Array<{ id: AccentPresetId; label: string; hex: string }> = [
  { id: 'purple', label: 'Amethyst Purple', hex: '#8B75C9' },
  { id: 'coral', label: 'Coral Ember', hex: '#E58B72' },
  { id: 'green', label: 'Verdigris Green', hex: '#65BFA5' },
  { id: 'blue', label: 'Cerulean Blue', hex: '#75A9D6' },
  { id: 'gold', label: 'Ochre Gold', hex: '#D6A85F' },
];

export const QUICK_PRESET_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Red', hex: '#EF4444' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Yellow', hex: '#EAB308' },
  { name: 'Green', hex: '#22C55E' },
  { name: 'Cyan', hex: '#16A8D9' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'Purple', hex: '#8B75C9' },
  { name: 'Pink', hex: '#EC4899' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Black', hex: '#000000' },
];

const DEFAULT_SETTINGS: PrizmSettings = {
  theme: 'dark',
  accent: 'purple',
};

const DEFAULT_SAVED_PALETTES: SavedPaletteItem[] = [
  {
    id: 'pal-seed-1',
    name: 'Refraction Spectrum',
    colors: ['#0B0F19', '#8B75C9', '#75A9D6', '#65BFA5', '#E5E7EB'],
    harmony: 'Analogous',
    createdAt: 1730000000000,
  },
  {
    id: 'pal-seed-2',
    name: 'Warm Mineral Studio',
    colors: ['#181F2E', '#E58B72', '#D6A85F', '#65BFA5', '#F4F6FA'],
    harmony: 'Split-Complementary',
    createdAt: 1730000100000,
  },
];

const DEFAULT_SAVED_COLORS: SavedColorItem[] = [
  { id: 'col-seed-1', hex: '#8B75C9', name: 'Amethyst Prism', family: 'Purple', createdAt: 1730000000000 },
  { id: 'col-seed-2', hex: '#16A8D9', name: 'Cyan Sky', family: 'Cyan', createdAt: 1730000050000 },
  { id: 'col-seed-3', hex: '#E58B72', name: 'Coral Ember', family: 'Orange', createdAt: 1730000100000 },
  { id: 'col-seed-4', hex: '#65BFA5', name: 'Verdigris Mint', family: 'Green', createdAt: 1730000150000 },
];

const DEFAULT_PROFILE: UserProfile = {
  signedIn: false,
  username: 'spectrum_explorer',
  displayName: 'Studio Explorer',
  email: '',
  phone: '',
  authProvider: 'email',
  emailVerified: false,
  smsVerified: false,
  bio: 'Exploring optical color mathematics, perceptual palettes, and accessible interfaces.',
  avatarUrl: '',
  socials: {
    instagram: '',
    dribbble: '',
    twitter: '',
    website: '',
  },
  friends: ['chromatic_lab', 'mira_optics'],
};

const DEFAULT_POSTS: ProfilePost[] = [
  {
    id: 'post-seed-1',
    authorUsername: 'chromatic_lab',
    authorName: 'Chromatic Lab',
    authorAvatar: '',
    title: 'Twilight Refraction Study',
    caption: 'Balanced OKLCH lightness progression for dark-mode editorial dashboards.',
    type: 'palette',
    colors: ['#0B0F19', '#2E3A59', '#8B75C9', '#75A9D6', '#E5E7EB'],
    createdAt: 1730100000000,
    likes: 18,
  },
  {
    id: 'post-seed-2',
    authorUsername: 'mira_optics',
    authorName: 'Mira Optics',
    authorAvatar: '',
    title: 'Cyan Sky Reference',
    caption: 'Demonstrates clean hexadecimal channel balance: R=22, G=168, B=217.',
    type: 'color',
    colors: ['#16A8D9'],
    createdAt: 1730200000000,
    likes: 12,
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface ColorPickerRequest {
  initialColor: string;
  title?: string;
  onApply: (hex: string) => void;
}

interface PrizmContextValue {
  activePage: PrizmPage;
  setActivePage: (page: PrizmPage) => void;
  activeColor: string;
  setActiveColor: (hex: string) => void;
  activePalette: string[];
  setActivePalette: (colors: string[]) => void;
  settings: PrizmSettings;
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: AccentPresetId) => void;
  resetSettings: () => void;
  savedColors: SavedColorItem[];
  saveColor: (hex: string, name?: string) => void;
  deleteSavedColor: (id: string) => void;
  clearSavedColors: () => void;
  savedPalettes: SavedPaletteItem[];
  savePalette: (name: string, colors: string[], harmony?: string) => void;
  updatePalette: (id: string, name: string, colors: string[]) => void;
  deleteSavedPalette: (id: string) => void;
  clearSavedPalettes: () => void;
  toasts: ToastMessage[];
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  copyText: (value: string, label?: string) => void;
  confirmDialog: ConfirmDialogOptions | null;
  requestConfirm: (options: ConfirmDialogOptions) => void;
  closeConfirm: () => void;
  pickerRequest: ColorPickerRequest | null;
  openColorPicker: (initialColor: string, onApply: (hex: string) => void, title?: string) => void;
  closeColorPicker: () => void;
  mixerOpen: boolean;
  mixerInitialColors: string[] | null;
  openColorMixer: (initialColors?: string[]) => void;
  closeColorMixer: () => void;
  openInExplorer: (hex: string) => void;
  openPaletteInPage: (colors: string[], page: PrizmPage) => void;
  contrastInitialPair: { fg: string; bg: string } | null;
  openPairInContrast: (fg: string, bg: string) => void;
  sharedGradient: ShareableGradientState | null;
  setSharedGradient: (grad: ShareableGradientState | null) => void;
  openColorsInGradient: (colors: string[]) => void;
  copyShareLink: (overrides?: Partial<ShareablePrizmState>) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  posts: ProfilePost[];
  addPost: (post: Omit<ProfilePost, 'id' | 'createdAt' | 'likes'>) => void;
  likePost: (id: string) => void;
  firebaseUser: User | null;
  firebaseReady: boolean;
  firebaseConfigured: boolean;
  loginWithGoogle: () => Promise<void>;
  logoutFirebase: () => Promise<void>;
}

const PrizmContext = createContext<PrizmContextValue | null>(null);

export const PrizmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialShared = typeof window !== 'undefined' ? parsePrizmShareUrl(window.location.search) : {};
  const [activePage, setActivePage] = useState<PrizmPage>(initialShared.page ?? 'home');
  const [activeColor, setActiveColorState] = useState<string>(() =>
    normalizeHex(initialShared.color ?? readStorage<string>('prizm_active_color', '#8B75C9'))
  );
  const [activePalette, setActivePaletteState] = useState<string[]>(() =>
    initialShared.palette ??
    readStorage<string[]>('prizm_active_palette', [
      '#0B0F19',
      '#8B75C9',
      '#75A9D6',
      '#65BFA5',
      '#E5E7EB',
    ])
  );
  const [sharedGradient, setSharedGradient] = useState<ShareableGradientState | null>(
    initialShared.gradient ?? null
  );
  const [contrastInitialPair, setContrastInitialPair] = useState<{ fg: string; bg: string } | null>(null);
  const [settings, setSettings] = useState<PrizmSettings>(() =>
    readStorage<PrizmSettings>('prizm_settings', DEFAULT_SETTINGS)
  );
  const [savedColors, setSavedColors] = useState<SavedColorItem[]>(() => {
    const raw = readStorage<SavedColorItem[]>('prizm_saved_colors', DEFAULT_SAVED_COLORS);
    return raw.map((item) => ({
      ...item,
      hex: normalizeHex(item.hex),
      tags: item.tags && item.tags.length > 0 ? item.tags : classifyColorOklch(item.hex).tags,
    }));
  });
  const [savedPalettes, setSavedPalettes] = useState<SavedPaletteItem[]>(() =>
    readStorage<SavedPaletteItem[]>('prizm_saved_palettes', DEFAULT_SAVED_PALETTES)
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>('prizm_profile', DEFAULT_PROFILE)
  );
  const [posts, setPosts] = useState<ProfilePost[]>(() =>
    readStorage<ProfilePost[]>('prizm_posts', DEFAULT_POSTS)
  );

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseReady, setFirebaseReady] = useState<boolean>(!isFirebaseConfigured);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const [pickerRequest, setPickerRequest] = useState<ColorPickerRequest | null>(null);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [mixerInitialColors, setMixerInitialColors] = useState<string[] | null>(null);

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  // Auth listener when Firebase is configured
  useEffect(() => {
    if (!auth) {
      setFirebaseReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setFirebaseReady(true);
      if (user) {
        setProfile((prev) => {
          const next: UserProfile = {
            ...prev,
            signedIn: true,
            displayName: user.displayName || prev.displayName,
            email: user.email || prev.email,
            avatarUrl: prev.avatarUrl || user.photoURL || '',
            authProvider: 'google',
            emailVerified: user.emailVerified,
          };
          writeStorage('prizm_profile', next);
          return next;
        });
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time listeners (only attached once auth is ready & user signed in)
  useEffect(() => {
    if (!db || !firebaseReady || !firebaseUser) return;

    const colorsPath = `users/${firebaseUser.uid}/savedColors`;
    const unsubColors = onSnapshot(
      collection(db, colorsPath),
      (snapshot) => {
        if (!snapshot.empty) {
          const items: SavedColorItem[] = snapshot.docs.map((d) => {
            const data = d.data();
            const hex = normalizeHex(String(data.hex || '#8B75C9'));
            const storedTags = Array.isArray(data.tags) ? data.tags.map((t) => String(t)) : [];
            return {
              id: d.id,
              hex,
              name: String(data.name || ''),
              family: String(data.family || ''),
              tags: storedTags.length > 0 ? storedTags : classifyColorOklch(hex).tags,
              createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
            };
          });
          setSavedColors(items);
          writeStorage('prizm_saved_colors', items);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, colorsPath)
    );

    const palettesPath = `users/${firebaseUser.uid}/savedPalettes`;
    const unsubPalettes = onSnapshot(
      collection(db, palettesPath),
      (snapshot) => {
        if (!snapshot.empty) {
          const items: SavedPaletteItem[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || 'Untitled Palette'),
              colors: Array.isArray(data.colors) ? data.colors.map((c) => normalizeHex(String(c))) : [],
              harmony: data.harmony ? String(data.harmony) : undefined,
              createdAt: data.createdAt?.toMillis?.() ?? Date.now(),
            };
          });
          setSavedPalettes(items);
          writeStorage('prizm_saved_palettes', items);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, palettesPath)
    );

    return () => {
      unsubColors();
      unsubPalettes();
    };
  }, [firebaseReady, firebaseUser]);

  // Sync theme & accent CSS variables on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const preset = ACCENT_PRESETS.find((a) => a.id === settings.accent) ?? ACCENT_PRESETS[0];
    root.style.setProperty('--accent', preset.hex);
    root.style.setProperty('--accent-contrast', getRecommendedTextColor(preset.hex));
    writeStorage('prizm_settings', settings);
  }, [settings]);

  const setActiveColor = useCallback((hex: string) => {
    const norm = normalizeHex(hex);
    setActiveColorState(norm);
    writeStorage('prizm_active_color', norm);
  }, []);

  const setActivePalette = useCallback((colors: string[]) => {
    const normalized = colors.map((c) => normalizeHex(c));
    setActivePaletteState(normalized);
    writeStorage('prizm_active_palette', normalized);
  }, []);

  const copyText = useCallback(
    (value: string, label?: string) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).catch(() => {});
      } else {
        const el = document.createElement('textarea');
        el.value = value;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        try {
          document.execCommand('copy');
        } catch {
          // ignore
        }
        document.body.removeChild(el);
      }
      showToast(label ? `${label} copied` : `Copied ${value}`, 'success');
    },
    [showToast]
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const setAccent = useCallback((accent: AccentPresetId) => {
    setSettings((prev) => ({ ...prev, accent }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    showToast('Settings reset to defaults', 'success');
  }, [showToast]);

  const saveColor = useCallback(
    (hex: string, name?: string) => {
      const norm = normalizeHex(hex);
      const desc = describeColor(norm);
      const classification = classifyColorOklch(norm);
      const itemId = `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const colorName = (name?.trim() || desc.adjective).slice(0, 80);

      setSavedColors((prev) => {
        if (prev.some((c) => c.hex === norm)) {
          showToast(`${norm} is already in Saved Colors`, 'warning');
          return prev;
        }
        const next: SavedColorItem[] = [
          {
            id: itemId,
            hex: norm,
            name: colorName,
            family: desc.family,
            tags: classification.tags,
            createdAt: Date.now(),
          },
          ...prev,
        ];
        writeStorage('prizm_saved_colors', next);
        showToast(`Saved ${norm} · ${classification.tags.slice(0, 3).join(', ')}`, 'success');
        return next;
      });

      if (db && firebaseUser) {
        const path = `users/${firebaseUser.uid}/savedColors/${itemId}`;
        setDoc(doc(db, path), {
          ownerId: firebaseUser.uid,
          hex: norm,
          name: colorName,
          family: desc.family,
          tags: classification.tags,
          createdAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, path));
      }
    },
    [showToast, firebaseUser]
  );

  const deleteSavedColor = useCallback(
    (id: string) => {
      setSavedColors((prev) => {
        const next = prev.filter((c) => c.id !== id);
        writeStorage('prizm_saved_colors', next);
        return next;
      });
      if (db && firebaseUser) {
        const path = `users/${firebaseUser.uid}/savedColors/${id}`;
        deleteDoc(doc(db, path)).catch((err) => handleFirestoreError(err, OperationType.DELETE, path));
      }
      showToast('Color removed', 'default');
    },
    [showToast, firebaseUser]
  );

  const clearSavedColors = useCallback(() => {
    setSavedColors([]);
    writeStorage('prizm_saved_colors', []);
    showToast('All saved colors cleared', 'success');
  }, [showToast]);

  const savePalette = useCallback(
    (name: string, colors: string[], harmony?: string) => {
      const cleaned = colors.map((c) => normalizeHex(c)).slice(0, 5);
      const itemId = `pal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safeName = (name.trim() || 'Untitled Palette').slice(0, 80);
      const item: SavedPaletteItem = {
        id: itemId,
        name: safeName,
        colors: cleaned,
        harmony,
        createdAt: Date.now(),
      };
      setSavedPalettes((prev) => {
        const next = [item, ...prev];
        writeStorage('prizm_saved_palettes', next);
        return next;
      });
      if (db && firebaseUser) {
        const path = `users/${firebaseUser.uid}/savedPalettes/${itemId}`;
        setDoc(doc(db, path), {
          ownerId: firebaseUser.uid,
          name: safeName,
          colors: cleaned,
          ...(harmony ? { harmony: harmony.slice(0, 40) } : {}),
          createdAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, path));
      }
      showToast(`Palette "${item.name}" saved`, 'success');
    },
    [showToast, firebaseUser]
  );

  const updatePalette = useCallback(
    (id: string, name: string, colors: string[]) => {
      const cleaned = colors.map((c) => normalizeHex(c)).slice(0, 5);
      const safeName = (name.trim() || 'Untitled Palette').slice(0, 80);
      setSavedPalettes((prev) => {
        const next = prev.map((p) => (p.id === id ? { ...p, name: safeName, colors: cleaned } : p));
        writeStorage('prizm_saved_palettes', next);
        return next;
      });
      if (db && firebaseUser) {
        const path = `users/${firebaseUser.uid}/savedPalettes/${id}`;
        setDoc(
          doc(db, path),
          { name: safeName, colors: cleaned },
          { merge: true }
        ).catch((err) => handleFirestoreError(err, OperationType.UPDATE, path));
      }
      showToast('Palette updated', 'success');
    },
    [showToast, firebaseUser]
  );

  const deleteSavedPalette = useCallback(
    (id: string) => {
      setSavedPalettes((prev) => {
        const next = prev.filter((p) => p.id !== id);
        writeStorage('prizm_saved_palettes', next);
        return next;
      });
      if (db && firebaseUser) {
        const path = `users/${firebaseUser.uid}/savedPalettes/${id}`;
        deleteDoc(doc(db, path)).catch((err) => handleFirestoreError(err, OperationType.DELETE, path));
      }
      showToast('Palette deleted', 'default');
    },
    [showToast, firebaseUser]
  );

  const clearSavedPalettes = useCallback(() => {
    setSavedPalettes([]);
    writeStorage('prizm_saved_palettes', []);
    showToast('All saved palettes cleared', 'success');
  }, [showToast]);

  const requestConfirm = useCallback((options: ConfirmDialogOptions) => {
    setConfirmDialog(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const openColorPicker = useCallback(
    (initialColor: string, onApply: (hex: string) => void, title?: string) => {
      setPickerRequest({
        initialColor: normalizeHex(initialColor),
        onApply,
        title,
      });
    },
    []
  );

  const closeColorPicker = useCallback(() => {
    setPickerRequest(null);
  }, []);

  const openColorMixer = useCallback((initialColors?: string[]) => {
    setMixerInitialColors(initialColors ? initialColors.map((c) => normalizeHex(c)) : null);
    setMixerOpen(true);
  }, []);

  const closeColorMixer = useCallback(() => {
    setMixerOpen(false);
  }, []);

  const openInExplorer = useCallback(
    (hex: string) => {
      setActiveColor(hex);
      setActivePage('explorer');
    },
    [setActiveColor]
  );

  const openPaletteInPage = useCallback(
    (colors: string[], page: PrizmPage) => {
      setActivePalette(colors);
      setActivePage(page);
    },
    [setActivePalette]
  );

  const openPairInContrast = useCallback((fg: string, bg: string) => {
    setContrastInitialPair({ fg: normalizeHex(fg), bg: normalizeHex(bg) });
    setActivePage('contrast');
  }, []);

  const openColorsInGradient = useCallback((colors: string[]) => {
    const cleaned = (colors.length >= 2 ? colors : ['#8B75C9', '#16A8D9']).slice(0, 6).map((c) => normalizeHex(c));
    setSharedGradient({
      type: 'linear',
      angle: 135,
      stops: cleaned.map((hex, i) => ({
        id: `ext-stop-${Date.now()}-${i}`,
        color: hex,
        position: cleaned.length === 1 ? 0 : Math.round((i / (cleaned.length - 1)) * 100),
      })),
    });
    setActivePage('gradient-generator');
  }, []);

  const copyShareLink = useCallback(
    (overrides?: Partial<ShareablePrizmState>) => {
      const originAndPath = `${window.location.origin}${window.location.pathname}`;
      const shareUrl = encodePrizmShareUrl(originAndPath, {
        page: overrides?.page ?? activePage,
        color: overrides?.color ?? activeColor,
        palette: overrides?.palette ?? activePalette,
        gradient: overrides?.gradient,
      });
      copyText(shareUrl, 'Shareable Prizm URL');
    },
    [activeColor, activePage, activePalette, copyText]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setProfile((prev) => {
        const next = { ...prev, ...patch };
        writeStorage('prizm_profile', next);
        if (db && firebaseUser) {
          const pubPath = `users/${firebaseUser.uid}/public/profile`;
          const safeUsername = next.username.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40) || 'prizm_user';
          setDoc(doc(db, pubPath), {
            uid: firebaseUser.uid,
            username: safeUsername,
            displayName: (next.displayName || 'Studio Explorer').slice(0, 80),
            bio: (next.bio || '').slice(0, 300),
            avatarUrl: next.avatarUrl.startsWith('data:') ? '' : next.avatarUrl.slice(0, 2048),
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.WRITE, pubPath));
        }
        return next;
      });
    },
    [firebaseUser]
  );

  const addPost = useCallback(
    (post: Omit<ProfilePost, 'id' | 'createdAt' | 'likes'>) => {
      const postId = `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextItem: ProfilePost = {
        ...post,
        id: postId,
        createdAt: Date.now(),
        likes: 0,
      };
      setPosts((prev) => {
        const next = [nextItem, ...prev];
        writeStorage('prizm_posts', next);
        return next;
      });
      if (db && firebaseUser) {
        const path = `posts/${postId}`;
        setDoc(doc(db, path), {
          authorId: firebaseUser.uid,
          authorUsername: post.authorUsername.slice(0, 40),
          authorName: post.authorName.slice(0, 80),
          title: post.title.slice(0, 100),
          caption: post.caption.slice(0, 400),
          type: post.type,
          colors: post.colors.slice(0, 5),
          createdAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, path));
      }
      showToast('Published to Prizm Community', 'success');
    },
    [showToast, firebaseUser]
  );

  const likePost = useCallback((id: string) => {
    setPosts((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p));
      writeStorage('prizm_posts', next);
      return next;
    });
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured) {
      showToast('Firebase project not configured yet — signed into local studio session', 'warning');
      updateProfile({ signedIn: true, authProvider: 'google', emailVerified: true });
      return;
    }
    try {
      await signInWithGooglePopup();
      showToast('Signed in with Google', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google Sign-In failed', 'danger');
    }
  }, [showToast, updateProfile]);

  const logoutFirebase = useCallback(async () => {
    if (isFirebaseConfigured) {
      await signOutFirebase();
    }
    updateProfile({ signedIn: false });
    showToast('Signed out', 'default');
  }, [showToast, updateProfile]);

  return (
    <PrizmContext.Provider
      value={{
        activePage,
        setActivePage,
        activeColor,
        setActiveColor,
        activePalette,
        setActivePalette,
        settings,
        setTheme,
        setAccent,
        resetSettings,
        savedColors,
        saveColor,
        deleteSavedColor,
        clearSavedColors,
        savedPalettes,
        savePalette,
        updatePalette,
        deleteSavedPalette,
        clearSavedPalettes,
        toasts,
        showToast,
        copyText,
        confirmDialog,
        requestConfirm,
        closeConfirm,
        pickerRequest,
        openColorPicker,
        closeColorPicker,
        mixerOpen,
        mixerInitialColors,
        openColorMixer,
        closeColorMixer,
        openInExplorer,
        openPaletteInPage,
        contrastInitialPair,
        openPairInContrast,
        sharedGradient,
        setSharedGradient,
        openColorsInGradient,
        copyShareLink,
        profile,
        updateProfile,
        posts,
        addPost,
        likePost,
        firebaseUser,
        firebaseReady,
        firebaseConfigured: isFirebaseConfigured,
        loginWithGoogle,
        logoutFirebase,
      }}
    >
      {children}
    </PrizmContext.Provider>
  );
};

export function usePrizm() {
  const ctx = useContext(PrizmContext);
  if (!ctx) {
    throw new Error('usePrizm must be used within PrizmProvider');
  }
  return ctx;
}
