import { useMemo, useState } from 'react';
import { ArrowLeftRight, Bookmark, Eye, Layers, Plus, Trash2 } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  contrastRatio,
  hexToRgb,
  oklabDistance,
  recommendedTextColor,
  rgbToHsl,
  simulateColorblindness,
  wcagLevel,
} from '../utils/colorMath.ts';

function describeHueAngle(h1: number, h2: number): string {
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

  const [slots, setSlots] = useState<string[]>([activeColor || '#8B75C9', '#0B0F19', '#65BFA5']);

  const updateSlot = (idx: number, hex: string) => {
    setSlots((prev) => prev.map((c, i) => (i === idx ? hex : c)));
  };

  const addSlot = () => {
    if (slots.length >= 4) {
      showToast('Pair comparator supports up to 4 simultaneous colors.');
      return;
    }
    setSlots((prev) => [...prev, '#E0AF68']);
  };

  const removeSlot = (idx: number) => {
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
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">Color Pairing</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl select-text">Compare 2 to 4 colors for contrast, harmony and how well they stay apart with color blindness.</p>
        </div>
        <div className="flex flex-wrap gap-2 prizm-ui-noselect">
          <button
            type="button"
            onClick={swapFirstTwo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <ArrowLeftRight size={14} /> Swap 1 &amp; 2
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePalette(slots);
              navigate('palette-maker');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Layers size={14} /> Open in Palette Maker
          </button>
          <button
            type="button"
            onClick={() => savePaletteToAccount(slots, `Pair ${slots[0]} + ${slots[1]}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Bookmark size={14} /> Save pair
          </button>
        </div>
      </div>

      {/* Color Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {slots.map((hex, idx) => (
          <div
            key={idx}
            className="rounded-2xl outline outline-1 -outline-offset-1 outline-[var(--border)] bg-[var(--surface)] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => openColorPicker(hex, (chosen) => updateSlot(idx, chosen))}
              className="w-full h-24 p-4 flex items-end justify-between font-mono text-sm font-bold cursor-pointer prizm-ui-noselect"
              style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
            >
              <span>Slot #{idx + 1}</span>
              <span>Pick</span>
            </button>
            <div className="p-3 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => openColorPicker(hex, (chosen) => updateSlot(idx, chosen))}
                className="font-medium text-[var(--accent)] hover:underline cursor-pointer prizm-ui-noselect"
              >
                Edit color
              </button>
              <div className="flex items-center gap-1.5">
                <code className="font-mono text-xs font-medium text-[var(--text)] select-text">
                  {hex}
                </code>
                {slots.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeSlot(idx)}
                    aria-label="Remove slot"
                    className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {slots.length < 4 && (
          <button
            type="button"
            onClick={addSlot}
            className="rounded-2xl border-2 border-dashed border-[var(--border)] hover:border-[var(--accent)] bg-[var(--surface)]/50 min-h-[140px] flex flex-col items-center justify-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer prizm-ui-noselect"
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
              <div className="flex items-center gap-2 prizm-ui-noselect">
                <span className="w-5 h-5 rounded-md border border-white/15" style={{ backgroundColor: p.a }} />
                <span className="w-5 h-5 rounded-md border border-white/15" style={{ backgroundColor: p.b }} />
                <span className="text-sm font-bold text-[var(--text)]">{p.label}</span>
              </div>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold select-text"
                style={{
                  backgroundColor: p.ratio >= 4.5 ? 'rgba(34, 197, 94, 0.16)' : p.ratio >= 3 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(239, 68, 68, 0.16)',
                  color: p.ratio >= 4.5 ? 'var(--success)' : p.ratio >= 3 ? 'var(--warning)' : 'var(--danger)',
                }}
              >
                {p.ratio.toFixed(2)}:1, {p.level}
              </span>
            </div>

            {/* Live Typography Sample */}
            <div
              className="p-4 rounded-2xl flex items-center justify-between select-text bg-[var(--panel)]"
              style={{ backgroundColor: p.b, color: p.a }}
            >
              <div>
                <div className="text-base font-bold">Aa headline sample</div>
                <div className="text-xs opacity-90">Readable body specimen on paired background.</div>
              </div>
              <span className="font-mono text-xs">{p.a}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--panel)]">
                <div className="text-[var(--text-secondary)] prizm-ui-noselect">Hue relationship</div>
                <div className="font-medium text-[var(--text)] mt-0.5 select-text">{p.angleDesc}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--panel)]">
                <div className="text-[var(--text-secondary)] prizm-ui-noselect">Perceptual OKLab distance</div>
                <div className="font-mono font-medium text-[var(--text)] mt-0.5 select-text">
                  &Delta;E = {p.deltaE.toFixed(3)} {p.deltaE < 0.12 ? '(Close)' : '(Distinct)'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--panel)]">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
                <Eye size={13} /> Color-Vision Distinguishability (Contrast under CVD)
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono select-text">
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
