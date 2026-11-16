import {
  COLOR_CATALOG,
  searchColorCatalog,
  findSimilarColors,
  getCatalogFamilies,
} from '../../src/data/colorCatalog.ts';
import { oklabDistance } from '../../src/utils/colorMath.ts';

export function register(test: any, assert: any): void {
  test('COLOR_CATALOG contains over 700 unique valid named colors', () => {
    assert.ok(COLOR_CATALOG.length > 700, `Expected > 700 colors, got ${COLOR_CATALOG.length}`);
    const seenHex = new Set();
    const seenNames = new Set();
    for (const item of COLOR_CATALOG) {
      assert.match(item.hex, /^#[0-9A-F]{6}$/);
      assert.ok(!seenHex.has(item.hex), `Duplicate HEX found: ${item.hex}`);
      seenHex.add(item.hex);
      assert.ok(item.name && item.name.length >= 2);
      const lower = item.name.toLowerCase();
      assert.ok(!seenNames.has(lower), `Duplicate name found: ${item.name}`);
      seenNames.add(lower);
      assert.ok(item.family && item.description && item.history && item.psychology && item.meaning);
      assert.ok(Array.isArray(item.applications) && item.applications.length > 0);
      assert.ok(item.contrastWhite >= 1 && item.contrastWhite <= 21);
      assert.ok(item.contrastBlack >= 1 && item.contrastBlack <= 21);
    }
    assert.ok(getCatalogFamilies().length >= 8);
  });

  test('searchColorCatalog filters accurately by text query and family', () => {
    const cyanMatches = searchColorCatalog('cerulean', 'All');
    assert.ok(cyanMatches.length >= 1);
    assert.ok(cyanMatches.some((c) => c.name.toLowerCase().includes('cerulean')));

    const purples = searchColorCatalog('', 'Purple');
    assert.ok(purples.length >= 20);
    assert.ok(purples.every((c) => c.family === 'Purple'));
  });

  test('findSimilarColors returns 6 distinct nearest neighbors ordered by OKLab distance', () => {
    const similar = findSimilarColors('#8B75C9', 6);
    assert.equal(similar.length, 6);
    const seen = new Set();
    let prevDist = -1;
    for (const entry of similar) {
      assert.notEqual(entry.hex, '#8B75C9');
      assert.ok(!seen.has(entry.hex));
      seen.add(entry.hex);
      const dist = oklabDistance('#8B75C9', entry.hex);
      assert.ok(dist >= prevDist, 'Results must be sorted by ascending OKLab perceptual distance');
      prevDist = dist;
    }
  });
}
