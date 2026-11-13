import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Blend,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  Target,
  XCircle,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { HarmonyType } from '../types/prizm';
import { CustomSlider } from '../components/ui/CustomSlider';
import {
  getRecommendedTextColor,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  oklchToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
} from '../utils/colorMath';
import {
  evaluateContrastRescue,
  evaluateSwatchMatch,
  HARMONY_CHALLENGES,
} from '../utils/colorChallenges';

const TARGET_SWATCHES = ['#16A8D9', '#E58B72', '#65BFA5', '#8B75C9', '#D6A85F'];

const CONTRAST_RESCUE_PAIRS = [
  { label: 'Pastel Lavender on White', fg: '#C8B8F2', bg: '#F4F6FA' },
  { label: 'Muted Slate on Dark Navy', fg: '#39465E', bg: '#0B0F19' },
  { label: 'Soft Coral on Cream', fg: '#F59B82', bg: '#FFF7ED' },
];

const HARMONY_QUIZ_CHOICES: Array<{ id: HarmonyType; label: string }> = [
  { id: 'complementary', label: 'Complementary' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'split-complementary', label: 'Split-Complementary' },
  { id: 'tetradic', label: 'Tetradic / Square' },
];

export const ColorTheoryPage: React.FC = () => {
  const { openColorMixer, openInExplorer } = usePrizm();

  const [mainTab, setMainTab] = useState<'theory' | 'challenges'>('theory');

  // Interactive RGB Explorer inside Theory
  const [rgb, setRgb] = useState({ r: 22, g: 168, b: 217 });
  const currentHex = rgbToHex(rgb);
  const currentHsl = rgbToHsl(rgb);

  // Interactive HEX example toggle
  const [hexFocus, setHexFocus] = useState('#16A8D9');
  const hexParsed = hexToRgb(hexFocus);
  const rPair = hexFocus.slice(1, 3);
  const gPair = hexFocus.slice(3, 5);
  const bPair = hexFocus.slice(5, 7);

  // Challenge 1: Target Swatch Match
  const [targetIdx, setTargetIdx] = useState(0);
  const [matchMode, setMatchMode] = useState<'hsl' | 'oklch'>('hsl');
  const [attemptHsl, setAttemptHsl] = useState({ h: 210, s: 65, l: 52 });
  const [attemptOklch, setAttemptOklch] = useState({ l: 64, c: 0.14, h: 230 });
  const targetHex = TARGET_SWATCHES[targetIdx % TARGET_SWATCHES.length];
  const attemptHex =
    matchMode === 'hsl'
      ? hslToHex(attemptHsl)
      : rgbToHex(oklchToRgb(attemptOklch));
  const matchEval = evaluateSwatchMatch(targetHex, attemptHex);

  // Challenge 2: Contrast Rescue Lab
  const [rescueIdx, setRescueIdx] = useState(0);
  const rescuePair = CONTRAST_RESCUE_PAIRS[rescueIdx % CONTRAST_RESCUE_PAIRS.length];
  const [rescueFg, setRescueFg] = useState(rescuePair.fg);
  const rescueFgHsl = hexToHsl(rescueFg);
  const rescueEval = evaluateContrastRescue(rescueFg, rescuePair.bg);

  // Challenge 3: Harmony Wheel Quiz
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<HarmonyType | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const currentQuiz = HARMONY_CHALLENGES[quizIdx % HARMONY_CHALLENGES.length];

  const handleQuizAnswer = (choice: HarmonyType) => {
    if (selectedQuizAnswer !== null) return;
    setSelectedQuizAnswer(choice);
    if (choice === currentQuiz.harmonyType) {
      setQuizScore((s) => s + 1);
      setQuizStreak((s) => s + 1);
    } else {
      setQuizStreak(0);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
            <BookOpen size={15} />
            <span>Prizm Education</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[var(--text)] [text-wrap:balance]">
            Color Theory, Systems &amp; Interactive Challenges
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-3xl">
            Understand how digital screens emit light, how hexadecimal numbers encode 8-bit channels,
            and practice chromatic matching, contrast rescue, and wheel geometry.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Color theory section view"
          className="inline-flex p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'theory'}
            onClick={() => setMainTab('theory')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              mainTab === 'theory' ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
            }`}
            style={mainTab === 'theory' ? { backgroundColor: 'var(--accent)' } : undefined}
          >
            Theory &amp; Math
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'challenges'}
            onClick={() => setMainTab('challenges')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              mainTab === 'challenges' ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
            }`}
            style={mainTab === 'challenges' ? { backgroundColor: 'var(--accent)' } : undefined}
          >
            <Target size={13} />
            <span>Interactive Challenges</span>
          </button>
        </div>
      </header>

      {mainTab === 'challenges' ? (
        <div className="space-y-6" data-testid="theory-challenges-panel">
          {/* Challenge 1: Target Swatch Match */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text)]">
                  Challenge 1 · Target Swatch Match
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Tune HSL or OKLCH sliders to match the target swatch above 90% perceptual accuracy
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex p-1 rounded-lg bg-[var(--panel)] border border-[var(--border)]">
                  {(['hsl', 'oklch'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMatchMode(m);
                        if (m === 'oklch') {
                          setAttemptOklch(rgbToOklch(hexToRgb(attemptHex)));
                        } else {
                          setAttemptHsl(hexToHsl(attemptHex));
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-semibold uppercase cursor-pointer ${
                        matchMode === m ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
                      }`}
                      style={matchMode === m ? { backgroundColor: 'var(--accent)' } : undefined}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setTargetIdx((i) => (i + 1) % TARGET_SWATCHES.length)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>New Target</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 grid grid-cols-2 gap-3">
                <div
                  className="h-32 rounded-2xl border border-[var(--border)] p-3.5 flex flex-col justify-between"
                  style={{ backgroundColor: targetHex, color: getRecommendedTextColor(targetHex) }}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                    Target
                  </span>
                  <span className="font-mono text-xs font-bold">
                    {matchEval.passed ? targetHex : 'Match Me'}
                  </span>
                </div>
                <div
                  className="h-32 rounded-2xl border border-[var(--border)] p-3.5 flex flex-col justify-between"
                  style={{ backgroundColor: attemptHex, color: getRecommendedTextColor(attemptHex) }}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                    Your Mix
                  </span>
                  <span className="font-mono text-xs font-bold">{attemptHex}</span>
                </div>
                <div className="col-span-2 p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">
                    Perceptual Accuracy ({matchEval.distance} OKLab Δ)
                  </span>
                  <span
                    className="font-mono font-bold inline-flex items-center gap-1"
                    style={{ color: matchEval.passed ? 'var(--success)' : 'var(--accent)' }}
                  >
                    {matchEval.passed && <CheckCircle2 size={13} />}
                    <span>{matchEval.accuracyPercent}%</span>
                  </span>
                </div>
              </div>

              <div className="md:col-span-7 space-y-3">
                {matchMode === 'hsl' ? (
                  <>
                    <CustomSlider
                      id="challenge-hsl-h"
                      label="Hue"
                      value={attemptHsl.h}
                      min={0}
                      max={360}
                      unit="°"
                      trackBackground="linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
                      onChange={(h) => setAttemptHsl((p) => ({ ...p, h }))}
                    />
                    <CustomSlider
                      id="challenge-hsl-s"
                      label="Saturation"
                      value={attemptHsl.s}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(s) => setAttemptHsl((p) => ({ ...p, s }))}
                    />
                    <CustomSlider
                      id="challenge-hsl-l"
                      label="Lightness"
                      value={attemptHsl.l}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(l) => setAttemptHsl((p) => ({ ...p, l }))}
                    />
                  </>
                ) : (
                  <>
                    <CustomSlider
                      id="challenge-oklch-l"
                      label="OKLCH Lightness (L)"
                      value={Math.round(attemptOklch.l)}
                      min={10}
                      max={95}
                      unit="%"
                      onChange={(l) => setAttemptOklch((p) => ({ ...p, l }))}
                    />
                    <CustomSlider
                      id="challenge-oklch-c"
                      label="Chroma (C × 1000)"
                      value={Math.round(attemptOklch.c * 1000)}
                      min={0}
                      max={280}
                      onChange={(v) => setAttemptOklch((p) => ({ ...p, c: v / 1000 }))}
                    />
                    <CustomSlider
                      id="challenge-oklch-h"
                      label="Hue Angle (H)"
                      value={Math.round(attemptOklch.h)}
                      min={0}
                      max={360}
                      unit="°"
                      trackBackground="linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
                      onChange={(h) => setAttemptOklch((p) => ({ ...p, h }))}
                    />
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Challenge 2 & 3 Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Challenge 2: Contrast Rescue Lab */}
            <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text)]">
                    Challenge 2 · Contrast Rescue Lab
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Fix a failing UI card by tuning text lightness until it clears WCAG AA (4.5:1)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (rescueIdx + 1) % CONTRAST_RESCUE_PAIRS.length;
                    setRescueIdx(nextIdx);
                    setRescueFg(CONTRAST_RESCUE_PAIRS[nextIdx].fg);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs text-[var(--text)] cursor-pointer shrink-0"
                >
                  <RefreshCw size={11} />
                  <span>Next Pair</span>
                </button>
              </div>

              <div
                className="rounded-xl border border-[var(--border)] p-5 space-y-1.5"
                style={{ backgroundColor: rescuePair.bg, color: rescueFg }}
              >
                <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  {rescuePair.label}
                </div>
                <div className="font-display text-lg font-bold">
                  Accessible UI typography starts with contrast.
                </div>
                <div className="font-mono text-xs">
                  FG {rescueFg} on BG {rescuePair.bg}
                </div>
              </div>

              <CustomSlider
                id="challenge-rescue-l"
                label="Adjust Foreground Lightness"
                value={rescueFgHsl.l}
                min={4}
                max={96}
                unit="%"
                onChange={(l) => setRescueFg(hslToHex({ ...rescueFgHsl, l }))}
              />

              <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-[var(--text)]">
                  Current Ratio: {rescueEval.ratio}:1
                </span>
                <span
                  className="inline-flex items-center gap-1 font-semibold"
                  style={{ color: rescueEval.passesAA ? 'var(--success)' : 'var(--danger)' }}
                >
                  {rescueEval.passesAA ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  <span>
                    {rescueEval.passesAAA
                      ? 'WCAG AAA Rescued!'
                      : rescueEval.passesAA
                        ? 'WCAG AA Rescued!'
                        : 'Still Failing (< 4.5:1)'}
                  </span>
                </span>
              </div>
            </section>

            {/* Challenge 3: Harmony Wheel Quiz */}
            <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text)]">
                    Challenge 3 · Harmony Wheel Quiz
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Identify the angular color harmony plotted on the 360° wheel
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono text-xs text-[var(--text)]">
                  <Award size={13} className="text-[var(--accent)]" />
                  <span>{quizScore} pts · {quizStreak} streak</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                {/* SVG Color Wheel Diagram */}
                <svg viewBox="0 0 180 180" className="w-40 h-40 shrink-0">
                  <circle cx="90" cy="90" r="76" fill="none" stroke="var(--border)" strokeWidth="14" />
                  {Array.from({ length: 12 }).map((_, i) => {
                    const deg = i * 30;
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const x = 90 + Math.cos(rad) * 76;
                    const y = 90 + Math.sin(rad) * 76;
                    return (
                      <circle
                        key={`ring-${deg}`}
                        cx={x}
                        cy={y}
                        r="5"
                        fill={hslToHex({ h: deg, s: 78, l: 56 })}
                        opacity="0.45"
                      />
                    );
                  })}
                  {/* Lines from center to active harmony angles */}
                  {currentQuiz.angles.map((deg) => {
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const x = 90 + Math.cos(rad) * 60;
                    const y = 90 + Math.sin(rad) * 60;
                    const col = hslToHex({ h: deg, s: 82, l: 58 });
                    return (
                      <g key={`marker-${deg}`}>
                        <line x1="90" y1="90" x2={x} y2={y} stroke={col} strokeWidth="2.5" />
                        <circle cx={x} cy={y} r="9" fill={col} stroke="#FFFFFF" strokeWidth="2" />
                      </g>
                    );
                  })}
                  <circle cx="90" cy="90" r="5" fill="var(--text)" />
                </svg>

                <div className="flex-1 w-full space-y-2">
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    Angles: {currentQuiz.angles.map((a) => `${a}°`).join(' · ')}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {HARMONY_QUIZ_CHOICES.map((opt) => {
                      const isPicked = selectedQuizAnswer === opt.id;
                      const isCorrect = opt.id === currentQuiz.harmonyType;
                      let borderCol = 'var(--border)';
                      if (selectedQuizAnswer !== null) {
                        if (isCorrect) borderCol = 'var(--success)';
                        else if (isPicked) borderCol = 'var(--danger)';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleQuizAnswer(opt.id)}
                          className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border text-left text-xs font-medium text-[var(--text)] flex items-center justify-between cursor-pointer"
                          style={{ borderColor: borderCol }}
                        >
                          <span>{opt.label}</span>
                          {selectedQuizAnswer !== null && isCorrect && (
                            <CheckCircle2 size={13} className="text-[var(--success)]" />
                          )}
                          {selectedQuizAnswer !== null && isPicked && !isCorrect && (
                            <XCircle size={13} className="text-[var(--danger)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {selectedQuizAnswer !== null && (
                <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--text-secondary)]">{currentQuiz.hint}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedQuizAnswer(null);
                      setQuizIdx((i) => (i + 1) % HARMONY_CHALLENGES.length);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                  >
                    Next Wheel
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <>

      {/* Section 1: RGB Additive Color System + Interactive Mixer Launcher */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-xl font-bold text-[var(--text)]">
              1. The RGB Additive Color System
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Electronic displays produce color by adding <strong className="text-[var(--text)]">Red</strong>,{' '}
              <strong className="text-[var(--text)]">Green</strong>, and{' '}
              <strong className="text-[var(--text)]">Blue</strong> light channels. Each channel uses
              8-bit storage (<span className="font-mono">2⁸ = 256</span> steps), spanning{' '}
              <span className="font-mono">0–255</span>. Combining all three channels produces{' '}
              <span className="font-mono">256 × 256 × 256 = 16,777,216</span> possible colors.
            </p>
          </div>

          <button
            type="button"
            data-testid="theory-launch-rgb-mixer"
            onClick={() => openColorMixer(['#FF0000', '#00FF00', '#0000FF'])}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Blend size={15} />
            <span>Launch RGB in Color Mixer</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-4">
            <CustomSlider
              id="theory-r"
              label="Red Channel"
              value={rgb.r}
              min={0}
              max={255}
              trackBackground="linear-gradient(to right, rgb(0, 0, 0), rgb(255, 0, 0))"
              onChange={(r) => setRgb((p) => ({ ...p, r }))}
            />
            <CustomSlider
              id="theory-g"
              label="Green Channel"
              value={rgb.g}
              min={0}
              max={255}
              trackBackground="linear-gradient(to right, rgb(0, 0, 0), rgb(0, 255, 0))"
              onChange={(g) => setRgb((p) => ({ ...p, g }))}
            />
            <CustomSlider
              id="theory-b"
              label="Blue Channel"
              value={rgb.b}
              min={0}
              max={255}
              trackBackground="linear-gradient(to right, rgb(0, 0, 0), rgb(0, 0, 255))"
              onChange={(b) => setRgb((p) => ({ ...p, b }))}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: 'Red', val: { r: 255, g: 0, b: 0 } },
                { label: 'Green', val: { r: 0, g: 255, b: 0 } },
                { label: 'Blue', val: { r: 0, g: 0, b: 255 } },
                { label: 'Magenta', val: { r: 255, g: 0, b: 255 } },
              ].map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setRgb(ex.val)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono text-[var(--text)] cursor-pointer"
                >
                  {ex.label}: rgb({ex.val.r}, {ex.val.g}, {ex.val.b})
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div
              className="h-40 rounded-2xl border border-[var(--border)] p-5 flex flex-col justify-end"
              style={{
                backgroundColor: currentHex,
                color: getRecommendedTextColor(currentHex),
              }}
            >
              <div className="font-mono text-2xl font-bold">{currentHex}</div>
              <div className="font-mono text-xs opacity-90">
                rgb({rgb.r}, {rgb.g}, {rgb.b}) · hsl({currentHsl.h}°, {currentHsl.s}%, {currentHsl.l}%)
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Note: Standard sRGB cannot represent every spectral color perceivable by human cone cells
              (for example, highly saturated laser cyans or deep spectral violets lie outside the sRGB gamut).
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: HEX Notation */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 lg:p-8 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-bold text-[var(--text)]">
            2. Hexadecimal (HEX) Encoding
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            HEX is a compact base-16 notation for RGB using digits <span className="font-mono">0–9</span> and
            letters <span className="font-mono">A–F</span> (where <span className="font-mono">A=10</span> through{' '}
            <span className="font-mono">F=15</span>). Each two-character pair in{' '}
            <span className="font-mono">#RRGGBB</span> encodes one 0–255 channel (<span className="font-mono">00</span> =
            zero intensity, <span className="font-mono">FF</span> = 255 maximum intensity).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['#16A8D9', '#FF00FF', '#8B75C9', '#E58B72'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setHexFocus(normalizeHex(sample))}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                hexFocus === sample
                  ? 'border-[var(--accent)] bg-[var(--panel)] text-[var(--text)]'
                  : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {sample}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          <div
            className="p-4 rounded-xl border border-[var(--border)] flex flex-col justify-between"
            style={{ backgroundColor: hexFocus, color: getRecommendedTextColor(hexFocus) }}
          >
            <span className="text-xs opacity-85">Resulting Color</span>
            <div>
              <div className="font-mono text-lg font-bold">{hexFocus}</div>
              <button
                type="button"
                onClick={() => openInExplorer(hexFocus)}
                className="mt-2 text-xs underline cursor-pointer"
              >
                Inspect in Explorer
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1">
            <div className="text-xs text-[var(--text-secondary)]">Red Byte ({rPair})</div>
            <div className="font-mono text-2xl font-bold text-[var(--text)] tabular-nums">
              {hexParsed.r}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {rPair[0]}×16 + {rPair[1]} = {hexParsed.r} / 255
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1">
            <div className="text-xs text-[var(--text-secondary)]">Green Byte ({gPair})</div>
            <div className="font-mono text-2xl font-bold text-[var(--text)] tabular-nums">
              {hexParsed.g}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {gPair[0]}×16 + {gPair[1]} = {hexParsed.g} / 255
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1">
            <div className="text-xs text-[var(--text-secondary)]">Blue Byte ({bPair})</div>
            <div className="font-mono text-2xl font-bold text-[var(--text)] tabular-nums">
              {hexParsed.b}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {bPair[0]}×16 + {bPair[1]} = {hexParsed.b} / 255
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Wheel Angles & Harmonies */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 lg:p-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text)]">
              3. Wheel Angles &amp; Harmonies
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] mt-1">
              HSL and OKLCH place hues around a 360° circle. Harmonious relationships emerge from
              geometric symmetry on that circle:
            </p>
          </div>
          <div className="max-w-md p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-[var(--text)]">Why OKLCH &amp; WCAG Matter:</strong> Perceptual spaces
            like <span className="font-mono">OKLCH</span> and luminance-based WCAG contrast ratios (1:1 to 21:1)
            correct for true human brightness perception where yellow appears far brighter than deep blue.
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs pt-1">
          {[
            { name: 'Complementary', angle: 'Hue + 180°', note: 'Maximum chromatic opposition across the wheel' },
            { name: 'Analogous', angle: 'Hue ± 30°', note: 'Adjacent low-tension hues found in nature' },
            { name: 'Triadic', angle: 'Hue + 120°, + 240°', note: 'Equilateral triangle across three hue families' },
            { name: 'Split-Complementary', angle: 'Hue + 150°, + 210°', note: 'High contrast softened by flanking the opposite hue' },
            { name: 'Tetradic / Square', angle: 'Hue + 90° intervals', note: 'Four evenly spaced hues at 90° intervals' },
          ].map((item) => (
            <div
              key={item.name}
              className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1.5"
            >
              <div className="font-mono text-[11px] font-semibold text-[var(--accent)]">{item.angle}</div>
              <div className="font-semibold text-[var(--text)]">{item.name}</div>
              <div className="text-[var(--text-secondary)] leading-relaxed">{item.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: RGB vs. RYB Systems with 3-Circle Venn Diagrams */}
      <section
        data-testid="rgb-ryb-venn-section"
        className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 lg:p-8 space-y-6"
      >
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-bold text-[var(--text)]">
            4. RGB vs. RYB Systems
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Digital displays combine emitted light (<strong className="text-[var(--text)]">RGB</strong>),
            whereas studio art education introduces color relationships using a traditional pigment
            wheel (<strong className="text-[var(--text)]">RYB</strong>).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* RGB Additive Light 3-Circle Venn Diagram */}
          <div
            data-testid="venn-diagram-rgb"
            className="rounded-2xl bg-[var(--panel)] border border-[var(--border)] p-5 space-y-4"
          >
            <div className="flex items-baseline justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">RGB</h3>
                <p className="text-xs font-medium text-[var(--text-secondary)]">Additive light</p>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                R + G + B → White
              </span>
            </div>

            <div className="rounded-xl bg-[#05070E] border border-[var(--border)] p-3 flex items-center justify-center">
              <svg
                viewBox="0 0 320 290"
                className="w-full max-w-[300px] h-auto select-none"
                role="img"
                aria-label="RGB additive light 3-circle Venn diagram showing Red, Green, and Blue overlapping into Yellow, Cyan, Magenta, and White"
              >
                <g style={{ isolation: 'isolate' }}>
                  {/* Red light (Top) */}
                  <circle
                    cx="160"
                    cy="104"
                    r="72"
                    fill="#FF0000"
                    style={{ mixBlendMode: 'screen' }}
                  />
                  {/* Green light (Bottom-Left) */}
                  <circle
                    cx="114"
                    cy="182"
                    r="72"
                    fill="#00FF00"
                    style={{ mixBlendMode: 'screen' }}
                  />
                  {/* Blue light (Bottom-Right) */}
                  <circle
                    cx="206"
                    cy="182"
                    r="72"
                    fill="#0000FF"
                    style={{ mixBlendMode: 'screen' }}
                  />
                </g>

                {/* Crisp outer perimeter hairlines */}
                <circle cx="160" cy="104" r="72" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.25" />
                <circle cx="114" cy="182" r="72" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.25" />
                <circle cx="206" cy="182" r="72" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.25" />

                {/* Minimal subtle primary labels */}
                <text
                  x="160"
                  y="21"
                  textAnchor="middle"
                  fill="#FCA5A5"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  R
                </text>
                <text
                  x="27"
                  y="212"
                  textAnchor="middle"
                  fill="#86EFAC"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  G
                </text>
                <text
                  x="293"
                  y="212"
                  textAnchor="middle"
                  fill="#93C5FD"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  B
                </text>
              </svg>
            </div>

            <div className="text-xs leading-relaxed text-[var(--text-secondary)] space-y-1.5">
              <p>
                <strong className="text-[var(--text)]">Red + Green → Yellow</strong>,{' '}
                <strong className="text-[var(--text)]">Green + Blue → Cyan</strong>,{' '}
                <strong className="text-[var(--text)]">Blue + Red → Magenta</strong>, and all three together produce pure{' '}
                <strong className="text-[var(--text)]">White</strong>.
              </p>
              <p>
                Used by LED screens, OLED panels, cameras, and web color encodings (<span className="font-mono">HEX</span>,{' '}
                <span className="font-mono">sRGB</span>, <span className="font-mono">HSL</span>).
              </p>
            </div>
          </div>

          {/* RYB Traditional Pigment Model 3-Circle Venn Diagram */}
          <div
            data-testid="venn-diagram-ryb"
            className="rounded-2xl bg-[var(--panel)] border border-[var(--border)] p-5 space-y-4"
          >
            <div className="flex items-baseline justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">RYB</h3>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Traditional pigment model
                </p>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                R + Y + B → Dark neutral
              </span>
            </div>

            <div className="rounded-xl bg-[#0F1523] border border-[var(--border)] p-3 flex items-center justify-center">
              <svg
                viewBox="0 0 320 290"
                className="w-full max-w-[300px] h-auto select-none"
                role="img"
                aria-label="RYB traditional pigment model 3-circle Venn diagram showing Red, Yellow, and Blue overlapping into Orange, Green, Violet, and muddy brown"
              >
                <defs>
                  <clipPath id="ryb-circle-r">
                    <circle cx="160" cy="104" r="72" />
                  </clipPath>
                  <clipPath id="ryb-circle-y">
                    <circle cx="114" cy="182" r="72" />
                  </clipPath>
                  <clipPath id="ryb-circle-b">
                    <circle cx="206" cy="182" r="72" />
                  </clipPath>
                </defs>

                {/* Base Primaries: Red, Yellow, Blue */}
                <circle cx="160" cy="104" r="72" fill="#DC2626" />
                <circle cx="114" cy="182" r="72" fill="#FACC15" />
                <circle cx="206" cy="182" r="72" fill="#2563EB" />

                {/* Red + Yellow -> Orange */}
                <g clipPath="url(#ryb-circle-r)">
                  <circle cx="114" cy="182" r="72" fill="#F97316" />
                </g>

                {/* Yellow + Blue -> Green */}
                <g clipPath="url(#ryb-circle-y)">
                  <circle cx="206" cy="182" r="72" fill="#16A34A" />
                </g>

                {/* Blue + Red -> Violet / Purple */}
                <g clipPath="url(#ryb-circle-b)">
                  <circle cx="160" cy="104" r="72" fill="#7C3AED" />
                </g>

                {/* All three -> Dark neutral / muddy brown */}
                <g clipPath="url(#ryb-circle-r)">
                  <g clipPath="url(#ryb-circle-y)">
                    <circle cx="206" cy="182" r="72" fill="#5C4033" />
                  </g>
                </g>

                {/* Crisp outer boundaries */}
                <circle cx="160" cy="104" r="72" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1.25" />
                <circle cx="114" cy="182" r="72" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1.25" />
                <circle cx="206" cy="182" r="72" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1.25" />

                {/* Minimal subtle primary labels */}
                <text
                  x="160"
                  y="21"
                  textAnchor="middle"
                  fill="#FCA5A5"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  R
                </text>
                <text
                  x="27"
                  y="212"
                  textAnchor="middle"
                  fill="#FDE047"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  Y
                </text>
                <text
                  x="293"
                  y="212"
                  textAnchor="middle"
                  fill="#93C5FD"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  B
                </text>
              </svg>
            </div>

            <div className="text-xs leading-relaxed text-[var(--text-secondary)] space-y-1.5">
              <p>
                <strong className="text-[var(--text)]">Red + Yellow → Orange</strong>,{' '}
                <strong className="text-[var(--text)]">Yellow + Blue → Green</strong>,{' '}
                <strong className="text-[var(--text)]">Blue + Red → Violet</strong>, and mixing all three trends toward a{' '}
                <strong className="text-[var(--text)]">dark neutral / muddy brown</strong>.
              </p>
              <p>
                <strong className="text-[var(--text)]">Teaching Model Note:</strong> RYB is a traditional
                classroom teaching convention for artist color wheels rather than a physically exact model of
                real pigment absorption; modern colorimetry and commercial printing use{' '}
                <span className="font-mono">CMYK</span> (Cyan, Magenta, Yellow, Key Black).
              </p>
            </div>
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
};
