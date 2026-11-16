import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Edit3,
  Heart,
  MessageSquare,
  MoreHorizontal,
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
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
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
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
        title="Send post in encrypted DM"
      >
        <Send size={12} /> Send in DM
      </button>
    </>
  );
}

/**
 * Comment list + composer for one post. Used inside the comments modal and the expanded
 * post view so both share one implementation (likes, edit, delete, mentions, frozen state).
 */
export function PostCommentsPanel({
  post,
  onCommentCountChange,
  onNavigateAway,
  className = '',
  listClassName = 'flex-1 overflow-y-auto px-6 py-4 space-y-3',
  footerClassName = 'px-6 py-4 border-t border-[var(--border)] bg-[var(--panel)]/45',
}: {
  post: FeedPost | null;
  onCommentCountChange: (postId: string, delta: number) => void;
  /** Called before navigating to a profile (e.g. to close the surrounding modal/view). */
  onNavigateAway?: () => void;
  className?: string;
  listClassName?: string;
  footerClassName?: string;
}) {
  const { user, requireAuth, openConfirm, showToast, openUserProfile, badgeRevision } = usePrizm();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [savingEditId, setSavingEditId] = useState<string | null>(null);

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
    if (!post) {
      setComments([]);
      setDraft('');
      setEditingId(null);
      setOpenMenuId(null);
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

  if (!post || typeof document === 'undefined') return null;

  const isFrozen = user?.accountStatus === 'frozen';

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuth('Sign in to comment on community posts.')) return;
    if (isFrozen) {
      showToast(`Frozen accounts cannot post comments. Appeal to ${APPEAL_EMAIL}.`, 'error');
      return;
    }
    const text = draft.trim();
    if (!text) return;
    setSubmitting(true);
    try {
      const res = await apiClient.createComment(post.id, text);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not post comment.', 'error');
        return;
      }
      if (res.data?.comment) {
        setComments((prev) => [...prev, res.data.comment]);
        onCommentCountChange(post.id, 1);
      }
      setDraft('');
    } finally {
      setSubmitting(false);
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
    const confirmed = await openConfirm({
      title: 'Delete Comment?',
      message: 'Remove this comment permanently from the discussion?',
      confirmLabel: 'Delete Comment',
      destructive: true,
    });
    if (!confirmed) return;

    const res = await apiClient.deleteComment(comment.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete comment.', 'error');
      return;
    }
    setComments((prev) => prev.filter((c) => c.id !== comment.id));
    onCommentCountChange(post.id, -1);
    showToast('Comment removed', 'info');
  };

  return (
    <div className={`flex flex-col min-h-0 ${className}`}>
        <div className="px-6 pt-3 flex items-center gap-2 text-xs font-semibold text-[var(--accent)] prizm-ui-noselect">
          <MessageSquare size={14} />
          <span>Discussion ({comments.length})</span>
        </div>
        {/* Comments List */}
        <div className={listClassName}>
          {loading ? (
            <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
              Loading comments...
            </div>
          ) : comments.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No comments yet. Start the conversation below!
            </div>
          ) : (
            comments.map((comment) => {
              const author = comment.author;
              const name = author?.displayName || author?.username || 'Prizm User';
              const isEditingThis = editingId === comment.id;
              const isEdited =
                Boolean(comment.updatedAt && comment.createdAt && comment.updatedAt !== comment.createdAt);

              return (
                <div
                  key={comment.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {author?.avatarDataUrl ? (
                        <img
                          src={author.avatarDataUrl}
                          alt={name}
                          className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] text-xs font-bold flex items-center justify-center uppercase shrink-0">
                          {name.slice(0, 1)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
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
                              <span className="text-xs font-bold text-[var(--text)] truncate">
                                {name}
                              </span>
                              <UserIdentityBadges user={author} size={13} crownSize={11} />
                              <span className="text-[11px] font-mono text-[var(--text-secondary)] hover:underline">
                                @{author.username}
                              </span>
                            </button>
                          ) : (
                            <>
                              <span className="text-xs font-bold text-[var(--text)] truncate">
                                {name}
                              </span>
                              <UserIdentityBadges user={author || undefined} size={13} crownSize={11} />
                              <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                                @user
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)]">
                          {formatCommentTime(comment.createdAt)}
                          {isEdited ? ' · edited' : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 relative">
                      <button
                        type="button"
                        onClick={() => void handleLikeComment(comment)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                          comment.likedByMe
                            ? 'bg-pink-500/15 text-pink-400 border border-pink-400/35'
                            : 'bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                        }`}
                      >
                        <Heart size={12} fill={comment.likedByMe ? 'currentColor' : 'none'} />
                        <span>{comment.likeCount || 0}</span>
                      </button>

                      {(comment.canEdit || comment.canDelete) && (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((cur) => (cur === comment.id ? null : comment.id))
                            }
                            aria-label="Comment options"
                            className="p-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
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
                                  className="w-full px-3 py-1.5 text-left text-xs text-[var(--text)] hover:bg-[var(--panel)] flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit3 size={12} />
                                  <span>Edit</span>
                                </button>
                              )}
                              {comment.canDelete && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteComment(comment)}
                                  className="w-full px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer"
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
                  </div>

                  {isEditingThis ? (
                    <div className="space-y-2 pt-1">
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
                          className="px-3 py-1 rounded-lg bg-[var(--panel)] text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingEditId === comment.id}
                          onClick={() => void handleSaveEdit(comment.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <Check size={12} />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text)] leading-relaxed whitespace-pre-wrap break-words">
                      <MentionText
                        text={comment.body}
                        mentionedUsernames={comment.mentionedUsernames}
                      />
                    </p>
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
              className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
            >
              Sign In to Comment
            </button>
          ) : isFrozen ? (
            <div className="flex items-center gap-2 text-xs text-sky-300 bg-sky-500/10 border border-sky-400/30 rounded-xl px-3.5 py-2.5">
              <Snowflake size={14} className="shrink-0" />
              <span>
                Your account is frozen. Commenting is disabled — appeal via {APPEAL_EMAIL}.
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmitComment} className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                maxLength={1500}
                placeholder="Share your thoughts on this color palette..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={submitting || !draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-45 shrink-0"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <Send size={13} />
                <span>{submitting ? 'Posting...' : 'Comment'}</span>
              </button>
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
}: {
  post: FeedPost | null;
  onClose: () => void;
  onCommentCountChange: (postId: string, delta: number) => void;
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
            className="p-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>
        <PostCommentsPanel
          post={post}
          onCommentCountChange={onCommentCountChange}
          onNavigateAway={onClose}
          className="flex-1"
        />
      </div>
    </div>,
    document.body
  );
}
