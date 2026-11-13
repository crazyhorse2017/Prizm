import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDesignTokens } from './designTokens';

test('generateDesignTokens exports CSS, Tailwind v4 @theme, SCSS, and W3C JSON formats', () => {
  const colors = ['#0B0F19', '#8B75C9', '#75A9D6', '#65BFA5', '#E5E7EB'];

  const tw = generateDesignTokens('tailwind', {
    prefix: 'brand',
    colors,
    includeScale: true,
  });
  assert.ok(tw.includes('@theme {'));
  assert.ok(tw.includes('--color-brand-primary: #8B75C9;'));
  assert.ok(tw.includes('--color-brand-500:'));

  const scss = generateDesignTokens('scss', {
    prefix: 'brand',
    colors,
    includeScale: true,
  });
  assert.ok(scss.includes('$brand-colors:'));
  assert.ok(scss.includes('$brand-primary-scale:'));

  const jsonRaw = generateDesignTokens('json', {
    prefix: 'brand',
    colors,
    includeScale: true,
  });
  const parsed = JSON.parse(jsonRaw);
  assert.equal(parsed.brand.primary.$type, 'color');
  assert.equal(parsed.brand.primary.$value, '#8B75C9');
  assert.ok(parsed.brand.scale['500'].$value);
});
