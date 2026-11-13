import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOR_CATALOG } from './colorCatalog';
import { isValidHex } from '../utils/colorMath';

test('Color catalog contains more than 550 unique named colors', () => {
  assert.ok(
    COLOR_CATALOG.length >= 550,
    `Expected at least 550 colors, got ${COLOR_CATALOG.length}`
  );

  const seenHex = new Set<string>();
  const seenNames = new Set<string>();
  for (const entry of COLOR_CATALOG) {
    assert.ok(isValidHex(entry.hex), `Invalid hex: ${entry.hex}`);
    assert.ok(!seenHex.has(entry.hex), `Duplicate hex: ${entry.hex}`);
    assert.ok(!seenNames.has(entry.name.toLowerCase()), `Duplicate name: ${entry.name}`);
    seenHex.add(entry.hex);
    seenNames.add(entry.name.toLowerCase());
    assert.ok(entry.description.length > 10);
    assert.ok(entry.history.length > 10);
    assert.ok(entry.psychology.length > 10);
    assert.ok(entry.applications.length > 0);
  }
});
