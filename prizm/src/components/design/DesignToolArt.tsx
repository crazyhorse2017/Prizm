import { useId } from 'react';
import { Art, EDGE, GREEN, INK_LINE, ORANGE, RAINBOW, VIOLET } from '../color/ToolArt.tsx';

/*
 * Drawings for the tool tiles on /design. Like Prizm Color's (components/color/ToolArt.tsx), their
 * colors are fixed so each tool always looks the same, and every shape is outlined so it reads in
 * light and dark mode.
 */

const PAPER = '#FFFFFF';
const FIELD = '#2F55D4';
const STAMP = '#D8342C';
const MUTED = '#B9BDC6';
const TRACK = '#E3E5EA';

/** A graded sheet: the palette across the top, a bar per category, and a stamped letter. */
export function PaletteGraderArt() {
  const bars = [46, 32, 52, 40];
  return (
    <Art>
      <g transform="rotate(-4 120 56)">
        <rect x={68} y={6} width={104} height={100} rx={3} fill={PAPER} stroke={EDGE} strokeWidth={1} />
        {RAINBOW.map((c, i) => (
          <rect key={i} x={78 + i * 17.2} y={16} width={17.2} height={14} fill={c} />
        ))}
        <rect x={78} y={16} width={86} height={14} fill="none" stroke={EDGE} strokeWidth={0.75} />
        {bars.map((w, i) => (
          <g key={i}>
            <rect x={78} y={40 + i * 14} width={22} height={4} rx={2} fill={MUTED} />
            <rect x={106} y={39 + i * 14} width={58} height={6} rx={1} fill={TRACK} />
            <rect x={106} y={39 + i * 14} width={w} height={6} rx={1} fill={FIELD} />
          </g>
        ))}
      </g>
      {/* The stamp: red ink, a little crooked, half off the sheet like a real one. */}
      <g transform="rotate(-14 176 78)" opacity={0.92}>
        <circle cx={176} cy={78} r={22} fill="none" stroke={STAMP} strokeWidth={3} />
        <circle cx={176} cy={78} r={17} fill="none" stroke={STAMP} strokeWidth={1} />
        <text
          x={176}
          y={88}
          textAnchor="middle"
          fontFamily="var(--font-display)"
          fontWeight={700}
          fontSize={28}
          fill={STAMP}
        >
          A
        </text>
      </g>
    </Art>
  );
}

/** The same letters on ink and on paper, with a pass mark. */
export function ContrastCheckerArt() {
  return (
    <Art>
      <rect x={56} y={16} width={64} height={80} fill={INK_LINE} stroke={EDGE} strokeWidth={1} />
      <rect x={120} y={16} width={64} height={80} fill={PAPER} stroke={EDGE} strokeWidth={1} />
      <text x={88} y={66} textAnchor="middle" fontFamily="var(--font-display)" fontWeight={700} fontSize={30} fill={PAPER}>
        Aa
      </text>
      <text x={152} y={66} textAnchor="middle" fontFamily="var(--font-display)" fontWeight={700} fontSize={30} fill={INK_LINE}>
        Aa
      </text>
      <circle cx={184} cy={18} r={13} fill={GREEN} stroke={PAPER} strokeWidth={2.5} />
      <circle cx={184} cy={18} r={14.5} fill="none" stroke={EDGE} strokeWidth={0.75} />
      <path d="M177.5 18.5l4.5 4.5 8.5-9" fill="none" stroke={PAPER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Art>
  );
}

/** A small interface card dressed in a palette: header, heading, text and two buttons. */
export function DesignPreviewArt() {
  const id = useId();
  return (
    <Art>
      <defs>
        <clipPath id={`${id}c`}>
          <rect x={60} y={8} width={120} height={96} rx={5} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect x={60} y={8} width={120} height={96} fill={PAPER} />
        <rect x={60} y={8} width={120} height={22} fill={FIELD} />
        <rect x={70} y={16} width={6} height={6} fill={PAPER} />
        <rect x={82} y={17} width={24} height={4} rx={2} fill={PAPER} opacity={0.75} />
        <rect x={144} y={17} width={14} height={4} rx={2} fill={PAPER} opacity={0.75} />
        <rect x={162} y={17} width={10} height={4} rx={2} fill={PAPER} opacity={0.75} />
        <rect x={72} y={40} width={62} height={8} rx={1.5} fill={INK_LINE} />
        <rect x={72} y={55} width={92} height={4} rx={2} fill={MUTED} />
        <rect x={72} y={63} width={78} height={4} rx={2} fill={MUTED} />
        <rect x={72} y={80} width={44} height={14} rx={2} fill={ORANGE} />
        <rect x={80} y={85.5} width={28} height={3} rx={1.5} fill={PAPER} />
        <rect x={122} y={80.75} width={40} height={12.5} rx={2} fill="none" stroke={FIELD} strokeWidth={1.5} />
        <rect x={130} y={85.5} width={24} height={3} rx={1.5} fill={FIELD} />
      </g>
      <rect x={60} y={8} width={120} height={96} rx={5} fill="none" stroke={EDGE} strokeWidth={1} />
    </Art>
  );
}

/** A landscape photo with an adjustment slider under it. */
export function PhotoEditorArt() {
  const id = useId();
  return (
    <Art>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7DB7FF" />
          <stop offset="1" stopColor="#FFE1B0" />
        </linearGradient>
        <clipPath id={`${id}p`}>
          <rect x={56} y={6} width={128} height={74} rx={3} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}p)`}>
        <rect x={56} y={6} width={128} height={74} fill={`url(#${id}s)`} />
        <circle cx={152} cy={30} r={10} fill="#FFC53D" />
        <path d="M56 80L56 62L84 38L104 56L124 34L160 68L184 52L184 80Z" fill="#4C7F66" />
        <path d="M84 38L92 45L86 47L80 42Z" fill="#FFFFFF" opacity={0.85} />
        <path d="M124 34L133 43L126 45L118 40Z" fill="#FFFFFF" opacity={0.85} />
        <path d="M56 80L56 70L96 58L136 74L184 62L184 80Z" fill="#2F5A48" />
      </g>
      <rect x={56} y={6} width={128} height={74} rx={3} fill="none" stroke={EDGE} strokeWidth={1} />
      <line x1={66} y1={98} x2={174} y2={98} stroke={TRACK} strokeWidth={4} strokeLinecap="round" />
      <line x1={66} y1={98} x2={134} y2={98} stroke={FIELD} strokeWidth={4} strokeLinecap="round" />
      <circle cx={134} cy={98} r={7.5} fill={PAPER} stroke={FIELD} strokeWidth={2.5} />
    </Art>
  );
}

/** A gradient bar with its color stops, the middle one picked. */
export function GradientGeneratorArt() {
  const id = useId();
  const stops: [number, string][] = [
    [0, FIELD],
    [0.5, VIOLET],
    [1, ORANGE],
  ];
  return (
    <Art>
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="1">
          {stops.map(([o, c]) => (
            <stop key={o} offset={o} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <rect x={40} y={14} width={160} height={48} rx={3} fill={`url(#${id}g)`} stroke={EDGE} strokeWidth={1} />
      {stops.map(([o, c]) => {
        const x = 40 + o * 160;
        const picked = o === 0.5;
        return (
          <g key={o}>
            <path d={`M${x} 68l7 9h-14z`} fill={picked ? "var(--text)" : EDGE} />
            <rect x={x - 9} y={77} width={18} height={18} rx={2} fill={c} stroke={PAPER} strokeWidth={2.5} />
            <rect x={x - 10.5} y={75.5} width={21} height={21} rx={3} fill="none" stroke={picked ? "var(--text)" : EDGE} strokeWidth={picked ? 2 : 1} />
          </g>
        );
      })}
    </Art>
  );
}


/** Swatch files leaving for other apps: two sheets behind a swatch card, and a download mark. */
export function PaletteExportArt() {
  const fold = 'M150 8h-56v96h76V28z';
  return (
    <Art>
      <rect x={74} y={14} width={76} height={92} fill={TRACK} stroke={EDGE} strokeWidth={1} transform="rotate(-10 112 60)" />
      <rect x={82} y={10} width={76} height={92} fill={PAPER} stroke={EDGE} strokeWidth={1} transform="rotate(-4 120 56)" />
      <path d={fold} fill={PAPER} stroke={EDGE} strokeWidth={1} />
      <path d="M150 8v20h20" fill={TRACK} stroke={EDGE} strokeWidth={1} strokeLinejoin="round" />
      {[...RAINBOW, VIOLET].map((c, i) => (
        <rect key={i} x={104 + (i % 2) * 28} y={34 + Math.floor(i / 2) * 20} width={24} height={16} fill={c} stroke={EDGE} strokeWidth={0.75} />
      ))}
      <circle cx={174} cy={90} r={15} fill={FIELD} stroke={PAPER} strokeWidth={2.5} />
      <circle cx={174} cy={90} r={16.5} fill="none" stroke={EDGE} strokeWidth={0.75} />
      <path d="M174 82v14M168 90.5l6 6 6-6" fill="none" stroke={PAPER} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Art>
  );
}

/** A stylesheet of color tokens, each line with its swatch, beside the button it styles. */
export function StylesheetStudioArt() {
  const tokens = [RAINBOW[0], RAINBOW[2], RAINBOW[4], VIOLET];
  return (
    <Art>
      <rect x={56} y={10} width={92} height={92} fill={PAPER} stroke={EDGE} strokeWidth={1} />
      <rect x={64} y={18} width={34} height={4} rx={2} fill={MUTED} />
      {tokens.map((c, i) => (
        <g key={i}>
          <rect x={64} y={32 + i * 16} width={10} height={10} fill={c} stroke={EDGE} strokeWidth={0.75} />
          <rect x={80} y={35 + i * 16} width={28 + (i % 2) * 12} height={4} rx={2} fill={MUTED} />
          <rect x={114 + (i % 2) * 12} y={35 + i * 16} width={22 - (i % 2) * 12} height={4} rx={2} fill={TRACK} />
        </g>
      ))}
      <rect x={140} y={64} width={50} height={20} rx={3} fill={FIELD} stroke={EDGE} strokeWidth={1} />
      <rect x={152} y={72} width={26} height={4} rx={2} fill={PAPER} />
      <rect x={140} y={30} width={50} height={26} fill={TRACK} stroke={EDGE} strokeWidth={1} />
      <rect x={146} y={37} width={30} height={4} rx={2} fill={INK_LINE} />
      <rect x={146} y={45} width={20} height={3} rx={1.5} fill={MUTED} />
    </Art>
  );
}
