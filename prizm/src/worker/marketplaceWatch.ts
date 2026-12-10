/**
 * Developer Marketplace bulk-download detection (owner decision 2026-12-10): mark and notify, never block.
 *
 * Every view, IDE open, download and copy of an item's code is logged in `marketplace_activity`
 * (kept 3 days). Opening Pro-included items in the IDE, downloading or copying them counts toward two
 * rules; viewing never does. When a rule trips, the account goes on the moderation watchlist, an
 * Administrator Tools notification is posted and support@ gets an email, at most once a day per account.
 */

export type MarketplaceAction = 'view' | 'ide' | 'download' | 'copy';

export const MARKETPLACE_ACTIONS: readonly MarketplaceAction[] = ['view', 'ide', 'download', 'copy'];
export const COUNTED_ACTIONS: readonly MarketplaceAction[] = ['ide', 'download', 'copy'];
export const ACTIVITY_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const BULK_RULES: ReadonlyArray<{ id: string; windowMs: number; minItems: number; label: string }> = [
  { id: 'hour', windowMs: HOUR_MS, minItems: 8, label: '8 or more items within 1 hour' },
  { id: 'day', windowMs: DAY_MS, minItems: 25, label: '25 or more items within 24 hours' },
];

export const BULK_NOTIFICATION_KIND = 'marketplace_bulk_access';

export type ActivityRow = { item_id: string; action: string; created_at: string };

export function isMarketplaceAction(value: unknown): value is MarketplaceAction {
  return typeof value === 'string' && (MARKETPLACE_ACTIONS as readonly string[]).includes(value);
}

/**
 * The first rule the rows break, counting distinct items opened in the IDE, downloaded or copied.
 * Items in `excludedItemIds` (bought individually) never count.
 */
export function evaluateBulkRules(
  rows: readonly ActivityRow[],
  nowMs: number,
  excludedItemIds: ReadonlySet<string> = new Set()
): { id: string; label: string; items: string[] } | null {
  for (const rule of BULK_RULES) {
    const items = new Set<string>();
    for (const row of rows) {
      if (!(COUNTED_ACTIONS as readonly string[]).includes(row.action)) continue;
      if (excludedItemIds.has(row.item_id)) continue;
      const t = Date.parse(row.created_at);
      if (Number.isFinite(t) && nowMs - t <= rule.windowMs && t <= nowMs) items.add(row.item_id);
    }
    if (items.size >= rule.minItems) return { id: rule.id, label: rule.label, items: [...items] };
  }
  return null;
}

/** Counts per action plus distinct items, for the owner email: opened 4 in the IDE, downloaded 5, viewed 9. */
export function summarizeActivity(rows: readonly ActivityRow[]) {
  const counts: Record<MarketplaceAction, number> = { view: 0, ide: 0, download: 0, copy: 0 };
  const items = new Set<string>();
  for (const row of rows) {
    if (isMarketplaceAction(row.action)) counts[row.action] += 1;
    items.add(row.item_id);
  }
  const line =
    `Opened in the IDE ${counts.ide}, downloaded ${counts.download}, copied ${counts.copy}, ` +
    `viewed ${counts.view} (${items.size} different items in the last 24 hours).`;
  return { counts, distinctItems: items.size, line };
}

export type OwnerAlert = (subject: string, text: string, html: string) => Promise<unknown>;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
}

/**
 * Logs one action and, for counted actions on Pro-included items, applies the bulk rules.
 * Never throws: a logging failure must not stop someone using an item they are entitled to.
 */
export async function recordMarketplaceActivity(
  db: any,
  user: any,
  itemId: string,
  action: MarketplaceAction,
  options: { nowIso: string; purchasedItemIds: ReadonlySet<string>; exempt: boolean; alertOwner?: OwnerAlert }
): Promise<{ flagged: boolean }> {
  if (!db || !user?.id || options.exempt) return { flagged: false };
  const nowMs = Date.parse(options.nowIso) || Date.now();
  try {
    await db
      .prepare(`INSERT INTO marketplace_activity (id, user_id, item_id, action, created_at) VALUES (?, ?, ?, ?, ?)`)
      .bind(`mact_${crypto.randomUUID()}`, String(user.id), itemId, action, options.nowIso)
      .run();
    await db
      .prepare(`DELETE FROM marketplace_activity WHERE created_at < ?`)
      .bind(new Date(nowMs - ACTIVITY_RETENTION_MS).toISOString())
      .run();

    if (!(COUNTED_ACTIONS as readonly string[]).includes(action) || options.purchasedItemIds.has(itemId)) {
      return { flagged: false };
    }

    const sinceDay = new Date(nowMs - DAY_MS).toISOString();
    const res = await db
      .prepare(
        `SELECT item_id, action, created_at FROM marketplace_activity WHERE user_id = ? AND created_at >= ? ORDER BY created_at ASC`
      )
      .bind(String(user.id), sinceDay)
      .all();
    const rows: ActivityRow[] = (res?.results || []).map((r: any) => ({
      item_id: String(r.item_id),
      action: String(r.action),
      created_at: String(r.created_at),
    }));
    const hit = evaluateBulkRules(rows, nowMs, options.purchasedItemIds);
    if (!hit) return { flagged: false };

    // One mark and one email per account per day.
    const recent = await db
      .prepare(
        `SELECT id FROM admin_notifications WHERE kind = ? AND target_id = ? AND created_at >= ? LIMIT 1`
      )
      .bind(BULK_NOTIFICATION_KIND, String(user.id), sinceDay)
      .first();
    if (recent) return { flagged: true };

    const reason = `Marketplace bulk access: ${hit.label}`;
    if (!user.watchlisted_at) {
      await db
        .prepare(`UPDATE users SET watchlisted_at = ?, watchlisted_reason = ?, watchlisted_by = NULL WHERE id = ?`)
        .bind(options.nowIso, reason, String(user.id))
        .run();
      user.watchlisted_at = options.nowIso;
      user.watchlisted_reason = reason;
    }

    const summary = summarizeActivity(rows);
    const details = { rule: hit.id, ruleLabel: hit.label, items: hit.items, counts: summary.counts };
    await db
      .prepare(
        `INSERT INTO admin_notifications (id, kind, actor_user_id, actor_username, target_type, target_id, summary, details_json, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .bind(
        `notif_${crypto.randomUUID()}`,
        BULK_NOTIFICATION_KIND,
        String(user.id),
        String(user.username || ''),
        'user',
        String(user.id),
        `@${user.username} flagged for marketplace bulk access (${hit.label}). ${summary.line}`,
        JSON.stringify(details),
        options.nowIso
      )
      .run();
    await db
      .prepare(
        `INSERT INTO admin_audit_logs (id, actor_user_id, actor_username, action, target_type, target_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        `aud_${crypto.randomUUID()}`,
        String(user.id),
        String(user.username || ''),
        'marketplace.bulk_access_flagged',
        'user',
        String(user.id),
        JSON.stringify(details),
        options.nowIso
      )
      .run();

    if (options.alertOwner) {
      const itemsList = rows
        .filter((r) => (COUNTED_ACTIONS as readonly string[]).includes(r.action) && hit.items.includes(r.item_id))
        .map((r) => `${r.created_at}  ${r.action}  ${r.item_id}`);
      const subject = `Prizm: @${user.username} flagged for marketplace bulk access`;
      const text = [
        `@${user.username} (${user.email || 'no email'}) was put on the watchlist.`,
        `Rule: ${hit.label} opened in the IDE, downloaded or copied.`,
        summary.line,
        '',
        'Counted actions:',
        ...itemsList,
        '',
        'Nothing was blocked. Automatic refunds are now unavailable for this account. Review it in Administrator Tools.',
      ].join('\n');
      const html =
        `<p><strong>@${escapeHtml(String(user.username))}</strong> (${escapeHtml(String(user.email || 'no email'))}) was put on the watchlist.</p>` +
        `<p>Rule: ${escapeHtml(hit.label)} opened in the IDE, downloaded or copied.<br>${escapeHtml(summary.line)}</p>` +
        `<pre>${escapeHtml(itemsList.join('\n'))}</pre>` +
        `<p>Nothing was blocked. Automatic refunds are now unavailable for this account. Review it in Administrator Tools.</p>`;
      try {
        await options.alertOwner(subject, text, html);
      } catch {
        // The watchlist mark and notification already exist; a failed email is not fatal.
      }
    }
    return { flagged: true };
  } catch {
    return { flagged: false };
  }
}
