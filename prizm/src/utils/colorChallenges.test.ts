import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateContrastRescue,
  evaluateSwatchMatch,
  HARMONY_CHALLENGES,
} from './colorChallenges';

test('evaluateSwatchMatch scores identical colors at 100% and distant colors lower', () => {
  const exact = evaluateSwatchMatch('#8B75C9', '#8B75C9');
  assert.equal(exact.accuracyPercent, 100);
  assert.equal(exact.passed, true);

  const far = evaluateSwatchMatch('#8B75C9', '#D6A85F');
  assert.equal(far.passed, false);
  assert.ok(far.accuracyPercent < 70);
});

test('evaluateContrastRescue validates WCAG AA and AAA thresholds', () => {
  const fail = evaluateContrastRescue('#64748B', '#1E293B');
  assert.equal(fail.passesAA, false);

  const pass = evaluateContrastRescue('#F8FAFC', '#1E293B');
  assert.equal(pass.passesAA, true);
  assert.equal(pass.passesAAA, true);
});

test('HARMONY_CHALLENGES contains all core harmony question types', () => {
  assert.ok(HARMONY_CHALLENGES.length >= 5);
  assert.ok(HARMONY_CHALLENGES.some((c) => c.harmonyType === 'triadic'));
  assert.ok(HARMONY_CHALLENGES.some((c) => c.harmonyType === 'split-complementary'));
});
