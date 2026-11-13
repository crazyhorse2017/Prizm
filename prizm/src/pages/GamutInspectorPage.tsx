import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Layers,
  Monitor,
  Pipette,
  Printer,
  RotateCcw,
  ScanEye,
  Sparkles,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { OklchColor } from '../types/prizm';
import {
  analyzeGamutAndPrint,
  getAllColorFormats,
  getRecommendedTextColor,
  hexToRgb,
  rgbToOklch,
} from '../utils/colorMath';
import { CustomSlider } from '../components/ui/CustomSlider';

interface GamutPreset {
  name: string;
  note: string;
  oklch: OklchColor;
}

const GAMUT_PRESETS: GamutPreset[] = [
  {
    name: 'Laser Cyan (P3)',
    note: 'Exceeds sRGB blue-green triangle',
    oklch: { l: 78, c: 0.24, h: 196 },
  },
  {
    name: 'Electric Magenta (P3)',
    note: 'Vivid wide-gamut display neon',
    oklch: { l: 66, c: 0.31, h: 328 },
  },
  {
    name: 'Hyper Emerald (P3)',
    note: 'High-chroma P3 green outside sRGB',
    oklch: { l: 76, c: 0.28, h: 145 },
  },
  {
    name: 'Solar Tangerine (P3)',
    note: 'Vibrant Display-P3 orange',
    oklch: { l: 71, c: 0.24, h: 42 },
  },
  {
    name: 'Ultra Spectral Violet',
    note: 'Exceeds both sRGB and Display-P3',
    oklch: { l: 55, c: 0.36, h: 292 },
  },
  {
    name: 'Safe sRGB Studio Violet',
    note: 'Fits cleanly inside sRGB & print',
    oklch: { l: 59, c: 0.13, h: 288 },
  },
];

export const GamutInspectorPage: React.FC = () => {
  const { activeColor, setActiveColor, openColorPicker, copyText, saveColor, showToast } = usePrizm();

  const [oklch, setOklch] = useState<OklchColor>(() => rgbToOklch(hexToRgb(activeColor)));

  // Sync if user changes activeColor externally when clicking Sync or picking
  const syncFromActive = () => {
    const next = rgbToOklch(hexToRgb(activeColor));
    setOklch(next);
    showToast(`Synced OKLCH from ${activeColor}`, 'default');
  };

  useEffect(() => {
    const activeOklch = rgbToOklch(hexToRgb(activeColor));
    setOklch(activeOklch);
  }, [activeColor]);

  const analysis = analyzeGamutAndPrint(activeColor, oklch);
  const srgbFormats = getAllColorFormats(analysis.srgbFallbackHex);
  const boundaryPct = Math.min(100, (analysis.maxSrgbChroma / 0.4) * 100);
  const currentChromaPct = Math.min(100, (oklch.c / 0.4) * 100);

  const progressiveCss = `.element {\n  /* Gamut-clipped sRGB fallback */\n  color: ${analysis.srgbFallbackHex};\n  /* Wide-gamut OKLCH & Display-P3 */\n  color: ${analysis.oklchCss};\n}\n\n@supports (color: color(display-p3 1 1 1)) {\n  .element-p3 {\n    color: ${analysis.p3Css};\n  }\n}`;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
            <ScanEye size={15} />
            <span>Wide-Gamut &amp; Print Proofing Lab</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Gamut Inspector
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Detect when an OKLCH coordinate leaves the sRGB gamut and compare the intended wide-gamut color against its sRGB fallback and CMYK print shift
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              openColorPicker(
                analysis.srgbFallbackHex,
                (hex) => setActiveColor(hex),
                'Pick Base Color for Gamut Inspection'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Pipette size={14} />
            <span>Pick sRGB Color</span>
          </button>
          <button
            type="button"
            onClick={syncFromActive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Reset to Active ({activeColor})</span>
          </button>
          <button
            type="button"
            onClick={() => saveColor(analysis.srgbFallbackHex)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <span>Save Fallback HEX</span>
          </button>
        </div>
      </header>

      {/* Out-of-Gamut Status Banner */}
      <section
        data-testid="gamut-inspector-banner"
        className="rounded-2xl bg-[var(--surface)] border p-5 flex flex-wrap items-center justify-between gap-4"
        style={{
          borderColor: analysis.inSrgbGamut
            ? 'color-mix(in srgb, var(--success) 45%, var(--border))'
            : 'color-mix(in srgb, var(--warning) 55%, var(--border))',
        }}
      >
        <div className="flex items-start gap-3">
          {analysis.inSrgbGamut ? (
            <CheckCircle2 size={20} className="text-[var(--success)] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={20} className="text-[var(--warning)] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-[var(--text)]">
                {analysis.inSrgbGamut
                  ? 'Inside sRGB Color Space'
                  : analysis.inP3Gamut
                    ? 'Out of sRGB Gamut · Inside Display-P3'
                    : 'Out of Display-P3 & sRGB Gamut'}
              </span>
              <span
                data-testid="gamut-inspector-badge"
                className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold"
                style={{
                  backgroundColor: analysis.inSrgbGamut
                    ? 'color-mix(in srgb, var(--success) 16%, transparent)'
                    : 'color-mix(in srgb, var(--warning) 18%, transparent)',
                  color: analysis.inSrgbGamut ? 'var(--success)' : 'var(--warning)',
                }}
              >
                {analysis.inSrgbGamut
                  ? 'Exact sRGB Match'
                  : `Chroma clipped by ${analysis.chromaClipped.toFixed(3)}`}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {analysis.inSrgbGamut
                ? `All linear sRGB channels sit within [0, 1] (${analysis.linearSrgb.r}, ${analysis.linearSrgb.g}, ${analysis.linearSrgb.b}). Standard 8-bit displays render this color without clipping.`
                : `Linear sRGB exceeds [0, 1] (${analysis.linearSrgb.r}, ${analysis.linearSrgb.g}, ${analysis.linearSrgb.b}). Standard sRGB screens clamp Chroma from ${oklch.c.toFixed(3)} down to ${analysis.mappedChroma.toFixed(3)}.`}
            </p>
          </div>
        </div>

        <div className="font-mono text-xs text-[var(--text-secondary)] bg-[var(--panel)] border border-[var(--border)] rounded-xl px-3.5 py-2 tabular-nums">
          Max sRGB Chroma @ L{oklch.l}% H{oklch.h}°: <strong className="text-[var(--text)]">{analysis.maxSrgbChroma.toFixed(3)}</strong>
        </div>
      </section>

      {/* Main Side-by-Side Comparison Stage */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Intended OKLCH / Display-P3 */}
        <div
          data-testid="gamut-card-intended"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden flex flex-col"
        >
          <div
            className="h-44 p-5 flex flex-col justify-between border-b border-[var(--border)]"
            style={{
              backgroundColor: analysis.p3Css,
              color: getRecommendedTextColor(analysis.srgbFallbackHex),
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-black/25 text-white backdrop-blur-xs">
                <Monitor size={12} />
                <span>Intended Wide-Gamut</span>
              </span>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-black/25 text-white">
                {analysis.inSrgbGamut ? 'sRGB Native' : analysis.inP3Gamut ? 'Display-P3' : 'Ultra-Wide OKLCH'}
              </span>
            </div>
            <div>
              <div className="font-mono text-lg font-bold">{analysis.oklchCss}</div>
              <div className="font-mono text-xs opacity-90 mt-0.5">{analysis.p3Css}</div>
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Perceptual OKLCH</span>
                <span className="font-mono text-[var(--text)]">
                  L {oklch.l}% · C {oklch.c.toFixed(3)} · H {oklch.h}°
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Display-P3 RGB</span>
                <span className="font-mono text-[var(--text)]">
                  {analysis.p3Channels.r}, {analysis.p3Channels.g}, {analysis.p3Channels.b}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyText(analysis.oklchCss, 'OKLCH CSS')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <Copy size={12} />
                <span>Copy OKLCH</span>
              </button>
              <button
                type="button"
                onClick={() => copyText(analysis.p3Css, 'Display-P3 CSS')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <Copy size={12} />
                <span>Copy P3</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Gamut-Clipped sRGB Fallback */}
        <div
          data-testid="gamut-card-srgb"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden flex flex-col"
        >
          <div
            className="h-44 p-5 flex flex-col justify-between border-b border-[var(--border)]"
            style={{
              backgroundColor: analysis.srgbFallbackHex,
              color: getRecommendedTextColor(analysis.srgbFallbackHex),
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-black/25 text-white backdrop-blur-xs">
                <Layers size={12} />
                <span>sRGB Gamut-Clipped Fallback</span>
              </span>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-black/25 text-white">
                {analysis.inSrgbGamut ? 'Unclipped' : 'Mapped'}
              </span>
            </div>
            <div>
              <div className="font-mono text-lg font-bold">{analysis.srgbFallbackHex}</div>
              <div className="font-mono text-xs opacity-90 mt-0.5">{srgbFormats.formatted.rgb}</div>
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Mapped Chroma</span>
                <span className="font-mono text-[var(--text)]">
                  {analysis.mappedChroma.toFixed(3)} ({analysis.chromaClipped > 0 ? `-${analysis.chromaClipped.toFixed(3)}` : '0 loss'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Linear sRGB Channels</span>
                <span className="font-mono text-[var(--text)]">
                  {analysis.linearSrgb.r} / {analysis.linearSrgb.g} / {analysis.linearSrgb.b}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyText(analysis.srgbFallbackHex, 'sRGB HEX')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <Copy size={12} />
                <span>Copy HEX</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveColor(analysis.srgbFallbackHex)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <span>Set Active</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 3: CMYK Print Shift */}
        <div
          data-testid="gamut-card-cmyk"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden flex flex-col"
        >
          <div
            className="h-44 p-5 flex flex-col justify-between border-b border-[var(--border)]"
            style={{
              backgroundColor: analysis.printProofHex,
              color: getRecommendedTextColor(analysis.printProofHex),
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-black/25 text-white backdrop-blur-xs">
                <Printer size={12} />
                <span>CMYK Print Shift</span>
              </span>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-black/25 text-white">
                ΔE {analysis.printDeltaE} ({analysis.printShiftLabel})
              </span>
            </div>
            <div>
              <div className="font-mono text-lg font-bold">{analysis.printProofHex}</div>
              <div className="font-mono text-xs opacity-90 mt-0.5">
                cmyk({analysis.cmyk.c}%, {analysis.cmyk.m}%, {analysis.cmyk.y}%, {analysis.cmyk.k}%)
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Coated Press Shift</span>
                <span className="font-mono text-[var(--text)]">
                  {analysis.printShiftLabel} (ΔE {analysis.printDeltaE})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Total Ink Coverage (TAC)</span>
                <span
                  className="font-mono font-semibold"
                  style={{
                    color: analysis.totalInkCoverage > 300 ? 'var(--warning)' : 'var(--text)',
                  }}
                >
                  {analysis.totalInkCoverage}% {analysis.totalInkCoverage > 300 ? '(High Ink)' : '(Safe ≤ 300%)'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                copyText(
                  `cmyk(${analysis.cmyk.c}%, ${analysis.cmyk.m}%, ${analysis.cmyk.y}%, ${analysis.cmyk.k}%)`,
                  'CMYK Proof'
                )
              }
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              <Copy size={12} />
              <span>Copy CMYK Ink Breakdown</span>
            </button>
          </div>
        </div>
      </section>

      {/* Interactive OKLCH Controls & Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Interactive OKLCH Gamut Probe
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Push Chroma past the dashed sRGB boundary marker to inspect wide-gamut clipping in real time
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <CustomSlider
              id="gamut-oklch-l"
              label="OKLCH Lightness (L)"
              value={Math.round(oklch.l)}
              min={5}
              max={96}
              unit="%"
              trackBackground={`linear-gradient(to right, oklch(5% ${oklch.c} ${oklch.h}), oklch(55% ${oklch.c} ${oklch.h}), oklch(96% ${oklch.c} ${oklch.h}))`}
              onChange={(l) => setOklch((prev) => ({ ...prev, l }))}
            />

            <div className="space-y-2">
              <CustomSlider
                id="gamut-oklch-c"
                label="OKLCH Chroma (C × 1000)"
                value={Math.round(oklch.c * 1000)}
                min={0}
                max={400}
                trackBackground={`linear-gradient(to right, oklch(${oklch.l}% 0 ${oklch.h}), oklch(${oklch.l}% 0.2 ${oklch.h}), oklch(${oklch.l}% 0.4 ${oklch.h}))`}
                onChange={(val) => setOklch((prev) => ({ ...prev, c: Number((val / 1000).toFixed(3)) }))}
              />

              {/* Visual sRGB Gamut Boundary Indicator Bar */}
              <div className="relative h-5 rounded-lg bg-[var(--panel)] border border-[var(--border)] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${boundaryPct}%`,
                    backgroundColor: 'color-mix(in srgb, var(--success) 24%, transparent)',
                  }}
                />
                <div
                  title={`Max sRGB Chroma: ${analysis.maxSrgbChroma}`}
                  className="absolute top-0 bottom-0 w-0.5 bg-[var(--text)]"
                  style={{ left: `${boundaryPct}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-white shadow"
                  style={{
                    left: `calc(${currentChromaPct}% - 5px)`,
                    backgroundColor: analysis.inSrgbGamut ? 'var(--success)' : 'var(--warning)',
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>0.000 (Neutral)</span>
                <span className="font-mono text-[var(--text)]">
                  sRGB Limit ≈ {analysis.maxSrgbChroma.toFixed(3)}
                </span>
                <span>0.400 (Ultra-Wide)</span>
              </div>
            </div>

            <CustomSlider
              id="gamut-oklch-h"
              label="OKLCH Hue Angle (H)"
              value={Math.round(oklch.h)}
              min={0}
              max={360}
              unit="°"
              trackBackground="linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
              onChange={(h) => setOklch((prev) => ({ ...prev, h }))}
            />
          </div>

          <div className="pt-2 border-t border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text)]">
                Progressive Wide-Gamut CSS Snippet
              </span>
              <button
                type="button"
                onClick={() => copyText(progressiveCss, 'Wide-Gamut CSS')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs text-[var(--text)] cursor-pointer"
              >
                <Copy size={11} />
                <span>Copy</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-[11px] font-mono text-[var(--text)] overflow-x-auto leading-relaxed">
              {progressiveCss}
            </pre>
          </div>
        </section>

        {/* Presets Sidebar */}
        <section className="lg:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent)]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                Wide-Gamut Test Presets
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any preset to jump directly into Display-P3 or ultra-wide OKLCH extremes
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {GAMUT_PRESETS.map((preset) => {
              const info = analyzeGamutAndPrint('#8B75C9', preset.oklch);
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setOklch(preset.oklch)}
                  className="w-full p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center shrink-0">
                    <span
                      className="w-8 h-8 rounded-l-lg border border-black/20"
                      style={{ backgroundColor: info.p3Css }}
                      title="Intended Display-P3"
                    />
                    <span
                      className="w-8 h-8 rounded-r-lg border border-l-0 border-black/20"
                      style={{ backgroundColor: info.srgbFallbackHex }}
                      title="sRGB Fallback"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text)] truncate">
                        {preset.name}
                      </span>
                      <span
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: info.inSrgbGamut
                            ? 'color-mix(in srgb, var(--success) 16%, transparent)'
                            : 'color-mix(in srgb, var(--warning) 18%, transparent)',
                          color: info.inSrgbGamut ? 'var(--success)' : 'var(--warning)',
                        }}
                      >
                        {info.inSrgbGamut ? 'sRGB' : info.inP3Gamut ? 'P3' : 'Ultra'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {preset.note}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
