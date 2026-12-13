import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Handle, Rect, Size } from '../../utils/photoPro/crop.ts';
import { dragRect } from '../../utils/photoPro/crop.ts';

const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const POS: Record<string, string> = {
  nw: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  n: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
  ne: 'right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  e: 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
  se: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize',
  s: 'left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-ns-resize',
  sw: 'left-0 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize',
  w: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
};

/** The crop rectangle over the uncropped frame: drag inside to move, drag an edge or corner to resize. */
export function CropOverlay({
  rect,
  aspect,
  size,
  onChange,
}: {
  rect: Rect;
  aspect: number;
  size: Size;
  onChange: (r: Rect) => void;
}) {
  const box = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ handle: Handle; x: number; y: number; start: Rect } | null>(null);

  const start = (handle: Handle) => (e: ReactPointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { handle, x: e.clientX, y: e.clientY, start: rect };
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    const b = box.current?.getBoundingClientRect();
    if (!d || !b) return;
    onChange(dragRect(d.start, d.handle, (e.clientX - d.x) / b.width, (e.clientY - d.y) / b.height, aspect, size));
  };
  const end = () => (drag.current = null);

  const nudge = (handle: Handle, dx: number, dy: number) => onChange(dragRect(rect, handle, dx, dy, aspect, size));

  return (
    <div ref={box} className="absolute inset-0">
      <div
        role="group"
        aria-label="Crop area. Arrow keys move it; with Shift they resize it."
        tabIndex={0}
        className="absolute border border-[var(--pro-crop)] cursor-move touch-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        style={{
          left: `${rect.x * 100}%`,
          top: `${rect.y * 100}%`,
          width: `${rect.w * 100}%`,
          height: `${rect.h * 100}%`,
          boxShadow: '0 0 0 9999px var(--pro-crop-shade)',
        }}
        onPointerDown={start('move')}
        onPointerMove={move}
        onPointerUp={end}
        onKeyDown={(e) => {
          const step = e.altKey ? 0.002 : 0.01;
          const dir: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
          const v = dir[e.key];
          if (!v) return;
          e.preventDefault();
          e.stopPropagation();
          nudge(e.shiftKey ? 'se' : 'move', v[0], v[1]);
        }}
      >
        {/* Rule-of-thirds guides. */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {[1, 2].map((i) => (
            <span key={`v${i}`} className="absolute top-0 bottom-0 w-px bg-[var(--pro-crop-guide)]" style={{ left: `${(i * 100) / 3}%` }} />
          ))}
          {[1, 2].map((i) => (
            <span key={`h${i}`} className="absolute left-0 right-0 h-px bg-[var(--pro-crop-guide)]" style={{ top: `${(i * 100) / 3}%` }} />
          ))}
        </div>
        {HANDLES.map((h) => (
          <span
            key={h}
            aria-hidden="true"
            className={`absolute w-3 h-3 bg-[var(--pro-crop)] touch-none before:absolute before:-inset-3 before:content-[''] ${POS[h]}`}
            onPointerDown={start(h)}
            onPointerMove={move}
            onPointerUp={end}
          />
        ))}
      </div>
    </div>
  );
}
