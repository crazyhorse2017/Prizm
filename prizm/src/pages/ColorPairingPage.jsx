import { useMemo, useState } from 'react';
import { ArrowLeftRight, Bookmark, Eye, Layers, Plus, Trash2 } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import {
  contrastRatio,
  hexToRgb,
  oklabDistance,
  recommendedTextColor,
  rgbToHsl,
  simulateColorblindness,
  wcagLevel,
} from '../utils/colorMath.js';

function describeHueAngle(h1, h2) {
  const diff = Math.abs(h1 - h2);
  const arc = Math.min(diff, 360 - diff);
  if (arc <= 15) return `${arc}° Monochromatic / Tight`;
  if (arc <= 45) return `${arc}° Analogous`;
  if (arc >= 165) return `${arc}° Complementary`;
  if (arc >= 105 && arc <= 135) return `${arc}° Triadic`;
  if (arc >= 75 && arc <= 104) return `${arc}° Tetradic / Square`;
  return `${arc}° Split / Oblique`;
}

export function ColorPairingPage() {
  const { activeColor, openColorPicker, setActivePalette, savePaletteToAccount, navigate, showToast } =
    usePrizm();

  const [slots, setSlots] = useState([activeColor || '#8B75C9', '#0B0F19', '#65BFA5']);

  const updateSlot = (idx, hex) => {
    setSlots((prev) => prev.map((c, i) => (i === idx ? hex : c)));
  };

  const addSlot = () => {
    if (slots.length >= 4) {
      showToast('Pair comparator supports up to 4 simultaneous colors.');
      return;
    }
    setSlots((prev) => [...prev, '#E0AF68']);
  };

  const removeSlot = (idx) => {
    if (slots.length <= 2) return;
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const swapFirstTwo = () => {
    setSlots((prev) => [prev[1], prev[0], ...prev.slice(2)]);
  };

  const pairs = useMemo(() => {
    const out = [];
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const a = slots[i];
        const b = slots[j];
        const ratio = contrastRatio(a, b);
        const h1 = rgbToHsl(hexToRgb(a)).h;
        const h2 = rgbToHsl(hexToRgb(b)).h;
        const deltaE = oklabDistance(a, b);
        const protRatio = contrastRatio(
          simulateColorblindness(a, 'protanopia'),
          simulateColorblindness(b, 'protanopia')
        );
        const deutRatio = contrastRatio(
          simulateColorblindness(a, 'deuteranopia'),
          simulateColorblindness(b, 'deuteranopia')
        );
        const tritRatio = contrastRatio(
          simulateColorblindness(a, 'tritanopia'),
          simulateColorblindness(b, 'tritanopia')
        );
        out.push({
          key: `${i}-${j}`,
          label: `Color ${i + 1} × Color ${j + 1}`,
          a,
          b,
          ratio,
          level: wcagLevel(ratio),
          angleDesc: describeHueAngle(h1, h2),
          deltaE,
          protRatio,
          deutRatio,
          tritRatio,
        });
      }
    }
    return out;
  }, [slots]);

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Color Pairing Lab</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Compare 2–4 colors for WCAG contrast, angular wheel harmony, OKLab separation, and CVD distinguishability.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={swapFirstTwo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <ArrowLeftRight size={14} /> Swap 1 &amp; 2
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePalette(slots);
              navigate('palette-maker');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Layers size={14} /> Open in Palette Maker
          </button>
          <button
            type="button"
            onClick={() => savePaletteToAccount(slots, `Pair ${slots[0]} + ${slots[1]}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Bookmark size={14} /> Save Pair
          </button>
        </div>
      </div>

      {/* Color Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {slots.map((hex, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => openColorPicker(hex, (chosen) => updateSlot(idx, chosen))}
              className="w-full h-24 p-4 flex items-end justify-between font-mono text-sm font-bold cursor-pointer"
              style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
            >
              <span>Slot #{idx + 1}</span>
              <span>{hex}</span>
            </button>
            <div className="p-3 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => openColorPicker(hex, (chosen) => updateSlot(idx, chosen))}
                className="font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Edit Color
              </button>
              {slots.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeSlot(idx)}
                  aria-label="Remove slot"
                  className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}

        {slots.length < 4 && (
          <button
            type="button"
            onClick={addSlot}
            className="rounded-2xl border-2 border-dashed border-[var(--border)] hover:border-[var(--accent)] bg-[var(--surface)]/50 min-h-[140px] flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <Plus size={20} />
            Add Color ({slots.length}/4)
          </button>
        )}
      </div>

      {/* Pairwise Compatibility Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {pairs.map((p) => (
          <div
            key={p.key}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md border border-white/15" style={{ backgroundColor: p.a }} />
                <span className="w-5 h-5 rounded-md border border-white/15" style={{ backgroundColor: p.b }} />
                <span className="text-sm font-bold text-[var(--text)]">{p.label}</span>
              </div>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                style={{
                  backgroundColor: p.ratio >= 4.5 ? 'rgba(34, 197, 94, 0.16)' : p.ratio >= 3 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                  color: p.ratio >= 4.5 ? 'var(--success)' : p.ratio >= 3 ? 'var(--warning)' : 'var(--danger)',
                }}
              >
                {p.ratio.toFixed(2)}:1 &middot; {p.level}
              </span>
            </div>

            {/* Live Typography Sample */}
            <div
              className="p-4 rounded-2xl border border-[var(--border)] flex items-center justify-between"
              style={{ backgroundColor: p.b, color: p.a }}
            >
              <div>
                <div className="text-base font-bold">Aa Headline Sample</div>
                <div className="text-xs opacity-90">Readable body specimen on paired background.</div>
              </div>
              <span className="font-mono text-xs">{p.a}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Hue Relationship</div>
                <div className="font-semibold text-[var(--text)] mt-0.5">{p.angleDesc}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Perceptual OKLab Distance</div>
                <div className="font-mono font-semibold text-[var(--text)] mt-0.5">
                  &Delta;E = {p.deltaE.toFixed(3)} {p.deltaE < 0.12 ? '(Close)' : '(Distinct)'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-2">
                <Eye size={13} /> Color-Vision Distinguishability (Contrast under CVD)
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                <div className="px-2 py-1.5 rounded-lg bg-[var(--panel)] text-[var(--text)]">
                  Protan: {p.protRatio.toFixed(1)}:1
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-[var(--panel)] text-[var(--text)]">
                  Deutan: {p.deutRatio.toFixed(1)}:1
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-[var(--panel)] text-[var(--text)]">
                  Tritan: {p.tritRatio.toFixed(1)}:1
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
