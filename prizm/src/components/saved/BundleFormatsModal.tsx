import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BUNDLE_FORMATS, DEFAULT_BUNDLE_FORMATS } from '../../utils/bundleFormats.ts';
import type { BundleGroup } from '../../utils/bundleFormats.ts';
import { NamingToggle } from '../export/NamingToggle.tsx';

const GROUPS: BundleGroup[] = ['Images and print', 'Code', 'Design tokens', 'Design apps'];

type Props = {
  open: boolean;
  initial: string[];
  paletteCount: number;
  /** Replaces the line under the title (it counts library palettes by default). */
  subtitle?: string;
  onClose: () => void;
  onSave: (ids: string[]) => void;
  onDownload: (ids: string[]) => void;
};

/** Picks which formats go into the saved library's .zip, and can remember the choice. */
export function BundleFormatsModal({ open, initial, paletteCount, subtitle, onClose, onSave, onDownload }: Props) {
  const [picked, setPicked] = useState<string[]>(initial);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setPicked(initial);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.querySelector<HTMLElement>('input')?.focus();
    return () => window.removeEventListener('keydown', onKey);
    // Reset the picks only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const toggle = (id: string) =>
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const ordered = BUNDLE_FORMATS.filter((f) => picked.includes(f.id)).map((f) => f.id);

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bundle-formats-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-2xl max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div>
            <h3 id="bundle-formats-title" className="text-lg font-semibold text-[var(--text)]">
              Export bundle
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {subtitle || `Each of your ${paletteCount} palette${paletteCount === 1 ? '' : 's'} gets a folder with the formats you pick.`}
            </p>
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

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 mt-4">
          <span className="text-sm text-[var(--text-secondary)]">
            Color names in code files. Images and app palettes use each color&apos;s catalog name.
          </span>
          <NamingToggle />
        </div>

        <div className="flex gap-4 px-6 mt-2 text-sm">
          <button type="button" onClick={() => setPicked(BUNDLE_FORMATS.map((f) => f.id))} className="underline underline-offset-4 text-[var(--text)] cursor-pointer min-h-10">
            Select all
          </button>
          <button type="button" onClick={() => setPicked([...DEFAULT_BUNDLE_FORMATS])} className="underline underline-offset-4 text-[var(--text)] cursor-pointer min-h-10">
            Back to the defaults
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-2 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <fieldset key={group} className="min-w-0">
              <legend className="text-sm font-semibold text-[var(--text)] mb-1">{group}</legend>
              {BUNDLE_FORMATS.filter((f) => f.group === group).map((f) => (
                <label key={f.id} className="flex items-center gap-3 min-h-10 cursor-pointer text-sm text-[var(--text)]">
                  <input
                    type="checkbox"
                    checked={picked.includes(f.id)}
                    onChange={() => toggle(f.id)}
                    className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                  />
                  <span>{f.label}</span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 mt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => onSave(ordered)}
            disabled={ordered.length === 0}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] cursor-pointer min-h-10 disabled:opacity-50 disabled:cursor-default"
          >
            Save preferences
          </button>
          <button
            type="button"
            onClick={() => onDownload(ordered)}
            disabled={ordered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer min-h-10 disabled:opacity-50 disabled:cursor-default"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Download size={15} />
            {ordered.length === 0 ? 'Pick at least one format' : `Download ${ordered.length} format${ordered.length === 1 ? '' : 's'} (.zip)`}
          </button>
        </div>
      </div>
    </div>
  );
}
