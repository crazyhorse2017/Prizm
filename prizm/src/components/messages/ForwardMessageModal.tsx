import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Forward, Search, X } from 'lucide-react';

export interface ForwardTarget {
  username: string;
  displayName: string;
  avatarDataUrl?: string;
}

/**
 * Choose who to forward a message to (people you have conversations with + friends).
 * The forwarded copy never includes the original sender — only the content and timestamp.
 */
export function ForwardMessageModal({
  targets,
  preview,
  sending,
  onForward,
  onClose,
}: {
  targets: ForwardTarget[];
  preview: string;
  sending: boolean;
  onForward: (username: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().replace(/^@/, '').toLowerCase();
    if (!q) return targets;
    return targets.filter(
      (t) => t.username.toLowerCase().includes(q) || String(t.displayName || '').toLowerCase().includes(q)
    );
  }, [targets, query]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      data-clarity-mask="true"
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forward-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[80vh] rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl flex flex-col overflow-hidden prizm-modal-enter">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <h2 id="forward-title" className="text-sm font-bold text-[var(--text)] flex items-center gap-2">
            <Forward size={16} className="text-[var(--accent)]" /> Forward message
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>
        <div className="px-5 pt-3 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-[var(--panel)] text-xs text-[var(--text-secondary)] line-clamp-2 select-text">
            {preview || 'Attachment'}
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            The recipient sees the message and when it was originally sent. Not who sent it.
          </p>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people…"
              aria-label="Search people to forward to"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {filtered.length === 0 ? (
            <li className="py-6 text-center text-xs text-[var(--text-secondary)]">No matching people.</li>
          ) : (
            filtered.map((t) => (
              <li key={t.username}>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => onForward(t.username)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--panel)] cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
                >
                  {t.avatarDataUrl ? (
                    <img src={t.avatarDataUrl} alt="" className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0" />
                  ) : (
                    <span className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0 uppercase">
                      {(t.displayName || t.username).slice(0, 1)}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[var(--text)] truncate">{t.displayName || t.username}</span>
                    <span className="block text-xs font-mono text-[var(--text-secondary)] truncate">@{t.username}</span>
                  </span>
                  <span className="ml-auto text-xs font-medium text-[var(--accent)] shrink-0">
                    {sending ? 'Sending…' : 'Send'}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>,
    document.body
  );
}
