import { gradePalette } from '../../src/utils/colorMath.ts';
import {
  GRADE_PURPOSES,
  GRADE_WEIGHTS,
  gradePaletteFull,
  guessGradeRoles,
  letterFor,
} from '../../src/utils/paletteGrader.ts';
import type { GradeCategory, GradeRole, PaletteGradeResult } from '../../src/utils/paletteGrader.ts';
import { PALETTE_PRESETS } from '../../src/data/palettePresets.ts';

const NORD = ['#2E3440', '#3B4252', '#88C0D0', '#81A1C1', '#ECEFF4'];
const SAMPLES: string[][] = [
  NORD,
  ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'],
  ['#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51'],
  ['#05668D', '#028090', '#00A896', '#02C39A', '#F0F3BD'],
  ['#F94144', '#F3722C', '#F8961E', '#F9C74F', '#90BE6D'],
  ['#3366CC', '#3468CB', '#3366CF', '#FFFFFF'],
  ['#FFFFFF', '#111111', '#D32F2F', '#388E3C'],
  ['#000000', '#FFFFFF'],
];

/** The category with this id (the test runner can't strip a `!` assertion). */
const cat = (g: PaletteGradeResult, id: string) => g.categories.find((c) => c.id === id) as GradeCategory;

export function register(test: any, assert: any): void {
  test('Palette Maker and the Palette Grader give the same total for the same palette', () => {
    for (const p of [...SAMPLES, ...PALETTE_PRESETS.map((x) => [...x.colors])]) {
      const maker = gradePalette(p);
      const grader = gradePaletteFull(p, { purpose: 'general' });
      assert.equal(maker.score, grader.score, `${p.join(' ')}: ${maker.score} vs ${grader.score}`);
      assert.equal(maker.grade, grader.letter);
      const groupSum = maker.groups.reduce((s, g) => s + g.earned, 0);
      const catSum = grader.categories.reduce((s, c) => s + c.earned, 0);
      assert.ok(Math.abs(groupSum - catSum) < 0.2, 'the four groups hold the ten categories');
    }
  });

  test('Weights: every purpose shares out 100 points; groups match the spec for General', () => {
    for (const { id } of GRADE_PURPOSES) {
      const sum = Object.values(GRADE_WEIGHTS[id]).reduce((s, v) => s + v, 0);
      assert.equal(sum, 100, `${id} weights add to 100`);
    }
    const groups = gradePaletteFull(NORD).groups;
    assert.deepEqual(groups.map((g) => [g.name, g.possible]), [['Contrast', 26], ['Distinction', 20], ['Structure', 26], ['Fit', 28]]);
  });

  test('Every category earns between zero and its weight, and the score is their sum unless capped', () => {
    for (const p of SAMPLES) {
      for (const { id } of GRADE_PURPOSES) {
        const g = gradePaletteFull(p, { purpose: id });
        let sum = 0;
        for (const c of g.categories) {
          assert.ok(c.earned >= 0 && c.earned <= c.possible, `${c.id} ${c.earned}/${c.possible}`);
          sum += c.earned;
        }
        if (g.caps.length === 0) assert.ok(Math.abs(Math.round(sum) - g.score) <= 1, `${p.join(' ')} ${id}: ${sum} vs ${g.score}`);
        else assert.ok(g.score <= Math.round(sum) + 1);
        assert.equal(g.letter, letterFor(g.score));
      }
    }
  });

  test('Letter bands and hard caps', () => {
    assert.equal(letterFor(88), 'A');
    assert.equal(letterFor(87), 'B');
    assert.equal(letterFor(74), 'B');
    assert.equal(letterFor(58), 'C');
    assert.equal(letterFor(42), 'D');
    assert.equal(letterFor(41), 'F');
    // Nothing readable: F.
    assert.equal(gradePaletteFull(['#F94144', '#F3722C', '#F8961E', '#F9C74F', '#90BE6D']).letter, 'F');
    // Near-duplicates: D at best.
    assert.ok(gradePaletteFull(['#3366CC', '#3468CB', '#3366CF', '#FFFFFF']).score <= 57);
    // A colorblind collapse: C at best, and the category says which pair.
    const rg = gradePaletteFull(['#FFFFFF', '#111111', '#D32F2F', '#388E3C']);
    assert.ok(rg.score <= 73);
    assert.ok(cat(rg, 'vision').notes[0].includes('#D32F2F'));
  });

  test('Roles are guessed, then editable: a bad text role fails WCAG and holds the letter at C', () => {
    const roles = guessGradeRoles(NORD);
    assert.equal(roles[0], 'background');
    assert.equal(roles[1], 'surface');
    assert.equal(roles[4], 'text');
    const good = gradePaletteFull(NORD);
    assert.equal(good.wcagFailures.length, 0);
    // Make the mid blue the text: it fails on the light surface swap and scores lower.
    const edited: GradeRole[] = ['background', 'surface', 'text', 'accent', 'primary'];
    const bad = gradePaletteFull(NORD, { roles: edited });
    assert.ok(bad.score < good.score, `${bad.score} < ${good.score}`);
    if (bad.wcagFailures.length > 0) assert.ok(bad.score <= 73);
    // No text role at all is a WCAG failure, and the roleless color is noted.
    const noText = gradePaletteFull(NORD, { roles: ['background', 'surface', 'primary', 'accent', 'none'] });
    assert.ok(noText.wcagFailures.some((f) => f.startsWith('No text color')));
    assert.ok(cat(noText, 'complexity').notes.some((n) => n.includes('no role')));
    assert.ok(noText.score <= 73);
  });

  test('The purpose changes the weights, not just the warnings', () => {
    const general = gradePaletteFull(NORD, { purpose: 'general' });
    const dataviz = gradePaletteFull(NORD, { purpose: 'dataviz' });
    assert.equal(cat(general, 'distinction').possible, 10);
    assert.equal(cat(dataviz, 'distinction').possible, 22);
    assert.equal(cat(dataviz, 'vision').possible, 22);
    assert.equal(gradePaletteFull(NORD, { purpose: 'ui' }).purpose, 'ui');
    // UI guesses status colors from leftover reds, ambers and greens.
    const ui = guessGradeRoles(['#FFFFFF', '#F3F4F6', '#111827', '#2563EB', '#DC2626', '#D97706', '#16A34A'], 'ui');
    assert.ok(ui.includes('danger') && ui.includes('warning') && ui.includes('success'), ui.join(','));
  });

  test('Complexity labels follow the comfortable range', () => {
    assert.equal(gradePaletteFull(['#000000', '#FFFFFF']).complexityLabel, 'Focused');
    assert.equal(gradePaletteFull(NORD).complexityLabel, 'Structured');
    const many = ['#000000', '#222222', '#444444', '#666666', '#888888', '#AAAAAA', '#CCCCCC', '#EEEEEE', '#FFFFFF'];
    assert.equal(gradePaletteFull(many).complexityLabel, 'High variety');
    assert.equal(gradePaletteFull([...many, '#FF0000']).complexityLabel, 'Overloaded');
  });

  test('Fixes: at most three, each raising the score by what it claims', () => {
    for (const p of SAMPLES) {
      const g = gradePaletteFull(p);
      assert.ok(g.fixes.length <= 3);
      for (const f of g.fixes) {
        assert.ok(f.gain > 0);
        const next = f.from ? g.colors.map((c) => (c === f.from ? f.to : c)) : [...g.colors, f.to];
        const roles = f.from ? g.roles : [...g.roles, f.role];
        assert.equal(gradePaletteFull(next, { roles }).score, g.score + f.gain, `${f.from} → ${f.to}`);
      }
      for (let i = 1; i < g.fixes.length; i++) assert.ok(g.fixes[i - 1].gain >= g.fixes[i].gain, 'biggest gain first');
    }
    // A palette whose text only just reads gets a fix that strengthens it.
    const weak = gradePaletteFull(['#1E1E2E', '#2A2A3C', '#7A6FB0', '#E0AF68', '#6C7086']);
    assert.ok(weak.fixes.length > 0, weak.fixes.length + ' fixes');
  });

  test('Fewer than two colors grade F with nothing to measure', () => {
    const g = gradePaletteFull(['#8B75C9']);
    assert.equal(g.letter, 'F');
    assert.equal(g.score, 0);
    assert.equal(gradePalette([]).grade, 'F');
  });
}
