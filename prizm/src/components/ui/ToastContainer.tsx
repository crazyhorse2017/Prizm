import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = usePrizm();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2 pointer-events-none max-w-sm"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'success' ? (
            <CheckCircle2 size={16} className="text-[var(--success)] shrink-0" />
          ) : toast.tone === 'warning' ? (
            <AlertTriangle size={16} className="text-[var(--warning)] shrink-0" />
          ) : toast.tone === 'danger' ? (
            <XCircle size={16} className="text-[var(--danger)] shrink-0" />
          ) : (
            <Info size={16} className="text-[var(--accent)] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl text-sm font-medium text-[var(--text)] animate-[fadeIn_160ms_ease-out]"
          >
            {icon}
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
};
