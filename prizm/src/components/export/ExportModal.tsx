import { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import { downloadBytes } from '../../utils/paletteFormats.ts';
import { downloadTextFile } from '../../utils/exportHelpers.ts';
import { downloadZipFile } from '../../utils/zipWriter.ts';

export type ExportItem = { id: string; label: string; size: string; file: string; mime: string; build: () => string | Uint8Array };

type Props = {
  open: boolean;
  title: string;
  subtitle: string;
  /** CSS background for the preview square: a color or a gradient. */
  swatch: string;
  slug: string;
  items: ExportItem[];
  onClose: () => void;
  onDone?: (message: string) => void;
};

/** One file per row, or every file in one .zip. Shared by color, palette and gradient exports. */
export function ExportModal({ open, title, subtitle, swatch, slug, items, onClose, onDone }: Props) {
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

  const save = (f: ExportItem) => {
    const out = f.build();
    const file = `${slug}-${f.file}`;
    if (typeof out === 'string') downloadTextFile(file, out, f.mime);
    else downloadBytes(file, out, f.mime);
    onDone?.(`Downloaded ${file}`);
  };
  const saveAll = () => {
    downloadZipFile(`${slug}.zip`, items.map((f) => ({ name: `${slug}/${slug}-${f.file}`, content: f.build() })));
    onDone?.(`Downloaded ${slug}.zip`);
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 shrink-0 border border-[var(--border)]" style={{ background: swatch }} aria-hidden="true" />
            <div className="min-w-0">
              <h3 id="export-modal-title" className="text-lg font-semibold text-[var(--text)] truncate">
                {title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] font-mono truncate">{subtitle}</p>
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
          {items.map((f, i) => (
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
