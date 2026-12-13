import { useEffect, useRef, useState } from 'react';
import type { Histogram } from '../../utils/photoPro/histogram.ts';
import { WAVEFORM_COLS, WAVEFORM_ROWS } from '../../utils/photoPro/histogram.ts';
import { ProSegments } from './ProControls.tsx';

const W = 256;
const H = 90;

function cssVar(el: Element, name: string, fallback: string): string {
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

/** What the pointer is over on the photo. */
export interface PixelReadout {
  r: number;
  g: number;
  b: number;
}

function readoutText(p: PixelReadout): string {
  const hex = '#' + [p.r, p.g, p.b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  const mx = Math.max(p.r, p.g, p.b) / 255;
  const mn = Math.min(p.r, p.g, p.b) / 255;
  const l = (mx + mn) / 2;
  const d = mx - mn;
  let h = 0;
  if (d > 1e-6) {
    const [r, g, b] = [p.r / 255, p.g / 255, p.b / 255];
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = Math.round(((h * 60) % 360 + 360) % 360);
  }
  const sat = d < 1e-6 ? 0 : Math.round((d / (1 - Math.abs(2 * l - 1))) * 100);
  return `${hex}  RGB ${p.r} ${p.g} ${p.b}  HSL ${h}° ${sat}% ${Math.round(l * 100)}%`;
}

/** RGB histogram (or a luminance waveform), how much of the photo is clipped, and the colour under the pointer. */
export function HistogramView({ histogram, waveform, readout }: { histogram: Histogram | null; waveform?: Uint32Array | null; readout?: PixelReadout | null }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'histogram' | 'waveform'>('histogram');

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (mode === 'waveform') {
      if (!waveform) return;
      let peak = 1;
      for (let i = 0; i < waveform.length; i++) peak = Math.max(peak, waveform[i]);
      const img = ctx.createImageData(WAVEFORM_COLS, WAVEFORM_ROWS);
      for (let row = 0; row < WAVEFORM_ROWS; row++) {
        for (let col = 0; col < WAVEFORM_COLS; col++) {
          const a = Math.min(1, Math.sqrt(waveform[row * WAVEFORM_COLS + col] / peak) * 1.6);
          const o = ((WAVEFORM_ROWS - 1 - row) * WAVEFORM_COLS + col) * 4;
          img.data[o] = img.data[o + 1] = img.data[o + 2] = 235;
          img.data[o + 3] = Math.round(a * 255);
        }
      }
      const tmp = document.createElement('canvas');
      tmp.width = WAVEFORM_COLS;
      tmp.height = WAVEFORM_ROWS;
      tmp.getContext('2d')?.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tmp, 0, 0, W, H);
      return;
    }
    if (!histogram || !histogram.total) return;
    const all = [histogram.r, histogram.g, histogram.b, histogram.luma];
    // Ignore the two end bins when scaling, so a clipped sky doesn't flatten the rest.
    let peak = 1;
    for (const ch of all) for (let i = 1; i < 255; i++) peak = Math.max(peak, ch[i]);
    const y = (v: number) => H - Math.min(1, Math.sqrt(v / peak)) * (H - 2);
    const area = (ch: Uint32Array, color: string) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < 256; i++) ctx.lineTo(i, y(ch[i]));
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    ctx.globalCompositeOperation = 'source-over';
    area(histogram.luma, cssVar(canvas, '--pro-luma', 'rgba(128,128,128,0.35)'));
    ctx.globalCompositeOperation = 'screen';
    area(histogram.r, cssVar(canvas, '--pro-red-soft', 'rgba(230,60,60,0.45)'));
    area(histogram.g, cssVar(canvas, '--pro-green-soft', 'rgba(60,200,90,0.45)'));
    area(histogram.b, cssVar(canvas, '--pro-blue-soft', 'rgba(60,110,240,0.45)'));
    ctx.globalCompositeOperation = 'source-over';
  }, [histogram, waveform, mode]);

  const pct = (n: number) => (histogram && histogram.total ? ((n / histogram.total) * 100).toFixed(1) : '0.0');
  return (
    <figure className="px-4 pt-4 pb-3 border-b border-[var(--border)]">
      <div className="flex justify-end pb-2">
        <ProSegments
          label="Graph"
          value={mode}
          options={[
            { id: 'histogram', label: 'Histogram' },
            { id: 'waveform', label: 'Waveform' },
          ]}
          onChange={setMode}
        />
      </div>
      <canvas
        ref={ref}
        width={W}
        height={H}
        role="img"
        aria-label={mode === 'waveform' ? 'Brightness waveform of the edited photo, left to right' : 'Histogram of the edited photo'}
        className="w-full h-[90px] bg-[var(--background)] border border-[var(--border)]"
      />
      <figcaption className="mt-1.5 flex justify-between text-xs text-[var(--text-secondary)] font-mono tabular-nums">
        <span>Shadows clipped {pct(histogram?.clippedLow || 0)}%</span>
        <span>Highlights clipped {pct(histogram?.clippedHigh || 0)}%</span>
      </figcaption>
      <p className="mt-1 min-h-4 text-xs text-[var(--text-secondary)] font-mono tabular-nums whitespace-pre select-text" aria-live="off">
        {readout ? readoutText(readout) : ' '}
      </p>
    </figure>
  );
}
