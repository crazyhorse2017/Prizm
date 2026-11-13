import React, { useEffect, useState } from 'react';
import { Copy, Palette, Plus, Trash2, X } from 'lucide-react';
import { QUICK_PRESET_COLORS, usePrizm } from '../../context/PrizmContext';
import {
  getAllColorFormats,
  getRecommendedTextColor,
  mixColors,
  normalizeHex,
} from '../../utils/colorMath';
import { CustomSlider } from './CustomSlider';

interface MixerEntry {
  id: string;
  color: string;
  weight: number;
}

export const ColorMixerModal: React.FC = () => {
  const {
    mixerOpen,
    mixerInitialColors,
    closeColorMixer,
    openColorPicker,
    copyText,
    saveColor,
    openInExplorer,
    activeColor,
  } = usePrizm();

  const [entries, setEntries] = useState<MixerEntry[]>([
    { id: 'mix-1', color: '#EF4444', weight: 50 },
    { id: 'mix-2', color: '#3B82F6', weight: 50 },
  ]);

  useEffect(() => {
    if (!mixerOpen) return;
    if (mixerInitialColors && mixerInitialColors.length > 0) {
      const share = Math.round(100 / mixerInitialColors.length);
      setEntries(
        mixerInitialColors.map((hex, i) => ({
          id: `mix-init-${i}-${Date.now()}`,
          color: normalizeHex(hex),
          weight: share,
        }))
      );
    } else {
      setEntries([
        { id: 'mix-a', color: activeColor, weight: 50 },
        { id: 'mix-b', color: '#16A8D9', weight: 50 },
      ]);
    }
  }, [mixerOpen, mixerInitialColors, activeColor]);

  useEffect(() => {
    if (!mixerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeColorMixer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mixerOpen, closeColorMixer]);

  if (!mixerOpen) return null;

  const totalWeight = entries.reduce((sum, item) => sum + item.weight, 0);
  const mixedHex = mixColors(entries.map((e) => ({ color: e.color, weight: e.weight })));
  const formats = getAllColorFormats(mixedHex);
  const contrastText = getRecommendedTextColor(mixedHex);

  const addColorToMix = (hex: string) => {
    setEntries((prev) => [
      ...prev,
      {
        id: `mix-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        color: normalizeHex(hex),
        weight: 50,
      },
    ]);
  };

  const updateWeight = (id: string, weight: number) => {
    setEntries((prev) => prev.map((item) => (item.id === id ? { ...item, weight } : item)));
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)));
  };

  const blendGradient =
    entries.length >= 2
      ? `linear-gradient(90deg, ${entries.map((e) => e.color).join(', ')})`
      : mixedHex;

  return (
    <div
      id="colorMixerPage"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Color Mixer"
      className="fixed inset-0 z-[65] bg-[var(--background)] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-[var(--surface)] border-b border-[var(--border)] shrink-0">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text)]">Color Mixer</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Blend multiple pigments using linear sRGB optical weighting
          </p>
        </div>
        <button
          type="button"
          onClick={closeColorMixer}
          aria-label="Close Color Mixer"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
        >
          <X size={16} />
          <span>Close Mixer</span>
        </button>
      </header>

      {/* Split Workspace */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Side: Inputs & Active Mix */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--text)]">
                  Add Input Colors
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    openColorPicker(activeColor, (hex) => addColorToMix(hex), 'Add Color to Mix')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Plus size={14} />
                  <span>Custom Color</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_PRESET_COLORS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => addColorToMix(preset.hex)}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-[var(--border)]"
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--text)]">
                  Active Mix ({entries.length})
                </h2>
                <span className="text-xs text-[var(--text-secondary)]">
                  Adjust slider weights in real time
                </span>
              </div>

              <div className="space-y-4">
                {entries.map((entry, idx) => {
                  const sharePct =
                    totalWeight > 0 ? Math.round((entry.weight / totalWeight) * 100) : 0;
                  return (
                    <div
                      key={entry.id}
                      className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              openColorPicker(
                                entry.color,
                                (hex) =>
                                  setEntries((prev) =>
                                    prev.map((p) => (p.id === entry.id ? { ...p, color: hex } : p))
                                  ),
                                `Edit Mix Color ${idx + 1}`
                              )
                            }
                            aria-label={`Change mix color ${entry.color}`}
                            className="w-9 h-9 rounded-lg border border-[var(--border)] shrink-0 cursor-pointer"
                            style={{ backgroundColor: entry.color }}
                          />
                          <div>
                            <div className="font-mono text-sm font-semibold text-[var(--text)]">
                              {entry.color}
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                              Normalized share: {sharePct}%
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeEntry(entry.id)}
                          disabled={entries.length <= 1}
                          aria-label={`Remove ${entry.color} from mix`}
                          className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--surface)] disabled:opacity-35 transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <CustomSlider
                        id={`mix-slider-${entry.id}`}
                        label="Contribution Amount"
                        value={entry.weight}
                        min={0}
                        max={100}
                        unit="%"
                        trackBackground={`linear-gradient(to right, ${entry.color} 0%, ${entry.color} ${entry.weight}%, var(--surface) ${entry.weight}%, var(--surface) 100%)`}
                        onChange={(val) => updateWeight(entry.id, val)}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Side: Resulting Mixed Color */}
          <div className="lg:col-span-6 space-y-6">
            <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--text)]">
                  Mixed Result
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveColor(mixedHex)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    Save Color
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openInExplorer(mixedHex);
                      closeColorMixer();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                  >
                    <Palette size={13} />
                    <span>Open in Explorer</span>
                  </button>
                </div>
              </div>

              <div
                data-testid="mixer-result-swatch"
                className="h-56 rounded-2xl border border-[var(--border)] flex flex-col justify-end p-6 transition-colors duration-150"
                style={{ backgroundColor: mixedHex, color: contrastText }}
              >
                <div className="font-mono text-2xl font-bold tracking-tight">{formats.hex}</div>
                <div className="text-xs opacity-85 font-mono mt-1">{formats.formatted.rgb}</div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  Input Blend Spectrum
                </div>
                <div
                  className="h-6 rounded-lg border border-[var(--border)]"
                  style={{ background: blendGradient }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: 'HEX', value: formats.formatted.hex },
                  { label: 'RGB', value: formats.formatted.rgb },
                  { label: 'HSL', value: formats.formatted.hsl },
                ].map((fmt) => (
                  <div
                    key={fmt.label}
                    className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {fmt.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(fmt.value, fmt.label)}
                        aria-label={`Copy ${fmt.label} value`}
                        className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                    <div className="font-mono text-xs font-medium text-[var(--text)] truncate">
                      {fmt.value}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
