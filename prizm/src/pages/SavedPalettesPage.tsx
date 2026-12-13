import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Bookmark,
  Code2,
  Copy,
  Download,
  Edit3,
  Layers,
  Layout,
  Lock,
  Plus,
  Share2,
  Sliders,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import { nextLimitStep } from '../utils/plans.ts';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatCssVariablesExport,
  formatTxtExport,
  formatBatchLibraryCss,
} from '../utils/exportHelpers.ts';
import { downloadZipFile } from '../utils/zipWriter.ts';
import { buildLibraryBundle, cleanBundleFormats } from '../utils/bundleFormats.ts';
import { BundleFormatsModal } from '../components/saved/BundleFormatsModal.tsx';
import { useExportNaming } from '../components/export/NamingToggle.tsx';
import type { SavedColor, SavedPalette } from '../types/prizm.ts';

export function SavedPalettesPage() {
  const {
    user,
    planTier,
    entitlements,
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
    canUseExport,
    settings,
    setSettings,
    openCheckoutModal,
  } = usePrizm();

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  if (!user) {
    return (
      <div className="prizm-page-enter max-w-2xl mx-auto py-12 prizm-ui-noselect">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10 text-center space-y-4 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Lock size={26} />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Saved colors and palettes</h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            Sign in or create a free account to save and export your personal color library.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => requireAuth('Sign in to access your saved colors and palettes.')}
              className="px-6 py-2.5 rounded-xl text-sm font-medium cursor-pointer min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              Sign In / Create Account
            </button>
            <button
              type="button"
              onClick={() => navigate('palette-maker')}
              className="px-5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-sm font-medium text-[var(--text)] cursor-pointer min-h-10"
            >
              Open Palette Maker
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Quota computations
  const isUnlimited =
    planTier === 'owner' ||
    Boolean(entitlements?.unlimited) ||
    entitlements?.maxSavedColors == null;
  const maxColorsDisplay = isUnlimited ? '∞' : entitlements.maxSavedColors;
  const maxPalettesDisplay = isUnlimited ? '∞' : entitlements.maxSavedPalettes;

  const isOverColors =
    !isUnlimited && savedColors.length > (entitlements.maxSavedColors ?? 25);
  const isOverPalettes =
    !isUnlimited && savedPalettes.length > (entitlements.maxSavedPalettes ?? 10);
  const isOverQuota = !isUnlimited && (isOverColors || isOverPalettes);

  const canExportTxt = canUseExport('txt');
  const limitStep = nextLimitStep(entitlements);
  const storageMessage = limitStep
    ? `Storage quota reached. ${limitStep.name === 'All of Prizm' ? 'All of Prizm' : 'Any paid plan'} saves up to ${limitStep.palettes} palettes and ${limitStep.colors.toLocaleString()} colors.`
    : 'Storage quota reached.';
  const openStorageCheckout = () =>
    openCheckoutModal(storageMessage, limitStep ? { initialTier: limitStep.tier } : undefined);
  const canExportBundle = canUseExport('bundle');
  const [bundleOpen, setBundleOpen] = useState(false);
  const [naming] = useExportNaming();
  const savedBundleFormats = cleanBundleFormats(settings.bundleFormats);

  const handleRenameSave = async (pal: SavedPalette) => {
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

  const handleDeletePalette = async (pal: SavedPalette) => {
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

  const handleDeleteColor = async (col: SavedColor) => {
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

  const handleSharePalette = async (pal: SavedPalette) => {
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

  const handleSaveCurrent = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !isUnlimited &&
      savedPalettes.length >= (entitlements.maxSavedPalettes ?? 10)
    ) {
      openStorageCheckout();
      showToast('Storage limit reached. Upgrade to unlock more saved palettes!', 'warning');
      return;
    }
    const ok = await savePaletteToAccount(
      activePalette,
      newName.trim() || 'Active Workspace Palette'
    );
    if (ok) setNewName('');
  };

  const handleBatchCssExport = () => {
    if (!canExportBundle) {
      openCheckoutModal('Library exports come with Prizm Developer or All of Prizm.', { initialTier: 'developer_monthly' });
      return;
    }
    if (savedPalettes.length === 0) {
      showToast('No saved palettes to export', 'warning');
      return;
    }
    downloadTextFile(
      'prizm-library.css',
      formatBatchLibraryCss(savedPalettes, naming),
      'text/css;charset=utf-8'
    );
    showToast('Downloaded prizm-library.css', 'success');
  };

  const handleBatchBundleExport = () => {
    if (!canExportBundle) {
      openCheckoutModal('Download your whole palette library as one .zip with Prizm Developer or All of Prizm.', {
        initialTier: 'developer_monthly',
      });
      return;
    }
    if (savedPalettes.length === 0) {
      showToast('No saved palettes to export', 'warning');
      return;
    }
    setBundleOpen(true);
  };

  const downloadLibraryBundle = (ids: string[]) => {
    const palettes = savedPalettes
      .filter((p) => Array.isArray(p?.colors) && p.colors.length > 0)
      .map((p, i) => ({ name: String(p.name || `Palette ${i + 1}`), colors: p.colors as string[] }));
    // Only the formats this account can use go in (the bundle comes with Developer; design files need Design).
    downloadZipFile('prizm-library.zip', buildLibraryBundle(palettes, ids.filter((id) => canUseExport(id)), naming));
    setBundleOpen(false);
    showToast('Downloaded prizm-library.zip', 'success');
  };

  return (
    <div className="prizm-page-enter space-y-8 pb-12">
      <BundleFormatsModal
        open={bundleOpen}
        initial={savedBundleFormats}
        paletteCount={savedPalettes.length}
        onClose={() => setBundleOpen(false)}
        onSave={(ids) => {
          setSettings({ bundleFormats: ids });
          showToast('Bundle formats saved', 'success');
        }}
        onDownload={downloadLibraryBundle}
      />
      {/* Top Header & Quota Progress */}
      <div className="flex flex-wrap items-center justify-between gap-4 prizm-ui-noselect">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Saved library</h1>
          <div className="flex flex-wrap items-center gap-2.5 mt-1.5">
            <span className="text-xs text-[var(--text-secondary)]">
              Synced cloud workspace for @{user.username},
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-mono font-medium text-[var(--text)]">
              <span>Palettes: <strong>{savedPalettes.length}</strong> / {maxPalettesDisplay}</span>
              <span className="text-[var(--text-secondary)]">|</span>
              <span>Colors: <strong>{savedColors.length}</strong> / {maxColorsDisplay}</span>
            </span>
            {limitStep && (
              <button
                type="button"
                onClick={openStorageCheckout}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--crown-gold-soft)] border border-[var(--crown-gold)]/40 text-[var(--text)] text-xs font-medium hover:border-[var(--crown-gold)] cursor-pointer transition-colors min-h-10"
                title={`Upgrade to ${limitStep.name}`}
              >
                <CrownBadge label={limitStep.name === 'All of Prizm' ? 'All of Prizm' : 'paid plans'} showLabel={false} size={11} />
                <span>Upgrade ({limitStep.palettes} palettes / {limitStep.colors.toLocaleString()} colors)</span>
              </button>
            )}
          </div>
        </div>

        {/* Action Controls: Save Current & Batch Export */}
        <div className="flex flex-wrap items-center gap-2">
          {savedPalettes.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleBatchCssExport}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer border transition-colors min-h-10 ${
                  canExportBundle
                    ? 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)]'
                    : 'bg-[var(--crown-gold-soft)] border-[var(--crown-gold)]/35 text-[var(--text)] hover:border-[var(--crown-gold)]'
                }`}
                title={
                  canExportBundle
                    ? 'Export entire palette library to scoped CSS variables'
                    : 'Library CSS export comes with Prizm Developer'
                }
              >
                <Layers
                  size={13}
                  className={canExportBundle ? 'text-[var(--accent)]' : 'text-[var(--crown-gold)]'}
                />
                <span>Export library CSS</span>
                {!canExportBundle && <CrownBadge label="Developer" size={11} />}
              </button>

              <button
                type="button"
                onClick={handleBatchBundleExport}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer border transition-colors min-h-10 ${
                  canExportBundle
                    ? 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)]'
                    : 'bg-[var(--crown-gold-soft)] border-[var(--crown-gold)]/35 text-[var(--text)] hover:border-[var(--crown-gold)]'
                }`}
                title={
                  canExportBundle
                    ? 'Pick formats and download your library as prizm-library.zip'
                    : 'Download your whole library as one .zip with Prizm Developer'
                }
              >
                <Download
                  size={13}
                  className={canExportBundle ? 'text-[var(--accent)]' : 'text-[var(--crown-gold)]'}
                />
                <span>Export bundle</span>
                {!canExportBundle && <CrownBadge label="Developer" size={11} />}
              </button>
            </div>
          )}

          <form onSubmit={handleSaveCurrent} className="flex gap-2">
            <input
            aria-label="Name active palette"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name active palette..."
              className="px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Plus size={14} /> Save current
            </button>
          </form>
        </div>
      </div>

      {/* Helpful Non-blocking Over-Quota Notice (Semantic CUD styling) */}
      {isOverQuota && (
        <div
          className="p-4 rounded-2xl border border-prizm-status-danger text-[var(--text)] text-xs flex items-start gap-3 leading-relaxed prizm-ui-noselect"
          style={{ backgroundColor: 'color-mix(in srgb, var(--status-danger) 12%, transparent)' }}
        >
          <AlertCircle size={18} className="prizm-status-danger shrink-0 mt-0.5" />
          <div className="flex-1 space-y-0.5">
            <div className="font-bold prizm-status-danger">
              Over-Quota Storage Notice
            </div>
            <p className="text-[var(--text-secondary)]">
              Existing items remain readable, copyable, .css-exportable, and deletable; free slots or re-upgrade to save new ones.
            </p>
          </div>
          <button
            type="button"
            onClick={openStorageCheckout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-prizm-status-danger text-white text-xs font-medium cursor-pointer shrink-0 hover:opacity-95 shadow-sm min-h-10"
          >
            <CrownBadge label="paid plans" showLabel={false} size={11} className="border-0 bg-white/20 text-white" />
            <span>Re-upgrade</span>
          </button>
        </div>
      )}

      {/* Saved Palettes */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
          <Bookmark size={17} className="text-[var(--accent)]" /> Saved Palettes ({savedPalettes.length})
        </h2>

        {savedPalettes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-secondary)] prizm-ui-noselect">
            No saved palettes yet. Click <strong>Save current</strong> above or save from Palette Maker, Quick Create, or Prizm AI.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedPalettes.map((pal) => (
              <div
                key={pal.id}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex flex-col justify-between"
              >
                <div className="flex h-20 w-full border-b border-[var(--border)] select-text">
                  {pal.colors.map((hex: string, i: number) => (
                    <div
                      key={`${hex}_${i}`}
                      className="flex-1 h-full flex items-end justify-center pb-1 font-mono text-xs font-bold select-text"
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
                          className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--accent)] text-xs text-[var(--text)] focus:outline-none select-text"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameSave(pal)}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
                          style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-sm font-bold text-[var(--text)] truncate select-text">
                        {pal.name}
                      </h3>
                    )}

                    <div className="flex items-center gap-1 prizm-ui-noselect">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(pal.id);
                          setEditDraft(pal.name);
                        }}
                        aria-label="Rename palette"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePalette(pal)}
                        aria-label="Delete palette"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-prizm-status-danger hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs prizm-ui-noselect">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(pal.colors);
                        navigate('palette-maker');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Sliders size={12} /> Maker
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(pal.colors);
                        navigate('design-preview');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Layout size={12} /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(pal.colors);
                        navigate('css-generator');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Code2 size={12} /> CSS
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(pal.colors.join(', '));
                        showToast('Copied HEX array');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Copy size={12} /> Copy
                    </button>

                    {/* Per-palette Download .css button is FREE */}
                    <button
                      type="button"
                      onClick={() => {
                        downloadTextFile(
                          `${pal.name.toLowerCase().replace(/\s+/g, '-')}.css`,
                          formatCssVariablesExport(pal.colors, naming),
                          'text/css;charset=utf-8'
                        );
                        showToast(`Downloaded ${pal.name}.css`, 'success');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
                      title="Download CSS custom properties (Free)"
                    >
                      <Download size={12} /> .css
                    </button>

                    {/* Per-palette .txt export button (Developer plan) */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!canExportTxt) {
                          openCheckoutModal('Plain-text and token exports come with Prizm Developer or All of Prizm.', {
                            initialTier: 'developer_monthly',
                          });
                          return;
                        }
                        downloadTextFile(
                          `${pal.name.toLowerCase().replace(/\s+/g, '-')}.txt`,
                          formatTxtExport(pal.colors),
                          'text/plain;charset=utf-8'
                        );
                        showToast(`Downloaded ${pal.name}.txt`, 'success');
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border cursor-pointer min-h-10 ${
                        canExportTxt
                          ? 'bg-[var(--background)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)]'
                          : 'bg-[var(--crown-gold-soft)] border-[var(--crown-gold)]/40 text-[var(--text)] hover:border-[var(--crown-gold)]'
                      }`}
                      title={canExportTxt ? 'Download plain text hexes' : 'Plain-text exports come with Prizm Developer'}
                    >
                      <Download size={12} />
                      <span>.txt</span>
                      {!canExportTxt && <CrownBadge label="Developer" size={10} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSharePalette(pal)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-medium cursor-pointer min-h-10"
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
        <h2 className="text-lg font-bold text-[var(--text)] prizm-ui-noselect">
          Saved Colors ({savedColors.length})
        </h2>
        {savedColors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-secondary)] prizm-ui-noselect">
            No saved colors yet. Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel)] font-mono">S</kbd> or click Save Color inside Color Explorer or Quick Create.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {savedColors.map((col) => (
              <div
                key={col.id}
                className="rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(col.hex);
                    navigate('explorer');
                  }}
                  className="w-full h-20 cursor-pointer prizm-ui-noselect"
                  style={{ backgroundColor: col.hex }}
                  title={`Open ${col.hex} in Explorer`}
                />
                <div className="p-2.5 flex items-center justify-between gap-1">
                  <div className="min-w-0 select-text">
                    <div className="text-xs font-medium text-[var(--text)] truncate select-text">
                      {col.name}
                    </div>
                    <div className="text-xs font-mono text-[var(--text-secondary)] select-text">
                      {col.hex}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 prizm-ui-noselect">
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(col.hex);
                        showToast(`Copied ${col.hex}`);
                      }}
                      aria-label="Copy HEX"
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteColor(col)}
                      aria-label="Delete color"
                      className="p-1 text-[var(--text-secondary)] hover:text-prizm-status-danger cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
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
