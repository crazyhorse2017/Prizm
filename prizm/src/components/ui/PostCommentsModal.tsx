import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  Edit3,
  Heart,
  MessageSquare,
  MoreHorizontal,
  Reply,
  Send,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { APPEAL_EMAIL } from '../../utils/contactEmails.ts';
import { MentionText } from './MentionText.tsx';
import { UserIdentityBadges } from './UserIdentityBadges.tsx';
import type { FeedPost, PostComment } from '../../types/prizm.ts';

function formatCommentTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMins = Math.round((Date.now() - d.getTime()) / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.round(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString();
}

export interface CommentThread {
  root: PostComment;
  /** Every reply below the root (replies to replies included), oldest first. */
  replies: PostComment[];
}

/**
 * Groups a flat comment list into threads. Replies of any depth are shown one level under their
 * top-level comment (with a "replying to @x" hint), so deep discussions never turn into a
 * staircase of indented boxes. A reply whose parent is gone is shown as a top-level comment.
 */
export function buildCommentThreads(comments: PostComment[]): CommentThread[] {
  const byId = new Map<string, PostComment>();
  for (const c of comments) byId.set(c.id, c);
  const rootIdOf = (c: PostComment): string => {
    let cur = c;
    const seen = new Set<string>();
    while (cur.parentId && byId.has(cur.parentId) && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = byId.get(cur.parentId) as PostComment;
    }
    return cur.id;
  };
  const sorted = [...comments].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const threads: CommentThread[] = [];
  const threadByRoot = new Map<string, CommentThread>();
  for (const c of sorted) {
    const rootId = rootIdOf(c);
    if (rootId === c.id) {
      const t: CommentThread = { root: c, replies: [] };
      threads.push(t);
      threadByRoot.set(c.id, t);
    }
  }
  for (const c of sorted) {
    const rootId = rootIdOf(c);
    if (rootId !== c.id) threadByRoot.get(rootId)?.replies.push(c);
  }
  return threads;
}

/** Threads with more replies than this start collapsed behind a "View N replies" toggle. */
const AUTO_EXPAND_REPLY_LIMIT = 2;

export function FeedPostExtraActions({
  post,
  onOpenComments,
}: {
  post: FeedPost;
  onOpenComments: (post: FeedPost) => void;
}) {
  const { requireAuth, openDmShare } = usePrizm();

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenComments(post)}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
        title="View & post comments"
      >
        <MessageSquare size={12} />
        <span>{post.commentCount ?? 0}</span>
      </button>
      <button
        type="button"
        onClick={() => {
          if (!requireAuth('Sign in to send posts in encrypted Direct Messages.')) return;
          openDmShare({
            type: 'post',
            postId: post.id,
            title: post.title,
            caption: post.caption || '',
            colors: Array.isArray(post.colors) ? post.colors : [],
            authorUsername: post.author?.username || 'user',
            authorDisplayName: post.author?.displayName,
          });
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
        title="Send post in encrypted DM"
      >
        <Send size={12} /> Send in DM
      </button>
    </>
  );
}

/**
 * Threaded comment list + composer for one post. Used inside the comments modal and the expanded
 * post view so both share one implementation (replies, likes, edit, delete, mentions, frozen state).
 */
export function PostCommentsPanel({
  post,
  onCommentCountChange,
  onNavigateAway,
  focusCommentId = null,
  className = '',
  listClassName = 'flex-1 overflow-y-auto px-6 py-4 space-y-3',
  footerClassName = 'px-6 py-4 border-t border-[var(--border)] bg-[var(--panel)]/45',
}: {
  post: FeedPost | null;
  onCommentCountChange: (postId: string, delta: number) => void;
  /** Called before navigating to a profile (e.g. to close the surrounding modal/view). */
  onNavigateAway?: () => void;
  /** Comment to scroll to and highlight once loaded (e.g. opened from a notification). */
  focusCommentId?: string | null;
  className?: string;
  listClassName?: string;
  footerClassName?: string;
}) {
  const { user, requireAuth, openConfirm, showToast, openUserProfile, badgeRevision } = usePrizm();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<PostComment | null>(null);
  /** Threads the viewer toggled away from their default (collapsed <-> expanded). */
  const [toggledThreads, setToggledThreads] = useState<Set<string>>(() => new Set());
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [savingEditId, setSavingEditId] = useState<string | null>(null);

  const threads = useMemo(() => buildCommentThreads(comments), [comments]);
  const commentsById = useMemo(() => {
    const map = new Map<string, PostComment>();
    for (const c of comments) map.set(c.id, c);
    return map;
  }, [comments]);

  const loadComments = useCallback(async (postId: string) => {
    setLoading(true);
    try {
      const res = await apiClient.getPostComments(postId);
      if (res.ok && Array.isArray(res.data?.comments)) {
        setComments(res.data.comments);
      } else {
        setComments([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setDraft('');
    setReplyTo(null);
    setEditingId(null);
    setOpenMenuId(null);
    setToggledThreads(new Set());
    if (!post) {
      setComments([]);
      return;
    }
    void loadComments(post.id);
  }, [post, loadComments]);

  // Live badge sync: refresh comment author badges quietly
  useEffect(() => {
    if (!post || badgeRevision === 0) return;
    let cancelled = false;
    apiClient.getPostComments(post.id).then((res) => {
      if (!cancelled && res.ok && Array.isArray(res.data?.comments)) {
        setComments(res.data.comments);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badgeRevision]);

  // Jump to a specific comment once it is loaded: open its thread, scroll to it, highlight briefly.
  const focusHandledRef = useRef<string | null>(null);
  useEffect(() => {
    if (!focusCommentId || focusHandledRef.current === focusCommentId) return;
    const thread = threads.find((t) => t.root.id === focusCommentId || t.replies.some((r) => r.id === focusCommentId));
    if (!thread) return;
    focusHandledRef.current = focusCommentId;
    if (thread.root.id !== focusCommentId) {
      setToggledThreads((prev) => {
        const next = new Set(prev);
        if (thread.replies.length > AUTO_EXPAND_REPLY_LIMIT) next.add(thread.root.id);
        else next.delete(thread.root.id);
        return next;
      });
    }
    setHighlightId(focusCommentId);
    const scrollTimer = window.setTimeout(() => {
      const el = listRef.current?.querySelector(`[data-comment-id="${CSS.escape(focusCommentId)}"]`);
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 60);
    const clearTimer = window.setTimeout(() => setHighlightId(null), 2600);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [focusCommentId, threads]);

  if (!post || typeof document === 'undefined') return null;

  const isFrozen = user?.accountStatus === 'frozen';

  const isThreadExpanded = (thread: CommentThread) => {
    const defaultExpanded = thread.replies.length <= AUTO_EXPAND_REPLY_LIMIT;
    return toggledThreads.has(thread.root.id) ? !defaultExpanded : defaultExpanded;
  };

  const setThreadExpanded = (thread: CommentThread, expanded: boolean) => {
    const defaultExpanded = thread.replies.length <= AUTO_EXPAND_REPLY_LIMIT;
    setToggledThreads((prev) => {
      const next = new Set(prev);
      if (expanded === defaultExpanded) next.delete(thread.root.id);
      else next.add(thread.root.id);
      return next;
    });
  };

  const startReply = (comment: PostComment) => {
    if (!requireAuth('Sign in to reply to comments.')) return;
    setReplyTo(comment);
    window.setTimeout(() => composerRef.current?.focus(), 0);
  };

  const submitComment = async () => {
    if (!requireAuth('Sign in to comment on community posts.')) return;
    if (isFrozen) {
      showToast(`Frozen accounts cannot post comments. Appeal to ${APPEAL_EMAIL}.`, 'error');
      return;
    }
    const text = draft.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiClient.createComment(post.id, text, replyTo?.id || null);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not post comment.', 'error');
        if (res.status === 404 && replyTo) {
          setReplyTo(null);
          void loadComments(post.id);
        }
        return;
      }
      const created = res.data?.comment as PostComment | undefined;
      if (created) {
        setComments((prev) => [...prev, created]);
        onCommentCountChange(post.id, 1);
        if (replyTo) {
          // Make sure the new reply is visible even inside a collapsed thread.
          const thread = buildCommentThreads([...comments, created]).find((t) =>
            t.replies.some((r) => r.id === created.id)
          );
          if (thread) setThreadExpanded(thread, true);
        }
      }
      setDraft('');
      setReplyTo(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitComment = (e: FormEvent) => {
    e.preventDefault();
    void submitComment();
  };

  const handleComposerKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitComment();
    } else if (e.key === 'Escape' && replyTo) {
      e.stopPropagation();
      setReplyTo(null);
    }
  };

  const handleLikeComment = async (comment: PostComment) => {
    if (!requireAuth('Sign in to like comments.')) return;
    const res = await apiClient.toggleLikeComment(comment.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not update comment like.', 'error');
      return;
    }
    setComments((prev) =>
      prev.map((c) =>
        c.id === comment.id
          ? {
              ...c,
              likedByMe: Boolean(res.data?.liked),
              likeCount: Number(res.data?.likeCount ?? c.likeCount),
            }
          : c
      )
    );
  };

  const handleSaveEdit = async (commentId: string) => {
    const clean = editText.trim();
    if (!clean) {
      showToast('Comment cannot be empty.', 'error');
      return;
    }
    setSavingEditId(commentId);
    try {
      const res = await apiClient.updateComment(commentId, clean);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not edit comment.', 'error');
        return;
      }
      if (res.data?.comment) {
        setComments((prev) => prev.map((c) => (c.id === commentId ? res.data.comment : c)));
      }
      setEditingId(null);
      setEditText('');
      showToast('Comment updated', 'success');
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDeleteComment = async (comment: PostComment) => {
    setOpenMenuId(null);
    const hasReplies = comments.some((c) => c.parentId === comment.id);
    const confirmed = await openConfirm({
      title: 'Delete Comment?',
      message: hasReplies
        ? 'Remove this comment permanently? Replies to it stay in the discussion.'
        : 'Remove this comment permanently from the discussion?',
      confirmLabel: 'Delete Comment',
      destructive: true,
    });
    if (!confirmed) return;

    const res = await apiClient.deleteComment(comment.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete comment.', 'error');
      return;
    }
    // Mirror the server: replies move up to the deleted comment's parent.
    setComments((prev) =>
      prev
        .filter((c) => c.id !== comment.id)
        .map((c) => (c.parentId === comment.id ? { ...c, parentId: comment.parentId || null } : c))
    );
    if (replyTo?.id === comment.id) setReplyTo(null);
    onCommentCountChange(post.id, -1);
    showToast('Comment removed', 'info');
  };

  const renderAvatar = (comment: PostComment, sizeClass: string) => {
    const author = comment.author;
    const name = author?.displayName || author?.username || 'Prizm User';
    return author?.avatarDataUrl ? (
      <img
        src={author.avatarDataUrl}
        alt={name}
        className={`${sizeClass} rounded-[20%] object-cover border border-[var(--border)] shrink-0`}
      />
    ) : (
      <div
        className={`${sizeClass} rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] text-xs font-bold flex items-center justify-center uppercase shrink-0`}
      >
        {name.slice(0, 1)}
      </div>
    );
  };

  const renderComment = (comment: PostComment, isReply: boolean, thread: CommentThread) => {
    const author = comment.author;
    const name = author?.displayName || author?.username || 'Prizm User';
    const isEditingThis = editingId === comment.id;
    const isEdited = Boolean(comment.updatedAt && comment.createdAt && comment.updatedAt !== comment.createdAt);
    // Only say who a reply answers when it isn't simply the thread's top comment.
    const parent = isReply && comment.parentId ? commentsById.get(comment.parentId) : undefined;
    const replyingTo = parent && parent.id !== thread.root.id ? parent.author?.username : undefined;
    const isReplyTarget = replyTo?.id === comment.id || highlightId === comment.id;

    return (
      <div
        key={comment.id}
        data-comment-id={comment.id}
        className={`flex items-start gap-2.5 rounded-xl transition-colors duration-500 ${
          isReplyTarget ? 'bg-[var(--accent-soft)]/60 -mx-2 px-2 py-1.5' : ''
        }`}
      >
        {renderAvatar(comment, isReply ? 'w-6 h-6' : 'w-8 h-8')}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              {author?.username ? (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateAway?.();
                    openUserProfile(author.username);
                  }}
                  className="inline-flex flex-wrap items-center gap-1.5 text-left hover:opacity-85 transition-opacity cursor-pointer"
                  title={`View @${author.username}'s profile`}
                >
                  <span className="text-xs font-bold text-[var(--text)] truncate">{name}</span>
                  <UserIdentityBadges user={author} size={13} crownSize={11} />
                  <span className="text-xs font-mono text-[var(--text-secondary)] hover:underline">
                    @{author.username}
                  </span>
                </button>
              ) : (
                <>
                  <span className="text-xs font-bold text-[var(--text)] truncate">{name}</span>
                  <UserIdentityBadges user={author || undefined} size={13} crownSize={11} />
                </>
              )}
              <span className="text-xs text-[var(--text-secondary)]">
                · {formatCommentTime(comment.createdAt)}
                {isEdited ? ', edited' : ''}
              </span>
            </div>

            {(comment.canEdit || comment.canDelete) && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setOpenMenuId((cur) => (cur === comment.id ? null : comment.id))}
                  aria-label="Comment options"
                  className="p-1 rounded-lg hover:bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <MoreHorizontal size={14} />
                </button>
                {openMenuId === comment.id && (
                  <div className="absolute right-0 mt-1 w-32 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-xl py-1 z-20">
                    {comment.canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          setEditingId(comment.id);
                          setEditText(comment.body);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-[var(--text)] hover:bg-[var(--panel)] flex items-center gap-2 cursor-pointer min-h-10"
                      >
                        <Edit3 size={12} />
                        <span>Edit</span>
                      </button>
                    )}
                    {comment.canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteComment(comment)}
                        className="w-full px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer min-h-10"
                      >
                        <Trash2 size={12} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {replyingTo && (
            <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] prizm-ui-noselect">
              <CornerDownRight size={10} />
              <span>
                replying to <span className="font-mono">@{replyingTo}</span>
              </span>
            </div>
          )}

          {isEditingThis ? (
            <div className="space-y-2 pt-1.5">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={2}
                maxLength={1500}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--accent)] text-xs text-[var(--text)] focus:outline-none resize-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setEditText('');
                  }}
                  className="px-3 py-1 rounded-lg bg-[var(--panel)] text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEditId === comment.id}
                  onClick={() => void handleSaveEdit(comment.id)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
                >
                  <Check size={12} />
                  <span>Save</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-xs text-[var(--text)] leading-relaxed whitespace-pre-wrap break-words">
              <MentionText text={comment.body} mentionedUsernames={comment.mentionedUsernames} />
            </p>
          )}

          <div className="mt-1.5 flex items-center gap-1 prizm-ui-noselect">
            <button
              type="button"
              onClick={() => void handleLikeComment(comment)}
              aria-pressed={Boolean(comment.likedByMe)}
              aria-label={comment.likedByMe ? 'Unlike comment' : 'Like comment'}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium cursor-pointer transition-colors min-h-10 ${
                comment.likedByMe
                  ? 'text-pink-400 bg-pink-500/10'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
              }`}>
              <Heart size={12} fill={comment.likedByMe ? 'currentColor' : 'none'} />
              {(comment.likeCount || 0) > 0 && <span>{comment.likeCount}</span>}
            </button>
            {!isFrozen && (
              <button
                type="button"
                onClick={() => startReply(comment)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
              >
                <Reply size={12} />
                <span>Reply</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const replyTargetName = replyTo?.author?.username || replyTo?.author?.displayName || 'this comment';

  return (
    <div className={`flex flex-col min-h-0 ${className}`}>
      <div className="px-6 pt-3 flex items-center gap-2 text-xs font-medium text-[var(--accent)] prizm-ui-noselect">
        <MessageSquare size={14} />
        <span>Discussion ({comments.length})</span>
      </div>
      {/* Threads */}
      <div ref={listRef} className={listClassName}>
        {loading ? (
          <div className="py-10 text-center text-xs text-[var(--text-secondary)]">Loading comments...</div>
        ) : comments.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
            No comments yet. Start the conversation below!
          </div>
        ) : (
          threads.map((thread) => {
            const expanded = isThreadExpanded(thread);
            const replyCount = thread.replies.length;
            return (
              <div
                key={thread.root.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-3.5"
              >
                {renderComment(thread.root, false, thread)}
                {replyCount > 0 && (
                  <div className="mt-2 ml-[15px] pl-[19px] border-l-2 border-[var(--border)]">
                    {expanded ? (
                      <div className="space-y-3 pt-1">
                        {thread.replies.map((r) => renderComment(r, true, thread))}
                        {replyCount > AUTO_EXPAND_REPLY_LIMIT && (
                          <button
                            type="button"
                            onClick={() => setThreadExpanded(thread, false)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer prizm-ui-noselect"
                          >
                            <ChevronUp size={12} />
                            <span>Hide replies</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setThreadExpanded(thread, true)}
                        className="inline-flex items-center gap-1.5 py-0.5 text-xs font-medium text-[var(--accent)] hover:opacity-85 cursor-pointer prizm-ui-noselect min-h-10"
                      >
                        <ChevronDown size={12} />
                        <span>
                          View {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
                        </span>
                        <span className="text-[var(--text-secondary)] font-normal">
                          · latest {formatCommentTime(thread.replies[replyCount - 1].createdAt)}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer Composer */}
      <div className={footerClassName}>
        {!user ? (
          <button
            type="button"
            onClick={() => requireAuth('Sign in to comment on posts.')}
            className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
          >
            Sign in to comment
          </button>
        ) : isFrozen ? (
          <div className="flex items-center gap-2 text-xs text-sky-300 bg-sky-500/10 border border-sky-400/30 rounded-xl px-3.5 py-2.5">
            <Snowflake size={14} className="shrink-0" />
            <span>Your account is frozen. Commenting is disabled. Appeal via {APPEAL_EMAIL}.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmitComment} className="space-y-2">
            {replyTo && (
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                <span className="inline-flex items-center gap-1 min-w-0 truncate">
                  <CornerDownRight size={12} className="shrink-0" />
                  Replying to <span className="font-mono text-[var(--text)]">@{replyTargetName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  aria-label="Cancel reply"
                  className="p-1 rounded-md hover:bg-[var(--panel)] hover:text-[var(--text)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <X size={12} />
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea
                ref={composerRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                rows={2}
                maxLength={1500}
                placeholder={replyTo ? `Reply to @${replyTargetName}...` : 'Add a comment...'}
                aria-label={replyTo ? `Reply to @${replyTargetName}` : 'Add a comment'}
                className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={submitting || !draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-45 shrink-0 min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                <Send size={13} />
                <span>{submitting ? 'Posting...' : replyTo ? 'Reply' : 'Comment'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/** Modal wrapper around PostCommentsPanel (opened from a feed card's comment button). */
export function PostCommentsModal({
  post,
  onClose,
  onCommentCountChange,
  focusCommentId = null,
}: {
  post: FeedPost | null;
  onClose: () => void;
  onCommentCountChange: (postId: string, delta: number) => void;
  focusCommentId?: string | null;
}) {
  useEffect(() => {
    if (!post) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [post, onClose]);

  if (!post || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-comments-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl flex flex-col overflow-hidden prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <h2
            id="prizm-comments-modal-title"
            className="text-base font-bold text-[var(--text)] truncate min-w-0"
          >
            {post.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments modal"
            className="p-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0 min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>
        <PostCommentsPanel
          post={post}
          onCommentCountChange={onCommentCountChange}
          onNavigateAway={onClose}
          focusCommentId={focusCommentId}
          className="flex-1"
        />
      </div>
    </div>,
    document.body
  );
}
