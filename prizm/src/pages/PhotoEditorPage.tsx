import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { Ban, Eye, ImagePlus, RotateCcw, Share, SlidersHorizontal, SquareArrowOutUpRight, Upload } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { CustomSlider } from '../components/ui/CustomSlider.tsx';
import {
  ADJUSTMENT_CONTROLS,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_EFFECT_STRENGTH,
  PHOTO_EFFECTS,
  PHOTO_FILTERS,
  generatePlaceholderPhoto,
  hasEdits,
  isDefaultAdjustments,
  renderPhoto,
} from '../utils/photoEditor.ts';
import type { PhotoAdjustments, PhotoEditState, PixelBuffer } from '../utils/photoEditor.ts';
import { animatePortal, drawPortalGlass } from '../utils/comparePortal.ts';
import { freeEditsLut, planHandoff, setProHandoff } from '../utils/photoPro/handoff.ts';

type EditorTab = 'adjust' | 'filters' | 'effects';

/** Longest side of the on-screen preview (edits re-render live at this size). */
const PREVIEW_MAX = 1400;
/** Longest side allowed on export (keeps memory sane for very large photos). */
const EXPORT_MAX = 6000;
const THUMB_SIZE = 96;
const PLACEHOLDER_SIZE = { width: 1500, height: 1000 };

/**
 * Default photo shown when the editor opens.
 * To use your own: put the image in the `public` folder (e.g. public/photo-editor-sample.jpg)
 * and set this to its path, e.g. '/photo-editor-sample.jpg'.
 * null = the colorful sample generated in code. If the file can't load, that sample is used.
 */
const SAMPLE_PHOTO_URL: string | null = '/photo-editor-sample.jpg';

function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function readPixels(source: CanvasImageSource, width: number, height: number, crop?: { sx: number; sy: number; sw: number; sh: number }): PixelBuffer {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  if (crop) ctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);
  else ctx.drawImage(source, 0, 0, width, height);
  const img = ctx.getImageData(0, 0, width, height);
  return { data: img.data, width, height };
}

function drawPixels(canvas: HTMLCanvasElement, px: PixelBuffer): void {
  if (canvas.width !== px.width) canvas.width = px.width;
  if (canvas.height !== px.height) canvas.height = px.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(px.width, px.height);
  img.data.set(px.data);
  ctx.putImageData(img, 0, 0);
}

function pixelsToDataUrl(px: PixelBuffer): string {
  const canvas = document.createElement('canvas');
  drawPixels(canvas, px);
  return canvas.toDataURL('image/png');
}

/** Scale a pixel buffer (used for the generated placeholder, which has no image element). */
function scalePixels(px: PixelBuffer, width: number, height: number, crop?: { sx: number; sy: number; sw: number; sh: number }): PixelBuffer {
  const canvas = document.createElement('canvas');
  drawPixels(canvas, px);
  return readPixels(canvas, width, height, crop);
}

function centerSquareCrop(width: number, height: number) {
  const side = Math.min(width, height);
  return { sx: (width - side) / 2, sy: (height - side) / 2, sw: side, sh: side };
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

interface LoadedPhoto {
  name: string;
  width: number;
  height: number;
  /** Full-size source for export: an image element, or the generated placeholder's pixels. */
  image: HTMLImageElement | null;
  placeholder: PixelBuffer | null;
  /** The default sample (generated or SAMPLE_PHOTO_URL) rather than the visitor's own photo. */
  isSample: boolean;
  preview: PixelBuffer;
  thumb: PixelBuffer;
}

function photoFromImage(img: HTMLImageElement, name: string, isSample: boolean): LoadedPhoto {
  const prev = fitWithin(img.naturalWidth, img.naturalHeight, PREVIEW_MAX);
  return {
    name,
    width: img.naturalWidth,
    height: img.naturalHeight,
    image: img,
    placeholder: null,
    isSample,
    preview: readPixels(img, prev.width, prev.height),
    thumb: readPixels(img, THUMB_SIZE, THUMB_SIZE, centerSquareCrop(img.naturalWidth, img.naturalHeight)),
  };
}

function buildPlaceholder(): LoadedPhoto {
  const full = generatePlaceholderPhoto(PLACEHOLDER_SIZE.width, PLACEHOLDER_SIZE.height);
  const prev = fitWithin(full.width, full.height, PREVIEW_MAX);
  return {
    name: 'prizm-sample',
    width: full.width,
    height: full.height,
    image: null,
    placeholder: full,
    isSample: true,
    preview: prev.width === full.width ? full : scalePixels(full, prev.width, prev.height),
    thumb: scalePixels(full, THUMB_SIZE, THUMB_SIZE, centerSquareCrop(full.width, full.height)),
  };
}

export function PhotoEditorPage() {
  const { showToast, openConfirm, navigate } = usePrizm();
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [tab, setTab] = useState<EditorTab>('adjust');
  const [edits, setEdits] = useState<PhotoEditState>({
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    filter: 'none',
    effect: 'none',
    effectStrength: DEFAULT_EFFECT_STRENGTH,
  });
  const effectStrength = edits.effectStrength ?? DEFAULT_EFFECT_STRENGTH;
  const [comparing, setComparing] = useState(false);
  const [busy, setBusy] = useState<'' | 'opening' | 'exporting'>('');
  const [dragOver, setDragOver] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalRef = useRef<HTMLCanvasElement | null>(null);
  const originalSrc = useRef<HTMLCanvasElement | null>(null);
  const portal = useRef({ p: 0, phase: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef(0);

  // Default photo on first visit: SAMPLE_PHOTO_URL if set (falls back to the generated sample).
  useEffect(() => {
    if (!SAMPLE_PHOTO_URL) {
      setPhoto(buildPlaceholder());
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      try {
        setPhoto(photoFromImage(img, 'prizm-sample', true));
      } catch {
        setPhoto(buildPlaceholder());
      }
    };
    img.onerror = () => {
      if (!cancelled) setPhoto(buildPlaceholder());
    };
    img.src = SAMPLE_PHOTO_URL;
    return () => {
      cancelled = true;
    };
  }, []);

  // Live preview: re-render on the next animation frame (coalesces fast slider drags).
  useEffect(() => {
    if (!photo) return;
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      drawPixels(canvas, renderPhoto(photo.preview, edits));
    });
    return () => cancelAnimationFrame(frameRef.current);
  }, [photo, edits]);

  // The original sits over the edit, hidden until hold-to-compare opens it through the glass portal.
  useEffect(() => {
    const el = originalRef.current;
    if (!photo || !el) return;
    originalSrc.current = originalSrc.current || document.createElement('canvas');
    drawPixels(originalSrc.current, photo.preview);
    el.width = photo.preview.width;
    el.height = photo.preview.height;
    portal.current.p = 0;
  }, [photo]);
  useEffect(
    () =>
      animatePortal(
        portal.current.p,
        comparing ? 1 : 0,
        (p, phase) => {
          portal.current = { p, phase };
          const el = originalRef.current;
          const ctx = el?.getContext('2d');
          if (el && ctx && originalSrc.current) drawPortalGlass(ctx, originalSrc.current, el.width, el.height, p, phase);
        },
        portal.current.phase
      ),
    [comparing]
  );

  // Filter / effect thumbnails from the current photo.
  const thumbnails = useMemo(() => {
    if (!photo) return { filters: {} as Record<string, string>, effects: {} as Record<string, string> };
    const base = { adjustments: { ...DEFAULT_ADJUSTMENTS }, filter: 'none', effect: 'none' };
    const filters: Record<string, string> = {};
    for (const f of PHOTO_FILTERS) {
      if (f.id !== 'none') filters[f.id] = pixelsToDataUrl(renderPhoto(photo.thumb, { ...base, filter: f.id }));
    }
    const effects: Record<string, string> = {};
    for (const e of PHOTO_EFFECTS) {
      if (e.id !== 'none') effects[e.id] = pixelsToDataUrl(renderPhoto(photo.thumb, { ...base, effect: e.id }));
    }
    return { filters, effects };
  }, [photo]);

  const setAdjustment = useCallback((key: keyof PhotoAdjustments, value: number) => {
    setEdits((prev) => ({ ...prev, adjustments: { ...prev.adjustments, [key]: value } }));
  }, []);

  const resetAll = async () => {
    if (!hasEdits(edits)) return;
    const ok = await openConfirm({
      title: 'Reset all edits?',
      message: 'This clears every adjustment, filter, and effect on this photo.',
      confirmLabel: 'Reset',
      destructive: true,
    });
    if (ok) setEdits({ adjustments: { ...DEFAULT_ADJUSTMENTS }, filter: 'none', effect: 'none', effectStrength: DEFAULT_EFFECT_STRENGTH });
  };

  const loadFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.type)) {
      showToast('Choose a PNG, JPEG, WebP, GIF, BMP, or AVIF image.', 'error');
      return;
    }
    setBusy('opening');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        setPhoto(photoFromImage(img, file.name.replace(/\.[^.]+$/, '') || 'photo', false));
        showToast('Photo opened. Edits stay on your device.', 'success');
      } catch {
        showToast('Could not read that image.', 'error');
      } finally {
        URL.revokeObjectURL(url);
        setBusy('');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setBusy('');
      showToast('Could not open that image.', 'error');
    };
    img.src = url;
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    loadFile(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    loadFile(e.dataTransfer?.files?.[0]);
  };

  const exportPhoto = () => {
    if (!photo || busy) return;
    setBusy('exporting');
    // Let the "Exporting…" state paint before the full-size render blocks the thread.
    window.setTimeout(() => {
      try {
        const size = fitWithin(photo.width, photo.height, EXPORT_MAX);
        const full = photo.image
          ? readPixels(photo.image, size.width, size.height)
          : (photo.placeholder as PixelBuffer);
        const rendered = renderPhoto(full, edits);
        const canvas = document.createElement('canvas');
        drawPixels(canvas, rendered);
        canvas.toBlob((blob) => {
          setBusy('');
          if (!blob) {
            showToast('Export failed. Try a smaller photo.', 'error');
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${photo.name}-prizm.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('Exported as PNG', 'success');
        }, 'image/png');
      } catch {
        setBusy('');
        showToast('Export failed. Try a smaller photo.', 'error');
      }
    }, 30);
  };

  // Open in Pro: the photo arrives looking exactly as it does here (see utils/photoPro/handoff.ts).
  const openInPro = () => {
    if (!photo || busy) return;
    setBusy('exporting');
    window.setTimeout(() => {
      try {
        const plan = planHandoff(edits);
        const size = fitWithin(photo.width, photo.height, EXPORT_MAX);
        const full = photo.image ? readPixels(photo.image, size.width, size.height) : (photo.placeholder as PixelBuffer);
        const canvas = document.createElement('canvas');
        drawPixels(canvas, plan === 'bake' ? renderPhoto(full, edits) : full);
        canvas.toBlob(async (blob) => {
          if (!blob) {
            setBusy('');
            return showToast('Could not hand the photo over. Try a smaller photo.', 'error');
          }
          await setProHandoff({ blob, name: photo.name, lut: plan === 'lut' ? freeEditsLut(edits) : null, baked: plan === 'bake', at: Date.now() });
          setBusy('');
          navigate('photo-editor-pro');
        }, 'image/png');
      } catch {
        setBusy('');
        showToast('Could not hand the photo over. Try a smaller photo.', 'error');
      }
    }, 30);
  };

  const tabHasChanges: Record<EditorTab, boolean> = {
    adjust: !isDefaultAdjustments(edits.adjustments),
    filters: edits.filter !== 'none',
    effects: edits.effect !== 'none',
  };
  const TABS: { id: EditorTab; label: string }[] = [
    { id: 'adjust', label: 'Adjust' },
    { id: 'filters', label: 'Filters' },
    { id: 'effects', label: 'Effects' },
  ];

  const renderTile = (
    id: string,
    label: string,
    thumb: string | undefined,
    selected: boolean,
    onSelect: () => void
  ) => (
    <button
      key={id}
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none prizm-ui-noselect"
    >
      <span
        className={`w-full aspect-square rounded-xl overflow-hidden border-2 transition-colors flex items-center justify-center bg-[var(--background)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)] ${
          selected ? 'border-[var(--accent)]' : 'border-transparent group-hover:border-[var(--border)]'
        }`}
      >
        {thumb ? (
          <img src={thumb} alt="" className="w-full h-full object-cover" draggable={false} />
        ) : (
          <Ban size={26} className="text-[var(--text-secondary)]" aria-hidden="true" />
        )}
      </span>
      <span className={`text-xs font-medium ${selected ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
        {label}
      </span>
    </button>
  );

  return (
    <div className="prizm-page-enter space-y-5 pb-12">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] flex items-center gap-2.5">Photo Editor</h1>
        <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
          Adjust light and color, apply filters and effects, then export. Photos never leave your device.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(19rem,22rem)_minmax(0,1fr)] items-start">
        {/* Controls */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)]">
          <div className="flex items-center justify-between gap-2 prizm-ui-noselect">
            <div role="tablist" aria-label="Editing tools" className="flex items-center gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                    tab === t.id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                  }`}>
                  {t.label}
                  {tabHasChanges[t.id] ? (
                    <span
                      className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[var(--accent)]"
                      aria-label="(edited)"
                    />
                  ) : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={resetAll}
              disabled={!hasEdits(edits)}
              title="Reset all edits"
              aria-label="Reset all edits"
              className="w-10 h-10 border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <RotateCcw size={16} />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1" role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label}>
            {tab === 'adjust' ? (
              <div className="space-y-3.5">
                {ADJUSTMENT_CONTROLS.map((c) => {
                  const value = edits.adjustments[c.key];
                  return (
                    <div key={c.key}>
                      <div className="flex items-center justify-between text-xs mb-0.5 prizm-ui-noselect">
                        <span className="font-medium text-[var(--text)]">{c.label}</span>
                        <button
                          type="button"
                          onClick={() => setAdjustment(c.key, DEFAULT_ADJUSTMENTS[c.key])}
                          title={`Reset ${c.label}`}
                          className="font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          {c.key === 'hue' ? `${signed(value)}°` : signed(value)}
                        </button>
                      </div>
                      <CustomSlider
                        ariaLabel={c.label}
                        value={value}
                        min={c.min}
                        max={c.max}
                        showValue={false}
                        trackBackground={c.track || null}
                        onChange={(v) => setAdjustment(c.key, v)}
                      />
                    </div>
                  );
                })}
              </div>
            ) : tab === 'filters' ? (
              <div className="grid grid-cols-4 gap-x-2.5 gap-y-3">
                {PHOTO_FILTERS.map((f) =>
                  renderTile(f.id, f.label, f.id === 'none' ? undefined : thumbnails.filters[f.id], edits.filter === f.id, () =>
                    setEdits((prev) => ({ ...prev, filter: f.id }))
                  )
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-x-2.5 gap-y-3">
                  {PHOTO_EFFECTS.map((e) =>
                    renderTile(e.id, e.label, e.id === 'none' ? undefined : thumbnails.effects[e.id], edits.effect === e.id, () =>
                      setEdits((prev) => ({ ...prev, effect: e.id }))
                    )
                  )}
                </div>
                {edits.effect !== 'none' ? (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-0.5 prizm-ui-noselect">
                      <span className="font-medium text-[var(--text)]">Strength</span>
                      <button
                        type="button"
                        onClick={() => setEdits((prev) => ({ ...prev, effectStrength: DEFAULT_EFFECT_STRENGTH }))}
                        title="Reset strength"
                        className="font-mono text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        {effectStrength}
                      </button>
                    </div>
                    <CustomSlider
                      ariaLabel={`${PHOTO_EFFECTS.find((e) => e.id === edits.effect)?.label || 'Effect'} strength`}
                      value={effectStrength}
                      min={0}
                      max={100}
                      showValue={false}
                      onChange={(v) => setEdits((prev) => ({ ...prev, effectStrength: v }))}
                    />
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 prizm-ui-noselect">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"
              className="hidden"
              onChange={onFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy !== ''}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-sm font-medium text-[var(--text)] cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
            >
              <Upload size={16} /> {busy === 'opening' ? 'Opening…' : 'Open'}
            </button>
            <button
              type="button"
              onClick={exportPhoto}
              disabled={!photo || busy !== ''}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-60 transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)] min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Share size={16} /> {busy === 'exporting' ? 'Exporting…' : 'Export'}
            </button>
            <button
              type="button"
              onClick={openInPro}
              disabled={!photo || busy !== ''}
              title="Keep working on this photo, with these edits, in Photo Editor Pro"
              className="col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-sm font-medium text-[var(--text)] cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
            >
              <SquareArrowOutUpRight size={16} /> Open in Pro
            </button>
          </div>
        </section>

        {/* Preview */}
        <section
          aria-label="Photo preview"
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          tabIndex={-1}
          // Hold Space or \ over the photo to see the original (Space keeps its job on buttons).
          onKeyDown={(e) => {
            const t = e.target as HTMLElement;
            if (!photo || !hasEdits(edits) || e.repeat) return;
            if (e.key === '\\' || (e.key === ' ' && !t.closest('button, a, input, textarea'))) {
              e.preventDefault();
              setComparing(true);
            }
          }}
          onKeyUp={(e) => {
            if (e.key === '\\' || e.key === ' ') setComparing(false);
          }}
          onBlur={() => setComparing(false)}
          className={`relative outline-none rounded-3xl border bg-[var(--surface)] p-4 sm:p-6 min-h-[22rem] flex flex-col items-center justify-center gap-3 transition-colors ${
            dragOver ? 'border-[var(--accent)] border-dashed' : 'border-[var(--border)]'
          }`}
        >
          {photo ? (
            <>
              <div className="relative max-w-full">
                <canvas
                  ref={canvasRef}
                  role="img"
                  aria-label={comparing ? `${photo.name}, original` : `${photo.name} with edits applied`}
                  className="block max-w-full max-h-[70vh] w-auto h-auto rounded-lg shadow-lg"
                />
                <canvas
                  ref={originalRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full rounded-lg"
                />
                {comparing ? (
                  <span className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 text-xs font-medium bg-[var(--text)] text-[var(--background)] prizm-ui-noselect">
                    Before
                  </span>
                ) : null}
              </div>
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                <span className="font-mono truncate">
                  {photo.name}, {photo.width}×{photo.height}
                  {photo.isSample ? ', sample photo' : ''}
                </span>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline-flex items-center gap-1">
                    <ImagePlus size={12} /> Drop an image here to open it
                  </span>
                  <button
                    type="button"
                    onPointerDown={() => setComparing(true)}
                    onPointerUp={() => setComparing(false)}
                    onPointerLeave={() => setComparing(false)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') setComparing(true);
                    }}
                    onKeyUp={() => setComparing(false)}
                    onBlur={() => setComparing(false)}
                    aria-pressed={comparing}
                    title="Hold, or click the photo and hold Space or \\"
                    disabled={!hasEdits(edits)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-medium text-[var(--text)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
                  >
                    <Eye size={13} /> {comparing ? 'Showing original' : 'Hold to compare'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">Preparing sample photo…</p>
          )}
        </section>
      </div>
    </div>
  );
}
