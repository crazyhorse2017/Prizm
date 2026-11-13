import test from 'node:test';
import assert from 'node:assert/strict';
import type { CatalogColorEntry } from '../types/prizm';
import {
  addDaysToDayKey,
  COTD_COOLDOWN_DAYS,
  isColorLockedOnDay,
  resolveColorOfTheDay,
} from './colorOfTheDay';

function makeMiniCatalog(count: number): CatalogColorEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    name: `Color ${i + 1}`,
    hex: `#${(0x101010 + i * 0x050307).toString(16).padStart(6, '0').slice(0, 6).toUpperCase()}`,
    family: 'Blue',
    description: `Desc ${i + 1}`,
    history: `History ${i + 1}`,
    psychology: `Psych ${i + 1}`,
    meaning: `Meaning ${i + 1}`,
    applications: ['UI'],
  }));
}

test('Color of the Day locks selected color for exactly 137 days and returns it to the hat afterwards', () => {
  assert.equal(COTD_COOLDOWN_DAYS, 137);
  const catalog = makeMiniCatalog(5);
  const day0 = '2026-01-01';

  // Pick first color deterministically
  const resDay0 = resolveColorOfTheDay({
    catalog,
    state: null,
    todayKey: day0,
    randomFn: () => 0,
  });

  assert.equal(resDay0.wasNewlyPicked, true);
  assert.equal(resDay0.selected.hex, catalog[0].hex);
  assert.equal(resDay0.eligibleCount, 4);
  assert.equal(resDay0.lockedEntries.length, 1);
  assert.equal(resDay0.lockedEntries[0].daysRemaining, 137);
  assert.equal(resDay0.lockedEntries[0].unlockDayKey, addDaysToDayKey(day0, 137));

  // Same day reload keeps the same color
  const resSameDay = resolveColorOfTheDay({
    catalog,
    state: resDay0.state,
    todayKey: day0,
    randomFn: () => 0.99,
  });
  assert.equal(resSameDay.wasNewlyPicked, false);
  assert.equal(resSameDay.selected.hex, catalog[0].hex);

  // Day 136: catalog[0] MUST still be locked even if randomFn returns 0
  const day136 = addDaysToDayKey(day0, 136);
  assert.equal(isColorLockedOnDay(day0, day136).locked, true);
  assert.equal(isColorLockedOnDay(day0, day136).daysRemaining, 1);

  const resDay136 = resolveColorOfTheDay({
    catalog,
    state: resDay0.state,
    todayKey: day136,
    randomFn: () => 0,
  });
  assert.notEqual(resDay136.selected.hex, catalog[0].hex);
  assert.equal(resDay136.selected.hex, catalog[1].hex);

  // Day 137: catalog[0] unlocks and goes back into the hat alongside catalog[2], [3], [4]
  // Since randomFn=0.5 picks the middle of the eligible hat, it is NOT guaranteed to pick catalog[0]
  const day137 = addDaysToDayKey(day0, 137);
  assert.equal(isColorLockedOnDay(day0, day137).locked, false);

  const resDay137NonZero = resolveColorOfTheDay({
    catalog,
    state: resDay136.state,
    todayKey: day137,
    randomFn: () => 0.5,
  });
  assert.notEqual(resDay137NonZero.selected.hex, catalog[0].hex);
  assert.equal(resDay137NonZero.eligibleCount, 3); // catalog[1] and newly picked are locked; 3 remain in hat

  // And if randomFn=0 on day 137, catalog[0] IS eligible again in the hat
  const resDay137Zero = resolveColorOfTheDay({
    catalog,
    state: resDay136.state,
    todayKey: day137,
    randomFn: () => 0,
  });
  assert.equal(resDay137Zero.selected.hex, catalog[0].hex);
});
