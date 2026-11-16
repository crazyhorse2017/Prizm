/**
 * Local-day helpers for the audit log calendar. Audit timestamps are stored as UTC ISO strings;
 * admins browse them by THEIR local calendar day. `tzOffsetMinutes` follows
 * Date.prototype.getTimezoneOffset() (minutes to ADD to local time to get UTC, e.g. 300 for EST).
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LocalDayRange {
  /** Inclusive UTC start of the local day. */
  startIso: string;
  /** Exclusive UTC end of the local day. */
  endIso: string;
  tzOffsetMinutes: number;
}

/** Clamp a tz offset to the real-world range (UTC-14 … UTC+12). */
export function normalizeTzOffset(raw: unknown): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return 0;
  return Math.max(-14 * 60, Math.min(12 * 60, n));
}

/** Parse "YYYY-MM-DD" into a UTC range covering that local day, or null if invalid. */
export function resolveLocalDayUtcRange(dateStr: unknown, tzOffsetRaw: unknown): LocalDayRange | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const utcMidnight = Date.UTC(y, mo - 1, d);
  const check = new Date(utcMidnight);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    return null;
  }
  const tzOffsetMinutes = normalizeTzOffset(tzOffsetRaw);
  const startMs = utcMidnight + tzOffsetMinutes * 60 * 1000;
  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(startMs + DAY_MS).toISOString(),
    tzOffsetMinutes,
  };
}

/** "YYYY-MM-DD" of a UTC timestamp in the viewer's local timezone. */
export function localDayKey(iso: string, tzOffsetMinutes: number): string {
  const ms = Date.parse(String(iso || ''));
  if (!Number.isFinite(ms)) return '';
  const local = new Date(ms - normalizeTzOffset(tzOffsetMinutes) * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" for a local Date object (the date the viewer sees on their calendar). */
export function dateToDayKey(date: Date): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

/**
 * Group entries by local day, newest day first, keeping each group's existing order
 * (entries arrive newest-first from the server).
 */
export function groupByLocalDay<T extends { createdAt: string }>(
  entries: T[],
  tzOffsetMinutes: number
): Array<{ day: string; entries: T[] }> {
  const groups: Array<{ day: string; entries: T[] }> = [];
  const index = new Map<string, number>();
  for (const entry of entries) {
    const day = localDayKey(entry.createdAt, tzOffsetMinutes) || 'unknown';
    let i = index.get(day);
    if (i === undefined) {
      i = groups.length;
      index.set(day, i);
      groups.push({ day, entries: [] });
    }
    groups[i].entries.push(entry);
  }
  return groups.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}
