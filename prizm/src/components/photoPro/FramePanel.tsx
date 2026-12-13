import { Trash2 } from 'lucide-react';
import type { FrameBorder, FrameFormat, ProEdits, TextFont, TextLayer } from '../../utils/photoPro/edits.ts';
import { FRAME_BORDERS, FRAME_FORMATS, MAX_TEXTS, TEXT_FONTS, newId } from '../../utils/photoPro/edits.ts';
import { FONT_LABELS } from '../../utils/photoPro/frame.ts';
import { ProSegments, ProSlider } from './ProControls.tsx';
import { ToggleSwitch } from '../ui/ToggleSwitch.tsx';
import type { ApplyEdit } from './DevelopPanel.tsx';

const BORDER_LABELS: Record<FrameBorder, string> = { none: 'None', white: 'White', black: 'Black', color: 'Color', instant: 'Instant', strip: 'Film strip' };
const FORMAT_LABELS: Record<FrameFormat, string> = { fit: 'Fit', '1:1': '1:1', '4:5': '4:5 post', '9:16': '9:16 story', '3:2': '3:2' };
const SWATCHES = ['#F4F1EA', '#FFFFFF', '#111111', '#C8B89A', '#2F3B4C', '#8E3B2E'];
const TEXT_COLORS = ['#FFFFFF', '#111111', '#F4F1EA', '#FF8A2A'];


function Swatches({ label, colors, value, onPick }: { label: string; colors: string[]; value: string; onPick: (hex: string) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {colors.map((hex) => (
        <button
          key={hex}
          type="button"
          role="radio"
          aria-checked={value.toUpperCase() === hex.toUpperCase()}
          aria-label={hex}
          title={hex}
          onClick={() => onPick(hex)}
          className={`w-8 h-8 border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            value.toUpperCase() === hex.toUpperCase() ? 'border-[var(--text)] border-2' : 'border-[var(--border)]'
          }`}
          style={{ backgroundColor: hex }}
        />
      ))}
    </div>
  );
}

/** Frame: a border or card around the photo, a date stamp and text, all part of the export. */
export function FramePanel({ edits, apply, once, activeColor }: { edits: ProEdits; apply: ApplyEdit; once: (key: string) => string; activeColor: string }) {
  const f = edits.frame;
  const setText = (id: string, label: string, key: string, fn: (t: TextLayer) => void) =>
    apply(label, `frame.text.${id}.${key}`, (e) => {
      const t = e.frame.texts.find((x) => x.id === id);
      if (t) fn(t);
    });
  const sub = 'pt-2 text-xs text-[var(--text-secondary)]';
  return (
    <div className="p-4 space-y-3">
      <h2 className="text-sm font-medium text-[var(--text)]">Border</h2>
      <ProSegments label="Border" value={f.border} options={FRAME_BORDERS.map((id) => ({ id, label: BORDER_LABELS[id] }))} onChange={(v) => apply('Border', once('frame.border'), (e) => (e.frame.border = v))} />
      {f.border !== 'none' ? (
        <ProSlider label="Width" value={f.width} min={0} max={20} defaultValue={5} onChange={(v) => apply('Border width', 'frame.width', (e) => (e.frame.width = v))} />
      ) : null}
      {f.border === 'color' ? (
        <Swatches label="Border color" colors={[...SWATCHES, activeColor]} value={f.color} onPick={(hex) => apply('Border color', once('frame.color'), (e) => (e.frame.color = hex))} />
      ) : null}
      <p className={sub}>Format</p>
      <ProSegments label="Format" value={f.format} options={FRAME_FORMATS.map((id) => ({ id, label: FORMAT_LABELS[id] }))} onChange={(v) => apply('Format', once('frame.format'), (e) => (e.frame.format = v))} />
      <ToggleSwitch
        size="sm"
        checked={f.date}
        label="Date stamp, like a film camera's"
        onChange={() => apply('Date stamp', once('frame.date'), (e) => (e.frame.date = !e.frame.date))}
      />

      <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
        <h2 className="text-sm font-medium text-[var(--text)]">Text</h2>
        <button
          type="button"
          disabled={f.texts.length >= MAX_TEXTS}
          onClick={() =>
            apply('Add text', once('frame.addText'), (e) => {
              e.frame.texts.push({ id: newId('text'), text: 'Your text', font: 'display', size: 8, color: '#FFFFFF', x: 0.5, y: 0.5 });
            })
          }
          className="min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40"
        >
          Add text
        </button>
      </div>
      {f.texts.length ? <p className="text-xs text-[var(--text-secondary)]">Drag the square handles on the photo to move text.</p> : null}
      {f.texts.map((t, i) => (
        <div key={t.id} className="space-y-2 border-t border-[var(--border)] pt-3">
          <div className="flex items-start gap-2">
            <label className="flex-1 min-w-0">
              <span className="block text-xs text-[var(--text-secondary)] pb-1">Text {i + 1}</span>
              <textarea
                value={t.text}
                rows={2}
                maxLength={200}
                onChange={(ev) => {
                  const v = ev.target.value;
                  setText(t.id, 'Edit text', 'text', (x) => (x.text = v));
                }}
                className="w-full px-2 py-1.5 text-sm bg-[var(--background)] border border-[var(--border)] text-[var(--text)] resize-y focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              />
            </label>
            <button
              type="button"
              aria-label={`Delete text ${i + 1}`}
              title="Delete text"
              onClick={() => apply('Delete text', once('frame.delText'), (e) => (e.frame.texts = e.frame.texts.filter((x) => x.id !== t.id)))}
              className="mt-5 w-8 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
          <ProSegments label={`Text ${i + 1} font`} value={t.font} options={TEXT_FONTS.map((id: TextFont) => ({ id, label: FONT_LABELS[id] }))} onChange={(v) => setText(t.id, 'Text font', `font.${Date.now()}`, (x) => (x.font = v))} />
          <ProSlider label="Size" value={t.size} min={2} max={20} defaultValue={8} onChange={(v) => setText(t.id, 'Text size', 'size', (x) => (x.size = v))} />
          <Swatches label={`Text ${i + 1} color`} colors={[...TEXT_COLORS, activeColor]} value={t.color} onPick={(hex) => setText(t.id, 'Text color', `color.${Date.now()}`, (x) => (x.color = hex))} />
        </div>
      ))}
    </div>
  );
}
