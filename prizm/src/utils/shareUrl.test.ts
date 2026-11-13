import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPaletteSvgCard, encodePrizmShareUrl, parsePrizmShareUrl } from './shareUrl';

test('encodePrizmShareUrl and parsePrizmShareUrl round-trip palette, color, page, and gradient cleanly', () => {
  const url = encodePrizmShareUrl('https://prizm.app/', {
    page: 'gradient-generator',
    color: '#8B75C9',
    palette: ['#0B0F19', '#8B75C9', '#65BFA5'],
    gradient: {
      type: 'conic',
      angle: 90,
      stops: [
        { id: '1', color: '#8B75C9', position: 0 },
        { id: '2', color: '#16A8D9', position: 100 },
      ],
    },
  });

  const query = url.split('?')[1] ?? '';
  const parsed = parsePrizmShareUrl(query);
  assert.equal(parsed.page, 'gradient-generator');
  assert.equal(parsed.color, '#8B75C9');
  assert.deepEqual(parsed.palette, ['#0B0F19', '#8B75C9', '#65BFA5']);
  assert.equal(parsed.gradient?.type, 'conic');
  assert.equal(parsed.gradient?.angle, 90);
  assert.equal(parsed.gradient?.stops.length, 2);
});

test('buildPaletteSvgCard outputs self-contained SVG with HEX and OKLCH labels', () => {
  const svg = buildPaletteSvgCard({
    title: 'Refraction Spectrum',
    colors: ['#0B0F19', '#8B75C9', '#65BFA5'],
  });
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('Refraction Spectrum'));
  assert.ok(svg.includes('#8B75C9'));
  assert.ok(svg.includes('oklch('));
});
