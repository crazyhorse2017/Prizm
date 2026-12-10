/**
 * Pro's Developer Marketplace allowance (owner decision 2026-12-10).
 *
 * Pro members add up to 5 new items to their library in any 30 days. An item added ("claimed") stays
 * theirs after Pro ends, like a purchase; re-opening or re-downloading it is always free. Staff with
 * unlimited entitlements skip the allowance. Every file served is stamped with a licence header.
 */

export const PRO_ITEMS_PER_WINDOW = 5;
export const ALLOWANCE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const PROJECT_NAME_MAX = 80;

export type AllowanceState = { limit: number; used: number; remaining: number; nextFreeAt: string | null };

/** How much of the allowance is left, from the times of the account's claims. */
export function allowanceState(claimTimes: readonly string[], nowMs: number): AllowanceState {
  const inWindow = claimTimes
    .map((t) => Date.parse(t))
    .filter((t) => Number.isFinite(t) && t <= nowMs && nowMs - t < ALLOWANCE_WINDOW_MS)
    .sort((a, b) => a - b);
  const used = inWindow.length;
  const remaining = Math.max(0, PRO_ITEMS_PER_WINDOW - used);
  // When the allowance is used up, the oldest claim in the window frees a slot when it ages out.
  const nextFreeAt = remaining === 0 && used > 0 ? new Date(inWindow[used - PRO_ITEMS_PER_WINDOW] + ALLOWANCE_WINDOW_MS).toISOString() : null;
  return { limit: PRO_ITEMS_PER_WINDOW, used, remaining, nextFreeAt };
}

/** A project name as typed, trimmed and cleaned; null when empty or too long. */
export function cleanProjectName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.replace(/[\u0000-\u001f\u007f*/<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return name && name.length <= PROJECT_NAME_MAX ? name : null;
}

/** The licence ID for one account and item; the same inputs always give the same ID, so it can be traced. */
export async function licenceIdFor(userId: string, itemId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`prizm-licence:${userId}:${itemId}`));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return `PZL-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`.toUpperCase();
}

const BLOCK_COMMENT_EXT = /\.(css|scss|js|mjs|cjs|jsx|ts|tsx)$/i;
const MARKUP_COMMENT_EXT = /\.(html|htm|md|svg)$/i;

/**
 * Puts the licence lines at the top of a file as a comment that changes nothing about how it runs.
 * A shebang or doctype stays first; JSON and unknown types (no comment syntax) are returned unchanged.
 */
export function stampLicenceHeader(fileName: string, content: string, lines: readonly string[]): string {
  const text = lines.map((l) => l.replace(/\*\/|-->/g, '')).filter(Boolean);
  let header = '';
  if (BLOCK_COMMENT_EXT.test(fileName)) header = `/*\n${text.map((l) => ` * ${l}`).join('\n')}\n */\n`;
  else if (MARKUP_COMMENT_EXT.test(fileName)) header = `<!--\n${text.map((l) => `  ${l}`).join('\n')}\n-->\n`;
  if (!header) return content;
  const lead = /^(#![^\n]*\n|<!doctype[^>]*>\s*\n|<\?xml[^>]*\?>\s*\n)/i.exec(content);
  return lead ? lead[0] + header + content.slice(lead[0].length) : header + content;
}

export function licenceLines(info: { licenceId: string; username: string; project: string | null; kind: 'pro' | 'purchase' | 'staff' }): string[] {
  const how =
    info.kind === 'pro' ? 'added with Prizm Pro' : info.kind === 'purchase' ? 'bought individually' : 'Prizm staff copy';
  return [
    `Prizm Developer Marketplace licence ${info.licenceId}`,
    `Licensed to @${info.username} (${how})${info.project ? ` for the project "${info.project}"` : ''}.`,
    'Use it in your own and client projects. Do not resell, share or publish these source files.',
    'Terms: https://prizmstudios.app/terms#developer-portal',
  ];
}
