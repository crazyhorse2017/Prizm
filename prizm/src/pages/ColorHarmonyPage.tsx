import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, MouseEvent as ReactMouseEvent } from 'react';
import { Bookmark, Copy, Layers, Pipette } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  formatHsl,
  formatRgb,
  generateHarmony,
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
import type { HarmonyType } from '../types/prizm.ts';

interface HarmonyOption {
  id: HarmonyType;
  label: string;
  angles: number[];
}

const HARMONY_OPTIONS: HarmonyOption[] = [
  { id: 'complementary', label: 'Complementary', angles: [0, 180] },
  { id: 'analogous', label: 'Analogous', angles: [-30, 0, 30] },
  { id: 'triadic', label: 'Triadic', angles: [0, 120, 240] },
  { id: 'split-complementary', label: 'Split-Complementary', angles: [0, 150, 210] },
  { id: 'tetradic', label: 'Tetradic (Square)', angles: [0, 90, 180, 270] },
  { id: 'monochromatic', label: 'Monochromatic', angles: [0] },
];

export function ColorHarmonyPage() {
  const {
    activeColor,
    setActiveColor,
    openColorPicker,
    applyHarmonyToPalette,
    savePaletteToAccount,
    showToast,
  } = usePrizm();

  const [mode, setMode] = useState<HarmonyType>('triadic');
  const [inputTab, setInputTab] = useState<'hex' | 'rgb' | 'hsl' | string>('hex');
  const [manualInput, setManualInput] = useState(activeColor);
  const [inputError, setInputError] = useState('');

  useEffect(() => {
    const rgb = hexToRgb(activeColor);
    if (inputTab === 'hex') setManualInput(activeColor);
    else if (inputTab === 'rgb') setManualInput(formatRgb(rgb));
    else setManualInput(formatHsl(rgbToHsl(rgb)));
    setInputError('');
  }, [activeColor, inputTab]);

  const baseHsl = useMemo(() => rgbToHsl(hexToRgb(activeColor)), [activeColor]);
  const swatches = useMemo(() => generateHarmony(activeColor, mode), [activeColor, mode]);
  const currentOption = HARMONY_OPTIONS.find((o) => o.id === mode) || HARMONY_OPTIONS[0];

  const handleWheelClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    const deg = (Math.round((Math.atan2(dy, dx) * 180) / Math.PI) + 90 + 360) % 360;
    const nextHex = rgbToHex(hslToRgb({ h: deg, s: Math.max(baseHsl.s, 65), l: baseHsl.l || 52 }));
    setActiveColor(nextHex);
  };

  const applyManualInput = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setInputError('');
    if (inputTab === 'hex') {
      const norm = normalizeHex(manualInput);
      if (!norm) {
        setInputError('Enter a valid 3 or 6-digit HEX code like #8B75C9.');
        return;
      }
      setActiveColor(norm);
    } else if (inputTab === 'rgb') {
      const parsed = parseRgbInput(manualInput);
      if (!parsed) {
        setInputError('Enter valid RGB channels like rgb(22, 168, 217) or 22, 168, 217.');
        return;
      }
      setActiveColor(rgbToHex(parsed));
    } else {
      const parsed = parseHslInput(manualInput);
      if (!parsed) {
        setInputError('Enter valid HSL values like hsl(260, 48%, 62%).');
        return;
      }
      setActiveColor(rgbToHex(hslToRgb(parsed)));
    }
  };

  const copyHex = async (hex: string) => {
    await copyTextToClipboard(hex);
    showToast(`Copied ${hex}`);
  };

  const markers = currentOption.angles.map((offset, idx) => {
    const angleDeg = (baseHsl.h + offset + 360) % 360;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const r = 88;
    return {
      idx,
      x: 120 + Math.cos(rad) * r,
      y: 120 + Math.sin(rad) * r,
      color: swatches[idx % swatches.length],
    };
  });

  // Build 24 conic slices in pure SVG path arcs
  const wheelSlices = Array.from({ length: 36 }, (_, i) => {
    const startAngle = i * 10 - 90;
    const endAngle = (i + 1) * 10 - 90;
    const a1 = (startAngle * Math.PI) / 180;
    const a2 = (endAngle * Math.PI) / 180;
    const rOut = 104;
    const rIn = 52;
    const x1 = 120 + rOut * Math.cos(a1);
    const y1 = 120 + rOut * Math.sin(a1);
    const x2 = 120 + rOut * Math.cos(a2);
    const y2 = 120 + rOut * Math.sin(a2);
    const x3 = 120 + rIn * Math.cos(a2);
    const y3 = 120 + rIn * Math.sin(a2);
    const x4 = 120 + rIn * Math.cos(a1);
    const y4 = 120 + rIn * Math.sin(a1);
    return {
      key: i,
      fill: `hsl(${i * 10}, 78%, 55%)`,
      d: `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`,
    };
  });

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">Color Harmony</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl select-text">Click the color wheel or type a HEX, RGB or HSL value to see the colors that go with it.</p>
        </div>
        <div className="flex flex-wrap gap-2 prizm-ui-noselect">
          <button
            type="button"
            onClick={() => openColorPicker(activeColor, setActiveColor)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Pipette size={14} /> Base: {activeColor}
          </button>
          <button
            type="button"
            onClick={() => applyHarmonyToPalette(mode)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Layers size={14} /> Apply to Palette Maker
          </button>
          <button
            type="button"
            onClick={() => savePaletteToAccount(swatches, `${currentOption.label} ${activeColor}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Bookmark size={14} /> Save harmony
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Color Wheel Card */}
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between mb-3 prizm-ui-noselect">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Chromatic Wheel ({baseHsl.h}°)
            </span>
            <span className="text-xs font-mono text-[var(--accent)]">{currentOption.label}</span>
          </div>

          <svg
            viewBox="0 0 240 240"
            className="w-60 h-60 cursor-crosshair select-none prizm-ui-noselect my-2"
            onClick={handleWheelClick}
            role="img"
            aria-label="Interactive HSL Color Harmony Wheel"
          >
            {wheelSlices.map((s) => (
              <path key={s.key} d={s.d} fill={s.fill} />
            ))}
            <circle cx="120" cy="120" r="32" fill={activeColor} stroke="var(--border)" strokeWidth="2" />
            {markers.map((m) => (
              <g key={m.idx}>
                <line
                  x1="120"
                  y1="120"
                  x2={m.x}
                  y2={m.y}
                  stroke="rgba(255,255,255,0.65)"
                  strokeWidth="1.5"
                  strokeDasharray={m.idx === 0 ? undefined : '3 3'}
                />
                <circle
                  cx={m.x}
                  cy={m.y}
                  r={m.idx === 0 ? 8 : 6.5}
                  fill={m.color}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
              </g>
            ))}
          </svg>

          {/* 6 Mode Pills */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4 prizm-ui-noselect">
            {HARMONY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer prizm-ui-noselect min-h-10 ${
                  mode === opt.id
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--background)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Swatches & Advanced Input Generator */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-base font-bold text-[var(--text)] mb-4 prizm-ui-noselect">
              {currentOption.label} Swatches ({swatches.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {swatches.map((hex, idx) => (
                <div
                  key={`${hex}_${idx}`}
                  className="rounded-2xl overflow-hidden outline outline-1 -outline-offset-1 outline-[var(--border)] bg-[var(--background)] flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setActiveColor(hex)}
                    className="h-28 p-3 flex items-end justify-between font-mono text-xs font-bold cursor-pointer prizm-ui-noselect"
                    style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
                    title={`Set ${hex} as base`}
                  >
                    <span>#{idx + 1}</span>
                    <span>Base</span>
                  </button>
                  <div className="py-2 px-2.5 flex items-center justify-between gap-1.5 border-t border-[var(--border)]">
                    <code className="font-mono text-xs font-medium text-[var(--text)] select-text truncate">
                      {hex}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyHex(hex)}
                      aria-label={`Copy ${hex}`}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect shrink-0 min-h-10"
                    >
                      <Copy size={11} /> Copy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Advanced Input Generator (HEX / RGB / HSL) */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">Advanced input generator</h2>
                <p className="text-xs text-[var(--text-secondary)] select-text">
                  Enter any color manually in HEX, RGB, or HSL syntax to recalculate all swatches.
                </p>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-[var(--panel)] prizm-ui-noselect">
                {['hex', 'rgb', 'hsl'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInputTab(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium uppercase cursor-pointer prizm-ui-noselect min-h-10 ${
                      inputTab === tab
                        ? 'bg-[var(--panel)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}>
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={applyManualInput} className="flex flex-col sm:flex-row gap-2.5">
              <input aria-label="Color code (HEX, RGB or HSL)"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                spellCheck={false}
                placeholder={
                  inputTab === 'hex'
                    ? '#8B75C9'
                    : inputTab === 'rgb'
                      ? 'rgb(139, 117, 201)'
                      : 'hsl(256, 44%, 62%)'
                }
                className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer prizm-ui-noselect min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                Generate harmony
              </button>
            </form>
            {inputError && <div className="mt-2 text-xs text-[var(--danger)] select-text">{inputError}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
