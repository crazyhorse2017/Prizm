import React, { useState } from 'react';
import {
  Compass,
  Copy,
  Download,
  Edit3,
  LayoutTemplate,
  Paintbrush,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { SavedPaletteItem } from '../types/prizm';
import { getRecommendedTextColor } from '../utils/colorMath';
import { classifyColorOklch } from '../utils/colorClassification';
import { buildPaletteSvgCard } from '../utils/shareUrl';

export const SavedPalettesPage: React.FC = () => {
  const {
    savedPalettes,
    savedColors,
    savePalette,
    updatePalette,
    deleteSavedPalette,
    deleteSavedColor,
    openInExplorer,
    openPaletteInPage,
    openColorPicker,
    copyText,
    copyShareLink,
    requestConfirm,
    showToast,
  } = usePrizm();

  const [tab, setTab] = useState<'palettes' | 'colors'>('palettes');
  const [exportModal, setExportModal] = useState<{
    title: string;
    colors: string[];
  } | null>(null);
  const [exportFormat, setExportFormat] = useState<'css' | 'txt' | 'svg'>('css');

  const [editingPalette, setEditingPalette] = useState<SavedPaletteItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editColors, setEditColors] = useState<string[]>([]);

  const [creatingNew, setCreatingNew] = useState(false);
  const [newName, setNewName] = useState('New Palette');
  const [newColors, setNewColors] = useState<string[]>(['#0B0F19', '#8B75C9', '#65BFA5']);

  const formatExportContent = (title: string, colors: string[], format: 'css' | 'txt' | 'svg') => {
    if (format === 'svg') {
      return buildPaletteSvgCard({ title, colors });
    }
    if (format === 'css') {
      const vars = colors.map((hex, i) => `  --color-${i + 1}: ${hex};`).join('\n');
      return `:root {\n${vars}\n}`;
    }
    return colors.join('\n');
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`, 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Saved Palettes &amp; Colors
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Stored locally and synced to Firestore when signed in with Google
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setTab('palettes')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'palettes' ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
              }`}
              style={tab === 'palettes' ? { backgroundColor: 'var(--accent)' } : undefined}
            >
              Palettes ({savedPalettes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('colors')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'colors' ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
              }`}
              style={tab === 'colors' ? { backgroundColor: 'var(--accent)' } : undefined}
            >
              Colors ({savedColors.length})
            </button>
          </div>

          {tab === 'palettes' ? (
            <button
              type="button"
              onClick={() => setCreatingNew(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Plus size={14} />
              <span>Create Palette</span>
            </button>
          ) : (
            savedColors.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setExportModal({
                    title: 'Saved Colors Collection',
                    colors: savedColors.map((c) => c.hex),
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <Download size={14} />
                <span>Export Colors</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Saved Palettes List */}
      {tab === 'palettes' && (
        <>
          {savedPalettes.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-12 text-center space-y-3">
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                No saved palettes yet
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Create a custom palette directly here or save one from Quick Create, Color Harmony, or Palette Maker.
              </p>
              <button
                type="button"
                onClick={() => setCreatingNew(true)}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Create First Palette
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {savedPalettes.map((pal) => (
                <article
                  key={pal.id}
                  className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[var(--text)]">
                        {pal.name}
                      </h2>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {pal.colors.length} colors{pal.harmony ? ` · ${pal.harmony}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPalette(pal);
                          setEditName(pal.name);
                          setEditColors(pal.colors);
                        }}
                        aria-label={`Edit palette ${pal.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete saved palette?',
                            message: `Remove "${pal.name}" from your saved palettes?`,
                            confirmLabel: 'Delete',
                            destructive: true,
                            onConfirm: () => deleteSavedPalette(pal.id),
                          })
                        }
                        aria-label={`Delete palette ${pal.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--panel)] cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 h-16">
                    {pal.colors.map((hex, i) => (
                      <button
                        key={`${hex}-${i}`}
                        type="button"
                        title={`Copy ${hex}`}
                        onClick={() => copyText(hex, 'HEX')}
                        className="rounded-lg border border-[var(--border)] flex items-end justify-center p-1 font-mono text-[10px] font-semibold cursor-pointer"
                        style={{ backgroundColor: hex, color: getRecommendedTextColor(hex) }}
                      >
                        <span className="truncate">{hex}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openPaletteInPage(pal.colors, 'palette-maker')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                    >
                      <Paintbrush size={12} />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openPaletteInPage(pal.colors, 'design-preview')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                    >
                      <LayoutTemplate size={12} />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(pal.colors.join(', '), 'Palette HEX list')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                    >
                      <Copy size={12} />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyShareLink({ page: 'palette-maker', palette: pal.colors })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                    >
                      <Share2 size={12} />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportModal({ title: pal.name, colors: pal.colors })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer ml-auto"
                    >
                      <Download size={12} />
                      <span>Export</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Saved Colors Grid */}
      {tab === 'colors' && (
        <>
          {savedColors.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-12 text-center space-y-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                No saved colors yet
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Save individual colors from Color Explorer, Color Catalog, or Quick Create.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {savedColors.map((col) => {
                const tags = col.tags && col.tags.length > 0 ? col.tags : classifyColorOklch(col.hex).tags;
                return (
                  <div
                    key={col.id}
                    className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden"
                  >
                    <div
                      className="h-24 p-3 flex flex-col justify-end"
                      style={{ backgroundColor: col.hex, color: getRecommendedTextColor(col.hex) }}
                    >
                      <div className="font-mono text-sm font-bold">{col.hex}</div>
                      <div className="text-xs opacity-85 truncate">{col.name}</div>
                    </div>
                    <div className="px-3 pt-2.5 flex flex-wrap gap-1">
                      {tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 rounded bg-[var(--panel)] border border-[var(--border)] text-[10px] font-medium text-[var(--text-secondary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyText(col.hex, 'HEX')}
                          aria-label={`Copy ${col.hex}`}
                          className="p-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openInExplorer(col.hex)}
                          aria-label={`Open ${col.hex} in Explorer`}
                          className="p-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          <Compass size={12} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteSavedColor(col.id)}
                        aria-label={`Delete saved color ${col.hex}`}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Create New Palette Modal */}
      {creatingNew && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setCreatingNew(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Create Palette
              </h2>
              <button
                type="button"
                onClick={() => setCreatingNew(false)}
                aria-label="Close create palette modal"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label htmlFor="new-pal-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Palette Name
              </label>
              <input
                id="new-pal-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>Colors ({newColors.length}/5)</span>
                {newColors.length < 5 && (
                  <button
                    type="button"
                    onClick={() =>
                      openColorPicker('#D6A85F', (hex) => setNewColors((p) => [...p, hex]), 'Add Color')
                    }
                    className="text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    + Add color
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {newColors.map((hex, i) => (
                  <button
                    key={`${hex}-${i}`}
                    type="button"
                    onClick={() =>
                      openColorPicker(
                        hex,
                        (newHex) =>
                          setNewColors((p) => p.map((c, idx) => (idx === i ? newHex : c))),
                        'Edit Color'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] flex items-center gap-2 text-xs font-mono text-[var(--text)] cursor-pointer"
                  >
                    <span className="w-4 h-4 rounded" style={{ backgroundColor: hex }} />
                    <span>{hex}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreatingNew(false)}
                className="px-4 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  savePalette(newName, newColors, 'Custom');
                  setCreatingNew(false);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Save Palette
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Palette Modal */}
      {editingPalette && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingPalette(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">Edit Palette</h2>
              <button
                type="button"
                onClick={() => setEditingPalette(null)}
                aria-label="Close edit palette modal"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label htmlFor="edit-pal-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Palette Name
              </label>
              <input
                id="edit-pal-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {editColors.map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  type="button"
                  onClick={() =>
                    openColorPicker(
                      hex,
                      (newHex) =>
                        setEditColors((p) => p.map((c, idx) => (idx === i ? newHex : c))),
                      'Edit Palette Swatch'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] flex items-center gap-2 text-xs font-mono text-[var(--text)] cursor-pointer"
                >
                  <span className="w-4 h-4 rounded" style={{ backgroundColor: hex }} />
                  <span>{hex}</span>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingPalette(null)}
                className="px-4 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updatePalette(editingPalette.id, editName, editColors);
                  setEditingPalette(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export CSS / TXT Modal */}
      {exportModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setExportModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Export: {exportModal.title}
              </h2>
              <button
                type="button"
                onClick={() => setExportModal(null)}
                aria-label="Close export modal"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              {(['css', 'txt', 'svg'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportFormat(fmt)}
                  className={`py-1.5 rounded-lg text-xs font-semibold uppercase cursor-pointer ${
                    exportFormat === fmt ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
                  }`}
                  style={exportFormat === fmt ? { backgroundColor: 'var(--accent)' } : undefined}
                >
                  {fmt === 'svg' ? 'SVG Card' : fmt}
                </button>
              ))}
            </div>

            <pre className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] font-mono text-xs text-[var(--text)] overflow-auto max-h-56">
              {formatExportContent(exportModal.title, exportModal.colors, exportFormat)}
            </pre>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(
                    formatExportContent(exportModal.title, exportModal.colors, exportFormat),
                    `${exportFormat.toUpperCase()} export`
                  )
                }
                className="px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Copy Text
              </button>
              <button
                type="button"
                onClick={() => {
                  const content = formatExportContent(exportModal.title, exportModal.colors, exportFormat);
                  const slug = exportModal.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                  downloadFile(
                    content,
                    `${slug}.${exportFormat}`,
                    exportFormat === 'css'
                      ? 'text/css'
                      : exportFormat === 'svg'
                        ? 'image/svg+xml'
                        : 'text/plain'
                  );
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Download .{exportFormat}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
