/**
 * Emoji helpers shared by the client and the Worker (no dataset here — the full emoji list
 * lives in src/data/emojiData.ts and is only loaded by the UI).
 */

/** Default quick reaction (double-click a message / "Like"). */
export const DEFAULT_REACTION_EMOJI = '❤️';

/** Quick-pick row shown first in the reaction menu. */
export const QUICK_REACTION_EMOJIS = ['❤️', '👍', '😂', '😮', '😭', '🔥'];

/** Max distinct emoji one user may add to a single message. */
export const MAX_REACTIONS_PER_USER_PER_MESSAGE = 12;

const EMOJI_CHARS_RE = /^[\p{Extended_Pictographic}\p{Emoji_Component}\p{Emoji_Modifier}‍️⃣]+$/u;
const HAS_PICTOGRAPH_RE = /[\p{Extended_Pictographic}\p{Regional_Indicator}⃣]/u;

/**
 * True when the value is a single emoji sequence (incl. skin tones, ZWJ sequences, flags,
 * keycaps) and nothing else — used to validate reactions on the server.
 */
export function isValidReactionEmoji(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > 32) return false;
  if (!EMOJI_CHARS_RE.test(v)) return false;
  if (!HAS_PICTOGRAPH_RE.test(v)) return false;
  // Reject plain ASCII digits / '#' / '*' without the keycap combiner.
  if (/^[\x00-\x7f]+$/.test(v)) return false;
  return true;
}

/**
 * Replace `:shortcode:` tokens (e.g. `:sob:` -> 😭) using the given lookup.
 * Unknown shortcodes and text such as times ("10:30:45") are left untouched.
 */
export function replaceEmojiShortcodes(
  text: string,
  lookup: (shortcode: string) => string | undefined
): string {
  const input = String(text ?? '');
  if (!input.includes(':')) return input;
  return input.replace(/:([a-z0-9_+\-]{1,40}):/gi, (match, code: string) => {
    const emoji = lookup(code.toLowerCase());
    return emoji || match;
  });
}

export interface ReactionSummary {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

/** Group raw (message, user, emoji) rows into per-message summaries, most-used first. */
export function summarizeReactions(
  rows: Array<{ message_id: string; user_id: string; emoji: string; created_at?: string }>,
  viewerId: string
): Map<string, ReactionSummary[]> {
  const byMessage = new Map<string, Map<string, { count: number; mine: boolean; first: string }>>();
  for (const row of rows) {
    const msgId = String(row.message_id);
    const emoji = String(row.emoji);
    let emojiMap = byMessage.get(msgId);
    if (!emojiMap) {
      emojiMap = new Map();
      byMessage.set(msgId, emojiMap);
    }
    const entry = emojiMap.get(emoji) || { count: 0, mine: false, first: String(row.created_at || '') };
    entry.count += 1;
    if (String(row.user_id) === viewerId) entry.mine = true;
    if (row.created_at && String(row.created_at) < entry.first) entry.first = String(row.created_at);
    emojiMap.set(emoji, entry);
  }
  const out = new Map<string, ReactionSummary[]>();
  for (const [msgId, emojiMap] of byMessage) {
    const list = Array.from(emojiMap.entries())
      .sort((a, b) => b[1].count - a[1].count || a[1].first.localeCompare(b[1].first))
      .map(([emoji, e]) => ({ emoji, count: e.count, reactedByMe: e.mine }));
    out.set(msgId, list);
  }
  return out;
}
