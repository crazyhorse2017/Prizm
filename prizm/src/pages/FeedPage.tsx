import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Bookmark,
  Compass,
  Heart,
  Layers,
  Layout,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import { OwnerGemBadge } from '../components/ui/OwnerGemBadge.tsx';
import { AdminShieldBadge } from '../components/ui/AdminShieldBadge.tsx';
import type { FeedPost } from '../types/prizm.ts';

const FEED_FILTERS = [
  { id: 'all', label: 'All Posts' },
  { id: 'palettes', label: 'Palettes' },
  { id: 'colors', label: 'Colors' },
  { id: 'friends', label: 'Friends' },
];

export function FeedPage() {
  const {
    user,
    backendStatus,
    activeColor,
    activePalette,
    setActiveColor,
    setActivePalette,
    requireAuth,
    openConfirm,
    setSavedColors,
    setSavedPalettes,
    navigate,
    showToast,
  } = usePrizm();

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [kind, setKind] = useState<'palette' | 'color' | 'note' | string>('palette');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [tagsText, setTagsText] = useState('ui, prizm');
  const [publishing, setPublishing] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      if (!backendStatus.checked || !backendStatus.d1Bound) {
        setPosts([]);
        return;
      }
      const res = await apiClient.getPosts(filter, search);
      if (res.ok && Array.isArray(res.data?.posts)) {
        setPosts(res.data.posts);
      } else {
        setPosts([]);
      }
    } finally {
      setLoading(false);
    }
  }, [backendStatus.checked, backendStatus.d1Bound, filter, search]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleLike = async (postId: string) => {
    if (!requireAuth('Sign in to like community palettes and colors.')) return;
    const res = await apiClient.toggleLikePost(postId);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not update like.', 'error');
      return;
    }
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: res.data.liked, likeCount: res.data.likeCount }
          : p
      )
    );
  };

  const handleSavePost = async (postId: string) => {
    if (!requireAuth('Sign in to collect community palettes into your library.')) return;
    const res = await apiClient.toggleSavePost(postId);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not save post.', 'error');
      return;
    }
    if (res.data.savedColors) setSavedColors(res.data.savedColors);
    if (res.data.savedPalettes) setSavedPalettes(res.data.savedPalettes);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              savedByMe: res.data.saved,
              saveCount: Math.max(0, p.saveCount + (res.data.saved ? 1 : -1)),
            }
          : p
      )
    );
    showToast(res.data.saved ? 'Saved to your account library' : 'Removed bookmark', 'success');
  };

  const handleDeletePost = async (post: FeedPost) => {
    const ok = await openConfirm({
      title: 'Delete Community Post?',
      message: `Remove "${post.title}" permanently from the Community Feed?`,
      confirmLabel: 'Delete Post',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deletePost(post.id);
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      showToast('Post deleted', 'info');
    }
  };

  const handlePublish = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!requireAuth('Sign in to publish to the Community Feed.')) return;
    if (!title.trim()) {
      showToast('Enter a post title first.', 'error');
      return;
    }
    setPublishing(true);
    try {
      const colorsPayload =
        kind === 'palette' ? activePalette : kind === 'color' ? [activeColor] : [];
      const tags = tagsText
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 6);

      const res = await apiClient.createPost({
        kind,
        title: title.trim(),
        caption: caption.trim(),
        colors: colorsPayload,
        tags,
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not create post.', 'error');
        return;
      }
      setPosts((prev) => [res.data.post, ...prev]);
      setComposerOpen(false);
      setTitle('');
      setCaption('');
      showToast('Published to Community Feed', 'success');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Community Feed</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Browse palettes, inspect colors, or load setups directly into the workspace — sign in to publish or collect.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!requireAuth('Sign in to publish your palettes, colors, or notes.')) return;
            setComposerOpen((o) => !o);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer shadow-md"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
        >
          {composerOpen ? <X size={15} /> : <Plus size={15} />}
          {composerOpen ? 'Cancel Post' : 'New Post'}
        </button>
      </div>

      {/* Post Composer (Signed-In) */}
      {composerOpen && user && (
        <form
          onSubmit={handlePublish}
          className="rounded-3xl border border-[var(--accent)] bg-[var(--surface)] p-6 space-y-4 prizm-modal-enter"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              {[
                { id: 'palette', label: 'Active Palette' },
                { id: 'color', label: 'Active Color' },
                { id: 'note', label: 'Note' },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKind(k.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    kind === k.id
                      ? 'bg-[var(--panel)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            {kind === 'palette' && (
              <div className="flex items-center gap-1.5">
                {activePalette.map((c, idx) => (
                  <span
                    key={`${c}_${idx}`}
                    className="w-6 h-6 rounded-md border border-white/15"
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            )}
            {kind === 'color' && (
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--text)]">
                <span
                  className="w-6 h-6 rounded-md border border-white/15"
                  style={{ backgroundColor: activeColor }}
                />
                {activeColor}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title (e.g., Midnight Violet Dashboard)"
              maxLength={80}
              required
              className="px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Comma-separated tags (e.g., dark, editorial, accessible)"
              className="px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Share inspiration, pairing notes, or contrast takeaways..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-none"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Send size={14} /> {publishing ? 'Publishing...' : 'Publish to Feed'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts by title, @author, or #tag..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FEED_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                if (f.id === 'friends' && !user) {
                  requireAuth('Sign in to filter posts from your @username friends.');
                  return;
                }
                setFilter(f.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State or Feed Cards */}
      {!loading && posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Users size={22} />
          </div>
          <h2 className="text-lg font-bold text-[var(--text)]">No community posts yet</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            {backendStatus.d1Bound
              ? 'This Prizm community database starts completely clean with zero pre-seeded content. Create an account and publish the first palette or color!'
              : 'Link your Cloudflare D1 database (DEPLOY.md) to enable live community posts and real user accounts.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col justify-between shadow-sm"
            >
              <div>
                {/* Swatch Strip */}
                {Array.isArray(post.colors) && post.colors.length > 0 && (
                  <div className="flex h-24 w-full border-b border-[var(--border)] rounded-t-[calc(1.5rem-1px)] overflow-hidden">
                    {post.colors.map((hex, i) => (
                      <button
                        key={`${hex}_${i}`}
                        type="button"
                        onClick={async () => {
                          await copyTextToClipboard(hex);
                          setActiveColor(hex);
                          showToast(`Copied ${hex} & set active`);
                        }}
                        title={`Click to copy ${hex}`}
                        className="flex-1 h-full flex items-end justify-center pb-1.5 font-mono text-[10px] font-bold opacity-90 hover:opacity-100 cursor-pointer"
                        style={{ backgroundColor: hex, color: '#FFFFFF', textShadow: '0 1px 2px rgba(0,0,0,0.65)' }}
                      >
                        {hex}
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {post.author?.avatarDataUrl ? (
                        <img
                          src={post.author.avatarDataUrl}
                          alt={post.author.username}
                          className="w-8 h-8 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
                          {(post.author?.username || 'U').slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-[var(--text)] truncate">
                            {post.author?.displayName || post.author?.username}
                          </span>
                          {post.author?.isOwner || post.author?.planTier === 'owner' ? (
                            <OwnerGemBadge size={15} className="shrink-0" />
                          ) : (
                            <>
                              {(post.author?.isAdmin || Boolean(post.author?.adminAccess)) && (
                                <AdminShieldBadge size={14} className="shrink-0" />
                              )}
                              {post.author?.isPro && (
                                <CrownBadge
                                  label={post.author?.badge || 'Pro'}
                                  size={10}
                                  className="shrink-0"
                                />
                              )}
                            </>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
                          @{post.author?.username}
                        </div>
                      </div>
                    </div>

                    {user && post.author?.id === user.id && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        aria-label="Delete post"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--panel)] cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[var(--text)]">{post.title}</h3>
                    {post.caption && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {post.caption}
                      </p>
                    )}
                  </div>

                  {Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-[var(--background)] border border-[var(--border)] text-[10px] font-mono text-[var(--text-secondary)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--background)]/40 rounded-b-[calc(1.5rem-1px)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLike(post.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      post.likedByMe
                        ? 'bg-red-500/15 border-red-500/40 text-red-400'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Heart size={13} fill={post.likedByMe ? 'currentColor' : 'none'} />
                    <span>{post.likeCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSavePost(post.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      post.savedByMe
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Bookmark size={13} fill={post.savedByMe ? 'currentColor' : 'none'} />
                    <span>{post.saveCount}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {post.colors?.length >= 2 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePalette(post.colors);
                          navigate('palette-maker');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
                      >
                        <Layers size={12} /> Palette
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePalette(post.colors);
                          navigate('design-preview');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
                      >
                        <Layout size={12} /> Preview
                      </button>
                    </>
                  )}
                  {post.colors?.length >= 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveColor(post.colors[0]);
                        navigate('explorer');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
                    >
                      <Compass size={12} /> Explore
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
