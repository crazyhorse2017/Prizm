import { normalizeHex } from './colorMath.ts';

export const DAILY_COOLDOWN_DAYS = 384;

const MS_PER_DAY = 86400000;
const FNV1A_OFFSET_BASIS = 0x811c9dc5;
const FNV1A_PRIME = 0x01000193;

function parseUtcMidnightMs(isoDate?: string | null): number | null {
  if (typeof isoDate !== 'string') return null;
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  if (!Number.isFinite(ms)) return null;
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

function getTodayUtcMidnightMs(): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

/**
 * Subtract a whole number of UTC days from an ISO date string ('YYYY-MM-DD'),
 * avoiding local DST drift and falling back to today's UTC date on invalid input.
 */
export function subtractDaysIso(isoDate?: string | null, days: number = 0): string {
  const baseMs = parseUtcMidnightMs(isoDate) ?? getTodayUtcMidnightMs();
  const safeDays = Number.isFinite(Number(days)) ? Math.trunc(Number(days)) : 0;
  return new Date(baseMs - safeDays * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * Filter a color catalog against daily_color_history rows using a strict
 * UTC cooldown window (default 384 days). Any pick strictly after cutoffDate
 * blocks that hex case-insensitively.
 */
export function getEligibleDailyCatalog(
  catalog: any[],
  historyRows: any[] = [],
  todayIso?: string,
  cooldownDays: number = DAILY_COOLDOWN_DAYS
): { eligible: any[]; blockedHexes: Set<string> } {
  const safeCatalog = Array.isArray(catalog) ? catalog : [];
  const safeHistory = Array.isArray(historyRows) ? historyRows : [];
  const safeCooldown = Number.isFinite(Number(cooldownDays))
    ? Math.max(0, Math.floor(Number(cooldownDays)))
    : DAILY_COOLDOWN_DAYS;

  const cutoffDate = subtractDaysIso(todayIso, safeCooldown);
  const blockedHexes = new Set<string>();

  for (const row of safeHistory) {
    const pickMs = parseUtcMidnightMs(row?.pick_date);
    if (pickMs === null) continue;
    const pickDateIso = new Date(pickMs).toISOString().slice(0, 10);
    if (pickDateIso > cutoffDate) {
      const normHex = normalizeHex(row?.hex);
      if (normHex) blockedHexes.add(normHex);
    }
  }

  const eligible = safeCatalog.filter((entry) => {
    const normHex = normalizeHex(entry?.hex);
    return Boolean(normHex) && !blockedHexes.has(normHex);
  });

  return { eligible, blockedHexes };
}

/**
 * Pick one element uniformly at random from eligibleList using rejection-sampled
 * Web Crypto CSPRNG (zero modulo bias) or an injected randomIntFn(length).
 */
export function pickUniformRandomColor<T = any>(
  eligibleList: T[],
  randomIntFn?: (len: number) => number
): T | null {
  if (!Array.isArray(eligibleList) || eligibleList.length === 0) return null;
  const len = eligibleList.length;

  if (typeof randomIntFn === 'function') {
    const raw = Number(randomIntFn(len));
    const idx = Number.isFinite(raw) ? Math.max(0, Math.min(len - 1, Math.floor(raw))) : 0;
    return eligibleList[idx];
  }

  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('Web Crypto getRandomValues is unavailable');
  }

  const limit = Math.floor(0x100000000 / len) * len;
  const buf = new Uint32Array(1);
  while (true) {
    cryptoApi.getRandomValues(buf);
    if (buf[0] < limit) {
      return eligibleList[buf[0] % len];
    }
  }
}

/**
 * Deterministically map a date string onto the catalog via 32-bit FNV-1a hash
 * for offline/local-preview fallback when the Worker API is unavailable.
 */
export function getDeterministicPreviewDailyColor<T = any>(
  catalog: T[],
  dateIso?: string | null
): T | null {
  if (!Array.isArray(catalog) || catalog.length === 0) return null;
  const input = String(dateIso || '');
  let hash = FNV1A_OFFSET_BASIS;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, FNV1A_PRIME);
  }
  const idx = (hash >>> 0) % catalog.length;
  return catalog[idx];
}

/**
 * Format remaining time until the next 00:00:00 UTC rollover as 'HHh MMm SSs'.
 */
export function formatUtcCountdown(nowMs: number = Date.now()): string {
  const safeMs = Number.isFinite(nowMs) ? nowMs : Date.now();
  const now = new Date(safeMs);
  const nextMidnightUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0
  );
  const diffSecs = Math.max(0, Math.floor((nextMidnightUtc - safeMs) / 1000));
  const hours = Math.floor(diffSecs / 3600);
  const minutes = Math.floor((diffSecs % 3600) / 60);
  const seconds = diffSecs % 60;
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

/**
 * Format an ISO reset timestamp in UTC ('HH:MM UTC'), or return '' when invalid/empty.
 */
export function formatUtcResetTime(resetAt?: string | null): string {
  if (typeof resetAt !== 'string' || !resetAt.trim()) return '';
  const parsed = Date.parse(resetAt);
  if (!Number.isFinite(parsed)) return '';
  const d = new Date(parsed);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`;
}
