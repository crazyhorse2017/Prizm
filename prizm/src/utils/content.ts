/**
 * Helpers for text edited in Pages CMS (the JSON and Markdown files under content/).
 */

/** "2026-12-10" (how the CMS date field stores it) as "December 10, 2026". Other text is returned as is. */
export function formatContentDate(value: string | null | undefined): string {
  const text = String(value ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!m) return text;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/** Replaces {name} placeholders in CMS text with values only the code knows (prices, versions, counts). */
export function fillTokens(text: string | null | undefined, values: Record<string, string | number>): string {
  return String(text ?? '').replace(/\{([a-z0-9_]+)\}/gi, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : whole,
  );
}

/** A list from the CMS: missing or malformed lists become empty, so a page never crashes on .map. */
export function contentList<T>(value: readonly T[] | null | undefined): readonly T[] {
  return Array.isArray(value) ? value : [];
}
