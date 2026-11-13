import type { PrizmPage } from '../types/prizm';

export type ShortcutCategory = 'Color Actions' | 'Color Tuning' | 'Workspace Navigation' | 'Dialogs & Controls';

export type ShortcutAction =
  | { type: 'copy-active-hex' }
  | { type: 'save-active-color' }
  | { type: 'open-picker' }
  | { type: 'open-mixer' }
  | { type: 'random-color' }
  | { type: 'toggle-theme' }
  | { type: 'hue-step'; delta: number }
  | { type: 'lightness-step'; delta: number }
  | { type: 'navigate'; page: PrizmPage; scrollToShortcuts?: boolean };

export interface KeyboardShortcutDef {
  id: string;
  keys: string[];
  category: ShortcutCategory;
  label: string;
  description: string;
  action?: ShortcutAction;
}

export const KEYBOARD_SHORTCUTS: KeyboardShortcutDef[] = [
  {
    id: 'copy-hex',
    keys: ['C'],
    category: 'Color Actions',
    label: 'Copy Active HEX',
    description: 'Copy the current active color HEX code to your clipboard',
    action: { type: 'copy-active-hex' },
  },
  {
    id: 'save-color',
    keys: ['S'],
    category: 'Color Actions',
    label: 'Save Active Color',
    description: 'Save the current active color to your Saved Colors library',
    action: { type: 'save-active-color' },
  },
  {
    id: 'open-picker',
    keys: ['P'],
    category: 'Color Actions',
    label: 'Open Color Picker',
    description: 'Launch the interactive Prizm Color Picker modal for the active color',
    action: { type: 'open-picker' },
  },
  {
    id: 'open-mixer',
    keys: ['M'],
    category: 'Color Actions',
    label: 'Open Color Mixer',
    description: 'Launch the full-screen Color Mixer studio',
    action: { type: 'open-mixer' },
  },
  {
    id: 'random-color',
    keys: ['R'],
    category: 'Color Actions',
    label: 'Randomize Active Color',
    description: 'Sample a fresh vibrant color as your active studio color',
    action: { type: 'random-color' },
  },
  {
    id: 'toggle-theme',
    keys: ['T'],
    category: 'Color Actions',
    label: 'Toggle Dark / Light Mode',
    description: 'Switch Prizm surfaces between Dark and Light appearance themes',
    action: { type: 'toggle-theme' },
  },
  {
    id: 'hue-down',
    keys: ['['],
    category: 'Color Tuning',
    label: 'Decrease Hue (-5°)',
    description: 'Rotate the active color hue 5 degrees counter-clockwise',
    action: { type: 'hue-step', delta: -5 },
  },
  {
    id: 'hue-up',
    keys: [']'],
    category: 'Color Tuning',
    label: 'Increase Hue (+5°)',
    description: 'Rotate the active color hue 5 degrees clockwise',
    action: { type: 'hue-step', delta: 5 },
  },
  {
    id: 'lightness-down',
    keys: ['-'],
    category: 'Color Tuning',
    label: 'Darken Color (-4% L)',
    description: 'Lower active color HSL lightness by 4 percentage points',
    action: { type: 'lightness-step', delta: -4 },
  },
  {
    id: 'lightness-up',
    keys: ['='],
    category: 'Color Tuning',
    label: 'Lighten Color (+4% L)',
    description: 'Raise active color HSL lightness by 4 percentage points',
    action: { type: 'lightness-step', delta: 4 },
  },
  {
    id: 'nav-home',
    keys: ['1'],
    category: 'Workspace Navigation',
    label: 'Go to Home',
    description: 'Open the Prizm overview dashboard',
    action: { type: 'navigate', page: 'home' },
  },
  {
    id: 'nav-explorer',
    keys: ['2'],
    category: 'Workspace Navigation',
    label: 'Go to Color Explorer',
    description: 'Open the primary Color Explorer workspace',
    action: { type: 'navigate', page: 'explorer' },
  },
  {
    id: 'nav-harmony',
    keys: ['3'],
    category: 'Workspace Navigation',
    label: 'Go to Color Harmony',
    description: 'Open the Color Harmony wheel and scheme explorer',
    action: { type: 'navigate', page: 'harmony' },
  },
  {
    id: 'nav-pairing',
    keys: ['4'],
    category: 'Workspace Navigation',
    label: 'Go to Color Pairing',
    description: 'Open real-time foreground/background contrast pairing',
    action: { type: 'navigate', page: 'pairing' },
  },
  {
    id: 'nav-palette',
    keys: ['5'],
    category: 'Workspace Navigation',
    label: 'Go to Palette Maker',
    description: 'Open the 5-color Palette Maker and accessibility grader',
    action: { type: 'navigate', page: 'palette-maker' },
  },
  {
    id: 'nav-gradient',
    keys: ['6'],
    category: 'Workspace Navigation',
    label: 'Go to Gradient Generator',
    description: 'Open the linear & radial Gradient Generator with PNG export',
    action: { type: 'navigate', page: 'gradient-generator' },
  },
  {
    id: 'nav-contrast',
    keys: ['7'],
    category: 'Workspace Navigation',
    label: 'Go to Contrast Checker',
    description: 'Open the dedicated WCAG AA/AAA Contrast Checker',
    action: { type: 'navigate', page: 'contrast' },
  },
  {
    id: 'nav-saved',
    keys: ['8'],
    category: 'Workspace Navigation',
    label: 'Go to Saved Palettes',
    description: 'Open your saved colors and saved palettes library',
    action: { type: 'navigate', page: 'saved' },
  },
  {
    id: 'nav-ai',
    keys: ['9'],
    category: 'Workspace Navigation',
    label: 'Go to Prizm AI',
    description: 'Open the Gemini Color Assistant and AI palette studio',
    action: { type: 'navigate', page: 'prizm-ai' },
  },
  {
    id: 'nav-settings',
    keys: [','],
    category: 'Workspace Navigation',
    label: 'Go to Settings',
    description: 'Open Prizm appearance, accent, storage, and shortcut settings',
    action: { type: 'navigate', page: 'settings' },
  },
  {
    id: 'nav-shortcuts',
    keys: ['?'],
    category: 'Workspace Navigation',
    label: 'View Keyboard Controls',
    description: 'Jump directly to the Keyboard Controls reference inside Settings',
    action: { type: 'navigate', page: 'settings', scrollToShortcuts: true },
  },
  {
    id: 'esc-close',
    keys: ['Esc'],
    category: 'Dialogs & Controls',
    label: 'Close Active Modal / Menu',
    description: 'Dismiss the open Color Picker, Color Mixer, Confirm dialog, or dropdown',
  },
  {
    id: 'slider-arrows',
    keys: ['←', '→'],
    category: 'Dialogs & Controls',
    label: 'Fine-Tune Focused Slider',
    description: 'Nudge any focused channel, angle, or stop position slider step-by-step',
  },
];

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as {
    tagName?: string;
    type?: string;
    isContentEditable?: boolean;
  };
  const tag = (el.tagName || '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const inputType = (el.type || 'text').toLowerCase();
    return inputType !== 'button' && inputType !== 'submit' && inputType !== 'reset' && inputType !== 'checkbox' && inputType !== 'radio';
  }
  return Boolean(el.isContentEditable);
}

export function resolveKeyboardShortcut(input: {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  hasOpenModal?: boolean;
  isEditable?: boolean;
}): KeyboardShortcutDef | null {
  if (input.ctrlKey || input.metaKey || input.altKey) return null;
  if (input.isEditable || input.hasOpenModal) return null;

  const normalized = input.key.length === 1 ? input.key.toUpperCase() : input.key;
  for (const def of KEYBOARD_SHORTCUTS) {
    if (!def.action) continue;
    if (def.keys.some((k) => k.toUpperCase() === normalized)) {
      return def;
    }
  }
  return null;
}
