import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';

export function ToastContainer() {
  const { toasts, dismissToast } = usePrizm();

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[95] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertTriangle
              : Info;
        const accentColor =
          toast.type === 'success'
            ? 'var(--success)'
            : toast.type === 'error'
              ? 'var(--danger)'
              : 'var(--accent)';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto prizm-toast-enter flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] shadow-2xl text-sm text-[var(--text)]"
          >
            <Icon size={17} style={{ color: accentColor }} className="shrink-0" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
