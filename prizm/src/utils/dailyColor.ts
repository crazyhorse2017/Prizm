import { hexToRgb, normalizeHex, rgbToHsl } from './colorMath.ts';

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
    return normHex !== null && normHex !== '' && !blockedHexes.has(normHex);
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

/**
 * Deduplicate a catalog array by normalized uppercase HEX so every entry in the
 * returned pool has a strictly unique HEX code.
 */
export function getUniqueHexCatalog<T extends { hex: string; name?: string; family?: string }>(
  catalog: readonly T[]
): T[] {
  if (!Array.isArray(catalog)) return [];
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of catalog) {
    const norm = normalizeHex(item?.hex);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    unique.push({ ...item, hex: norm });
  }
  return unique;
}

function drawIndex(len: number, randomIntFn?: (len: number) => number): number {
  if (len <= 1) return 0;
  if (typeof randomIntFn === 'function') {
    const raw = Number(randomIntFn(len));
    return Number.isFinite(raw) ? Math.max(0, Math.min(len - 1, Math.floor(raw))) : 0;
  }
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const limit = Math.floor(0x100000000 / len) * len;
    const buf = new Uint32Array(1);
    while (true) {
      cryptoApi.getRandomValues(buf);
      if (buf[0] < limit) {
        return buf[0] % len;
      }
    }
  }
  return Math.floor(Math.random() * len);
}

function shortestHueDelta(h1: number, h2: number): number {
  const diff = Math.abs(((h1 - h2) % 360 + 360) % 360);
  return diff > 180 ? 360 - diff : diff;
}

const HARMONY_ARCHITECTURES: readonly {
  name: string;
  hueOffsets: readonly number[];
  lightnessTargets: readonly number[];
  saturationScale: readonly number[];
}[] = [
  {
    name: 'analogous',
    hueOffsets: [0, 24, 48, -24, -42],
    lightnessTargets: [20, 36, 54, 70, 86],
    saturationScale: [0.85, 0.95, 1.0, 0.9, 0.78],
  },
  {
    name: 'split-complementary',
    hueOffsets: [0, 18, 155, 205, -15],
    lightnessTargets: [18, 38, 55, 68, 86],
    saturationScale: [0.8, 0.95, 1.0, 0.92, 0.75],
  },
  {
    name: 'triadic',
    hueOffsets: [0, 120, 240, 25, 145],
    lightnessTargets: [20, 40, 56, 72, 87],
    saturationScale: [0.78, 0.92, 0.96, 0.88, 0.72],
  },
  {
    name: 'complementary-tonal',
    hueOffsets: [0, 12, 180, 192, -10],
    lightnessTargets: [18, 35, 54, 70, 88],
    saturationScale: [0.82, 1.0, 0.98, 0.85, 0.7],
  },
  {
    name: 'monochromatic-scale',
    hueOffsets: [0, 6, -6, 12, -12],
    lightnessTargets: [16, 33, 50, 68, 86],
    saturationScale: [0.85, 0.95, 1.0, 0.9, 0.78],
  },
];

/**
 * Draw `count` (default 5) harmonically cohesive colors strictly WITHOUT replacement:
 * Slot 1 draws from N unique catalog colors, Slot 2 from N-1, Slot 3 from N-2,
 * Slot 4 from N-3, Slot 5 from N-4. Never repeats a HEX code across slots and
 * aligns every slot to a cohesive color-theory harmony and tonal progression.
 */
export function pickUniformRandomPalette<T extends { hex: string; name?: string; family?: string }>(
  catalog: readonly T[],
  count: number = 5,
  randomIntFn?: (len: number) => number,
  excludeHexes?: Iterable<string>
): T[] {
  const safeCount = Math.max(1, Math.min(10, Math.trunc(count || 5)));
  const fullPool = getUniqueHexCatalog(catalog);
  if (fullPool.length === 0) return [];

  const excluded = new Set<string>();
  if (excludeHexes) {
    for (const h of excludeHexes) {
      const norm = normalizeHex(h);
      if (norm) excluded.add(norm);
    }
  }

  let remaining = fullPool.filter((c) => !excluded.has(c.hex));
  if (remaining.length < safeCount) {
    remaining = [...fullPool];
  }

  const picked: T[] = [];
  const usedHex = new Set<string>();

  // Slot 1: Pick anchor color uniformly from all N eligible catalog entries and remove it
  const firstIdx = drawIndex(remaining.length, randomIntFn);
  const [anchor] = remaining.splice(firstIdx, 1);
  if (!anchor) return [];
  const anchorHex = normalizeHex(anchor.hex) || anchor.hex;
  usedHex.add(anchorHex);
  picked.push({ ...anchor, hex: anchorHex });

  const anchorHsl = rgbToHsl(hexToRgb(anchorHex) || { r: 139, g: 117, b: 201 });
  const baseHue = anchorHsl.h;
  const baseSat = Math.max(35, Math.min(88, anchorHsl.s || 65));

  // Choose a color-theory harmony architecture
  const arch =
    HARMONY_ARCHITECTURES[drawIndex(HARMONY_ARCHITECTURES.length, randomIntFn)];

  // Determine which lightness slot the anchor occupies so the remaining 4 slots fill the rest of the tonal scale
  const allLightnessSteps = [...arch.lightnessTargets];
  let closestStepIdx = 0;
  let bestStepDiff = Infinity;
  for (let i = 0; i < allLightnessSteps.length; i++) {
    const d = Math.abs(anchorHsl.l - allLightnessSteps[i]);
    if (d < bestStepDiff) {
      bestStepDiff = d;
      closestStepIdx = i;
    }
  }
  const remainingStepIndices = allLightnessSteps
    .map((_, idx) => idx)
    .filter((idx) => idx !== closestStepIdx);

  // Slots 2..count: Pick each slot WITHOUT replacement from the remaining N-1, N-2, N-3, N-4 catalog pool
  while (picked.length < safeCount && remaining.length > 0) {
    const slotNumber = picked.length; // 1, 2, 3, 4
    const stepIdx =
      remainingStepIndices[(slotNumber - 1) % Math.max(1, remainingStepIndices.length)] ??
      slotNumber;
    const targetHue = ((baseHue + (arch.hueOffsets[slotNumber % arch.hueOffsets.length] || 0)) % 360 + 360) % 360;
    const targetLightness = arch.lightnessTargets[stepIdx % arch.lightnessTargets.length] ?? 50;
    const targetSat = Math.max(
      24,
      Math.min(92, baseSat * (arch.saturationScale[stepIdx % arch.saturationScale.length] ?? 0.9))
    );

    // Score every remaining catalog candidate for harmonic closeness + distinctness from already picked colors
    const scored: { idx: number; score: number }[] = [];
    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      const norm = normalizeHex(cand.hex) || cand.hex;
      if (usedHex.has(norm)) continue;

      const hsl = rgbToHsl(hexToRgb(norm) || { r: 128, g: 128, b: 128 });
      const hueDiff = shortestHueDelta(hsl.h, targetHue);
      const lightDiff = Math.abs(hsl.l - targetLightness);
      const satDiff = Math.abs(hsl.s - targetSat);

      // Penalize candidates that are visually too close to any already-selected color
      let minDistPenalty = 0;
      for (const prev of picked) {
        const prevHsl = rgbToHsl(hexToRgb(prev.hex) || { r: 0, g: 0, b: 0 });
        const dH = shortestHueDelta(hsl.h, prevHsl.h);
        const dL = Math.abs(hsl.l - prevHsl.l);
        const dS = Math.abs(hsl.s - prevHsl.s);
        if (dH < 10 && dL < 10 && dS < 12) {
          minDistPenalty += 120;
        }
      }

      const harmonicCost = hueDiff * 1.35 + lightDiff * 1.45 + satDiff * 0.55 + minDistPenalty;
      scored.push({ idx: i, score: harmonicCost });
    }

    if (scored.length === 0) break;
    scored.sort((a, b) => a.score - b.score);

    // Sample from the top harmonic matches so each draw is both cohesive and varied
    const topBandSize = Math.min(scored.length, Math.max(4, Math.min(14, Math.ceil(scored.length * 0.025))));
    const chosenBandIdx = drawIndex(topBandSize, randomIntFn);
    const removeIdx = scored[chosenBandIdx].idx;

    const [chosen] = remaining.splice(removeIdx, 1);
    if (!chosen) continue;
    const norm = normalizeHex(chosen.hex) || chosen.hex;
    if (!usedHex.has(norm)) {
      usedHex.add(norm);
      picked.push({ ...chosen, hex: norm });
    }
  }

  // Sort the 5 distinct harmonic colors by lightness (dark -> light) so the palette reads cohesively
  picked.sort((a, b) => {
    const la = rgbToHsl(hexToRgb(a.hex) || { r: 0, g: 0, b: 0 }).l;
    const lb = rgbToHsl(hexToRgb(b.hex) || { r: 0, g: 0, b: 0 }).l;
    return la - lb;
  });

  return picked;
}

const PALETTE_TITLE_ADJECTIVES = [
  'Velvet',
  'Luminous',
  'Celestial',
  'Nocturne',
  'Solar',
  'Prismatic',
  'Halcyon',
  'Crystalline',
  'Obsidian',
  'Aurora',
  'Solstice',
  'Ethereal',
  'Botanical',
  'Meridian',
  'Opaline',
  'Harmonic',
  'Sovereign',
  'Atmospheric',
  'Kinetic',
  'Radiant',
  'Veridian',
  'Alabaster',
  'Astral',
  'Gilded',
];

const PALETTE_TITLE_NOUNS = [
  'Reverie',
  'Quintet',
  'Horizon',
  'Symphony',
  'Tapestry',
  'Accord',
  'Cadence',
  'Study',
  'Mirage',
  'Spectrum',
  'Nocturne',
  'Cascade',
  'Ensemble',
  'Sanctuary',
  'Overture',
  'Chronicle',
  'Mosaic',
  'Alchemy',
  'Drift',
  'Zenith',
  'Passage',
  'Atrium',
  'Sonata',
  'Echo',
];

const GENERIC_COLOR_WORDS = new Set([
  'light',
  'dark',
  'deep',
  'pale',
  'soft',
  'bright',
  'medium',
  'vivid',
  'pure',
  'true',
  'warm',
  'cool',
  'prizm',
  'muted',
  'rich',
  'pastel',
  'neon',
]);

function extractDistinctPaletteWords(
  colors: readonly { hex: string; name?: string; family?: string }[]
): string[] {
  const words: string[] = [];
  const seenLower = new Set<string>();

  for (const item of colors) {
    const rawName = String(item?.name || '').trim();
    if (!rawName) continue;
    const tokens = rawName
      .replace(/[^a-zA-Z\s-]/g, ' ')
      .split(/[\s-]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);

    // Prefer the most specific word in the color's name
    const specific =
      tokens.find((t) => !GENERIC_COLOR_WORDS.has(t.toLowerCase())) ||
      tokens[tokens.length - 1];
    if (specific) {
      const clean = specific.charAt(0).toUpperCase() + specific.slice(1).toLowerCase();
      if (!seenLower.has(clean.toLowerCase())) {
        seenLower.add(clean.toLowerCase());
        words.push(clean);
      }
    }
  }
  return words;
}

/**
 * Generates a unique, evocative title for a 5-color Palette of the Day derived
 * from its constituent color names and exact 5-HEX signature.
 */
export function generateUniquePaletteTitle(
  colors: readonly { hex: string; name?: string; family?: string }[],
  existingTitles: Iterable<string> = []
): string {
  const safeColors = Array.isArray(colors) ? colors : [];
  const used = new Set<string>();
  for (const t of existingTitles) {
    if (typeof t === 'string' && t.trim()) {
      used.add(t.trim().toLowerCase());
    }
  }

  const signature = safeColors.map((c) => normalizeHex(c?.hex) || '').join('-');
  let hash = FNV1A_OFFSET_BASIS;
  for (let i = 0; i < signature.length; i++) {
    hash ^= signature.charCodeAt(i);
    hash = Math.imul(hash, FNV1A_PRIME);
  }
  const h = hash >>> 0;

  const words = extractDistinctPaletteWords(safeColors);
  const w1 = words[0] || 'Prism';
  const w2 = words[1] || words[0] || 'Chroma';
  const w3 = words[2] || words[1] || 'Hue';

  for (let attempt = 0; attempt < 24; attempt++) {
    const adj = PALETTE_TITLE_ADJECTIVES[(h + attempt * 5) % PALETTE_TITLE_ADJECTIVES.length];
    const noun = PALETTE_TITLE_NOUNS[((h >>> 4) + attempt * 7) % PALETTE_TITLE_NOUNS.length];
    const pattern = (h + attempt) % 4;

    let candidate = '';
    if (pattern === 0 && w1 !== w2) {
      candidate = `${adj} ${w1} & ${w2}`;
    } else if (pattern === 1 && w1 !== w2) {
      candidate = `${w1} & ${w2} ${noun}`;
    } else if (pattern === 2 && w1 !== w3) {
      candidate = `${adj} ${w1} ${noun}`;
    } else {
      candidate = `${w1}, ${w2} & ${w3} ${noun}`;
    }

    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  const fallbackAdj = PALETTE_TITLE_ADJECTIVES[h % PALETTE_TITLE_ADJECTIVES.length];
  const fallbackNoun = PALETTE_TITLE_NOUNS[(h >>> 3) % PALETTE_TITLE_NOUNS.length];
  const suffix = (h % 900) + 100;
  return `${fallbackAdj} ${w1} ${fallbackNoun} #${suffix}`;
}

/**
 * Deterministic 5-color preview palette for a given date/seed string without replacement.
 */
export function getDeterministicPreviewDailyPalette<
  T extends { hex: string; name?: string; family?: string }
>(catalog: readonly T[], seedIso?: string | null): { title: string; colors: T[] } {
  const input = String(seedIso || 'prizm-daily-palette');
  let state = FNV1A_OFFSET_BASIS;
  for (let i = 0; i < input.length; i++) {
    state ^= input.charCodeAt(i);
    state = Math.imul(state, FNV1A_PRIME);
  }
  const colors = pickUniformRandomPalette(catalog, 5, (len) => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) % len;
  });
  const title = generateUniquePaletteTitle(colors);
  return { title, colors };
}

