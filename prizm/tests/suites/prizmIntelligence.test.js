import {
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
  answerStudioAssistantMessage,
} from '../../src/utils/prizmIntelligence.js';

export function register(test, assert) {
  test('suggestHarmoniesForBase returns Complementary, Analogous, and Triadic sets with WCAG notes', () => {
    const res = suggestHarmoniesForBase('#8B75C9');
    assert.equal(res.baseHex, '#8B75C9');
    assert.equal(res.suggestions.length, 3);
    const modes = res.suggestions.map((s) => s.title);
    assert.ok(modes.some((m) => m.includes('Complementary')));
    assert.ok(modes.some((m) => m.includes('Analogous')));
    assert.ok(modes.some((m) => m.includes('Triadic')));
    for (const s of res.suggestions) {
      assert.ok(Array.isArray(s.colors) && s.colors.length >= 3);
      for (const hex of s.colors) assert.match(hex, /^#[0-9A-F]{6}$/);
      assert.ok(s.wcagNote && s.wcagNote.length > 5);
    }
  });

  test('synthesizeMoodPalette produces distinct 5-color semantic palettes per mood prompt', () => {
    const calm = synthesizeMoodPalette('calm coastal dusk');
    const retro = synthesizeMoodPalette('retro 70s');
    assert.equal(calm.colors.length, 5);
    assert.equal(retro.colors.length, 5);
    assert.notEqual(JSON.stringify(calm.colors), JSON.stringify(retro.colors));
    assert.ok(calm.rationale && calm.rationale.length > 10);
    assert.ok(Array.isArray(calm.roles) && calm.roles.length === 5);
  });

  test('answerStudioAssistantMessage calculates contrast, builds gradients, converts spaces, and uses history', () => {
    const contrastReply = answerStudioAssistantMessage({
      message: 'Check WCAG contrast ratio for this active color',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      history: [],
    });
    assert.ok(contrastReply.reply.includes(':1'));
    assert.ok(contrastReply.swatches.includes('#8B75C9'));

    const gradientReply = answerStudioAssistantMessage({
      message: 'Write a 3-step CSS gradient from my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#8B75C9', '#65BFA5', '#E0AF68', '#E58B72'],
      history: [{ role: 'user', text: 'Check WCAG contrast' }, { role: 'assistant', text: contrastReply.reply }],
    });
    assert.ok(gradientReply.reply.includes('linear-gradient('));
    assert.ok(gradientReply.cssSnippet && gradientReply.cssSnippet.includes('linear-gradient('));

    const followUp = answerStudioAssistantMessage({
      message: 'Make it warmer and convert my color to oklch',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#8B75C9', '#65BFA5', '#E0AF68', '#E58B72'],
      history: [{ role: 'user', text: 'Check contrast' }],
    });
    assert.ok(followUp.reply.toLowerCase().includes('oklch'));
    assert.ok(Array.isArray(followUp.swatches) && followUp.swatches.length >= 2);
  });
}
