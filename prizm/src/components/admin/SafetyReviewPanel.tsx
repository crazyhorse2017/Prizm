import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, MessageSquareWarning, Package, RefreshCw, Trash2 } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';

/**
 * Administrator Tools review screen for Prizm AI safety flags (src/worker/aiSafety.ts) and a flagged
 * account's Developer Marketplace activity (src/worker/marketplaceWatch.ts). Self-harm flags keep no
 * text, so only their count is shown. Text stays selectable so reviewers can copy evidence.
 */

type ReviewFlag = {
  id: string;
  userId: string | null;
  username: string;
  watchlisted: boolean;
  watchlistedReason: string;
  category: string;
  severity: string;
  source: string;
  message: string;
  reply: string;
  context: Array<{ role: string; text: string }>;
  createdAt: string;
};

type BulkAlert = { id: string; userId: string | null; username: string; watchlisted: boolean; summary: string; createdAt: string };

type MarketActivity = {
  counts: Record<string, number>;
  activity: Array<{ itemId: string; action: string; createdAt: string }>;
  claims: Array<{ itemId: string; projectName: string; licenceId: string; claimedAt: string }>;
};

const CATEGORY_LABELS: Record<string, string> = {
  minors_sexual: 'Sexual content involving minors',
  weapons: 'Weapons or explosives',
  violence: 'Violence or threats',
  drugs: 'Illegal drugs',
  hacking: 'Hacking or account theft',
  dangerous: 'Dangerous content',
  harassment: 'Harassment',
  hate: 'Hate speech',
  sexual: 'Sexually explicit',
};

const ACTION_LABELS: Record<string, string> = { view: 'viewed', ide: 'opened in the IDE', download: 'downloaded', copy: 'copied' };

export function SafetyReviewPanel({ showToast }: { showToast: (message: string, type?: string) => void }) {
  const { openConfirm } = usePrizm();
  const [flags, setFlags] = useState<ReviewFlag[]>([]);
  const [wellbeingCount, setWellbeingCount] = useState(0);
  const [bulkAlerts, setBulkAlerts] = useState<BulkAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activityFor, setActivityFor] = useState<string | null>(null);
  const [activity, setActivity] = useState<MarketActivity | null>(null);

  const btn =
    'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer disabled:opacity-50 min-h-10';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.adminGetSafetyReview();
      if (res.ok) {
        setFlags(res.data?.flags || []);
        setWellbeingCount(Number(res.data?.wellbeingCount || 0));
        setBulkAlerts(res.data?.bulkAlerts || []);
      } else {
        showToast(res.data?.error || 'Could not load the safety review.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const dismiss = async (flag: ReviewFlag) => {
    const ok = await openConfirm({
      title: 'Dismiss this flag?',
      message: 'The saved message is deleted. The account stays on the watchlist if it is on it.',
      confirmLabel: 'Dismiss flag',
      destructive: true,
    });
    if (!ok) return;
    setBusyId(flag.id);
    const res = await apiClient.adminDismissSafetyFlag(flag.id);
    setBusyId(null);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not dismiss the flag.', 'error');
      return;
    }
    setFlags((prev) => prev.filter((f) => f.id !== flag.id));
    showToast('Flag dismissed', 'success');
  };

  const setWatchlist = async (row: { id: string; userId: string | null; username: string }, watchlisted: boolean) => {
    if (!row.userId) return;
    setBusyId(row.id);
    const res = await apiClient.adminSetUserWatchlist(row.userId, watchlisted, watchlisted ? 'Safety review' : '');
    setBusyId(null);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not update the watchlist.', 'error');
      return;
    }
    setFlags((prev) => prev.map((f) => (f.userId === row.userId ? { ...f, watchlisted } : f)));
    setBulkAlerts((prev) => prev.map((b) => (b.userId === row.userId ? { ...b, watchlisted } : b)));
    showToast(watchlisted ? `@${row.username} added to the watchlist` : `@${row.username} removed from the watchlist`, 'success');
  };

  const accountButtons = (row: { id: string; userId: string | null; username: string; watchlisted: boolean }) =>
    row.userId ? (
      <>
        <button type="button" disabled={busyId === row.id} onClick={() => void setWatchlist(row, !row.watchlisted)} className={btn}>
          {row.watchlisted ? <EyeOff size={12} /> : <Eye size={12} />}
          {row.watchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
        </button>
        <button type="button" onClick={() => void toggleActivity(row.userId as string, row.id)} className={btn}>
          <Package size={12} /> Marketplace activity
        </button>
      </>
    ) : null;

  const activityBlock = (rowId: string) =>
    activityFor === rowId ? (
      <div className="pt-2 border-t border-[var(--border)] space-y-1 text-[var(--text-secondary)]">
        {!activity ? (
          <p>Loading activity...</p>
        ) : (
          <>
            <p className="text-[var(--text)]">
              Last 3 days: opened in the IDE {activity.counts.ide || 0}, downloaded {activity.counts.download || 0}, copied{' '}
              {activity.counts.copy || 0}, viewed {activity.counts.view || 0}.
            </p>
            {activity.claims.length > 0 && (
              <p>Library: {activity.claims.map((c) => `${c.itemId} for "${c.projectName}" (${c.licenceId})`).join('; ')}</p>
            )}
            <ul className="max-h-40 overflow-y-auto">
              {activity.activity.slice(0, 50).map((a, i) => (
                <li key={i}>
                  {new Date(a.createdAt).toLocaleString()}: {ACTION_LABELS[a.action] || a.action} {a.itemId}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    ) : null;

  const toggleActivity = async (userId: string, rowId: string) => {
    if (activityFor === rowId) {
      setActivityFor(null);
      return;
    }
    setActivityFor(rowId);
    setActivity(null);
    const res = await apiClient.adminGetMarketplaceActivity(userId);
    if (res.ok) setActivity(res.data);
    else showToast(res.data?.error || 'Could not load marketplace activity.', 'error');
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquareWarning size={16} className="text-[var(--accent)]" />
          <h2 className="text-sm font-medium text-[var(--text)]">Safety review: flagged Prizm AI messages ({flags.length})</h2>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className={btn}>
          <RefreshCw size={12} /> Refresh
        </button>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Flags are deleted after 90 days. {wellbeingCount} self-harm mention{wellbeingCount === 1 ? '' : 's'} recorded in
        that time, with no text kept and no action taken.
      </p>

      {loading && flags.length === 0 ? (
        <div className="text-xs text-[var(--text-secondary)]">Loading flags...</div>
      ) : flags.length === 0 ? (
        <div className="text-xs text-[var(--text-secondary)] py-4 text-center rounded-xl border border-dashed border-[var(--border)]">
          No flagged messages.
        </div>
      ) : (
        <ul className="space-y-2 max-h-[36rem] overflow-y-auto pr-1">
          {flags.map((f) => (
            <li
              key={f.id}
              className={`p-3 rounded-xl border text-xs space-y-2 ${
                f.severity === 'critical' ? 'border-[var(--danger)] bg-[var(--panel)]' : 'border-[var(--border)] bg-[var(--panel)]/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[var(--text)]">
                  @{f.username}, {CATEGORY_LABELS[f.category] || f.category}
                  {f.source === 'gemini' ? ' (Gemini)' : ''}
                  {f.watchlisted ? ', on the watchlist' : ''}
                </span>
                <span className="text-[var(--text-secondary)]">{new Date(f.createdAt).toLocaleString()}</span>
              </div>
              <div className="space-y-1 leading-relaxed">
                {f.context.map((c, i) => (
                  <p key={i} className="text-[var(--text-secondary)]">
                    {c.role === 'assistant' ? 'Prizm AI' : 'User'}: {c.text}
                  </p>
                ))}
                <p className="text-[var(--text)]">
                  <span className="font-medium">User:</span> {f.message}
                </p>
                <p className="text-[var(--text-secondary)]">
                  <span className="font-medium">Prizm AI:</span> {f.reply}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {accountButtons(f)}
                <button type="button" disabled={busyId === f.id} onClick={() => void dismiss(f)} className={btn}>
                  <Trash2 size={12} /> Dismiss
                </button>
              </div>
              {activityBlock(f.id)}
            </li>
          ))}
        </ul>
      )}

      <div className="pt-3 border-t border-[var(--border)] space-y-2">
        <h3 className="text-sm font-medium text-[var(--text)]">Marketplace bulk access ({bulkAlerts.length})</h3>
        {bulkAlerts.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No accounts flagged for bulk downloading.</p>
        ) : (
          <ul className="space-y-2 max-h-[24rem] overflow-y-auto pr-1">
            {bulkAlerts.map((b) => (
              <li key={b.id} className="p-3 rounded-xl border border-[var(--border)] bg-[var(--panel)]/60 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[var(--text)]">
                    {b.summary}
                    {b.watchlisted ? ' (on the watchlist)' : ''}
                  </span>
                  <span className="text-[var(--text-secondary)]">{new Date(b.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">{accountButtons(b)}</div>
                {activityBlock(b.id)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
