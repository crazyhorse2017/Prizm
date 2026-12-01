import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { PostCommentsPanel } from '../ui/PostCommentsModal.tsx';
import { getStaffPostCardStyle } from '../ui/StaffPostStylePicker.tsx';
import type { FeedPost } from '../../types/prizm.ts';

/** True when the key event should be left to a text field / control. */
function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable ||
    Boolean(el.closest?.('[role="listbox"], [role="menu"], [role="slider"]'))
  );
}

/**
 * Dedicated full-screen reading view for one Community Post (opened from "Show more").
 * Images get their own preview area beside the content; comments use the shared
 * PostCommentsPanel. Left/Right arrow keys (and the header arrows) move to the previous/next
 * post in the current feed order; navigation stops at the first/last post.
 */
export function ExpandedPostView({
  posts,
  index,
  onNavigate,
  onClose,
  renderBody,
  renderFooter,
  onCommentCountChange,
  onOpenImages,
}: {
  posts: FeedPost[];
  index: number;
  onNavigate: (nextIndex: number) => void;
  onClose: () => void;
  renderBody: (post: FeedPost) => ReactNode;
  renderFooter: (post: FeedPost) => ReactNode;
  onCommentCountChange: (postId: string, delta: number) => void;
  onOpenImages: (images: string[], startIndex: number, title: string) => void;
}) {
  const post = posts[index];
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const hasPrev = index > 0;
  const hasNext = index < posts.length - 1;

  // Lock page scroll (feed position is preserved underneath) and restore focus on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  // New post: back to the top and the first image.
  useEffect(() => {
    setImageIndex(0);
    scrollRef.current?.scrollTo?.({ top: 0 });
    rootRef.current?.querySelectorAll<HTMLElement>('[data-scroll-reset]').forEach((el) => el.scrollTo?.({ top: 0 }));
  }, [post?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      // Only react when focus is in this view (not in a confirm dialog or other overlay).
      const focusInside = !active || active === document.body || Boolean(rootRef.current?.contains(active));
      if (!focusInside || isTypingTarget(e.target)) return;
      if (e.key === 'ArrowLeft' && hasPrev) {
        e.preventDefault();
        onNavigate(index - 1);
      } else if (e.key === 'ArrowRight' && hasNext) {
        e.preventDefault();
        onNavigate(index + 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, hasPrev, hasNext, onNavigate, onClose]);

  if (!post || typeof document === 'undefined') return null;

  const images = Array.isArray(post.images) && post.images.length
    ? post.images
    : post.imageDataUrl
      ? [post.imageDataUrl]
      : [];
  const currentImage = images[Math.min(imageIndex, Math.max(0, images.length - 1))];

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="expanded-post-title"
      className="fixed inset-0 z-[80] flex flex-col bg-[var(--background)] text-[var(--text)] prizm-modal-enter"
    >
      <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[var(--border)] bg-[var(--surface)] prizm-ui-noselect">
        <div className="flex items-center gap-3 min-w-0">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 min-h-10"
          >
            <ArrowLeft size={14} /> Back to feed
          </button>
          <h2 id="expanded-post-title" className="text-sm font-bold truncate">
            {post.title}
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-xs font-mono text-[var(--text-secondary)]" aria-live="polite">
            Post {index + 1} of {posts.length}
          </span>
          <button
            type="button"
            onClick={() => hasPrev && onNavigate(index - 1)}
            disabled={!hasPrev}
            aria-label="Previous post"
            title="Previous post (←)"
            className="w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => hasNext && onNavigate(index + 1)}
            disabled={!hasNext}
            aria-label="Next post"
            title="Next post (→)"
            className="w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        className={`flex-1 min-h-0 overflow-y-auto lg:overflow-hidden ${
          images.length ? 'lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]' : ''
        }`}
      >
        {images.length ? (
          <section
            aria-label="Post images"
            className="lg:h-full lg:min-h-0 flex flex-col gap-3 p-4 sm:p-6 bg-black/20 lg:border-r border-[var(--border)]"
          >
            <button
              type="button"
              onClick={() => onOpenImages(images, imageIndex, post.title)}
              aria-label={`Open image ${imageIndex + 1} of ${images.length} full screen`}
              className="relative group flex-1 min-h-[16rem] lg:min-h-0 flex items-center justify-center rounded-2xl overflow-hidden bg-black/30 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <img
                src={currentImage}
                alt={`${post.title}. Image ${imageIndex + 1}`}
                className="max-w-full max-h-[60vh] lg:max-h-full object-contain"
              />
              <span className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                <Maximize2 size={14} />
              </span>
            </button>
            {images.length > 1 ? (
              <div role="tablist" aria-label="Post image thumbnails" className="flex gap-2 overflow-x-auto shrink-0 pb-1">
                {images.map((src, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={i === imageIndex}
                    aria-label={`Show image ${i + 1}`}
                    onClick={() => setImageIndex(i)}
                    className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      i === imageIndex ? 'border-[var(--accent)]' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        <div
          data-scroll-reset
          className={`lg:h-full lg:min-h-0 lg:overflow-y-auto ${images.length ? '' : 'max-w-3xl mx-auto w-full'}`}
        >
          <article
            className="m-4 sm:m-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm"
            style={getStaffPostCardStyle(post.style)}
          >
            {renderBody(post)}
            {renderFooter(post)}
          </article>
          <section
            aria-label="Comments"
            className="mx-4 sm:mx-6 mb-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
          >
            <PostCommentsPanel
              key={post.id}
              post={post}
              onCommentCountChange={onCommentCountChange}
              onNavigateAway={onClose}
              listClassName="px-6 py-4 space-y-3"
            />
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}
