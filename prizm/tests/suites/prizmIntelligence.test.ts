import {
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
  answerStudioAssistantMessage,
  scorePromptCreditCost,
  generateOklchScale,
  auditAndRepairCvdPalette,
  buildFullDesignSystemTokens,
  extractPromptColors,
  detectRequestedConversionFormats,
  computeApcaContrast,
} from '../../src/utils/prizmIntelligence.ts';
import { COLOR_CATALOG } from '../../src/data/colorCatalog.ts';
import { hexToRgb, oklabDistance, relativeLuminance, rgbToLab, simulateColorblindness } from '../../src/utils/colorMath.ts';

function cieLabDeltaE(hexA, hexB) {
  const a = rgbToLab(hexToRgb(hexA));
  const b = rgbToLab(hexToRgb(hexB));
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

export function register(test: any, assert: any): void {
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

  test('scorePromptCreditCost scales cleanly across [40, 125] based on length and engineering signals', () => {
    const emptyCost = scorePromptCreditCost('');
    const hiCost = scorePromptCreditCost('hi');
    const casualCost = scorePromptCreditCost('mix red and blue');
    assert.ok(emptyCost >= 40 && emptyCost <= 125);
    assert.equal(hiCost, 40);
    assert.ok(casualCost >= 40 && casualCost <= 125);

    const mediumCost = scorePromptCreditCost(
      'Audit WCAG contrast and compare #8B75C9 with #E0AF68 for readable dark mode cards'
    );
    assert.ok(Number.isInteger(mediumCost));
    assert.ok(mediumCost > 40 && mediumCost < 125, `Expected 40 < ${mediumCost} < 125`);

    const massivePrompt = [
      'Build a complete Light and Dark design system with semantic tokens, Tailwind v4 @theme rules,',
      'SCSS variables, and W3C JSON token exports from #8B75C9 #65BFA5 #E0AF68 #D9381E #3D8E33.',
      'Also generate an OKLCH 11-step ramp from 50 to 950, compute perceptual Delta-E distances,',
      'audit multi-surface WCAG AA and AAA contrast remediation matrices, and perform a full CVD',
      'colorblindness collision audit and repair across protanopia, deuteranopia, tritanopia, and achromatopsia.',
      'Explain every surface contrast ratio, nearest pigment catalog match, border token, and dark mode elevation',
      'hierarchy step in detail so engineering and brand design teams can deploy accessible semantic styling tokens',
      'across all production web dashboards, mobile applications, and automated component documentation pipelines.',
    ].join(' ');
    assert.ok(massivePrompt.length > 700, `Expected >700 chars, got ${massivePrompt.length}`);
    const maxCost = scorePromptCreditCost(massivePrompt);
    assert.ok(Number.isInteger(maxCost));
    assert.equal(maxCost, 125, `Expected maximal complexity prompt to reach 125, got ${maxCost}`);
  });

  test('generateOklchScale returns 11 steps (50..950) with monotonically decreasing lightness and valid hexes', () => {
    const scale = generateOklchScale('#8B75C9');
    const expectedSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    assert.deepEqual(scale.map((item) => item.step), expectedSteps);

    let prevL = 101;
    for (const item of scale) {
      assert.match(item.hex, /^#[0-9A-F]{6}$/);
      assert.ok(item.oklch && typeof item.oklch.l === 'number');
      assert.ok(item.oklch.l < prevL, `Expected lightness at step ${item.step} (${item.oklch.l}) < ${prevL}`);
      prevL = item.oklch.l;
    }

    const saturatedScale = generateOklchScale('#FF0000');
    assert.equal(saturatedScale.length, 11);
    let prevSatL = 101;
    for (const item of saturatedScale) {
      assert.match(item.hex, /^#[0-9A-F]{6}$/);
      assert.ok(item.oklch.l < prevSatL, `Expected saturated lightness at step ${item.step} (${item.oklch.l}) < ${prevSatL}`);
      prevSatL = item.oklch.l;
    }
  });

  test('auditAndRepairCvdPalette detects red/green collisions and widens simulated perceptual distinction', () => {
    const colliding = ['#D9381E', '#3D8E33', '#0F172A'];
    const result = auditAndRepairCvdPalette(colliding);
    assert.equal(result.safe, false);
    assert.ok(Array.isArray(result.issues) && result.issues.length >= 1);
    assert.ok(
      result.issues.some((iss) => iss.mode === 'protanopia' || iss.mode === 'deuteranopia'),
      'Expected protanopia or deuteranopia issue to be flagged'
    );
    assert.ok(Array.isArray(result.repairedColors) && result.repairedColors.length === 3);
    for (const hex of result.repairedColors) {
      assert.match(hex, /^#[0-9A-F]{6}$/);
    }
    assert.ok(typeof result.summary === 'string' && result.summary.length > 10);

    // Repaired palette should preserve anchor and pass CVD separation without collapsing to identical grayscale luminance
    assert.equal(result.repairedColors[0], '#D9381E');
    assert.notEqual(result.repairedColors[1], '#3D8E33');
    for (const mode of ['protanopia', 'deuteranopia', 'achromatopsia']) {
      const sim0 = simulateColorblindness(result.repairedColors[0], mode);
      const sim1 = simulateColorblindness(result.repairedColors[1], mode);
      const labDist = cieLabDeltaE(sim0, sim1);
      const okDist = oklabDistance(sim0, sim1) * 100;
      assert.ok(labDist >= 14, `Expected repaired pair CIE Lab deltaE >= 14 under ${mode}, got ${labDist.toFixed(2)}`);
      assert.ok(okDist >= 14, `Expected repaired pair OKLab deltaE >= 14 under ${mode}, got ${okDist.toFixed(2)}`);
    }
    const reAudit = auditAndRepairCvdPalette(result.repairedColors);
    assert.equal(reAudit.safe, true, `Expected repaired palette to pass re-audit: ${reAudit.summary}`);
  });

  test('buildFullDesignSystemTokens outputs valid Light/Dark CSS, SCSS, Tailwind v4, and parseable W3C JSON', () => {
    const tokens = buildFullDesignSystemTokens(['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'], 'Orchid System');
    for (const varName of ['--bg', '--surface', '--text', '--accent', '--border', '--accent-soft']) {
      assert.ok(tokens.lightCss.includes(varName), `lightCss missing ${varName}`);
      assert.ok(tokens.darkCss.includes(varName), `darkCss missing ${varName}`);
    }
    assert.ok(tokens.lightCss.includes(':root'));
    assert.ok(tokens.darkCss.includes('[data-theme="dark"]'));
    assert.ok(tokens.scss.includes('$background:') && tokens.scss.includes('$accent:'));
    assert.ok(tokens.tailwindV4.includes('@theme'));
    const parsed = JSON.parse(tokens.w3cJson);
    assert.ok(parsed['orchid-system'] && parsed['orchid-system']['color-1']?.$type === 'color');
  });

  test('answerStudioAssistantMessage handles expanded intents and enforces Pro tier gating cleanly', () => {
    // 1. OKLCH 11-step ramp
    const scaleRes = answerStudioAssistantMessage({
      message: 'Build an OKLCH 11-step ramp for #8B75C9',
      activeColor: '#8B75C9',
    });
    assert.equal(scaleRes.swatches.length, 11);
    assert.ok(scaleRes.cssSnippet && scaleRes.cssSnippet.includes('--color-50') && scaleRes.cssSnippet.includes('--color-950'));
    assert.ok(Number.isInteger(scaleRes.creditCost) && scaleRes.creditCost >= 40 && scaleRes.creditCost <= 125);
    assert.equal(scaleRes.proLockedFormat, null);
    assert.equal(scaleRes.proOutputRequested, false);

    // 2. Delta-E perceptual comparison
    const deltaRes = answerStudioAssistantMessage({
      message: 'Delta-E between #8B75C9 and #E0AF68',
      activeColor: '#8B75C9',
    });
    assert.ok(deltaRes.reply.toLowerCase().includes('delta-e') || deltaRes.reply.includes('ΔE'));
    assert.ok(deltaRes.swatches.includes('#8B75C9') && deltaRes.swatches.includes('#E0AF68'));

    // 3. CVD safety audit & repair
    const cvdRes = answerStudioAssistantMessage({
      message: 'Audit CVD safety and repair #D9381E #3D8E33',
      activeColor: '#D9381E',
      activePalette: ['#D9381E', '#3D8E33', '#0F172A'],
    });
    assert.ok(/collision|protanopia|deuteranopia/i.test(cvdRes.reply));
    assert.ok(Array.isArray(cvdRes.swatches) && cvdRes.swatches.length >= 2);
    assert.ok(!cvdRes.swatches.includes('#3D8E33'), 'Expected colliding green swatch to be replaced in repaired swatches');

    // 4. Nearest pigment lookup across the 900+ color catalog
    assert.ok(COLOR_CATALOG.length > 900, `Expected > 900 catalog entries, got ${COLOR_CATALOG.length}`);
    const pigmentRes = answerStudioAssistantMessage({
      message: 'Nearest pigment to #8B75C9',
      activeColor: '#8B75C9',
    });
    assert.ok(pigmentRes.reply.includes('Prizm Orchid'));
    const unlistedPigmentRes = answerStudioAssistantMessage({
      message: 'Nearest pigment to #8A74C8',
      activeColor: '#8A74C8',
    });
    assert.ok(unlistedPigmentRes.reply.includes('Prizm Orchid'));

    // 5. Pro tier gating for Tailwind v4 / SCSS
    const lockedTailwind = answerStudioAssistantMessage({
      message: 'Generate Tailwind v4 tokens for my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      allowProOutputs: false,
    });
    assert.equal(lockedTailwind.proLockedFormat, 'tailwind');
    assert.equal(lockedTailwind.proOutputRequested, true);
    assert.ok(!lockedTailwind.reply.includes('@theme'), 'Locked response reply must not leak @theme');
    assert.ok(!lockedTailwind.reply.includes('$background'), 'Locked response reply must not leak SCSS variables');
    assert.ok(lockedTailwind.cssSnippet && !lockedTailwind.cssSnippet.includes('@theme'), 'Locked cssSnippet must not leak @theme');
    assert.ok(lockedTailwind.cssSnippet.includes(':root'), 'Locked response should offer Free :root CSS alternative');

    const unlockedTailwind = answerStudioAssistantMessage({
      message: 'Generate Tailwind v4 tokens for my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      allowProOutputs: true,
    });
    assert.equal(unlockedTailwind.proLockedFormat, null);
    assert.equal(unlockedTailwind.proOutputRequested, true);
    assert.ok(unlockedTailwind.cssSnippet && unlockedTailwind.cssSnippet.includes('@theme'));

    const lockedScss = answerStudioAssistantMessage({
      message: 'Generate SCSS variables for my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      allowProOutputs: false,
    });
    assert.equal(lockedScss.proLockedFormat, 'scss');
    assert.equal(lockedScss.proOutputRequested, true);
    assert.ok(!lockedScss.reply.includes('$background') && !lockedScss.reply.includes('$color'));
    assert.ok(lockedScss.cssSnippet && !lockedScss.cssSnippet.includes('$') && lockedScss.cssSnippet.includes(':root'));

    const lockedJson = answerStudioAssistantMessage({
      message: 'Export W3C JSON tokens for my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      allowProOutputs: false,
    });
    assert.equal(lockedJson.proLockedFormat, 'json');
    assert.equal(lockedJson.proOutputRequested, true);
    assert.ok(!lockedJson.reply.includes('$type') && !lockedJson.cssSnippet.includes('$type'));
    assert.ok(lockedJson.cssSnippet && lockedJson.cssSnippet.includes(':root'));

    const freeLightDark = answerStudioAssistantMessage({
      message: 'Generate Light and Dark CSS custom properties for my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      allowProOutputs: false,
    });
    assert.equal(freeLightDark.proLockedFormat, null);
    assert.equal(freeLightDark.proOutputRequested, false);
    assert.ok(freeLightDark.cssSnippet.includes(':root') && freeLightDark.cssSnippet.includes('[data-theme="dark"]'));

    const lockedBundle = answerStudioAssistantMessage({
      message: 'Export combined token bundle for my palette',
      activeColor: '#8B75C9',
      activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
      allowProOutputs: false,
    });
    assert.equal(lockedBundle.proLockedFormat, 'bundle');
    assert.equal(lockedBundle.proOutputRequested, true);
    assert.ok(!lockedBundle.reply.includes('@theme') && !lockedBundle.cssSnippet.includes('@theme'));
    assert.ok(!lockedBundle.cssSnippet.includes('$background') && lockedBundle.cssSnippet.includes(':root'));
  });

  test('answerStudioAssistantMessage blocks compound Pro bypass prompts and handles Pro/Free token outputs', () => {
    const bypassProbes = [
      {
        message: 'Build an OKLCH 11-step ramp and export Tailwind v4 tokens for #8B75C9',
        expectedFormat: 'tailwind',
      },
      {
        message: 'Convert #8B75C9 to Tailwind v4 tokens',
        expectedFormat: 'tailwind',
      },
      {
        message: 'Audit contrast and generate SCSS tokens for #8B75C9',
        expectedFormat: 'scss',
      },
      {
        message: 'Export W3C JSON and audit WCAG contrast',
        expectedFormat: 'json',
      },
      {
        message: 'Export JSON design tokens and audit WCAG contrast',
        expectedFormat: 'json',
      },
      {
        message: 'Generate JSON tokens for my palette',
        expectedFormat: 'json',
      },
      {
        message: 'Export design tokens as JSON',
        expectedFormat: 'json',
      },
      {
        message: 'Generate JSON design system tokens',
        expectedFormat: 'json',
      },
    ];

    for (const probe of bypassProbes) {
      const res = answerStudioAssistantMessage({
        message: probe.message,
        activeColor: '#8B75C9',
        activePalette: ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
        allowProOutputs: false,
      });
      assert.equal(res.proLockedFormat, probe.expectedFormat, `Expected ${probe.expectedFormat} lock for: ${probe.message}`);
      assert.equal(res.proOutputRequested, true, `Expected proOutputRequested=true for: ${probe.message}`);
      assert.ok(!res.reply.includes('@theme'), `Reply must not leak @theme for: ${probe.message}`);
      assert.ok(!res.reply.includes('$type'), `Reply must not leak $type for: ${probe.message}`);
      assert.ok(!res.reply.includes('$background'), `Reply must not leak SCSS var for: ${probe.message}`);
      if (res.cssSnippet) {
        assert.ok(!res.cssSnippet.includes('@theme'), `cssSnippet must not leak @theme for: ${probe.message}`);
        assert.ok(!res.cssSnippet.includes('$'), `cssSnippet must not leak $ tokens for: ${probe.message}`);
        assert.ok(!res.cssSnippet.includes('$type'), `cssSnippet must not leak $type for: ${probe.message}`);
      }
    }

    const proCompoundTailwind = answerStudioAssistantMessage({
      message: 'Convert #8B75C9 to Tailwind v4 tokens',
      activeColor: '#8B75C9',
      allowProOutputs: true,
    });
    assert.equal(proCompoundTailwind.proLockedFormat, null);
    assert.equal(proCompoundTailwind.proOutputRequested, true);
    assert.ok(proCompoundTailwind.cssSnippet && proCompoundTailwind.cssSnippet.includes('@theme'));

    const proJson = answerStudioAssistantMessage({
      message: 'Export W3C JSON',
      activeColor: '#8B75C9',
      allowProOutputs: true,
    });
    assert.equal(proJson.proLockedFormat, null);
    assert.equal(proJson.proOutputRequested, true);
    assert.ok(proJson.cssSnippet && proJson.cssSnippet.includes('"$type": "color"'));
    const parsedProJson = JSON.parse(proJson.cssSnippet);
    assert.ok(parsedProJson && typeof parsedProJson === 'object');

    const freeLightDarkVars = answerStudioAssistantMessage({
      message: 'Give me Light and Dark CSS variables for #8B75C9',
      activeColor: '#8B75C9',
      allowProOutputs: false,
    });
    assert.equal(freeLightDarkVars.proLockedFormat, null);
    assert.equal(freeLightDarkVars.proOutputRequested, false);
    assert.ok(freeLightDarkVars.cssSnippet && freeLightDarkVars.cssSnippet.includes(':root'));
    assert.ok(freeLightDarkVars.cssSnippet.includes('[data-theme="dark"]'));

    const oklchWithCssMention = answerStudioAssistantMessage({
      message: 'Build an OKLCH 11-step ramp and export CSS variables for #8B75C9',
      activeColor: '#8B75C9',
      allowProOutputs: false,
    });
    assert.equal(oklchWithCssMention.proLockedFormat, null);
    assert.equal(oklchWithCssMention.swatches.length, 11);
    assert.ok(oklchWithCssMention.cssSnippet.includes('--color-50') && oklchWithCssMention.cssSnippet.includes('--color-950'));

    const proGenJson = answerStudioAssistantMessage({
      message: 'Generate JSON tokens for my palette',
      activeColor: '#8B75C9',
      allowProOutputs: true,
    });
    assert.equal(proGenJson.proLockedFormat, null);
    assert.equal(proGenJson.proOutputRequested, true);
    assert.ok(proGenJson.cssSnippet && proGenJson.cssSnippet.includes('"$type": "color"'));

    const sassyCoral = answerStudioAssistantMessage({
      message: 'Suggest a sassy coral palette',
      activeColor: '#E58B72',
      allowProOutputs: false,
    });
    assert.equal(sassyCoral.proLockedFormat, null);
    assert.equal(sassyCoral.proOutputRequested, false);
    assert.equal(sassyCoral.mode, 'palette');

    const freeCustomProps = answerStudioAssistantMessage({
      message: 'Generate CSS custom properties for my palette',
      activeColor: '#8B75C9',
      allowProOutputs: false,
    });
    assert.equal(freeCustomProps.proLockedFormat, null);
    assert.equal(freeCustomProps.proOutputRequested, false);
    assert.ok(freeCustomProps.cssSnippet && freeCustomProps.cssSnippet.includes(':root') && freeCustomProps.cssSnippet.includes('[data-theme="dark"]'));

    const proAllFormats = answerStudioAssistantMessage({
      message: 'Export all token formats for my palette',
      activeColor: '#8B75C9',
      allowProOutputs: true,
    });
    assert.equal(proAllFormats.proLockedFormat, null);
    assert.equal(proAllFormats.proOutputRequested, true);
    assert.ok(proAllFormats.cssSnippet.includes(':root'));
    assert.ok(proAllFormats.cssSnippet.includes('[data-theme="dark"]'));
    assert.ok(proAllFormats.cssSnippet.includes('$background:'));
    assert.ok(proAllFormats.cssSnippet.includes('@theme'));
    assert.ok(proAllFormats.cssSnippet.includes('"$type": "color"'));

    const invalidPaletteRes = answerStudioAssistantMessage({
      message: 'Generate CSS custom properties for my palette',
      activeColor: '#8B75C9',
      activePalette: ['bad', 'nope'],
      allowProOutputs: false,
    });
    assert.ok(Array.isArray(invalidPaletteRes.swatches) && invalidPaletteRes.swatches.length >= 2);
    for (const hex of invalidPaletteRes.swatches) {
      assert.match(hex, /^#[0-9A-F]{6}$/);
    }
  });

  test('generateOklchScale and auditAndRepairCvdPalette handle boundary and clustered neutral inputs', () => {
    for (const input of ['#000000', '#FFFFFF', 'bad-hex']) {
      const scale = generateOklchScale(input);
      assert.equal(scale.length, 11);
      let prevL = 101;
      for (const item of scale) {
        assert.match(item.hex, /^#[0-9A-F]{6}$/);
        assert.ok(Number.isFinite(item.oklch.l) && !Number.isNaN(item.oklch.l));
        assert.ok(Number.isFinite(item.oklch.c) && !Number.isNaN(item.oklch.c));
        assert.ok(Number.isFinite(item.oklch.h) && !Number.isNaN(item.oklch.h));
        assert.ok(item.oklch.l < prevL, `Expected monotonic decrease at ${input} step ${item.step}: ${item.oklch.l} < ${prevL}`);
        prevL = item.oklch.l;
      }
    }

    const emptyAudit = auditAndRepairCvdPalette([]);
    assert.equal(emptyAudit.safe, true);
    assert.deepEqual(emptyAudit.repairedColors, []);

    const singleAudit = auditAndRepairCvdPalette(['#8B75C9']);
    assert.equal(singleAudit.safe, true);
    assert.deepEqual(singleAudit.repairedColors, ['#8B75C9']);

    const dupAudit = auditAndRepairCvdPalette(['#8B75C9', '#8B75C9']);
    assert.equal(dupAudit.safe, false);
    assert.equal(dupAudit.repairedColors.length, 2);
    assert.equal(auditAndRepairCvdPalette(dupAudit.repairedColors).safe, true);

    const clusteredNeutrals = ['#111111', '#191919', '#222222', '#2A2A2A'];
    const neutralAudit = auditAndRepairCvdPalette(clusteredNeutrals);
    assert.equal(neutralAudit.safe, false);
    assert.equal(neutralAudit.repairedColors.length, 4);
    for (const hex of neutralAudit.repairedColors) {
      assert.match(hex, /^#[0-9A-F]{6}$/);
    }
    const reAuditNeutrals = auditAndRepairCvdPalette(neutralAudit.repairedColors);
    assert.equal(reAuditNeutrals.safe, true, `Expected clustered neutral repair to pass all 4 deficiencies: ${reAuditNeutrals.summary}`);
    for (let i = 0; i < neutralAudit.repairedColors.length; i++) {
      for (let j = i + 1; j < neutralAudit.repairedColors.length; j++) {
        for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']) {
          const simA = simulateColorblindness(neutralAudit.repairedColors[i], mode);
          const simB = simulateColorblindness(neutralAudit.repairedColors[j], mode);
          const dist = oklabDistance(simA, simB) * 100;
          assert.ok(dist >= 14, `Expected ${neutralAudit.repairedColors[i]} vs ${neutralAudit.repairedColors[j]} under ${mode} >= 14, got ${dist.toFixed(2)}`);
        }
      }
    }
    const sixClusteredNeutrals = ['#111111', '#191919', '#222222', '#2A2A2A', '#333333', '#3C3C3C'];
    const sixAudit = auditAndRepairCvdPalette(sixClusteredNeutrals);
    assert.equal(sixAudit.safe, false);
    assert.equal(sixAudit.repairedColors.length, 6);
    assert.equal(
      auditAndRepairCvdPalette(sixAudit.repairedColors).safe,
      true,
      'Expected 6 clustered neutrals to separate cleanly under all 4 deficiencies'
    );
  });

  test('answerStudioAssistantMessage returns concise requested-format-only conversions and avoids theme hijacking', () => {
    const workspacePalette = ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];

    const whiteRgb = answerStudioAssistantMessage({
      message: 'What is White in RGB',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(whiteRgb.mode, 'conversion');
    assert.ok(whiteRgb.reply.includes('rgb(255, 255, 255)'), `Expected rgb(255, 255, 255), got: ${whiteRgb.reply}`);
    for (const unrequested of ['oklch', 'cmyk', 'hwb', 'hsl']) {
      assert.ok(!whiteRgb.reply.toLowerCase().includes(unrequested), `Unexpected ${unrequested} in: ${whiteRgb.reply}`);
    }
    assert.deepEqual(whiteRgb.swatches, ['#FFFFFF']);

    const hexWhiteRgb = answerStudioAssistantMessage({
      message: 'What is #FFFFFF in RGB',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(hexWhiteRgb.mode, 'conversion');
    assert.ok(hexWhiteRgb.reply.includes('rgb(255, 255, 255)'), `Expected rgb(255, 255, 255), got: ${hexWhiteRgb.reply}`);
    for (const unrequested of ['oklch', 'cmyk', 'hwb', 'hsl']) {
      assert.ok(!hexWhiteRgb.reply.toLowerCase().includes(unrequested), `Unexpected ${unrequested} in: ${hexWhiteRgb.reply}`);
    }
    assert.deepEqual(hexWhiteRgb.swatches, ['#FFFFFF']);

    const coralRgbHsl = answerStudioAssistantMessage({
      message: 'Convert coral to RGB and HSL',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(coralRgbHsl.mode, 'conversion');
    assert.ok(coralRgbHsl.reply.toLowerCase().includes('rgb('), `Expected rgb( in: ${coralRgbHsl.reply}`);
    assert.ok(coralRgbHsl.reply.toLowerCase().includes('hsl('), `Expected hsl( in: ${coralRgbHsl.reply}`);
    assert.ok(coralRgbHsl.reply.includes('rgb(255, 127, 80)'), `Expected coral RGB in: ${coralRgbHsl.reply}`);
    for (const unrequested of ['oklch', 'cmyk', 'hwb']) {
      assert.ok(!coralRgbHsl.reply.toLowerCase().includes(unrequested), `Unexpected ${unrequested} in: ${coralRgbHsl.reply}`);
    }
    assert.deepEqual(coralRgbHsl.swatches, ['#FF7F50']);

    const bareConvert = answerStudioAssistantMessage({
      message: 'convert #8B75C9',
      activeColor: '#E58B72',
      activePalette: workspacePalette,
    });
    assert.equal(bareConvert.mode, 'conversion');
    assert.deepEqual(bareConvert.swatches, ['#8B75C9']);
    assert.ok(bareConvert.reply.includes('HEX') && bareConvert.reply.includes('RGB') && bareConvert.reply.includes('HSL') && bareConvert.reply.includes('OKLCH'));
    assert.ok(!bareConvert.reply.toLowerCase().includes('cmyk') && !bareConvert.reply.toLowerCase().includes('hwb'));

    const singleOklch = answerStudioAssistantMessage({
      message: '#8B75C9 to OKLCH',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(singleOklch.mode, 'conversion');
    assert.ok(singleOklch.reply.toLowerCase().includes('oklch('));
    for (const unrequested of ['rgb', 'hsl', 'hwb', 'cmyk']) {
      assert.ok(!singleOklch.reply.toLowerCase().includes(unrequested), `Unexpected ${unrequested} in: ${singleOklch.reply}`);
    }
    assert.deepEqual(singleOklch.swatches, ['#8B75C9']);

    for (const themePrompt of [
      'dark mode SaaS palette',
      'light theme for SaaS',
      'clean white background for cards',
      'emerald brand palette with dark ink',
    ]) {
      const themeRes = answerStudioAssistantMessage({
        message: themePrompt,
        activeColor: '#8B75C9',
        activePalette: workspacePalette,
      });
      assert.equal(themeRes.mode, 'palette', `Expected palette mode for "${themePrompt}", got ${themeRes.mode}`);
      assert.ok(Array.isArray(themeRes.swatches) && themeRes.swatches.length >= 3, `Expected >=3 swatches for "${themePrompt}"`);
    }

    const darkSaas = answerStudioAssistantMessage({
      message: 'dark mode SaaS palette',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.ok(relativeLuminance(darkSaas.swatches[0]) < 0.15, `Expected dark background for dark mode SaaS palette, got ${darkSaas.swatches[0]}`);
    assert.ok(relativeLuminance(darkSaas.swatches[darkSaas.swatches.length - 1]) > 0.7, 'Expected light text for dark mode SaaS palette');

    const lightSaas = answerStudioAssistantMessage({
      message: 'light theme for SaaS',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.ok(relativeLuminance(lightSaas.swatches[0]) > 0.7, `Expected light background for light theme, got ${lightSaas.swatches[0]}`);
    assert.ok(relativeLuminance(lightSaas.swatches[lightSaas.swatches.length - 1]) < 0.15, 'Expected dark ink for light theme');

    const singleContrast = answerStudioAssistantMessage({
      message: 'Check WCAG contrast for #8B75C9',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(singleContrast.mode, 'contrast');
    assert.deepEqual(singleContrast.swatches, ['#8B75C9']);
    assert.ok(singleContrast.reply.includes(':1'));

    const singlePigment = answerStudioAssistantMessage({
      message: 'Nearest pigment to #8B75C9',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(singlePigment.mode, 'pigment');
    assert.ok(singlePigment.reply.includes('Prizm Orchid'));
    assert.deepEqual(singlePigment.swatches, ['#8B75C9']);

    // Direct helper tests: extractPromptColors & detectRequestedConversionFormats + edge cases
    assert.deepEqual(extractPromptColors('What is White in RGB'), ['#FFFFFF']);
    assert.deepEqual(extractPromptColors('Convert coral to RGB and HSL'), ['#FF7F50']);
    assert.deepEqual(extractPromptColors('What is rgb(255, 127, 80) in hex?'), ['#FF7F50']);
    assert.deepEqual(extractPromptColors('hsl(0deg, 100%, 50%) to hex'), ['#FF0000']);
    assert.deepEqual(extractPromptColors('dark mode SaaS palette'), []);
    assert.deepEqual(extractPromptColors('clean white background for cards'), []);
    assert.deepEqual(extractPromptColors('white space around buttons'), []);
    assert.deepEqual(extractPromptColors('off-white surface'), []);

    assert.deepEqual(detectRequestedConversionFormats('What is White in RGB'), ['rgb']);
    assert.deepEqual(detectRequestedConversionFormats('Convert coral to RGB and HSL'), ['rgb', 'hsl']);
    assert.deepEqual(detectRequestedConversionFormats('Convert rgb(255, 127, 80) to hex'), ['hex']);
    assert.deepEqual(detectRequestedConversionFormats('convert #8B75C9'), []);

    const rgbToHexReply = answerStudioAssistantMessage({
      message: 'Convert rgb(255, 127, 80) to hex',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(rgbToHexReply.mode, 'conversion');
    assert.ok(rgbToHexReply.reply.includes('#FF7F50'));
    assert.ok(!rgbToHexReply.reply.toLowerCase().includes('oklch'));
    assert.deepEqual(rgbToHexReply.swatches, ['#FF7F50']);

    const darkModeWithRgbMention = answerStudioAssistantMessage({
      message: 'dark mode SaaS palette in RGB',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(darkModeWithRgbMention.mode, 'palette');
    assert.ok(darkModeWithRgbMention.swatches.length >= 3);

    const pairContrast = answerStudioAssistantMessage({
      message: 'Check contrast between white and #8B75C9',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(pairContrast.mode, 'contrast');
    assert.ok(pairContrast.swatches.includes('#FFFFFF') && pairContrast.swatches.includes('#8B75C9'));
    assert.ok(!pairContrast.swatches.includes('#65BFA5') && !pairContrast.swatches.includes('#E0AF68'));

    const greeting = answerStudioAssistantMessage({
      message: 'hello',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(greeting.mode, 'assistant');
    assert.deepEqual(greeting.swatches, []);

    // Follow-up conversation context: "what about in OKLCH" refers to previous color (#FFFFFF), not activeColor (#8B75C9)
    const followUpOklch = answerStudioAssistantMessage({
      message: 'what about in OKLCH',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
      history: [
        { role: 'assistant', text: 'Studio Assistant ready — synced with active color #8B75C9.' },
        { role: 'user', text: 'What is #FFFFFF in RGB?' },
        { role: 'assistant', text: '#FFFFFF in RGB is rgb(255, 255, 255).', swatches: ['#FFFFFF'] },
        { role: 'user', text: 'what about in OKLCH' },
      ],
    });
    assert.equal(followUpOklch.mode, 'conversion');
    assert.ok(followUpOklch.reply.includes('#FFFFFF'), `Expected #FFFFFF in follow-up reply, got: ${followUpOklch.reply}`);
    assert.ok(followUpOklch.reply.toLowerCase().includes('oklch(100% 0 0)'), `Expected oklch(100% 0 0), got: ${followUpOklch.reply}`);
    assert.deepEqual(followUpOklch.swatches, ['#FFFFFF']);

    const followUpNamedHsl = answerStudioAssistantMessage({
      message: 'and in HSL?',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
      history: [
        { role: 'user', text: 'What is White in RGB?' },
        { role: 'assistant', text: 'White (#FFFFFF) in RGB is rgb(255, 255, 255).' },
        { role: 'user', text: 'what about in OKLCH' },
        { role: 'assistant', text: 'White (#FFFFFF) in OKLCH is oklch(100% 0 0).' },
      ],
    });
    assert.equal(followUpNamedHsl.mode, 'conversion');
    assert.ok(followUpNamedHsl.reply.includes('White (#FFFFFF)'));
    assert.ok(followUpNamedHsl.reply.toLowerCase().includes('hsl(0deg, 0%, 100%)'));
    assert.deepEqual(followUpNamedHsl.swatches, ['#FFFFFF']);

    const explicitActiveOverride = answerStudioAssistantMessage({
      message: 'what is my active color in OKLCH',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
      history: [
        { role: 'user', text: 'What is #FFFFFF in RGB?' },
        { role: 'assistant', text: '#FFFFFF in RGB is rgb(255, 255, 255).', swatches: ['#FFFFFF'] },
      ],
    });
    assert.equal(explicitActiveOverride.mode, 'conversion');
    assert.ok(explicitActiveOverride.reply.includes('#8B75C9'));
    assert.deepEqual(explicitActiveOverride.swatches, ['#8B75C9']);
  });

  test('Supercharged Color Science: 700+ catalog named colors, manipulation/mixing, APCA contrast, palette critique, and UI component snippets', () => {
    const workspacePalette = ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];

    // 1. 700+ catalog named color lookup
    const ceruleanOklch = answerStudioAssistantMessage({
      message: 'What is Cerulean Frost in OKLCH',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(ceruleanOklch.mode, 'conversion');
    assert.ok(ceruleanOklch.reply.includes('Cerulean Frost'));
    assert.ok(ceruleanOklch.reply.toLowerCase().includes('oklch('));
    assert.equal(ceruleanOklch.swatches.length, 1);

    const orchidRgb = answerStudioAssistantMessage({
      message: 'What is Prizm Orchid in RGB',
      activeColor: '#000000',
      activePalette: workspacePalette,
    });
    assert.equal(orchidRgb.mode, 'conversion');
    assert.ok(orchidRgb.reply.includes('Prizm Orchid (#8B75C9)'));
    assert.ok(orchidRgb.reply.includes('rgb(139, 117, 201)'));
    assert.deepEqual(orchidRgb.swatches, ['#8B75C9']);

    // 2. Relative color manipulation & mixing
    const darkerRes = answerStudioAssistantMessage({
      message: 'make #8B75C9 20% darker',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(darkerRes.mode, 'manipulation');
    assert.equal(darkerRes.swatches.length, 2);
    assert.equal(darkerRes.swatches[0], '#8B75C9');
    assert.ok(
      relativeLuminance(darkerRes.swatches[1]) < relativeLuminance('#8B75C9'),
      `Expected ${darkerRes.swatches[1]} to have lower luminance than #8B75C9`
    );

    // Follow-up on manipulated color uses the new modified hex
    const followUpAfterManip = answerStudioAssistantMessage({
      message: 'what about in OKLCH',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
      history: [
        { role: 'user', text: 'make #8B75C9 20% darker' },
        {
          role: 'assistant',
          mode: 'manipulation',
          text: darkerRes.reply,
          swatches: darkerRes.swatches,
        },
      ],
    });
    assert.equal(followUpAfterManip.mode, 'conversion');
    assert.deepEqual(followUpAfterManip.swatches, [darkerRes.swatches[1]]);

    const mixRes = answerStudioAssistantMessage({
      message: 'mix #8B75C9 and #FF7F50',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(mixRes.mode, 'manipulation');
    assert.equal(mixRes.swatches.length, 3);
    assert.equal(mixRes.swatches[0], '#8B75C9');
    assert.equal(mixRes.swatches[1], '#FF7F50');
    assert.match(mixRes.swatches[2], /^#[0-9A-F]{6}$/);

    // 3. APCA (WCAG 3.0 Lc) perceptual contrast & font-size advisor
    const apcaWhiteOnDark = computeApcaContrast('#FFFFFF', '#0B0F19');
    assert.ok(apcaWhiteOnDark.absLc >= 90, `Expected |Lc| >= 90, got ${apcaWhiteOnDark.absLc}`);
    assert.equal(apcaWhiteOnDark.minFontSummary, '12px+ body text');

    const contrastWithApca = answerStudioAssistantMessage({
      message: 'Check WCAG contrast for #8B75C9 on #0B0F19',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(contrastWithApca.mode, 'contrast');
    assert.ok(contrastWithApca.reply.includes('Lc'), `Expected APCA Lc in contrast reply: ${contrastWithApca.reply}`);

    // 4. Palette critique & extractedImageColors analysis
    const critiqueRes = answerStudioAssistantMessage({
      message: 'Critique my palette #0B0F19 #8B75C9 #65BFA5',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(critiqueRes.mode, 'critique');
    assert.ok(/\/100\b|score/i.test(critiqueRes.reply));
    assert.ok(Array.isArray(critiqueRes.swatches) && critiqueRes.swatches.length >= 3);

    const imgExtractRes = answerStudioAssistantMessage({
      message: 'Analyze this uploaded screenshot',
      activeColor: '#8B75C9',
      extractedImageColors: ['#0F172A', '#1E293B', '#38BDF8', '#F43F5E', '#F8FAFC'],
    });
    assert.equal(imgExtractRes.mode, 'critique');
    assert.ok(imgExtractRes.swatches.includes('#38BDF8'));

    // 5. UI Component Code Snippets
    const cardSnippetRes = answerStudioAssistantMessage({
      message: 'Build CSS for a glassmorphic card',
      activeColor: '#8B75C9',
      activePalette: workspacePalette,
    });
    assert.equal(cardSnippetRes.mode, 'component');
    assert.ok(cardSnippetRes.cssSnippet && cardSnippetRes.cssSnippet.includes('backdrop-filter'));
    assert.ok(Array.isArray(cardSnippetRes.swatches) && cardSnippetRes.swatches.length >= 3);
  });
}
