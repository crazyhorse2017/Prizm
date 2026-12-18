import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import {
  Columns2,
  Crop,
  Download,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  Hand,
  ImagePlus,
  ScanLine,
  Pipette,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Sparkles,
  SunDim,
  TriangleAlert,
  Undo2,
  Upload,
} from 'lucide-react';
import { usePrizm, STUDIO_PAGE_TO_PATH } from '../context/PrizmContext.tsx';
import { hasProduct } from '../utils/plans.ts';
import type { EditGroup, Mask, MaskType, ProEdits } from '../utils/photoPro/edits.ts';
import { DEVELOP_GROUPS, cloneEdits, copyGroups, defaultEdits, groupEdited, isDefaultEdits, newMask, resetGroup } from '../utils/photoPro/edits.ts';
import type { History } from '../utils/photoPro/history.ts';
import { canRedo, canUndo, commit, createHistory, currentEdits, jumpTo, redo, undo } from '../utils/photoPro/history.ts';
import type { Histogram } from '../utils/photoPro/histogram.ts';
import { autoTone, computeHistogram, computeWaveform } from '../utils/photoPro/histogram.ts';
import type { Lut3D } from '../utils/photoPro/lut.ts';
import { MAX_LUT_BYTES, parseCubeLut } from '../utils/photoPro/lut.ts';
import { LOOKS, gradeFromPalette, lookLut } from '../utils/photoPro/looks.ts';
import { CROP_ASPECTS, autoLevelAngle, fitAspect, turnedSize } from '../utils/photoPro/crop.ts';
import type { Rect } from '../utils/photoPro/crop.ts';
import { ProRenderer, outputSize, whiteBalance } from '../utils/photoPro/renderer.ts';
import { extractPaletteKMeans } from '../utils/imageQuantizer.ts';
import { animatePortal } from '../utils/comparePortal.ts';
import { drawFrame, frameActive, frameLayout } from '../utils/photoPro/frame.ts';
import type { Preset } from '../utils/photoPro/presets.ts';
import { applyPreset, loadUserPresets, saveUserPresets } from '../utils/photoPro/presets.ts';
import { HANDOFF_LOOK_ID, readProHandoff } from '../utils/photoPro/handoff.ts';
import { ProSection, ProSegments, ProSlider } from '../components/photoPro/ProControls.tsx';
import { HistogramView } from '../components/photoPro/HistogramView.tsx';
import type { PixelReadout } from '../components/photoPro/HistogramView.tsx';
import { DevelopPanel } from '../components/photoPro/DevelopPanel.tsx';
import { MASK_TYPE_LABELS, MasksPanel, canAddMask } from '../components/photoPro/MasksPanel.tsx';
import type { BrushSettings } from '../components/photoPro/MasksPanel.tsx';
import { MaskOverlay } from '../components/photoPro/MaskOverlay.tsx';
import { FramePanel } from '../components/photoPro/FramePanel.tsx';
import { PresetsPanel } from '../components/photoPro/PresetsPanel.tsx';
import { CropOverlay } from '../components/photoPro/CropOverlay.tsx';
import { ExportDialog } from '../components/photoPro/ExportDialog.tsx';
import type { ExportSettings } from '../components/photoPro/ExportDialog.tsx';
import '../styles/photoPro.css';

type Tool = 'hand' | 'crop' | 'wb' | 'eyedropper';
type PanelTab = 'develop' | 'looks' | 'masks' | 'frame' | 'history';
const PANEL_TABS: { id: PanelTab; label: string }[] = [
  { id: 'develop', label: 'Develop' },
  { id: 'looks', label: 'Looks' },
  { id: 'masks', label: 'Masks' },
  { id: 'frame', label: 'Frame' },
  { id: 'history', label: 'History' },
];

/** A named copy of a photo's edits to come back to. */
interface Snapshot {
  id: string;
  name: string;
  edits: ProEdits;
}

/** One photo in the strip under the stage. Each keeps its own edits while another is open. */
interface PhotoSlot {
  id: string;
  name: string;
  /** A public path for the samples, an object URL for photos opened from this device. */
  src: string;
  blob?: Blob;
  history: History | null;
  snapshots: Snapshot[];
}

const SAMPLES: PhotoSlot[] = [
  { id: 'sample-snow', name: 'Snow run', src: '/photo-editor-sample.jpg', history: null, snapshots: [] },
  { id: 'sample-street', name: 'Manhattan', src: '/photo-sample-street.jpg', history: null, snapshots: [] },
  { id: 'sample-camera', name: 'Point and shoot', src: '/photo-sample-camera.jpg', history: null, snapshots: [] },
  { id: 'sample-falls', name: 'Waterfall', src: '/photo-sample-falls.jpg', history: null, snapshots: [] },
];
const ACCEPT = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp';
/** Exports larger than this many pixels are scaled down, so the browser never runs out of memory. */
const MAX_EXPORT_PIXELS = 48_000_000;
const DESKTOP_QUERY = '(min-width: 1024px) and (pointer: fine)';

interface LoadedPhoto {
  name: string;
  /** Natural size. */
  size: { w: number; h: number };
  /** What the GPU holds (scaled down when the photo is bigger than the GPU allows). */
  gpuSource: ImageBitmap | HTMLCanvasElement;
  gpuSize: { w: number; h: number };
  /** Full-resolution source, used for export when it differs from gpuSource. */
  full: ImageBitmap;
}

function useDesktop(): boolean {
  const [ok, setOk] = useState(() => typeof window === 'undefined' || window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const on = () => setOk(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return ok;
}

async function loadBitmap(blob: Blob, maxSide: number, name: string): Promise<LoadedPhoto> {
  const full = await createImageBitmap(blob);
  const size = { w: full.width, h: full.height };
  if (Math.max(size.w, size.h) <= maxSide) return { name, size, gpuSource: full, gpuSize: size, full };
  const k = maxSide / Math.max(size.w, size.h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(size.w * k);
  canvas.height = Math.round(size.h * k);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(full, 0, 0, canvas.width, canvas.height);
  return { name, size, gpuSource: canvas, gpuSize: { w: canvas.width, h: canvas.height }, full };
}

function pixelsToDataUrl(px: Uint8Array, w: number, h: number): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0);
  return c.toDataURL('image/jpeg', 0.8);
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '');
const MOD = isMac ? '⌘' : 'Ctrl';

export function PhotoEditorProPage() {
  const { entitlements, openCheckoutModal, showToast, activeColor, setActiveColor, activePalette, setActivePalette, navigate, openConfirm } = usePrizm();
  const desktop = useDesktop();
  const allowed = hasProduct(entitlements, 'design');

  const freeEditorLink = (label: string, primary: boolean) => (
    <a
      href={STUDIO_PAGE_TO_PATH['photo-editor']}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate('photo-editor');
      }}
      className={
        primary
          ? 'inline-flex items-center min-h-11 px-5 bg-[var(--text)] text-[var(--background)] text-sm font-medium'
          : 'inline-flex items-center min-h-11 px-5 border border-[var(--border)] text-sm font-medium text-[var(--text)]'
      }
    >
      {label}
    </a>
  );

  if (!desktop) {
    return (
      <div className="max-w-xl mx-auto px-5 py-16">
        <h1 className="text-3xl font-bold text-[var(--text)]">Photo Editor Pro</h1>
        <p className="mt-3 text-base text-[var(--text-secondary)]">
          Photo Editor Pro needs a computer: a screen at least 1024 pixels wide and a mouse or trackpad. On this device, the free
          Photo Editor has light, color, filters and effects.
        </p>
        <div className="mt-6">{freeEditorLink('Open the free Photo Editor', true)}</div>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16">
        <h1 className="text-3xl font-bold text-[var(--text)]">Photo Editor Pro</h1>
        <p className="mt-3 text-base text-[var(--text-secondary)]">
          Curves, a color mixer, color grading, looks and your own .cube LUTs, crop and straighten, a live histogram and full-size
          export, drawn on your graphics card. It comes with Prizm Design and Prizm Full.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => openCheckoutModal('Photo Editor Pro comes with Prizm Design or Prizm Full.', { initialTier: 'design_monthly' })}
            className="inline-flex items-center min-h-11 px-5 bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium cursor-pointer"
          >
            Get Prizm Design
          </button>
          {freeEditorLink('Use the free Photo Editor', false)}
        </div>
      </div>
    );
  }

  return (
    <ProEditor
      showToast={showToast}
      activeColor={activeColor}
      setActiveColor={setActiveColor}
      activePalette={activePalette}
      setActivePalette={setActivePalette}
      openConfirm={openConfirm}
    />
  );
}

function ProEditor({
  showToast,
  activeColor,
  setActiveColor,
  activePalette,
  setActivePalette,
  openConfirm,
}: {
  showToast: (msg: string, kind?: any) => void;
  activeColor: string;
  setActiveColor: (hex: string) => void;
  activePalette: string[];
  setActivePalette: (colors: string[]) => void;
  openConfirm: (cfg: any) => Promise<boolean>;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ProRenderer | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const frameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameBoxRef = useRef<HTMLDivElement | null>(null);
  const lutFileRef = useRef<HTMLInputElement | null>(null);
  const frame = useRef(0);

  const [gpuError, setGpuError] = useState('');
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [history, setHistory] = useState<History>(() => createHistory(defaultEdits()));
  const edits = currentEdits(history);
  const [tool, setTool] = useState<Tool>('hand');
  const [cropDraft, setCropDraft] = useState<Rect | null>(null);
  const [split, setSplit] = useState(false);
  const [peek, setPeek] = useState(false);
  const [clipping, setClipping] = useState(false);
  const [zoom, setZoom] = useState<'fit' | '100'>('fit');
  const [stageSize, setStageSize] = useState({ w: 800, h: 600 });
  const [histogram, setHistogram] = useState<Histogram | null>(null);
  const [lookThumbs, setLookThumbs] = useState<Record<string, string>>({});
  const [customLut, setCustomLut] = useState<Lut3D | null>(null);
  // The free Photo Editor's colour edits, when a photo came over from it.
  const [handoffLut, setHandoffLut] = useState<Lut3D | null>(null);
  const [extracted, setExtracted] = useState<string[]>([]);
  const [busy, setBusy] = useState<'' | 'opening' | 'exporting'>('');
  const [exportOpen, setExportOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [slots, setSlots] = useState<PhotoSlot[]>(() => SAMPLES.map((x) => ({ ...x })));
  const [activeId, setActiveId] = useState(SAMPLES[0].id);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [tab, setTab] = useState<PanelTab>('develop');
  const [maskId, setMaskId] = useState('');
  const [maskOverlay, setMaskOverlay] = useState(false);
  const [brush, setBrush] = useState<BrushSettings>({ mode: 'paint', size: 6, feather: 50, flow: 100 });
  const [pickingColor, setPickingColor] = useState(false);
  const [userPresets, setUserPresetsState] = useState<Preset[]>(() => loadUserPresets());
  const [copied, setCopied] = useState<ProEdits | null>(null);
  const [waveform, setWaveform] = useState<Uint32Array | null>(null);
  const [readout, setReadout] = useState<PixelReadout | null>(null);
  const setUserPresets = (list: Preset[]) => {
    setUserPresetsState(list);
    saveUserPresets(list);
  };

  const lut =
    edits.look.id === 'none' ? null : edits.look.id === 'cube:custom' ? customLut : edits.look.id === HANDOFF_LOOK_ID ? handoffLut : lookLut(edits.look.id);
  const cropping = tool === 'crop';
  // While cropping, the whole straightened frame shows with the crop drawn over it.
  const viewEdits = useMemo(() => {
    if (!cropping) return edits;
    const e = cloneEdits(edits);
    e.crop = { ...e.crop, x: 0, y: 0, w: 1, h: 1 };
    return e;
  }, [edits, cropping]);

  const apply = useCallback((label: string, key: string, change: (e: ProEdits) => void) => {
    setHistory((h) => {
      const next = cloneEdits(currentEdits(h));
      change(next);
      return commit(h, next, label, key);
    });
  }, []);
  const once = (key: string) => `${key}.${Date.now()}`;

  // GPU renderer, once.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no webgl2');
      rendererRef.current = new ProRenderer(canvas);
      setReady(true);
      // Focus the editor so its keys work straight away.
      rootRef.current?.focus({ preventScroll: true });
    } catch {
      setGpuError('Photo Editor Pro needs WebGL 2, which this browser has turned off or does not support.');
    }
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, []);

  const openBlob = useCallback(
    async (blob: Blob, name: string, opts: { quiet?: boolean; history?: History } = {}) => {
      const r = rendererRef.current;
      if (!r) return;
      setBusy('opening');
      try {
        const loaded = await loadBitmap(blob, Math.min(r.maxTextureSize, 8192), name);
        r.setSource(loaded.gpuSource, loaded.gpuSize);
        setPhoto(loaded);
        setHistory(opts.history || createHistory(defaultEdits(), opts.quiet ? 'Sample photo' : 'Opened'));
        setTool('hand');
        setCropDraft(null);
        setExtracted([]);
        if (!opts.quiet) showToast(`Opened ${name}. It stays on this device.`, 'success');
      } catch {
        showToast('Could not open that image.', 'error');
      } finally {
        setBusy('');
      }
    },
    [showToast]
  );

  // First open: a photo handed over by the free Photo Editor, otherwise the first sample. Runs once.
  const firstOpen = useRef(false);
  useEffect(() => {
    if (!ready || firstOpen.current) return;
    firstOpen.current = true;
    void (async () => {
      const handoff = await readProHandoff();
      if (handoff) {
        const slot: PhotoSlot = { id: `photo-${Date.now()}`, name: handoff.name, src: URL.createObjectURL(handoff.blob), blob: handoff.blob, history: null, snapshots: [] };
        let h = createHistory(defaultEdits(), 'From Photo Editor');
        if (handoff.lut) {
          setHandoffLut(handoff.lut);
          const e = defaultEdits();
          e.look = { id: HANDOFF_LOOK_ID, strength: 100 };
          h = commit(h, e, 'Photo Editor edits');
        }
        setSlots((all) => [slot, ...all]);
        setActiveId(slot.id);
        await openBlob(handoff.blob, handoff.name, { quiet: true, history: h });
        showToast(
          handoff.lut
            ? `${handoff.name} came over with its edits, as the look From Photo Editor. Its strength is under Looks.`
            : handoff.baked
              ? `${handoff.name} came over with its edits built in.`
              : `Opened ${handoff.name}.`,
          'success'
        );
        return;
      }
      fetch(SAMPLES[0].src)
        .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('sample'))))
        .then((blob) => void openBlob(blob, SAMPLES[0].name, { quiet: true }))
        .catch(() => undefined);
    })();
  }, [ready, openBlob, showToast]);

  // Track the stage size.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setStageSize({ w: Math.max(100, width), h: Math.max(100, height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frameSize = photo ? outputSize(photo.gpuSize, viewEdits.crop) : { w: 1, h: 1 };
  const framed = !cropping && frameActive(edits.frame);
  // How much bigger the framed card is than the photo; the same at any size.
  const cardRatio = useMemo(() => {
    if (!framed) return { w: 1, h: 1 };
    const l = frameLayout({ w: 1000, h: Math.round((1000 * frameSize.h) / frameSize.w) }, edits.frame);
    return { w: l.canvas.w / l.photo.w, h: l.canvas.h / l.photo.h };
  }, [framed, edits.frame, frameSize.w, frameSize.h]);
  const display = useMemo(() => {
    if (!photo) return { w: 0, h: 0 };
    if (zoom === '100') {
      const dpr = window.devicePixelRatio || 1;
      const full = outputSize(photo.size, viewEdits.crop);
      return { w: Math.round(full.w / dpr), h: Math.round(full.h / dpr) };
    }
    const pad = 48;
    const k = Math.min((stageSize.w - pad) / (frameSize.w * cardRatio.w), (stageSize.h - pad) / (frameSize.h * cardRatio.h));
    return { w: Math.max(1, Math.floor(frameSize.w * k)), h: Math.max(1, Math.floor(frameSize.h * k)) };
  }, [photo, zoom, stageSize, frameSize.w, frameSize.h, viewEdits.crop, cardRatio]);
  const card = useMemo(() => (framed && display.w ? frameLayout(display, edits.frame) : null), [framed, display, edits.frame]);

  // The frame's border, date and text, drawn around and over the live photo.
  useEffect(() => {
    const c = frameCanvasRef.current;
    if (!c || !card) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(card.canvas.w * dpr);
    c.height = Math.round(card.canvas.h * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFrame(ctx, null, card, edits.frame);
  }, [card, edits.frame]);

  // Redraws with the current view; the compare portal calls it every frame while it moves.
  const portal = useRef({ p: 0, phase: 0 });
  const drawView = useRef<() => void>(() => undefined);
  drawView.current = () => {
    const r = rendererRef.current;
    if (!r || !photo || !display.w) return;
    r.setView({
      split: split && !cropping ? 0.5 : -1,
      portal: cropping ? 0 : portal.current.p,
      portalPhase: portal.current.phase,
      clipping: clipping && !cropping,
      maskOverlay: tab === 'masks' && maskOverlay && !cropping ? edits.masks.findIndex((m) => m.id === maskId) : -1,
    });
    const dpr = window.devicePixelRatio || 1;
    // The GPU copy caps the useful resolution; drawing larger only costs time.
    const cap = Math.max(frameSize.w, frameSize.h) / Math.max(display.w, display.h);
    const k = Math.min(dpr, Math.max(1, cap));
    r.render(Math.max(1, Math.round(display.w * k)), Math.max(1, Math.round(display.h * k)));
  };

  // Draw on the next frame whenever anything that shows changes.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !photo || !display.w) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      r.setEdits(viewEdits, lut);
      drawView.current();
    });
    return () => cancelAnimationFrame(frame.current);
  }, [photo, viewEdits, lut, split, clipping, cropping, display.w, display.h, frameSize.w, frameSize.h, tab, maskOverlay, maskId]);

  // Hold to compare: the original opens out of the centre and closes back, from wherever it is.
  useEffect(
    () =>
      animatePortal(
        portal.current.p,
        peek ? 1 : 0,
        (p, phase) => {
          portal.current = { p, phase };
          drawView.current();
        },
        portal.current.phase
      ),
    [peek]
  );

  // Histogram, a beat after edits settle.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !photo) return;
    const t = window.setTimeout(() => {
      const s = outputSize(photo.gpuSize, edits.crop, 320);
      r.setEdits(edits, lut);
      const px = r.renderPixels(s.w, s.h);
      setHistogram(computeHistogram(px));
      setWaveform(computeWaveform(px, s.w, s.h));
      r.setEdits(viewEdits, lut);
    }, 140);
    return () => window.clearTimeout(t);
  }, [photo, edits, viewEdits, lut]);

  // Look thumbnails, once per photo.
  useEffect(() => {
    const r = rendererRef.current;
    if (!r || !photo) return;
    const t = window.setTimeout(() => {
      const base = defaultEdits();
      const s = outputSize(photo.gpuSize, base.crop, 120);
      const thumbs: Record<string, string> = {};
      for (const look of [{ id: 'none' }, ...LOOKS]) {
        const e = cloneEdits(base);
        e.look = { id: look.id, strength: 100 };
        r.setEdits(e, look.id === 'none' ? null : lookLut(look.id));
        thumbs[look.id] = pixelsToDataUrl(r.renderPixels(s.w, s.h), s.w, s.h);
      }
      setLookThumbs(thumbs);
      r.setEdits(viewEdits, lut);
    }, 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo]);

  // Crop tool: starts from the current crop and applies it on the way out.
  const startCrop = () => {
    setCropDraft({ x: edits.crop.x, y: edits.crop.y, w: edits.crop.w, h: edits.crop.h });
    setTool('crop');
  };
  const finishCrop = (keep: boolean) => {
    if (keep && cropDraft) {
      apply('Crop', 'crop.rect', (e) => {
        e.crop = { ...e.crop, ...cropDraft };
      });
    }
    setCropDraft(null);
    setTool('hand');
  };
  const chooseTool = (next: Tool) => {
    if (next === 'crop') return cropping ? finishCrop(true) : startCrop();
    if (cropping) finishCrop(true);
    setTool(next);
  };

  const turned = turnedSize(photo?.size || { w: 1, h: 1 }, edits.crop.turns);
  const cropAspect = (id: string) => {
    if (!photo || !cropDraft) return;
    const opt = CROP_ASPECTS.find((a) => a.id === id);
    if (!opt) return;
    const value = opt.value === -1 ? turned.w / turned.h : opt.value;
    apply('Crop ratio', once('crop.aspect'), (e) => {
      e.crop.aspect = value;
    });
    setCropDraft(fitAspect(cropDraft, value, turned));
  };
  const turn = (dir: 1 | -1) => {
    apply(dir > 0 ? 'Rotate right' : 'Rotate left', once('crop.turn'), (e) => {
      e.crop = { ...e.crop, turns: (e.crop.turns + (dir > 0 ? 1 : 3)) % 4, x: 0, y: 0, w: 1, h: 1, aspect: 0 };
    });
    if (cropping) setCropDraft({ x: 0, y: 0, w: 1, h: 1 });
  };

  // Clicks on the photo: the eyedropper and the white balance picker read what is shown.
  const sampleAt = (e: ReactMouseEvent<HTMLCanvasElement>): [number, number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const c = document.createElement('canvas');
    c.width = 5;
    c.height = 5;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(canvas, x - 2, y - 2, 5, 5, 0, 0, 5, 5);
    const d = ctx.getImageData(0, 0, 5, 5).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k];
    return [sum[0] / 25, sum[1] / 25, sum[2] / 25];
  };
  const onCanvasClick = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (pickingColor) {
      const rgb = sampleAt(e);
      setPickingColor(false);
      if (!rgb) return;
      const [r, g, b] = rgb.map((v) => v / 255);
      const mx = Math.max(r, g, b);
      const d = mx - Math.min(r, g, b);
      if (d < 0.04) return showToast('That spot has almost no color. Pick something more colorful.', 'error');
      let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = Math.round((((h * 60) % 360) + 360) % 360);
      apply('Range color', once('mask.pick'), (ed) => {
        const m = ed.masks.find((x) => x.id === maskId);
        if (m) m.hue = h;
      });
      return;
    }
    if (tool !== 'eyedropper' && tool !== 'wb') return;
    const rgb = sampleAt(e);
    if (!rgb) return;
    if (tool === 'eyedropper') {
      const hex = '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
      setActiveColor(hex);
      showToast(`Active color set to ${hex}`, 'success');
      return;
    }
    // White balance: solve Temp and Tint so the picked spot comes out neutral.
    const lin = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const m = whiteBalance(edits.color.temp, edits.color.tint);
    const s = lin.map((v, i) => Math.max(1e-4, v / m[i]));
    const t = (s[2] - s[0]) / (0.32 * s[0] + 0.42 * s[2]);
    const rb = (s[0] * (1 + 0.32 * t) + s[2] * (1 - 0.42 * t)) / 2;
    const g = (1 - rb / s[1]) / 0.22;
    apply('White balance', once('wb.pick'), (ed) => {
      ed.color.temp = Math.round(Math.max(-100, Math.min(100, t * 100)));
      ed.color.tint = Math.round(Math.max(-100, Math.min(100, g * 100)));
    });
    setTool('hand');
  };

  const runAuto = () => {
    const r = rendererRef.current;
    if (!r || !photo) return;
    // Measure with light at zero, so Auto gives the same answer every time.
    const probe = cloneEdits(edits);
    probe.light = defaultEdits().light;
    const s = outputSize(photo.gpuSize, probe.crop, 320);
    r.setEdits(probe, lut);
    const auto = autoTone(computeHistogram(r.renderPixels(s.w, s.h)));
    r.setEdits(viewEdits, lut);
    apply('Auto', once('auto'), (e) => {
      e.light = { ...e.light, ...auto };
    });
  };

  // Auto level: find the straighten angle from the photo's own lines.
  const autoLevel = () => {
    const r = rendererRef.current;
    if (!r || !photo) return;
    const probe = cloneEdits(edits);
    probe.crop = { ...probe.crop, x: 0, y: 0, w: 1, h: 1, angle: 0, perspV: 0, perspH: 0 };
    const s = outputSize(photo.gpuSize, probe.crop, 640);
    r.setEdits(probe, lut);
    const angle = autoLevelAngle(r.renderPixels(s.w, s.h), s.w, s.h);
    r.setEdits(viewEdits, lut);
    if (!angle) return showToast('It looks level already, or has no clear lines to level by.', 'info');
    apply('Auto level', once('crop.level'), (e) => (e.crop.angle = angle));
  };

  const addMask = (type: MaskType) => {
    if (!canAddMask(edits.masks, type)) return showToast('This photo has as many masks of that kind as it can hold.', 'error');
    const n = edits.masks.filter((m) => m.type === type).length + 1;
    const m = newMask(type, `${MASK_TYPE_LABELS[type]} ${n}`);
    apply(`Add ${m.name}`, once('mask.add'), (e) => {
      e.masks.push(m);
    });
    setMaskId(m.id);
    setTab('masks');
    if (cropping) finishCrop(true);
  };
  const changeMask = (label: string, key: string, fn: (m: Mask) => void) =>
    apply(label, `mask.${maskId}.${key}`, (e) => {
      const m = e.masks.find((x) => x.id === maskId);
      if (m) fn(m);
    });
  const selectedMask = edits.masks.find((m) => m.id === maskId) || null;

  const copySettings = () => {
    setCopied(cloneEdits(edits));
    showToast('Copied the develop settings. Paste them onto another photo.', 'success');
  };
  const pasteSettings = () => {
    if (!copied) return;
    apply('Paste settings', once('paste'), (e) => {
      Object.assign(e, copyGroups(e, copied, DEVELOP_GROUPS));
    });
  };
  const usePreset = (p: Preset) => apply(`Preset: ${p.name}`, once('preset'), (e) => Object.assign(e, applyPreset(e, p)));
  const takeSnapshot = () => {
    const at = new Date();
    const name = `Snapshot ${snapshots.length + 1}, ${at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    setSnapshots((list) => [...list, { id: `snap-${at.getTime()}`, name, edits: cloneEdits(edits) }]);
  };

  const extractPalette = () => {
    const r = rendererRef.current;
    if (!r || !photo) return;
    const s = outputSize(photo.gpuSize, edits.crop, 240);
    r.setEdits(edits, lut);
    const px = r.renderPixels(s.w, s.h);
    r.setEdits(viewEdits, lut);
    setExtracted(extractPaletteKMeans(px, s.w, s.h, 5).map((p) => p.hex.toUpperCase()));
  };

  const gradeWith = (hexes: string[], label: string) => {
    const g = gradeFromPalette(hexes);
    if (!g) return;
    apply(label, once('grade.palette'), (e) => {
      e.grade = g;
    });
  };

  const loadLut = async (file: File) => {
    if (file.size > MAX_LUT_BYTES) return showToast('That LUT file is too large.', 'error');
    try {
      const parsed = parseCubeLut(await file.text());
      setCustomLut({ ...parsed, title: parsed.title || file.name.replace(/\.cube$/i, '') });
      apply('LUT', once('look.lut'), (e) => {
        e.look = { id: 'cube:custom', strength: 100 };
      });
    } catch (err: any) {
      showToast(err?.message || 'Could not read that LUT.', 'error');
    }
  };
  const onLutFile = (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (file) void loadLut(file);
  };
  // Switching photos keeps the one on screen's edits in its slot, and brings the next one's back.
  const selectSlot = async (id: string) => {
    if (id === activeId || busy) return;
    const slot = slots.find((x) => x.id === id);
    if (!slot) return;
    setSlots((all) => all.map((x) => (x.id === activeId ? { ...x, history, snapshots } : x)));
    setActiveId(id);
    setSnapshots(slot.snapshots);
    try {
      let blob = slot.blob;
      if (!blob) {
        const res = await fetch(slot.src);
        if (!res.ok) throw new Error('fetch');
        blob = await res.blob();
      }
      await openBlob(blob, slot.name, { quiet: true, history: slot.history || undefined });
    } catch {
      showToast('Could not open that photo.', 'error');
    }
  };
  const addPhoto = (f: File) => {
    const name = f.name.replace(/\.[^.]+$/, '') || 'photo';
    const slot: PhotoSlot = { id: `photo-${Date.now()}`, name, src: URL.createObjectURL(f), blob: f, history: null, snapshots: [] };
    setSlots((all) => [...all.map((x) => (x.id === activeId ? { ...x, history, snapshots } : x)), slot]);
    setActiveId(slot.id);
    setSnapshots([]);
    void openBlob(f, name);
  };
  const onFile = (ev: ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (f) addPhoto(f);
  };
  const onDrop = (ev: DragEvent<HTMLDivElement>) => {
    ev.preventDefault();
    setDragOver(false);
    const f = ev.dataTransfer?.files?.[0];
    if (!f) return;
    if (/\.cube$/i.test(f.name)) return void loadLut(f);
    if (!/^image\//.test(f.type)) return showToast('Drop a PNG, JPEG, WebP, AVIF, GIF or BMP photo.', 'error');
    addPhoto(f);
  };

  const doExport = (s: ExportSettings) => {
    const r = rendererRef.current;
    if (!r || !photo) return;
    setBusy('exporting');
    // Let "Exporting…" paint before the full-size render holds the thread.
    window.setTimeout(async () => {
      // Export from the full-resolution photo when the GPU copy was scaled down and the full one fits.
      const swap = photo.full !== photo.gpuSource && Math.max(photo.size.w, photo.size.h) <= r.maxTextureSize;
      try {
        if (swap) r.setSource(photo.full, photo.size);
        const srcSize = swap ? photo.size : photo.gpuSize;
        let out = outputSize(srcSize, edits.crop, Math.min(s.longEdge || Infinity, r.maxTextureSize));
        if (out.w * out.h > MAX_EXPORT_PIXELS) {
          const k = Math.sqrt(MAX_EXPORT_PIXELS / (out.w * out.h));
          out = { w: Math.floor(out.w * k), h: Math.floor(out.h * k) };
        }
        r.setEdits(edits, lut);
        const px = r.renderPixels(out.w, out.h);
        let c = document.createElement('canvas');
        c.width = out.w;
        c.height = out.h;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('canvas');
        ctx.putImageData(new ImageData(new Uint8ClampedArray(px), out.w, out.h), 0, 0);
        if (frameActive(edits.frame)) {
          const layout = frameLayout(out, edits.frame);
          const fc = document.createElement('canvas');
          fc.width = layout.canvas.w;
          fc.height = layout.canvas.h;
          const fctx = fc.getContext('2d');
          if (!fctx) throw new Error('canvas');
          drawFrame(fctx, c, layout, edits.frame);
          c = fc;
          out = layout.canvas;
        }
        const blob: Blob | null = await new Promise((res) => c.toBlob(res, `image/${s.format}`, s.quality / 100));
        if (!blob) throw new Error('encode');
        const ext = s.format === 'jpeg' ? 'jpg' : s.format;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${photo.name}-edited.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
        setExportOpen(false);
        showToast(`Saved ${photo.name}-edited.${ext}, ${out.w} × ${out.h}`, 'success');
      } catch {
        showToast('Export failed. Try a smaller size.', 'error');
      } finally {
        if (swap) r.setSource(photo.gpuSource, photo.gpuSize);
        r.setEdits(viewEdits, lut);
        setBusy('');
      }
    }, 30);
  };

  const anyEdits = !isDefaultEdits(edits);
  const resetAll = async () => {
    if (!anyEdits) return;
    const ok = await openConfirm({
      title: 'Reset every edit?',
      message: 'This puts the photo back as it was opened. You can still undo it.',
      confirmLabel: 'Reset all',
      destructive: true,
    });
    if (ok) setHistory((h) => commit(h, defaultEdits(), 'Reset all', once('reset')));
  };
  const resetGroups = (label: string, groups: EditGroup[]) =>
    setHistory((h) => commit(h, groups.reduce((e, g) => resetGroup(e, g), currentEdits(h)), label, once('reset')));

  // Keys work while focus is anywhere in the editor (PrizmContext leaves them alone there).
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
    if (exportOpen) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    let handled = true;
    const brushing = tab === 'masks' && selectedMask?.type === 'brush';
    if (mod && e.shiftKey && k === 'c') copySettings();
    else if (mod && e.shiftKey && k === 'v') pasteSettings();
    else if (mod && k === 'z') setHistory((h) => (e.shiftKey ? redo(h) : undo(h)));
    else if (mod && k === 'y') setHistory(redo);
    else if (mod && e.shiftKey && k === 'e') {
      if (photo) setExportOpen(true);
    } else if (mod && e.shiftKey && k === 'l') runAuto();
    else if (mod && k === '0') setZoom('fit');
    else if (mod && k === '1') setZoom('100');
    else if (mod && e.key === '[') turn(-1);
    else if (mod && e.key === ']') turn(1);
    else if (mod || e.altKey) handled = false;
    else if (brushing && (e.key === '[' || e.key === ']')) setBrush((b) => ({ ...b, size: Math.max(1, Math.min(30, b.size + (e.key === ']' ? 1 : -1))) }));
    else if (k === 'k') addMask('brush');
    else if (k === 'm') addMask(e.shiftKey ? 'radial' : 'linear');
    else if (k === 'o' && tab === 'masks') setMaskOverlay((v) => !v);
    else if (k === 'v') chooseTool('hand');
    else if (k === 'c') chooseTool('crop');
    else if (k === 'w') chooseTool('wb');
    else if (k === 'i') chooseTool('eyedropper');
    else if (k === 'y') setSplit((s) => !s);
    else if (k === 'j') setClipping((s) => !s);
    else if (k === 'z') setZoom((z) => (z === 'fit' ? '100' : 'fit'));
    else if (e.key === '\\' || (e.key === ' ' && !target.closest('button, a, [role="slider"], [role="radio"], [role="option"]'))) {
      if (!e.repeat) setPeek(true);
    }
    else if (e.key === 'Enter' && cropping) finishCrop(true);
    else if (e.key === 'Escape' && pickingColor) setPickingColor(false);
    else if (e.key === 'Escape' && tool !== 'hand') {
      if (cropping) finishCrop(false);
      else setTool('hand');
    } else handled = false;
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  const onKeyUp = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === '\\' || e.key === ' ') setPeek(false);
  };
  // Letting go outside the window must not leave the original showing.
  useEffect(() => {
    const off = () => setPeek(false);
    window.addEventListener('blur', off);
    return () => window.removeEventListener('blur', off);
  }, []);

  const tools: { id: Tool; label: string; key: string; icon: typeof Hand }[] = [
    { id: 'hand', label: 'Move', key: 'V', icon: Hand },
    { id: 'crop', label: 'Crop and straighten', key: 'C', icon: Crop },
    { id: 'wb', label: 'White balance: click something neutral', key: 'W', icon: SunDim },
    { id: 'eyedropper', label: 'Pick a color into Prizm', key: 'I', icon: Pipette },
  ];

  const activeAspect =
    edits.crop.aspect === 0
      ? 'free'
      : Math.abs(edits.crop.aspect - turned.w / turned.h) < 1e-3
        ? 'original'
        : CROP_ASPECTS.find((a) => a.value > 0 && Math.abs(a.value - edits.crop.aspect) < 1e-3)?.id || 'free';

  const iconBtn =
    'w-10 h-10 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[var(--accent)]';
  const toggleOn = 'bg-[var(--panel)] text-[var(--text)]';
  const textLink = 'text-sm text-[var(--accent)] underline underline-offset-2 cursor-pointer';

  return (
    <div
      ref={rootRef}
      data-photo-pro=""
      tabIndex={-1}
      className="pro-editor outline-none grid grid-cols-[3rem_minmax(0,1fr)_22rem] grid-rows-[3rem_minmax(0,1fr)_6rem] h-[calc(100dvh-4rem)] min-h-[560px] border-t border-[var(--border)] bg-[var(--background)]"
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      <h1 className="sr-only">Photo Editor Pro</h1>

      {/* Top bar */}
      <div className="col-span-3 flex items-center gap-1 px-2 border-b border-[var(--border)] bg-[var(--surface)] prizm-ui-noselect">
        <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={onFile} />
        <input ref={lutFileRef} type="file" accept=".cube" className="hidden" onChange={onLutFile} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy !== '' || !!gpuError}
          className="inline-flex items-center gap-2 px-3 min-h-9 text-sm font-medium border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-50"
        >
          <Upload size={15} /> {busy === 'opening' ? 'Opening…' : 'Open photo'}
        </button>
        <div className="flex-1" />
        <button
          type="button"
          className={iconBtn}
          disabled={!canUndo(history)}
          onClick={() => setHistory(undo)}
          aria-label={`Undo (${MOD}+Z)`}
          title={`Undo ${history.entries[history.index]?.label || ''} (${MOD}+Z)`}
        >
          <Undo2 size={17} />
        </button>
        <button type="button" className={iconBtn} disabled={!canRedo(history)} onClick={() => setHistory(redo)} aria-label={`Redo (${MOD}+Shift+Z)`} title={`Redo (${MOD}+Shift+Z)`}>
          <Redo2 size={17} />
        </button>
        <span className="w-px h-6 bg-[var(--border)] mx-1" aria-hidden="true" />
        <button type="button" className={`${iconBtn} ${split ? toggleOn : ''}`} aria-pressed={split} onClick={() => setSplit((s) => !s)} title="Before and after side by side (Y)" aria-label="Before and after split (Y)">
          <Columns2 size={17} />
        </button>
        <button
          type="button"
          className={`${iconBtn} ${peek ? toggleOn : ''}`}
          onPointerDown={() => setPeek(true)}
          onPointerUp={() => setPeek(false)}
          onPointerLeave={() => setPeek(false)}
          aria-pressed={peek}
          title="Before and after: hold, or hold Space or \"
          aria-label="Hold to see the original (or hold Space)"
        >
          <Eye size={17} />
        </button>
        <button type="button" className={`${iconBtn} ${clipping ? toggleOn : ''}`} aria-pressed={clipping} onClick={() => setClipping((s) => !s)} title="Clipping warnings (J)" aria-label="Clipping warnings (J)">
          <TriangleAlert size={17} />
        </button>
        <div className="ml-1">
          <ProSegments
            label="Zoom"
            value={zoom}
            options={[
              { id: 'fit', label: 'Fit' },
              { id: '100', label: '100%' },
            ]}
            onChange={setZoom}
          />
        </div>
        <span className="w-px h-6 bg-[var(--border)] mx-1" aria-hidden="true" />
        <button
          type="button"
          onClick={runAuto}
          disabled={!photo}
          title={`Auto light (${MOD}+Shift+L)`}
          className="inline-flex items-center gap-1.5 px-3 min-h-9 text-sm text-[var(--text)] border border-[var(--border)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-50"
        >
          <Sparkles size={15} /> Auto
        </button>
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          disabled={!photo || busy !== ''}
          title={`Export (${MOD}+Shift+E)`}
          className="ml-1 inline-flex items-center gap-2 px-4 min-h-9 text-sm font-medium bg-[var(--accent)] text-[var(--accent-contrast)] hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <Download size={15} /> Export
        </button>
      </div>

      {/* Tool rail */}
      <nav aria-label="Tools" className="row-span-2 flex flex-col items-center gap-1 py-2 border-r border-[var(--border)] bg-[var(--surface)] prizm-ui-noselect">
        {tools.map((tl) => (
          <button
            key={tl.id}
            type="button"
            aria-pressed={tool === tl.id}
            onClick={() => chooseTool(tl.id)}
            title={`${tl.label} (${tl.key})`}
            aria-label={`${tl.label} (${tl.key})`}
            className={`${iconBtn} ${tool === tl.id ? 'bg-[var(--text)] text-[var(--background)] hover:bg-[var(--text)] hover:text-[var(--background)]' : ''}`}
          >
            <tl.icon size={18} />
          </button>
        ))}
      </nav>

      {/* Stage */}
      <div
        ref={stageRef}
        className={`relative overflow-auto bg-[var(--pro-stage)] ${dragOver ? 'outline-2 -outline-offset-4 outline-dashed outline-[var(--accent)]' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <div className="min-w-full min-h-full w-max h-max flex items-center justify-center p-6">
          <div ref={frameBoxRef} className="relative" style={{ width: card ? card.canvas.w : display.w || 1, height: card ? card.canvas.h : display.h || 1 }}>
            <div className="absolute" style={{ left: card ? card.photo.x : 0, top: card ? card.photo.y : 0, width: display.w || 1, height: display.h || 1 }}>
              <canvas
                ref={canvasRef}
                onClick={onCanvasClick}
                onMouseMove={(e) => {
                  const rgb = sampleAt(e);
                  if (rgb) setReadout({ r: Math.round(rgb[0]), g: Math.round(rgb[1]), b: Math.round(rgb[2]) });
                }}
                onMouseLeave={() => setReadout(null)}
                role="img"
                aria-label={photo ? `${photo.name}, edited` : 'No photo open'}
                className={`block w-full h-full ${tool === 'wb' || tool === 'eyedropper' || pickingColor ? 'cursor-crosshair' : ''}`}
              />
              {photo && !cropping && (peek || split) ? (
                <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-2 prizm-ui-noselect" aria-live="polite">
                  <span className="px-2 py-0.5 text-xs font-medium bg-[var(--pro-tag-bg)] text-[var(--pro-tag-text)]">Before</span>
                  {split && !peek ? <span className="px-2 py-0.5 text-xs font-medium bg-[var(--pro-tag-bg)] text-[var(--pro-tag-text)]">After</span> : null}
                </div>
              ) : null}
              {cropping && cropDraft && photo ? <CropOverlay rect={cropDraft} aspect={edits.crop.aspect} size={turned} onChange={setCropDraft} /> : null}
              {tab === 'masks' && selectedMask && !cropping && !pickingColor && photo && !peek ? (
                <MaskOverlay mask={selectedMask} view={{ x: edits.crop.x, y: edits.crop.y, w: edits.crop.w, h: edits.crop.h }} turned={turned} brush={brush} onChange={changeMask} />
              ) : null}
            </div>
            {card ? <canvas ref={frameCanvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full" /> : null}
            {card && tab === 'frame'
              ? edits.frame.texts.map((t, i) => (
                  <span
                    key={t.id}
                    title={`Drag to move text ${i + 1}`}
                    className="absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 bg-[var(--pro-crop)] border-2 border-[var(--pro-tag-bg)] cursor-move touch-none"
                    style={{ left: t.x * card.canvas.w, top: t.y * card.canvas.h }}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (!(e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) return;
                      const box = frameBoxRef.current?.getBoundingClientRect();
                      if (!box) return;
                      const x = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
                      const y = Math.max(0, Math.min(1, (e.clientY - box.top) / box.height));
                      apply('Move text', `frame.text.${t.id}.pos`, (ed) => {
                        const tx = ed.frame.texts.find((x2) => x2.id === t.id);
                        if (tx) {
                          tx.x = x;
                          tx.y = y;
                        }
                      });
                    }}
                  />
                ))
              : null}
          </div>
        </div>
        {gpuError ? (
          <p className="absolute inset-0 flex items-center justify-center p-8 text-center text-[var(--text-secondary)]">{gpuError}</p>
        ) : !photo ? (
          <p className="absolute inset-0 flex items-center justify-center text-[var(--text-secondary)]">
            <ImagePlus size={18} className="mr-2" /> Open or drop a photo
          </p>
        ) : null}
        {tool === 'wb' || tool === 'eyedropper' ? (
          <p className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 text-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
            {tool === 'wb' ? 'Click something that should be grey or white.' : 'Click a color to make it Prizm’s active color.'}
          </p>
        ) : pickingColor ? (
          <p className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 text-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
            Click the color the mask should select. Esc cancels.
          </p>
        ) : null}
      </div>

      {/* Panel */}
      <aside aria-label="Adjustments" className="row-start-2 row-span-2 col-start-3 overflow-y-auto border-l border-[var(--border)] bg-[var(--surface)]">
        <HistogramView histogram={histogram} />

        {cropping ? (
          <div className="p-4 space-y-4">
            <h2 className="text-sm font-medium text-[var(--text)]">Crop and straighten</h2>
            <ProSegments label="Aspect ratio" value={activeAspect} options={CROP_ASPECTS.map((a) => ({ id: a.id, label: a.label }))} onChange={cropAspect} />
            <ProSlider
              label="Straighten"
              value={edits.crop.angle}
              min={-45}
              max={45}
              step={0.1}
              format={(v) => `${v.toFixed(1)}°`}
              onChange={(v) => apply('Straighten', 'crop.angle', (e) => (e.crop.angle = Math.round(v * 10) / 10))}
            />
            <button
              type="button"
              onClick={autoLevel}
              className="inline-flex items-center gap-1.5 min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
            >
              <ScanLine size={13} aria-hidden="true" /> Auto level
            </button>
            <p className="pt-1 text-xs text-[var(--text-secondary)]">Perspective</p>
            <ProSlider label="Vertical" value={edits.crop.perspV} onChange={(v) => apply('Vertical perspective', 'crop.perspV', (e) => (e.crop.perspV = v))} />
            <ProSlider label="Horizontal" value={edits.crop.perspH} onChange={(v) => apply('Horizontal perspective', 'crop.perspH', (e) => (e.crop.perspH = v))} />
            <div className="flex gap-1">
              <button type="button" className={iconBtn} onClick={() => turn(-1)} aria-label={`Rotate left (${MOD}+[)`} title={`Rotate left (${MOD}+[)`}>
                <RotateCcw size={17} />
              </button>
              <button type="button" className={iconBtn} onClick={() => turn(1)} aria-label={`Rotate right (${MOD}+])`} title={`Rotate right (${MOD}+])`}>
                <RotateCw size={17} />
              </button>
              <button
                type="button"
                className={`${iconBtn} ${edits.crop.flipH ? toggleOn : ''}`}
                aria-pressed={edits.crop.flipH}
                onClick={() => apply('Flip', once('crop.flipH'), (e) => (e.crop.flipH = !e.crop.flipH))}
                aria-label="Flip horizontally"
                title="Flip horizontally"
              >
                <FlipHorizontal2 size={17} />
              </button>
              <button
                type="button"
                className={`${iconBtn} ${edits.crop.flipV ? toggleOn : ''}`}
                aria-pressed={edits.crop.flipV}
                onClick={() => apply('Flip', once('crop.flipV'), (e) => (e.crop.flipV = !e.crop.flipV))}
                aria-label="Flip vertically"
                title="Flip vertically"
              >
                <FlipVertical2 size={17} />
              </button>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => finishCrop(true)} className="flex-1 min-h-10 text-sm font-medium bg-[var(--text)] text-[var(--background)] cursor-pointer">
                Apply crop
              </button>
              <button
                type="button"
                onClick={() => {
                  setCropDraft({ x: 0, y: 0, w: 1, h: 1 });
                  apply('Reset crop', once('crop.reset'), (e) => (e.crop = defaultEdits().crop));
                }}
                className="px-4 min-h-10 text-sm border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
              >
                Reset
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">Enter applies the crop, Esc cancels it.</p>
          </div>
        ) : (
          <>
            <div role="tablist" aria-label="Panels" className="sticky top-0 z-10 flex border-b border-[var(--border)] bg-[var(--surface)] prizm-ui-noselect">
              {PANEL_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex-1 min-h-10 text-sm cursor-pointer border-b-2 -mb-px focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    tab === t.id ? 'border-[var(--text)] text-[var(--text)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div role="tabpanel" aria-label={PANEL_TABS.find((t) => t.id === tab)?.label}>
              {tab === 'develop' ? (
                <DevelopPanel
                  edits={edits}
                  apply={apply}
                  once={once}
                  resetGroups={resetGroups}
                  onPickNeutral={() => chooseTool('wb')}
                  activePalette={activePalette}
                  gradeWith={gradeWith}
                />
              ) : null}
              {tab === 'looks' ? (
                <>
            <ProSection title="Looks" defaultOpen edited={groupEdited(edits, 'look')} onReset={() => resetGroups('Look off', ['look'])}>
              <div className="grid grid-cols-3 gap-2">
                {[{ id: 'none', name: 'None', note: 'no look' }, ...LOOKS].map((look) => {
                  const on = edits.look.id === look.id;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => apply(look.id === 'none' ? 'Look off' : `Look: ${look.name}`, once('look.id'), (e) => (e.look = { id: look.id, strength: e.look.strength || 100 }))}
                      className={`text-left cursor-pointer border focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${on ? 'border-[var(--text)]' : 'border-transparent hover:border-[var(--border)]'}`}
                    >
                      <span className="block aspect-[4/3] bg-[var(--background)] overflow-hidden">
                        {lookThumbs[look.id] ? <img src={lookThumbs[look.id]} alt="" className="w-full h-full object-cover" draggable={false} /> : null}
                      </span>
                      <span className="block px-1 pt-1 text-xs text-[var(--text)] truncate">{look.name}</span>
                      <span className="block px-1 pb-1 text-xs text-[var(--text-secondary)] truncate">{look.note}</span>
                    </button>
                  );
                })}
                {handoffLut ? (
                  <button
                    type="button"
                    aria-pressed={edits.look.id === HANDOFF_LOOK_ID}
                    onClick={() => apply('Look: From Photo Editor', once('look.id'), (e) => (e.look = { id: HANDOFF_LOOK_ID, strength: 100 }))}
                    className={`text-left cursor-pointer border p-2 ${edits.look.id === HANDOFF_LOOK_ID ? 'border-[var(--text)]' : 'border-[var(--border)]'}`}
                  >
                    <span className="block text-xs text-[var(--text)] truncate">From Photo Editor</span>
                    <span className="block text-xs text-[var(--text-secondary)]">your free-editor edits</span>
                  </button>
                ) : null}
                {customLut ? (
                  <button
                    type="button"
                    aria-pressed={edits.look.id === 'cube:custom'}
                    onClick={() => apply('LUT', once('look.lut'), (e) => (e.look = { id: 'cube:custom', strength: 100 }))}
                    className={`text-left cursor-pointer border p-2 ${edits.look.id === 'cube:custom' ? 'border-[var(--text)]' : 'border-[var(--border)]'}`}
                  >
                    <span className="block text-xs text-[var(--text)] truncate">{customLut.title}</span>
                    <span className="block text-xs text-[var(--text-secondary)]">your LUT</span>
                  </button>
                ) : null}
              </div>
              {edits.look.id !== 'none' ? (
                <ProSlider label="Strength" value={edits.look.strength} min={0} max={100} defaultValue={100} onChange={(v) => apply('Look strength', 'look.strength', (e) => (e.look.strength = v))} />
              ) : null}
              <button type="button" onClick={() => lutFileRef.current?.click()} className={textLink}>
                Load a .cube LUT
              </button>
            </ProSection>

                  <ProSection title="Presets" defaultOpen>
                    <PresetsPanel edits={edits} userPresets={userPresets} setUserPresets={setUserPresets} onApply={usePreset} showToast={showToast} />
                  </ProSection>

            <ProSection title="Palette">
              <button
                type="button"
                onClick={extractPalette}
                disabled={!photo}
                className="min-h-9 px-3 text-sm border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-50"
              >
                Extract a palette from the photo
              </button>
              {extracted.length ? (
                <>
                  <ul className="flex" aria-label="Extracted colors">
                    {extracted.map((hex) => (
                      <li key={hex} className="flex-1">
                        <button
                          type="button"
                          title={`${hex}: make it the active color`}
                          aria-label={`${hex}, make it the active color`}
                          onClick={() => setActiveColor(hex)}
                          className="block w-full h-10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                          style={{ backgroundColor: hex }}
                        />
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(extracted);
                        showToast('Set as the active palette', 'success');
                      }}
                      className={textLink}
                    >
                      Use as the active palette
                    </button>
                    <button type="button" onClick={() => gradeWith(extracted, 'Grade from photo palette')} className={textLink}>
                      Grade with it
                    </button>
                  </div>
                </>
              ) : null}
            </ProSection>
                </>
              ) : null}
              {tab === 'masks' ? (
                <MasksPanel
                  edits={edits}
                  apply={apply}
                  once={once}
                  selectedId={maskId}
                  onSelect={setMaskId}
                  onAdd={addMask}
                  overlay={maskOverlay}
                  setOverlay={setMaskOverlay}
                  brush={brush}
                  setBrush={setBrush}
                  pickingColor={pickingColor}
                  setPickingColor={setPickingColor}
                />
              ) : null}
              {tab === 'frame' ? <FramePanel edits={edits} apply={apply} once={once} activeColor={activeColor} /> : null}
              {tab === 'history' ? (
                <div className="p-4 space-y-5">
                  <div className="space-y-2">
                    <h2 className="text-sm font-medium text-[var(--text)]">Settings</h2>
                    <div className="flex flex-wrap gap-1">
                      <button type="button" className="min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" onClick={copySettings} title={`Copy the develop settings (${MOD}+Shift+C)`}>
                        Copy settings
                      </button>
                      <button type="button" className="min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" disabled={!copied} onClick={pasteSettings} title={`Paste them onto this photo (${MOD}+Shift+V)`}>
                        Paste settings
                      </button>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">Copies light, color, detail, effects, curves, mixer, grading and look. Crop, masks and frame stay with their photo.</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-medium text-[var(--text)]">Snapshots</h2>
                      <button type="button" className="min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" onClick={takeSnapshot} disabled={!photo || snapshots.length >= 20}>
                        Take snapshot
                      </button>
                    </div>
                    {snapshots.length ? (
                      <ul className="space-y-0.5">
                        {snapshots.map((snap) => (
                          <li key={snap.id} className="flex items-center">
                            <button
                              type="button"
                              onClick={() => apply(snap.name, once('snapshot'), (e) => Object.assign(e, cloneEdits(snap.edits)))}
                              className="flex-1 text-left px-2 py-1.5 text-sm text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
                              title="Go back to this version"
                            >
                              {snap.name}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${snap.name}`}
                              title={`Delete ${snap.name}`}
                              onClick={() => setSnapshots((list) => list.filter((x) => x.id !== snap.id))}
                              className="px-2 min-h-8 text-xs text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                            >
                              Delete
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-[var(--text-secondary)]">A snapshot keeps this version, so you can try another and come back.</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-sm font-medium text-[var(--text)]">Steps</h2>
              <ol className="space-y-0.5 max-h-60 overflow-y-auto">
                {history.entries.map((entry, i) => (
                  <li key={`${i}-${entry.at}`}>
                    <button
                      type="button"
                      onClick={() => setHistory((h) => jumpTo(h, i))}
                      aria-current={i === history.index ? 'step' : undefined}
                      className={`w-full text-left px-2 py-1 text-sm cursor-pointer ${
                        i === history.index
                          ? 'bg-[var(--panel)] text-[var(--text)]'
                          : i > history.index
                            ? 'text-[var(--text-secondary)] opacity-60'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                    >
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ol>
                    <button type="button" onClick={resetAll} disabled={!anyEdits} className="text-sm text-[var(--danger)] underline underline-offset-2 cursor-pointer disabled:opacity-40">
                      Reset every edit
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </>
        )}
      </aside>

      {/* Photo strip */}
      <div className="row-start-3 col-start-2 flex items-center gap-3 px-4 border-t border-[var(--border)] bg-[var(--surface)] min-w-0">
        <ul className="flex items-center gap-2 min-w-0 overflow-x-auto py-2" aria-label="Photos">
          {slots.map((slot) => {
            const on = slot.id === activeId;
            return (
              <li key={slot.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => void selectSlot(slot.id)}
                  aria-current={on ? 'true' : undefined}
                  aria-label={`${slot.name}${on ? ', open' : ''}`}
                  title={slot.name}
                  className={`relative block h-16 border-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    on ? 'border-[var(--text)]' : 'border-transparent hover:border-[var(--border)]'
                  }`}
                >
                  <img src={slot.src} alt="" draggable={false} className="h-full w-auto max-w-28 object-cover" />
                  {on ? (
                    <span className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 text-xs font-medium text-left truncate bg-[var(--pro-tag-bg)] text-[var(--pro-tag-text)]">
                      {slot.name}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
          <li className="shrink-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy !== '' || !!gpuError}
              className="w-20 h-16 flex flex-col items-center justify-center gap-0.5 border border-dashed border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--text-secondary)] cursor-pointer disabled:opacity-50"
            >
              <Plus size={16} aria-hidden="true" /> Open
            </button>
          </li>
        </ul>
        <div className="flex-1" />
        {photo ? (
          <p className="shrink-0 text-right">
            <span className="block text-sm font-medium text-[var(--text)]">{photo.name}</span>
            <span className="block text-xs text-[var(--text-secondary)] font-mono tabular-nums">
              {photo.size.w} × {photo.size.h} px, 8-bit source, float pipeline
            </span>
          </p>
        ) : null}
      </div>

      <ExportDialog
        open={exportOpen}
        name={photo?.name || 'photo'}
        fullSize={photo ? outputSize(photo.size, edits.crop) : { w: 0, h: 0 }}
        busy={busy === 'exporting'}
        onClose={() => setExportOpen(false)}
        onExport={doExport}
      />
    </div>
  );
}
