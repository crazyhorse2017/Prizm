import { useMemo, useState } from 'react';
import {
  Blend,
  Bookmark,
  CheckCircle2,
  Copy,
  Eye,
  Layers,
  Pipette,
  Shuffle,
  Sliders,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import {
  contrastRatio,
  describeColor,
  generateHarmony,
  generateTintsAndShades,
  getAllColorFormats,
  hslToRgb,
  hwbToRgb,
  recommendedTextColor,
  rgbToHex,
  simulateColorblindness,
  wcagLevel,
} from '../utils/colorMath.js';
import { findSimilarColors } from '../data/colorCatalog.js';
import { copyTextToClipboard } from '../utils/exportHelpers.js';
import { CustomSlider } from '../components/ui/CustomSlider.jsx';

const HARMONY_MODES = [
  { id: 'complementary', label: 'Complementary' },
  { id: 'analogous', label: 'Analogous' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'split-complementary', label: 'Split Comp' },
  { id: 'tetradic', label: 'Tetradic' },
  { id: 'monochromatic', label: 'Monochromatic' },
];

const CVD_MODES = [
  { id: 'normal', label: 'Trichromatic (Normal)' },
  { id: 'protanopia', label: 'Protanopia (No Red)' },
  { id: 'deuteranopia', label: 'Deuteranopia (No Green)' },
  { id: 'tritanopia', label: 'Tritanopia (No Blue)' },
  { id: 'achromatopsia', label: 'Achromatopsia (Mono)' },
];

const QUICK_COLORS = [
  '#8B75C9',
  '#E0AF68',
  '#65BFA5',
  '#E58B72',
  '#75A9D6',
  '#16A8D9',
  '#DC143C',
  '#10B981',
  '#F59E0B',
  '#0B0F19',
];

export function ColorExplorerPage() {
  const {
    activeColor,
    setActiveColor,
    openColorPicker,
    openColorMixer,
    randomizeActiveColor,
    saveColorToAccount,
    savePaletteToAccount,
    applyHarmonyToPalette,
    navigate,
    showToast,
  } = usePrizm();

  const [adjustTab, setAdjustTab] = useState('hsl');
  const [harmonyMode, setHarmonyMode] = useState('complementary');

  const formats = useMemo(() => getAllColorFormats(activeColor), [activeColor]);
  const info = useMemo(() => describeColor(activeColor), [activeColor]);
  const harmonyColors = useMemo(
    () => generateHarmony(activeColor, harmonyMode),
    [activeColor, harmonyMode]
  );
  const tintShadeScale = useMemo(() => generateTintsAndShades(activeColor), [activeColor]);
  const tints = tintShadeScale.slice(0, 5);
  const shades = tintShadeScale.slice(6, 11);
  const similar = useMemo(() => findSimilarColors(activeColor, 6), [activeColor]);

  const textOnSwatch = useMemo(() => recommendedTextColor(activeColor), [activeColor]);
  const vsWhite = useMemo(() => contrastRatio(activeColor, '#FFFFFF'), [activeColor]);
  const vsDark = useMemo(() => contrastRatio(activeColor, '#0B0F19'), [activeColor]);

  const copyFormat = async (label, value) => {
    await copyTextToClipboard(value);
    showToast(`Copied ${label}: ${value}`);
  };

  const updateHsl = (patch) => {
    const next = { ...formats.hsl, ...patch };
    setActiveColor(rgbToHex(hslToRgb(next)));
  };

  const updateRgb = (patch) => {
    const next = { ...formats.rgb, ...patch };
    setActiveColor(rgbToHex(next));
  };

  const updateHwb = (patch) => {
    const next = { ...formats.hwb, ...patch };
    setActiveColor(rgbToHex(hwbToRgb(next)));
  };

  const formatCards = [
    { label: 'HEX', val: formats.strings.hex },
    { label: 'RGB', val: formats.strings.rgb },
    { label: 'HSL', val: formats.strings.hsl },
    { label: 'HSV', val: formats.strings.hsv },
    { label: 'HWB', val: formats.strings.hwb },
    { label: 'CMYK', val: formats.strings.cmyk },
  ];

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Color Explorer</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Real-time mathematical inspection across 7 formats, harmonies, WCAG ratios, and Machado CVD simulation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={randomizeActiveColor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            <Shuffle size={14} />
            Random
          </button>
          <button
            type="button"
            onClick={() => openColorPicker(activeColor, setActiveColor)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            <Pipette size={14} />
            Custom Picker
          </button>
          <button
            type="button"
            onClick={() => saveColorToAccount(activeColor)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Bookmark size={14} />
            Save Color
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Main Column */}
        <div className="xl:col-span-8 space-y-6">
          {/* Main Interactive Swatch + 6 Copyable Formats */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-lg">
            <button
              type="button"
              onClick={() => openColorPicker(activeColor, setActiveColor)}
              className="w-full p-7 sm:p-9 text-left flex flex-col justify-between min-h-[190px] transition-colors cursor-pointer group"
              style={{ backgroundColor: activeColor, color: textOnSwatch }}
              title="Click to open Prizm Color Picker"
            >
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-black/15 backdrop-blur-sm">
                  {info.family} Family &middot; Click to Pick
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium opacity-80 group-hover:opacity-100">
                  <Pipette size={14} /> Edit Color
                </span>
              </div>
              <div className="mt-6">
                <div className="text-4xl sm:text-5xl font-mono font-extrabold tracking-tight">
                  {activeColor}
                </div>
                <p className="text-sm opacity-90 mt-1.5 max-w-xl">{info.summary}</p>
              </div>
            </button>

            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-[var(--background)]/40">
              {formatCards.map((fc) => (
                <button
                  key={fc.label}
                  type="button"
                  onClick={() => copyFormat(fc.label, fc.val)}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      {fc.label}
                    </div>
                    <div className="font-mono text-xs text-[var(--text)] truncate mt-0.5">
                      {fc.val}
                    </div>
                  </div>
                  <Copy size={13} className="shrink-0 text-[var(--text-secondary)]" />
                </button>
              ))}
            </div>
          </div>

          {/* Interactive HSL / RGB / HWB Adjusters */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2">
                <Sliders size={17} className="text-[var(--accent)]" />
                <h2 className="text-base font-bold text-[var(--text)]">Interactive Adjusters</h2>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                {[
                  { id: 'hsl', label: 'HSL' },
                  { id: 'rgb', label: 'RGB' },
                  { id: 'hwb', label: 'HWB' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdjustTab(t.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      adjustTab === t.id
                        ? 'bg-[var(--panel)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {adjustTab === 'hsl' && (
              <div className="space-y-4">
                <CustomSlider
                  label="Hue"
                  value={formats.hsl.h}
                  min={0}
                  max={359}
                  unit="°"
                  trackBackground="linear-gradient(90deg, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
                  onChange={(h) => updateHsl({ h })}
                />
                <CustomSlider
                  label="Saturation"
                  value={formats.hsl.s}
                  min={0}
                  max={100}
                  unit="%"
                  trackBackground={`linear-gradient(90deg, #808080, ${rgbToHex(hslToRgb({ h: formats.hsl.h, s: 100, l: 50 }))})`}
                  onChange={(s) => updateHsl({ s })}
                />
                <CustomSlider
                  label="Lightness"
                  value={formats.hsl.l}
                  min={0}
                  max={100}
                  unit="%"
                  trackBackground={`linear-gradient(90deg, #000000, ${rgbToHex(hslToRgb({ h: formats.hsl.h, s: formats.hsl.s, l: 50 }))}, #FFFFFF)`}
                  onChange={(l) => updateHsl({ l })}
                />
              </div>
            )}

            {adjustTab === 'rgb' && (
              <div className="space-y-4">
                <CustomSlider
                  label="Red Channel"
                  value={formats.rgb.r}
                  min={0}
                  max={255}
                  trackBackground={`linear-gradient(90deg, rgb(0,${formats.rgb.g},${formats.rgb.b}), rgb(255,${formats.rgb.g},${formats.rgb.b}))`}
                  onChange={(r) => updateRgb({ r })}
                />
                <CustomSlider
                  label="Green Channel"
                  value={formats.rgb.g}
                  min={0}
                  max={255}
                  trackBackground={`linear-gradient(90deg, rgb(${formats.rgb.r},0,${formats.rgb.b}), rgb(${formats.rgb.r},255,${formats.rgb.b}))`}
                  onChange={(g) => updateRgb({ g })}
                />
                <CustomSlider
                  label="Blue Channel"
                  value={formats.rgb.b}
                  min={0}
                  max={255}
                  trackBackground={`linear-gradient(90deg, rgb(${formats.rgb.r},${formats.rgb.g},0), rgb(${formats.rgb.r},${formats.rgb.g},255))`}
                  onChange={(b) => updateRgb({ b })}
                />
              </div>
            )}

            {adjustTab === 'hwb' && (
              <div className="space-y-4">
                <CustomSlider
                  label="Hue"
                  value={formats.hwb.h}
                  min={0}
                  max={359}
                  unit="°"
                  trackBackground="linear-gradient(90deg, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
                  onChange={(h) => updateHwb({ h })}
                />
                <CustomSlider
                  label="Whiteness"
                  value={formats.hwb.w}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(w) => updateHwb({ w })}
                />
                <CustomSlider
                  label="Blackness"
                  value={formats.hwb.b}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(b) => updateHwb({ b })}
                />
              </div>
            )}
          </section>

          {/* Harmonies */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Layers size={17} className="text-[var(--accent)]" />
                <h2 className="text-base font-bold text-[var(--text)]">Color Harmonies</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyHarmonyToPalette(harmonyMode)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  Apply to Palette
                </button>
                <button
                  type="button"
                  onClick={() =>
                    savePaletteToAccount(harmonyColors, `${harmonyMode} ${activeColor}`)
                  }
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  Save Harmony
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4">
              {HARMONY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHarmonyMode(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    harmonyMode === m.id
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--background)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {harmonyColors.map((hex, i) => (
                <button
                  key={`${hex}_${i}`}
                  type="button"
                  onClick={() => setActiveColor(hex)}
                  className="rounded-2xl overflow-hidden border border-[var(--border)] hover:scale-[1.02] transition-transform cursor-pointer text-left"
                >
                  <div className="h-20 w-full" style={{ backgroundColor: hex }} />
                  <div className="p-2.5 bg-[var(--background)] flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[var(--text)]">{hex}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        copyFormat('HEX', hex);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          copyFormat('HEX', hex);
                        }
                      }}
                      className="text-[var(--text-secondary)] hover:text-[var(--accent)] p-0.5"
                    >
                      <Copy size={12} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Shades, Tints & Similar Colors */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[var(--text)]">Tints, Shades &amp; Similar Pigments</h2>

            <div>
              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                Tints (+White)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {tints.map((hex) => (
                  <button
                    key={`t_${hex}`}
                    type="button"
                    onClick={() => setActiveColor(hex)}
                    className="h-12 rounded-xl border border-[var(--border)] flex items-end p-1.5 font-mono text-[10px] font-bold cursor-pointer hover:scale-[1.03] transition-transform"
                    style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
                  >
                    {hex}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                Shades (+Black)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {shades.map((hex) => (
                  <button
                    key={`s_${hex}`}
                    type="button"
                    onClick={() => setActiveColor(hex)}
                    className="h-12 rounded-xl border border-[var(--border)] flex items-end p-1.5 font-mono text-[10px] font-bold cursor-pointer hover:scale-[1.03] transition-transform"
                    style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
                  >
                    {hex}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                Closest OKLab Catalog Matches
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {similar.map((item) => (
                  <button
                    key={item.hex}
                    type="button"
                    onClick={() => setActiveColor(item.hex)}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer text-left"
                  >
                    <span
                      className="w-8 h-8 rounded-lg shrink-0 border border-white/10"
                      style={{ backgroundColor: item.hex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                        {item.hex}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Machado Color Blindness Simulation */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-1">
              <Eye size={17} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--text)]">
                Color Blindness Simulation (Machado–Oliveira–Fernandes)
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mb-4">
              Estimated perceptual shift under dichromatic &amp; monochromatic vision models.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {CVD_MODES.map((m) => {
                const simHex = simulateColorblindness(activeColor, m.id);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--background)]"
                  >
                    <div
                      className="h-16 flex items-end p-2 font-mono text-[11px] font-bold"
                      style={{ backgroundColor: simHex, color: recommendedTextColor(simHex) }}
                    >
                      {simHex}
                    </div>
                    <div className="p-2.5 text-[11px] font-medium text-[var(--text)]">
                      {m.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Technical Conversions (7 Formats) */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <h2 className="text-base font-bold text-[var(--text)] mb-4">
              Technical Color-Space Conversions
            </h2>
            <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--background)]">
              {[
                ['HEX (sRGB 24-bit)', formats.strings.hex],
                ['RGB (0–255 Channels)', formats.strings.rgb],
                ['HSL (Hue / Sat / Light)', formats.strings.hsl],
                ['HSV / HSB (Hue / Sat / Value)', formats.strings.hsv],
                ['HWB (Hue / Whiteness / Blackness)', formats.strings.hwb],
                ['CMYK (Subtr. Print Estimate)', formats.strings.cmyk],
                ['OKLCH (Perceptual LCH)', formats.strings.oklch],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                >
                  <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
                  <button
                    type="button"
                    onClick={() => copyFormat(label, val)}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {val}
                    <Copy size={12} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Explorer Sidebar */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Current Color Summary & Accessibility */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Current Color Summary
            </h3>
            <div className="flex items-center gap-3.5">
              <div
                className="w-14 h-14 rounded-2xl border border-[var(--border)] shrink-0 shadow-sm"
                style={{ backgroundColor: activeColor }}
              />
              <div>
                <div className="text-lg font-mono font-bold text-[var(--text)]">{activeColor}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {info.temperature} &middot; {info.brightness}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2.5 text-xs">
              <div className="font-semibold text-[var(--text)] flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[var(--accent)]" />
                Accessibility Analysis
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">vs White (#FFFFFF)</span>
                <span className="font-mono font-bold text-[var(--text)]">
                  {vsWhite.toFixed(2)}:1 ({wcagLevel(vsWhite)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">vs Prizm Dark (#0B0F19)</span>
                <span className="font-mono font-bold text-[var(--text)]">
                  {vsDark.toFixed(2)}:1 ({wcagLevel(vsDark)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Recommended Text</span>
                <span className="font-mono font-bold text-[var(--accent)]">{textOnSwatch}</span>
              </div>
            </div>

            <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[var(--text)]">Color Information:</strong> {info.applications}
            </div>
          </div>

          {/* 10 Quick Colors */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
              Quick Colors
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {QUICK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setActiveColor(hex)}
                  aria-label={`Select quick color ${hex}`}
                  className={`h-10 rounded-xl border transition-transform hover:scale-105 cursor-pointer ${
                    activeColor === hex ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Launch Color Mixer + Contrast Shortcut */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
              Studio Instruments
            </h3>
            <button
              type="button"
              onClick={() => openColorMixer()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-xs cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Blend size={15} />
              Launch Color Mixer
            </button>
            <button
              type="button"
              onClick={() => navigate('contrast')}
              className="w-full py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-semibold text-[var(--text)] cursor-pointer"
            >
              Open in Contrast Checker &rarr;
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
