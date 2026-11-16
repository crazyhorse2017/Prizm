import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/**
 * Fixed-height content area for a compact feed card. When the content is taller than the
 * available space it fades out at the bottom and shows a "Show more" control — a real <button>
 * styled as an understated text link (no background, border, or padding).
 */
export function ClampedPostContent({
  children,
  onShowMore,
  postTitle,
}: {
  children: ReactNode;
  onShowMore: () => void;
  postTitle: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setOverflowing(el.scrollHeight - el.clientHeight > 2);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    // Images load after first paint and change the content height.
    const imgs = Array.from(el.querySelectorAll('img'));
    imgs.forEach((img) => img.addEventListener('load', measure));
    return () => {
      ro.disconnect();
      imgs.forEach((img) => img.removeEventListener('load', measure));
    };
  }, [children]);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div
        ref={ref}
        className={`flex-1 min-h-0 overflow-hidden ${
          overflowing ? '[mask-image:linear-gradient(to_bottom,black_78%,transparent)]' : ''
        }`}
      >
        <div>{children}</div>
      </div>
      {overflowing ? (
        <div className="px-5 pb-2 pt-0.5">
          <button
            type="button"
            onClick={onShowMore}
            aria-label={`Show more of “${postTitle}”`}
            className="bg-transparent border-0 p-0 m-0 text-xs font-semibold text-[var(--accent)] hover:underline focus:outline-none focus-visible:underline focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm cursor-pointer prizm-ui-noselect"
          >
            Show more
          </button>
        </div>
      ) : null}
    </div>
  );
}
