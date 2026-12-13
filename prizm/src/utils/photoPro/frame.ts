import type { FrameState, TextFont } from './edits.ts';

/** Frame and text: where the photo sits on its card, and how the card is drawn for export. */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FrameLayout {
  /** The whole card, in pixels. */
  canvas: { w: number; h: number };
  /** Where the photo goes on it. */
  photo: Box;
  background: string;
}

const FORMAT_ASPECT: Record<FrameState['format'], number> = { fit: 0, '1:1': 1, '4:5': 4 / 5, '9:16': 9 / 16, '3:2': 3 / 2 };

export const FONT_STACKS: Record<TextFont, string> = {
  display: '"Radio Canada Big", "Radio Canada", system-ui, sans-serif',
  body: '"Radio Canada", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
};

export const FONT_LABELS: Record<TextFont, string> = { display: 'Display', body: 'Plain', serif: 'Serif', mono: 'Typewriter' };

export function frameBackground(f: FrameState): string {
  switch (f.border) {
    case 'white':
      return '#FFFFFF';
    case 'black':
    case 'strip':
      return '#111111';
    case 'instant':
      return '#F7F5EF';
    case 'color':
      return f.color;
    default:
      return '#000000';
  }
}

/** True when the frame changes the picture at all. */
export function frameActive(f: FrameState): boolean {
  return f.border !== 'none' || f.format !== 'fit' || f.date || f.texts.some((t) => t.text.trim());
}

/** Lays the photo (w × h pixels) out on its card. */
export function frameLayout(photo: { w: number; h: number }, f: FrameState): FrameLayout {
  const background = frameBackground(f);
  const b = f.border === 'none' ? 0 : (Math.max(photo.w, photo.h) * f.width) / 100;
  let [top, right, bottom, left] = [b, b, b, b];
  if (f.border === 'instant') bottom = b * 3.5;
  if (f.border === 'strip') {
    top = bottom = Math.max(b, Math.max(photo.w, photo.h) * 0.04) * 1.6;
    left = right = b * 0.4;
  }
  let w = photo.w + left + right;
  let h = photo.h + top + bottom;
  const aspect = FORMAT_ASPECT[f.format];
  if (aspect) {
    if (w / h < aspect) w = h * aspect;
    else h = w / aspect;
  }
  w = Math.round(w);
  h = Math.round(h);
  // Centre the photo in the room left inside the margins.
  const x = left + (w - left - right - photo.w) / 2;
  const y = top + (h - top - bottom - photo.h) / 2;
  return { canvas: { w, h }, photo: { x: Math.round(x), y: Math.round(y), w: photo.w, h: photo.h }, background };
}

/** Today as a film camera's date back prints it: '26 12 13. */
export function dateStamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `'${p(d.getFullYear() % 100)} ${p(d.getMonth() + 1)} ${p(d.getDate())}`;
}

/** Draws the finished card: background, photo, film strip holes, date stamp and text. */
export function drawFrame(ctx: CanvasRenderingContext2D, photo: CanvasImageSource | null, layout: FrameLayout, f: FrameState): void {
  const { canvas: c, photo: p } = layout;
  ctx.clearRect(0, 0, c.w, c.h);
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, c.w, c.h);
  // No photo: leave its place clear, for an on-screen overlay drawn above the live photo.
  if (photo) ctx.drawImage(photo, p.x, p.y, p.w, p.h);
  else ctx.clearRect(p.x, p.y, p.w, p.h);
  if (f.border === 'strip') {
    const hole = Math.max(4, p.y * 0.32);
    ctx.fillStyle = '#E9E4D8';
    for (let x = hole; x < c.w - hole; x += hole * 2.2) {
      ctx.fillRect(x, (p.y - hole) / 2, hole, hole * 0.8);
      ctx.fillRect(x, p.y + p.h + (c.h - p.y - p.h - hole) / 2, hole, hole * 0.8);
    }
  }
  const short = Math.min(c.w, c.h);
  if (f.date) {
    const size = Math.max(10, short * 0.035);
    ctx.font = `600 ${size}px ${FONT_STACKS.mono}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(255, 110, 20, 0.8)';
    ctx.shadowBlur = size * 0.4;
    ctx.fillStyle = '#FF8A2A';
    ctx.fillText(dateStamp(), p.x + p.w - size, p.y + p.h - size * 0.8);
    ctx.shadowBlur = 0;
  }
  for (const t of f.texts) {
    if (!t.text.trim()) continue;
    const size = (short * t.size) / 100;
    ctx.font = `600 ${size}px ${FONT_STACKS[t.font]}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.color;
    const lines = t.text.split('\n');
    lines.forEach((line, i) => ctx.fillText(line, t.x * c.w, t.y * c.h + (i - (lines.length - 1) / 2) * size * 1.15));
  }
}
