import React, { useEffect, useState } from 'react';
import {
  Blend,
  BookmarkPlus,
  Check,
  Copy,
  Eye,
  Monitor,
  Pipette,
  Printer,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { QUICK_PRESET_COLORS, usePrizm } from '../context/PrizmContext';
import type { ColorblindnessType, HarmonyType } from '../types/prizm';
import {
  analyzeGamutAndPrint,
  describeColor,
  generateHarmony,
  generateShades,
  generateSimilarColors,
  generateTints,
  getAllColorFormats,
  getContrastRatio,
  getRecommendedTextColor,
  getWcagRating,
  hslToHex,
  hwbToRgb,
  rgbToHex,
  simulateColorblindness,
} from '../utils/colorMath';
import { CustomSlider } from '../components/ui/CustomSlider';
import { OklchScaleStrip } from '../components/ui/OklchScaleStrip';

type AdjustTab = 'hsl' | 'rgb' | 'hwb';

const HARMONY_OPTIONS: Array<{ id: HarmonyType; label: string }> = [
  { id: 'complementary', label: 'Complementary' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'split-complementary', label: 'Split-Complementary' },
  { id: 'tetradic', label: 'Tetradic / Square' },
  { id: 'monochromatic', label: 'Monochromatic' },
];

const CVD_MODES: Array<{ id: ColorblindnessType; label: string; note: string }> = [
  { id: 'normal', label: 'Normal Vision', note: 'Trichromatic baseline' },
  { id: 'deuteranopia', label: 'Deuteranopia', note: 'Green-cone deficiency' },
  { id: 'protanopia', label: 'Protanopia', note: 'Red-cone deficiency' },
  { id: 'tritanopia', label: 'Tritanopia', note: 'Blue-cone deficiency' },
  { id: 'achromatopsia', label: 'Achromatopsia', note: 'Monochrome luminance' },
];

export const ColorExplorerPage: React.FC = () => {
  const {
    activeColor,
    setActiveColor,
    setActivePage,
    openColorPicker,
    openColorMixer,
    copyText,
    copyShareLink,
    saveColor,
    savePalette,
  } = usePrizm();

  const [adjustTab, setAdjustTab] = useState<AdjustTab>('hsl');
  const [harmonyType, setHarmonyType] = useState<HarmonyType>('complementary');
  const [cvdMode, setCvdMode] = useState<ColorblindnessType>('normal');

  const formats = getAllColorFormats(activeColor);
  const [probeChroma, setProbeChroma] = useState<number | null>(null);

  useEffect(() => {
    setProbeChroma(null);
  }, [activeColor]);

  const effectiveOklch =
    probeChroma !== null
      ? { l: formats.oklch.l, c: Number(probeChroma.toFixed(3)), h: formats.oklch.h }
      : undefined;
  const gamutInfo = analyzeGamutAndPrint(activeColor, effectiveOklch);

  const info = describeColor(activeColor);
  const contrastText = getRecommendedTextColor(activeColor);

  const contrastWhite = getContrastRatio(activeColor, '#FFFFFF');
  const contrastBlack = getContrastRatio(activeColor, '#000000');
  const ratingWhite = getWcagRating(contrastWhite);
  const ratingBlack = getWcagRating(contrastBlack);

  const harmonyColors = generateHarmony(activeColor, harmonyType);
  const tints = generateTints(activeColor, 5);
  const shades = generateShades(activeColor, 5);
  const similarColors = generateSimilarColors(activeColor, 6);
  const simulatedActive = simulateColorblindness(activeColor, cvdMode);
  const simulatedHarmony = harmonyColors.map((c) => simulateColorblindness(c, cvdMode));

  const formatCards = [
    { label: 'HEX', value: formats.formatted.hex },
    { label: 'RGB', value: formats.formatted.rgb },
    { label: 'HSL', value: formats.formatted.hsl },
    { label: 'CMYK', value: formats.formatted.cmyk },
    { label: 'OKLCH', value: formats.formatted.oklch },
    { label: 'HWB', value: formats.formatted.hwb },
  ];

  const technicalRows = [
    { space: 'HEX (sRGB 8-bit)', value: formats.formatted.hex },
    { space: 'RGB (0–255)', value: formats.formatted.rgb },
    { space: 'HSL (Cylindrical)', value: formats.formatted.hsl },
    { space: 'HSV / HSB', value: formats.formatted.hsv },
    { space: 'HWB (Hue-Whiteness-Blackness)', value: formats.formatted.hwb },
    { space: 'CMYK (Subtractive Approx.)', value: formats.formatted.cmyk },
    { space: 'OKLCH (Perceptual)', value: formats.formatted.oklch },
  ];

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Main Explorer Workspace */}
      <div className="xl:col-span-8 space-y-6">
        {/* Page Header + Primary Swatch */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold text-[var(--text)]">Color Explorer</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Inspect color spaces, adjust channels, test accessibility, and generate harmonies
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyShareLink({ page: 'explorer', color: activeColor })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 size={14} />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => saveColor(activeColor)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookmarkPlus size={14} />
                <span>Save Color</span>
              </button>
              <button
                type="button"
                onClick={() => openColorMixer([activeColor, harmonyColors[harmonyColors.length - 1] ?? '#16A8D9'])}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <Blend size={14} />
                <span>Open Color Mixer</span>
              </button>
            </div>
          </div>

          {/* Large Main Interactive Swatch */}
          <button
            type="button"
            data-testid="explorer-main-swatch"
            onClick={() =>
              openColorPicker(activeColor, (hex) => setActiveColor(hex), 'Choose Explorer Color')
            }
            className="w-full h-52 rounded-2xl border border-[var(--border)] p-6 flex flex-col justify-between text-left transition-transform hover:scale-[1.005] cursor-pointer"
            style={{ backgroundColor: activeColor, color: contrastText }}
          >
            <div className="flex items-center justify-between w-full">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-black/20 backdrop-blur-xs text-white">
                <Pipette size={13} />
                <span>Choose a color</span>
              </span>
              <span className="font-mono text-xs opacity-85">
                {info.family} · {info.temperature}
              </span>
            </div>

            <div>
              <div className="font-mono text-3xl font-bold tracking-tight" data-testid="explorer-active-hex">
                {formats.hex}
              </div>
              <div className="font-mono text-xs opacity-90 mt-1">
                {formats.formatted.rgb} · {formats.formatted.hsl}
              </div>
            </div>
          </button>

          {/* Copyable Value Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {formatCards.map((item) => (
              <div
                key={item.label}
                className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => copyText(item.value, item.label)}
                    aria-label={`Copy ${item.label}`}
                    className="shrink-0 px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Copy size={11} />
                    <span>Copy</span>
                  </button>
                </div>
                <div className="font-mono text-xs font-semibold text-[var(--text)] break-all">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Color Adjustments (HSL / RGB / HWB Tabs) */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Color Adjustments
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tune channels in real time across HSL, RGB, or HWB spaces
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Color adjustment mode"
              className="inline-flex p-1 rounded-xl bg-[var(--panel)] border border-[var(--border)]"
            >
              {(['hsl', 'rgb', 'hwb'] as AdjustTab[]).map((tab) => {
                const active = adjustTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setAdjustTab(tab)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition-colors cursor-pointer ${
                      active
                        ? 'text-[var(--accent-contrast)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}
                    style={active ? { backgroundColor: 'var(--accent)' } : undefined}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          {adjustTab === 'hsl' && (
            <div className="space-y-4">
              <CustomSlider
                id="hsl-h"
                label="Hue"
                value={formats.hsl.h}
                min={0}
                max={360}
                unit="°"
                trackBackground="linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
                onChange={(h) => setActiveColor(hslToHex({ ...formats.hsl, h }))}
              />
              <CustomSlider
                id="hsl-s"
                label="Saturation"
                value={formats.hsl.s}
                min={0}
                max={100}
                unit="%"
                trackBackground={`linear-gradient(to right, ${hslToHex({ h: formats.hsl.h, s: 0, l: formats.hsl.l })}, ${hslToHex({ h: formats.hsl.h, s: 100, l: formats.hsl.l })})`}
                onChange={(s) => setActiveColor(hslToHex({ ...formats.hsl, s }))}
              />
              <CustomSlider
                id="hsl-l"
                label="Lightness"
                value={formats.hsl.l}
                min={0}
                max={100}
                unit="%"
                trackBackground={`linear-gradient(to right, #000000, ${hslToHex({ h: formats.hsl.h, s: formats.hsl.s, l: 50 })}, #FFFFFF)`}
                onChange={(l) => setActiveColor(hslToHex({ ...formats.hsl, l }))}
              />
            </div>
          )}

          {adjustTab === 'rgb' && (
            <div className="space-y-4">
              <CustomSlider
                id="rgb-r"
                label="Red"
                value={formats.rgb.r}
                min={0}
                max={255}
                trackBackground="linear-gradient(to right, rgb(0, 0, 0), rgb(255, 0, 0))"
                onChange={(r) => setActiveColor(rgbToHex({ ...formats.rgb, r }))}
              />
              <CustomSlider
                id="rgb-g"
                label="Green"
                value={formats.rgb.g}
                min={0}
                max={255}
                trackBackground="linear-gradient(to right, rgb(0, 0, 0), rgb(0, 255, 0))"
                onChange={(g) => setActiveColor(rgbToHex({ ...formats.rgb, g }))}
              />
              <CustomSlider
                id="rgb-b"
                label="Blue"
                value={formats.rgb.b}
                min={0}
                max={255}
                trackBackground="linear-gradient(to right, rgb(0, 0, 0), rgb(0, 0, 255))"
                onChange={(b) => setActiveColor(rgbToHex({ ...formats.rgb, b }))}
              />
            </div>
          )}

          {adjustTab === 'hwb' && (
            <div className="space-y-4">
              <CustomSlider
                id="hwb-h"
                label="Hue"
                value={formats.hwb.h}
                min={0}
                max={360}
                unit="°"
                trackBackground="linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
                onChange={(h) => setActiveColor(rgbToHex(hwbToRgb({ ...formats.hwb, h })))}
              />
              <CustomSlider
                id="hwb-w"
                label="Whiteness"
                value={formats.hwb.w}
                min={0}
                max={100}
                unit="%"
                trackBackground="linear-gradient(to right, #000000, #FFFFFF)"
                onChange={(w) => setActiveColor(rgbToHex(hwbToRgb({ ...formats.hwb, w })))}
              />
              <CustomSlider
                id="hwb-b"
                label="Blackness"
                value={formats.hwb.b}
                min={0}
                max={100}
                unit="%"
                trackBackground="linear-gradient(to right, #FFFFFF, #000000)"
                onChange={(b) => setActiveColor(rgbToHex(hwbToRgb({ ...formats.hwb, b })))}
              />
            </div>
          )}
        </section>

        {/* Harmony Generation */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Color Harmony
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Angular wheel relationships derived from {formats.hsl.h}° base hue
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                savePalette(`${info.adjective} (${harmonyType})`, harmonyColors, harmonyType)
              }
              className="px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
            >
              Save Harmony Palette
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {HARMONY_OPTIONS.map((opt) => {
              const selected = harmonyType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHarmonyType(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'text-[var(--accent-contrast)]'
                      : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                  style={selected ? { backgroundColor: 'var(--accent)' } : undefined}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {harmonyColors.map((hex, idx) => (
              <div
                key={`${hex}-${idx}`}
                className="rounded-xl bg-[var(--panel)] border border-[var(--border)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setActiveColor(hex)}
                  aria-label={`Set active color to ${hex}`}
                  className="w-full h-20 cursor-pointer block transition-opacity hover:opacity-90"
                  style={{ backgroundColor: hex }}
                />
                <div className="p-2.5 flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-medium text-[var(--text)]">{hex}</span>
                  <button
                    type="button"
                    onClick={() => copyText(hex, 'HEX')}
                    aria-label={`Copy ${hex}`}
                    className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Copy size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tints, Shades & Similar Colors */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Tints &amp; Shades
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Progressive transitions toward pure white (tints) and pure black (shades)
            </p>
            <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
              {[...tints.slice().reverse(), activeColor, ...shades].map((hex, i) => {
                const isBase = i === tints.length;
                return (
                  <button
                    key={`${hex}-${i}`}
                    type="button"
                    title={isBase ? `Base: ${hex}` : hex}
                    aria-label={`Select tint or shade ${hex}`}
                    onClick={() => setActiveColor(hex)}
                    className={`h-14 rounded-lg border transition-transform hover:scale-105 cursor-pointer flex items-end justify-center p-1 ${
                      isBase ? 'border-2 border-[var(--accent)]' : 'border-[var(--border)]'
                    }`}
                    style={{ backgroundColor: hex, color: getRecommendedTextColor(hex) }}
                  >
                    <span className="font-mono text-[9px] font-medium truncate">{hex}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            <h3 className="font-display text-base font-semibold text-[var(--text)]">
              Perceptually Similar Colors (OKLab Distance)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {similarColors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setActiveColor(hex)}
                  className="rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] overflow-hidden text-left cursor-pointer transition-colors"
                >
                  <div className="h-12" style={{ backgroundColor: hex }} />
                  <div className="p-2 font-mono text-xs text-[var(--text)]">{hex}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* OKLCH 50-950 Shade Scale */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6">
          <OklchScaleStrip baseHex={activeColor} />
        </section>

        {/* Wide-Gamut (Display-P3 / OKLCH) & Print Proofing Inspector */}
        <section
          data-testid="wide-gamut-inspector"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Monitor size={18} className="text-[var(--accent)]" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                  Wide-Gamut (Display-P3 / OKLCH) &amp; Print Proofing
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Compare wide-gamut CSS output against gamut-clipped sRGB fallback and coated CMYK press shift
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="gamut-status-badge"
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold"
                style={{
                  backgroundColor: gamutInfo.inSrgbGamut
                    ? 'color-mix(in srgb, var(--success) 16%, transparent)'
                    : 'color-mix(in srgb, var(--warning) 18%, transparent)',
                  color: gamutInfo.inSrgbGamut ? 'var(--success)' : 'var(--warning)',
                }}
              >
                {gamutInfo.inSrgbGamut
                  ? 'Inside sRGB Gamut'
                  : gamutInfo.inP3Gamut
                    ? 'Wide Gamut · Display-P3 (Out of sRGB)'
                    : 'Ultra-Wide OKLCH (Out of P3 & sRGB)'}
              </span>
              <button
                type="button"
                onClick={() => setActivePage('gamut-inspector')}
                className="px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] cursor-pointer"
              >
                Open Full Gamut Inspector →
              </button>
              {probeChroma !== null && (
                <button
                  type="button"
                  onClick={() => setProbeChroma(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] text-[var(--text)] cursor-pointer"
                >
                  <RotateCcw size={11} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="oklch-chroma-probe" className="font-medium text-[var(--text)]">
                OKLCH Chroma Gamut Probe (push chroma to test P3 boundary)
              </label>
              <span className="font-mono font-semibold text-[var(--text)] tabular-nums">
                C = {gamutInfo.oklch.c.toFixed(3)} · L {gamutInfo.oklch.l}% · H {gamutInfo.oklch.h}°
              </span>
            </div>
            <input
              id="oklch-chroma-probe"
              data-testid="oklch-chroma-probe"
              type="range"
              min={0}
              max={0.37}
              step={0.005}
              value={gamutInfo.oklch.c}
              onChange={(e) => setProbeChroma(parseFloat(e.target.value))}
              className="prizm-slider"
              style={{
                background: `linear-gradient(to right, oklch(${gamutInfo.oklch.l}% 0 ${gamutInfo.oklch.h}), oklch(${gamutInfo.oklch.l}% 0.37 ${gamutInfo.oklch.h}))`,
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[var(--panel)] border border-[var(--border)] overflow-hidden">
              <div
                className="h-20 p-3 flex items-end justify-between"
                style={{
                  backgroundColor: gamutInfo.p3Css,
                  color: getRecommendedTextColor(gamutInfo.srgbFallbackHex),
                }}
              >
                <span className="text-[11px] font-semibold">Display-P3 / OKLCH</span>
                <span className="font-mono text-[10px] opacity-90">
                  {gamutInfo.inSrgbGamut ? 'Native' : 'Wide'}
                </span>
              </div>
              <div className="p-3 space-y-2">
                <div className="font-mono text-[11px] text-[var(--text)] break-all">
                  {gamutInfo.oklchCss}
                </div>
                <div className="font-mono text-[10px] text-[var(--text-secondary)] break-all">
                  {gamutInfo.p3Css}
                </div>
                <button
                  type="button"
                  onClick={() => copyText(gamutInfo.p3Css, 'Display-P3 color')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[10px] font-medium text-[var(--text)] cursor-pointer"
                >
                  <Copy size={10} />
                  <span>Copy P3 CSS</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--panel)] border border-[var(--border)] overflow-hidden">
              <div
                className="h-20 p-3 flex items-end justify-between"
                style={{
                  backgroundColor: gamutInfo.srgbFallbackHex,
                  color: getRecommendedTextColor(gamutInfo.srgbFallbackHex),
                }}
              >
                <span className="text-[11px] font-semibold">sRGB Gamut-Clipped</span>
                <span className="font-mono text-[11px] font-bold">{gamutInfo.srgbFallbackHex}</span>
              </div>
              <div className="p-3 space-y-1.5 text-xs">
                <div className="font-medium text-[var(--text)]">Safe Web Fallback</div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {gamutInfo.inSrgbGamut
                    ? 'Fits inside standard sRGB without chroma compression.'
                    : 'Chroma binary-searched to nearest in-gamut sRGB boundary preserving hue & lightness.'}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--panel)] border border-[var(--border)] overflow-hidden">
              <div
                className="h-20 p-3 flex items-end justify-between"
                style={{
                  backgroundColor: gamutInfo.printProofHex,
                  color: getRecommendedTextColor(gamutInfo.printProofHex),
                }}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                  <Printer size={12} />
                  <span>CMYK Print Proof</span>
                </span>
                <span className="font-mono text-[11px] font-bold">{gamutInfo.printProofHex}</span>
              </div>
              <div className="p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--text)]">
                    Shift: {gamutInfo.printShiftLabel} (ΔE {gamutInfo.printDeltaE})
                  </span>
                  <span
                    className="font-mono text-[10px]"
                    style={{
                      color: gamutInfo.totalInkCoverage > 300 ? 'var(--warning)' : 'var(--text-secondary)',
                    }}
                  >
                    Ink {gamutInfo.totalInkCoverage}%
                  </span>
                </div>
                <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                  C{gamutInfo.cmyk.c}% M{gamutInfo.cmyk.m}% Y{gamutInfo.cmyk.y}% K{gamutInfo.cmyk.k}%
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Colorblindness Simulation */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Eye size={18} className="text-[var(--accent)]" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                  Colorblindness Simulation
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Machado–Oliveira–Fernandes linear sRGB vision deficiency matrices
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CVD_MODES.map((m) => {
              const selected = cvdMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCvdMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'text-[var(--accent-contrast)]'
                      : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                  style={selected ? { backgroundColor: 'var(--accent)' } : undefined}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2">
              <div className="text-xs text-[var(--text-secondary)]">Original Active Color</div>
              <div
                className="h-16 rounded-lg border border-[var(--border)] flex items-end p-3 font-mono text-xs font-semibold"
                style={{ backgroundColor: activeColor, color: contrastText }}
              >
                {activeColor}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2">
              <div className="text-xs text-[var(--text-secondary)]">
                Simulated ({CVD_MODES.find((m) => m.id === cvdMode)?.label})
              </div>
              <div
                className="h-16 rounded-lg border border-[var(--border)] flex items-end p-3 font-mono text-xs font-semibold"
                style={{
                  backgroundColor: simulatedActive,
                  color: getRecommendedTextColor(simulatedActive),
                }}
              >
                {simulatedActive}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-[var(--text-secondary)]">
              Simulated Active Harmony Swatches
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {simulatedHarmony.map((hex, i) => (
                <div
                  key={`${hex}-${i}`}
                  className="h-12 rounded-lg border border-[var(--border)] flex items-center justify-center font-mono text-xs font-medium"
                  style={{ backgroundColor: hex, color: getRecommendedTextColor(hex) }}
                >
                  {hex}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Accessibility & Technical Conversions */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Accessibility */}
          <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Accessibility Analysis
            </h2>
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <div className="text-xs text-[var(--text-secondary)]">Contrast vs White (#FFFFFF)</div>
                  <div className="font-mono text-lg font-bold text-[var(--text)] tabular-nums">
                    {contrastWhite}:1
                  </div>
                </div>
                <span
                  className="text-xs font-semibold"
                  style={{
                    color: ratingWhite.aaNormal ? 'var(--success)' : ratingWhite.aaLarge ? 'var(--warning)' : 'var(--danger)',
                  }}
                >
                  {ratingWhite.aaNormal ? 'Pass' : ratingWhite.aaLarge ? 'Large Only' : 'Fail'} · {ratingWhite.label}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between">
                <div>
                  <div className="text-xs text-[var(--text-secondary)]">Contrast vs Black (#000000)</div>
                  <div className="font-mono text-lg font-bold text-[var(--text)] tabular-nums">
                    {contrastBlack}:1
                  </div>
                </div>
                <span
                  className="text-xs font-semibold"
                  style={{
                    color: ratingBlack.aaNormal ? 'var(--success)' : ratingBlack.aaLarge ? 'var(--warning)' : 'var(--danger)',
                  }}
                >
                  {ratingBlack.aaNormal ? 'Pass' : ratingBlack.aaLarge ? 'Large Only' : 'Fail'} · {ratingBlack.label}
                </span>
              </div>

              <div
                className="p-4 rounded-xl border border-[var(--border)] flex items-center justify-between"
                style={{ backgroundColor: activeColor, color: contrastText }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Check size={15} />
                  <span>Recommended Text Color</span>
                </div>
                <span className="font-mono text-sm font-bold">{contrastText}</span>
              </div>
            </div>
          </div>

          {/* Technical Conversions */}
          <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Technical Conversions
            </h2>
            <div className="divide-y divide-[var(--border)]">
              {technicalRows.map((row) => (
                <div
                  key={row.space}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-[var(--text-secondary)]">{row.space}</span>
                  <span className="font-mono font-medium text-[var(--text)] tabular-nums">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Right Explorer Sidebar */}
      <aside className="xl:col-span-4 space-y-6 xl:sticky xl:top-6">
        {/* Current Color Summary */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[var(--text)]">
            Current Color Summary
          </h2>
          <div className="flex items-center gap-3.5">
            <div
              className="w-14 h-14 rounded-xl border border-[var(--border)] shrink-0"
              style={{ backgroundColor: activeColor }}
            />
            <div className="min-w-0">
              <div className="font-mono text-base font-bold text-[var(--text)]">{formats.hex}</div>
              <div className="text-xs text-[var(--text-secondary)]">{info.adjective}</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Click the main swatch above to open the custom Prizm picker, or tune HSL/RGB/HWB channels
            directly.
          </p>
        </section>

        {/* Color Information */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[var(--text)]">
            Color Information
          </h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{info.summary}</p>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Color Family</div>
              <div className="text-sm font-semibold text-[var(--text)] mt-0.5">{info.family}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Temperature</div>
              <div className="text-sm font-semibold text-[var(--text)] mt-0.5">{info.temperature}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Brightness</div>
              <div className="text-sm font-semibold text-[var(--text)] mt-0.5">{info.brightness}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Saturation</div>
              <div className="text-sm font-semibold text-[var(--text)] mt-0.5">{info.saturationLabel}</div>
            </div>
          </div>
        </section>

        {/* Quick Colors */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[var(--text)]">Quick Colors</h2>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_PRESET_COLORS.map((preset) => {
              const isSelected = activeColor === preset.hex;
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setActiveColor(preset.hex)}
                  className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--panel)] border-[var(--accent)]'
                      : 'bg-[var(--panel)] border-[var(--border)] hover:border-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-md border border-[var(--border)] shrink-0"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span className="text-xs font-medium text-[var(--text)] truncate">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Color Mixer Entry Card */}
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent)]" />
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Blend in Color Mixer
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Combine {formats.hex} with other quick or custom colors using live percentage sliders.
          </p>
          <button
            type="button"
            onClick={() => openColorMixer([activeColor, '#16A8D9'])}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            Open Color Mixer
          </button>
        </section>
      </aside>
    </div>
  );
};
