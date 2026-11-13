import React, { useState } from 'react';
import { BookmarkPlus, Copy, Pipette, RefreshCw, RotateCcw } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { HarmonyType } from '../types/prizm';
import {
  describeColor,
  generateFiveColorHarmony,
  getRecommendedTextColor,
  hslToHex,
} from '../utils/colorMath';
import { CustomSelect } from '../components/ui/CustomSelect';

const HARMONIES: Array<{ value: HarmonyType; label: string }> = [
  { value: 'monochromatic', label: 'Monochromatic' },
  { value: 'analogous', label: 'Analogous' },
  { value: 'complementary', label: 'Complementary' },
  { value: 'split-complementary', label: 'Split-Complementary' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'tetradic', label: 'Tetradic / Square' },
];

export const QuickCreatePage: React.FC = () => {
  const { activeColor, openColorPicker, copyText, saveColor, savePalette } = usePrizm();

  const [baseHex, setBaseHex] = useState(activeColor);
  const [harmony, setHarmony] = useState<HarmonyType>('analogous');
  const [flippedIdx, setFlippedIdx] = useState<number | null>(null);

  const palette = generateFiveColorHarmony(baseHex, harmony);

  const randomize = () => {
    const h = Math.floor(Math.random() * 360);
    const s = 55 + Math.floor(Math.random() * 32);
    const l = 42 + Math.floor(Math.random() * 24);
    setBaseHex(hslToHex({ h, s, l }));
    setFlippedIdx(null);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">Quick Create</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Pick a starting color and harmony to generate five interactive flip swatches
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={randomize}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Randomize</span>
          </button>
          <button
            type="button"
            onClick={() => savePalette(`Quick ${harmony}`, palette, harmony)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <BookmarkPlus size={14} />
            <span>Save Palette</span>
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Starting Color
          </span>
          <button
            type="button"
            onClick={() =>
              openColorPicker(baseHex, (hex) => {
                setBaseHex(hex);
                setFlippedIdx(null);
              }, 'Pick Quick Create Base Color')
            }
            className="w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <span
                className="w-6 h-6 rounded-md border border-[var(--border)]"
                style={{ backgroundColor: baseHex }}
              />
              <span className="font-mono text-sm font-semibold text-[var(--text)]">{baseHex}</span>
            </span>
            <Pipette size={15} className="text-[var(--text-secondary)]" />
          </button>
        </div>

        <div className="md:col-span-5">
          <CustomSelect
            label="Harmony Type"
            value={harmony}
            options={HARMONIES}
            onChange={(val) => {
              setHarmony(val);
              setFlippedIdx(null);
            }}
          />
        </div>

        <div className="md:col-span-2 text-xs text-[var(--text-secondary)] pb-2">
          Click any swatch below to flip for actions.
        </div>
      </section>

      {/* Five Interactive Vertical-Flip Swatches */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {palette.map((hex, idx) => {
          const isFlipped = flippedIdx === idx;
          const txt = getRecommendedTextColor(hex);
          const desc = describeColor(hex);
          return (
            <div key={`${hex}-${idx}`} className="h-72 flip-perspective">
              <div className={`flip-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* Front Face */}
                <button
                  type="button"
                  onClick={() => setFlippedIdx(idx)}
                  aria-label={`Flip swatch ${hex} to reveal actions`}
                  className="flip-face w-full h-full rounded-2xl border border-[var(--border)] p-5 flex flex-col justify-between text-left cursor-pointer"
                  style={{ backgroundColor: hex, color: txt }}
                >
                  <span className="text-[11px] font-medium opacity-80">Click to flip</span>
                  <div>
                    <div className="font-mono text-xl font-bold">{hex}</div>
                    <div className="text-xs opacity-85 mt-0.5">{desc.adjective}</div>
                  </div>
                </button>

                {/* Back Face */}
                <div className="flip-face flip-face-back w-full h-full rounded-2xl bg-[var(--surface)] border border-[var(--accent)] p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span
                      className="w-8 h-8 rounded-lg border border-[var(--border)]"
                      style={{ backgroundColor: hex }}
                    />
                    <button
                      type="button"
                      onClick={() => setFlippedIdx(null)}
                      aria-label={`Flip swatch ${hex} back`}
                      className="p-1.5 rounded-lg bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <RotateCcw size={14} />
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="font-mono text-lg font-bold text-[var(--text)]">{hex}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{desc.adjective}</div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => copyText(hex, 'HEX')}
                      className="w-full py-2 px-3 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy size={13} />
                      <span>Copy HEX</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveColor(hex, desc.adjective)}
                      className="w-full py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                    >
                      <BookmarkPlus size={13} />
                      <span>Save Color</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
