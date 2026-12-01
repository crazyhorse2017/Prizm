import { AlertTriangle, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';

export function ConfirmModal() {
  const { confirmState } = usePrizm();
  if (!confirmState) return null;

  const {
    title = 'Confirm Action',
    message = 'Are you sure you want to proceed?',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    destructive = false,
    resolve,
  } = confirmState;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-confirm-title"
      onClick={() => resolve(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: destructive ? 'rgba(239, 68, 68, 0.14)' : 'var(--accent-soft)',
                color: destructive ? 'var(--danger)' : 'var(--accent)',
              }}
            >
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 id="prizm-confirm-title" className="text-base font-medium text-[var(--text)]">
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resolve(false)}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => resolve(false)}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] transition-colors cursor-pointer min-h-10"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => resolve(true)}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer min-h-10"
            style={{
              backgroundColor: destructive ? 'var(--danger)' : 'var(--accent)',
              color: destructive ? '#FFFFFF' : 'var(--accent-contrast)',
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
