import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

/*
 * Hand-drawn strokes for the landing page's menus (the owner's sketchbook drawings, 2026-12-13):
 * a box with rounded, slightly wobbly corners, an underline and an arrow. Each is drawn twice, the
 * second pass fainter and a little off, the way a pen goes over a line again. The wobble comes from a
 * seed, so a shape looks the same on every render. The text stays in the site's own fonts.
 */

function seeded(seedText: string) {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) h = Math.imul(h ^ seedText.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** A closed rounded rectangle drawn like a pen stroke: bowed sides, an overshoot where it closes. */
export function roughRectPath(w: number, h: number, r: number, seedText: string): string {
  const rand = seeded(seedText);
  const j = (n = 1.6) => (rand() - 0.5) * 2 * n;
  const f = (v: number) => v.toFixed(1);
  const x0 = 1.5, y0 = 1.5, x1 = w - 1.5, y1 = h - 1.5;
  return [
    `M${f(x0 + r + j())} ${f(y0 + j(1))}`,
    `C${f(x0 + w * 0.35)} ${f(y0 + j(2))} ${f(x1 - w * 0.35)} ${f(y0 + j(2))} ${f(x1 - r + j())} ${f(y0 + j(1))}`,
    `Q${f(x1 + j(0.8))} ${f(y0 + j(0.8))} ${f(x1 + j(1))} ${f(y0 + r + j())}`,
    `C${f(x1 + j(2))} ${f(y0 + h * 0.35)} ${f(x1 + j(2))} ${f(y1 - h * 0.35)} ${f(x1 + j(1))} ${f(y1 - r + j())}`,
    `Q${f(x1 + j(0.8))} ${f(y1 + j(0.8))} ${f(x1 - r + j())} ${f(y1 + j(1))}`,
    `C${f(x1 - w * 0.35)} ${f(y1 + j(2))} ${f(x0 + w * 0.35)} ${f(y1 + j(2))} ${f(x0 + r + j())} ${f(y1 + j(1))}`,
    `Q${f(x0 + j(0.8))} ${f(y1 + j(0.8))} ${f(x0 + j(1))} ${f(y1 - r + j())}`,
    `C${f(x0 + j(2))} ${f(y1 - h * 0.35)} ${f(x0 + j(2))} ${f(y0 + h * 0.35)} ${f(x0 + j(1))} ${f(y0 + r + j())}`,
    // Close past the start, as a hand does.
    `Q${f(x0 + j(0.8))} ${f(y0 + j(0.8))} ${f(x0 + r + 10 + j())} ${f(y0 + j(1.2))}`,
  ].join(' ');
}

/** A box drawn around its children. `color` is the stroke; the box measures itself to draw true corners. */
export function SketchBox({
  children,
  color = 'var(--text-secondary)',
  seed,
  radius = 16,
  className = '',
}: {
  children: ReactNode;
  color?: string;
  seed: string;
  radius?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const r = size ? Math.min(radius, size.h / 3, size.w / 3) : radius;
  return (
    <div ref={ref} className={`relative ${className}`}>
      {size && size.w > 8 && size.h > 8 ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-visible"
          width={size.w}
          height={size.h}
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={roughRectPath(size.w, size.h, r, seed)} strokeWidth={1.8} />
          <path d={roughRectPath(size.w, size.h, r, `${seed}-again`)} strokeWidth={1} opacity={0.45} />
        </svg>
      ) : null}
      {children}
    </div>
  );
}

/** A hand-drawn underline that stretches to its parent's width. Put it inside a `relative` element. */
export function SketchUnderline({ color, seed, strong = false, className = '' }: { color: string; seed: string; strong?: boolean; className?: string }) {
  const rand = seeded(seed);
  const j = () => (rand() - 0.5) * 2;
  const d = `M1 ${(4 + j()).toFixed(1)} C30 ${(4 + j() * 2).toFixed(1)} 70 ${(4 + j() * 2).toFixed(1)} 99 ${(4 + j()).toFixed(1)}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      className={`pointer-events-none block w-full h-2 overflow-visible ${className}`}
      fill="none"
      stroke={color}
      strokeLinecap="round"
    >
      <path d={d} strokeWidth={strong ? 3 : 1.8} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** A hand-drawn arrow pointing right; `down` turns it to point down (animated, still under reduced motion). */
export function SketchArrow({ size = 20, down = false, color = 'currentColor', style }: { size?: number; down?: boolean; color?: string; style?: CSSProperties }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${down ? 'rotate-90' : ''}`}
      style={style}
    >
      <path d="M3.5 12.6 C 8.5 11.6, 14 12.9, 19.8 12.1" />
      <path d="M14.6 7.2 C 16.6 9, 18.6 10.8, 20.4 12.2 C 18.3 13.7, 16.4 15.4, 14.9 17.1" />
    </svg>
  );
}

const PEEK_SWAP =
  'col-start-1 row-start-1 transition-[opacity,scale,filter] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none';

/**
 * An arrow that turns into an eye when its row is hovered (the row needs the `group` class) or when
 * `looking` is set: "this one is showing beside you". The two cross-fade through a small blur.
 */
export function SketchPeek({ size = 16, looking = false, color = 'currentColor' }: { size?: number; looking?: boolean; color?: string }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <span aria-hidden="true" className="inline-grid shrink-0" style={{ width: size, height: size }}>
      <svg
        {...common}
        className={`${PEEK_SWAP} ${looking ? 'opacity-0 scale-50 blur-[2px]' : 'group-hover:opacity-0 group-hover:scale-50 group-hover:blur-[2px]'}`}
      >
        <path d="M3.5 12.6 C 8.5 11.6, 14 12.9, 19.8 12.1" />
        <path d="M14.6 7.2 C 16.6 9, 18.6 10.8, 20.4 12.2 C 18.3 13.7, 16.4 15.4, 14.9 17.1" />
      </svg>
      <svg
        {...common}
        className={`${PEEK_SWAP} ${looking ? '' : 'opacity-0 scale-50 blur-[2px] group-hover:opacity-100 group-hover:scale-100 group-hover:blur-none'}`}
      >
        <path d="M2.4 12.3 C 5.6 6.9, 18.1 6.4, 21.6 11.9 C 18.4 17.3, 6.1 17.8, 2.6 12.6" />
        <circle cx="12" cy="12.1" r="2.7" fill={color} stroke="none" />
      </svg>
    </span>
  );
}
