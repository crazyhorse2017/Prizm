import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { QUICK_REACTION_EMOJIS } from '../../utils/emoji.ts';

export interface ContextMenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

const MENU_WIDTH = 236;

/**
 * Right-click / long-press menu for a message: a quick-reaction row (with "+" for the full
 * picker) and the message actions. Portaled to <body>, positioned at the pointer and clamped so
 * it is never clipped by the chat container or the viewport. Arrow keys move between actions.
 */
export function MessageContextMenu({
  x,
  y,
  items,
  reactedEmojis,
  onReact,
  onMoreReactions,
  onClose,
}: {
  x: number;
  y: number;
  items: ContextMenuItem[];
  reactedEmojis: string[];
  onReact: (emoji: string) => void;
  onMoreReactions: (anchor: DOMRect) => void;
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not([disabled])')?.focus();
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onClose, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  const estHeight = 64 + items.length * 36;
  const left = Math.max(8, Math.min(window.innerWidth - MENU_WIDTH - 8, x));
  const top = y + estHeight > window.innerHeight - 8 ? Math.max(8, y - estHeight) : y;

  const onMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') || []
    );
    if (buttons.length === 0) return;
    e.preventDefault();
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = 0;
    if (e.key === 'ArrowDown') next = idx < 0 ? 0 : (idx + 1) % buttons.length;
    else if (e.key === 'ArrowUp') next = idx <= 0 ? buttons.length - 1 : idx - 1;
    else if (e.key === 'End') next = buttons.length - 1;
    buttons[next].focus();
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Message actions"
      onKeyDown={onMenuKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      style={{ position: 'fixed', top, left, width: MENU_WIDTH }}
      className="z-[310] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-1.5 prizm-ui-noselect prizm-modal-enter"
    >
      <div className="flex items-center justify-between gap-0.5 px-1 pb-1.5 mb-1 border-b border-[var(--border)]">
        {QUICK_REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            role="menuitem"
            aria-label={`React ${emoji}`}
            aria-pressed={reactedEmojis.includes(emoji)}
            onClick={() => {
              onReact(emoji);
              onClose();
            }}
            className={`w-8 h-8 rounded-full text-lg leading-none flex items-center justify-center cursor-pointer hover:bg-[var(--panel)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              reactedEmojis.includes(emoji) ? 'bg-[var(--accent-soft)]' : ''
            }`}
          >
            {emoji}
          </button>
        ))}
        <button
          ref={moreRef}
          type="button"
          role="menuitem"
          aria-label="More reactions"
          title="More reactions"
          onClick={() => moreRef.current && onMoreReactions(moreRef.current.getBoundingClientRect())}
          className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Plus size={16} />
        </button>
      </div>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          disabled={item.disabled}
          onClick={() => {
            onClose();
            item.onSelect();
          }}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs font-medium cursor-pointer focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed min-h-10 ${
            item.danger
              ? 'text-[var(--danger)] hover:bg-[var(--danger)]/10 focus:bg-[var(--danger)]/10'
              : 'text-[var(--text)] hover:bg-[var(--panel)] focus:bg-[var(--panel)]'
          }`}>
          <span className="w-4 flex items-center justify-center shrink-0">{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </div>,
    document.body
  );
}
