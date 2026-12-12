import { useId } from 'react';
import type { ReactNode } from 'react';

/*
 * Drawings for the tool tiles on /color. Their colors are fixed on purpose (never the visitor's
 * active color), so each tool always looks the same and people can find it by its picture.
 * Colors come from the spectrum tokens and are outlined so they hold up in light and dark mode.
 */

export const RED = 'var(--color-spectrum-1)';
export const ORANGE = 'var(--color-spectrum-2)';
export const YELLOW = 'var(--color-spectrum-3)';
export const GREEN = 'var(--color-spectrum-4)';
export const BLUE = 'var(--color-spectrum-5)';
export const VIOLET = 'var(--color-spectrum-6)';
export const RAINBOW = [RED, ORANGE, YELLOW, GREEN, BLUE];
/** Edges that read on both themes: a mid grey that is neither paper nor ink. */
export const EDGE = '#7C818C';
/** The art's own background, used to cut gaps where one shape passes over another. */
export const GROUND = 'var(--panel)';
/** Outline ink for drawn objects, the same in both themes. */
export const INK_LINE = '#15171C';

export function Art({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 240 112" className="block w-full h-28" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** A four-point sparkle with curved sides, centred on (x, y). */
function sparkle(x: number, y: number, r: number): string {
  const k = r * 0.18;
  return `M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`;
}

/** A smooth, irregular closed blob through points around (cx, cy) (Catmull-Rom turned into Béziers). */
function blob(cx: number, cy: number, r: number, wobble: number[]): string {
  const pts = wobble.map((w, i) => {
    const a = (i / wobble.length) * Math.PI * 2;
    return [cx + Math.cos(a) * r * w, cy + Math.sin(a) * r * w * 0.82];
  });
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i - 1 + n) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Paint chip cards fanned out, and a magician's wand casting them. */
export function QuickCreateArt() {
  const mid = (RAINBOW.length - 1) / 2;
  return (
    <Art>
      <g transform="translate(92 106)">
        {RAINBOW.map((color, i) => (
          <g key={i} transform={`rotate(${(i - mid) * 14})`}>
            <rect x={-16} y={-84} width={32} height={70} rx={3} fill="#FFFFFF" stroke={EDGE} strokeWidth={1} />
            <rect x={-13} y={-81} width={26} height={48} rx={1.5} fill={color} />
            <rect x={-11} y={-28} width={15} height={2.5} rx={1.25} fill="#B9BDC6" />
            <rect x={-11} y={-23} width={10} height={2.5} rx={1.25} fill="#D5D8DE" />
          </g>
        ))}
      </g>
      {/* The trail the wand leaves as it moves. */}
      <path d="M196 30C178 10 150 8 134 20" fill="none" stroke={YELLOW} strokeWidth={3} strokeLinecap="round" strokeDasharray="0 7" />
      <g transform="rotate(-50 180 70)">
        <rect x={142} y={65} width={76} height={10} rx={5} fill="#1C1D22" stroke={EDGE} strokeWidth={1} />
        <rect x={146} y={67} width={68} height={2} rx={1} fill="#FFFFFF" opacity={0.18} />
        <rect x={204} y={65} width={14} height={10} rx={5} fill="#FFFFFF" stroke={EDGE} strokeWidth={1} />
        <rect x={142} y={65} width={10} height={10} rx={5} fill="#FFFFFF" stroke={EDGE} strokeWidth={1} />
      </g>
      <path d={sparkle(206, 30, 15)} fill={YELLOW} stroke={EDGE} strokeWidth={1} />
      <path d={sparkle(206, 30, 5)} fill="#FFFFFF" />
      <path d={sparkle(228, 52, 6)} fill={YELLOW} stroke={EDGE} strokeWidth={0.75} />
      <path d={sparkle(224, 12, 4)} fill={YELLOW} stroke={EDGE} strokeWidth={0.75} />
    </Art>
  );
}

/** An artist's palette, wet paint on it, and a brush resting across it. */
export function PaletteMakerArt() {
  const id = useId();
  const paints: Array<{ color: string; x: number; y: number; r: number; w: number[] }> = [
    { color: RED, x: 64, y: 44, r: 12, w: [1, 1.12, 0.94, 1.08, 0.9, 1.15, 0.96, 1.04] },
    { color: ORANGE, x: 92, y: 30, r: 11, w: [1.1, 0.92, 1.05, 1.14, 0.95, 1, 1.12, 0.9] },
    { color: YELLOW, x: 124, y: 26, r: 11, w: [0.95, 1.1, 1, 0.9, 1.12, 1.04, 0.92, 1.1] },
    { color: GREEN, x: 154, y: 36, r: 11, w: [1.08, 0.94, 1.14, 1, 0.9, 1.1, 1.02, 0.94] },
    { color: BLUE, x: 168, y: 62, r: 11, w: [0.92, 1.06, 1, 1.15, 0.98, 0.9, 1.1, 1.02] },
  ];
  return (
    <Art>
      {/* Board: a kidney shape with a thumb hole cut through it. */}
      <path
        d="M66 14C112-2 182 4 198 40C208 62 196 84 172 90C156 94 150 84 138 86C124 88 128 104 98 104C58 104 34 84 34 58C34 36 46 21 66 14Z"
        fill="#E8D2AE"
        stroke="#9C7A4C"
        strokeWidth={1.5}
      />
      <path d="M52 22C70 13 100 9 128 10" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
      {/* Thumb hole: the board's cut wall shows along its top edge, so it reads as a hole, not a dab. */}
      <clipPath id={`${id}h`}>
        <ellipse cx={74} cy={76} rx={11} ry={9} />
      </clipPath>
      <ellipse cx={74} cy={76} rx={11} ry={9} fill="#B08A56" />
      <ellipse cx={74} cy={80} rx={11} ry={9} fill={GROUND} clipPath={`url(#${id}h)`} />
      <ellipse cx={74} cy={76} rx={11} ry={9} fill="none" stroke="#9C7A4C" strokeWidth={1.5} />
      {paints.map((p, i) => (
        <g key={i}>
          <path d={blob(p.x, p.y, p.r, p.w)} fill={p.color} stroke="#000000" strokeOpacity={0.2} strokeWidth={1} />
          <ellipse
            cx={p.x - p.r * 0.35}
            cy={p.y - p.r * 0.35}
            rx={p.r * 0.32}
            ry={p.r * 0.2}
            fill="#FFFFFF"
            opacity={0.55}
            transform={`rotate(-25 ${p.x} ${p.y})`}
          />
        </g>
      ))}
      {/* Brush, drawn lying flat then turned: lacquered handle, crimped ferrule, a tuft dipped in violet. */}
      <g transform="translate(128 98) rotate(-38)">
        <path d="M0-2.4C20-3 46-4.6 62-5.2L62 5.2C46 4.6 20 3 0 2.4A2.4 2.4 0 0 1 0-2.4Z" fill="#B5372F" stroke="#5E1A15" strokeWidth={1} />
        <path d="M6-1.2C24-1.6 44-2.6 58-3" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={1.2} strokeLinecap="round" />
        <rect x={62} y={-5.6} width={20} height={11.2} rx={1.5} fill="#C9CDD4" stroke="#6E737C" strokeWidth={1} />
        <line x1={67} y1={-5.6} x2={67} y2={5.6} stroke="#6E737C" strokeWidth={1} />
        <line x1={70} y1={-5.6} x2={70} y2={5.6} stroke="#6E737C" strokeWidth={1} />
        <rect x={63} y={-4.4} width={18} height={1.6} fill="#FFFFFF" opacity={0.6} />
        <path d="M82-5.6C92-7 102-5 116 0C102 5 92 7 82 5.6Z" fill="#D9B98A" stroke="#8A6A3E" strokeWidth={1} />
        <path d="M98-4.6C104-3.6 110-2 116 0C110 2 104 3.6 98 4.6C100 1.6 100-1.6 98-4.6Z" fill={VIOLET} />
      </g>
    </Art>
  );
}

/** A color picker's saturation and brightness field, with its handle. */
export function ColorExplorerArt() {
  const id = useId();
  const [x, y, w, h] = [52, 10, 136, 92];
  return (
    <Art>
      <defs>
        <linearGradient id={`${id}w`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={4} fill="hsl(258 100% 52%)" />
      <rect x={x} y={y} width={w} height={h} rx={4} fill={`url(#${id}w)`} />
      <rect x={x} y={y} width={w} height={h} rx={4} fill={`url(#${id}k)`} />
      <rect x={x} y={y} width={w} height={h} rx={4} fill="none" stroke={EDGE} strokeWidth={1} />
      <circle cx={x + w * 0.66} cy={y + h * 0.3} r={10} fill="hsl(258 62% 62%)" stroke="#FFFFFF" strokeWidth={3} />
      <circle cx={x + w * 0.66} cy={y + h * 0.3} r={11.5} fill="none" stroke="#000000" strokeOpacity={0.45} strokeWidth={1} />
    </Art>
  );
}

/** The color wheel with a triad picked out on it. */
export function ColorHarmonyArt() {
  const [cx, cy, r, ring] = [120, 56, 48, 16];
  const at = (deg: number, radius: number): [number, number] => {
    const rad = (deg * Math.PI) / 180;
    return [cx + radius * Math.sin(rad), cy - radius * Math.cos(rad)];
  };
  const hueColor = (deg: number) => `hsl(${deg} 92% 54%)`;
  const inner = r - ring;
  const segments = Array.from({ length: 12 }, (_, i) => {
    const [a, b] = [i * 30 - 15, i * 30 + 15];
    const [x1, y1] = at(a, r);
    const [x2, y2] = at(b, r);
    const [x3, y3] = at(b, inner);
    const [x4, y4] = at(a, inner);
    return { d: `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${inner} ${inner} 0 0 0 ${x4} ${y4}Z`, deg: i * 30 };
  });
  const triad = [270, 30, 150];
  const points = triad.map((deg) => at(deg, r - ring / 2));
  return (
    <Art>
      {segments.map((seg) => (
        <path key={seg.deg} d={seg.d} fill={hueColor(seg.deg)} stroke={GROUND} strokeWidth={1.5} />
      ))}
      <polygon points={points.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" />
      {points.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={9} fill={hueColor(triad[i])} stroke="var(--text)" strokeWidth={2.5} />
      ))}
    </Art>
  );
}

/** Two interlocked chain links, a pale one and a deep one, each two-toned inside an ink outline. */
export function ColorPairingArt() {
  const id = useId();
  const [r, cy, band, ink] = [16, 56, 10, 2.5];
  // Stadium centre-lines along one axis. The pale link's right end and the deep link's left end
  // overlap (arc centres 106 and 118, 12 apart), so their arcs cross once above and once below the axis.
  const stadium = (left: number, right: number) =>
    `M${left} ${cy - r}H${right}A${r} ${r} 0 0 1 ${right} ${cy + r}H${left}A${r} ${r} 0 0 1 ${left} ${cy - r}Z`;
  const pale = stadium(78, 106);
  const deep = stadium(118, 146);
  // One link: an ink outline, its base tone, and a lighter tone on its upper long side.
  const link = (d: string, base: string, lit: string) => (
    <>
      <path d={d} fill="none" stroke={INK_LINE} strokeWidth={band + ink * 2} />
      <path d={d} fill="none" stroke={base} strokeWidth={band} />
      <path d={d} fill="none" stroke={lit} strokeWidth={band} clipPath={`url(#${id}u)`} />
    </>
  );
  return (
    <Art>
      <defs>
        <clipPath id={`${id}u`}>
          <rect x={0} y={0} width={240} height={cy} />
        </clipPath>
        {/* Below the axis the pale link is drawn again, so it passes over the deep one there. */}
        <clipPath id={`${id}d`}>
          <rect x={0} y={cy} width={240} height={112} />
        </clipPath>
      </defs>
      <g transform="rotate(-35 112 56)">
        {link(pale, '#9CCBFF', '#C9E3FF')}
        {link(deep, '#1F7BEA', '#4C9BFF')}
        <g clipPath={`url(#${id}d)`}>{link(pale, '#9CCBFF', '#C9E3FF')}</g>
      </g>
    </Art>
  );
}
