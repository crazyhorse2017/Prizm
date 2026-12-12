import { useEffect, useRef } from 'react';

/*
 * Prizm AI's mascot (direction A, decided 2026-12-12): a prism splitting a beam into a spectrum.
 * At rest the spectrum is short and narrow. While the AI works it replaces the typing dots: it fans
 * out in 200 ms on the ease-out curve, breathes on a 1.2 s sine, and settles back in 150 ms.
 * With reduced motion the spectrum holds still and only its opacity pulses (CSS, index.css).
 */

const REST = 0.22;
const FAN_MS = 200;
const SETTLE_MS = 150;
const BREATH_MS = 1200;
// Where the rays leave the prism, and each ray's share of the full 24° fan (red bends least, violet most).
const EXIT = { x: 30, y: 23 };
const RAYS = [
  { k: -1, color: 'var(--color-spectrum-1)' },
  { k: -0.6, color: 'var(--color-spectrum-2)' },
  { k: -0.2, color: 'var(--color-spectrum-3)' },
  { k: 0.2, color: 'var(--color-spectrum-4)' },
  { k: 0.6, color: 'var(--color-spectrum-5)' },
  { k: 1, color: 'var(--color-spectrum-6)' },
];

/** Close to cubic-bezier(0.32, 0.72, 0, 1): fast start, long gentle landing. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

export function PrismMark({ busy = false, size = 28, className = '' }: { busy?: boolean; size?: number; className?: string }) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const spreadRef = useRef(REST);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      spreadRef.current = REST;
      svg.style.setProperty('--prizm-spread', String(REST));
      return;
    }
    const from = spreadRef.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      let spread: number;
      if (busy) {
        // Fan out from wherever it is, then breathe between 0.78 and 1 on a cosine (no seam at the turn).
        spread =
          elapsed < FAN_MS
            ? from + (1 - from) * easeOut(elapsed / FAN_MS)
            : 0.89 + 0.11 * Math.cos(((elapsed - FAN_MS) / BREATH_MS) * Math.PI * 2);
      } else {
        spread = from + (REST - from) * easeOut(Math.min(1, elapsed / SETTLE_MS));
      }
      spreadRef.current = spread;
      svg.style.setProperty('--prizm-spread', spread.toFixed(4));
      if (busy || elapsed < SETTLE_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [busy]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      aria-hidden="true"
      data-busy={busy ? 'true' : 'false'}
      className={`prizm-prism shrink-0 ${className}`}
      style={{ ['--prizm-spread' as string]: String(REST) }}
    >
      <line x1="2" y1="27" x2="17.5" y2="24" stroke="var(--text)" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" />
      <g className="prizm-prism__rays">
        {RAYS.map((ray) => (
          <line
            key={ray.k}
            x1={EXIT.x}
            y1={EXIT.y}
            x2={EXIT.x + 16}
            y2={EXIT.y}
            stroke={ray.color}
            strokeWidth="2"
            strokeLinecap="round"
            style={{
              transformBox: 'view-box',
              transformOrigin: `${EXIT.x}px ${EXIT.y}px`,
              transform: `rotate(calc(var(--prizm-spread) * ${ray.k * 24}deg))`,
            }}
          />
        ))}
      </g>
      <path d="M24 9 37 35H11Z" fill="var(--text)" fillOpacity="0.07" stroke="var(--text)" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
