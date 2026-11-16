import { COLOR_CATALOG } from '../../src/data/colorCatalog.ts';
import {
  DAILY_COOLDOWN_DAYS,
  subtractDaysIso,
  getEligibleDailyCatalog,
  pickUniformRandomColor,
  pickUniformRandomPalette,
  generateUniquePaletteTitle,
  getDeterministicPreviewDailyColor,
  getDeterministicPreviewDailyPalette,
  formatUtcCountdown,
  formatUtcResetTime,
} from '../../src/utils/dailyColor.ts';
import {
  downsampleImagePixels,
  extractPaletteKMeans,
} from '../../src/utils/imageQuantizer.ts';

function hexToBytes(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function fillRectRgba(buf, width, startRow, rowCount, r, g, b, a = 255) {
  for (let y = startRow; y < startRow + rowCount; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
}

export function register(test: any, assert: any): void {
  test('test_subtractDaysIso_utc: subtracts days in pure UTC across leap years and DST months', () => {
    assert.equal(DAILY_COOLDOWN_DAYS, 384);
    assert.equal(subtractDaysIso('2026-03-10', 384), '2025-02-19');
    assert.equal(subtractDaysIso('2025-03-01', 366), '2024-02-29');
    assert.equal(subtractDaysIso('2024-03-01', 1), '2024-02-29');
    assert.equal(subtractDaysIso('2026-03-01', 1), '2026-02-28');
    assert.equal(subtractDaysIso('2026-11-02', 0), '2026-11-02');
  });

  test('test_daily_cooldown_384_boundary: blocks <=383-day picks case-insensitively and unblocks >=384-day picks', () => {
    const todayIso = '2026-11-13';
    const catalog = [
      { name: 'Color A', hex: '#ff0000' },
      { name: 'Color B', hex: '#00ff00' },
      { name: 'Color C', hex: '#0000ff' },
      { name: 'Color D', hex: '#e0af68' },
    ];

    const history = [
      { pick_date: subtractDaysIso(todayIso, 383), hex: '#FF0000' },
      { pick_date: subtractDaysIso(todayIso, 384), hex: '#00ff00' },
      { pick_date: subtractDaysIso(todayIso, 500), hex: '#e0af68' },
      { pick_date: subtractDaysIso(todayIso, 10), hex: '#E0AF68' },
    ];

    const { eligible, blockedHexes } = getEligibleDailyCatalog(catalog, history, todayIso);
    assert.ok(blockedHexes instanceof Set, 'blockedHexes should be a Set');
    assert.equal(blockedHexes.has('#FF0000'), true, 'Color A (383 days ago) must be blocked');
    assert.equal(blockedHexes.has('#E0AF68'), true, 'Color D (recent 10-day pick) must override 500-day pick');
    assert.equal(blockedHexes.has('#00FF00'), false, 'Color B (384 days ago) must be unblocked');
    assert.equal(blockedHexes.has('#0000FF'), false, 'Color C (never picked) must be unblocked');

    assert.deepEqual(
      eligible.map((c) => c.name),
      ['Color B', 'Color C']
    );

    // Order of history rows must not allow an older row to unblock a newer pick
    const reversedHistory = [...history].reverse();
    const reversedRes = getEligibleDailyCatalog(catalog, reversedHistory, todayIso);
    assert.deepEqual(
      reversedRes.eligible.map((c) => c.name),
      ['Color B', 'Color C']
    );
  });

  test('test_pickUniformRandomColor_fairness: uses unbiased uniform selection and handles empty lists', () => {
    assert.equal(pickUniformRandomColor([]), null);
    assert.equal(pickUniformRandomColor(null), null);

    const eligible = [
      { name: 'Expired Cooldown Color', hex: '#00FF00' },
      { name: 'Never Picked Color', hex: '#0000FF' },
      { name: 'Third Color', hex: '#8B75C9' },
    ];

    const seenLengths = [];
    const first = pickUniformRandomColor(eligible, (len) => {
      seenLengths.push(len);
      return 0;
    });
    const second = pickUniformRandomColor(eligible, (len) => {
      seenLengths.push(len);
      return 1;
    });
    const clampedHigh = pickUniformRandomColor(eligible, () => 999);
    const clampedLow = pickUniformRandomColor(eligible, () => -5);

    assert.deepEqual(seenLengths, [3, 3]);
    assert.equal(first, eligible[0]);
    assert.equal(second, eligible[1]);
    assert.equal(clampedHigh, eligible[2]);
    assert.equal(clampedLow, eligible[0]);

    // Default Web Crypto CSPRNG path
    const allowedHexes = new Set(eligible.map((c) => c.hex));
    for (let i = 0; i < 25; i++) {
      const picked = pickUniformRandomColor(eligible);
      assert.ok(picked && allowedHexes.has(picked.hex), 'CSPRNG pick must come from eligible list');
    }
  });

  test('test_getDeterministicPreviewDailyColor: deterministic hash over COLOR_CATALOG across varying dates', () => {
    assert.equal(getDeterministicPreviewDailyColor([], '2026-11-13'), null);

    const a1 = getDeterministicPreviewDailyColor(COLOR_CATALOG, '2026-11-13');
    const a2 = getDeterministicPreviewDailyColor(COLOR_CATALOG, '2026-11-13');
    assert.ok(a1 && a1.hex && a1.name, 'Should return a valid catalog color');
    assert.equal(a1.hex, a2.hex);
    assert.equal(a1.name, a2.name);

    const dates = ['2026-01-01', '2026-02-28', '2026-06-15', '2026-11-13', '2026-12-31', '2028-02-29'];
    const pickedHexes = new Set();
    for (const d of dates) {
      const entry = getDeterministicPreviewDailyColor(COLOR_CATALOG, d);
      assert.ok(entry && typeof entry.hex === 'string', `Expected valid color entry for ${d}`);
      pickedHexes.add(entry.hex);
    }
    assert.ok(pickedHexes.size >= 4, 'Varying dates should distribute across catalog colors');
  });

  test('test_kmeans_extracts_distinct_dominant_colors: extracts and sorts dominant opaque colors while ignoring transparent pixels', () => {
    const width = 160;
    const height = 120; // 19,200 pixels exercises stride > 1 at default maxSamples = 8000
    const buf = new Uint8ClampedArray(width * height * 4);

    const expectedOrder = ['#E11D48', '#2563EB', '#16A34A', '#F59E0B', '#8B75C9'];
    const rowCounts = [50, 30, 20, 10, 5]; // sum = 115 opaque rows

    let cursorRow = 0;
    for (let i = 0; i < expectedOrder.length; i++) {
      const [r, g, b] = hexToBytes(expectedOrder[i]);
      fillRectRgba(buf, width, cursorRow, rowCounts[i], r, g, b, 255);
      cursorRow += rowCounts[i];
    }
    // Fill remaining 5 rows with high-chroma transparent pixels (alpha = 0 and alpha = 50)
    fillRectRgba(buf, width, 115, 3, 0, 255, 255, 0);
    fillRectRgba(buf, width, 118, 2, 255, 0, 255, 50);

    const palette = extractPaletteKMeans(buf, width, height, 5);
    assert.equal(palette.length, 5, `Expected 5 colors, got ${palette.length}`);
    assert.deepEqual(
      palette.map((c) => c.hex),
      expectedOrder
    );

    let shareSum = 0;
    for (let i = 0; i < palette.length; i++) {
      const entry = palette[i];
      assert.ok(entry.rgb && Number.isInteger(entry.rgb.r) && Number.isInteger(entry.rgb.g) && Number.isInteger(entry.rgb.b));
      assert.ok(entry.count > 0);
      assert.ok(entry.share > 0 && entry.share <= 1);
      if (i > 0) {
        assert.ok(palette[i - 1].count >= entry.count, 'Palette must be sorted descending by count');
        assert.ok(palette[i - 1].share >= entry.share, 'Palette must be sorted descending by share');
      }
      shareSum += entry.share;
    }
    assert.ok(shareSum >= 0.99 && shareSum <= 1.01, `Expected shares to sum near 1, got ${shareSum}`);
  });

  test('test_kmeans_edge_cases: handles transparent, solid single-color, and sparse opaque images cleanly', () => {
    // 1. Fully transparent buffer
    const transparentBuf = new Uint8ClampedArray(20 * 20 * 4);
    for (let i = 0; i < 20 * 20; i++) {
      transparentBuf[i * 4] = 255;
      transparentBuf[i * 4 + 1] = 100;
      transparentBuf[i * 4 + 2] = 50;
      transparentBuf[i * 4 + 3] = i % 2 === 0 ? 0 : 127;
    }
    assert.deepEqual(extractPaletteKMeans(transparentBuf, 20, 20, 5), []);

    // 2. Solid single-color image
    const solidBuf = new Uint8ClampedArray(30 * 30 * 4);
    fillRectRgba(solidBuf, 30, 0, 30, 101, 191, 165, 255); // #65BFA5
    const solidPalette = extractPaletteKMeans(solidBuf, 30, 30, 5);
    assert.ok(solidPalette.length >= 1);
    assert.equal(solidPalette[0].hex, '#65BFA5');
    assert.deepEqual(solidPalette[0].rgb, { r: 101, g: 191, b: 165 });
    const solidShareSum = solidPalette.reduce((acc, c) => acc + c.share, 0);
    assert.ok(Math.abs(solidShareSum - 1) < 1e-6, `Expected solid shares to sum to 1, got ${solidShareSum}`);
    for (const c of solidPalette) {
      assert.ok(Number.isFinite(c.rgb.r) && Number.isFinite(c.rgb.g) && Number.isFinite(c.rgb.b));
    }

    // 3. Sparse opaque pixels missed by strided pass (e.g. stride = 4 on 200x200 with maxSamples = 10000, opaque only at odd index 3)
    const sparseW = 200;
    const sparseH = 200;
    const sparseBuf = new Uint8ClampedArray(sparseW * sparseH * 4);
    const opaquePixelIdx = 3;
    sparseBuf[opaquePixelIdx * 4] = 224;
    sparseBuf[opaquePixelIdx * 4 + 1] = 175;
    sparseBuf[opaquePixelIdx * 4 + 2] = 104;
    sparseBuf[opaquePixelIdx * 4 + 3] = 255; // #E0AF68
    const sparseSamples = downsampleImagePixels(sparseBuf, sparseW, sparseH, 10000);
    assert.equal(sparseSamples.length, 1);
    const sparsePalette = extractPaletteKMeans(sparseBuf, sparseW, sparseH, 5, 10000);
    assert.equal(sparsePalette.length, 1);
    assert.equal(sparsePalette[0].hex, '#E0AF68');
    assert.equal(sparsePalette[0].share, 1);
  });

  test('test_formatUtcCountdown_and_resetTime: formats remaining time to next 00:00 UTC and parses reset timestamps', () => {
    const midDayMs = Date.UTC(2026, 10, 14, 9, 24, 48, 0);
    assert.equal(formatUtcCountdown(midDayMs), '14h 35m 12s');

    const oneSecLeftMs = Date.UTC(2026, 10, 14, 23, 59, 59, 0);
    assert.equal(formatUtcCountdown(oneSecLeftMs), '00h 00m 01s');

    const halfSecAfterMidnightMs = Date.UTC(2026, 10, 15, 0, 0, 0, 500);
    assert.equal(formatUtcCountdown(halfSecAfterMidnightMs), '23h 59m 59s');

    assert.match(formatUtcCountdown(Number.NaN), /^\d{2}h \d{2}m \d{2}s$/);

    assert.equal(formatUtcResetTime(null), '');
    assert.equal(formatUtcResetTime('invalid-date'), '');
    assert.equal(formatUtcResetTime('2026-11-14T08:05:30.000Z'), '08:05 UTC');
  });

  test('test_pickUniformRandomPalette_and_unique_title: samples 5 strictly distinct catalog colors without replacement and generates unique titles', () => {
    const usedTitles = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const palette = pickUniformRandomPalette(COLOR_CATALOG, 5);
      assert.equal(palette.length, 5, 'Should return 5 colors');
      const uniqueHexes = new Set(palette.map((c) => c.hex.toUpperCase()));
      assert.equal(uniqueHexes.size, 5, 'All 5 slots must have strictly distinct HEX codes');
      const title = generateUniquePaletteTitle(palette, usedTitles);
      assert.ok(title && title.length >= 5, 'Should generate a non-empty evocative title');
      assert.equal(usedTitles.has(title.toLowerCase()), false, 'Title must not collide with usedTitles');
      usedTitles.add(title.toLowerCase());
    }

    // Verify collision avoidance when given the exact same 5 colors twice
    const sample = pickUniformRandomPalette(COLOR_CATALOG, 5);
    const t1 = generateUniquePaletteTitle(sample, []);
    const t2 = generateUniquePaletteTitle(sample, [t1]);
    assert.notEqual(t1.toLowerCase(), t2.toLowerCase(), 'Must avoid existing title collisions');

    // Verify deterministic preview daily palette
    const det = getDeterministicPreviewDailyPalette(COLOR_CATALOG, '2026-11-14');
    assert.equal(det.colors.length, 5);
    assert.equal(new Set(det.colors.map((c) => c.hex)).size, 5);
    assert.ok(det.title.length > 0);
  });
}
