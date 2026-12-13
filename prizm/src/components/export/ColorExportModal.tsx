import { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import {
  buildColorCardImage,
  buildColorDesktopWallpaper,
  buildColorPhoneWallpaper,
  buildColorStoryImage,
  colorSlug,
  formatColorCss,
  formatColorValuesText,
} from '../../utils/paletteImages.ts';
import { downloadBytes } from '../../utils/paletteFormats.ts';
import { downloadTextFile } from '../../utils/exportHelpers.ts';
import { downloadZipFile } from '../../utils/zipWriter.ts';
import { nearestCatalogName } from '../../data/colorCatalog.ts';

type ColorExport = { id: string; label: string; size: string; file: string; mime: string; build: (hex: string, name: string) => string | Uint8Array };

export const COLOR_EXPORTS: ColorExport[] = [
  { id: 'card', label: 'Color card', size: '1080×1350', file: 'card.png', mime: 'image/png', build: buildColorCardImage },
  { id: 'story', label: 'Instagram story', size: '1080×1920', file: 'story.png', mime: 'image/png', build: buildColorStoryImage },
  { id: 'phone', label: 'Phone wallpaper', size: '1170×2532', file: 'wallpaper-phone.png', mime: 'image/png', build: buildColorPhoneWallpaper },
  { id: 'desktop', label: 'Desktop wallpaper', size: '2560×1440', file: 'wallpaper-desktop.png', mime: 'image/png', build: buildColorDesktopWallpaper },
  { id: 'values', label: 'Every value', size: 'HEX to OKLCH, .txt', file: 'values.txt', mime: 'text/plain;charset=utf-8', build: formatColorValuesText },
  { id: 'css', label: 'CSS variable', size: '.css', file: 'color.css', mime: 'text/css;charset=utf-8', build: formatColorCss },
];

type Props = { open: boolean; hex: string; name?: string; onClose: () => void; onDone?: (message: string) => void };

/** Downloads one color as images or values. */
export function ColorExportModal({ open, hex, name = '', onClose, onDone }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.querySelector<HTMLElement>('button[data-first]')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const label = name || nearestCatalogName(hex);
  const slug = colorSlug(hex, name);
  const save = (f: ColorExport) => {
    const out = f.build(hex, name);
    const file = `${slug}-${f.file}`;
    if (typeof out === 'string') downloadTextFile(file, out, f.mime);
    else downloadBytes(file, out, f.mime);
    onDone?.(`Downloaded ${file}`);
  };
  const saveAll = () => {
    downloadZipFile(`${slug}.zip`, COLOR_EXPORTS.map((f) => ({ name: `${slug}/${f.file}`, content: f.build(hex, name) })));
    onDone?.(`Downloaded ${slug}.zip`);
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="color-export-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 shrink-0 border border-[var(--border)]" style={{ backgroundColor: hex }} aria-hidden="true" />
            <div className="min-w-0">
              <h3 id="color-export-title" className="text-lg font-semibold text-[var(--text)] truncate">
                Export {label}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] font-mono">{hex}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        <ul className="px-6 mt-4 overflow-y-auto">
          {COLOR_EXPORTS.map((f, i) => (
            <li key={f.id}>
              <button
                type="button"
                data-first={i === 0 ? '' : undefined}
                onClick={() => save(f)}
                className="w-full flex items-center justify-between gap-3 py-3 text-left cursor-pointer hover:bg-[var(--panel)] px-2 -mx-2 min-h-12"
              >
                <span>
                  <span className="block text-sm font-medium text-[var(--text)]">{f.label}</span>
                  <span className="block text-xs text-[var(--text-secondary)]">{f.size}</span>
                </span>
                <Download size={16} className="text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <div className="px-6 py-5 mt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={saveAll}
            className="w-full inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-medium cursor-pointer bg-[var(--text)] text-[var(--background)] hover:opacity-90"
          >
            <Download size={16} /> Download all (.zip)
          </button>
        </div>
      </div>
    </div>
  );
}
