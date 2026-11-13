import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Copy,
  LayoutTemplate,
  Loader2,
  Paintbrush,
  Pipette,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { HarmonyMoodSuggestion, HarmonyType } from '../types/prizm';
import { HARMONY_MOOD_PRESETS } from '../utils/harmonyAi';
import {
  clamp,
  generateHarmony,
  getAllColorFormats,
  getRecommendedTextColor,
  hexToHsl,
  hslToHex,
  isValidHex,
  normalizeHex,
  rgbToHex,
} from '../utils/colorMath';
import { CustomSelect } from '../components/ui/CustomSelect';

type InputFormat = 'hex' | 'rgb' | 'hsl';

const HARMONY_CHOICES: Array<{ value: HarmonyType; label: string; description: string }> = [
  { value: 'monochromatic', label: 'Monochromatic', description: 'Single hue across lightness & saturation' },
  { value: 'analogous', label: 'Analogous', description: 'Adjacent hues (±30°)' },
  { value: 'complementary', label: 'Complementary', description: 'Opposite hues (+180°)' },
  { value: 'split-complementary', label: 'Split-Complementary', description: 'Base + 150° & 210°' },
  { value: 'triadic', label: 'Triadic', description: 'Equilateral 120° triad' },
  { value: 'tetradic', label: 'Tetradic / Square', description: 'Four 90° balanced hues' },
];

export const ColorHarmonyPage: React.FC = () => {
  const {
    activeColor,
    setActiveColor,
    openColorPicker,
    copyText,
    savePalette,
    saveColor,
    openPaletteInPage,
    showToast,
  } = usePrizm();

  const [baseHex, setBaseHex] = useState(activeColor);
  const [harmonyType, setHarmonyType] = useState<HarmonyType>('triadic');
  const [inputMode, setInputMode] = useState<InputFormat>('hex');

  const [hexDraft, setHexDraft] = useState(activeColor);
  const [rgbDraft, setRgbDraft] = useState(() => getAllColorFormats(activeColor).rgb);
  const [hslDraft, setHslDraft] = useState(() => hexToHsl(activeColor));
  const [inputError, setInputError] = useState<string | null>(null);

  const [selectedMood, setSelectedMood] = useState('Corporate Tech');
  const [customMood, setCustomMood] = useState('');
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodError, setMoodError] = useState<string | null>(null);
  const [moodSuggestion, setMoodSuggestion] = useState<HarmonyMoodSuggestion | null>(null);

  const fetchMoodSuggestion = async (targetBase: string, targetMood: string) => {
    setMoodLoading(true);
    setMoodError(null);
    try {
      const res = await fetch('/api/harmony-mood-suggestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseColor: targetBase,
          mood: targetMood.trim() || 'Corporate Tech',
        }),
      });
      if (!res.ok) {
        throw new Error('Unable to generate mood harmony suggestion.');
      }
      const data = (await res.json()) as HarmonyMoodSuggestion;
      setMoodSuggestion(data);
    } catch (err) {
      setMoodError(err instanceof Error ? err.message : 'Unable to reach Gemini trend engine.');
      showToast('Could not load mood suggestion', 'warning');
    } finally {
      setMoodLoading(false);
    }
  };

  useEffect(() => {
    void fetchMoodSuggestion(baseHex, selectedMood);
    // Load an initial trend-aware mood suggestion on page mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncBase = (hex: string) => {
    const norm = normalizeHex(hex);
    setBaseHex(norm);
    setActiveColor(norm);
    setHexDraft(norm);
    setRgbDraft(getAllColorFormats(norm).rgb);
    setHslDraft(hexToHsl(norm));
    setInputError(null);
  };

  const handleHexInput = (val: string) => {
    setHexDraft(val);
    if (isValidHex(val)) {
      const norm = normalizeHex(val);
      setBaseHex(norm);
      setActiveColor(norm);
      setRgbDraft(getAllColorFormats(norm).rgb);
      setHslDraft(hexToHsl(norm));
      setInputError(null);
    } else {
      setInputError('Enter a valid 3 or 6 digit HEX value.');
    }
  };

  const handleRgbInput = (channel: 'r' | 'g' | 'b', raw: string) => {
    const num = Number(raw);
    const next = { ...rgbDraft, [channel]: Number.isNaN(num) ? 0 : num };
    setRgbDraft(next);
    if (
      Number.isInteger(num) &&
      next.r >= 0 &&
      next.r <= 255 &&
      next.g >= 0 &&
      next.g <= 255 &&
      next.b >= 0 &&
      next.b <= 255
    ) {
      const hex = rgbToHex(next);
      setBaseHex(hex);
      setActiveColor(hex);
      setHexDraft(hex);
      setHslDraft(hexToHsl(hex));
      setInputError(null);
    } else {
      setInputError('RGB channels must stay between 0 and 255.');
    }
  };

  const handleHslInput = (channel: 'h' | 's' | 'l', raw: string) => {
    const num = Number(raw);
    const next = { ...hslDraft, [channel]: Number.isNaN(num) ? 0 : num };
    setHslDraft(next);
    const valid =
      next.h >= 0 && next.h <= 360 && next.s >= 0 && next.s <= 100 && next.l >= 0 && next.l <= 100;
    if (valid) {
      const hex = hslToHex({
        h: clamp(next.h, 0, 360),
        s: clamp(next.s, 0, 100),
        l: clamp(next.l, 0, 100),
      });
      setBaseHex(hex);
      setActiveColor(hex);
      setHexDraft(hex);
      setRgbDraft(getAllColorFormats(hex).rgb);
      setInputError(null);
    } else {
      setInputError('Hue must be 0–360°; Saturation and Lightness 0–100%.');
    }
  };

  const generated = generateHarmony(baseHex, harmonyType);

  // Wheel marker points
  const wheelPoints = generated.map((hex) => {
    const { h, s } = hexToHsl(hex);
    const rad = ((h - 90) * Math.PI) / 180;
    const radius = 32 + (s / 100) * 56;
    return {
      hex,
      x: 110 + Math.cos(rad) * radius,
      y: 110 + Math.sin(rad) * radius,
      hue: h,
    };
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Color Harmony &amp; Advanced Generator
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Enter HEX, RGB, or HSL coordinates and inspect mathematical color wheel relationships
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(generated.join(', '), 'Harmony palette')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
          >
            <Copy size={14} />
            <span>Copy Palette</span>
          </button>
          <button
            type="button"
            onClick={() => savePalette(`${harmonyType} (${baseHex})`, generated, harmonyType)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <BookmarkPlus size={14} />
            <span>Save Palette</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls & Advanced Input */}
        <section className="lg:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Base Color Input
            </h2>
            <button
              type="button"
              onClick={() => openColorPicker(baseHex, syncBase, 'Pick Harmony Base Color')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              <Pipette size={13} />
              <span>Color Picker</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 rounded-xl border border-[var(--border)] shrink-0"
              style={{ backgroundColor: baseHex }}
            />
            <div className="flex-1">
              <div className="text-xs text-[var(--text-secondary)] mb-1">Input Format</div>
              <div className="inline-flex p-1 rounded-lg bg-[var(--panel)] border border-[var(--border)]">
                {(['hex', 'rgb', 'hsl'] as InputFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setInputMode(fmt)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                      inputMode === fmt
                        ? 'text-[var(--accent-contrast)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}
                    style={inputMode === fmt ? { backgroundColor: 'var(--accent)' } : undefined}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {inputMode === 'hex' && (
            <div>
              <label htmlFor="harmony-hex" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                HEX Value
              </label>
              <input
                id="harmony-hex"
                type="text"
                value={hexDraft}
                onChange={(e) => handleHexInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none font-mono text-sm text-[var(--text)]"
                placeholder="#8B75C9"
              />
            </div>
          )}

          {inputMode === 'rgb' && (
            <div className="grid grid-cols-3 gap-2.5">
              {(['r', 'g', 'b'] as const).map((ch) => (
                <div key={ch}>
                  <label htmlFor={`harmony-rgb-${ch}`} className="block text-xs font-medium text-[var(--text-secondary)] mb-1 uppercase">
                    {ch}
                  </label>
                  <input
                    id={`harmony-rgb-${ch}`}
                    type="number"
                    min={0}
                    max={255}
                    value={rgbDraft[ch]}
                    onChange={(e) => handleRgbInput(ch, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none font-mono text-sm text-[var(--text)] tabular-nums"
                  />
                </div>
              ))}
            </div>
          )}

          {inputMode === 'hsl' && (
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="harmony-hsl-h" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  H (°)
                </label>
                <input
                  id="harmony-hsl-h"
                  type="number"
                  min={0}
                  max={360}
                  value={hslDraft.h}
                  onChange={(e) => handleHslInput('h', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none font-mono text-sm text-[var(--text)] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="harmony-hsl-s" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  S (%)
                </label>
                <input
                  id="harmony-hsl-s"
                  type="number"
                  min={0}
                  max={100}
                  value={hslDraft.s}
                  onChange={(e) => handleHslInput('s', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none font-mono text-sm text-[var(--text)] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="harmony-hsl-l" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  L (%)
                </label>
                <input
                  id="harmony-hsl-l"
                  type="number"
                  min={0}
                  max={100}
                  value={hslDraft.l}
                  onChange={(e) => handleHslInput('l', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none font-mono text-sm text-[var(--text)] tabular-nums"
                />
              </div>
            </div>
          )}

          {inputError && <p className="text-xs text-[var(--danger)]">{inputError}</p>}

          <CustomSelect
            label="Harmony System"
            value={harmonyType}
            options={HARMONY_CHOICES}
            onChange={setHarmonyType}
          />
        </section>

        {/* Visual Color Wheel & Resulting Swatches */}
        <section className="lg:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* SVG Chromatic Wheel */}
            <div className="shrink-0">
              <svg width="220" height="220" viewBox="0 0 220 220" aria-label="Color harmony wheel">
                <defs>
                  <radialGradient id="wheel-fade" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="var(--surface)" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="var(--surface)" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {/* 36-segment hue ring */}
                {Array.from({ length: 36 }).map((_, i) => {
                  const a1 = ((i * 10 - 95) * Math.PI) / 180;
                  const a2 = (((i + 1) * 10 - 95) * Math.PI) / 180;
                  const rOuter = 98;
                  const rInner = 64;
                  const x1 = 110 + rOuter * Math.cos(a1);
                  const y1 = 110 + rOuter * Math.sin(a1);
                  const x2 = 110 + rOuter * Math.cos(a2);
                  const y2 = 110 + rOuter * Math.sin(a2);
                  const x3 = 110 + rInner * Math.cos(a2);
                  const y3 = 110 + rInner * Math.sin(a2);
                  const x4 = 110 + rInner * Math.cos(a1);
                  const y4 = 110 + rInner * Math.sin(a1);
                  return (
                    <path
                      key={i}
                      d={`M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`}
                      fill={`hsl(${i * 10}, 78%, 56%)`}
                    />
                  );
                })}
                <circle cx="110" cy="110" r="62" fill="var(--panel)" stroke="var(--border)" strokeWidth="1" />
                {wheelPoints.length >= 2 && (
                  <polygon
                    points={wheelPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="var(--accent)"
                    fillOpacity="0.12"
                    stroke="var(--text)"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />
                )}
                {wheelPoints.map((pt, idx) => (
                  <g key={`${pt.hex}-${idx}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={idx === 0 ? 8 : 6.5}
                      fill={pt.hex}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>
                ))}
              </svg>
            </div>

            <div className="flex-1 space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Active Harmony Geometry
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text)] capitalize">
                {harmonyType.replace('-', ' ')}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {HARMONY_CHOICES.find((c) => c.value === harmonyType)?.description}. Click any
                swatch below to copy its HEX code or save it directly to your collection.
              </p>
              <div className="pt-2 flex flex-wrap gap-2 text-xs font-mono text-[var(--text-secondary)]">
                {wheelPoints.map((pt, idx) => (
                  <span key={`${pt.hex}-deg-${idx}`}>
                    {pt.hex} ({pt.hue}°)
                    {idx < wheelPoints.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {generated.map((hex, idx) => {
              const txt = getRecommendedTextColor(hex);
              return (
                <div
                  key={`${hex}-${idx}`}
                  className="rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--panel)]"
                >
                  <button
                    type="button"
                    onClick={() => syncBase(hex)}
                    className="w-full h-24 p-3 flex flex-col justify-end text-left cursor-pointer"
                    style={{ backgroundColor: hex, color: txt }}
                  >
                    <span className="font-mono text-sm font-bold">{hex}</span>
                    <span className="text-[11px] opacity-85">{getAllColorFormats(hex).formatted.hsl}</span>
                  </button>
                  <div className="p-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(hex, 'HEX')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <Copy size={12} />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveColor(hex)}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* AI-Driven Harmony & Mood Suggestion Module */}
      <section
        className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5"
        aria-label="AI Harmony Mood Suggestion"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkles size={14} />
              <span>AI Trend &amp; Mood Harmony</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text)]">
              Mood-Based Palette Anchored to {baseHex}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Analyzes current design trends around your chosen base color to build a 5-color mood palette and harmony recommendation
            </p>
          </div>

          <button
            type="button"
            disabled={moodLoading}
            onClick={() => void fetchMoodSuggestion(baseHex, customMood.trim() || selectedMood)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            {moodLoading ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
            <span>{moodLoading ? 'Analyzing Trends...' : 'Suggest Mood Palette'}</span>
          </button>
        </div>

        {/* Mood Preset Selector + Custom Mood Prompt */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-8 flex flex-wrap gap-2">
            {HARMONY_MOOD_PRESETS.map((preset) => {
              const active = !customMood.trim() && selectedMood === preset.label;
              return (
                <button
                  key={preset.label}
                  type="button"
                  title={preset.description}
                  onClick={() => {
                    setCustomMood('');
                    setSelectedMood(preset.label);
                    void fetchMoodSuggestion(baseHex, preset.label);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[var(--accent-contrast)]'
                      : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)]'
                  }`}
                  style={active ? { backgroundColor: 'var(--accent)' } : undefined}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <form
            className="lg:col-span-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!customMood.trim()) return;
              void fetchMoodSuggestion(baseHex, customMood.trim());
            }}
          >
            <input
              type="text"
              value={customMood}
              onChange={(e) => setCustomMood(e.target.value)}
              placeholder="Custom mood (e.g. Nordic Fintech)..."
              aria-label="Custom harmony mood prompt"
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text)]"
            />
            <button
              type="submit"
              disabled={!customMood.trim() || moodLoading}
              className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] disabled:opacity-40 cursor-pointer"
            >
              Generate
            </button>
          </form>
        </div>

        {moodError && (
          <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--danger)] text-xs text-[var(--danger)]">
            {moodError}
          </div>
        )}

        {moodSuggestion && (
          <div className="space-y-4 pt-1" data-testid="harmony-mood-result">
            <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-[var(--text)]">
                    {moodSuggestion.moodTitle}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[11px] font-medium capitalize text-[var(--accent)]">
                    {moodSuggestion.recommendedHarmony.replace('-', ' ')} Harmony
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {moodSuggestion.trendInsight}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHarmonyType(moodSuggestion.recommendedHarmony);
                    showToast(
                      `Applied ${moodSuggestion.recommendedHarmony.replace('-', ' ')} harmony to wheel`,
                      'success'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  Apply Harmony Type
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openPaletteInPage(
                      moodSuggestion.colors.map((c) => c.hex),
                      'palette-maker'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <Paintbrush size={12} />
                  <span>Open in Palette Maker</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openPaletteInPage(
                      moodSuggestion.colors.map((c) => c.hex),
                      'design-preview'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <LayoutTemplate size={12} />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    savePalette(
                      moodSuggestion.moodTitle,
                      moodSuggestion.colors.map((c) => c.hex),
                      moodSuggestion.recommendedHarmony
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <BookmarkPlus size={12} />
                  <span>Save Mood Palette</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {moodSuggestion.colors.map((sw, idx) => {
                const txt = getRecommendedTextColor(sw.hex);
                return (
                  <div
                    key={`${sw.hex}-${idx}`}
                    className="rounded-xl bg-[var(--panel)] border border-[var(--border)] overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => copyText(sw.hex, 'HEX')}
                      className="h-24 p-3 flex flex-col justify-between text-left cursor-pointer"
                      style={{ backgroundColor: sw.hex, color: txt }}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wide opacity-85">
                        {sw.role}
                      </span>
                      <span className="font-mono text-sm font-bold">{sw.hex}</span>
                    </button>
                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text)] truncate">
                          {sw.name}
                        </div>
                        <p className="text-[11px] leading-snug text-[var(--text-secondary)] mt-0.5">
                          {sw.reason}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-[var(--border)]">
                        <button
                          type="button"
                          onClick={() => syncBase(sw.hex)}
                          className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                        >
                          Set Base
                        </button>
                        <button
                          type="button"
                          onClick={() => saveColor(sw.hex, sw.name)}
                          className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Save Color
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
