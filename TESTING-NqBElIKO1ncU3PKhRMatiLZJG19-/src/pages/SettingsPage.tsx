import React from 'react';
import { Keyboard, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { ACCENT_PRESETS, usePrizm } from '../context/PrizmContext';
import { KEYBOARD_SHORTCUTS, type ShortcutCategory } from '../utils/keyboardShortcuts';

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  'Color Actions',
  'Color Tuning',
  'Workspace Navigation',
  'Dialogs & Controls',
];

export const SettingsPage: React.FC = () => {
  const {
    settings,
    setTheme,
    setAccent,
    resetSettings,
    savedColors,
    savedPalettes,
    clearSavedColors,
    clearSavedPalettes,
    requestConfirm,
  } = usePrizm();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text)]">Settings</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Customize Prizm appearance, accent color, and local storage data
        </p>
      </div>

      {/* Theme Mode */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text)]">
            Appearance Theme
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Switch seamlessly between Prizm Dark and Light surfaces
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              settings.theme === 'dark'
                ? 'bg-[var(--panel)] border-[var(--accent)]'
                : 'bg-[var(--panel)] border-[var(--border)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-[#0B0F19] border border-[#283244] flex items-center justify-center text-[#E5E7EB]">
              <Moon size={18} />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">Dark Mode</div>
              <div className="text-xs text-[var(--text-secondary)]">Deep slate studio canvas</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              settings.theme === 'light'
                ? 'bg-[var(--panel)] border-[var(--accent)]'
                : 'bg-[var(--panel)] border-[var(--border)] hover:border-[var(--text-secondary)]'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-[#F4F6FA] border border-[#D5DCE8] flex items-center justify-center text-[#0F172A]">
              <Sun size={18} />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">Light Mode</div>
              <div className="text-xs text-[var(--text-secondary)]">High-key daylight studio</div>
            </div>
          </button>
        </div>
      </section>

      {/* Accent Presets */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text)]">
            Accent Color Preset
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Updates active navigation highlights, sliders, primary buttons, and focus states
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACCENT_PRESETS.map((preset) => {
            const active = settings.accent === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setAccent(preset.id)}
                className={`p-3.5 rounded-xl border flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--panel)] border-[var(--accent)]'
                    : 'bg-[var(--panel)] border-[var(--border)] hover:border-[var(--text-secondary)]'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-lg shrink-0 border border-black/15"
                  style={{ backgroundColor: preset.hex }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text)] truncate">
                    {preset.label}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {preset.hex}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Data & Reset Controls */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text)]">
            Storage &amp; Reset
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Destructive actions require confirmation via Prizm dialog
          </p>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">Clear Saved Colors</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Currently storing {savedColors.length} colors locally
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Clear all saved colors?',
                  message: 'This will remove every individual color saved in local storage.',
                  confirmLabel: 'Clear',
                  destructive: true,
                  onConfirm: clearSavedColors,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--danger)' }}
            >
              <Trash2 size={13} />
              <span>Clear Colors</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">Clear Saved Palettes</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Currently storing {savedPalettes.length} palettes locally
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Clear all saved palettes?',
                  message: 'This will remove all saved palettes from your device storage.',
                  confirmLabel: 'Clear',
                  destructive: true,
                  onConfirm: clearSavedPalettes,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--danger)' }}
            >
              <Trash2 size={13} />
              <span>Clear Palettes</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">Reset Settings</div>
              <div className="text-xs text-[var(--text-secondary)]">
                Restore default dark theme and Amethyst Purple accent
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Reset Prizm settings?',
                  message: 'Theme and accent preferences will return to their initial defaults.',
                  confirmLabel: 'Reset',
                  destructive: false,
                  onConfirm: resetSettings,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Reset Settings</span>
            </button>
          </div>
        </div>
      </section>

      {/* Keyboard Controls Reference */}
      <section
        id="keyboard-controls-section"
        aria-labelledby="keyboard-controls-heading"
        className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Keyboard size={18} />
          </div>
          <div>
            <h2
              id="keyboard-controls-heading"
              className="font-display text-base font-semibold text-[var(--text)]"
            >
              Keyboard Controls
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete directory of Prizm shortcuts (automatically paused while typing in inputs or when modals are open)
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {SHORTCUT_CATEGORIES.map((category) => {
            const items = KEYBOARD_SHORTCUTS.filter((s) => s.category === category);
            return (
              <div key={category} className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {category}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {items.map((shortcut) => (
                    <div
                      key={shortcut.id}
                      className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text)]">
                          {shortcut.label}
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                          {shortcut.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {shortcut.keys.map((k) => (
                          <kbd
                            key={k}
                            className="inline-flex items-center justify-center min-w-[26px] h-7 px-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] font-mono text-xs font-semibold text-[var(--text)]"
                          >
                            {k}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
