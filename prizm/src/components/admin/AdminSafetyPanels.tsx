import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  Bell,
  Check,
  Eye,
  KeyRound,
  ShieldAlert,
  Snowflake,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { APPEAL_EMAIL } from '../../utils/contactEmails.ts';
import { MAX_USER_ASSIGNED_BADGES, getMaxAssignedBadgesForUser } from '../../utils/plans.ts';
import { formatBadgeRank } from '../../utils/badgeIcons.ts';
import { ToggleSwitch } from '../ui/ToggleSwitch.tsx';
import { BadgeGlyphIcon } from '../ui/badgeIconRegistry.tsx';
import { UserIdentityBadges } from '../ui/UserIdentityBadges.tsx';
import type {
  AdminNotificationRecord,
  BadgeDefinition,
  BannedIdentifierRecord,
  FlaggedUsernameKeywordRecord,
} from '../../types/prizm.ts';

export function AdminSafetyAlertsPanel({
  showToast,
}: {
  showToast: (message: string, type?: string) => void;
}) {
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [keywords, setKeywords] = useState<FlaggedUsernameKeywordRecord[]>([]);
  const [bannedIds, setBannedIds] = useState<BannedIdentifierRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSafetyData = useCallback(async () => {
    setLoading(true);
    try {
      const [notifRes, kwRes, banRes] = await Promise.all([
        apiClient.adminGetNotifications(),
        apiClient.adminGetFlaggedKeywords(),
        apiClient.adminGetBannedIdentifiers(),
      ]);
      if (notifRes.ok) {
        setNotifications(notifRes.data?.notifications || []);
        setUnreadCount(Number(notifRes.data?.unreadCount || 0));
      }
      if (kwRes.ok) {
        setKeywords(kwRes.data?.keywords || []);
      }
      if (banRes.ok) {
        setBannedIds(banRes.data?.bannedIdentifiers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSafetyData();
  }, [loadSafetyData]);

  const handleMarkAllRead = async () => {
    const res = await apiClient.adminMarkNotificationsRead({ markAll: true });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not mark notifications as read.', 'error');
      return;
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    showToast('Safety notifications marked as read', 'success');
  };

  const handleDeleteKeyword = async (kw: FlaggedUsernameKeywordRecord) => {
    const res = await apiClient.adminDeleteFlaggedKeyword(kw.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not remove keyword rule.', 'error');
      return;
    }
    setKeywords((prev) => prev.filter((k) => k.id !== kw.id));
    showToast(`Removed keyword "${kw.keyword}"`, 'info');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Notifications & Watchlist Activity */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-[var(--accent)]" />
              <h2 className="text-sm font-medium text-[var(--text)]">
                Watchlist &amp; safety notifications
              </h2>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-xs font-bold">
                  {unreadCount} unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer min-h-10"
              >
                <Check size={12} /> Mark all read
              </button>
            )}
          </div>

          {loading && notifications.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)]">Loading safety feed...</div>
          ) : notifications.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-4 text-center rounded-xl border border-dashed border-[var(--border)]">
              No watchlist or keyword notifications recorded yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {notifications.slice(0, 20).map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border text-xs space-y-1 ${
                    n.isRead
                      ? 'bg-[var(--panel)]/60 border-[var(--border)]'
                      : 'bg-amber-500/10 border-amber-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--text)] flex items-center gap-1.5">
                      <AlertTriangle
                        size={12}
                        className={n.isRead ? 'text-[var(--text-secondary)]' : 'text-amber-400'}
                      />
                      {n.summary}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)] shrink-0">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {n.summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Flagged Username Keywords & Permanent Bans */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound size={16} className="text-amber-400" />
              <h2 className="text-sm font-medium text-[var(--text)]">
                Flagged Username Keywords ({keywords.length})
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--text-secondary)]">
              {bannedIds.length} permanent ban block(s)
            </span>
          </div>

          {keywords.length === 0 ? (
            <div className="text-xs text-[var(--text-secondary)] py-4 text-center rounded-xl border border-dashed border-[var(--border)]">
              No username moderation keywords currently flagged.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
              {keywords.map((kw) => (
                <div
                  key={kw.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs"
                >
                  <span className="font-mono font-medium text-amber-300">{kw.keyword}</span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    from @{kw.sourceUsername} ({kw.extractedBy})
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDeleteKeyword(kw)}
                    title="Remove flagged keyword"
                    aria-label={`Remove keyword ${kw.keyword}`}
                    className="text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {bannedIds.length > 0 && (
            <div className="pt-2 border-t border-[var(--border)]">
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5">
                <ShieldAlert size={12} className="text-[var(--danger)]" />
                <span>Permanently Banned Identifiers (No Appeals)</span>
              </div>
              <div className="max-h-24 overflow-y-auto space-y-1 text-xs">
                {bannedIds.slice(0, 12).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-[var(--panel)]"
                  >
                    <span className="font-mono text-[var(--text)]">
                      {b.kind}: {b.normalizedValue}
                    </span>
                    <span className="text-[var(--text-secondary)] truncate max-w-[180px]">
                      {b.reason || 'Permanently banned'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function UserDossierModerationPanel({
  targetUser,
  reasonInput,
  canManageBadges,
  openConfirm,
  showToast,
  onRefresh,
  onBannedDeleted,
}: {
  targetUser: any;
  reasonInput: string;
  canManageBadges: boolean;
  openConfirm: (cfg: {
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
  }) => Promise<boolean>;
  showToast: (message: string, type?: string) => void;
  onRefresh: () => Promise<void> | void;
  onBannedDeleted: () => void;
}) {
  const { notifyBadgesChanged } = usePrizm();
  const [catalogBadges, setCatalogBadges] = useState<BadgeDefinition[]>([]);
  const [assignedIds, setAssignedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Per-user badge slots: members 3, Admins 5, Owner & Co-Owner 7.
  const badgeLimit = getMaxAssignedBadgesForUser(targetUser);

  useEffect(() => {
    const existing = Array.isArray(targetUser?.assignedBadges)
      ? targetUser.assignedBadges
          .slice(0, MAX_USER_ASSIGNED_BADGES)
          .map((b: any) => b.badgeId || b.id)
      : [];
    setAssignedIds(existing);
  }, [targetUser?.id, targetUser?.assignedBadges]);

  useEffect(() => {
    if (!canManageBadges) return;
    let cancelled = false;
    apiClient.adminGetBadges(false).then((res) => {
      if (!cancelled && res.ok && Array.isArray(res.data?.badges)) {
        setCatalogBadges(
          [...res.data.badges].sort((a: BadgeDefinition, b: BadgeDefinition) => a.rank - b.rank)
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [canManageBadges]);

  if (!targetUser || targetUser.isOwner) return null;

  const isFrozen =
    targetUser.accountStatus === 'frozen' || Boolean(targetUser.frozenAt);
  const isWatchlisted = Boolean(targetUser.watchlisted);

  const handleFreezeToggle = async () => {
    if (isFrozen) {
      const ok = await openConfirm({
        title: `Unfreeze @${targetUser.username}?`,
        message: 'Restore posting, commenting, friends, and direct messaging for this account?',
        confirmLabel: 'Unfreeze Account',
      });
      if (!ok) return;
      setBusy(true);
      try {
        const res = await apiClient.adminUnfreezeUser(targetUser.id);
        if (!res.ok) {
          showToast(res.data?.error || 'Could not unfreeze account.', 'error');
          return;
        }
        showToast(`@${targetUser.username} unfrozen.`, 'success');
        await onRefresh();
      } finally {
        setBusy(false);
      }
    } else {
      const ok = await openConfirm({
        title: `Freeze @${targetUser.username}?`,
        message:
          `They can still create and save colors & palettes, but cannot post, comment, add friends, or send DMs. Appeals allowed via ${APPEAL_EMAIL}.`,
        confirmLabel: 'Freeze Account',
        destructive: true,
      });
      if (!ok) return;
      setBusy(true);
      try {
        const res = await apiClient.adminFreezeUser(targetUser.id, reasonInput.trim());
        if (!res.ok) {
          showToast(res.data?.error || 'Could not freeze account.', 'error');
          return;
        }
        showToast(`@${targetUser.username} frozen.`, 'info');
        await onRefresh();
      } finally {
        setBusy(false);
      }
    }
  };

  const handleWatchlistToggle = async (nextWatch: boolean) => {
    setBusy(true);
    try {
      const res = await apiClient.adminSetUserWatchlist(
        targetUser.id,
        nextWatch,
        reasonInput.trim()
      );
      if (!res.ok) {
        showToast(res.data?.error || 'Could not update watchlist status.', 'error');
        return;
      }
      showToast(
        nextWatch
          ? `@${targetUser.username} added to staff watchlist`
          : `Removed @${targetUser.username} from watchlist`,
        'success'
      );
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handlePermanentBan = async () => {
    const ok = await openConfirm({
      title: `Permanently Ban @${targetUser.username}?`,
      message:
        'This deletes the account and all content, extracts distinctive username keywords, and permanently blocks email, phone, and username with NO appeals allowed.',
      confirmLabel: 'Permanently Ban',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await apiClient.adminBanUser(targetUser.id, reasonInput.trim());
      if (!res.ok) {
        showToast(res.data?.error || 'Could not ban user.', 'error');
        return;
      }
      showToast(`@${targetUser.username} permanently banned.`, 'info');
      onBannedDeleted();
    } finally {
      setBusy(false);
    }
  };

  const toggleBadge = (badgeId: string) => {
    setAssignedIds((prev) => {
      if (prev.includes(badgeId)) return prev.filter((id) => id !== badgeId);
      if (prev.length >= badgeLimit) {
        showToast(`This account can hold at most ${badgeLimit} badges.`, 'info');
        return prev;
      }
      return [...prev, badgeId];
    });
  };

  const saveAssignedBadges = async () => {
    setBusy(true);
    try {
      const res = await apiClient.adminSetUserBadges(targetUser.id, assignedIds);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not save user badges.', 'error');
        return;
      }
      showToast('Updated ranked badges on user profile.', 'success');
      void notifyBadgesChanged();
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 pt-2 border-t border-[var(--border)]">
      {/* Watchlist Switch + Freeze / Permanent Ban */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--panel)]">
        <div className="flex items-center gap-2 text-xs">
          <Eye size={14} className={isWatchlisted ? 'text-amber-400' : 'text-[var(--text-secondary)]'} />
          <div>
            <div className="font-medium text-[var(--text)]">Staff-Only Watchlist</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Logs posts, DMs, comments &amp; friends with admin notifications.
            </div>
          </div>
        </div>
        <ToggleSwitch
          checked={isWatchlisted}
          disabled={busy}
          onChange={(v) => void handleWatchlistToggle(v)}
          ariaLabel="Toggle staff watchlist"
          size="sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleFreezeToggle()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 text-xs text-sky-300 cursor-pointer disabled:opacity-50 min-h-10"
        >
          <Snowflake size={12} />
          <span>{isFrozen ? 'Unfreeze Account' : 'Freeze Account'}</span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handlePermanentBan()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-500/50 bg-red-600/20 text-xs font-medium text-red-300 cursor-pointer disabled:opacity-50 min-h-10"
        >
          <Ban size={12} />
          <span>Permanently Ban (No Appeals)</span>
        </button>
      </div>

      {/* Inline User Badge Assignment (if viewer has manage_badges) */}
      {canManageBadges && catalogBadges.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[var(--panel)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text)] flex items-center gap-1.5">
              <Award size={13} className="text-[var(--accent)]" />
              Assigned Badges ({assignedIds.length}/{badgeLimit})
            </span>
            <UserIdentityBadges
              user={{
                ...targetUser,
                assignedBadges:
                  catalogBadges.length > 0
                    ? catalogBadges
                        .filter((b) => assignedIds.includes(b.id))
                        .sort((a, b) => a.rank - b.rank)
                        .map((b) => ({ ...b, badgeId: b.id }))
                    : targetUser.assignedBadges || [],
              }}
              size={13}
              showCrown={false}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {catalogBadges.map((b) => {
              const active = assignedIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleBadge(b.id)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs cursor-pointer min-h-10 ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] font-medium'
                      : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-secondary)]'
                  }`}>
                  <BadgeGlyphIcon
                    svgMarkup={b.svgMarkup}
                    iconName={b.iconName}
                    colorHex={b.colorHex}
                    size={12}
                  />
                  <span className="font-mono text-xs">{formatBadgeRank(b.rank)}</span>
                  <span>{b.name}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void saveAssignedBadges()}
            className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
          >
            Save user badges
          </button>
        </div>
      )}
    </div>
  );
}
