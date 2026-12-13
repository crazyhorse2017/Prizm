import { Eye, EyeOff, Pipette, Trash2 } from 'lucide-react';
import type { Mask, MaskAdjustKey, MaskType, ProEdits } from '../../utils/photoPro/edits.ts';
import { MASK_ADJUST_KEYS, MAX_BRUSH_MASKS, MAX_MASKS } from '../../utils/photoPro/edits.ts';
import { ProSegments, ProSlider } from './ProControls.tsx';
import type { ApplyEdit } from './DevelopPanel.tsx';

export interface BrushSettings {
  mode: 'paint' | 'erase';
  /** Radius, % of the photo's long side. */
  size: number;
  feather: number;
  flow: number;
}

export const MASK_TYPE_LABELS: Record<MaskType, string> = {
  brush: 'Brush',
  linear: 'Linear gradient',
  radial: 'Radial gradient',
  luminance: 'Luminance range',
  color: 'Color range',
};
const ADD_ORDER: { type: MaskType; label: string; key?: string }[] = [
  { type: 'brush', label: 'Brush', key: 'K' },
  { type: 'linear', label: 'Linear', key: 'M' },
  { type: 'radial', label: 'Radial', key: 'Shift+M' },
  { type: 'luminance', label: 'Luminance' },
  { type: 'color', label: 'Color' },
];
const ADJUST_LABELS: Record<MaskAdjustKey, string> = {
  exposure: 'Exposure',
  contrast: 'Contrast',
  highlights: 'Highlights',
  shadows: 'Shadows',
  whites: 'Whites',
  blacks: 'Blacks',
  temp: 'Temp',
  tint: 'Tint',
  hue: 'Hue',
  saturation: 'Saturation',
  texture: 'Texture',
  clarity: 'Clarity',
  dehaze: 'Dehaze',
  sharpness: 'Sharpness',
  noise: 'Noise',
  blur: 'Blur',
};
const TRACKS: Partial<Record<MaskAdjustKey, string>> = { temp: 'var(--pro-temp-track)', tint: 'var(--pro-tint-track)' };
const signed = (v: number) => (v > 0 ? `+${v}` : String(v));

export function canAddMask(masks: Mask[], type: MaskType): boolean {
  if (masks.length >= MAX_MASKS) return false;
  return type !== 'brush' || masks.filter((m) => m.type === 'brush').length < MAX_BRUSH_MASKS;
}

/** Masks: local adjustments, each limited to part of the photo. */
export function MasksPanel({
  edits,
  apply,
  once,
  selectedId,
  onSelect,
  onAdd,
  overlay,
  setOverlay,
  brush,
  setBrush,
  pickingColor,
  setPickingColor,
}: {
  edits: ProEdits;
  apply: ApplyEdit;
  once: (key: string) => string;
  selectedId: string;
  onSelect: (id: string) => void;
  onAdd: (type: MaskType) => void;
  overlay: boolean;
  setOverlay: (v: boolean) => void;
  brush: BrushSettings;
  setBrush: (b: BrushSettings) => void;
  pickingColor: boolean;
  setPickingColor: (v: boolean) => void;
}) {
  const masks = edits.masks;
  const index = masks.findIndex((m) => m.id === selectedId);
  const mask = index >= 0 ? masks[index] : null;
  const change = (label: string, key: string, fn: (m: Mask) => void) =>
    apply(label, `mask.${selectedId}.${key}`, (e) => {
      const m = e.masks.find((x) => x.id === selectedId);
      if (m) fn(m);
    });
  const btn = 'min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="p-4 space-y-4">
      <div>
        <h2 className="text-sm font-medium text-[var(--text)]">Add a mask</h2>
        <div className="mt-2 flex flex-wrap gap-1">
          {ADD_ORDER.map((a) => (
            <button
              key={a.type}
              type="button"
              className={btn}
              disabled={!canAddMask(masks, a.type)}
              onClick={() => onAdd(a.type)}
              title={a.key ? `${MASK_TYPE_LABELS[a.type]} (${a.key})` : MASK_TYPE_LABELS[a.type]}
            >
              {a.label}
            </button>
          ))}
        </div>
        {masks.length >= MAX_MASKS ? <p className="mt-1 text-xs text-[var(--text-secondary)]">A photo can have {MAX_MASKS} masks.</p> : null}
      </div>

      {masks.length ? (
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--text)]">Masks</h2>
            <button
              type="button"
              aria-pressed={overlay}
              onClick={() => setOverlay(!overlay)}
              className="inline-flex items-center gap-1.5 min-h-8 px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              title="Show the selected mask in red (O)"
            >
              {overlay ? <Eye size={14} /> : <EyeOff size={14} />} Overlay
            </button>
          </div>
          <ul className="mt-1 space-y-0.5">
            {masks.map((m) => (
              <li key={m.id} className="flex items-center">
                <button
                  type="button"
                  aria-current={m.id === selectedId ? 'true' : undefined}
                  onClick={() => onSelect(m.id)}
                  className={`flex-1 text-left px-2 py-1.5 text-sm cursor-pointer ${
                    m.id === selectedId ? 'bg-[var(--panel)] text-[var(--text)]' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  {m.name}
                  <span className="ml-2 text-xs text-[var(--text-secondary)]">{MASK_TYPE_LABELS[m.type]}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${m.name}`}
                  title={`Delete ${m.name}`}
                  onClick={() =>
                    apply(`Delete ${m.name}`, once('mask.delete'), (e) => {
                      e.masks = e.masks.filter((x) => x.id !== m.id);
                    })
                  }
                  className="w-8 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-secondary)]">
          A mask limits adjustments to part of the photo: brush it on, fade it across with a gradient, or pick a brightness or color range.
        </p>
      )}

      {mask ? (
        <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--text)]">{mask.name}</h2>
            <button
              type="button"
              aria-pressed={mask.invert}
              className={`${btn} ${mask.invert ? 'bg-[var(--text)] text-[var(--background)]' : ''}`}
              onClick={() => change('Invert mask', once('invert'), (m) => (m.invert = !m.invert))}
            >
              Invert
            </button>
          </div>
          <ProSlider label="Amount" value={mask.amount} min={0} max={100} defaultValue={100} onChange={(v) => change('Mask amount', 'amount', (m) => (m.amount = v))} />

          {mask.type === 'linear' ? <p className="text-xs text-[var(--text-secondary)]">Drag the two handles on the photo: full strength at the first, none at the second.</p> : null}
          {mask.type === 'radial' ? (
            <>
              <ProSlider label="Feather" value={mask.feather} min={0} max={100} defaultValue={50} onChange={(v) => change('Mask feather', 'feather', (m) => (m.feather = v))} />
              <ProSlider label="Angle" value={mask.angle} min={-180} max={180} format={(v) => `${v}°`} onChange={(v) => change('Mask angle', 'angle', (m) => (m.angle = v))} />
              <p className="text-xs text-[var(--text-secondary)]">Drag the centre to move it and the edge handles to resize it.</p>
            </>
          ) : null}
          {mask.type === 'brush' ? (
            <>
              <ProSegments
                label="Brush mode"
                value={brush.mode}
                options={[
                  { id: 'paint', label: 'Paint' },
                  { id: 'erase', label: 'Erase' },
                ]}
                onChange={(mode) => setBrush({ ...brush, mode })}
              />
              <ProSlider label="Brush size" value={brush.size} min={1} max={30} defaultValue={6} onChange={(size) => setBrush({ ...brush, size })} />
              <ProSlider label="Brush feather" value={brush.feather} min={0} max={100} defaultValue={50} onChange={(feather) => setBrush({ ...brush, feather })} />
              <ProSlider label="Flow" value={brush.flow} min={1} max={100} defaultValue={100} onChange={(flow) => setBrush({ ...brush, flow })} />
              <p className="text-xs text-[var(--text-secondary)]">Paint on the photo. [ and ] change the size.</p>
              {mask.strokes.length ? (
                <button type="button" className={btn} onClick={() => change('Clear brush', once('clear'), (m) => (m.strokes = []))}>
                  Clear strokes
                </button>
              ) : null}
            </>
          ) : null}
          {mask.type === 'luminance' ? (
            <>
              <ProSlider label="From" value={mask.lumFrom} min={0} max={100} defaultValue={60} onChange={(v) => change('Range from', 'lumFrom', (m) => (m.lumFrom = v))} />
              <ProSlider label="To" value={mask.lumTo} min={0} max={100} defaultValue={100} onChange={(v) => change('Range to', 'lumTo', (m) => (m.lumTo = v))} />
              <ProSlider label="Smoothness" value={mask.lumSmooth} min={0} max={100} defaultValue={20} onChange={(v) => change('Range smoothness', 'lumSmooth', (m) => (m.lumSmooth = v))} />
            </>
          ) : null}
          {mask.type === 'color' ? (
            <>
              <button
                type="button"
                aria-pressed={pickingColor}
                className={`${btn} inline-flex items-center gap-1.5 ${pickingColor ? 'bg-[var(--text)] text-[var(--background)]' : ''}`}
                onClick={() => setPickingColor(!pickingColor)}
              >
                <Pipette size={13} /> {pickingColor ? 'Click a color on the photo' : 'Pick a color'}
              </button>
              <ProSlider label="Hue" value={mask.hue} min={0} max={360} defaultValue={210} track="var(--pro-hue-track)" format={(v) => `${v}°`} onChange={(v) => change('Range hue', 'hue', (m) => (m.hue = v))} />
              <ProSlider label="Tolerance" value={mask.tol} min={0} max={100} defaultValue={30} onChange={(v) => change('Range tolerance', 'tol', (m) => (m.tol = v))} />
            </>
          ) : null}

          <p className="pt-2 text-xs text-[var(--text-secondary)]">Inside the mask</p>
          {MASK_ADJUST_KEYS.map((k) => (
            <ProSlider
              key={k}
              label={ADJUST_LABELS[k]}
              value={mask.adjust[k]}
              format={signed}
              track={TRACKS[k]}
              onChange={(v) => change(`Mask ${ADJUST_LABELS[k].toLowerCase()}`, `adjust.${k}`, (m) => (m.adjust[k] = v))}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
