import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { BrushStroke, Mask } from '../../utils/photoPro/edits.ts';
import type { Rect, Size } from '../../utils/photoPro/crop.ts';
import type { BrushSettings } from './MasksPanel.tsx';

type Change = (label: string, key: string, fn: (m: Mask) => void) => void;

/**
 * On-photo controls for the selected mask: the two ends of a linear gradient, the centre and radii of a radial
 * one, or a brush to paint with. Mask positions are fractions of the turned frame; `view` is the part of the
 * frame on screen (the crop).
 */
export function MaskOverlay({ mask, view, turned, brush, onChange }: { mask: Mask; view: Rect; turned: Size; brush: BrushSettings; onChange: Change }) {
  const box = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ handle: string; base: Mask } | null>(null);
  const stroke = useRef<{ base: BrushStroke[]; s: BrushStroke; key: string } | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  const toFrame = (e: ReactPointerEvent): { x: number; y: number; ox: number; oy: number } => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0, ox: 0, oy: 0 };
    const ox = (e.clientX - r.left) / r.width;
    const oy = (e.clientY - r.top) / r.height;
    return { x: view.x + ox * view.w, y: view.y + oy * view.h, ox: e.clientX - r.left, oy: e.clientY - r.top };
  };
  // Frame fraction -> % of the overlay box.
  const vx = (x: number) => ((x - view.x) / view.w) * 100;
  const vy = (y: number) => ((y - view.y) / view.h) * 100;

  const startHandle = (handle: string) => (e: ReactPointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { handle, base: JSON.parse(JSON.stringify(mask)) };
  };
  const moveHandle = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = toFrame(e);
    const b = d.base;
    if (d.handle === 'a') onChange('Move mask', 'geo', (m) => ((m.x1 = p.x), (m.y1 = p.y)));
    else if (d.handle === 'b') onChange('Move mask', 'geo', (m) => ((m.x2 = p.x), (m.y2 = p.y)));
    else if (d.handle === 'c') onChange('Move mask', 'geo', (m) => ((m.x1 = p.x), (m.y1 = p.y)));
    else if (d.handle === 'mid') {
      const dx = p.x - (b.x1 + b.x2) / 2;
      const dy = p.y - (b.y1 + b.y2) / 2;
      onChange('Move mask', 'geo', (m) => ((m.x1 = b.x1 + dx), (m.y1 = b.y1 + dy), (m.x2 = b.x2 + dx), (m.y2 = b.y2 + dy)));
    } else {
      // Radial radii, measured along the ellipse's own (rotated) axes, in frame pixels.
      const a = (b.angle * Math.PI) / 180;
      const px = (p.x - b.x1) * turned.w;
      const py = (p.y - b.y1) * turned.h;
      const along = d.handle === 'rx' ? px * Math.cos(a) + py * Math.sin(a) : -px * Math.sin(a) + py * Math.cos(a);
      const r = Math.max(4, Math.abs(along));
      if (d.handle === 'rx') onChange('Resize mask', 'geo', (m) => (m.x2 = r / turned.w));
      else onChange('Resize mask', 'geo', (m) => (m.y2 = r / turned.h));
    }
  };
  const endHandle = () => (drag.current = null);

  // Brush painting: each stroke is one history step that grows while the pointer moves.
  const paintDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mask.type !== 'brush' || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = toFrame(e);
    const s: BrushStroke = { erase: brush.mode === 'erase', size: brush.size / 100, feather: brush.feather, flow: brush.flow, points: [p.x, p.y] };
    const base = mask.strokes;
    const key = `stroke.${Date.now()}`;
    stroke.current = { base, s, key };
    onChange(brush.mode === 'erase' ? 'Erase brush' : 'Brush', key, (m) => (m.strokes = [...base, s]));
  };
  const paintMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = toFrame(e);
    setCursor({ x: p.ox, y: p.oy });
    const st = stroke.current;
    if (!st) return;
    const pts = st.s.points;
    const lx = pts[pts.length - 2];
    const ly = pts[pts.length - 1];
    // Skip moves smaller than a tenth of the brush, so strokes stay light.
    if (Math.hypot((p.x - lx) * turned.w, (p.y - ly) * turned.h) < (st.s.size * Math.max(turned.w, turned.h)) / 10) return;
    st.s = { ...st.s, points: [...pts, p.x, p.y] };
    const s = st.s;
    onChange(s.erase ? 'Erase brush' : 'Brush', st.key, (m) => (m.strokes = [...st.base, s]));
  };
  const paintUp = () => (stroke.current = null);

  const handle = 'absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 bg-[var(--pro-crop)] border-2 border-[var(--pro-tag-bg)] cursor-move touch-none';

  if (mask.type === 'brush') {
    const rect = box.current?.getBoundingClientRect();
    const radius = rect ? ((brush.size / 100) * Math.max(turned.w, turned.h) * rect.width) / (view.w * turned.w) : 0;
    return (
      <div
        ref={box}
        className="absolute inset-0 cursor-none touch-none"
        onPointerDown={paintDown}
        onPointerMove={paintMove}
        onPointerUp={paintUp}
        onPointerCancel={paintUp}
        onPointerLeave={() => setCursor(null)}
      >
        {cursor ? (
          <span
            className="pointer-events-none absolute border border-[var(--pro-crop)] mix-blend-difference"
            style={{ left: cursor.x - radius, top: cursor.y - radius, width: radius * 2, height: radius * 2, borderRadius: '50%' }}
            aria-hidden="true"
          />
        ) : null}
      </div>
    );
  }

  if (mask.type === 'linear') {
    const ax = vx(mask.x1);
    const ay = vy(mask.y1);
    const bx = vx(mask.x2);
    const by = vy(mask.y2);
    return (
      <div ref={box} className="absolute inset-0 pointer-events-none">
        <svg className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
          <line x1={`${ax}%`} y1={`${ay}%`} x2={`${bx}%`} y2={`${by}%`} stroke="var(--pro-crop)" strokeWidth="1.5" strokeDasharray="5 4" />
        </svg>
        {(
          [
            ['a', ax, ay, 'Full strength end'],
            ['b', bx, by, 'Fade-out end'],
            ['mid', (ax + bx) / 2, (ay + by) / 2, 'Move the gradient'],
          ] as const
        ).map(([id, x, y, label]) => (
          <span
            key={id}
            aria-hidden="true"
            title={label}
            className={`${handle} pointer-events-auto ${id === 'mid' ? 'w-2.5 h-2.5' : ''}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            onPointerDown={startHandle(id)}
            onPointerMove={moveHandle}
            onPointerUp={endHandle}
          />
        ))}
      </div>
    );
  }

  if (mask.type === 'radial') {
    const a = (mask.angle * Math.PI) / 180;
    const rxPx = mask.x2 * turned.w;
    const ryPx = mask.y2 * turned.h;
    // Handle positions in frame fractions.
    const hx = { x: mask.x1 + (Math.cos(a) * rxPx) / turned.w, y: mask.y1 + (Math.sin(a) * rxPx) / turned.h };
    const hy = { x: mask.x1 + (-Math.sin(a) * ryPx) / turned.w, y: mask.y1 - (Math.cos(a) * ryPx) / turned.h };
    const rect = box.current?.getBoundingClientRect();
    const k = rect ? rect.width / (view.w * turned.w) : 0;
    const cx = vx(mask.x1);
    const cy = vy(mask.y1);
    return (
      <div ref={box} className="absolute inset-0 pointer-events-none">
        {rect ? (
          <svg className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
            <ellipse
              cx={(cx / 100) * rect.width}
              cy={(cy / 100) * rect.height}
              rx={rxPx * k}
              ry={ryPx * k}
              transform={`rotate(${mask.angle} ${(cx / 100) * rect.width} ${(cy / 100) * rect.height})`}
              fill="none"
              stroke="var(--pro-crop)"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
          </svg>
        ) : null}
        {(
          [
            ['c', cx, cy, 'Move the radial gradient'],
            ['rx', vx(hx.x), vy(hx.y), 'Width'],
            ['ry', vx(hy.x), vy(hy.y), 'Height'],
          ] as const
        ).map(([id, x, y, label]) => (
          <span
            key={id}
            aria-hidden="true"
            title={label}
            className={`${handle} pointer-events-auto`}
            style={{ left: `${x}%`, top: `${y}%` }}
            onPointerDown={startHandle(id)}
            onPointerMove={moveHandle}
            onPointerUp={endHandle}
          />
        ))}
      </div>
    );
  }

  return null;
}
