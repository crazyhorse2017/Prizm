import { Keyboard, Moon, RotateCcw, Settings, Sun, Trash2 } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { apiClient } from '../utils/apiClient.js';
import { KEYBOARD_SHORTCUTS } from '../utils/keyboardShortcuts.js';

const ACCENT_PRESETS = [
  { id: 'gold', label: 'Prizm Gold', hex: '#E0AF68' },
  { id: 'purple', label: 'Orchid Purple', hex: '#8B75C9' },
  { id: 'coral', label: 'Coral Spark', hex: '#E58B72' },
  { id: 'green', label: 'Mint Jade', hex: '#65BFA5' },
  { id: 'blue', label: 'Sky Cobalt', hex: '#75A9D6' },
];

export function SettingsPage() {
  const {
    settings,
    setSettings,
    toggleTheme,
    user,
    setSavedColors,
    setSavedPalettes,
    openConfirm,
    setShortcutsOpen,
    showToast,
  } = usePrizm();

  const categories = [...new Set(KEYBOARD_SHORTCUTS.map((s) => s.category))];

  const handleClearSavedColors = async () => {
    if (!user) return;
    const ok = await openConfirm({
      title: 'Clear All Saved Colors?',
      message: 'This permanently deletes every individual color in your cloud library.',
      confirmLabel: 'Clear Colors',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteSavedColor('all');
    if (res.ok) {
      setSavedColors([]);
      showToast('Cleared all saved colors');
    }
  };

  const handleClearSavedPalettes = async () => {
    if (!user) return;
    const ok = await openConfirm({
      title: 'Clear All Saved Palettes?',
      message: 'This permanently deletes every saved palette in your cloud library.',
      confirmLabel: 'Clear Palettes',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteSavedPalette('all');
    if (res.ok) {
      setSavedPalettes([]);
      showToast('Cleared all saved palettes');
    }
  };

  const handleResetDefaults = async () => {
    const ok = await openConfirm({
      title: 'Reset Theme & Preferences?',
      message: 'Restore Prizm Dark mode (#0B0F19) and default Prizm Gold accent?',
      confirmLabel: 'Reset Defaults',
      destructive: false,
    });
    if (!ok) return;
    setSettings({ theme: 'dark', accent: 'gold' });
    showToast('Workspace theme restored to defaults', 'success');
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] flex items-center gap-2.5">
          <Settings className="text-[var(--accent)]" size={26} /> Settings &amp; Keyboard Controls
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Customize workspace polarity, UI highlight accent, account data management, and keyboard shortcuts.
        </p>
      </div>

      {/* Appearance & Accent Presets */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Theme Mode</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch between Prizm Dark Navy (#0B0F19) and Crisp Light Surface (#F4F6FA). Shortcut:{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel)] font-mono">T</kbd>
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {settings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>

        <div className="pt-5 border-t border-[var(--border)]">
          <h2 className="text-base font-bold text-[var(--text)] mb-1">Workspace Accent Preset</h2>
          <p className="text-xs text-[var(--text-secondary)] mb-4">
            Highlights active focus rings, primary buttons, sliders, and navigation state.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {ACCENT_PRESETS.map((preset) => {
              const selected = settings.accent === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, accent: preset.id }));
                    showToast(`Accent set to ${preset.label}`);
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="block w-8 h-8 rounded-xl mb-2 border border-white/15"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <div className="text-xs font-semibold text-[var(--text)]">{preset.label}</div>
                  <div className="text-[11px] font-mono text-[var(--text-secondary)]">{preset.hex}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--text)]">Data &amp; Workspace Reset</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Theme Defaults
          </button>
          {user && (
            <>
              <button
                type="button"
                onClick={handleClearSavedColors}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-400 hover:bg-red-500/20 cursor-pointer"
              >
                <Trash2 size={14} /> Clear Saved Colors
              </button>
              <button
                type="button"
                onClick={handleClearSavedPalettes}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-400 hover:bg-red-500/20 cursor-pointer"
              >
                <Trash2 size={14} /> Clear Saved Palettes
              </button>
            </>
          )}
        </div>
      </section>

      {/* Full Categorized Keyboard Controls Directory */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Keyboard size={18} className="text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--text)]">Keyboard Controls Directory</h2>
          </div>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
          >
            Open Quick Modal (?)
          </button>
        </div>

        <div className="space-y-4">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                {cat}
              </div>
              <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--background)]">
                {KEYBOARD_SHORTCUTS.filter((s) => s.category === cat).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                  >
                    <span className="text-[var(--text)]">{item.description}</span>
                    <kbd className="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono font-bold text-[var(--accent)]">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
