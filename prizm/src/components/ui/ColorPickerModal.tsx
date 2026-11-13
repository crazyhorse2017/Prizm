import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { QUICK_PRESET_COLORS, usePrizm } from '../../context/PrizmContext';
import {
  clamp,
  hexToRgb,
  hsvToRgb,
  isValidHex,
  normalizeHex,
  rgbToHex,
  rgbToHsv,
} from '../../utils/colorMath';
import { CustomSlider } from './CustomSlider';

export const ColorPickerModal: React.FC = () => {
  const { pickerRequest, closeColorPicker } = usePrizm();

  const [hsv, setHsv] = useState({ h: 256, s: 42, v: 79 });
  const [hexInput, setHexInput] = useState('#8B75C9');
  const [hexError, setHexError] = useState<string | null>(null);
  const [rgbInputs, setRgbInputs] = useState({ r: '139', g: '117', b: '201' });
  const [rgbError, setRgbError] = useState<string | null>(null);

  const svPadRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const syncFromHex = useCallback((hex: string) => {
    const norm = normalizeHex(hex);
    const rgb = hexToRgb(norm);
    const nextHsv = rgbToHsv(rgb);
    setHsv(nextHsv);
    setHexInput(norm);
    setHexError(null);
    setRgbInputs({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
    setRgbError(null);
  }, []);

  useEffect(() => {
    if (pickerRequest) {
      syncFromHex(pickerRequest.initialColor);
    }
  }, [pickerRequest, syncFromHex]);

  useEffect(() => {
    if (!pickerRequest) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeColorPicker();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickerRequest, closeColorPicker]);

  const applyHsv = useCallback((nextHsv: { h: number; s: number; v: number }) => {
    setHsv(nextHsv);
    const rgb = hsvToRgb(nextHsv);
    const hex = rgbToHex(rgb);
    setHexInput(hex);
    setHexError(null);
    setRgbInputs({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
    setRgbError(null);
  }, []);

  const updateSvFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = svPadRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const s = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
      const v = clamp((1 - (clientY - rect.top) / rect.height) * 100, 0, 100);
      applyHsv({ h: hsv.h, s: Math.round(s), v: Math.round(v) });
    },
    [hsv.h, applyHsv]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      updateSvFromPointer(e.clientX, e.clientY);
    };
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [updateSvFromPointer]);

  if (!pickerRequest) return null;

  const previewHex = rgbToHex(hsvToRgb(hsv));
  const pureHueHex = rgbToHex(hsvToRgb({ h: hsv.h, s: 100, v: 100 }));

  const handleHexChange = (val: string) => {
    setHexInput(val);
    if (isValidHex(val)) {
      const norm = normalizeHex(val);
      const rgb = hexToRgb(norm);
      setHsv(rgbToHsv(rgb));
      setRgbInputs({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) });
      setHexError(null);
      setRgbError(null);
    } else {
      setHexError('Enter 3 or 6 hex characters (e.g. #8B75C9)');
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', val: string) => {
    const next = { ...rgbInputs, [channel]: val };
    setRgbInputs(next);
    const rn = Number(next.r);
    const gn = Number(next.g);
    const bn = Number(next.b);
    const valid =
      next.r !== '' &&
      next.g !== '' &&
      next.b !== '' &&
      Number.isInteger(rn) &&
      Number.isInteger(gn) &&
      Number.isInteger(bn) &&
      rn >= 0 &&
      rn <= 255 &&
      gn >= 0 &&
      gn <= 255 &&
      bn >= 0 &&
      bn <= 255;

    if (valid) {
      const hex = rgbToHex({ r: rn, g: gn, b: bn });
      setHsv(rgbToHsv({ r: rn, g: gn, b: bn }));
      setHexInput(hex);
      setRgbError(null);
      setHexError(null);
    } else {
      setRgbError('RGB channels must be integers between 0 and 255');
    }
  };

  const handleApply = () => {
    if (hexError || rgbError) return;
    pickerRequest.onApply(previewHex);
    closeColorPicker();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-picker-title"
      onClick={closeColorPicker}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="prizm-picker-title" className="font-display text-lg font-semibold text-[var(--text)]">
              {pickerRequest.title ?? 'Choose Color'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Interactive saturation, value, hue, HEX &amp; RGB control
            </p>
          </div>
          <button
            type="button"
            onClick={closeColorPicker}
            aria-label="Close color picker"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 2D Saturation / Value Plane */}
        <div
          ref={svPadRef}
          data-testid="color-picker-sv-pad"
          onPointerDown={(e) => {
            draggingRef.current = true;
            updateSvFromPointer(e.clientX, e.clientY);
          }}
          className="relative w-full h-48 rounded-xl border border-[var(--border)] cursor-crosshair select-none overflow-hidden"
          style={{
            backgroundColor: pureHueHex,
            backgroundImage:
              'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, transparent)',
          }}
        >
          <div
            className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65)] pointer-events-none"
            style={{
              left: `${hsv.s}%`,
              top: `${100 - hsv.v}%`,
              backgroundColor: previewHex,
            }}
          />
        </div>

        {/* Hue Spectrum Slider */}
        <CustomSlider
          id="picker-hue-slider"
          label="Hue"
          value={hsv.h}
          min={0}
          max={360}
          unit="°"
          trackBackground="linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
          onChange={(h) => applyHsv({ ...hsv, h })}
        />

        {/* Preview + HEX + Unified RGB */}
        <div className="flex items-stretch gap-3">
          <div
            className="w-20 rounded-xl border border-[var(--border)] shrink-0"
            style={{ backgroundColor: previewHex }}
            aria-label={`Live preview ${previewHex}`}
          />
          <div className="flex-1 space-y-2.5 min-w-0">
            <div>
              <label htmlFor="picker-hex-input" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                HEX
              </label>
              <input
                id="picker-hex-input"
                type="text"
                value={hexInput}
                onChange={(e) => handleHexChange(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg bg-[var(--panel)] border text-sm font-mono text-[var(--text)] focus:outline-none ${
                  hexError ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
                }`}
                placeholder="#8B75C9"
              />
              {hexError && <p className="mt-1 text-xs text-[var(--danger)]">{hexError}</p>}
            </div>

            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                RGB
              </span>
              {/* Unified single RGB input container */}
              <div
                className={`flex items-center px-3 py-1.5 rounded-lg bg-[var(--panel)] border font-mono text-sm text-[var(--text)] ${
                  rgbError ? 'border-[var(--danger)]' : 'border-[var(--border)] focus-within:border-[var(--accent)]'
                }`}
              >
                <span className="text-[var(--text-secondary)] select-none mr-1">rgb(</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={rgbInputs.r}
                  onChange={(e) => handleRgbChange('r', e.target.value)}
                  aria-label="Red channel"
                  className="w-11 bg-transparent text-center focus:outline-none tabular-nums"
                />
                <span className="text-[var(--text-secondary)] select-none">,</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={rgbInputs.g}
                  onChange={(e) => handleRgbChange('g', e.target.value)}
                  aria-label="Green channel"
                  className="w-11 bg-transparent text-center focus:outline-none tabular-nums"
                />
                <span className="text-[var(--text-secondary)] select-none">,</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={rgbInputs.b}
                  onChange={(e) => handleRgbChange('b', e.target.value)}
                  aria-label="Blue channel"
                  className="w-11 bg-transparent text-center focus:outline-none tabular-nums"
                />
                <span className="text-[var(--text-secondary)] select-none ml-1">)</span>
              </div>
              {rgbError && <p className="mt-1 text-xs text-[var(--danger)]">{rgbError}</p>}
            </div>
          </div>
        </div>

        {/* Quick Swatches */}
        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Quick Swatches
          </span>
          <div className="flex flex-wrap gap-2">
            {QUICK_PRESET_COLORS.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                title={`${preset.name} (${preset.hex})`}
                aria-label={`Select preset ${preset.name}`}
                onClick={() => syncFromHex(preset.hex)}
                className="w-6 h-6 rounded-md border border-[var(--border)] hover:scale-110 transition-transform cursor-pointer"
                style={{ backgroundColor: preset.hex }}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={closeColorPicker}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--text-secondary)] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={Boolean(hexError || rgbError)}
            className="px-5 py-2 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-45 cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            Apply Color
          </button>
        </div>
      </div>
    </div>
  );
};
