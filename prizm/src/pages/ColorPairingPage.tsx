import React, { useState } from 'react';
import { Check, Copy, Pipette, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import {
  analyzePaletteAccessibility,
  describeColor,
  getContrastRatio,
  getRecommendedTextColor,
  hexToHsl,
  normalizeHue,
  simulateColorblindness,
} from '../utils/colorMath';

function detectHueRelationship(colors: string[]): string {
  if (colors.length < 2) return 'Single Color';
  const hsls = colors.map((c) => hexToHsl(c));
  const chromatic = hsls.filter((c) => c.s > 12);
  if (chromatic.length < 2) return 'Neutral / Achromatic Pairing';

  const diff = Math.abs(normalizeHue(chromatic[0].h - chromatic[1].h));
  const shortest = Math.min(diff, 360 - diff);
  if (shortest <= 20) return 'Monochromatic / Tonal Shift';
  if (shortest <= 48) return 'Analogous Neighbor';
  if (shortest >= 155) return 'Complementary Tension';
  if (shortest >= 105 && shortest <= 135) return 'Triadic Balance';
  return `Asymmetric Chromatic (${Math.round(shortest)}° separation)`;
}

export const ColorPairingPage: React.FC = () => {
  const { activeColor, openColorPicker, copyText, savePalette } = usePrizm();

  const [pairedColors, setPairedColors] = useState<string[]>([
    activeColor,
    '#16A8D9',
    '#0B0F19',
  ]);

  const analysis = analyzePaletteAccessibility(pairedColors);
  const relationship = detectHueRelationship(pairedColors);

  const addColor = () => {
    if (pairedColors.length >= 5) return;
    openColorPicker('#65BFA5', (hex) => {
      setPairedColors((prev) => [...prev, hex]);
    }, 'Add Color to Pairing');
  };

  const removeColor = (index: number) => {
    if (pairedColors.length <= 2) return;
    setPairedColors((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">Color Pairing</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Evaluate two or more colors for harmony relationship, contrast compatibility, and CVD resilience
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pairedColors.length < 5 && (
            <button
              type="button"
              onClick={addColor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Color</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => savePalette(`Pairing (${pairedColors[0]})`, pairedColors, relationship)}
            className="px-4 py-2 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            Save Pairing
          </button>
        </div>
      </div>

      {/* Color Cards Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {pairedColors.map((hex, idx) => {
          const info = describeColor(hex);
          const txt = getRecommendedTextColor(hex);
          return (
            <div
              key={`${hex}-${idx}`}
              className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() =>
                  openColorPicker(hex, (newHex) => {
                    setPairedColors((prev) => prev.map((c, i) => (i === idx ? newHex : c)));
                  }, `Edit Paired Color ${idx + 1}`)
                }
                className="h-32 p-4 flex flex-col justify-between text-left cursor-pointer"
                style={{ backgroundColor: hex, color: txt }}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-medium opacity-85">
                  <Pipette size={12} />
                  <span>Edit</span>
                </span>
                <div>
                  <div className="font-mono text-base font-bold">{hex}</div>
                  <div className="text-[11px] opacity-85">{info.adjective}</div>
                </div>
              </button>
              <div className="p-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => copyText(hex, 'HEX')}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                >
                  <Copy size={12} />
                  <span>Copy</span>
                </button>
                {pairedColors.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeColor(idx)}
                    aria-label={`Remove color ${hex}`}
                    className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Compatibility Evaluation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Compatibility Summary
            </h2>
            <span
              className="font-display text-xl font-bold tabular-nums"
              style={{
                color:
                  analysis.grade === 'A'
                    ? 'var(--success)'
                    : analysis.grade === 'B'
                      ? 'var(--accent)'
                      : 'var(--warning)',
              }}
            >
              Grade {analysis.grade}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[var(--text-secondary)]">Harmony Relationship</div>
              <div className="text-sm font-semibold text-[var(--text)] mt-0.5">{relationship}</div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[var(--text-secondary)]">Highest Contrast Pair</div>
              <div className="font-mono text-sm font-semibold text-[var(--text)] mt-0.5 tabular-nums">
                {analysis.maxContrast}:1 · {analysis.aaCount} WCAG AA pairs
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {analysis.recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]"
                >
                  {analysis.cvdSafe && i === 1 ? (
                    <Check size={14} className="text-[var(--success)] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle size={14} className="text-[var(--accent)] shrink-0 mt-0.5" />
                  )}
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pairwise Contrast & CVD Simulation */}
        <section className="lg:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[var(--text)]">
            Pairwise Contrast Matrix
          </h2>
          <div className="space-y-2.5">
            {analysis.pairs.map((pair, idx) => (
              <div
                key={`${pair.a}-${pair.b}-${idx}`}
                className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="px-3 py-1.5 rounded-lg border border-[var(--border)] font-mono text-xs font-semibold"
                    style={{ backgroundColor: pair.b, color: pair.a }}
                  >
                    Sample Aa
                  </div>
                  <span className="font-mono text-xs text-[var(--text)]">
                    {pair.a} on {pair.b}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-bold tabular-nums text-[var(--text)]">
                    {getContrastRatio(pair.a, pair.b)}:1
                  </span>
                  <span
                    className="font-semibold"
                    style={{
                      color: pair.rating.aaNormal
                        ? 'var(--success)'
                        : pair.rating.aaLarge
                          ? 'var(--warning)'
                          : 'var(--danger)',
                    }}
                  >
                    {pair.rating.label}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            <h3 className="text-xs font-medium text-[var(--text-secondary)]">
              Deuteranopia (Red-Green) Preview
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {pairedColors.map((hex, i) => {
                const sim = simulateColorblindness(hex, 'deuteranopia');
                return (
                  <div
                    key={`${sim}-${i}`}
                    className="h-12 rounded-lg border border-[var(--border)] flex items-center justify-center font-mono text-xs font-medium"
                    style={{ backgroundColor: sim, color: getRecommendedTextColor(sim) }}
                  >
                    {sim}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
