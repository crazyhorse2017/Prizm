import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Bookmark, Compass, Copy, Pipette, RotateCcw, Shuffle, Wand2 } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  formatHsl,
  formatRgb,
  generateQuickCreatePalette,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  parseHslInput,
  parseRgbInput,
  recommendedTextColor,
  rgbToHex,
  rgbToHsl,
} from '../utils/colorMath.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';

const QUICK_MODES = [
  { value: 'analogous', label: 'Analogous Flow' },
  { value: 'complementary', label: 'Complementary' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'split-complementary', label: 'Split-Complementary' },
  { value: 'tetradic', label: 'Tetradic' },
  { value: 'monochromatic', label: 'Monochromatic' },
];

export function QuickCreatePage() {
  const {
    activeColor,
    setActiveColor,
    setActivePalette,
    openColorPicker,
    randomizeActiveColor,
    saveColorToAccount,
    savePaletteToAccount,
    navigate,
    showToast,
  } = usePrizm();

  const [mode, setMode] = useState<string>('analogous');
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [inputMode, setInputMode] = useState<'hex' | 'rgb' | 'hsl' | string>('hex');
  const [manualText, setManualText] = useState(activeColor);
  const [manualErr, setManualErr] = useState('');

  const swatches = useMemo(
    () => generateQuickCreatePalette(activeColor, mode),
    [activeColor, mode]
  );

  const toggleFlip = (idx: number) => {
    setFlipped((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyHex = async (hex: string) => {
    await copyTextToClipboard(hex);
    showToast(`Copied ${hex}`);
  };

  const applyManual = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setManualErr('');
    if (inputMode === 'hex') {
      const norm = normalizeHex(manualText);
      if (!norm) {
        setManualErr('Enter a valid HEX color such as #E58B72.');
        return;
      }
      setActiveColor(norm);
    } else if (inputMode === 'rgb') {
      const parsed = parseRgbInput(manualText);
      if (!parsed) {
        setManualErr('Enter valid RGB syntax such as rgb(229, 139, 114).');
        return;
      }
      setActiveColor(rgbToHex(parsed));
    } else {
      const parsed = parseHslInput(manualText);
      if (!parsed) {
        setManualErr('Enter valid HSL syntax such as hsl(13, 68%, 67%).');
        return;
      }
      setActiveColor(rgbToHex(hslToRgb(parsed)));
    }
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">Quick Create</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl select-text">Get 5 matching colors from any base color. Click a card to flip it, then copy or save.</p>
        </div>

        <div className="flex flex-wrap gap-2 prizm-ui-noselect">
          <button
            type="button"
            onClick={randomizeActiveColor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Shuffle size={14} /> Randomize base
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePalette(swatches);
              navigate('palette-maker');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Wand2 size={14} /> Edit in Palette Maker
          </button>
          <button
            type="button"
            onClick={() => savePaletteToAccount(swatches, `Quick ${mode} (${activeColor})`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Bookmark size={14} /> Save palette
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 prizm-ui-noselect">Base color</div>
          <button
            type="button"
            onClick={() => openColorPicker(activeColor, setActiveColor)}
            className="w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-6 h-6 rounded-lg border border-white/15"
                style={{ backgroundColor: activeColor }}
              />
              <span className="font-mono text-sm font-medium text-[var(--text)]">{activeColor}</span>
            </div>
            <Pipette size={14} className="text-[var(--text-secondary)]" />
          </button>
        </div>

        <div className="md:col-span-5 prizm-ui-noselect">
          <CustomSelect
            label="Harmony Geometry"
            value={mode}
            options={QUICK_MODES}
            onChange={(val) => {
              setMode(val);
              setFlipped({});
            }}
          />
        </div>

        <div className="md:col-span-3 flex gap-2 prizm-ui-noselect">
          <button
            type="button"
            onClick={() => setAdvancedOpen((o) => !o)}
            className="flex-1 py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            {advancedOpen ? 'Hide Input' : 'Advanced Input'}
          </button>
          <button
            type="button"
            onClick={() => setFlipped({})}
            title="Reset flipped cards"
            aria-label="Reset flipped cards"
            className="w-10 h-10 inline-flex items-center justify-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect"
          >
            <RotateCcw size={15} />
          </button>
        </div>

        {advancedOpen && (
          <form
            onSubmit={applyManual}
            className="md:col-span-12 pt-4 mt-1 border-t border-[var(--border)] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
          >
            <div className="inline-flex p-1 rounded-xl bg-[var(--panel)] shrink-0 prizm-ui-noselect">
              {['hex', 'rgb', 'hsl'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setInputMode(tab);
                    const rgb = hexToRgb(activeColor);
                    setManualText(
                      tab === 'hex'
                        ? activeColor
                        : tab === 'rgb'
                          ? formatRgb(rgb)
                          : formatHsl(rgbToHsl(rgb))
                    );
                    setManualErr('');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium uppercase cursor-pointer prizm-ui-noselect min-h-10 ${
                    inputMode === tab
                      ? 'bg-[var(--panel)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)]'
                  }`}>
                  {tab}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              spellCheck={false}
              className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              Apply base
            </button>
            {manualErr && <div className="text-xs text-[var(--danger)] select-text">{manualErr}</div>}
          </form>
        )}
      </div>

      {/* 5 Swatches with 3D Vertical Flip (rotateX 180deg) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {swatches.map((hex, idx) => {
          const isFlipped = Boolean(flipped[idx]);
          const fg = recommendedTextColor(hex);
          return (
            <div key={`${idx}_${hex}`} className="prizm-flip-perspective h-56">
              <div className={`prizm-flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* Front Face */}
                <button
                  type="button"
                  onClick={() => toggleFlip(idx)}
                  aria-label={`Flip swatch ${hex}`}
                  className="prizm-flip-face rounded-md border border-[var(--border)] p-5 flex flex-col justify-between text-left shadow-none cursor-pointer prizm-ui-noselect"
                  style={{ backgroundColor: hex, color: fg }}
                >
                  <div className="flex items-center justify-between w-full text-xs font-bold normal-case tracking-normal">
                    <span>Swatch {idx + 1}</span>
                    <span>Tap to flip</span>
                  </div>
                  <div>
                    <div className="text-2xl font-mono font-bold tracking-tight">{hex}</div>
                    <div className="text-xs font-mono mt-0.5">
                      {formatRgb(hexToRgb(hex))}
                    </div>
                  </div>
                </button>

                {/* Back Face (Actions Revealed Cleanly) */}
                <div className="prizm-flip-face prizm-flip-back rounded-md border border-[var(--accent)] bg-[var(--surface)] p-4 flex flex-col justify-between shadow-none">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-5 h-5 rounded-md border border-white/15 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="font-mono text-sm font-bold text-[var(--text)] select-text">{hex}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFlip(idx)}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer prizm-ui-noselect"
                    >
                      Flip back
                    </button>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => handleCopyHex(hex)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
                    >
                      <Copy size={13} /> Copy HEX
                    </button>
                    <button
                      type="button"
                      onClick={() => saveColorToAccount(hex, hex)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
                      style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                    >
                      <Bookmark size={13} /> Save color
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveColor(hex);
                        navigate('explorer');
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-[var(--panel)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
                    >
                      <Compass size={12} /> Inspect
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
