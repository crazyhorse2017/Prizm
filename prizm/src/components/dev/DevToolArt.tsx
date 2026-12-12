import { useId } from 'react';
import { Art, BLUE, EDGE, GREEN, INK_LINE, ORANGE, RAINBOW, RED, VIOLET, YELLOW } from '../color/ToolArt.tsx';

/*
 * Drawings for the tool tiles on /dev, the Developer Portal's home. Fixed colors like the Color and
 * Design Studio drawings (components/color/ToolArt.tsx), outlined so they read on any ground.
 */

const PAPER = '#FFFFFF';
const EDITOR = '#1B1E25';
const EDITOR_BAR = '#2A2E38';
const CODE_KEY = '#C3A6FF';
const CODE_DIM = '#5C6372';
const CODE_TEXT = '#9AA3B2';
const MUTED = '#B9BDC6';
const FIELD = '#2F55D4';

/** Three dots that open every editor window. */
function WindowDots({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {[RED, YELLOW, GREEN].map((c, i) => (
        <circle key={i} cx={x + i * 7} cy={y} r={2.2} fill={c} />
      ))}
    </g>
  );
}

/** A stylesheet of color tokens: each line names a color and shows its swatch. */
export function CssGeneratorArt() {
  const widths = [30, 22, 34, 26, 30];
  return (
    <Art>
      <rect x={52} y={6} width={136} height={100} rx={5} fill={EDITOR} stroke={EDGE} strokeWidth={1} />
      <path d="M52 11a5 5 0 0 1 5-5h126a5 5 0 0 1 5 5v9H52z" fill={EDITOR_BAR} />
      <WindowDots x={61} y={13} />
      <rect x={64} y={28} width={30} height={4} rx={2} fill={CODE_KEY} />
      <rect x={97} y={28} width={6} height={4} rx={2} fill={CODE_DIM} />
      {RAINBOW.map((c, i) => {
        const y = 40 + i * 11;
        return (
          <g key={i}>
            <rect x={72} y={y} width={widths[i]} height={4} rx={2} fill={CODE_TEXT} />
            <rect x={72 + widths[i] + 4} y={y - 2} width={8} height={8} rx={1.5} fill={c} />
            <rect x={72 + widths[i] + 16} y={y} width={26} height={4} rx={2} fill={CODE_DIM} />
          </g>
        );
      })}
      <rect x={64} y={95} width={6} height={4} rx={2} fill={CODE_DIM} />
    </Art>
  );
}

/** Three components for sale, fanned out, the front one with its price tag. */
export function MarketplaceArt() {
  return (
    <Art>
      <g transform="rotate(-9 92 60)">
        <rect x={52} y={20} width={70} height={76} rx={4} fill={PAPER} stroke={EDGE} strokeWidth={1} />
        <rect x={60} y={28} width={54} height={30} rx={2} fill={VIOLET} opacity={0.85} />
        <rect x={60} y={64} width={38} height={4} rx={2} fill={MUTED} />
        <rect x={60} y={72} width={28} height={4} rx={2} fill={MUTED} />
      </g>
      <g transform="rotate(8 150 60)">
        <rect x={118} y={20} width={70} height={76} rx={4} fill={PAPER} stroke={EDGE} strokeWidth={1} />
        <rect x={126} y={30} width={54} height={6} rx={2} fill={INK_LINE} />
        <rect x={126} y={42} width={42} height={4} rx={2} fill={MUTED} />
        <rect x={126} y={50} width={48} height={4} rx={2} fill={MUTED} />
        <rect x={126} y={72} width={30} height={12} rx={2} fill={GREEN} />
      </g>
      <g>
        <rect x={86} y={12} width={70} height={84} rx={4} fill={PAPER} stroke={EDGE} strokeWidth={1} />
        <rect x={86} y={12} width={70} height={16} rx={4} fill={FIELD} />
        <rect x={86} y={22} width={70} height={6} fill={FIELD} />
        <rect x={93} y={18} width={5} height={5} fill={PAPER} />
        <rect x={94} y={38} width={44} height={6} rx={1.5} fill={INK_LINE} />
        <rect x={94} y={50} width={54} height={4} rx={2} fill={MUTED} />
        <rect x={94} y={58} width={46} height={4} rx={2} fill={MUTED} />
        <rect x={94} y={74} width={30} height={12} rx={2} fill={ORANGE} />
      </g>
      {/* The price tag hangs off the front card's corner on a string. */}
      <path d="M150 20c8 2 12 6 14 12" fill="none" stroke={EDGE} strokeWidth={1} />
      <g transform="rotate(18 172 42)">
        <path d="M160 32h22a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-22l-8-10z" fill={YELLOW} stroke={EDGE} strokeWidth={1} />
        <circle cx={160} cy={42} r={2} fill={PAPER} stroke={EDGE} strokeWidth={0.75} />
        <text x={173} y={46.5} textAnchor="middle" fontFamily="var(--font-display)" fontWeight={700} fontSize={12} fill={INK_LINE}>
          $
        </text>
      </g>
    </Art>
  );
}

/** A shelf of what you own: spines of different colors and heights, one leaning on the rest. */
export function LibraryArt() {
  const spines: [number, number, string][] = [
    [62, 70, FIELD],
    [78, 78, ORANGE],
    [96, 64, GREEN],
    [110, 82, VIOLET],
    [128, 72, RED],
    [144, 76, BLUE],
  ];
  return (
    <Art>
      {spines.map(([x, h, c], i) => {
        const w = i % 2 ? 16 : 14;
        return (
          <g key={x}>
            <rect x={x} y={96 - h} width={w} height={h} rx={1.5} fill={c} stroke={EDGE} strokeWidth={1} />
            <rect x={x + 3} y={96 - h + 8} width={w - 6} height={3} rx={1.5} fill={PAPER} opacity={0.85} />
            <rect x={x + 3} y={96 - h + 14} width={w - 8} height={2} rx={1} fill={PAPER} opacity={0.6} />
          </g>
        );
      })}
      {/* Tilted about its foot so its top rests on the corner of the last upright book. */}
      <g transform="rotate(-9 172 96)">
        <rect x={172} y={22} width={15} height={74} rx={1.5} fill={YELLOW} stroke={EDGE} strokeWidth={1} />
        <rect x={175} y={30} width={9} height={3} rx={1.5} fill={INK_LINE} opacity={0.7} />
      </g>
      <rect x={48} y={96} width={144} height={7} rx={1.5} fill="#B98A5A" stroke={EDGE} strokeWidth={1} />
    </Art>
  );
}

/** Code on the left, the page it makes on the right, updating as you type. */
export function LiveIdeArt() {
  const id = useId();
  const lines: [number, number, string][] = [
    [0, 26, CODE_KEY],
    [6, 34, CODE_TEXT],
    [6, 22, CODE_TEXT],
    [12, 28, CODE_DIM],
    [6, 30, CODE_TEXT],
    [0, 10, CODE_KEY],
  ];
  return (
    <Art>
      <defs>
        <clipPath id={`${id}w`}>
          <rect x={36} y={8} width={168} height={96} rx={5} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}w)`}>
        <rect x={36} y={8} width={84} height={96} fill={EDITOR} />
        <rect x={120} y={8} width={84} height={96} fill={PAPER} />
        <rect x={36} y={8} width={168} height={13} fill={EDITOR_BAR} />
        <WindowDots x={45} y={14.5} />
        {lines.map(([indent, w, c], i) => (
          <g key={i}>
            <rect x={44} y={30 + i * 11} width={5} height={3} rx={1.5} fill={CODE_DIM} />
            <rect x={54 + indent} y={30 + i * 11} width={w} height={4} rx={2} fill={c} />
          </g>
        ))}
        {/* The text cursor, on the line being edited. */}
        <rect x={88} y={51} width={1.5} height={8} fill={PAPER} />
        <rect x={128} y={30} width={50} height={7} rx={1.5} fill={INK_LINE} />
        <rect x={128} y={43} width={64} height={4} rx={2} fill={MUTED} />
        <rect x={128} y={51} width={54} height={4} rx={2} fill={MUTED} />
        <rect x={128} y={66} width={36} height={13} rx={2} fill={FIELD} />
        <rect x={134} y={71} width={24} height={3} rx={1.5} fill={PAPER} />
      </g>
      <line x1={120} y1={21} x2={120} y2={104} stroke={EDGE} strokeWidth={1} />
      <rect x={36} y={8} width={168} height={96} rx={5} fill="none" stroke={EDGE} strokeWidth={1} />
    </Art>
  );
}
