export interface ShortcutItem {
  id: string;
  category: string;
  keys: string;
  description: string;
}

export type KeyboardAction =
  | { action: 'CLOSE_OVERLAY' }
  | { action: 'NAVIGATE'; pageId: string }
  | { action: 'OPEN_SHORTCUTS' }
  | { action: 'COPY_HEX' }
  | { action: 'SAVE_COLOR' }
  | { action: 'OPEN_PICKER' }
  | { action: 'OPEN_MIXER' }
  | { action: 'RANDOM_COLOR' }
  | { action: 'TOGGLE_THEME' }
  | { action: 'HUE_DOWN' }
  | { action: 'HUE_UP' }
  | { action: 'LIGHTNESS_DOWN' }
  | { action: 'LIGHTNESS_UP' }
  | null;

export const NAV_SHORTCUT_PAGES: Record<string, string> = {
  '1': 'home',
  '2': 'explorer',
  '3': 'harmony',
  '4': 'pairing',
  '5': 'catalog',
  '6': 'quick-create',
  '7': 'palette-maker',
  '8': 'gradient-generator',
  '9': 'contrast',
};

export const KEYBOARD_SHORTCUTS: ShortcutItem[] = [
  { id: 'nav-1-9', category: 'Workspace Navigation', keys: '1 – 9', description: 'Jump directly across primary workspace & creation views (Home through Contrast Checker)' },
  { id: 'nav-settings', category: 'Workspace Navigation', keys: ',', description: 'Open Settings & Keyboard Controls directory' },
  { id: 'nav-help', category: 'Workspace Navigation', keys: '?', description: 'Toggle Keyboard Controls quick-reference modal' },

  { id: 'action-copy', category: 'Color Actions', keys: 'C', description: 'Copy active color uppercase HEX code to clipboard' },
  { id: 'action-save', category: 'Color Actions', keys: 'S', description: 'Save active color to account library (prompts sign-in if guest)' },
  { id: 'action-picker', category: 'Color Actions', keys: 'P', description: 'Open custom Color Picker modal' },
  { id: 'action-mixer', category: 'Color Actions', keys: 'M', description: 'Launch full-screen Color Mixer panel' },
  { id: 'action-random', category: 'Color Actions', keys: 'R', description: 'Generate a fresh balanced random active color' },

  { id: 'tune-hue-down', category: 'Color Tuning', keys: '[', description: 'Shift active color hue -5° around color wheel' },
  { id: 'tune-hue-up', category: 'Color Tuning', keys: ']', description: 'Shift active color hue +5° around color wheel' },
  { id: 'tune-light-down', category: 'Color Tuning', keys: '-', description: 'Decrease active color lightness by -4%' },
  { id: 'tune-light-up', category: 'Color Tuning', keys: '=', description: 'Increase active color lightness by +4%' },

  { id: 'dialog-theme', category: 'Dialogs & Controls', keys: 'T', description: 'Toggle Dark / Light application theme' },
  { id: 'dialog-esc', category: 'Dialogs & Controls', keys: 'Esc', description: 'Close active modal, color picker, mixer, or mobile drawer' },
  { id: 'dialog-slider-arrows', category: 'Dialogs & Controls', keys: '← / →', description: 'Fine-adjust focused custom slider tracks step by step' },

  { id: 'pro-tools', category: 'Photo Editor Pro', keys: 'V / C / W / I', description: 'Move, crop and straighten, white balance picker, pick a color into Prizm' },
  { id: 'pro-undo', category: 'Photo Editor Pro', keys: 'Ctrl+Z / Ctrl+Shift+Z', description: 'Undo and redo (Ctrl+Y also redoes)' },
  { id: 'pro-compare', category: 'Photo Editor Pro', keys: 'Space or \\ (hold) / Y', description: 'Show the original while held, or split before and after' },
  { id: 'pro-clip', category: 'Photo Editor Pro', keys: 'J', description: 'Clipping warnings: lost highlights red, lost shadows blue' },
  { id: 'pro-zoom', category: 'Photo Editor Pro', keys: 'Z / Ctrl+0 / Ctrl+1', description: 'Toggle zoom, fit the photo, or view it at 100%' },
  { id: 'pro-crop', category: 'Photo Editor Pro', keys: 'Ctrl+[ / Ctrl+] / Enter / Esc', description: 'Rotate left or right; apply or cancel a crop' },
  { id: 'pro-auto', category: 'Photo Editor Pro', keys: 'Ctrl+Shift+L / Ctrl+Shift+E', description: 'Auto light; export' },
];

export function isEditableTarget(target: any): boolean {
  if (!target) return false;
  const tag = String(target.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (Boolean(target.isContentEditable)) return true;
  return false;
}

export function resolveKeyboardShortcut(event: any, isModalOpen: boolean = false): KeyboardAction {
  if (!event) return null;
  const key = event.key;
  if (!key) return null;

  if (key === 'Escape') {
    return { action: 'CLOSE_OVERLAY' };
  }

  if (isModalOpen) return null;
  if (event.ctrlKey || event.altKey || event.metaKey) return null;
  if (isEditableTarget(event.target)) return null;
  // Photo Editor Pro has its own keys while focus is inside it (only ? and Esc stay global).
  if (key !== '?' && typeof event.target?.closest === 'function' && event.target.closest('[data-photo-pro]')) return null;

  if (NAV_SHORTCUT_PAGES[key]) {
    return { action: 'NAVIGATE', pageId: NAV_SHORTCUT_PAGES[key] };
  }

  if (key === ',') {
    return { action: 'NAVIGATE', pageId: 'settings' };
  }

  if (key === '?' || (key === '/' && event.shiftKey)) {
    return { action: 'OPEN_SHORTCUTS' };
  }

  const lower = key.toLowerCase();
  switch (lower) {
    case 'c':
      return { action: 'COPY_HEX' };
    case 's':
      return { action: 'SAVE_COLOR' };
    case 'p':
      return { action: 'OPEN_PICKER' };
    case 'm':
      return { action: 'OPEN_MIXER' };
    case 'r':
      return { action: 'RANDOM_COLOR' };
    case 't':
      return { action: 'TOGGLE_THEME' };
    default:
      break;
  }

  if (key === '[') return { action: 'HUE_DOWN' };
  if (key === ']') return { action: 'HUE_UP' };
  if (key === '-' || key === '_') return { action: 'LIGHTNESS_DOWN' };
  if (key === '=' || key === '+') return { action: 'LIGHTNESS_UP' };

  return null;
}
