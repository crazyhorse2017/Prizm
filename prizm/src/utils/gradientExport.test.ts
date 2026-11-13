import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGradientPdfSpec } from './gradientExport';

test('buildGradientPdfSpec documents all stops, positions, settings, and CSS accurately', () => {
  const linearSpec = buildGradientPdfSpec({
    type: 'linear',
    angle: 145,
    stops: [
      { id: 'b', color: '#65BFA5', position: 100 },
      { id: 'a', color: '#0B2419', position: 0 },
      { id: 'c', color: '#1F5E3B', position: 52 },
    ],
  });

  assert.equal(linearSpec.stops.length, 3);
  assert.deepEqual(
    linearSpec.stops.map((s) => `${s.hex}@${s.position}%`),
    ['#0B2419@0%', '#1F5E3B@52%', '#65BFA5@100%']
  );
  assert.ok(linearSpec.settingsRows.some((r) => r.label === 'Gradient Type' && r.value === 'Linear'));
  assert.ok(linearSpec.settingsRows.some((r) => r.label === 'Angle' && r.value === '145°'));
  assert.ok(linearSpec.cssSnippet.includes('linear-gradient(145deg, #0B2419 0%, #1F5E3B 52%, #65BFA5 100%)'));

  const radialSpec = buildGradientPdfSpec({
    type: 'radial',
    angle: 0,
    radialShape: 'ellipse',
    radialPosition: 'top left',
    stops: [
      { id: '1', color: '#8B75C9', position: 0 },
      { id: '2', color: '#0B0F19', position: 100 },
    ],
  });
  assert.ok(radialSpec.settingsRows.some((r) => r.label === 'Gradient Type' && r.value === 'Radial'));
  assert.ok(
    radialSpec.settingsRows.some((r) => r.label === 'Radial Geometry' && r.value === 'ellipse at top left')
  );
});
