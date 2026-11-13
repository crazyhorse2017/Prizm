import { useState } from 'react';
import {
  Bookmark,
  Code2,
  Compass,
  Copy,
  Download,
  Edit3,
  Layout,
  Lock,
  Plus,
  Share2,
  Sliders,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { apiClient } from '../utils/apiClient.js';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatCssVariablesExport,
  formatTxtExport,
} from '../utils/exportHelpers.js';

export function SavedPalettesPage() {
  const {
    user,
    savedColors,
    setSavedColors,
    savedPalettes,
    setSavedPalettes,
    activePalette,
    setActiveColor,
    setActivePalette,
    savePaletteToAccount,
    requireAuth,
    openConfirm,
    navigate,
    showToast,
  } = usePrizm();

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');

  if (!user) {
    return (
      <div className="prizm-page-enter max-w-2xl mx-auto py-12">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Lock size={26} />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Saved Colors &amp; Palettes</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            Every creation and analysis instrument works immediately while signed out. Sign in or create a free Prizm account to build and export your personal saved library.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => requireAuth('Sign in to access your saved colors and palettes.')}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              Sign In / Create Account
            </button>
            <button
              type="button"
              onClick={() => navigate('palette-maker')}
              className="px-5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-semibold text-[var(--text)] cursor-pointer"
            >
              Open Palette Maker
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleRenameSave = async (pal) => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    const res = await apiClient.updateSavedPalette(pal.id, {
      name: trimmed,
      colors: pal.colors,
    });
    if (res.ok) {
      setSavedPalettes(res.data.savedPalettes || []);
      setEditingId(null);
      showToast('Palette renamed', 'success');
    } else {
      showToast(res.data?.error || 'Could not rename palette.', 'error');
    }
  };

  const handleDeletePalette = async (pal) => {
    const ok = await openConfirm({
      title: 'Delete Saved Palette?',
      message: `Remove "${pal.name}" permanently from your saved library?`,
      confirmLabel: 'Delete Palette',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteSavedPalette(pal.id);
    if (res.ok) {
      setSavedPalettes(res.data.savedPalettes || []);
      showToast('Palette removed');
    }
  };

  const handleDeleteColor = async (col) => {
    const ok = await openConfirm({
      title: 'Remove Saved Color?',
      message: `Delete ${col.name || col.hex} (${col.hex}) from your saved colors?`,
      confirmLabel: 'Remove Color',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteSavedColor(col.id);
    if (res.ok) {
      setSavedColors(res.data.savedColors || []);
      showToast(`Removed ${col.hex}`);
    }
  };

  const handleSharePalette = async (pal) => {
    const res = await apiClient.createPost({
      kind: 'palette',
      title: pal.name,
      caption: 'Shared from my Prizm library.',
      colors: pal.colors,
      tags: ['saved', 'palette'],
    });
    if (res.ok) {
      showToast(`Shared "${pal.name}" to Community Feed`, 'success');
    } else {
      showToast(res.data?.error || 'Could not share palette.', 'error');
    }
  };

  return (
    <div className="prizm-page-enter space-y-8 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Saved Library</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Synced cloud workspace for @{user.username} &middot; {savedPalettes.length} palettes, {savedColors.length} colors.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await savePaletteToAccount(activePalette, newName.trim() || 'Active Workspace Palette');
            if (ok) setNewName('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name active palette..."
            className="px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Plus size={14} /> Save Current
          </button>
        </form>
      </div>

      {/* Saved Palettes */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
          <Bookmark size={17} className="text-[var(--accent)]" /> Saved Palettes ({savedPalettes.length})
        </h2>

        {savedPalettes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No saved palettes yet. Click <strong>Save Current</strong> above or save from Palette Maker, Quick Create, or Prizm AI.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedPalettes.map((pal) => (
              <div
                key={pal.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
              >
                <div className="flex h-20 w-full border-b border-[var(--border)]">
                  {pal.colors.map((hex, i) => (
                    <div
                      key={`${hex}_${i}`}
                      className="flex-1 h-full flex items-end justify-center pb-1 font-mono text-[10px] font-bold"
                      style={{ backgroundColor: hex, color: '#FFF', textShadow: '0 1px 2px rgba(0,0,0,0.65)' }}
                    >
                      {hex}
                    </div>
                  ))}
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    {editingId === pal.id ? (
                      <div className="flex-1 flex gap-2">
                        <input
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--accent)] text-xs text-[var(--text)] focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameSave(pal)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-sm font-bold text-[var(--text)] truncate">{pal.name}</h3>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(pal.id);
                          setEditDraft(pal.name);
                        }}
                        aria-label="Rename palette"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePalette(pal)}
                        aria-label="Delete palette"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--panel)] cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(pal.colors);
                        navigate('palette-maker');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-semibold text-[var(--text)] cursor-pointer"
                    >
                      <Sliders size={12} /> Maker
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(pal.colors);
                        navigate('design-preview');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-semibold text-[var(--text)] cursor-pointer"
                    >
                      <Layout size={12} /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(pal.colors);
                        navigate('css-generator');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-semibold text-[var(--text)] cursor-pointer"
                    >
                      <Code2 size={12} /> CSS
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(pal.colors.join(', '));
                        showToast('Copied HEX array');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text)] cursor-pointer"
                    >
                      <Copy size={12} /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${pal.name.toLowerCase().replace(/\s+/g, '-')}.css`,
                          formatCssVariablesExport(pal.colors, 'semantic'),
                          'text/css;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text)] cursor-pointer"
                    >
                      <Download size={12} /> .css
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${pal.name.toLowerCase().replace(/\s+/g, '-')}.txt`,
                          formatTxtExport(pal.colors),
                          'text/plain;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text)] cursor-pointer"
                    >
                      <Download size={12} /> .txt
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSharePalette(pal)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-semibold cursor-pointer"
                    >
                      <Share2 size={12} /> Share
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Individual Colors */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--text)]">Saved Colors ({savedColors.length})</h2>
        {savedColors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No saved colors yet. Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel)] font-mono">S</kbd> or click Save Color inside Color Explorer or Quick Create.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {savedColors.map((col) => (
              <div
                key={col.id}
                className="rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(col.hex);
                    navigate('explorer');
                  }}
                  className="w-full h-20 cursor-pointer"
                  style={{ backgroundColor: col.hex }}
                  title={`Open ${col.hex} in Explorer`}
                />
                <div className="p-2.5 flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text)] truncate">{col.name}</div>
                    <div className="text-[11px] font-mono text-[var(--text-secondary)]">{col.hex}</div>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(col.hex);
                        showToast(`Copied ${col.hex}`);
                      }}
                      aria-label="Copy HEX"
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteColor(col)}
                      aria-label="Delete color"
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
