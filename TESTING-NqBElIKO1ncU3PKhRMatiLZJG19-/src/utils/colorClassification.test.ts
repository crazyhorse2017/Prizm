import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCatalogEntryFromSaved,
  classifyColorOklch,
  filterCatalogEntries,
  mergeCatalogWithSaved,
} from './colorClassification';
import { COLOR_CATALOG } from '../data/colorCatalog';

test('classifyColorOklch tags vivid warm and cool colors accurately', () => {
  const fieryRed = classifyColorOklch('#EF4444');
  assert.ok(fieryRed.tags.includes('Vibrant'));
  assert.ok(fieryRed.tags.includes('Warm'));

  const electricCyan = classifyColorOklch('#16A8D9');
  assert.ok(electricCyan.tags.includes('Vibrant'));
  assert.ok(electricCyan.tags.includes('Cool'));

  const slateGray = classifyColorOklch('#8E929B');
  assert.ok(slateGray.tags.includes('Neutral'));
  assert.equal(slateGray.temperature, 'Neutral');
});

test('classifyColorOklch detects Muted, Pastel, and Deep perceptual tiers', () => {
  const dustySage = classifyColorOklch('#7D9186');
  assert.ok(dustySage.tags.includes('Muted'));
  assert.ok(dustySage.tags.includes('Cool'));

  const softBlush = classifyColorOklch('#F7D6E0');
  assert.ok(softBlush.tags.includes('Light'));
  assert.ok(softBlush.tags.includes('Pastel'));

  const deepNavy = classifyColorOklch('#0B0F19');
  assert.ok(deepNavy.tags.includes('Deep'));
});

test('mergeCatalogWithSaved prepends new saved colors and marks existing ones', () => {
  const saved = [
    {
      id: 'c1',
      hex: '#3A7D44',
      name: 'Forest Canopy',
      family: 'Green',
      tags: classifyColorOklch('#3A7D44').tags,
      createdAt: 1,
    },
    {
      id: 'c2',
      hex: '#8B75C9',
      name: 'Amethyst Prism',
      family: 'Purple',
      createdAt: 2,
    },
  ];

  const merged = mergeCatalogWithSaved(COLOR_CATALOG.slice(0, 5), saved);
  const forest = merged.find((e) => e.hex === '#3A7D44');
  assert.ok(forest);
  assert.equal(forest.isSaved, true);
  assert.equal(forest.name, 'Forest Canopy');
  assert.ok((forest.tags ?? []).includes('Cool'));

  const amethyst = merged.find((e) => e.hex === '#8B75C9');
  assert.ok(amethyst);
  assert.equal(amethyst.isSaved, true);
});

test('filterCatalogEntries filters by OKLCH attribute tags, Saved flag, and search query', () => {
  const customSaved = buildCatalogEntryFromSaved({
    id: 's1',
    hex: '#C46D5E',
    name: 'Kiln Clay',
    createdAt: 1,
  });
  const pool = mergeCatalogWithSaved(COLOR_CATALOG.slice(0, 20), [
    {
      id: 's1',
      hex: customSaved.hex,
      name: customSaved.name,
      family: customSaved.family,
      tags: customSaved.tags,
      createdAt: 1,
    },
  ]);

  const savedOnly = filterCatalogEntries(pool, { query: '', family: 'All', attribute: 'Saved' });
  assert.equal(savedOnly.length, 1);
  assert.equal(savedOnly[0].hex, '#C46D5E');

  const savedByQuery = filterCatalogEntries(pool, { query: 'saved', family: 'All', attribute: 'All' });
  assert.equal(savedByQuery.length, 1);
  assert.equal(savedByQuery[0].hex, '#C46D5E');

  const warmMuted = filterCatalogEntries(pool, { query: 'warm', family: 'All', attribute: 'Muted' });
  assert.ok(warmMuted.every((e) => (e.tags ?? []).includes('Muted') && (e.tags ?? []).includes('Warm')));
});
