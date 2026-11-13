import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeterministicMoodSuggestion,
  HARMONY_MOOD_PRESETS,
  sanitizeMoodSuggestionResponse,
} from './harmonyAi';

test('HARMONY_MOOD_PRESETS includes Corporate Tech, Sunset Vibes, and Minimalist Zen', () => {
  const labels = HARMONY_MOOD_PRESETS.map((p) => p.label);
  assert.ok(labels.includes('Corporate Tech'));
  assert.ok(labels.includes('Sunset Vibes'));
  assert.ok(labels.includes('Minimalist Zen'));
});

test('buildDeterministicMoodSuggestion anchors chosen baseColor and returns 5 valid HEX swatches', () => {
  const res = buildDeterministicMoodSuggestion('#16a8d9', 'Corporate Tech');
  assert.equal(res.baseColor, '#16A8D9');
  assert.equal(res.colors.length, 5);
  assert.ok(res.colors.some((c) => c.hex === '#16A8D9'));
  for (const sw of res.colors) {
    assert.match(sw.hex, /^#[0-9A-F]{6}$/);
    assert.ok(sw.name.length > 0);
    assert.ok(sw.role.length > 0);
  }
});

test('sanitizeMoodSuggestionResponse validates Gemini payloads and repairs missing fields', () => {
  const sanitized = sanitizeMoodSuggestionResponse(
    {
      moodTitle: 'Sunset Vibes Studio',
      trendInsight: 'Warm gradients pair glowing coral with twilight indigo.',
      recommendedHarmony: 'analogous',
      colors: [
        { hex: 'ff7a59', name: 'Coral Glow', role: 'Primary', reason: 'Hero accent.' },
        { hex: '#1e1b4b', name: 'Indigo Dusk', role: 'Canvas', reason: 'Deep contrast.' },
      ],
    },
    '#FF7A59',
    'Sunset Vibes',
    'gemini'
  );

  assert.equal(sanitized.source, 'gemini');
  assert.equal(sanitized.recommendedHarmony, 'analogous');
  assert.equal(sanitized.colors.length, 5);
  assert.equal(sanitized.colors[0].hex, '#FF7A59');
  assert.equal(sanitized.colors[1].hex, '#1E1B4B');
});
