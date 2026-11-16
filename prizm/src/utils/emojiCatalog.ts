/**
 * Emoji catalog built from the generated gemoji dataset (src/data/emojiData.ts):
 * category lists for the picker, search, and :shortcode: lookup (e.g. ":sob:" -> 😭).
 */
import { EMOJI_CATEGORY_DATA } from '../data/emojiData.ts';
import { replaceEmojiShortcodes } from './emoji.ts';

export interface EmojiEntry {
  emoji: string;
  name: string;
  aliases: string[];
  tags: string[];
}

export interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  emojis: EmojiEntry[];
}

let categoriesCache: EmojiCategory[] | null = null;
let shortcodeCache: Map<string, string> | null = null;

function parseEntry(raw: string): EmojiEntry {
  const [emoji, name, aliases, tags] = raw.split('|');
  return {
    emoji,
    name: name || '',
    aliases: aliases ? aliases.split(' ').filter(Boolean) : [],
    tags: tags ? tags.split(' ').filter(Boolean) : [],
  };
}

export function getEmojiCategories(): EmojiCategory[] {
  if (!categoriesCache) {
    categoriesCache = EMOJI_CATEGORY_DATA.map((c) => ({
      id: c.id,
      label: c.label,
      icon: c.icon,
      emojis: c.entries.map(parseEntry),
    }));
  }
  return categoriesCache;
}

function getShortcodeMap(): Map<string, string> {
  if (!shortcodeCache) {
    shortcodeCache = new Map();
    for (const cat of getEmojiCategories()) {
      for (const e of cat.emojis) {
        for (const alias of e.aliases) {
          if (!shortcodeCache.has(alias)) shortcodeCache.set(alias, e.emoji);
        }
      }
    }
  }
  return shortcodeCache;
}

/** Emoji for a shortcode without colons (e.g. "sob"), or undefined. */
export function emojiForShortcode(code: string): string | undefined {
  return getShortcodeMap().get(String(code || '').toLowerCase());
}

/** Replace every complete `:shortcode:` in the text with its emoji. */
export function applyEmojiShortcodes(text: string): string {
  return replaceEmojiShortcodes(text, emojiForShortcode);
}

/**
 * Search by name, shortcode, or tag (all words must match). Shortcode prefix matches rank first.
 */
export function searchEmojis(query: string, limit: number = 160): EmojiEntry[] {
  const q = String(query || '').trim().toLowerCase().replace(/^:|:$/g, '');
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ e: EmojiEntry; score: number }> = [];
  for (const cat of getEmojiCategories()) {
    for (const e of cat.emojis) {
      const hay = `${e.name} ${e.aliases.join(' ')} ${e.tags.join(' ')}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) continue;
      let score = 3;
      if (e.aliases.some((a) => a === q)) score = 0;
      else if (e.aliases.some((a) => a.startsWith(q))) score = 1;
      else if (e.name.toLowerCase().startsWith(q)) score = 2;
      scored.push({ e, score });
    }
  }
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, limit).map((s) => s.e);
}

/**
 * Shortcode autocompletion for the word being typed (":so" -> sob, sweat_smile…).
 * Returns the partial token range so the caller can replace it.
 */
export function findShortcodeQuery(
  text: string,
  caret: number
): { start: number; end: number; query: string } | null {
  const before = text.slice(0, caret);
  const m = /(^|[\s(])(:[a-z0-9_+\-]{2,40})$/i.exec(before);
  if (!m) return null;
  const token = m[2];
  return { start: caret - token.length, end: caret, query: token.slice(1).toLowerCase() };
}

export function suggestShortcodes(query: string, limit: number = 6): EmojiEntry[] {
  const q = String(query || '').toLowerCase();
  if (q.length < 2) return [];
  const out: EmojiEntry[] = [];
  for (const cat of getEmojiCategories()) {
    for (const e of cat.emojis) {
      if (e.aliases.some((a) => a.startsWith(q))) {
        out.push(e);
        if (out.length >= limit * 4) break;
      }
    }
  }
  return out
    .sort((a, b) => {
      const ae = a.aliases.some((x) => x === q) ? 0 : 1;
      const be = b.aliases.some((x) => x === q) ? 0 : 1;
      return ae - be || a.aliases[0].length - b.aliases[0].length;
    })
    .slice(0, limit);
}
