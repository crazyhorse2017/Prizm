import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Heart, AtSign, MessageSquare, Reply, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { PostCommentsModal } from './PostCommentsModal.tsx';
import type { FeedPost } from '../../types/prizm.ts';

export type CommunityNotificationKind = 'reply' | 'comment' | 'mention' | 'comment_like' | 'post_like';

export interface CommunityNotification {
  id: string;
  kind: CommunityNotificationKind;
  createdAt: string;
  unread: boolean;
  postId: string | null;
  postTitle: string | null;
  commentId: string | null;
  snippet: string;
  actor: { username: string; displayName: string; avatarDataUrl?: string };
}

const KIND_META: Record<CommunityNotificationKind, { icon: LucideIcon; verb: string; tone: string }> = {
  reply: { icon: Reply, verb: 'replied to your comment', tone: 'text-sky-400' },
  comment: { icon: MessageSquare, verb: 'commented on', tone: 'text-[var(--accent)]' },
  mention: { icon: AtSign, verb: 'mentioned you', tone: 'text-emerald-400' },
  comment_like: { icon: Heart, verb: 'liked your comment', tone: 'text-pink-400' },
  post_like: { icon: Heart, verb: 'liked', tone: 'text-pink-400' },
};

function timeAgo(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days}d` : new Date(t).toLocaleDateString();
}

const POLL_MS = 60_000;

/** Topbar bell: replies, comments on your posts, @mentions and likes from the last 30 days. */
export function NotificationBell() {
  const { user, currentPage } = usePrizm();
  const [items, setItems] = useState<CommunityNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [openPost, setOpenPost] = useState<{ post: FeedPost; commentId: string | null } | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  /** Loads the latest notifications; resolves to the unread count (0 when the request fails). */
  const refresh = useCallback(async (): Promise<number> => {
    const res = await apiClient.getNotifications();
    if (res.ok && Array.isArray(res.data?.items)) {
      const count = Number(res.data.unreadCount || 0);
      setItems(res.data.items);
      setUnreadCount(count);
      setLoaded(true);
      return count;
    }
    return 0;
  }, []);

  // Poll quietly while the tab is visible; refresh on focus.
  useEffect(() => {
    if (!user?.id) {
      setItems([]);
      setUnreadCount(0);
      setLoaded(false);
      return;
    }
    void refresh();
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const timer = window.setInterval(tick, POLL_MS);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [user?.id, refresh]);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [currentPage]);

  if (!user) return null;

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const freshUnread = await refresh();
      // Opening the panel marks everything as seen; the dots stay until the panel closes.
      if (freshUnread > 0) {
        setUnreadCount(0);
        void apiClient.markNotificationsSeen();
      }
    } else {
      setItems((prev) => prev.map((i) => (i.unread ? { ...i, unread: false } : i)));
    }
  };

  const openItem = (item: CommunityNotification) => {
    if (!item.postId) return;
    setOpen(false);
    setItems((prev) => prev.map((i) => (i.unread ? { ...i, unread: false } : i)));
    setOpenPost({
      post: { id: item.postId, title: item.postTitle || 'Post' } as FeedPost,
      commentId: item.commentId,
    });
  };

  const badge = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div ref={wrapRef} className="relative self-stretch flex items-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => void toggle()}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} new` : 'Notifications'}
        title="Notifications"
        className={`relative p-2 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center ${
          open ? 'text-[var(--text)] bg-[var(--panel)]' : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
        }`}>
        <Bell size={17} />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-bold leading-4 text-center tabular-nums border border-[var(--surface)]"
          >
            {badge}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-full w-[22rem] max-w-[calc(100vw-1.5rem)] rounded-b-2xl rounded-tl-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden z-50"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] prizm-ui-noselect">
            <span className="text-sm font-medium text-[var(--text)]">Notifications</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
            >
              <X size={14} />
            </button>
          </div>
          <div className="max-h-[min(28rem,70vh)] overflow-y-auto">
            {!loaded ? (
              <div className="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">Loading...</div>
            ) : items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Bell size={20} className="mx-auto mb-2 text-[var(--text-secondary)]" />
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Replies, mentions, comments and likes on your posts show up here.
                </p>
              </div>
            ) : (
              <ul className="py-1">
                {items.map((item) => {
                  const meta = KIND_META[item.kind] || KIND_META.comment;
                  const Icon = meta.icon;
                  const name = item.actor.displayName || item.actor.username;
                  const showsPostTitle = item.kind === 'comment' || item.kind === 'post_like';
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => openItem(item)}
                        className={`w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-[var(--panel)] transition-colors cursor-pointer min-h-10 ${
                          item.unread ? 'bg-[var(--accent-soft)]/40' : ''
                        }`}>
                        <span className="relative shrink-0">
                          {item.actor.avatarDataUrl ? (
                            <img
                              src={item.actor.avatarDataUrl}
                              alt=""
                              className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)]"
                            />
                          ) : (
                            <span className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] text-xs font-bold flex items-center justify-center uppercase">
                              {name.slice(0, 1)}
                            </span>
                          )}
                          <span
                            className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-md bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center ${meta.tone}`}
                          >
                            <Icon size={9} />
                          </span>
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs text-[var(--text)] leading-snug">
                            <span className="font-medium">{name}</span> {meta.verb}
                            {showsPostTitle && item.postTitle ? (
                              <>
                                {' '}
                                <span className="font-medium">{item.postTitle}</span>
                              </>
                            ) : null}
                          </span>
                          {item.snippet ? (
                            <span className="mt-0.5 block text-xs text-[var(--text-secondary)] truncate">
                              {item.snippet}
                            </span>
                          ) : null}
                          <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                            {timeAgo(item.createdAt)}
                          </span>
                        </span>
                        {item.unread ? (
                          <span aria-label="New" className="mt-1.5 w-2 h-2 rounded-full bg-[var(--accent)] shrink-0" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      <PostCommentsModal
        post={openPost?.post || null}
        focusCommentId={openPost?.commentId || null}
        onClose={() => setOpenPost(null)}
        onCommentCountChange={() => {}}
      />
    </div>
  );
}
