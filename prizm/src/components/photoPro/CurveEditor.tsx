import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { CurveChannel, CurvePoint } from '../../utils/photoPro/edits.ts';
import { addCurvePoint, removeCurvePoint, sampleCurve } from '../../utils/photoPro/curves.ts';
import { ProSegments } from './ProControls.tsx';

const SIZE = 240;
const CHANNEL_STROKE: Record<CurveChannel, string> = {
  rgb: 'var(--text)',
  r: 'var(--pro-red)',
  g: 'var(--pro-green)',
  b: 'var(--pro-blue)',
};

/** Tone curve: click to add a point, drag to move it, double-click (or Delete) to remove it. */
export function CurveEditor({
  curves,
  onChange,
}: {
  curves: Record<CurveChannel, CurvePoint[]>;
  onChange: (channel: CurveChannel, points: CurvePoint[]) => void;
}) {
  const [channel, setChannel] = useState<CurveChannel>('rgb');
  const [active, setActive] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef<number | null>(null);
  const points = curves[channel];

  const toPoint = (e: { clientX: number; clientY: number }): CurvePoint => {
    const r = (svgRef.current as SVGSVGElement).getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height)),
    };
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const p = toPoint(e);
    let idx = points.findIndex((q) => Math.abs(q.x - p.x) < 0.04 && Math.abs(q.y - p.y) < 0.08);
    let next = points;
    if (idx < 0) {
      next = addCurvePoint(points, p);
      idx = next.findIndex((q) => Math.abs(q.x - p.x) < 1e-6);
      onChange(channel, next);
    }
    dragging.current = idx;
    setActive(idx);
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const idx = dragging.current;
    if (idx === null || idx < 0) return;
    const p = toPoint(e);
    const next = points.map((q) => ({ ...q }));
    const isEnd = idx === 0 || idx === next.length - 1;
    const lo = idx > 0 ? next[idx - 1].x + 0.01 : 0;
    const hi = idx < next.length - 1 ? next[idx + 1].x - 0.01 : 1;
    next[idx] = { x: isEnd ? next[idx].x : Math.min(hi, Math.max(lo, p.x)), y: p.y };
    onChange(channel, next);
  };

  const remove = (idx: number) => {
    const next = removeCurvePoint(points, idx);
    if (next !== points) {
      onChange(channel, next);
      setActive(null);
    }
  };

  const samples = sampleCurve(points, 97);
  const path = Array.from(samples, (y, i) => `${i ? 'L' : 'M'}${((i / 96) * SIZE).toFixed(1)},${((1 - y) * SIZE).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-2">
      <ProSegments
        label="Curve channel"
        value={channel}
        options={[
          { id: 'rgb', label: 'RGB' },
          { id: 'r', label: 'Red' },
          { id: 'g', label: 'Green' },
          { id: 'b', label: 'Blue' },
        ]}
        onChange={(c) => {
          setChannel(c);
          setActive(null);
        }}
      />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="application"
        aria-label={`${channel.toUpperCase()} tone curve, ${points.length} points. Click to add a point, Delete removes the selected one.`}
        tabIndex={0}
        className="w-full aspect-square bg-[var(--background)] border border-[var(--border)] touch-none cursor-crosshair focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (dragging.current = null)}
        onDoubleClick={() => active !== null && remove(active)}
        onKeyDown={(e) => {
          if ((e.key === 'Delete' || e.key === 'Backspace') && active !== null) {
            e.preventDefault();
            remove(active);
          }
        }}
      >
        {[0.25, 0.5, 0.75].map((t) => (
          <g key={t} stroke="var(--border)" strokeWidth="1">
            <line x1={t * SIZE} y1="0" x2={t * SIZE} y2={SIZE} />
            <line x1="0" y1={t * SIZE} x2={SIZE} y2={t * SIZE} />
          </g>
        ))}
        <line x1="0" y1={SIZE} x2={SIZE} y2="0" stroke="var(--border)" strokeDasharray="3 4" />
        <path d={path} fill="none" stroke={CHANNEL_STROKE[channel]} strokeWidth="2" />
        {points.map((p, i) => (
          <rect
            key={i}
            x={p.x * SIZE - 5}
            y={(1 - p.y) * SIZE - 5}
            width="10"
            height="10"
            fill={i === active ? CHANNEL_STROKE[channel] : 'var(--background)'}
            stroke={CHANNEL_STROKE[channel]}
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}
