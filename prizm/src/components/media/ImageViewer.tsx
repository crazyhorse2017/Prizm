import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { wrapIndex } from '../../utils/galleryLayout.ts';

/**
 * Fullscreen image viewer for a group of images (one message's or one post's images).
 * - Large current image (aspect ratio preserved), prev/next arrows, bottom thumbnail strip.
 * - Left/Right arrow keys cycle through the images (wrapping), Escape closes.
 * - Swipe left/right on touch screens.
 * - Portaled to <body> so it is never constrained by the message/post container; page scroll
 *   is locked while open and restored on close, and focus returns to the element that opened it.
 */
export function ImageViewer({
  images,
  startIndex = 0,
  onClose,
  title,
}: {
  images: string[];
  startIndex?: number;
  onClose: () => void;
  title?: string;
}) {
  const count = images.length;
  const [index, setIndex] = useState(() => wrapIndex(startIndex, count));
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<{ x: number; y: number; id: number } | null>(null);

  const go = useCallback((delta: number) => setIndex((i) => wrapIndex(i + delta, count)), [count]);

  // Lock page scroll (keeping the exact scroll position) and restore focus on close.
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

  // Keyboard: capture phase so arrows / Escape don't also reach views underneath
  // (e.g. the expanded post view's post-to-post arrow navigation).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopImmediatePropagation();
        go(e.key === 'ArrowLeft' ? -1 : 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIndex(e.key === 'Home' ? 0 : count - 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [go, onClose, count]);

  // Keep the active thumbnail in view.
  useEffect(() => {
    const thumb = thumbsRef.current?.querySelector<HTMLElement>(`[data-thumb="${index}"]`);
    thumb?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [index]);

  if (count === 0 || typeof document === 'undefined') return null;

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    swipeRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title}. Image viewer` : 'Image viewer'}
      data-clarity-mask="true"
      className="fixed inset-0 z-[95] flex flex-col bg-black/95 text-white prizm-ui-noselect"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 shrink-0">
        <div className="min-w-0 text-sm font-medium truncate">{title || ''}</div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono text-white/75" aria-live="polite">
            {index + 1} / {count}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div
        className="relative flex-1 min-h-0 flex items-center justify-center px-14 sm:px-20 touch-pan-y"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <img
          key={index}
          src={images[index]}
          alt={`Image ${index + 1} of ${count}`}
          draggable={false}
          className="max-w-full max-h-full object-contain select-none rounded-md shadow-2xl"
        />
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronRight size={24} />
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div
          ref={thumbsRef}
          role="tablist"
          aria-label="Image thumbnails"
          className="shrink-0 flex gap-2 overflow-x-auto px-4 py-3 justify-start sm:justify-center"
        >
          {images.map((src, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              data-thumb={i}
              aria-selected={i === index}
              aria-label={`Show image ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`relative shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 cursor-pointer transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                i === index ? 'border-white opacity-100' : 'border-transparent opacity-55 hover:opacity-90'
              }`}
            >
              <img src={src} alt="" draggable={false} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>,
    document.body
  );
}
