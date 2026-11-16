/**
 * Mention parsing & segmentation helpers for Prizm V6.
 * Only verified existing profiles are highlighted and linked when rendered.
 */

export type MentionSegment =
  | { type: 'text'; value: string }
  | { type: 'mention'; handle: string; raw: string };

const MAX_MENTIONS_PER_SCAN = 25;

/**
 * Extract unique lowercase `@username` handles referenced in text.
 * Matches Prizm username constraints (`3-24` alphanumeric/underscore chars)
 * and skips email-like substrings such as `user@domain.com`.
 */
export function extractMentionHandles(text: string): string[] {
  const input = String(text || '');
  if (!input.includes('@')) return [];
  const regex = /@([a-zA-Z0-9_]{3,24})/g;
  const seen = new Set<string>();
  const handles: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    const start = match.index;
    const prevChar = start > 0 ? input[start - 1] : '';
    if (prevChar && /[a-zA-Z0-9_.]/.test(prevChar)) {
      continue;
    }
    const end = start + match[0].length;
    const nextChar = end < input.length ? input[end] : '';
    if (nextChar && /[a-zA-Z0-9_]/.test(nextChar)) {
      continue;
    }
    const lower = match[1].toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      handles.push(lower);
      if (handles.length >= MAX_MENTIONS_PER_SCAN) {
        break;
      }
    }
  }
  return handles;
}

/**
 * Split text into plain text and interactive `@mention` segments.
 * A `@username` token is emitted as `{ type: 'mention' }` ONLY when its lowercase
 * handle is present in `resolvedHandles`.
 */
export function splitTextWithMentions(
  text: string,
  resolvedHandles?: Iterable<string> | null
): MentionSegment[] {
  const input = String(text ?? '');
  if (!input) return [];

  const allowed = new Set<string>();
  if (resolvedHandles) {
    for (const handle of resolvedHandles) {
      const normalized = String(handle || '').trim().replace(/^@/, '').toLowerCase();
      if (normalized) {
        allowed.add(normalized);
      }
    }
  }

  if (allowed.size === 0 || !input.includes('@')) {
    return [{ type: 'text', value: input }];
  }

  const regex = /@([a-zA-Z0-9_]{3,24})/g;
  const segments: MentionSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    const start = match.index;
    const prevChar = start > 0 ? input[start - 1] : '';
    if (prevChar && /[a-zA-Z0-9_.]/.test(prevChar)) {
      continue;
    }
    const end = start + match[0].length;
    const nextChar = end < input.length ? input[end] : '';
    if (nextChar && /[a-zA-Z0-9_]/.test(nextChar)) {
      continue;
    }
    const handle = match[1];
    if (!allowed.has(handle.toLowerCase())) {
      continue;
    }
    if (start > lastIndex) {
      segments.push({ type: 'text', value: input.slice(lastIndex, start) });
    }
    segments.push({ type: 'mention', handle, raw: match[0] });
    lastIndex = end;
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: 'text', value: input }];
}
