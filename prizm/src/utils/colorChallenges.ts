import type { HarmonyType } from '../types/prizm';
import { getContrastRatio, oklabDistance } from './colorMath';

export interface SwatchMatchEvaluation {
  accuracyPercent: number;
  distance: number;
  passed: boolean;
}

export function evaluateSwatchMatch(targetHex: string, attemptHex: string): SwatchMatchEvaluation {
  const distance = oklabDistance(targetHex, attemptHex);
  // Typical max perceptual distance across sRGB is ~0.55
  const rawAccuracy = Math.max(0, Math.min(100, Math.round((1 - distance / 0.45) * 100)));
  return {
    accuracyPercent: rawAccuracy,
    distance: Number(distance.toFixed(3)),
    passed: rawAccuracy >= 90,
  };
}

export interface ContrastRescueEvaluation {
  ratio: number;
  passesAA: boolean;
  passesAAA: boolean;
}

export function evaluateContrastRescue(fgHex: string, bgHex: string): ContrastRescueEvaluation {
  const ratio = getContrastRatio(fgHex, bgHex);
  return {
    ratio,
    passesAA: ratio >= 4.5,
    passesAAA: ratio >= 7.0,
  };
}

export interface HarmonyWheelChallenge {
  id: string;
  baseHue: number;
  harmonyType: HarmonyType;
  angles: number[];
  hint: string;
}

export const HARMONY_CHALLENGES: HarmonyWheelChallenge[] = [
  {
    id: 'hc-1',
    baseHue: 255,
    harmonyType: 'complementary',
    angles: [255, 75],
    hint: 'Two hues separated by exactly 180° across the chromatic wheel.',
  },
  {
    id: 'hc-2',
    baseHue: 195,
    harmonyType: 'triadic',
    angles: [195, 315, 75],
    hint: 'Three hues spaced evenly at 120° equilateral intervals.',
  },
  {
    id: 'hc-3',
    baseHue: 20,
    harmonyType: 'analogous',
    angles: [350, 20, 50],
    hint: 'Three neighboring hues clustered within ±30° steps.',
  },
  {
    id: 'hc-4',
    baseHue: 150,
    harmonyType: 'split-complementary',
    angles: [150, 300, 0],
    hint: 'Base hue paired with two hues flanking the opposite 180° pole (±30° around 330°).',
  },
  {
    id: 'hc-5',
    baseHue: 45,
    harmonyType: 'tetradic',
    angles: [45, 135, 225, 315],
    hint: 'Four hues forming a square at 90° intervals around the wheel.',
  },
];
