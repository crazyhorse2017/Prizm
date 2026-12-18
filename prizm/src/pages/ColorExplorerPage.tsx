import { useMemo, useState } from 'react';
import { ColorExportModal } from '../components/export/ColorExportModal.tsx';
import {
  Blend,
  Bookmark,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Layers,
  Pipette,
  Send,
  Shuffle,
  Sliders,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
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
} from '../utils/colorMath.ts';
import { findSimilarColors } from '../data/colorCatalog.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { CustomSlider } from '../components/ui/CustomSlider.tsx';
import type { HarmonyType, HslColor, HwbColor, RgbColor } from '../types/prizm.ts';
import { PageLink } from '../components/ui/PageLink.tsx';

const HARMONY_MODES: { id: HarmonyType; label: string }[] = [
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
    openDmShare,
    requireAuth,
    showToast,
  } = usePrizm();

  const [adjustTab, setAdjustTab] = useState<'hsl' | 'rgb' | 'hwb' | string>('hsl');
  const [harmonyMode, setHarmonyMode] = useState<HarmonyType>('complementary');

  const formats = useMemo(() => getAllColorFormats(activeColor), [activeColor]);
  const [exportOpen, setExportOpen] = useState(false);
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

  const copyFormat = async (label: string, value: string) => {
    await copyTextToClipboard(value);
    showToast(`Copied ${label}: ${value}`);
  };

  const updateHsl = (patch: Partial<HslColor>) => {
    const next = { ...formats.hsl, ...patch };
    setActiveColor(rgbToHex(hslToRgb(next)));
  };

  const updateRgb = (patch: Partial<RgbColor>) => {
    const next = { ...formats.rgb, ...patch };
    setActiveColor(rgbToHex(next));
  };

  const updateHwb = (patch: Partial<HwbColor>) => {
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
      <ColorExportModal open={exportOpen} hex={activeColor} onClose={() => setExportOpen(false)} onDone={(m) => showToast(m, 'success')} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Color Explorer</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">Inspect one color in seven formats, see its harmonies and WCAG ratios, and preview it with color blindness.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
          <button
            type="button"
            onClick={randomizeActiveColor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Shuffle size={14} />
            Random
          </button>
          <button
            type="button"
            onClick={() => openColorPicker(activeColor, setActiveColor)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Pipette size={14} />
            Custom picker
          </button>
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to send colors in encrypted Direct Messages.')) return;
              openDmShare({ type: 'color', hex: activeColor, name: activeColor });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Send size={14} />
            Send in DM
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Download size={14} />
            Export
          </button>
          <button
            type="button"
            onClick={() => saveColorToAccount(activeColor)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Bookmark size={14} />
            Save color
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
              className="w-full p-7 sm:p-9 text-left flex flex-col justify-between min-h-[190px] transition-colors cursor-pointer group prizm-ui-noselect"
              style={{ backgroundColor: activeColor, color: textOnSwatch }}
              title="Click to open Prizm Color Picker"
            >
              <div className="flex items-center justify-between prizm-ui-noselect">
                <span className="text-xs font-medium prizm-swatch-chip prizm-ui-noselect">
                  {info.family} family
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium prizm-ui-noselect">
                  <Pipette size={14} /> Edit color
                </span>
              </div>
              <div className="mt-6">
                <div className="text-4xl sm:text-5xl font-mono font-bold tracking-tight select-text">
                  {activeColor}
                </div>
                <p className="text-sm mt-1.5 max-w-xl select-text">{info.summary}</p>
              </div>
            </button>

            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-[var(--background)]/40">
              {formatCards.map((fc) => (
                <div
                  key={fc.label}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[var(--panel)] hover:bg-[var(--panel-hover)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-secondary)] prizm-ui-noselect">
                      {fc.label}
                    </div>
                    <code className="block font-mono text-xs text-[var(--text)] truncate mt-0.5 select-text">
                      {fc.val}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyFormat(fc.label, fc.val)}
                    aria-label={`Copy ${fc.label}`}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--panel)] cursor-pointer shrink-0 prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <Copy size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive HSL / RGB / HWB Adjusters */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 prizm-ui-noselect">
              <div className="flex items-center gap-2 prizm-ui-noselect">
                <Sliders size={17} className="text-[var(--accent)]" />
                <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">Adjust the color</h2>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-[var(--panel)] prizm-ui-noselect">
                {[
                  { id: 'hsl', label: 'HSL' },
                  { id: 'rgb', label: 'RGB' },
                  { id: 'hwb', label: 'HWB' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdjustTab(t.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer prizm-ui-noselect min-h-10 ${
                      adjustTab === t.id
                        ? 'bg-[var(--panel)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}>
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
                  trackBackground="linear-gradient(90deg, rgb(0, 0, 0), rgb(255, 0, 0))"
                  onChange={(r) => updateRgb({ r })}
                />
                <CustomSlider
                  label="Green Channel"
                  value={formats.rgb.g}
                  min={0}
                  max={255}
                  trackBackground="linear-gradient(90deg, rgb(0, 0, 0), rgb(0, 255, 0))"
                  onChange={(g) => updateRgb({ g })}
                />
                <CustomSlider
                  label="Blue Channel"
                  value={formats.rgb.b}
                  min={0}
                  max={255}
                  trackBackground="linear-gradient(90deg, rgb(0, 0, 0), rgb(0, 0, 255))"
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
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 prizm-ui-noselect">
              <div className="flex items-center gap-2 prizm-ui-noselect">
                <Layers size={17} className="text-[var(--accent)]" />
                <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">Harmonies</h2>
              </div>
              <div className="flex flex-wrap gap-2 prizm-ui-noselect">
                <button
                  type="button"
                  onClick={() => applyHarmonyToPalette(harmonyMode)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
                >
                  Apply to palette
                </button>
                <button
                  type="button"
                  onClick={() =>
                    savePaletteToAccount(harmonyColors, `${harmonyMode} ${activeColor}`)
                  }
                  className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  Save harmony
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4 prizm-ui-noselect">
              {HARMONY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHarmonyMode(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer prizm-ui-noselect min-h-10 ${
                    harmonyMode === m.id
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--background)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}>
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {harmonyColors.map((hex, i) => (
                <div
                  key={`${hex}_${i}`}
                  className="rounded-2xl overflow-hidden outline outline-1 -outline-offset-1 outline-[var(--border)] hover:border-[var(--accent)] transition-colors bg-[var(--background)]"
                >
                  <button
                    type="button"
                    onClick={() => setActiveColor(hex)}
                    aria-label={`Set active color to ${hex}`}
                    className="h-20 w-full block cursor-pointer prizm-ui-noselect"
                    style={{ backgroundColor: hex }}
                  />
                  <div className="p-2.5 bg-[var(--background)] flex items-center justify-between gap-1">
                    <span className="font-mono text-xs font-medium text-[var(--text)] select-text">
                      {hex}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyFormat('HEX', hex)}
                      aria-label={`Copy ${hex}`}
                      className="text-[var(--text-secondary)] hover:text-[var(--accent)] p-1 rounded-md cursor-pointer prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Shades, Tints & Similar Colors */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">
              Tints, shades and similar colors
            </h2>

            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
                Tints (+White)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 prizm-ui-noselect">
                {tints.map((hex) => (
                  <button
                    key={`t_${hex}`}
                    type="button"
                    onClick={() => setActiveColor(hex)}
                    className="h-12 rounded-xl border border-[var(--border)] flex items-end p-1.5 font-mono text-xs font-bold cursor-pointer hover:scale-[1.03] transition-transform prizm-ui-noselect"
                    style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
                  >
                    {hex}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
                Shades (+Black)
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 prizm-ui-noselect">
                {shades.map((hex) => (
                  <button
                    key={`s_${hex}`}
                    type="button"
                    onClick={() => setActiveColor(hex)}
                    className="h-12 rounded-xl border border-[var(--border)] flex items-end p-1.5 font-mono text-xs font-bold cursor-pointer hover:scale-[1.03] transition-transform prizm-ui-noselect"
                    style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
                  >
                    {hex}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
                Closest OKLab Catalog matches
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 prizm-ui-noselect">
                {similar.map((item) => (
                  <button
                    key={item.hex}
                    type="button"
                    onClick={() => setActiveColor(item.hex)}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer text-left prizm-ui-noselect"
                  >
                    <span
                      className="w-8 h-8 rounded-lg shrink-0 border border-white/10"
                      style={{ backgroundColor: item.hex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--text)] truncate">
                        {item.name}
                      </div>
                      <div className="text-xs font-mono text-[var(--text-secondary)]">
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
            <div className="flex items-center gap-2 mb-1 prizm-ui-noselect">
              <Eye size={17} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">
                How it looks with color blindness
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mb-4 select-text">
              Estimated perceptual shift under dichromatic &amp; monochromatic vision models.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {CVD_MODES.map((m) => {
                const simHex = simulateColorblindness(activeColor, m.id);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl overflow-hidden outline outline-1 -outline-offset-1 outline-[var(--border)] bg-[var(--background)]"
                  >
                    <div
                      className="h-16 flex items-end p-2 font-mono text-xs font-bold"
                      style={{ backgroundColor: simHex, color: recommendedTextColor(simHex) }}
                    >
                      <span className="select-text">{simHex}</span>
                    </div>
                    <div className="p-2.5 text-xs font-medium text-[var(--text)] prizm-ui-noselect">
                      {m.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Technical Conversions (7 Formats) */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
            <h2 className="text-base font-bold text-[var(--text)] mb-4 prizm-ui-noselect">
              Every format
            </h2>
            <div className="divide-y divide-[var(--border)] rounded-2xl bg-[var(--background)]">
              {([
                ['HEX (sRGB 24-bit)', formats.strings.hex],
                ['RGB (0 to 255 Channels)', formats.strings.rgb],
                ['HSL (Hue / Sat / Light)', formats.strings.hsl],
                ['HSV / HSB (Hue / Sat / Value)', formats.strings.hsv],
                ['HWB (Hue / Whiteness / Blackness)', formats.strings.hwb],
                ['CMYK (Subtr. Print Estimate)', formats.strings.cmyk],
                ['OKLCH (Perceptual LCH)', formats.strings.oklch],
              ] as [string, string][]).map(([label, val]) => (
                <div
                  key={label}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                >
                  <span className="text-xs font-medium text-[var(--text-secondary)] prizm-ui-noselect">
                    {label}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <code className="font-mono text-xs font-medium text-[var(--text)] select-text">
                      {val}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyFormat(label, val)}
                      aria-label={`Copy ${label}`}
                      className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Explorer Sidebar */}
        <aside className="xl:col-span-4 space-y-5">
          {/* This color & Accessibility */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <h3 className="text-sm font-bold text-[var(--text-secondary)] prizm-ui-noselect">
              This color
            </h3>
            <div className="flex items-center gap-3.5">
              <div
                className="w-14 h-14 rounded-2xl shrink-0 shadow-sm bg-[var(--panel)]"
                style={{ backgroundColor: activeColor }}
              />
              <div>
                <div className="text-lg font-mono font-bold text-[var(--text)] select-text">
                  {activeColor}
                </div>
                <div className="text-xs text-[var(--text-secondary)] select-text">
                  {info.temperature}, {info.brightness}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--panel)] space-y-2.5 text-xs">
              <div className="font-medium text-[var(--text)] flex items-center gap-1.5 prizm-ui-noselect">
                <CheckCircle2 size={14} className="text-[var(--accent)]" />
                Accessibility analysis
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] prizm-ui-noselect">vs White (#FFFFFF)</span>
                <span className="font-mono font-bold text-[var(--text)] select-text">
                  {vsWhite.toFixed(2)}:1 ({wcagLevel(vsWhite)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] prizm-ui-noselect">vs Prizm Dark (#0B0F19)</span>
                <span className="font-mono font-bold text-[var(--text)] select-text">
                  {vsDark.toFixed(2)}:1 ({wcagLevel(vsDark)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)] prizm-ui-noselect">Recommended text</span>
                <span className="font-mono font-bold text-[var(--accent)] select-text">{textOnSwatch}</span>
              </div>
            </div>

            <div className="text-xs text-[var(--text-secondary)] leading-relaxed select-text">
              <strong className="text-[var(--text)] prizm-ui-noselect">Color Information:</strong>{' '}
              {Array.isArray(info.applications) ? info.applications.join(', ') : info.applications}
            </div>
          </div>

          {/* 10 Quick Colors */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 prizm-ui-noselect">
            <h3 className="text-sm font-bold text-[var(--text-secondary)] mb-3 prizm-ui-noselect">
              Quick colors
            </h3>
            <div className="grid grid-cols-5 gap-2 prizm-ui-noselect">
              {QUICK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setActiveColor(hex)}
                  aria-label={`Select quick color ${hex}`}
                  className={`h-10 rounded-md border cursor-pointer prizm-ui-noselect ${
                    activeColor === hex ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Launch Color Mixer + Contrast Shortcut */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 prizm-ui-noselect">
            <h3 className="text-sm font-bold text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
              Open in another tool
            </h3>
            <button
              type="button"
              onClick={() => openColorMixer()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-xs cursor-pointer transition-opacity hover:opacity-90 prizm-ui-noselect min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Blend size={15} />
              Launch Color Mixer
            </button>
            <PageLink
              page="contrast"
              className="w-full py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
            >
              Open in Contrast Checker
            </PageLink>
          </div>
        </aside>
      </div>
    </div>
  );
}
