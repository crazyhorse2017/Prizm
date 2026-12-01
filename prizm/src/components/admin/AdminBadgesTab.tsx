import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Pipette,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import {
  BADGE_ICON_CATALOG,
  getBadgeIconTooltip,
  getPresetBadgeDefinition,
  isPresetBadgeId,
  formatBadgeRank,
} from '../../utils/badgeIcons.ts';
import { normalizeHex } from '../../utils/colorMath.ts';
import { MAX_USER_ASSIGNED_BADGES, getMaxAssignedBadgesForUser } from '../../utils/plans.ts';
import { parseBadgeSvgSpec } from '../../utils/svgBadge.ts';
import { BadgeGlyphIcon } from '../ui/badgeIconRegistry.tsx';
import { UserIdentityBadges } from '../ui/UserIdentityBadges.tsx';
import type { BadgeDefinition, UserAssignedBadge } from '../../types/prizm.ts';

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
  const { notifyBadgesChanged } = usePrizm();
  const [badges, setBadges] = useState<BadgeDefinition[]>([]);
  const [loading, setLoading] = useState(false);

  // Badge studio form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('award');
  const [iconGridExpanded, setIconGridExpanded] = useState(false);
  const [svgMarkup, setSvgMarkup] = useState('');
  const [colorHex, setColorHex] = useState('#8B75C9');
  const [bgHex, setBgHex] = useState('#1F1B33');
  const [rank, setRank] = useState<number>(1);
  const [rankDirty, setRankDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Per-user assignment panel
  const [targetUserSearch, setTargetUserSearch] = useState('');
  const [targetUserResults, setTargetUserResults] = useState<any[]>([]);
  const [selectedTargetUser, setSelectedTargetUser] = useState<any | null>(null);
  const [selectedBadgeIds, setSelectedBadgeIds] = useState<string[]>([]);
  const [assignSaving, setAssignSaving] = useState(false);

  const computeNextDefaultRank = useCallback((list: BadgeDefinition[]) => {
    const maxRank = list.reduce((acc, b) => Math.max(acc, Number(b.rank || 0)), 0);
    return Math.min(10000, maxRank + 1);
  }, []);

  // Read the form state through refs so loadBadges stays stable (starting an edit must not reload).
  const editingIdRef = useRef<string | null>(null);
  editingIdRef.current = editingId;
  const rankDirtyRef = useRef(false);
  rankDirtyRef.current = rankDirty;

  /**
   * Badge Studio loads the catalog once when opened, then ONLY after a save/delete/reorder
   * (the handlers below call this). There is no background polling. Reloads after saves swap
   * the list in place without a loading spinner.
   */
  const loadBadges = useCallback(
    async (opts?: { initial?: boolean }) => {
      const initial = Boolean(opts?.initial);
      if (initial) setLoading(true);
      try {
        const res = await apiClient.adminGetBadges(false);
        if (res.ok && Array.isArray(res.data?.badges)) {
          const sorted = [...res.data.badges].sort(
            (a: BadgeDefinition, b: BadgeDefinition) => Number(a.rank) - Number(b.rank)
          );
          setBadges(sorted);
          if (!editingIdRef.current && !rankDirtyRef.current) {
            setRank(computeNextDefaultRank(sorted));
          }
        } else {
          showToast(res.data?.error || 'Could not load badges.', 'error');
        }
      } finally {
        if (initial) setLoading(false);
      }
    },
    [computeNextDefaultRank, showToast]
  );

  useEffect(() => {
    void loadBadges({ initial: true });
    // Load once when Badge Studio opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = (badgeList: BadgeDefinition[] = badges) => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setIconName('award');
    setSvgMarkup('');
    setColorHex('#8B75C9');
    setBgHex('#1F1B33');
    setRank(computeNextDefaultRank(badgeList));
    setRankDirty(false);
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
        rank: Number(rank) || computeNextDefaultRank(badges),
      };
      const res = editingId
        ? await apiClient.adminUpdateBadge(editingId, payload)
        : await apiClient.adminCreateBadge(payload);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save badge.', 'error');
        return;
      }
      showToast(editingId ? 'Badge updated' : 'Badge created', 'success');
      void notifyBadgesChanged();
      resetForm();
      await loadBadges();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBadge = async (badge: BadgeDefinition) => {
    const isPreset = isPresetBadgeId(badge.id);
    const ok = await openConfirm({
      title: `Delete "${badge.name}" badge?`,
      message: isPreset
        ? 'This removes the preset badge icon from the catalog and all assigned users without taking away their roles, permissions, or perks.'
        : 'This permanently deletes the badge and removes it from every assigned user profile.',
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
    void notifyBadgesChanged();
    if (editingId === badge.id) resetForm();
    setSelectedBadgeIds((prev) => prev.filter((id) => id !== badge.id));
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
        rank: i + 1,
      }))
    );
    const res = await apiClient.adminReorderBadges({ badgeIds });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not reorder badge ranks.', 'error');
      await loadBadges();
      return;
    }
    showToast('Badge ranking updated', 'success');
    void notifyBadgesChanged();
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
    const serverList = Array.isArray(res.data?.assignedBadges)
      ? res.data.assignedBadges
      : Array.isArray(res.data?.badges)
        ? res.data.badges
        : null;
    if (res.ok && serverList) {
      setSelectedBadgeIds(
        serverList.slice(0, MAX_USER_ASSIGNED_BADGES).map((b: any) => b.badgeId || b.id)
      );
    } else if (Array.isArray(u.assignedBadges)) {
      setSelectedBadgeIds(
        u.assignedBadges.slice(0, MAX_USER_ASSIGNED_BADGES).map((b: any) => b.badgeId || b.id)
      );
    } else {
      setSelectedBadgeIds([]);
    }
  };

  // Per-user badge slots: members 3, Admins 5, Owner & Co-Owner 7.
  const targetBadgeLimit = getMaxAssignedBadgesForUser(selectedTargetUser);

  const toggleUserBadgeSelection = (badgeId: string) => {
    setSelectedBadgeIds((prev) => {
      if (prev.includes(badgeId)) {
        return prev.filter((id) => id !== badgeId);
      }
      if (prev.length >= targetBadgeLimit) {
        showToast(`@${selectedTargetUser?.username || 'This user'} can hold at most ${targetBadgeLimit} badges.`, 'info');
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
        selectedBadgeIds.slice(0, targetBadgeLimit)
      );
      if (!res.ok) {
        showToast(res.data?.error || 'Could not assign user badges.', 'error');
        return;
      }
      const nextAssigned = Array.isArray(res.data?.assignedBadges)
        ? res.data.assignedBadges
        : [];
      setSelectedTargetUser((prev: any) =>
        prev ? { ...prev, assignedBadges: nextAssigned } : prev
      );
      setSelectedBadgeIds(
        nextAssigned.slice(0, MAX_USER_ASSIGNED_BADGES).map((b: any) => b.badgeId || b.id)
      );
      void notifyBadgesChanged();
      showToast(
        `Saved ${nextAssigned.length} ranked badge(s) for @${selectedTargetUser.username}`,
        'success'
      );
    } finally {
      setAssignSaving(false);
    }
  };

  const trimmedSvg = svgMarkup.trim();
  const parsedCustomSvg = trimmedSvg ? parseBadgeSvgSpec(trimmedSvg) : null;
  const editingPresetDef = editingId ? getPresetBadgeDefinition(editingId) : null;
  const resolvedColorHex = normalizeHex(colorHex) || '#8B75C9';

  const previewBadge: UserAssignedBadge = {
    badgeId: editingId || 'preview',
    slug: slug.trim() || 'preview-badge',
    name: name.trim() || 'Preview Badge',
    description: description.trim(),
    svgMarkup: trimmedSvg,
    iconName,
    colorHex: resolvedColorHex,
    bgHex: normalizeHex(bgHex) || '#1F1B33',
    rank: Number(rank) || 1,
  };

  const visibleIcons = iconGridExpanded
    ? BADGE_ICON_CATALOG
    : BADGE_ICON_CATALOG.slice(0, 8);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Ranked Badge Catalog */}
      <div className="lg:col-span-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-[var(--text)] flex items-center gap-2">
              <Award size={16} className="text-[var(--accent)]" />
              <span>Badge Catalog &amp; ranking</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Badges display in rank order (1st, 2nd, 3rd...). Badge slots: members 3, Admins 5, Owner &amp; Co-Owner 7.
            </p>
          </div>
          <button
            type="button"
            onClick={() => resetForm()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer min-h-10"
          >
            <Plus size={13} /> New
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
            Loading badges...
          </div>
        ) : badges.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-secondary)] rounded-xl border border-dashed border-[var(--border)]">
            No badges in catalog yet. Design your first badge on the right!
          </div>
        ) : (
          <div className="space-y-2">
            {badges.map((badge, idx) => (
              <div
                key={badge.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text-secondary)] shrink-0">
                    {formatBadgeRank(badge.rank)}
                  </span>
                  <div className="w-7 h-7 rounded-lg bg-[var(--panel)]/70 flex items-center justify-center shrink-0">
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
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--text)] truncate flex items-center gap-1.5">
                      <span className="truncate">{badge.name}</span>
                      {isPresetBadgeId(badge.id) && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--background)] border border-[var(--border)] text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)] shrink-0">
                          Preset
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {badge.description
                        ? `Tooltip: "${badge.description}"`
                        : 'Admin-only name, no public tooltip'}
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
                    className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === badges.length - 1}
                    onClick={() => void handleMoveRank(idx, 1)}
                    title="Move lower priority"
                    aria-label={`Move ${badge.name} down`}
                    className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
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
                      setRank(Number(badge.rank || 1));
                      setRankDirty(true);
                    }}
                    title="Edit badge"
                    aria-label={`Edit ${badge.name}`}
                    className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteBadge(badge)}
                    title="Delete badge"
                    aria-label={`Delete ${badge.name}`}
                    className="p-1.5 rounded-lg border border-[var(--danger)]/35 bg-[var(--danger)]/10 text-[var(--danger)] hover:bg-[var(--danger)]/20 cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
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
            <h3 className="text-sm font-medium text-[var(--text)]">
              {editingId ? 'Edit Badge' : 'Create Badge'}
            </h3>
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--panel)] border border-[var(--border)]">
              <span className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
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
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Badge Name (Admin Only) *
              </label>
              <input
            aria-label="E.g. Color Architect"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={48}
                placeholder="e.g. Color Architect"
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Rank (1 = Highest Priority)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={rank}
                onChange={(e) => {
                  setRankDirty(true);
                  setRank(Math.max(1, Math.round(Number(e.target.value) || 1)));
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs text-[var(--text-secondary)]">
                  Description (Hover Tooltip)
                </label>
                {!description.trim() && (
                  <button
                    type="button"
                    onClick={() => setDescription(getBadgeIconTooltip(iconName))}
                    className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Use default ({getBadgeIconTooltip(iconName)})
                  </button>
                )}
              </div>
              <input
            aria-label="Leave empty for icon-only"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={120}
                placeholder="Leave empty for icon-only..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Icon color
              </label>
              <button
                type="button"
                onClick={() => openColorPicker(colorHex, (hex) => setColorHex(hex))}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs cursor-pointer min-h-10"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-sm border border-white/20"
                    style={{ backgroundColor: resolvedColorHex }}
                  />
                  <span>Pick color</span>
                </span>
                <span className="font-mono text-xs text-[var(--text-secondary)] flex items-center gap-1">
                  {colorHex} <Pipette size={11} />
                </span>
              </button>
            </div>
          </div>

          {/* Expandable 9-column SVG-only Lucide Icon Grid */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--text-secondary)]">
                Icon Library ({BADGE_ICON_CATALOG.length} Lucide icons)
              </span>
              <div className="flex items-center gap-2">
                {editingPresetDef && iconName !== editingPresetDef.iconName && (
                  <button
                    type="button"
                    onClick={() => {
                      setIconName(editingPresetDef.iconName);
                      setSvgMarkup('');
                    }}
                    className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Restore preset emblem
                  </button>
                )}
                {iconGridExpanded && (
                  <button
                    type="button"
                    onClick={() => setIconGridExpanded(false)}
                    aria-label="Collapse icon catalog"
                    title="Collapse icon catalog"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <ChevronUp size={12} /> Collapse
                  </button>
                )}
              </div>
            </div>

            <div className="p-2 rounded-xl bg-[var(--panel)]">
              <div className="grid grid-cols-9 gap-1.5">
                {visibleIcons.map((item) => {
                  const selected = iconName === item.id && !trimmedSvg;
                  const hoverText = description.trim() || item.defaultTooltip;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setIconName(item.id);
                        if (trimmedSvg) {
                          setSvgMarkup('');
                        }
                      }}
                      aria-label={hoverText}
                      aria-pressed={selected}
                      className={`relative group h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                        selected
                          ? 'bg-[var(--accent-soft)] border border-[var(--accent)] text-[var(--accent)]'
                          : 'bg-[var(--panel)]/65 border border-transparent hover:border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                    >
                      <BadgeGlyphIcon
                        iconName={item.id}
                        colorHex={selected ? resolvedColorHex : undefined}
                        size={17}
                        strokeWidth={2}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-40 px-2 py-0.5 rounded-md text-xs font-medium tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
                      >
                        {hoverText}
                      </span>
                    </button>
                  );
                })}

                {!iconGridExpanded && (
                  <button
                    type="button"
                    onClick={() => setIconGridExpanded(true)}
                    aria-label={`Expand all ${BADGE_ICON_CATALOG.length} icons`}
                    className="relative group h-9 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <ChevronDown size={16} />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-40 px-2 py-0.5 rounded-md text-xs font-medium tracking-wide whitespace-nowrap bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-lg opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-150 motion-reduce:transition-none"
                    >
                      Show all {BADGE_ICON_CATALOG.length} icons
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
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
                className={`mt-1 text-xs ${
                  parsedCustomSvg ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {parsedCustomSvg
                  ? `Custom SVG active (${parsedCustomSvg.shapes.length} shape${parsedCustomSvg.shapes.length === 1 ? '' : 's'}). Overriding built-in icon.`
                  : 'Could not parse valid <svg> shapes. Falling back to built-in icon.'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveBadge()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Check size={14} />
              <span>{saving ? 'Saving...' : editingId ? 'Update Badge' : 'Create Badge'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => resetForm()}
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs text-[var(--text)] cursor-pointer min-h-10"
              >
                <RotateCcw size={13} /> Cancel
              </button>
            )}
          </div>
        </div>

        {/* User Assignment Panel (Max 3 Public Badges) */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-[var(--text)]">
                Assign Badges to User (Max {targetBadgeLimit})
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Public badges display in rank order. Watchlist does not count toward the limit.
              </p>
            </div>
            {selectedTargetUser && (
              <span className="text-xs font-mono font-medium text-[var(--accent)]">
                {selectedBadgeIds.length}/{targetBadgeLimit}
              </span>
            )}
          </div>

          <div className="relative">
            <input
            aria-label="Search @username to assign badges"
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
                    className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--surface)] flex items-center justify-between gap-2 cursor-pointer min-h-10"
                  >
                    <span className="font-medium text-[var(--text)]">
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
                <div className="text-xs font-medium text-[var(--text)]">
                  @{selectedTargetUser.username}
                </div>
                <UserIdentityBadges
                  user={{
                    ...selectedTargetUser,
                    watchlisted: false,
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
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors min-h-10 ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] font-medium'
                          : 'border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}>
                      <BadgeGlyphIcon
                        svgMarkup={b.svgMarkup}
                        iconName={b.iconName}
                        colorHex={b.colorHex}
                        size={13}
                      />
                      <span className="font-mono text-xs">{formatBadgeRank(b.rank)}</span>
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
                className="w-full py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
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
