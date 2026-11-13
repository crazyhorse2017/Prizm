import React from 'react';
import { BookmarkPlus, Copy } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext';
import { generateOklchScale, getRecommendedTextColor } from '../../utils/colorMath';

interface OklchScaleStripProps {
  baseHex: string;
  title?: string;
  subtitle?: string;
  onSelectStep?: (hex: string) => void;
}

export const OklchScaleStrip: React.FC<OklchScaleStripProps> = ({
  baseHex,
  title = 'OKLCH Shade Scale (50–950)',
  subtitle,
  onSelectStep,
}) => {
  const { copyText, savePalette, setActiveColor } = usePrizm();
  const scale = generateOklchScale(baseHex);

  const handleStepClick = (hex: string) => {
    if (onSelectStep) {
      onSelectStep(hex);
    } else {
      setActiveColor(hex);
    }
  };

  return (
    <div className="space-y-3" data-testid="oklch-scale-strip">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text)]">{title}</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {subtitle ?? `Perceptually uniform OKLCH lightness ramp anchored to ${baseHex} hue`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              copyText(
                scale.map((s) => `--scale-${s.step}: ${s.hex};`).join('\n'),
                'OKLCH 50–950 CSS variables'
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] cursor-pointer"
          >
            <Copy size={12} />
            <span>Copy Scale</span>
          </button>
          <button
            type="button"
            onClick={() =>
              savePalette(
                `OKLCH Ramp ${baseHex}`,
                [scale[1].hex, scale[3].hex, scale[5].hex, scale[7].hex, scale[9].hex],
                'OKLCH Scale'
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] cursor-pointer"
          >
            <BookmarkPlus size={12} />
            <span>Save 5-Stop</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-1.5">
        {scale.map((stop) => {
          const textCol = getRecommendedTextColor(stop.hex);
          return (
            <button
              key={stop.step}
              type="button"
              onClick={() => handleStepClick(stop.hex)}
              title={`Step ${stop.step} · ${stop.hex} · OKLCH(${stop.oklch.l}% ${stop.oklch.c} ${stop.oklch.h})`}
              className="rounded-xl border border-[var(--border)] hover:border-[var(--accent)] overflow-hidden text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div
                className="h-14 p-1.5 flex flex-col justify-between"
                style={{ backgroundColor: stop.hex, color: textCol }}
              >
                <span className="font-mono text-[10px] font-bold">{stop.step}</span>
                <span className="font-mono text-[9px] opacity-90 truncate">{stop.hex}</span>
              </div>
              <div className="px-1.5 py-1 bg-[var(--panel)] font-mono text-[9px] text-[var(--text-secondary)] truncate">
                L {stop.oklch.l}%
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
