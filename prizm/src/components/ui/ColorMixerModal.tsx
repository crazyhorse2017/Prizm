import { useEffect, useMemo, useState } from 'react';
import { Blend, Bookmark, Copy, Plus, Trash2, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import {
  formatHsl,
  formatRgb,
  hexToRgb,
  mixColorsWeighted,
  normalizeHex,
  recommendedTextColor,
  rgbToHsl,
} from '../../utils/colorMath.ts';
import { copyTextToClipboard } from '../../utils/exportHelpers.ts';
import { CustomSlider } from './CustomSlider.tsx';

const QUICK_MIX_COLORS = [
  '#FF0000',
  '#FF8A00',
  '#FACC15',
  '#00FF00',
  '#16A8D9',
  '#0000FF',
  '#8B75C9',
  '#E58B72',
  '#FFFFFF',
  '#0B0F19',
  '#808080',
];

interface MixSlot {
  id: string;
  hex: string;
  weight: number;
}

export function ColorMixerModal() {
  const {
    mixerState,
    closeColorMixer,
    activeColor,
    setActiveColor,
    openColorPicker,
    saveColorToAccount,
    showToast,
  } = usePrizm();

  const [slots, setSlots] = useState<MixSlot[]>([
    { id: 'm1', hex: '#8B75C9', weight: 50 },
    { id: 'm2', hex: '#65BFA5', weight: 50 },
  ]);

  useEffect(() => {
    if (!mixerState.open) return;
    if (Array.isArray(mixerState.initialColors) && mixerState.initialColors.length >= 2) {
      const equalWeight = Math.round(100 / mixerState.initialColors.length);
      setSlots(
        mixerState.initialColors.slice(0, 6).map((c: string, idx: number) => ({
          id: `init_${idx}_${Date.now()}`,
          hex: normalizeHex(c) || '#8B75C9',
          weight: equalWeight,
        }))
      );
    } else {
      setSlots([
        { id: 'm1', hex: activeColor, weight: 55 },
        { id: 'm2', hex: '#65BFA5', weight: 45 },
      ]);
    }
  }, [mixerState.open, mixerState.initialColors, activeColor]);

  const mixedHex = useMemo(
    () => mixColorsWeighted(slots.map((s) => ({ hex: s.hex, weight: s.weight }))),
    [slots]
  );

  const mixedRgb = useMemo(() => hexToRgb(mixedHex) || { r: 139, g: 117, b: 201 }, [mixedHex]);
  const mixedHsl = useMemo(() => rgbToHsl(mixedRgb), [mixedRgb]);

  if (!mixerState.open) return null;

  const updateSlotHex = (id: string, nextHex: string) => {
    const norm = normalizeHex(nextHex);
    if (!norm) return;
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, hex: norm } : s)));
  };

  const updateSlotWeight = (id: string, weight: number) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, weight } : s)));
  };

  const addSlot = (hex: string = '#E0AF68') => {
    if (slots.length >= 6) {
      showToast('Color Mixer supports up to 6 inputs.', 'info');
      return;
    }
    setSlots((prev) => [...prev, { id: `m_${Date.now()}`, hex, weight: 40 }]);
  };

  const removeSlot = (id: string) => {
    if (slots.length <= 2) {
      showToast('Keep at least 2 colors to mix.', 'info');
      return;
    }
    setSlots((prev) => prev.filter((s) => s.id !== id));
  };

  const copyVal = async (label: string, value: string) => {
    await copyTextToClipboard(value);
    showToast(`Copied ${label}: ${value}`);
  };

  const blendBarStops = slots
    .map((s, idx) => `${s.hex} ${Math.round((idx / Math.max(1, slots.length - 1)) * 100)}%`)
    .join(', ');

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-mixer-title"
      onClick={closeColorMixer}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 sm:p-8 prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <Blend size={22} />
            </div>
            <div>
              <h2 id="prizm-mixer-title" className="text-xl font-bold text-[var(--text)]">
                Linear-sRGB Color Mixer
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Blend 2 to 6 pigments physically in linearized sRGB light space without murky grey collapse.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeColorMixer}
            aria-label="Close Color Mixer"
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={18} />
          </button>
        </div>

        {/* Blended Result Preview */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--background)]">
            <div
              className="p-6 min-h-[168px] flex flex-col justify-between transition-colors"
              style={{ backgroundColor: mixedHex, color: recommendedTextColor(mixedHex) }}
            >
              <span className="text-xs font-medium uppercase tracking-widest opacity-80">
                Blended result
              </span>
              <div>
                <div className="text-3xl font-mono font-bold tracking-tight">{mixedHex}</div>
                <div className="text-xs font-mono opacity-85 mt-1">{formatRgb(mixedRgb)}</div>
              </div>
            </div>
            <div
              className="h-3 w-full"
              style={{ background: `linear-gradient(90deg, ${blendBarStops})` }}
            />
            <div className="p-4 space-y-2">
              {[
                { label: 'HEX', val: mixedHex },
                { label: 'RGB', val: formatRgb(mixedRgb) },
                { label: 'HSL', val: formatHsl(mixedHsl) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => copyVal(item.label, item.val)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs cursor-pointer transition-colors min-h-10"
                >
                  <span className="text-[var(--text-secondary)] font-medium">{item.label}</span>
                  <span className="font-mono text-[var(--text)] flex items-center gap-1.5">
                    {item.val}
                    <Copy size={12} className="text-[var(--text-secondary)]" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Mix Components & Weights */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              {slots.map((slot, idx) => (
                <div
                  key={slot.id}
                  className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => openColorPicker(slot.hex, (chosen) => updateSlotHex(slot.id, chosen))}
                      className="w-11 h-11 rounded-xl border border-[var(--border)] shadow-sm cursor-pointer transition-transform hover:scale-105"
                      style={{ backgroundColor: slot.hex }}
                      aria-label={`Edit input color ${idx + 1}`}
                    />
                    <div>
                      <div className="text-xs text-[var(--text-secondary)]">Input {idx + 1}</div>
                      <button
                        type="button"
                        onClick={() => openColorPicker(slot.hex, (chosen) => updateSlotHex(slot.id, chosen))}
                        className="font-mono text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        {slot.hex}
                      </button>
                    </div>
                  </div>

                  <div className="flex-1">
                    <CustomSlider
                      label="Weight"
                      value={slot.weight}
                      min={0}
                      max={100}
                      unit="%"
                      onChange={(w) => updateSlotWeight(slot.id, w)}
                    />
                  </div>

                  {slots.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeSlot(slot.id)}
                      aria-label="Remove mix color"
                      className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--panel)] self-end sm:self-center cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* 10 Quick Colors + Custom Picker Add */}
            <div className="p-4 rounded-2xl bg-[var(--panel)]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Quick Add Color (click to add slot)
                </span>
                <button
                  type="button"
                  onClick={() => openColorPicker(activeColor, (chosen) => addSlot(chosen))}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <Plus size={14} /> Custom picker
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_MIX_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => addSlot(hex)}
                    title={`Add ${hex}`}
                    className="w-8 h-8 rounded-lg border border-[var(--border)] cursor-pointer transition-transform hover:scale-110"
                    style={{ backgroundColor: hex }}
                    aria-label={`Add ${hex} to mix`}
                  />
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveColor(mixedHex);
                  showToast(`Active color set to ${mixedHex}`);
                }}
                className="px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] cursor-pointer min-h-10"
              >
                Use as Active Color
              </button>
              <button
                type="button"
                onClick={() => saveColorToAccount(mixedHex, `Mix ${mixedHex}`)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                <Bookmark size={15} />
                Save mixed color
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
