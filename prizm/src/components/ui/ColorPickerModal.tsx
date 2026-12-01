import { useEffect, useRef, useState } from 'react';
import { Pipette, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import {
  formatRgb,
  hexToRgb,
  hsvToRgb,
  normalizeHex,
  parseRgbInput,
  recommendedTextColor,
  rgbToHex,
  rgbToHsvExact,
} from '../../utils/colorMath.ts';
import { CustomSlider } from './CustomSlider.tsx';

export function ColorPickerModal() {
  const { pickerState, setPickerState } = usePrizm();

  const initialHex = normalizeHex(pickerState?.initialHex) || '#8B75C9';
  const [hsv, setHsv] = useState<{ h: number; s: number; v: number }>(() =>
    rgbToHsvExact(hexToRgb(initialHex) || { r: 139, g: 117, b: 201 })
  );
  const [hexDraft, setHexDraft] = useState<string>(initialHex);
  const [rgbDraft, setRgbDraft] = useState<string>(() =>
    formatRgb(hexToRgb(initialHex) || { r: 139, g: 117, b: 201 })
  );

  const squareRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!pickerState) return;
    const norm = normalizeHex(pickerState.initialHex) || '#8B75C9';
    const baseRgb = hexToRgb(norm) || { r: 139, g: 117, b: 201 };
    const nextHsv = rgbToHsvExact(baseRgb);
    setHsv(nextHsv);
    setHexDraft(norm);
    setRgbDraft(formatRgb(baseRgb));
  }, [pickerState]);

  const currentRgb = hsvToRgb(hsv);
  const currentHex = rgbToHex(currentRgb);

  const syncFromHsv = (nextHsv: { h: number; s: number; v: number }) => {
    setHsv(nextHsv);
    const rgb = hsvToRgb(nextHsv);
    setHexDraft(rgbToHex(rgb));
    setRgbDraft(formatRgb(rgb));
  };

  useEffect(() => {
    const handleUp = () => {
      draggingRef.current = false;
    };
    const handleMove = (e: PointerEvent) => {
      if (!draggingRef.current || !squareRef.current) return;
      const rect = squareRef.current.getBoundingClientRect();
      const s = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
      const v = Math.round(Math.min(100, Math.max(0, (1 - (e.clientY - rect.top) / rect.height) * 100)));
      setHsv((prev) => {
        const next = { ...prev, s, v };
        const rgb = hsvToRgb(next);
        setHexDraft(rgbToHex(rgb));
        setRgbDraft(formatRgb(rgb));
        return next;
      });
    };
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointermove', handleMove);
    return () => {
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointermove', handleMove);
    };
  }, []);

  if (!pickerState) return null;

  const updateSquareAt = (clientX: number, clientY: number) => {
    if (!squareRef.current) return;
    const rect = squareRef.current.getBoundingClientRect();
    const s = Math.round(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
    const v = Math.round(Math.min(100, Math.max(0, (1 - (clientY - rect.top) / rect.height) * 100)));
    syncFromHsv({ ...hsv, s, v });
  };

  const handleHexChange = (val: string) => {
    setHexDraft(val);
    const norm = normalizeHex(val);
    if (norm) {
      const rgb = hexToRgb(norm) || { r: 139, g: 117, b: 201 };
      setHsv(rgbToHsvExact(rgb));
      setRgbDraft(formatRgb(rgb));
    }
  };

  const handleRgbChange = (val: string) => {
    setRgbDraft(val);
    const parsed = parseRgbInput(val);
    if (parsed) {
      setHsv(rgbToHsvExact(parsed));
      setHexDraft(rgbToHex(parsed));
    }
  };

  const close = () => setPickerState(null);

  const handleApply = () => {
    pickerState.onApply?.(currentHex);
    close();
  };

  const pureHueHex = rgbToHex(hsvToRgb({ h: hsv.h, s: 100, v: 100 }));

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-picker-title"
      onClick={close}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
              <Pipette size={16} />
            </div>
            <h3 id="prizm-picker-title" className="text-base font-medium text-[var(--text)]">
              Prizm color picker
            </h3>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close color picker"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        {/* 2D Saturation / Value Canvas */}
        <div
          ref={squareRef}
          onPointerDown={(e) => {
            draggingRef.current = true;
            updateSquareAt(e.clientX, e.clientY);
          }}
          className="relative w-full h-48 rounded-xl overflow-hidden cursor-crosshair border border-[var(--border)] select-none touch-none"
          style={{ backgroundColor: pureHueHex }}
        >
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))' }}
          />
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))' }}
          />
          <div
            className="absolute w-4 h-4 rounded-full border-2 border-white shadow-md -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: `${hsv.s}%`,
              top: `${100 - hsv.v}%`,
              backgroundColor: currentHex,
            }}
          />
        </div>

        {/* Hue Track Slider */}
        <div className="mt-4">
          <CustomSlider
            label="Hue"
            value={Math.round(hsv.h)}
            min={0}
            max={359}
            unit="°"
            trackBackground="linear-gradient(90deg, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
            onChange={(nextH) => syncFromHsv({ ...hsv, h: nextH })}
          />
        </div>

        {/* Single-border HEX & Unified RGB Inputs */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">HEX</label>
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => handleHexChange(e.target.value)}
              spellCheck={false}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              RGB (Single Unified Input)
            </label>
            <input
            aria-label="Rgb"
              type="text"
              value={rgbDraft}
              onChange={(e) => handleRgbChange(e.target.value)}
              placeholder="rgb(139, 117, 201)"
              spellCheck={false}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        {/* Before / After Swatch Comparison */}
        <div className="mt-4 grid grid-cols-2 rounded-xl overflow-hidden border border-[var(--border)] h-12">
          <button
            type="button"
            onClick={() => {
              const rgb = hexToRgb(initialHex) || { r: 139, g: 117, b: 201 };
              setHsv(rgbToHsvExact(rgb));
              setHexDraft(initialHex);
              setRgbDraft(formatRgb(rgb));
            }}
            className="flex items-center justify-center text-xs font-mono font-medium cursor-pointer"
            style={{ backgroundColor: initialHex, color: recommendedTextColor(initialHex) }}
            title="Reset to previous color"
          >
            Prev: {initialHex}
          </button>
          <div
            className="flex items-center justify-center text-xs font-mono font-medium"
            style={{ backgroundColor: currentHex, color: recommendedTextColor(currentHex) }}
          >
            New: {currentHex}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={close}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] cursor-pointer min-h-10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 rounded-xl text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            Apply color
          </button>
        </div>
      </div>
    </div>
  );
}
