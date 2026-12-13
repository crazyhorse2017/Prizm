import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { CustomSelect } from '../ui/CustomSelect.tsx';
import { CustomSlider } from '../ui/CustomSlider.tsx';

export type ExportFormat = 'png' | 'jpeg' | 'webp';

export interface ExportSettings {
  format: ExportFormat;
  /** 1..100, for JPEG and WebP. */
  quality: number;
  /** Longest side in pixels, or 0 for full size. */
  longEdge: number;
}

const SIZES = [
  { value: '0', label: 'Full size' },
  { value: '4096', label: '4096 px long edge' },
  { value: '2048', label: '2048 px long edge' },
  { value: '1080', label: '1080 px long edge' },
];

/** Format, quality and size for the edited photo, saved as `[name]-edited.[ext]`. */
export function ExportDialog({
  open,
  name,
  fullSize,
  busy,
  onClose,
  onExport,
}: {
  open: boolean;
  name: string;
  fullSize: { w: number; h: number };
  busy: boolean;
  onClose: () => void;
  onExport: (s: ExportSettings) => void;
}) {
  const [settings, setSettings] = useState<ExportSettings>({ format: 'jpeg', quality: 92, longEdge: 0 });
  const first = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);
  if (!open) return null;

  const long = Math.max(fullSize.w, fullSize.h);
  const k = settings.longEdge && settings.longEdge < long ? settings.longEdge / long : 1;
  const w = Math.round(fullSize.w * k);
  const h = Math.round(fullSize.h * k);
  const ext = settings.format === 'jpeg' ? 'jpg' : settings.format;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-export-title"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="w-full max-w-sm bg-[var(--surface)] border border-[var(--border)] p-6 prizm-modal-enter" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="pro-export-title" className="text-lg font-medium text-[var(--text)]">
            Export photo
          </h2>
          <button
            ref={first}
            type="button"
            onClick={onClose}
            aria-label="Close export"
            className="min-w-10 min-h-10 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="mt-4 space-y-4">
          <CustomSelect
            label="Format"
            value={settings.format}
            options={[
              { value: 'jpeg', label: 'JPEG' },
              { value: 'png', label: 'PNG (lossless)' },
              { value: 'webp', label: 'WebP' },
            ]}
            onChange={(v) => setSettings((s) => ({ ...s, format: v as ExportFormat }))}
          />
          {settings.format !== 'png' ? (
            <CustomSlider
              label="Quality"
              value={settings.quality}
              min={40}
              max={100}
              onChange={(v) => setSettings((s) => ({ ...s, quality: v }))}
            />
          ) : null}
          <CustomSelect
            label="Size"
            value={String(settings.longEdge)}
            options={SIZES}
            onChange={(v) => setSettings((s) => ({ ...s, longEdge: Number(v) }))}
          />
          <p className="text-sm text-[var(--text-secondary)] font-mono break-all">
            {name}-edited.{ext}, {w} × {h}
          </p>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-10 border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onExport(settings)}
            className="inline-flex items-center gap-2 px-4 min-h-10 text-sm font-medium bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-90 cursor-pointer disabled:opacity-60"
          >
            <Download size={15} /> {busy ? 'Exporting…' : `Export ${ext.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
