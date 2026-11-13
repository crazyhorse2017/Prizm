import type { CatalogColorEntry } from '../types/prizm';
import { normalizeHex } from './colorMath';

export const COTD_COOLDOWN_DAYS = 137;

export interface ColorOfTheDayState {
  currentDayKey: string;
  currentHex: string;
  /** Maps uppercase normalized HEX -> YYYY-MM-DD when last selected */
  history: Record<string, string>;
}

export interface LockedCatalogEntry {
  entry: CatalogColorEntry;
  selectedDayKey: string;
  daysElapsed: number;
  daysRemaining: number;
  unlockDayKey: string;
}

export interface ColorOfTheDayResolution {
  selected: CatalogColorEntry;
  state: ColorOfTheDayState;
  eligibleCount: number;
  lockedEntries: LockedCatalogEntry[];
  wasNewlyPicked: boolean;
}

export function getLocalDayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toDayIndex(dayKey: string): number {
  const parts = dayKey.split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return 0;
  }
  const [y, m, d] = parts;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function addDaysToDayKey(dayKey: string, deltaDays: number): string {
  const index = toDayIndex(dayKey) + deltaDays;
  const dt = new Date(index * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isColorLockedOnDay(
  lastSelectedDayKey: string | undefined,
  todayKey: string,
  cooldownDays = COTD_COOLDOWN_DAYS
): { locked: boolean; daysElapsed: number; daysRemaining: number } {
  if (!lastSelectedDayKey) {
    return { locked: false, daysElapsed: Infinity, daysRemaining: 0 };
  }
  const elapsed = toDayIndex(todayKey) - toDayIndex(lastSelectedDayKey);
  if (elapsed < 0) {
    // Future-dated history entry should not block past dates unless same-day
    return { locked: false, daysElapsed: 0, daysRemaining: 0 };
  }
  const locked = elapsed < cooldownDays;
  return {
    locked,
    daysElapsed: elapsed,
    daysRemaining: locked ? cooldownDays - elapsed : 0,
  };
}

/**
 * Selects or resolves today's Color of the Day from the catalog:
 * - Every catalog color has an equal chance of being selected on a new day
 *   when it is in the eligible pool ("in the hat").
 * - Once selected, it is locked from being chosen again until 137 days have passed.
 * - After 137 days pass, it returns to the eligible hat alongside all other unlocked
 *   colors with no guarantee of immediate re-selection.
 */
export function resolveColorOfTheDay(params: {
  catalog: CatalogColorEntry[];
  state: ColorOfTheDayState | null;
  todayKey: string;
  cooldownDays?: number;
  randomFn?: () => number;
}): ColorOfTheDayResolution {
  const {
    catalog,
    state,
    todayKey,
    cooldownDays = COTD_COOLDOWN_DAYS,
    randomFn = Math.random,
  } = params;

  if (catalog.length === 0) {
    throw new Error('Color catalog cannot be empty');
  }

  const prevHistory: Record<string, string> = { ...(state?.history ?? {}) };

  const computeLocks = (historyMap: Record<string, string>, excludeHex?: string) => {
    const lockedEntries: LockedCatalogEntry[] = [];
    const eligible: CatalogColorEntry[] = [];

    for (const entry of catalog) {
      const hex = normalizeHex(entry.hex);
      const lastPicked = historyMap[hex];
      const status = isColorLockedOnDay(lastPicked, todayKey, cooldownDays);
      if (status.locked) {
        lockedEntries.push({
          entry,
          selectedDayKey: lastPicked,
          daysElapsed: status.daysElapsed,
          daysRemaining: status.daysRemaining,
          unlockDayKey: addDaysToDayKey(lastPicked, cooldownDays),
        });
      } else if (hex !== excludeHex) {
        eligible.push(entry);
      }
    }

    lockedEntries.sort((a, b) => a.daysRemaining - b.daysRemaining);
    return { eligible, lockedEntries };
  };

  // Keep the same picked color for the entire local calendar day
  if (state && state.currentDayKey === todayKey) {
    const existingHex = normalizeHex(state.currentHex);
    const existingEntry = catalog.find((c) => normalizeHex(c.hex) === existingHex);
    if (existingEntry) {
      if (!prevHistory[existingHex]) {
        prevHistory[existingHex] = todayKey;
      }
      const { eligible, lockedEntries } = computeLocks(prevHistory);
      return {
        selected: existingEntry,
        state: {
          currentDayKey: todayKey,
          currentHex: existingHex,
          history: prevHistory,
        },
        eligibleCount: eligible.length,
        lockedEntries,
        wasNewlyPicked: false,
      };
    }
  }

  // New day: draw randomly from eligible colors currently "in the hat"
  const { eligible } = computeLocks(prevHistory);
  let pool = eligible;

  // Defensive fallback only if catalog size <= cooldownDays and every color is locked
  if (pool.length === 0) {
    pool = [...catalog].sort((a, b) => {
      const da = toDayIndex(prevHistory[normalizeHex(a.hex)] ?? '1970-01-01');
      const db = toDayIndex(prevHistory[normalizeHex(b.hex)] ?? '1970-01-01');
      return da - db;
    });
  }

  const rawRand = randomFn();
  const clampedRand = Number.isFinite(rawRand) ? Math.min(0.999999999, Math.max(0, rawRand)) : 0;
  const pickIndex = Math.floor(clampedRand * pool.length);
  const picked = pool[pickIndex] ?? pool[0];
  const pickedHex = normalizeHex(picked.hex);

  const nextHistory: Record<string, string> = {
    ...prevHistory,
    [pickedHex]: todayKey,
  };

  const nextState: ColorOfTheDayState = {
    currentDayKey: todayKey,
    currentHex: pickedHex,
    history: nextHistory,
  };

  const afterLocks = computeLocks(nextHistory);

  return {
    selected: picked,
    state: nextState,
    eligibleCount: afterLocks.eligible.length,
    lockedEntries: afterLocks.lockedEntries,
    wasNewlyPicked: true,
  };
}
