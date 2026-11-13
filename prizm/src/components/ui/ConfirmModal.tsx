import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext';

export const ConfirmModal: React.FC = () => {
  const { confirmDialog, closeConfirm } = usePrizm();

  useEffect(() => {
    if (!confirmDialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConfirm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDialog, closeConfirm]);

  if (!confirmDialog) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={closeConfirm}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center border border-[var(--border)] bg-[var(--panel)]"
            >
              <AlertTriangle
                size={18}
                className={confirmDialog.destructive ? 'text-[var(--danger)]' : 'text-[var(--accent)]'}
              />
            </div>
            <h2 id="confirm-dialog-title" className="font-display text-lg font-semibold text-[var(--text)]">
              {confirmDialog.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeConfirm}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          {confirmDialog.message}
        </p>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={closeConfirm}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--text-secondary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {confirmDialog.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              confirmDialog.onConfirm();
              closeConfirm();
            }}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: confirmDialog.destructive ? 'var(--danger)' : 'var(--accent)',
              color: confirmDialog.destructive ? '#FFFFFF' : 'var(--accent-contrast)',
            }}
          >
            {confirmDialog.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};
