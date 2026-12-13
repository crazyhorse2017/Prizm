import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Clock,
  Edit3,
  History,
  Plus,
  Shield,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import type { SiteUpdateEntry } from '../types/prizm.ts';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';

const BASELINE_UPDATES: SiteUpdateEntry[] = [
  {
    id: 'baseline-v6-2-plans',
    version: 'v6.2',
    category: 'release',
    title: 'New plans: Color, Design, Developer and All of Prizm',
    summaryWhat:
      'Plus and Pro are replaced by a plan for each part of Prizm: Color ($4.99 a month), Design ($7.99), Developer ($13.99) and All of Prizm ($18.99), each also sold yearly. Free accounts now save 10 palettes and 25 colors, up from 3 and 7. Anyone on Plus, Pro or Premium keeps everything they had, and one-time purchases stay for good. Palette Export now shows all 36 formats, and the bundle lets you pick which ones go in.',
    happenedAt: '2026-12-13T18:00:00.000Z',
    authorUsername: 'ghostrider279',
    authorDisplayName: 'Prizm Team',
    createdAt: '2026-12-13T18:00:00.000Z',
    updatedAt: '2026-12-13T18:00:00.000Z',
  },
  {
    id: 'baseline-v6-1-exports',
    version: 'v6.1',
    category: 'feature',
    title: 'Export colors, palettes and gradients as images',
    summaryWhat:
      'Color Explorer, Color of the Day, Palette Maker and the Gradient Generator each have an Export button. A color exports as a card with every format and its tints and shades, an Instagram story, phone and desktop wallpapers, its values and a CSS variable. A palette exports as swatch sheets, an Instagram post and story, and wallpapers drawn as a smooth gradient through its colors. A gradient exports as a card listing its stops, an image, wallpapers and CSS. Download one file or all of them as a .zip, each named after the color, palette or gradient. Also new: Saltwater Sunset, the sixth preset in Palette Maker and Design Preview.',
    happenedAt: '2026-12-12T23:00:00.000Z',
    authorUsername: 'ghostrider279',
    authorDisplayName: 'Prizm Team',
    createdAt: '2026-12-12T23:00:00.000Z',
    updatedAt: '2026-12-12T23:00:00.000Z',
  },
  {
    id: 'baseline-v6-product-split',
    version: 'v6.0',
    category: 'release',
    title: 'Prizm Color, Design Studio and the Developer Portal',
    summaryWhat:
      'Prizm is now three products under one account: Prizm Color (/color) for finding and collecting colors, Design Studio (/design) for checking and using them, and the Developer Portal (/dev) for code. Old links redirect. New: the Palette Grader, Palette Export with Adobe, Sketch and Procreate swatch files, more code formats in the CSS Generator, 52 languages in the Live IDE, and saved palettes on both the Color and Design home pages.',
    happenedAt: '2026-12-12T18:00:00.000Z',
    authorUsername: 'ghostrider279',
    authorDisplayName: 'Prizm Team',
    createdAt: '2026-12-12T18:00:00.000Z',
    updatedAt: '2026-12-12T18:00:00.000Z',
  },
  {
    id: 'baseline-v5-safety-e2ee',
    version: 'v5.0',
    category: 'release',
    title: 'End-to-End Encrypted Messaging, Custom Badges & Moderation Upgrades',
    summaryWhat:
      'Launched client-side ECDH P-256 + AES-GCM direct messaging with friend vs. message-request protection, Custom Badge Studio & ranking (up to 3 per account), Post Comments with likes & moderation controls, custom colored staff Community posts, user Watchlist alerts, Freeze/Suspend/Ban tiers, and Gemini username keyword safety checks.',
    happenedAt: '2026-11-15T09:00:00.000Z',
    authorUsername: 'ghostrider279',
    authorDisplayName: 'Prizm Team',
    createdAt: '2026-11-15T09:00:00.000Z',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'baseline-v4-studio-portal',
    version: 'v4.0',
    category: 'feature',
    title: 'Developer Portal & Custom Staff Identity Badges',
    summaryWhat:
      'Introduced Administrator Tools role toggles, Community Feed announcements, and custom identity badge emblems alongside improved palette exporting workflows.',
    happenedAt: '2026-10-20T16:00:00.000Z',
    authorUsername: 'ghostrider279',
    authorDisplayName: 'Prizm Team',
    createdAt: '2026-10-20T16:00:00.000Z',
    updatedAt: '2026-10-20T16:00:00.000Z',
  },
];

const CATEGORY_OPTIONS = [
  { value: 'release', label: 'Release' },
  { value: 'feature', label: 'Feature' },
  { value: 'fix', label: 'Fix' },
  { value: 'security', label: 'Security' },
];

const CATEGORY_BADGES: Record<string, { label: string; colorClass: string; icon: any }> = {
  release: {
    label: 'Release',
    colorClass: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40',
    icon: Sparkles,
  },
  feature: {
    label: 'Feature',
    colorClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
    icon: Sparkles,
  },
  fix: {
    label: 'Fix',
    colorClass: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
    icon: Wrench,
  },
  security: {
    label: 'Security',
    colorClass: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
    icon: Shield,
  },
};

function formatUpdateDateTime(iso: string): { dateText: string; timeText: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { dateText: iso, timeText: '' };
  }
  return {
    dateText: d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    timeText: d.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
}

export function UpdatesPage() {
  const { user, showToast, openConfirm, openUserProfile } = usePrizm();
  const [liveUpdates, setLiveUpdates] = useState<SiteUpdateEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const canManageUpdates = Boolean(
    user?.adminAccess?.permissions?.announcements ||
      user?.adminAccess?.permissions?.site_controls ||
      user?.isOwner
  );

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingEntry, setEditingEntry] = useState<SiteUpdateEntry | null>(null);
  const [titleInput, setTitleInput] = useState<string>('');
  const [summaryInput, setSummaryInput] = useState<string>('');
  const [versionInput, setVersionInput] = useState<string>('');
  const [categoryInput, setCategoryInput] = useState<string>('release');
  const [happenedAtInput, setHappenedAtInput] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const fetchUpdates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getUpdates();
      if (res.ok && Array.isArray(res.data?.updates)) {
        setLiveUpdates(res.data.updates);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUpdates();
  }, [fetchUpdates]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setTitleInput('');
    setSummaryInput('');
    setVersionInput('');
    setCategoryInput('release');
    const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setHappenedAtInput(nowLocal);
    setEditorOpen(true);
  };

  const openEditModal = (entry: SiteUpdateEntry) => {
    setEditingEntry(entry);
    setTitleInput(entry.title);
    setSummaryInput(entry.summaryWhat);
    setVersionInput(entry.version || '');
    setCategoryInput(entry.category || 'release');
    const dt = new Date(entry.happenedAt);
    const localIso = !Number.isNaN(dt.getTime())
      ? new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : '';
    setHappenedAtInput(localIso);
    setEditorOpen(true);
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim() || !summaryInput.trim()) {
      showToast('Enter both a headline and what changed.', 'error');
      return;
    }
    setSaving(true);
    try {
      const happenedIso = happenedAtInput ? new Date(happenedAtInput).toISOString() : undefined;
      if (editingEntry) {
        const res = await apiClient.adminUpdateUpdate(editingEntry.id, {
          title: titleInput.trim(),
          summaryWhat: summaryInput.trim(),
          version: versionInput.trim(),
          category: categoryInput,
          happenedAt: happenedIso,
        });
        if (!res.ok) {
          showToast(res.data?.error || 'Could not update entry.', 'error');
          return;
        }
        showToast('Update entry saved', 'success');
      } else {
        const res = await apiClient.adminCreateUpdate({
          title: titleInput.trim(),
          summaryWhat: summaryInput.trim(),
          version: versionInput.trim(),
          category: categoryInput,
          happenedAt: happenedIso,
        });
        if (!res.ok) {
          showToast(res.data?.error || 'Could not publish update.', 'error');
          return;
        }
        showToast('Update published to Updates log', 'success');
      }
      setEditorOpen(false);
      await fetchUpdates();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUpdate = async (entry: SiteUpdateEntry) => {
    const confirmed = await openConfirm({
      title: 'Delete Update Entry',
      message: `Remove "${entry.title}" from the Updates log?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;
    const res = await apiClient.adminDeleteUpdate(entry.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete update.', 'error');
      return;
    }
    showToast('Update entry removed', 'info');
    await fetchUpdates();
  };

  const combinedUpdates = [...liveUpdates, ...BASELINE_UPDATES].filter((item) =>
    categoryFilter === 'all' ? true : item.category === categoryFilter
  );

  return (
    <div className="space-y-6 pb-16">
      <section className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-xs font-medium text-[var(--accent)]">
              <History size={14} />
              <span>Release log &amp; changelog</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] tracking-tight">Updates</h1>
            <p className="text-sm text-[var(--text-secondary)]">Every feature launch, fix and security update to Prizm, with dates.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-40">
              <CustomSelect
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: 'all', label: 'All Categories' },
                  ...CATEGORY_OPTIONS,
                ]}
              />
            </div>
            {canManageUpdates ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium shadow-sm hover:opacity-95 cursor-pointer min-h-10"
              >
                <Plus size={15} />
                <span>Post update</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-8 text-center text-sm text-[var(--text-secondary)]">
          Loading release history...
        </div>
      ) : combinedUpdates.length === 0 ? (
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-10 text-center space-y-2">
          <History size={28} className="mx-auto text-[var(--text-secondary)]" />
          <div className="text-sm font-medium text-[var(--text)]">No updates match this filter</div>
          <p className="text-xs text-[var(--text-secondary)]">
            Switch to All Categories to view all published release notes.
          </p>
        </div>
      ) : (
        <div className="relative space-y-4">
          {combinedUpdates.map((entry) => {
            const isBaseline = entry.id.startsWith('baseline-');
            const badgeMeta = CATEGORY_BADGES[entry.category] || CATEGORY_BADGES.release;
            const CategoryIcon = badgeMeta.icon;
            const { dateText, timeText } = formatUpdateDateTime(entry.happenedAt);

            return (
              <article
                key={entry.id}
                className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 sm:p-6 transition-colors hover:border-[var(--accent)]/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${badgeMeta.colorClass}`}
                    >
                      <CategoryIcon size={12} />
                      <span>{badgeMeta.label}</span>
                    </span>
                    {entry.version ? (
                      <span className="px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--text)]">
                        {entry.version}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Calendar size={13} className="text-[var(--accent)]" />
                      <span>{dateText}</span>
                    </span>
                    {timeText ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs">
                        <Clock size={12} />
                        <span>{timeText}</span>
                      </span>
                    ) : null}
                    {canManageUpdates && !isBaseline ? (
                      <div className="flex items-center gap-1 ml-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(entry)}
                          title="Edit update"
                          aria-label={`Edit ${entry.title}`}
                          className="p-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUpdate(entry)}
                          title="Delete update"
                          aria-label={`Delete ${entry.title}`}
                          className="p-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--danger)] text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <h2 className="text-lg font-bold text-[var(--text)] mb-1.5">{entry.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                  {entry.summaryWhat}
                </p>

                {entry.authorUsername ? (
                  <div className="mt-4 pt-3 border-t border-[var(--border)]/60 text-xs text-[var(--text-secondary)]">
                    Posted by{' '}
                    <button
                      type="button"
                      onClick={() => openUserProfile(entry.authorUsername!)}
                      className="font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      @{entry.authorUsername}
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {editorOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="update-editor-title"
            >
              <div className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 id="update-editor-title" className="text-lg font-bold text-[var(--text)]">
                    {editingEntry ? 'Edit Update Note' : 'Publish New Studio Update'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    aria-label="Close modal"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleSaveUpdate} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Category
                      </label>
                      <CustomSelect
                        value={categoryInput}
                        onChange={setCategoryInput}
                        options={CATEGORY_OPTIONS}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Version (optional)
                      </label>
                      <input
            aria-label="V5.1"
                        type="text"
                        value={versionInput}
                        onChange={(e) => setVersionInput(e.target.value)}
                        placeholder="v5.1"
                        maxLength={32}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      When did it happen?
                    </label>
                    <input
                      type="datetime-local"
                      value={happenedAtInput}
                      onChange={(e) => setHappenedAtInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      Headline
                    </label>
                    <input
            aria-label="Short update headline"
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="Short update headline..."
                      maxLength={120}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      What changed?
                    </label>
                    <textarea
            aria-label="Describe what was added, improved, or fixed"
                      value={summaryInput}
                      onChange={(e) => setSummaryInput(e.target.value)}
                      rows={4}
                      maxLength={2000}
                      required
                      placeholder="Describe what was added, improved, or fixed..."
                      className="w-full px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)] resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditorOpen(false)}
                      className="px-4 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium hover:opacity-95 disabled:opacity-50 cursor-pointer min-h-10"
                    >
                      {saving ? 'Saving...' : editingEntry ? 'Save Changes' : 'Publish Update'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
