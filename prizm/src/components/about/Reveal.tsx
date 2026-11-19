import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType, ReactNode } from 'react';

/**
 * Fades and lifts its children into view the first time they scroll on screen.
 * With "reduce motion" (or no IntersectionObserver) the content is simply shown.
 */
export function Reveal({
  children,
  as: Tag = 'div',
  delay = 0,
  className = '',
  variant = 'up',
}: {
  children: ReactNode;
  as?: ElementType;
  /** Stagger, in ms. */
  delay?: number;
  className?: string;
  variant?: 'up' | 'left' | 'right' | 'zoom';
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduce || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    // Already on screen when the page opens (the hero): show right away, still animated.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      const id = window.setTimeout(() => setShown(true), 30);
      return () => window.clearTimeout(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const style: CSSProperties = delay ? { transitionDelay: `${delay}ms` } : {};
  return (
    <Tag
      ref={ref}
      className={`prizm-reveal prizm-reveal-${variant} ${shown ? 'is-shown' : ''} ${className}`}
      style={style}
    >
      {children}
    </Tag>
  );
}
