import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Search } from 'lucide-react';
import { getEmojiCategories, searchEmojis } from '../../utils/emojiCatalog.ts';
import type { EmojiEntry } from '../../utils/emojiCatalog.ts';

const PICKER_WIDTH = 328;
const PICKER_HEIGHT = 380;
const RECENT_LIMIT = 16;
// Recently used emoji for this tab only (in memory — no cookies/storage).
let recentEmojis: string[] = [];

/** Place a popover near an anchor rect, flipping above when there is no room below. */
export function placePopover(anchor: DOMRect, width: number, height: number): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(8, Math.min(vw - width - 8, anchor.left + anchor.width / 2 - width / 2));
  const below = anchor.bottom + 6;
  const above = anchor.top - height - 6;
  const top = below + height <= vh - 8 ? below : above >= 8 ? above : Math.max(8, vh - height - 8);
  return { top, left };
}

/**
 * Full emoji picker (1,800+ emoji from the gemoji dataset): search by name/shortcode/tag,
 * category tabs, and a recently-used row. Portaled + clamped to the viewport.
 */
export function EmojiPicker({
  anchor,
  onPick,
  onClose,
  title = 'Pick an emoji',
}: {
  anchor: DOMRect;
  onPick: (emoji: string) => void;
  onClose: () => void;
  title?: string;
}) {
  const categories = useMemo(() => getEmojiCategories(), []);
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<string>(recentEmojis.length ? 'recent' : categories[0]?.id || '');
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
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
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const pick = (emoji: string) => {
    recentEmojis = [emoji, ...recentEmojis.filter((e) => e !== emoji)].slice(0, RECENT_LIMIT);
    onPick(emoji);
  };

  let shown: EmojiEntry[] = [];
  let heading = '';
  if (query.trim()) {
    shown = searchEmojis(query);
    heading = shown.length ? `Results for “${query.trim()}”` : 'No emoji found';
  } else if (activeCat === 'recent') {
    shown = recentEmojis.map((emoji) => ({ emoji, name: emoji, aliases: [], tags: [] }));
    heading = 'Recently used';
  } else {
    const cat = categories.find((c) => c.id === activeCat) || categories[0];
    shown = cat?.emojis || [];
    heading = cat?.label || '';
  }

  if (typeof document === 'undefined') return null;
  const pos = placePopover(anchor, PICKER_WIDTH, PICKER_HEIGHT);

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label={title}
      style={{ position: 'fixed', top: pos.top, left: pos.left, width: PICKER_WIDTH, height: PICKER_HEIGHT }}
      className="z-[320] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl flex flex-col overflow-hidden prizm-modal-enter"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="p-2.5 border-b border-[var(--border)]">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emoji or :shortcode:"
            aria-label="Search emoji"
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {!query.trim() ? (
        <div role="tablist" aria-label="Emoji categories" className="flex items-center gap-0.5 px-1.5 py-1 border-b border-[var(--border)] overflow-x-auto prizm-ui-noselect">
          <button
            type="button"
            role="tab"
            aria-selected={activeCat === 'recent'}
            aria-label="Recently used"
            title="Recently used"
            onClick={() => setActiveCat('recent')}
            className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              activeCat === 'recent' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--panel)]'
            }`}
          >
            <Clock size={15} />
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={activeCat === c.id}
              aria-label={c.label}
              title={c.label}
              onClick={() => setActiveCat(c.id)}
              className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-base cursor-pointer ${
                activeCat === c.id ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--panel)]'
              }`}
            >
              {c.icon}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex-1 min-h-0 overflow-y-auto p-2">
        <div className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
          {heading}
        </div>
        {shown.length === 0 && !query.trim() && activeCat === 'recent' ? (
          <div className="px-1 py-6 text-center text-[11px] text-[var(--text-secondary)]">
            Emoji you use will show up here.
          </div>
        ) : null}
        <div className="grid grid-cols-8 gap-0.5">
          {shown.map((e) => (
            <button
              key={e.emoji}
              type="button"
              onClick={() => pick(e.emoji)}
              title={e.aliases.length ? `:${e.aliases[0]}:` : e.name}
              aria-label={e.name}
              className="h-9 rounded-lg text-xl leading-none flex items-center justify-center hover:bg-[var(--panel)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              {e.emoji}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
