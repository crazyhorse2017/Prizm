import { Keyboard, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { KEYBOARD_SHORTCUTS } from '../../utils/keyboardShortcuts.ts';

export function KeyboardShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen, navigate } = usePrizm();
  if (!shortcutsOpen) return null;

  const categories = [...new Set(KEYBOARD_SHORTCUTS.map((s) => s.category))];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-shortcuts-title"
      onClick={() => setShortcutsOpen(false)}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <Keyboard size={18} />
            </div>
            <div>
              <h3 id="prizm-shortcuts-title" className="text-base font-medium text-[var(--text)]">
                Keyboard controls
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel)] border border-[var(--border)] font-mono">?</kbd> anytime outside inputs to toggle this guide
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShortcutsOpen(false)}
            aria-label="Close keyboard shortcuts"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
                {cat}
              </div>
              <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--background)]">
                {KEYBOARD_SHORTCUTS.filter((s) => s.category === cat).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <span className="text-sm text-[var(--text)]">{item.description}</span>
                    <kbd className="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono text-xs font-medium text-[var(--accent)]">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-[var(--border)] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setShortcutsOpen(false);
              navigate('settings');
            }}
            className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            Open settings and all shortcuts
          </button>
          <button
            type="button"
            onClick={() => setShortcutsOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] cursor-pointer min-h-10"
          >
            Done (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
