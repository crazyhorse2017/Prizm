import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Edit3,
  Pipette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../../utils/apiClient.ts';
import { normalizeHex } from '../../utils/colorMath.ts';
import { MAX_USER_ASSIGNED_BADGES } from '../../utils/plans.ts';
import { parseBadgeSvgSpec } from '../../utils/svgBadge.ts';
import { CustomSelect } from '../ui/CustomSelect.tsx';
import { UserIdentityBadges } from '../ui/UserIdentityBadges.tsx';
import type { BadgeDefinition, UserAssignedBadge } from '../../types/prizm.ts';

const BADGE_ICON_OPTIONS = [
  { value: 'award', label: 'Award Ribbon' },
  { value: 'star', label: 'Star Crest' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'shield', label: 'Shield' },
  { value: 'flame', label: 'Flame' },
  { value: 'heart', label: 'Heart' },
  { value: 'zap', label: 'Lightning Zap' },
  { value: 'crown', label: 'Crown' },
  { value: 'gem', label: 'Gem Diamond' },
  { value: 'eye', label: 'Watch Eye' },
];

interface AdminBadgesTabProps {
  openConfirm: (cfg: {
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
  }) => Promise<boolean>;
  openColorPicker: (initialHex: string, onApply?: (hex: string) => void) => void;
  showToast: (message: string, type?: string) => void;
  adminUsers?: any[];
}

export function AdminBadgesTab({
  openConfirm,
  openColorPicker,
  showToast,
  adminUsers = [],
}: AdminBadgesTabProps) {
  const [badges, setBadges] = useState<BadgeDefinition[]>([]);
  const [loading, setLoading] = useState(false);

  // Badge studio form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('award');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [colorHex, setColorHex] = useState('#8B75C9');
  const [bgHex, setBgHex] = useState('#1F1B33');
  const [rank, setRank] = useState<number>(100);
  const [saving, setSaving] = useState(false);

  // Per-user assignment panel
  const [targetUserSearch, setTargetUserSearch] = useState('');
  const [targetUserResults, setTargetUserResults] = useState<any[]>([]);
  const [selectedTargetUser, setSelectedTargetUser] = useState<any | null>(null);
  const [selectedBadgeIds, setSelectedBadgeIds] = useState<string[]>([]);
  const [assignSaving, setAssignSaving] = useState(false);

  const loadBadges = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.adminGetBadges(false);
      if (res.ok && Array.isArray(res.data?.badges)) {
        const sorted = [...res.data.badges].sort(
          (a: BadgeDefinition, b: BadgeDefinition) => Number(a.rank) - Number(b.rank)
        );
        setBadges(sorted);
      } else {
        showToast(res.data?.error || 'Could not load badges.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadBadges();
  }, [loadBadges]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setIconName('award');
    setSvgMarkup('');
    setColorHex('#8B75C9');
    setBgHex('#1F1B33');
    const maxRank = badges.reduce((acc, b) => Math.max(acc, Number(b.rank || 0)), 0);
    setRank(maxRank + 10);
  };

  const handleSaveBadge = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      showToast('Enter a badge name first.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        slug: slug.trim() || undefined,
        description: description.trim(),
        iconName,
        svgMarkup: svgMarkup.trim(),
        colorHex: normalizeHex(colorHex) || '#8B75C9',
        bgHex: normalizeHex(bgHex) || '#1F1B33',
        rank: Number(rank) || 100,
      };
      const res = editingId
        ? await apiClient.adminUpdateBadge(editingId, payload)
        : await apiClient.adminCreateBadge(payload);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save badge.', 'error');
        return;
      }
      showToast(editingId ? 'Badge updated' : 'Badge created', 'success');
      resetForm();
      await loadBadges();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBadge = async (badge: BadgeDefinition) => {
    const ok = await openConfirm({
      title: `Delete "${badge.name}" badge?`,
      message: 'This permanently deletes the badge and removes it from every assigned user profile.',
      confirmLabel: 'Delete Badge',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.adminDeleteBadge(badge.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete badge.', 'error');
      return;
    }
    showToast(`Deleted "${badge.name}" badge.`, 'info');
    if (editingId === badge.id) resetForm();
    await loadBadges();
  };

  const handleMoveRank = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= badges.length) return;
    const nextOrder = [...badges];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    const badgeIds = nextOrder.map((b) => b.id);
    setBadges(
      nextOrder.map((b, i) => ({
        ...b,
        rank: (i + 1) * 10,
      }))
    );
    const res = await apiClient.adminReorderBadges({ badgeIds });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not reorder badge ranks.', 'error');
      await loadBadges();
      return;
    }
    showToast('Badge ranking updated', 'success');
    await loadBadges();
  };

  const handleSearchTargetUsers = async (query: string) => {
    setTargetUserSearch(query);
    const clean = query.trim().replace(/^@/, '').toLowerCase();
    if (!clean) {
      setTargetUserResults([]);
      return;
    }
    const localMatches = (adminUsers || []).filter(
      (u: any) =>
        String(u.username || '').toLowerCase().includes(clean) ||
        String(u.display_name || u.displayName || '').toLowerCase().includes(clean)
    );
    if (localMatches.length > 0) {
      setTargetUserResults(localMatches.slice(0, 8));
    }
    const res = await apiClient.searchUsersForDm(clean);
    if (res.ok && Array.isArray(res.data?.users)) {
      setTargetUserResults(res.data.users.slice(0, 8));
    }
  };

  const selectUserForBadges = async (u: any) => {
    setSelectedTargetUser(u);
    setTargetUserResults([]);
    const res = await apiClient.adminGetUserBadges(u.id);
    if (res.ok && Array.isArray(res.data?.badges)) {
      setSelectedBadgeIds(
        res.data.badges.slice(0, MAX_USER_ASSIGNED_BADGES).map((b: any) => b.badgeId || b.id)
      );
    } else if (Array.isArray(u.assignedBadges)) {
      setSelectedBadgeIds(
        u.assignedBadges.slice(0, MAX_USER_ASSIGNED_BADGES).map((b: any) => b.badgeId || b.id)
      );
    } else {
      setSelectedBadgeIds([]);
    }
  };

  const toggleUserBadgeSelection = (badgeId: string) => {
    setSelectedBadgeIds((prev) => {
      if (prev.includes(badgeId)) {
        return prev.filter((id) => id !== badgeId);
      }
      if (prev.length >= MAX_USER_ASSIGNED_BADGES) {
        showToast(`Maximum ${MAX_USER_ASSIGNED_BADGES} badges allowed per user.`, 'info');
        return prev;
      }
      return [...prev, badgeId];
    });
  };

  const handleSaveUserBadges = async () => {
    if (!selectedTargetUser) return;
    setAssignSaving(true);
    try {
      const res = await apiClient.adminSetUserBadges(
        selectedTargetUser.id,
        selectedBadgeIds.slice(0, MAX_USER_ASSIGNED_BADGES)
      );
      if (!res.ok) {
        showToast(res.data?.error || 'Could not assign user badges.', 'error');
        return;
      }
      showToast(
        `Saved ${selectedBadgeIds.length} ranked badge(s) for @${selectedTargetUser.username}`,
        'success'
      );
    } finally {
      setAssignSaving(false);
    }
  };

  const trimmedSvg = svgMarkup.trim();
  const parsedCustomSvg = trimmedSvg ? parseBadgeSvgSpec(trimmedSvg) : null;

  const previewBadge: UserAssignedBadge = {
    id: editingId || 'preview',
    badgeId: editingId || 'preview',
    slug: slug.trim() || 'preview-badge',
    name: name.trim() || 'Preview Badge',
    description: description.trim(),
    svgMarkup: trimmedSvg,
    iconName,
    colorHex: normalizeHex(colorHex) || '#8B75C9',
    bgHex: normalizeHex(bgHex) || '#1F1B33',
    rank: Number(rank) || 100,
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Ranked Badge Catalog */}
      <div className="lg:col-span-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
              <Award size={16} className="text-[var(--accent)]" />
              <span>Custom Badge Catalog &amp; Ranking</span>
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Badges display in ascending numeric rank order. Max {MAX_USER_ASSIGNED_BADGES} badges per user.
            </p>
          </div>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Plus size={13} /> New
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
            Loading custom badges...
          </div>
        ) : badges.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-secondary)] rounded-xl border border-dashed border-[var(--border)]">
            No custom badges created yet. Design your first badge on the right!
          </div>
        ) : (
          <div className="space-y-2">
            {badges.map((badge, idx) => (
              <div
                key={badge.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--background)] border border-[var(--border)] font-mono text-[11px] text-[var(--text-secondary)] shrink-0">
                    #{badge.rank}
                  </span>
                  <UserIdentityBadges
                    user={{
                      assignedBadges: [
                        {
                          ...badge,
                          badgeId: badge.id,
                        },
                      ],
                    }}
                    size={16}
                    showCrown={false}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text)] truncate">
                      {badge.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {badge.description || `@${badge.slug}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMoveRank(idx, -1)}
                    title="Move higher priority"
                    aria-label={`Move ${badge.name} up`}
                    className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === badges.length - 1}
                    onClick={() => void handleMoveRank(idx, 1)}
                    title="Move lower priority"
                    aria-label={`Move ${badge.name} down`}
                    className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(badge.id);
                      setName(badge.name);
                      setSlug(badge.slug);
                      setDescription(badge.description || '');
                      setIconName(badge.iconName || 'award');
                      setSvgMarkup(badge.svgMarkup || '');
                      setColorHex(badge.colorHex || '#8B75C9');
                      setBgHex(badge.bgHex || '#1F1B33');
                      setRank(Number(badge.rank || 100));
                    }}
                    title="Edit badge"
                    aria-label={`Edit ${badge.name}`}
                    className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteBadge(badge)}
                    title="Delete badge"
                    aria-label={`Delete ${badge.name}`}
                    className="p-1.5 rounded-lg border border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)] hover:bg-[var(--danger)]/20 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right: Studio Form & Per-User Assignment */}
      <div className="lg:col-span-6 space-y-5">
        {/* Badge Studio Editor */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text)]">
              {editingId ? 'Edit Custom Badge' : 'Create Custom Badge'}
            </h3>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--panel)] border border-[var(--border)]">
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Preview
              </span>
              <UserIdentityBadges
                user={{ assignedBadges: [previewBadge] }}
                size={16}
                showCrown={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Badge Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="e.g. Color Architect"
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Rank (Lower = Higher Priority)
              </label>
              <input
                type="number"
                value={rank}
                onChange={(e) => setRank(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Built-In Icon
              </label>
              <CustomSelect
                value={iconName}
                onChange={setIconName}
                options={BADGE_ICON_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={120}
                placeholder="Shown on hover..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => openColorPicker(colorHex, (hex) => setColorHex(hex))}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <span
                  className="w-4 h-4 rounded-sm border border-white/20"
                  style={{ backgroundColor: normalizeHex(colorHex) || '#8B75C9' }}
                />
                <span>Foreground Color</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                {colorHex} <Pipette size={11} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => openColorPicker(bgHex, (hex) => setBgHex(hex))}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <span
                  className="w-4 h-4 rounded-sm border border-white/20"
                  style={{ backgroundColor: normalizeHex(bgHex) || '#1F1B33' }}
                />
                <span>Background Color</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
                {bgHex} <Pipette size={11} />
              </span>
            </button>
          </div>

          <div>
            <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
              Optional Custom SVG Markup (&lt;svg ...&gt; overrides built-in icon)
            </label>
            <textarea
              rows={2}
              value={svgMarkup}
              onChange={(e) => setSvgMarkup(e.target.value)}
              placeholder='<svg viewBox="0 0 24 24"><path d="..." fill="currentColor"/></svg>'
              className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
            />
            {trimmedSvg && typeof DOMParser !== 'undefined' && (
              <p
                className={`mt-1 text-[11px] ${
                  parsedCustomSvg ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {parsedCustomSvg
                  ? `Custom SVG active (${parsedCustomSvg.shapes.length} shape${parsedCustomSvg.shapes.length === 1 ? '' : 's'}) — overriding built-in icon.`
                  : 'Could not parse valid <svg> shapes — falling back to built-in icon.'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveBadge()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Check size={14} />
              <span>{saving ? 'Saving...' : editingId ? 'Update Badge' : 'Create Badge'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer"
              >
                <RotateCcw size={13} /> Cancel
              </button>
            )}
          </div>
        </div>

        {/* User Assignment Panel (Max 3 Badges) */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text)]">
                Assign Badges to User (Max {MAX_USER_ASSIGNED_BADGES})
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Profile display order is sorted by badge rank automatically.
              </p>
            </div>
            {selectedTargetUser && (
              <span className="text-xs font-mono font-semibold text-[var(--accent)]">
                {selectedBadgeIds.length} / {MAX_USER_ASSIGNED_BADGES}
              </span>
            )}
          </div>

          <div className="relative">
            <input
              type="text"
              value={targetUserSearch}
              onChange={(e) => void handleSearchTargetUsers(e.target.value)}
              placeholder="Search @username to assign badges..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
            />
            {targetUserResults.length > 0 && (
              <div className="mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] max-h-44 overflow-y-auto divide-y divide-[var(--border)]">
                {targetUserResults.map((u: any) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => void selectUserForBadges(u)}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--surface)] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="font-semibold text-[var(--text)]">
                      {u.display_name || u.displayName || u.username}
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">@{u.username}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedTargetUser && (
            <div className="space-y-3 pt-1">
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--text)]">
                  @{selectedTargetUser.username}
                </div>
                <UserIdentityBadges
                  user={{
                    ...selectedTargetUser,
                    assignedBadges: badges
                      .filter((b) => selectedBadgeIds.includes(b.id))
                      .sort((a, b) => a.rank - b.rank)
                      .map((b) => ({ ...b, badgeId: b.id })),
                  }}
                  size={15}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {badges.map((b) => {
                  const selected = selectedBadgeIds.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleUserBadgeSelection(b.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                    >
                      <span className="font-mono text-[10px]">#{b.rank}</span>
                      <span>{b.name}</span>
                      {selected && <Check size={12} className="text-[var(--accent)]" />}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={assignSaving}
                onClick={() => void handleSaveUserBadges()}
                className="w-full py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {assignSaving ? 'Saving Badges...' : 'Save Assigned Badges'}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
