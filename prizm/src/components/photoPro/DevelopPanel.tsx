import type { CurveChannel, CurvePoint, EditGroup, HslBand, ProEdits } from '../../utils/photoPro/edits.ts';
import { HSL_BANDS, LEAK_BLENDS, LEAK_SHAPES, defaultEdits, groupEdited, rangeOf } from '../../utils/photoPro/edits.ts';
import { ProSection, ProSegments, ProSlider } from './ProControls.tsx';
import { CurveEditor } from './CurveEditor.tsx';

export type ApplyEdit = (label: string, key: string, change: (e: ProEdits) => void) => void;
type NumGroupName = 'light' | 'color' | 'detail' | 'lens' | 'effects' | 'tone';

const BAND_LABELS: Record<HslBand, string> = {
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
  aqua: 'Aqua',
  blue: 'Blue',
  purple: 'Purple',
  magenta: 'Magenta',
};
const SHAPE_LABELS: Record<(typeof LEAK_SHAPES)[number], string> = { edge: 'Edge', corner: 'Corner', prism: 'Prism', flare: 'Flare', long: 'Long' };
const BLEND_LABELS: Record<(typeof LEAK_BLENDS)[number], string> = { screen: 'Screen', add: 'Add', soft: 'Soft light' };

const signed = (v: number) => (v > 0 ? `+${v}` : String(v));
const degrees = (v: number) => `${Math.round(v)}°`;

function Sub({ children }: { children: string }) {
  return <p className="pt-2 text-xs text-[var(--text-secondary)]">{children}</p>;
}

/** Develop: every global adjustment, in the order the renderer applies them. */
export function DevelopPanel({
  edits,
  apply,
  once,
  resetGroups,
  onPickNeutral,
  activePalette,
  gradeWith,
}: {
  edits: ProEdits;
  apply: ApplyEdit;
  once: (key: string) => string;
  resetGroups: (label: string, groups: EditGroup[]) => void;
  onPickNeutral: () => void;
  activePalette: string[];
  gradeWith: (hexes: string[], label: string) => void;
}) {
  const slider = (group: NumGroupName, key: string, label: string, extra: { step?: number; format?: (v: number) => string; track?: string; name?: string } = {}) => {
    const [min, max, def] = rangeOf(group as any, key as any);
    const value = (edits as any)[group][key] as number;
    return (
      <ProSlider
        key={`${group}.${key}`}
        label={label}
        value={value}
        min={min}
        max={max}
        step={extra.step ?? 1}
        defaultValue={def}
        format={extra.format ?? (min < 0 ? signed : undefined)}
        track={extra.track}
        onChange={(v) => apply(extra.name ?? label, `${group}.${key}`, (e) => ((e as any)[group][key] = v))}
      />
    );
  };
  const edited = (...groups: EditGroup[]) => groups.some((g) => groupEdited(edits, g));
  const textLink = 'text-sm text-[var(--accent)] underline underline-offset-2 cursor-pointer';
  const smallBtn = 'min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
  const F = edits.effects;

  return (
    <>
      <ProSection title="Light" defaultOpen edited={edited('light')} onReset={() => resetGroups('Reset light', ['light'])}>
        {slider('light', 'exposure', 'Exposure', { step: 0.01, format: (v) => (v > 0 ? '+' : '') + v.toFixed(2) })}
        {slider('light', 'contrast', 'Contrast')}
        {slider('light', 'highlights', 'Highlights')}
        {slider('light', 'shadows', 'Shadows')}
        {slider('light', 'whites', 'Whites')}
        {slider('light', 'blacks', 'Blacks')}
      </ProSection>

      <ProSection title="Color" defaultOpen edited={edited('color')} onReset={() => resetGroups('Reset color', ['color'])}>
        <div className="flex gap-2">
          <button type="button" className={smallBtn} onClick={onPickNeutral} title="Click something on the photo that should be grey (W)">
            Pick a neutral
          </button>
          <button
            type="button"
            className={smallBtn}
            disabled={!edits.color.temp && !edits.color.tint}
            onClick={() => apply('White balance as shot', once('wb.asShot'), (e) => {
              e.color.temp = 0;
              e.color.tint = 0;
            })}
          >
            As shot
          </button>
        </div>
        {slider('color', 'temp', 'Temp', { track: 'var(--pro-temp-track)' })}
        {slider('color', 'tint', 'Tint', { track: 'var(--pro-tint-track)' })}
        {slider('color', 'vibrance', 'Vibrance')}
        {slider('color', 'saturation', 'Saturation')}
      </ProSection>

      <ProSection title="Tone curve" edited={edited('curves', 'tone')} onReset={() => resetGroups('Reset curve', ['curves', 'tone'])}>
        <CurveEditor curves={edits.curves} onChange={(ch: CurveChannel, pts: CurvePoint[]) => apply('Curve', `curves.${ch}`, (e) => (e.curves[ch] = pts))} />
        <Sub>Regions</Sub>
        {slider('tone', 'highlights', 'Highlights', { name: 'Curve highlights' })}
        {slider('tone', 'lights', 'Lights', { name: 'Curve lights' })}
        {slider('tone', 'darks', 'Darks', { name: 'Curve darks' })}
        {slider('tone', 'shadows', 'Shadows', { name: 'Curve shadows' })}
        {slider('tone', 'split1', 'Split 1')}
        {slider('tone', 'split2', 'Split 2')}
        {slider('tone', 'split3', 'Split 3')}
      </ProSection>

      <ProSection title="Color mixer" edited={edited('hsl')} onReset={() => resetGroups('Reset mixer', ['hsl'])}>
        {HSL_BANDS.map((band) => (
          <div key={band} className="pb-2">
            <Sub>{BAND_LABELS[band]}</Sub>
            <ProSlider label="Hue" value={edits.hsl[band].hue} min={-30} max={30} onChange={(v) => apply(`${BAND_LABELS[band]} hue`, `hsl.${band}.hue`, (e) => (e.hsl[band].hue = v))} />
            <ProSlider label="Saturation" value={edits.hsl[band].sat} onChange={(v) => apply(`${BAND_LABELS[band]} saturation`, `hsl.${band}.sat`, (e) => (e.hsl[band].sat = v))} />
            <ProSlider label="Luminance" value={edits.hsl[band].lum} onChange={(v) => apply(`${BAND_LABELS[band]} luminance`, `hsl.${band}.lum`, (e) => (e.hsl[band].lum = v))} />
          </div>
        ))}
      </ProSection>

      <ProSection title="Color grading" edited={edited('grade')} onReset={() => resetGroups('Reset grading', ['grade'])}>
        {(['shadows', 'midtones', 'highlights'] as const).map((w) => {
          const name = w[0].toUpperCase() + w.slice(1);
          return (
            <div key={w} className="pb-2">
              <Sub>{name}</Sub>
              <ProSlider
                label="Hue"
                value={edits.grade[w].hue}
                min={0}
                max={360}
                defaultValue={defaultEdits().grade[w].hue}
                track="var(--pro-hue-track)"
                format={degrees}
                onChange={(v) => apply(`${name} hue`, `grade.${w}.hue`, (e) => (e.grade[w].hue = v))}
              />
              <ProSlider label="Amount" value={edits.grade[w].amount} min={0} max={100} onChange={(v) => apply(`${name} amount`, `grade.${w}.amount`, (e) => (e.grade[w].amount = v))} />
              <ProSlider label="Luminance" value={edits.grade[w].lum} format={signed} onChange={(v) => apply(`${name} luminance`, `grade.${w}.lum`, (e) => (e.grade[w].lum = v))} />
            </div>
          );
        })}
        <ProSlider label="Blending" value={edits.grade.blending} min={0} max={100} defaultValue={50} onChange={(v) => apply('Grade blending', 'grade.blending', (e) => (e.grade.blending = v))} />
        <ProSlider label="Balance" value={edits.grade.balance} format={signed} onChange={(v) => apply('Grade balance', 'grade.balance', (e) => (e.grade.balance = v))} />
        {activePalette.length ? (
          <button type="button" onClick={() => gradeWith(activePalette, 'Grade from palette')} className={textLink}>
            Grade with the active palette
          </button>
        ) : null}
      </ProSection>

      <ProSection title="Detail" edited={edited('detail')} onReset={() => resetGroups('Reset detail', ['detail'])}>
        {slider('detail', 'texture', 'Texture')}
        {slider('detail', 'clarity', 'Clarity')}
        {slider('detail', 'dehaze', 'Dehaze')}
        <Sub>Sharpening</Sub>
        {slider('detail', 'sharpen', 'Amount', { name: 'Sharpening' })}
        {slider('detail', 'sharpenRadius', 'Radius', { step: 0.1, format: (v) => v.toFixed(1), name: 'Sharpening radius' })}
        {slider('detail', 'sharpenDetail', 'Detail', { name: 'Sharpening detail' })}
        {slider('detail', 'sharpenMasking', 'Masking', { name: 'Sharpening masking' })}
        <Sub>Noise reduction</Sub>
        {slider('detail', 'noise', 'Luminance', { name: 'Noise reduction' })}
        {slider('detail', 'colorNoise', 'Color', { name: 'Color noise reduction' })}
        <p className="text-xs text-[var(--text-secondary)]">Judge sharpening and noise at 100% (Z).</p>
      </ProSection>

      <ProSection title="Lens corrections" edited={edited('lens')} onReset={() => resetGroups('Reset lens', ['lens'])}>
        {slider('lens', 'distortion', 'Distortion')}
        {slider('lens', 'vignetting', 'Vignetting')}
        <Sub>Defringe</Sub>
        {slider('lens', 'purpleFringe', 'Purple fringe')}
        {slider('lens', 'greenFringe', 'Green fringe')}
      </ProSection>

      <ProSection title="Effects" edited={edited('effects')} onReset={() => resetGroups('Reset effects', ['effects'])}>
        <Sub>Vignette</Sub>
        {slider('effects', 'vignette', 'Amount', { name: 'Vignette' })}
        {slider('effects', 'vignetteMidpoint', 'Midpoint', { name: 'Vignette midpoint' })}
        {slider('effects', 'vignetteRoundness', 'Roundness', { name: 'Vignette roundness' })}
        {slider('effects', 'vignetteFeather', 'Feather', { name: 'Vignette feather' })}
        <Sub>Grain</Sub>
        {slider('effects', 'grain', 'Amount', { name: 'Grain' })}
        {slider('effects', 'grainSize', 'Size', { name: 'Grain size' })}
        {slider('effects', 'grainRoughness', 'Roughness', { name: 'Grain roughness' })}
        <Sub>Optics</Sub>
        {slider('effects', 'fringing', 'Fringing')}
        {slider('effects', 'halation', 'Halation')}
        {slider('effects', 'bloom', 'Bloom')}
        {slider('effects', 'diffusion', 'Diffusion')}
        {slider('effects', 'glow', 'Glow')}
        <Sub>Film damage</Sub>
        {slider('effects', 'dust', 'Dust')}
        {slider('effects', 'scratches', 'Scratches')}
        <Sub>Light leak</Sub>
        {slider('effects', 'leak', 'Amount', { name: 'Light leak' })}
        <ProSegments
          label="Leak shape"
          value={F.leakShape}
          options={LEAK_SHAPES.map((id) => ({ id, label: SHAPE_LABELS[id] }))}
          onChange={(v) => apply('Leak shape', once('effects.leakShape'), (e) => (e.effects.leakShape = v))}
        />
        {slider('effects', 'leakAngle', 'Leak angle', { format: degrees })}
        <ProSegments
          label="Leak blend"
          value={F.leakBlend}
          options={LEAK_BLENDS.map((id) => ({ id, label: BLEND_LABELS[id] }))}
          onChange={(v) => apply('Leak blend', once('effects.leakBlend'), (e) => (e.effects.leakBlend = v))}
        />
        <Sub>Blur</Sub>
        {slider('effects', 'tiltShift', 'Tilt-shift')}
        {slider('effects', 'focusLine', 'Focus line')}
        {slider('effects', 'focusBand', 'Focus band')}
        {slider('effects', 'bandAngle', 'Band angle', { format: degrees })}
        {slider('effects', 'motionBlur', 'Motion blur')}
        {slider('effects', 'motionAngle', 'Motion angle', { format: degrees })}
        <button
          type="button"
          className={textLink}
          onClick={() => apply('Vary dust, leaks and grain', once('seed'), (e) => (e.seed = 1 + Math.floor(Math.random() * 9998)))}
        >
          Vary the dust, leaks and grain
        </button>
      </ProSection>
    </>
  );
}
