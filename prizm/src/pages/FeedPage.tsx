import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import {
  Bookmark,
  Code2,
  Compass,
  Copy,
  Download,
  FileText,
  Hash,
  Heart,
  ImagePlus,
  Layers,
  Layout,
  Palette,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { assignPaletteRoles, normalizeHex, recommendedTextColor } from '../utils/colorMath.ts';
import {
  detectCodeLanguage,
  formatCodeSnippet,
  tokenizeCodeForHighlight,
} from '../utils/codeFormatter.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import {
  FILE_INPUT_ACCEPT,
  MAX_IMAGE_DATA_URL_CHARS,
  POST_ATTACHMENT_LIMITS,
  POST_ATTACHMENTS_TOTAL_MAX_CHARS,
  POST_IMAGES_TOTAL_MAX_CHARS,
  describeFileType,
  formatBytes,
} from '../utils/attachments.ts';
import {
  downloadDataUrl,
  fitAttachmentsToBudget,
  getPastedFiles,
  processIncomingFiles,
} from '../utils/attachmentFiles.ts';
import type { PendingAttachment } from '../utils/attachmentFiles.ts';
import { AttachmentTray } from '../components/media/AttachmentTray.tsx';
import { ImageGallery } from '../components/media/ImageGallery.tsx';
import { ImageViewer } from '../components/media/ImageViewer.tsx';
import { ClampedPostContent } from '../components/feed/ClampedPostContent.tsx';
import { ExpandedPostView } from '../components/feed/ExpandedPostView.tsx';
import { MentionText } from '../components/ui/MentionText.tsx';
import { UserIdentityBadges } from '../components/ui/UserIdentityBadges.tsx';
import {
  StaffPostStylePicker,
  StaffPostStyleBadge,
  getStaffPostCardStyle,
} from '../components/ui/StaffPostStylePicker.tsx';
import {
  PostCommentsModal,
  FeedPostExtraActions,
} from '../components/ui/PostCommentsModal.tsx';
import type { FeedPost, PostStyleConfig, WebpagePaletteRoles } from '../types/prizm.ts';

const WEBPAGE_ROLE_META: { key: keyof WebpagePaletteRoles; label: string; shortLabel: string }[] = [
  { key: 'background', label: 'Background', shortLabel: 'BG' },
  { key: 'surface', label: 'Surface', shortLabel: 'Surface' },
  { key: 'primary', label: 'Primary', shortLabel: 'Primary' },
  { key: 'secondary', label: 'Secondary', shortLabel: 'Secondary' },
  { key: 'accent', label: 'Accent', shortLabel: 'Accent' },
  { key: 'text', label: 'Text', shortLabel: 'Text' },
];

/** Posts per page in the Community Feed (the server allows up to 50). */
const FEED_PAGE_SIZE = 20;

/** Per-image budget when an image is first attached (re-compressed at publish if they don't fit together). */
const POST_IMAGE_BUDGET_CHARS = Math.min(MAX_IMAGE_DATA_URL_CHARS - 10_000, 480_000);

const FEED_FILTERS = [
  { id: 'all', label: 'All Posts' },
  { id: 'palettes', label: 'Palettes' },
  { id: 'colors', label: 'Colors' },
  { id: 'projects', label: 'Projects & Code' },
  { id: 'friends', label: 'Friends' },
];

const CODE_LANGUAGES = [
  { id: 'css', label: 'CSS' },
  { id: 'html', label: 'HTML' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'tailwind', label: 'Tailwind' },
  { id: 'scss', label: 'SCSS' },
  { id: 'json', label: 'JSON' },
  { id: 'python', label: 'Python' },
  { id: 'sql', label: 'SQL' },
  { id: 'other', label: 'Other' },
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
    openColorPicker,
    setSavedColors,
    setSavedPalettes,
    navigate,
    openUserProfile,
    badgeRevision,
    showToast,
    webpagePostDraft,
    setWebpagePostDraft,
    openWebpagePaletteInPreview,
  } = usePrizm();

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [colorMode, setColorMode] = useState<'palette' | 'webpage' | 'color' | 'custom' | 'none'>('palette');
  const [webpageRoles, setWebpageRoles] = useState<WebpagePaletteRoles>(() =>
    assignPaletteRoles(activePalette)
  );
  const [customColors, setCustomColors] = useState<string[]>(['#8B75C9', '#00F5D4']);
  const [customHexInput, setCustomHexInput] = useState('#FF2E93');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [tagList, setTagList] = useState<string[]>(['ui', 'prizm']);
  const [tagInput, setTagInput] = useState('');
  // Up to 5 images + 1 file (picked or pasted — both handled the same way).
  const [pendingFiles, setPendingFiles] = useState<PendingAttachment[]>([]);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [showCodeEditor, setShowCodeEditor] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState('css');
  const [customCodeLanguage, setCustomCodeLanguage] = useState('');
  const [autoFormatCode, setAutoFormatCode] = useState(true);
  const [codeSnippet, setCodeSnippet] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [viewer, setViewer] = useState<{ images: string[]; index: number; title: string } | null>(null);
  // Expanded ("Show more") post, tracked by id so feed reloads/filters keep it stable.
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [staffStyle, setStaffStyle] = useState<PostStyleConfig | null>(null);
  const [commentModalPost, setCommentModalPost] = useState<FeedPost | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const expandedIndex = expandedPostId ? posts.findIndex((p) => p.id === expandedPostId) : -1;
  const postImages = (post: FeedPost): string[] =>
    Array.isArray(post.images) && post.images.length ? post.images : post.imageDataUrl ? [post.imageDataUrl] : [];

  // Paging: the feed loads FEED_PAGE_SIZE posts at a time; scrolling near the end (or "Load more")
  // fetches the next page using the server's cursor.
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  // Bumped on every fresh load so slow, outdated responses (e.g. while typing a search) are ignored.
  const feedRequestRef = useRef(0);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const loadFeed = useCallback(async () => {
    const requestId = ++feedRequestRef.current;
    setLoading(true);
    try {
      if (!backendStatus.checked || !backendStatus.d1Bound) {
        setPosts([]);
        setNextCursor(null);
        return;
      }
      const res = await apiClient.getPosts(filter, search, { limit: FEED_PAGE_SIZE });
      if (requestId !== feedRequestRef.current) return;
      if (res.ok && Array.isArray(res.data?.posts)) {
        setPosts(res.data.posts);
        setNextCursor(res.data.nextCursor || null);
      } else {
        setPosts([]);
        setNextCursor(null);
      }
    } finally {
      if (requestId === feedRequestRef.current) setLoading(false);
    }
  }, [backendStatus.checked, backendStatus.d1Bound, filter, search]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore || loading) return;
    const requestId = feedRequestRef.current;
    setLoadingMore(true);
    try {
      const res = await apiClient.getPosts(filter, search, { limit: FEED_PAGE_SIZE, cursor: nextCursor });
      if (requestId !== feedRequestRef.current) return;
      if (res.ok && Array.isArray(res.data?.posts)) {
        const incoming: FeedPost[] = res.data.posts;
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...incoming.filter((p) => !seen.has(p.id))];
        });
        setNextCursor(res.data.nextCursor || null);
      } else {
        showToast(res.data?.error || 'Could not load more posts.', 'error');
      }
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore, loading, filter, search, showToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // Load the next page automatically when the end of the feed scrolls into view.
  useEffect(() => {
    const el = loadMoreSentinelRef.current;
    if (!el || !nextCursor || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: '600px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [nextCursor, loadMore]);

  // Live badge sync: silently refresh the loaded posts when badges are created/edited/assigned.
  useEffect(() => {
    if (badgeRevision === 0 || !backendStatus.checked || !backendStatus.d1Bound) return;
    let cancelled = false;
    const limit = Math.min(50, Math.max(FEED_PAGE_SIZE, posts.length));
    apiClient.getPosts(filter, search, { limit }).then((res) => {
      if (!cancelled && res.ok && Array.isArray(res.data?.posts)) {
        const fresh = new Map<string, FeedPost>(res.data.posts.map((p: FeedPost) => [p.id, p]));
        setPosts((prev) => prev.map((p) => fresh.get(p.id) || p));
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badgeRevision]);

  useEffect(() => {
    if (!webpagePostDraft) return;
    setWebpageRoles({ ...webpagePostDraft });
    setColorMode('webpage');
    setTagList((prev) =>
      prev.some((t) => t.toLowerCase() === 'webpage-palette')
        ? prev
        : ['webpage-palette', ...prev].slice(0, 10)
    );
    setComposerOpen(true);
    setWebpagePostDraft(null);
  }, [webpagePostDraft, setWebpagePostDraft]);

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

  const addTagFromInput = (raw: string) => {
    const parts = raw
      .split(/[\s,]+/)
      .map((t) => t.trim().replace(/^#+/, '').trim().slice(0, 32))
      .filter(Boolean);
    if (parts.length === 0) return;
    setTagList((prev) => {
      const next = [...prev];
      const existingLower = new Set(next.map((x) => x.toLowerCase()));
      for (const p of parts) {
        if (next.length >= 10) break;
        if (!existingLower.has(p.toLowerCase())) {
          existingLower.add(p.toLowerCase());
          next.push(p);
        }
      }
      return next;
    });
    setTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        addTagFromInput(tagInput);
      }
    } else if (e.key === 'Backspace' && !tagInput && tagList.length > 0) {
      setTagList((prev) => prev.slice(0, -1));
    }
  };

  const handleAddCustomColor = (hexCandidate: string) => {
    const norm = normalizeHex(hexCandidate);
    if (!norm) {
      showToast('Enter a valid HEX color (e.g., #8B75C9).', 'error');
      return;
    }
    setCustomColors((prev) => {
      if (prev.length >= 8) {
        showToast('Up to 8 custom colors can be attached per post.', 'info');
        return prev;
      }
      return [...prev, norm];
    });
  };

  const addPostFiles = async (files: File[], origin: 'picker' | 'paste') => {
    if (files.length === 0) return;
    setProcessingFiles(true);
    try {
      const { added, messages } = await processIncomingFiles({
        files,
        current: pendingFiles,
        limits: POST_ATTACHMENT_LIMITS,
        contextLabel: 'A post',
        imageBudget: POST_IMAGE_BUDGET_CHARS,
        origin,
      });
      if (added.length) setPendingFiles((prev) => [...prev, ...added]);
      for (const note of messages) showToast(note, 'error');
    } finally {
      setProcessingFiles(false);
    }
  };

  const handleAttachmentInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    void addPostFiles(files, 'picker');
  };

  const handleSelectCodeLanguage = (langId: string) => {
    setCodeLanguage(langId);
    if (autoFormatCode && codeSnippet.trim()) {
      const res = formatCodeSnippet(
        codeSnippet,
        langId,
        langId === 'other' ? customCodeLanguage : ''
      );
      setCodeSnippet(res.formatted);
    }
  };

  const handleManualFormatCode = () => {
    if (!codeSnippet.trim()) return;
    const res = formatCodeSnippet(
      codeSnippet,
      codeLanguage,
      codeLanguage === 'other' ? customCodeLanguage : ''
    );
    setCodeSnippet(res.formatted);
    showToast(
      `Formatted as ${(res.resolvedBadgeLabel || res.detectedLanguage).toUpperCase()}`,
      'success'
    );
  };

  const handleCodeTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart ?? 0;
      const end = target.selectionEnd ?? 0;
      const indent = codeLanguage === 'python' ? '    ' : '  ';
      const nextVal = codeSnippet.slice(0, start) + indent + codeSnippet.slice(end);
      setCodeSnippet(nextVal);
      requestAnimationFrame(() => {
        try {
          target.selectionStart = start + indent.length;
          target.selectionEnd = start + indent.length;
        } catch {
          // Ignore selection restore errors in headless tests
        }
      });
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
        colorMode === 'palette'
          ? activePalette
          : colorMode === 'webpage'
            ? WEBPAGE_ROLE_META.map((r) => webpageRoles[r.key])
            : colorMode === 'color'
              ? [activeColor]
              : colorMode === 'custom'
                ? customColors
                : [];

      const pendingTags = tagInput
        .split(/[\s,]+/)
        .map((t) => t.trim().replace(/^#+/, '').trim().slice(0, 32))
        .filter(Boolean);
      const baseTags =
        colorMode === 'webpage' ? ['webpage-palette', ...tagList] : tagList;
      const mergedTags: string[] = [];
      const seen = new Set<string>();
      for (const t of [...baseTags, ...pendingTags]) {
        const lower = t.toLowerCase();
        if (!seen.has(lower) && mergedTags.length < 10) {
          seen.add(lower);
          mergedTags.push(t);
        }
      }

      const kindPayload =
        colorsPayload.length === 0
          ? 'note'
          : colorsPayload.length >= 2
            ? 'palette'
            : 'color';

      const hasCode = showCodeEditor && Boolean(codeSnippet.trim());
      const formattedResult = hasCode
        ? formatCodeSnippet(
            codeSnippet,
            codeLanguage,
            codeLanguage === 'other' ? customCodeLanguage : ''
          )
        : null;

      // Fit all attachments into the post size limits, re-compressing images if needed.
      const fileChars = pendingFiles.filter((a) => a.kind === 'file').reduce((s, a) => s + a.dataUrl.length, 0);
      const budget = Math.min(POST_ATTACHMENTS_TOTAL_MAX_CHARS, POST_IMAGES_TOTAL_MAX_CHARS + fileChars) - 5_000;
      const fitted = pendingFiles.length ? await fitAttachmentsToBudget(pendingFiles, budget) : [];
      if (!fitted) {
        showToast('These attachments are too large to post together. Remove some or use smaller files.', 'error');
        return;
      }
      const fittedImages = fitted.filter((a) => a.kind === 'image').map((a) => a.dataUrl);
      const fittedFile = fitted.find((a) => a.kind === 'file');

      const res = await apiClient.createPost({
        kind: kindPayload,
        title: title.trim(),
        caption: caption.trim(),
        colors: colorsPayload,
        tags: mergedTags,
        images: fittedImages,
        file: fittedFile
          ? { name: fittedFile.name, mimeType: fittedFile.mimeType, size: fittedFile.size, dataUrl: fittedFile.dataUrl }
          : null,
        codeSnippet: hasCode
          ? autoFormatCode && formattedResult
            ? formattedResult.formatted
            : codeSnippet
          : null,
        codeLanguage: hasCode
          ? formattedResult?.resolvedBadgeLabel || codeLanguage
          : null,
        customCodeLanguage:
          hasCode && codeLanguage === 'other' ? customCodeLanguage.trim() : undefined,
        autoFormat: autoFormatCode,
        style: staffStyle || undefined,
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not create post.', 'error');
        return;
      }
      setPosts((prev) => [res.data.post, ...prev]);
      setComposerOpen(false);
      setTitle('');
      setCaption('');
      setTagInput('');
      setPendingFiles([]);
      setCodeSnippet('');
      setCustomCodeLanguage('');
      setShowCodeEditor(false);
      setStaffStyle(null);
      showToast('Published to Community Feed', 'success');
    } finally {
      setPublishing(false);
    }
  };

  // ---- Shared post rendering (compact feed card + expanded post view) ----
  const getWebpageRoles = (post: FeedPost): WebpagePaletteRoles | null => {
    const isWebpagePost = Boolean(
      Array.isArray(post.colors) &&
        post.colors.length === 6 &&
        Array.isArray(post.tags) &&
        post.tags.some((t) => String(t).toLowerCase() === 'webpage-palette')
    );
    return isWebpagePost
      ? {
          background: post.colors[0],
          surface: post.colors[1],
          primary: post.colors[2],
          secondary: post.colors[3],
          accent: post.colors[4],
          text: post.colors[5],
        }
      : null;
  };

  const renderPostBody = (post: FeedPost, mode: 'compact' | 'expanded') => {
    const postWebpageRoles = getWebpageRoles(post);
    const isWebpagePost = Boolean(postWebpageRoles);
    return (
                <div>
                  {/* Swatch Strip */}
                  {Array.isArray(post.colors) && post.colors.length > 0 && (
                    <div className="flex h-24 w-full border-b border-[var(--border)] rounded-t-[calc(1.5rem-1px)] overflow-hidden">
                      {post.colors.map((hex, i) => {
                        const roleMeta = isWebpagePost ? WEBPAGE_ROLE_META[i] : null;
                        return (
                          <button
                            key={`${hex}_${i}`}
                            type="button"
                            onClick={async () => {
                              await copyTextToClipboard(hex);
                              setActiveColor(hex);
                              showToast(`Copied ${hex} & set active`);
                            }}
                            title={
                              roleMeta
                                ? `${roleMeta.label}: ${hex} (click to copy)`
                                : `Click to copy ${hex}`
                            }
                            className="flex-1 h-full flex flex-col items-center justify-between py-2 font-mono text-xs font-bold cursor-pointer min-h-10"
                            style={{
                              backgroundColor: hex,
                              // Black or white, whichever reads on this swatch (white on gold was 1.9:1).
                              color: recommendedTextColor(hex),
                            }}
                          >
                            {roleMeta ? (
                              <span className="px-1.5 py-0.5 rounded bg-black/55 text-white text-xs uppercase tracking-wider">
                                {roleMeta.shortLabel}
                              </span>
                            ) : (
                              <span />
                            )}
                            <span>{hex}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      disabled={!post.author?.username}
                      onClick={() =>
                        post.author?.username && openUserProfile(post.author.username)
                      }
                      className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer disabled:cursor-default"
                      title={
                        post.author?.username
                          ? `View @${post.author.username}'s profile`
                          : undefined
                      }
                    >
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
                          {post.author && (
                            <UserIdentityBadges user={post.author} size={14} crownSize={10} />
                          )}
                        </div>
                        <div className="text-xs font-mono text-[var(--text-secondary)] truncate hover:underline">
                          @{post.author?.username}
                        </div>
                      </div>
                    </button>

                    {user && post.author?.id === user.id && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post)}
                        aria-label="Delete post"
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[var(--text)]">
                      <MentionText
                        text={post.title}
                        mentionedUsernames={post.mentionedUsernames}
                      />
                    </h3>
                    {post.caption && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed whitespace-pre-wrap select-text">
                        <MentionText
                          text={post.caption}
                          mentionedUsernames={post.mentionedUsernames}
                        />
                      </p>
                    )}
                  </div>

                  {/* Webpage Palette Mini Layout Preview */}
                  {postWebpageRoles && (
                    <div
                      className="rounded-2xl p-3.5 space-y-2.5 bg-[var(--panel)]"
                      style={{
                        backgroundColor: postWebpageRoles.background,
                        color: postWebpageRoles.text,
                      }}
                    >
                      <div
                        className="px-3 py-2 rounded-xl flex items-center justify-between text-xs"
                        style={{ backgroundColor: postWebpageRoles.surface }}
                      >
                        <div className="flex items-center gap-2 font-bold">
                          <span
                            className="w-2.5 h-2.5 rounded-xs"
                            style={{ backgroundColor: postWebpageRoles.primary }}
                          />
                          <span>Webpage Palette</span>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded text-xs font-bold uppercase"
                          style={{
                            backgroundColor: postWebpageRoles.accent,
                            color: recommendedTextColor(postWebpageRoles.accent),
                          }}
                        >
                          Accent
                        </span>
                      </div>
                      <div
                        className="p-3 rounded-xl flex items-center justify-between gap-2"
                        style={{ backgroundColor: postWebpageRoles.surface }}
                      >
                        <div className="text-xs font-medium">Surface & buttons</div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded text-xs font-medium"
                            style={{
                              backgroundColor: postWebpageRoles.primary,
                              color: recommendedTextColor(postWebpageRoles.primary),
                            }}
                          >
                            Primary
                          </span>
                          <span
                            className="px-2 py-0.5 rounded text-xs font-medium"
                            style={{
                              backgroundColor: postWebpageRoles.secondary,
                              color: recommendedTextColor(postWebpageRoles.secondary),
                            }}
                          >
                            Secondary
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Attached Images (compact gallery; the expanded view shows them in its own pane) */}
                  {mode === 'compact' && postImages(post).length > 0 ? (
                    <ImageGallery
                      images={postImages(post)}
                      onOpen={(i) => setViewer({ images: postImages(post), index: i, title: post.title })}
                      altPrefix={post.title || 'Post image'}
                      maxHeightClass="max-h-64"
                      tileAspectClass="aspect-[4/3]"
                      wideTileAspectClass="aspect-[8/3]"
                    />
                  ) : null}

                  {/* Attached File */}
                  {post.file ? (
                    <div className="rounded-2xl bg-[var(--panel)] p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                          <FileText size={17} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--text)] truncate select-text" title={post.file.name}>
                            {post.file.name}
                          </div>
                          <div className="text-xs text-[var(--text-secondary)]">
                            {describeFileType(post.file.mimeType)}, {formatBytes(post.file.size)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => post.file && downloadDataUrl(post.file.dataUrl, post.file.name)}
                        aria-label={`Download ${post.file.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 min-h-10"
                      >
                        <Download size={12} /> Download
                      </button>
                    </div>
                  ) : null}

                  {/* Attached Code Snippet */}
                  {post.codeSnippet &&
                    (() => {
                      const formattedDisplay = formatCodeSnippet(
                        post.codeSnippet,
                        post.codeLanguage || 'other'
                      );
                      const highlightedLines = tokenizeCodeForHighlight(
                        formattedDisplay.formatted
                      );
                      return (
                        <div className="rounded-2xl outline outline-1 -outline-offset-1 outline-[var(--border)] bg-[var(--background)] overflow-hidden">
                          <div className="px-3.5 py-2 border-b border-[var(--border)] bg-[var(--panel)]/60 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-[var(--accent)]">
                                <Code2 size={12} />
                                {formattedDisplay.resolvedBadgeLabel || post.codeLanguage || 'code'}
                              </span>
                              <span className="text-xs font-mono text-[var(--text-secondary)]">
                                {highlightedLines.length}{' '}
                                {highlightedLines.length === 1 ? 'line' : 'lines'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await copyTextToClipboard(formattedDisplay.formatted);
                                showToast('Copied formatted code snippet to clipboard', 'success');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--surface)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                            >
                              <Copy size={11} /> Copy code
                            </button>
                          </div>
                          <pre className="p-3.5 text-xs font-mono text-[var(--text)] overflow-x-auto max-h-72 leading-relaxed select-text">
                            <code>
                              {highlightedLines.map((tokens, lineIdx) => (
                                <div key={lineIdx} className="table-row">
                                  <span className="table-cell pr-3 text-right text-xs text-[var(--text-secondary)]/75 select-none prizm-ui-noselect">
                                    {lineIdx + 1}
                                  </span>
                                  <span className="table-cell whitespace-pre">
                                    {tokens.map((tok, tokIdx) => {
                                      if (tok.type === 'hex' && tok.hexValue) {
                                        return (
                                          <button
                                            key={tokIdx}
                                            type="button"
                                            onClick={async () => {
                                              await copyTextToClipboard(tok.hexValue!);
                                              setActiveColor(tok.hexValue!);
                                              showToast(`Copied ${tok.hexValue} & set active`);
                                            }}
                                            title={`Copy ${tok.hexValue} & set active`}
                                            className="inline-flex items-center gap-1 px-1 py-0.2 rounded bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] font-medium text-[var(--text)] cursor-pointer align-baseline mx-0.5"
                                          >
                                            <span
                                              className="w-2.5 h-2.5 rounded-xs border border-white/25 inline-block shrink-0"
                                              style={{ backgroundColor: tok.hexValue }}
                                            />
                                            <span>{tok.text}</span>
                                          </button>
                                        );
                                      }
                                      const colorClass =
                                        tok.type === 'comment'
                                          ? 'text-[var(--text-secondary)] italic opacity-75'
                                          : tok.type === 'string'
                                            ? 'text-[var(--code-string)]'
                                            : tok.type === 'keyword' || tok.type === 'tag'
                                              ? 'text-[var(--accent)] font-medium'
                                              : tok.type === 'property'
                                                ? 'text-[var(--code-property)]'
                                                : tok.type === 'number'
                                                  ? 'text-[var(--code-number)]'
                                                  : 'text-[var(--text)]';
                                      return (
                                        <span key={tokIdx} className={colorClass}>
                                          {tok.text}
                                        </span>
                                      );
                                    })}
                                  </span>
                                </div>
                              ))}
                            </code>
                          </pre>
                        </div>
                      );
                    })()}

                  {Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setSearch(`#${tag}`)}
                          title={`Filter by #${tag}`}
                          className="px-2 py-0.5 rounded-md bg-[var(--background)] hover:bg-[var(--accent-soft)] border border-[var(--border)] hover:border-[var(--accent)]/40 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer min-h-10"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
    );
  };

  const renderPostFooter = (post: FeedPost) => {
    const postWebpageRoles = getWebpageRoles(post);
    // Actions footer
    return (
              <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--background)]/40 rounded-b-[calc(1.5rem-1px)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLike(post.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors min-h-10 ${
                      post.likedByMe
                        ? 'bg-red-500/15 border-red-500/40 text-red-400'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}>
                    <Heart size={13} fill={post.likedByMe ? 'currentColor' : 'none'} />
                    <span>{post.likeCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSavePost(post.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors min-h-10 ${
                      post.savedByMe
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}>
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                      >
                        <Layers size={12} /> Palette
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (postWebpageRoles) {
                            openWebpagePaletteInPreview(postWebpageRoles);
                            return;
                          }
                          setActivePalette(post.colors);
                          navigate('design-preview');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                      >
                        <Layout size={12} /> {postWebpageRoles ? 'Open Webpage' : 'Preview'}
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
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <Compass size={12} /> Explore
                    </button>
                  )}
                  <FeedPostExtraActions post={post} onOpenComments={setCommentModalPost} />
                  {post.style?.badgeLabel && <StaffPostStyleBadge style={post.style} />}
                </div>
              </div>
    );
  };

  const isTagSearch = search.trim().startsWith('#');

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Community Feed</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
            Share palettes, webpage themes, code snippets, and screenshots. Type #tag to search tags.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to post your Webpage Palette creation.')) return;
              setWebpageRoles(assignPaletteRoles(activePalette));
              setColorMode('webpage');
              setTagList((prev) =>
                prev.some((t) => t.toLowerCase() === 'webpage-palette')
                  ? prev
                  : ['webpage-palette', ...prev].slice(0, 10)
              );
              setComposerOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:opacity-90 cursor-pointer min-h-10"
          >
            <Layout size={14} />
            Post Webpage Palette
          </button>

          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to publish your palettes, colors, projects, or notes.')) return;
              setComposerOpen((o) => !o);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium cursor-pointer shadow-md min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            {composerOpen ? <X size={15} /> : <Plus size={15} />}
            {composerOpen ? 'Cancel Post' : 'New Post'}
          </button>
        </div>
      </div>

      {/* Post Composer (Signed-In) */}
      {composerOpen && user && (
        <form
          onSubmit={handlePublish}
          className="rounded-3xl border border-[var(--accent)] bg-[var(--surface)] p-6 space-y-5 prizm-modal-enter"
        >
          {/* Color Attachment Mode */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap p-1 rounded-xl bg-[var(--panel)] gap-1">
                {[
                  { id: 'palette', label: 'Active Palette' },
                  { id: 'webpage', label: 'Webpage Palette' },
                  { id: 'color', label: 'Active Color' },
                  { id: 'custom', label: 'Custom Colors' },
                  { id: 'none', label: 'No Colors' },
                ].map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => {
                      const nextMode = k.id as 'palette' | 'webpage' | 'color' | 'custom' | 'none';
                      setColorMode(nextMode);
                      if (nextMode === 'webpage') {
                        setTagList((prev) =>
                          prev.some((t) => t.toLowerCase() === 'webpage-palette')
                            ? prev
                            : ['webpage-palette', ...prev].slice(0, 10)
                        );
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors min-h-10 ${
                      colorMode === k.id
                        ? 'bg-[var(--panel)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}>
                    {k.label}
                  </button>
                ))}
              </div>

              {colorMode === 'palette' && (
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
              {colorMode === 'color' && (
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--text)]">
                  <span
                    className="w-6 h-6 rounded-md border border-white/15"
                    style={{ backgroundColor: activeColor }}
                  />
                  {activeColor}
                </div>
              )}
              {colorMode === 'none' && (
                <span className="text-xs text-[var(--text-secondary)]">
                  Posting without color swatches
                </span>
              )}
            </div>

            {colorMode === 'webpage' && (
              <div className="p-4 rounded-2xl bg-[var(--panel)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text)]">
                    Webpage Role Assignment (click any swatch to customize)
                  </span>
                  <button
                    type="button"
                    onClick={() => setWebpageRoles(assignPaletteRoles(activePalette))}
                    className="px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                  >
                    Reset from Active Palette
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {WEBPAGE_ROLE_META.map((role) => (
                    <button
                      key={role.key}
                      type="button"
                      onClick={() =>
                        openColorPicker(webpageRoles[role.key], (chosen) =>
                          setWebpageRoles((prev) => ({ ...prev, [role.key]: chosen }))
                        )
                      }
                      className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer space-y-1.5"
                    >
                      <div
                        className="w-full h-9 rounded-lg border border-white/15"
                        style={{ backgroundColor: webpageRoles[role.key] }}
                      />
                      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        {role.label}
                      </div>
                      <div className="text-xs font-mono font-medium text-[var(--text)]">
                        {webpageRoles[role.key]}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Live Mini Webpage Preview inside Composer */}
                <div
                  className="rounded-2xl outline outline-1 -outline-offset-1 outline-[var(--border)] overflow-hidden p-4 space-y-3"
                  style={{ backgroundColor: webpageRoles.background, color: webpageRoles.text }}
                >
                  <div
                    className="px-3.5 py-2 rounded-xl flex items-center justify-between text-xs"
                    style={{ backgroundColor: webpageRoles.surface }}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <span
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: webpageRoles.primary }}
                      />
                      <span>Webpage preview</span>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded text-xs font-bold"
                      style={{
                        backgroundColor: webpageRoles.accent,
                        color: recommendedTextColor(webpageRoles.accent),
                      }}
                    >
                      Accent
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div
                      className="p-3 rounded-xl space-y-2"
                      style={{ backgroundColor: webpageRoles.surface }}
                    >
                      <div className="text-xs font-bold">Primary card surface</div>
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2.5 py-1 rounded-lg text-xs font-medium"
                          style={{
                            backgroundColor: webpageRoles.primary,
                            color: recommendedTextColor(webpageRoles.primary),
                          }}
                        >
                          Primary action
                        </span>
                        <span
                          className="px-2.5 py-1 rounded-lg text-xs font-medium"
                          style={{
                            backgroundColor: webpageRoles.secondary,
                            color: recommendedTextColor(webpageRoles.secondary),
                          }}
                        >
                          Secondary
                        </span>
                      </div>
                    </div>
                    <div
                      className="p-3 rounded-xl flex flex-col justify-between"
                      style={{
                        backgroundColor: webpageRoles.secondary,
                        color: recommendedTextColor(webpageRoles.secondary),
                      }}
                    >
                      <span className="text-xs uppercase font-bold opacity-80">
                        Secondary panel
                      </span>
                      <span className="text-xs font-medium">
                        6-role semantic layout ready to share
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {colorMode === 'custom' && (
              <div className="p-3.5 rounded-2xl bg-[var(--panel)] space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
            aria-label="#8B75C9"
                    type="text"
                    value={customHexInput}
                    onChange={(e) => setCustomHexInput(e.target.value)}
                    placeholder="#8B75C9"
                    maxLength={7}
                    className="w-28 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCustomColor(customHexInput)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <Plus size={13} /> Add hex
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openColorPicker(normalizeHex(customHexInput) || activeColor, (chosen) => {
                        setCustomHexInput(chosen);
                        handleAddCustomColor(chosen);
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium cursor-pointer min-h-10"
                  >
                    <Palette size={13} /> Color picker
                  </button>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {customColors.length}/8 colors
                  </span>
                </div>

                {customColors.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {customColors.map((hex, idx) => (
                      <span
                        key={`${hex}_${idx}`}
                        className="inline-flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                        {hex}
                        <button
                          type="button"
                          onClick={() =>
                            setCustomColors((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${hex}`}
                          className="p-0.5 rounded hover:bg-[var(--panel)] text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">
                    No custom colors added. Add up to 8 hex swatches or leave empty to publish as a note.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Title & Custom #tags Builder */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
            aria-label="Post title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title (e.g., Midnight Violet Dashboard or Glass Card)"
              maxLength={100}
              required
              className="px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Hash
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                />
                <input
            aria-label="Add custom #tag"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="Add custom #tag (press Enter or comma)..."
                  maxLength={32}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => addTagFromInput(tagInput)}
                disabled={!tagInput.trim() || tagList.length >= 10}
                className="px-3 py-2.5 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] disabled:opacity-40 cursor-pointer shrink-0 min-h-10"
              >
                Add #tag
              </button>
            </div>
          </div>

          {/* Active #tag Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {tagList.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-xs font-mono text-[var(--accent)]"
              >
                #{t}
                <button
                  type="button"
                  onClick={() => setTagList((prev) => prev.filter((x) => x !== t))}
                  aria-label={`Remove tag #${t}`}
                  className="hover:opacity-75 cursor-pointer"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <span className="text-xs text-[var(--text-secondary)] ml-1">
              {tagList.length}/10 tags
            </span>
          </div>

          {/* Caption */}
          <textarea
            aria-label="Post text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onPaste={(e) => {
              const files = getPastedFiles(e);
              if (files.length > 0) {
                e.preventDefault();
                void addPostFiles(files, 'paste');
              }
            }}
            rows={3}
            maxLength={2000}
            placeholder="Share inspiration, project architecture, pairing notes, or implementation details..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-y select-text"
          />

          {/* Image & Code Attachments Bar */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={imageInputRef}
                type="file"
                multiple
                accept={FILE_INPUT_ACCEPT}
                onChange={handleAttachmentInputChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={processingFiles}
                title="Attach up to 5 images and 1 file (you can also paste them into the caption)"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--background)] hover:bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer disabled:opacity-50 min-h-10"
              >
                <ImagePlus size={14} className="text-[var(--accent)]" />
                {processingFiles ? 'Processing…' : 'Add Images / File'}
              </button>

              <button
                type="button"
                onClick={() => setShowCodeEditor((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer min-h-10 ${
                  showCodeEditor
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                    : 'bg-[var(--background)] hover:bg-[var(--panel)] border-[var(--border)] text-[var(--text)]'
                }`}>
                <Code2 size={14} />
                {showCodeEditor ? 'Hide Code Block' : 'Add Code Block'}
              </button>
            </div>

            <AttachmentTray
              attachments={pendingFiles}
              busy={processingFiles}
              limits={POST_ATTACHMENT_LIMITS}
              onRemove={(id) => setPendingFiles((prev) => prev.filter((a) => a.id !== id))}
            />

            {showCodeEditor && (
              <div className="p-4 rounded-2xl bg-[var(--panel)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      Code language
                    </span>
                    <button
                      type="button"
                      onClick={() => setAutoFormatCode((v) => !v)}
                      className={`px-2 py-0.5 rounded-md text-xs font-mono font-medium border cursor-pointer min-h-10 ${
                        autoFormatCode
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)]'
                      }`}>
                      Auto-format: {autoFormatCode ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={handleManualFormatCode}
                      disabled={!codeSnippet.trim()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface)] hover:bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] disabled:opacity-40 cursor-pointer min-h-10"
                    >
                      <Sparkles size={11} className="text-[var(--accent)]" /> Format now
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {CODE_LANGUAGES.map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => handleSelectCodeLanguage(lang.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium cursor-pointer min-h-10 ${
                          codeLanguage === lang.id
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                        }`}>
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                {codeLanguage === 'other' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <Sparkles size={12} className="text-[var(--accent)] shrink-0" />
                      <span>
                        Smart Detector:{' '}
                        <strong className="font-mono uppercase text-[var(--accent)]">
                          {codeSnippet.trim()
                            ? detectCodeLanguage(codeSnippet)
                            : 'Waiting for code...'}
                        </strong>
                      </span>
                    </div>
                    <input
            aria-label="Optional custom label"
                      type="text"
                      value={customCodeLanguage}
                      onChange={(e) => setCustomCodeLanguage(e.target.value)}
                      maxLength={24}
                      placeholder="Optional custom label (e.g. GLSL, Rust, Go, Swift, Bash, YAML)..."
                      className="sm:w-72 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                )}

                <textarea
            aria-label="Code"
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  onKeyDown={handleCodeTextareaKeyDown}
                  onBlur={() => {
                    if (autoFormatCode && codeSnippet.trim()) {
                      const res = formatCodeSnippet(
                        codeSnippet,
                        codeLanguage,
                        codeLanguage === 'other' ? customCodeLanguage : ''
                      );
                      setCodeSnippet(res.formatted);
                    }
                  }}
                  spellCheck={false}
                  rows={6}
                  maxLength={12000}
                  placeholder="Paste CSS variables, Tailwind config, React/TSX component, shader code, or JSON tokens..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none resize-y select-text"
                />
              </div>
            )}
          </div>

          <StaffPostStylePicker value={staffStyle} onChange={setStaffStyle} />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={publishing || processingFiles}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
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
            aria-label="Search the feed"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search keywords in @usernames & posts, or type #tag to search tags..."
            className="w-full pl-10 pr-28 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />
          {search && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {isTagSearch && (
                <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-xs font-mono font-medium text-[var(--accent)]">
                  Tag search
                </span>
              )}
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>
          )}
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
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer min-h-10 ${
                filter === f.id
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State or Feed Cards */}
      {!loading && posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Users size={22} />
          </div>
          {search.trim() || filter !== 'all' ? (
            <>
              <h2 className="text-lg font-bold text-[var(--text)]">No posts match</h2>
              <p className="text-sm text-[var(--text-secondary)]">Try a different search or filter.</p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-[var(--text)]">No community posts yet</h2>
              <p className="text-sm text-[var(--text-secondary)]">Be the first!</p>
            </>
          )}
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {posts.map((post) => (
            <article
              key={post.id}
              className="h-[36rem] rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col overflow-hidden shadow-sm"
              style={getStaffPostCardStyle(post.style)}
            >
              <ClampedPostContent postTitle={post.title} onShowMore={() => setExpandedPostId(post.id)}>
                {renderPostBody(post, 'compact')}
              </ClampedPostContent>
              {renderPostFooter(post)}
            </article>
          ))}
        </div>
        {nextCursor ? (
          <div ref={loadMoreSentinelRef} className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer disabled:opacity-60 disabled:cursor-wait focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
            >
              {loadingMore ? 'Loading more posts…' : 'Load more posts'}
            </button>
          </div>
        ) : posts.length > FEED_PAGE_SIZE ? (
          <p className="text-center text-xs text-[var(--text-secondary)] pt-2">You&apos;re all caught up.</p>
        ) : null}
        </>
      )}

      {/* Expanded post view (Show more) */}
      {expandedIndex >= 0 ? (
        <ExpandedPostView
          posts={posts}
          index={expandedIndex}
          onNavigate={(i) => {
            setExpandedPostId(posts[i]?.id || null);
            // Reading near the end of what's loaded: fetch the next page so "next" keeps working.
            if (i >= posts.length - 2 && nextCursor) void loadMore();
          }}
          onClose={() => setExpandedPostId(null)}
          renderBody={(post) => renderPostBody(post, 'expanded')}
          renderFooter={renderPostFooter}
          onCommentCountChange={(postId, delta) =>
            setPosts((prev) =>
              prev.map((p) =>
                p.id === postId ? { ...p, commentCount: Math.max(0, (p.commentCount ?? 0) + delta) } : p
              )
            )
          }
          onOpenImages={(images, index, title) => setViewer({ images, index, title })}
        />
      ) : null}

      {/* Fullscreen image viewer (all images of the selected post) */}
      {viewer ? (
        <ImageViewer
          images={viewer.images}
          startIndex={viewer.index}
          title={viewer.title}
          onClose={() => setViewer(null)}
        />
      ) : null}

      <PostCommentsModal
        post={commentModalPost}
        onClose={() => setCommentModalPost(null)}
        onCommentCountChange={(postId, delta) => {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId
                ? { ...p, commentCount: Math.max(0, (p.commentCount ?? 0) + delta) }
                : p
            )
          );
          setCommentModalPost((cur) =>
            cur && cur.id === postId
              ? { ...cur, commentCount: Math.max(0, (cur.commentCount ?? 0) + delta) }
              : cur
          );
        }}
      />
    </div>
  );
}
