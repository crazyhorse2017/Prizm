import React, { useState } from 'react';
import { Bell, Check, Code2, Eye, Pipette, Share2, Sparkles, Search } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { ColorblindnessType } from '../types/prizm';
import { getContrastRatio, getRecommendedTextColor, simulateColorblindness } from '../utils/colorMath';

const VISION_MODES: Array<{ id: ColorblindnessType; label: string }> = [
  { id: 'normal', label: 'Normal Vision' },
  { id: 'protanopia', label: 'Protanopia' },
  { id: 'deuteranopia', label: 'Deuteranopia' },
  { id: 'tritanopia', label: 'Tritanopia' },
  { id: 'achromatopsia', label: 'Achromatopsia' },
];

export const DesignPreviewPage: React.FC = () => {
  const {
    activePalette,
    setActivePalette,
    openColorPicker,
    openPaletteInPage,
    copyShareLink,
    savedPalettes,
  } = usePrizm();

  const [visionMode, setVisionMode] = useState<ColorblindnessType>('normal');

  const colors = activePalette.length >= 5 ? activePalette : ['#0B0F19', '#121826', '#8B75C9', '#65BFA5', '#E5E7EB'];
  const bg = colors[0];
  const surface = colors[1];
  const primary = colors[2];
  const secondary = colors[3];
  const ink = colors[4];

  const simBg = simulateColorblindness(bg, visionMode);
  const simSurface = simulateColorblindness(surface, visionMode);
  const simPrimary = simulateColorblindness(primary, visionMode);
  const simSecondary = simulateColorblindness(secondary, visionMode);
  const simInk = simulateColorblindness(ink, visionMode);

  const bgText = getRecommendedTextColor(simBg);
  const surfaceText = getRecommendedTextColor(simSurface);
  const primaryText = getRecommendedTextColor(simPrimary);
  const secondaryText = getRecommendedTextColor(simSecondary);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">Design Preview</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            See how your palette behaves across navigation bars, cards, buttons, and colorblindness simulations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedPalettes.slice(0, 2).map((pal) => (
            <button
              key={pal.id}
              type="button"
              onClick={() => setActivePalette(pal.colors)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              <span className="flex -space-x-1">
                {pal.colors.slice(0, 4).map((c, idx) => (
                  <span
                    key={`${c}-${idx}`}
                    className="w-3 h-3 rounded-full border border-[var(--border)]"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </span>
              <span>{pal.name}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => copyShareLink({ page: 'design-preview', palette: colors })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Share2 size={14} />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => openPaletteInPage(colors, 'css-generator')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Code2 size={14} />
            <span>Export as CSS</span>
          </button>
        </div>
      </div>

      {/* Colorblindness Simulation Bar */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
          <Eye size={15} className="text-[var(--accent)]" />
          <span>Vision Simulation:</span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Color vision simulation">
          {VISION_MODES.map((m) => {
            const active = visionMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setVisionMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--accent-contrast)]'
                    : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
                style={active ? { backgroundColor: 'var(--accent)' } : undefined}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Role Color Bar */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Canvas / Background', hex: bg, simHex: simBg, idx: 0 },
          { label: 'Surface / Card', hex: surface, simHex: simSurface, idx: 1 },
          { label: 'Primary Action', hex: primary, simHex: simPrimary, idx: 2 },
          { label: 'Secondary Accent', hex: secondary, simHex: simSecondary, idx: 3 },
          { label: 'Headline Ink', hex: ink, simHex: simInk, idx: 4 },
        ].map((slot) => (
          <button
            key={slot.label}
            type="button"
            onClick={() =>
              openColorPicker(slot.hex, (hex) => {
                const next = [...colors];
                next[slot.idx] = hex;
                setActivePalette(next);
              }, `Edit ${slot.label}`)
            }
            className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span
              className="w-7 h-7 rounded-lg border border-[var(--border)] shrink-0"
              style={{ backgroundColor: slot.simHex }}
            />
            <div className="min-w-0">
              <div className="text-[11px] text-[var(--text-secondary)] truncate">{slot.label}</div>
              <div className="font-mono text-xs font-semibold text-[var(--text)]">{slot.simHex}</div>
            </div>
            <Pipette size={12} className="ml-auto text-[var(--text-secondary)] shrink-0" />
          </button>
        ))}
      </section>

      {/* Realistic Interface Mockup */}
      <section
        data-testid="design-preview-mockup"
        className="rounded-2xl border border-[var(--border)] overflow-hidden shadow-xl transition-colors duration-200"
        style={{ backgroundColor: simBg, color: bgText }}
      >
        {/* Mockup Top Navigation */}
        <div
          className="px-6 py-4 border-b border-current/10 flex flex-wrap items-center justify-between gap-4"
          style={{ backgroundColor: simSurface, color: surfaceText }}
        >
          <div className="flex items-center gap-6">
            <span className="font-display font-bold text-base" style={{ color: simPrimary }}>
              Lumen Studio
            </span>
            <nav className="hidden sm:flex items-center gap-5 text-xs opacity-80">
              <span>Projects</span>
              <span>Analytics</span>
              <span>Tokens</span>
              <span>Docs</span>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-current/15 text-xs opacity-75">
              <Search size={13} />
              <span>Search workspace...</span>
            </div>
            <span className="p-2 rounded-lg border border-current/15 opacity-80">
              <Bell size={14} />
            </span>
            <span
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: simPrimary, color: primaryText }}
            >
              New Release
            </span>
          </div>
        </div>

        {/* Mockup Body */}
        <div className="p-6 lg:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div
              className="lg:col-span-7 rounded-2xl p-6 border border-current/10 flex flex-col justify-between space-y-5"
              style={{ backgroundColor: simSurface, color: surfaceText }}
            >
              <div className="space-y-2">
                <span className="text-xs font-medium" style={{ color: simSecondary }}>
                  System Release · Optical Tokens ({visionMode === 'normal' ? 'Standard' : visionMode})
                </span>
                <h2 className="font-display text-2xl font-bold" style={{ color: simInk }}>
                  Build interfaces with verified chromatic contrast.
                </h2>
                <p className="text-xs leading-relaxed opacity-80 max-w-xl">
                  This live preview tests how your selected background, surface, primary CTA, and
                  secondary accents interact under real hierarchy weights and color vision simulation.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <span
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                  style={{ backgroundColor: simPrimary, color: primaryText }}
                >
                  <Sparkles size={13} />
                  <span>Primary Action</span>
                </span>
                <span
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                  style={{ backgroundColor: simSecondary, color: secondaryText }}
                >
                  <Check size={13} />
                  <span>Secondary Action</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <div
                className="rounded-2xl p-5 border border-current/10 space-y-1.5"
                style={{ backgroundColor: simSurface, color: surfaceText }}
              >
                <div className="text-xs opacity-75">Primary vs Surface Contrast</div>
                <div className="font-mono text-2xl font-bold tabular-nums">
                  {getContrastRatio(simPrimary, simSurface)}:1
                </div>
                <div className="text-xs opacity-80">
                  Evaluated between {simPrimary} and {simSurface}
                </div>
              </div>

              <div
                className="rounded-2xl p-5 border border-current/10 space-y-1.5"
                style={{ backgroundColor: simSurface, color: surfaceText }}
              >
                <div className="text-xs opacity-75">Headline Ink vs Canvas</div>
                <div className="font-mono text-2xl font-bold tabular-nums">
                  {getContrastRatio(simInk, simBg)}:1
                </div>
                <div className="text-xs opacity-80">
                  Evaluated between {simInk} and {simBg}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
