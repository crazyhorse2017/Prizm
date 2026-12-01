import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  ClipboardPaste,
  Compass,
  Copy,
  Image,
  Link2,
  Loader2,
  Palette,
  Pipette,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { extractPaletteKMeans } from '../utils/imageQuantizer.ts';
import type { QuantizedColor } from '../utils/imageQuantizer.ts';
import {
  getAllColorFormats,
  normalizeHex,
  recommendedTextColor,
  rgbToHex,
} from '../utils/colorMath.ts';
import { COLOR_CATALOG, findSimilarColors } from '../data/colorCatalog.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import { firstUriFromList, imageNameFromUrl, looksLikeImageLink } from '../utils/imageLinks.ts';

const MAX_CANVAS_SIDE = 1200;
const LOUPE_GRID_SIZE = 9;
const LOUPE_HALF = 4;

interface LoupeCell {
  key: string;
  hex: string;
  outOfBounds: boolean;
  isCenter: boolean;
}

interface LoupeState {
  active: boolean;
  px: number;
  py: number;
  relX: number;
  relY: number;
  displayW: number;
  displayH: number;
  hex: string;
  cells: LoupeCell[];
}

function drawProceduralSampleArtwork(canvas: HTMLCanvasElement) {
  const width = 960;
  const height = 600;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  // Deep twilight gradient sky
  const skyGrad = ctx.createLinearGradient(0, 0, width, height * 0.7);
  skyGrad.addColorStop(0, '#0F172A');
  skyGrad.addColorStop(0.45, '#3B2D71');
  skyGrad.addColorStop(0.8, '#8B75C9');
  skyGrad.addColorStop(1, '#E58B72');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Luminous golden sun orb
  const sunGrad = ctx.createRadialGradient(710, 175, 12, 710, 175, 130);
  sunGrad.addColorStop(0, '#FFF2CC');
  sunGrad.addColorStop(0.45, '#E0AF68');
  sunGrad.addColorStop(1, 'rgba(224, 175, 104, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(710, 175, 130, 0, Math.PI * 2);
  ctx.fill();

  // Geometric prism facet overlays
  ctx.fillStyle = 'rgba(22, 168, 217, 0.34)';
  ctx.beginPath();
  ctx.moveTo(120, 80);
  ctx.lineTo(390, 220);
  ctx.lineTo(180, 390);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(229, 139, 114, 0.42)';
  ctx.beginPath();
  ctx.moveTo(390, 220);
  ctx.lineTo(540, 110);
  ctx.lineTo(590, 340);
  ctx.closePath();
  ctx.fill();

  // Rolling emerald & teal hills
  ctx.fillStyle = '#1A3B42';
  ctx.beginPath();
  ctx.moveTo(0, 370);
  ctx.quadraticCurveTo(260, 290, 520, 365);
  ctx.quadraticCurveTo(760, 430, width, 340);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  const mintGrad = ctx.createLinearGradient(0, 380, width, height);
  mintGrad.addColorStop(0, '#2E7D6B');
  mintGrad.addColorStop(0.6, '#65BFA5');
  mintGrad.addColorStop(1, '#12263A');
  ctx.fillStyle = mintGrad;
  ctx.beginPath();
  ctx.moveTo(0, 445);
  ctx.quadraticCurveTo(290, 515, 580, 430);
  ctx.quadraticCurveTo(800, 375, width, 455);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Crisp studio swatch pillars for clean pixel sampling
  const blocks = ['#E0AF68', '#8B75C9', '#65BFA5', '#E58B72', '#16A8D9', '#0B0F19'];
  blocks.forEach((hex, idx) => {
    const bx = 56 + idx * 54;
    const by = 486;
    ctx.fillStyle = hex;
    ctx.fillRect(bx, by, 44, 64);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 44, 64);
  });
}

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
/** The paste shortcut, as people on this device know it. */
const PASTE_SHORTCUT = IS_MAC ? '⌘V' : 'Ctrl+V';

/** Decodes an image (cors: ask the image's site for permission to read its pixels). */
function loadImageElement(src: string, cors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image could not be loaded.'));
    img.src = src;
  });
}

function readLoupePatch(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  px: number,
  py: number
): LoupeCell[] {
  const cells: LoupeCell[] = [];
  const x0 = Math.max(0, px - LOUPE_HALF);
  const y0 = Math.max(0, py - LOUPE_HALF);
  const x1 = Math.min(width - 1, px + LOUPE_HALF);
  const y1 = Math.min(height - 1, py + LOUPE_HALF);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const data = w > 0 && h > 0 ? ctx.getImageData(x0, y0, w, h).data : null;

  for (let dy = -LOUPE_HALF; dy <= LOUPE_HALF; dy++) {
    for (let dx = -LOUPE_HALF; dx <= LOUPE_HALF; dx++) {
      const gx = px + dx;
      const gy = py + dy;
      if (gx < 0 || gx >= width || gy < 0 || gy >= height || !data) {
        cells.push({ key: `${dx}_${dy}`, hex: '#0B0F19', outOfBounds: true, isCenter: dx === 0 && dy === 0 });
      } else {
        const idx = ((gy - y0) * w + (gx - x0)) * 4;
        const hex = rgbToHex({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
        cells.push({ key: `${dx}_${dy}`, hex, outOfBounds: false, isCenter: dx === 0 && dy === 0 });
      }
    }
  }
  return cells;
}

export function ImageEyedropperPage() {
  const {
    setActiveColor,
    setActivePalette,
    saveColorToAccount,
    setSavedPalettes,
    requireAuth,
    openCheckoutModal,
    navigate,
    showToast,
  } = usePrizm();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const loadSeqRef = useRef(0);

  const [imageMeta, setImageMeta] = useState({
    name: 'Sample Studio Artwork',
    width: 960,
    height: 600,
    isSample: true,
  });
  const [dragActive, setDragActive] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selectedHex, setSelectedHex] = useState('#8B75C9');
  const [recentSamples, setRecentSamples] = useState<string[]>([
    '#8B75C9',
    '#E0AF68',
    '#65BFA5',
    '#E58B72',
  ]);
  const [dominantPalette, setDominantPalette] = useState<QuantizedColor[]>([]);
  const [paletteTitle, setPaletteTitle] = useState('Image Extracted Palette');
  const [savingPalette, setSavingPalette] = useState(false);
  const [storageLimitError, setStorageLimitError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [loupe, setLoupe] = useState<LoupeState>({
    active: false,
    px: 0,
    py: 0,
    relX: 0,
    relY: 0,
    displayW: 1,
    displayH: 1,
    hex: '#8B75C9',
    cells: [],
  });

  const winWithDropper = typeof window !== 'undefined' ? (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex?: string }> } }) : null;
  const supportsNativeEyeDropper = Boolean(winWithDropper && typeof winWithDropper.EyeDropper === 'function');

  useEffect(() => {
    if (!copiedKey) return undefined;
    const timer = setTimeout(() => setCopiedKey(''), 1500);
    return () => clearTimeout(timer);
  }, [copiedKey]);

  const pushSampledColor = useCallback((hexValue: string) => {
    const norm = normalizeHex(hexValue);
    if (!norm) return;
    setSelectedHex(norm);
    setRecentSamples((prev) => [norm, ...prev.filter((c) => c !== norm)].slice(0, 14));
  }, []);

  const runKMeansExtraction = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const extracted = extractPaletteKMeans(imageData.data, canvas.width, canvas.height, 5);
    setDominantPalette(extracted);
    if (extracted[0]?.hex) {
      setSelectedHex(extracted[0].hex);
    }
  }, []);

  const loadSampleArtwork = useCallback(() => {
    loadSeqRef.current += 1;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setLoadError('');
    setStorageLimitError('');
    drawProceduralSampleArtwork(canvas);
    setImageMeta({
      name: 'Sample Studio Artwork',
      width: canvas.width,
      height: canvas.height,
      isSample: true,
    });
    setPaletteTitle('Sample Artwork Palette');
    runKMeansExtraction();
  }, [runKMeansExtraction]);

  useEffect(() => {
    loadSampleArtwork();
  }, [loadSampleArtwork]);

  /**
   * Draws a decoded image onto the sampling canvas (scaled to ≤ MAX_CANVAS_SIDE). Returns false when
   * the browser won't let the page read the pixels (a cross-site image without CORS), so the caller
   * can try another route.
   */
  const showImageOnCanvas = useCallback(
    (img: HTMLImageElement, name: string): boolean => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      const naturalW = Math.max(1, img.naturalWidth || img.width || 800);
      const naturalH = Math.max(1, img.naturalHeight || img.height || 600);
      const scale = Math.min(1, MAX_CANVAS_SIDE / Math.max(naturalW, naturalH));
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));
      // Check readability on a throwaway canvas first: once a canvas has held an unreadable
      // (cross-site) image it stays locked for good, and the eyedropper would stop working.
      const probe = document.createElement('canvas');
      probe.width = 1;
      probe.height = 1;
      const probeCtx = probe.getContext('2d');
      if (!probeCtx) return false;
      try {
        probeCtx.drawImage(img, 0, 0, 1, 1);
        probeCtx.getImageData(0, 0, 1, 1);
      } catch {
        return false;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const baseName = String(name || 'Image').replace(/\.[^.]+$/, '');
      setImageMeta({ name: name || 'Image', width: targetW, height: targetH, isSample: false });
      setPaletteTitle(`${baseName} Palette`.slice(0, 56));
      runKMeansExtraction();
      return true;
    },
    [runKMeansExtraction]
  );

  const processImageFile = useCallback(
    async (file: Blob | null | undefined, displayName?: string, successMessage?: string) => {
      if (!file) return;
      const name = displayName || (file as File).name || 'Pasted image';
      const looksLikeImage =
        file.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(name);
      if (!looksLikeImage) {
        setLoadError('Please choose a valid image file (PNG, JPG, WebP, SVG, or GIF).');
        showToast('Unsupported file type', 'error');
        return;
      }

      const seq = ++loadSeqRef.current;
      setLoadError('');
      setStorageLimitError('');
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageElement(objectUrl, false);
        if (seq !== loadSeqRef.current) return;
        if (!showImageOnCanvas(img, name)) throw new Error('unreadable');
        showToast(successMessage || `Loaded "${name}" locally (0 bytes uploaded)`, 'success');
      } catch {
        if (seq !== loadSeqRef.current) return;
        setLoadError('Could not decode this image in the browser.');
        showToast('Failed to read image file', 'error');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    },
    [showImageOnCanvas, showToast]
  );

  /**
   * Loads an image from a link. Tries the image's own site first (works when it allows cross-site
   * reads); otherwise fetches it through Prizm's image fetcher (/api/image-proxy), which only
   * returns verified raster images and stores nothing.
   */
  const loadImageFromUrl = useCallback(
    async (raw: string) => {
      const link = String(raw || '').trim();
      if (!link) return;
      // A pasted data: image link is decoded locally.
      if (/^data:image\/(png|jpe?g|webp|gif|bmp|avif);base64,/i.test(link)) {
        try {
          const blob = await (await fetch(link)).blob();
          await processImageFile(blob, 'Pasted image', 'Loaded pasted image');
        } catch {
          setLoadError('That image data could not be read.');
        }
        return;
      }
      let parsed: URL;
      try {
        parsed = new URL(link);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error('protocol');
      } catch {
        setLoadError('Paste a full image link that starts with https://');
        return;
      }

      const seq = ++loadSeqRef.current;
      setLoadError('');
      setStorageLimitError('');
      setUrlLoading(true);
      const name = imageNameFromUrl(parsed);
      try {
        // 1. Straight from the image's site (only works when it allows cross-site reads).
        try {
          const img = await loadImageElement(parsed.toString(), true);
          if (seq !== loadSeqRef.current) return;
          if (showImageOnCanvas(img, name)) {
            showToast(`Loaded "${name}" from link`, 'success');
            setUrlDraft('');
            return;
          }
        } catch {
          // Fall through to Prizm's image fetcher.
        }
        if (seq !== loadSeqRef.current) return;
        // 2. Through Prizm's image fetcher.
        const res = await fetch(`/api/image-proxy?url=${encodeURIComponent(parsed.toString())}`, {
          credentials: 'omit',
        });
        if (seq !== loadSeqRef.current) return;
        if (!res.ok) {
          let message = 'Could not load an image from that link.';
          try {
            message = ((await res.json()) as { error?: string })?.error || message;
          } catch {
            // keep default
          }
          setLoadError(message);
          showToast(message, 'error');
          return;
        }
        const blob = await res.blob();
        loadSeqRef.current -= 1; // processImageFile takes the next sequence number itself
        await processImageFile(blob, name, `Loaded "${name}" from link`);
        setUrlDraft('');
      } catch {
        if (seq === loadSeqRef.current) {
          setLoadError('Could not load an image from that link.');
          showToast('Could not load an image from that link.', 'error');
        }
      } finally {
        setUrlLoading(false);
      }
    },
    [processImageFile, showImageOnCanvas, showToast]
  );

  /** "Paste" button: reads an image (or an image link) from the clipboard. */
  const pasteFromClipboard = useCallback(async () => {
    const clip = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    try {
      if (clip && typeof clip.read === 'function') {
        const items = await clip.read();
        for (const item of items) {
          const type = item.types.find((t) => t.startsWith('image/'));
          if (type) {
            await processImageFile(await item.getType(type), 'Pasted image', 'Loaded image from clipboard');
            return;
          }
        }
      }
      if (clip && typeof clip.readText === 'function') {
        const text = (await clip.readText()).trim();
        if (looksLikeImageLink(text)) {
          await loadImageFromUrl(text);
          return;
        }
      }
      showToast('No image on the clipboard. Copy an image or an image link first.', 'warning');
    } catch {
      // Clipboard access blocked or unsupported (e.g. Firefox): the keyboard shortcut always works.
      showToast(`Press ${PASTE_SHORTCUT} to paste your image`, 'warning');
    }
  }, [loadImageFromUrl, processImageFile, showToast]);

  // Ctrl/⌘+V anywhere on the page pastes an image (or an image link). Typing in a text field is
  // left alone, except that pasting an image file there still loads it.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const data = e.clipboardData;
      if (!data) return;
      const file = Array.from(data.files || []).find((f) => f.type.startsWith('image/'));
      if (file) {
        e.preventDefault();
        void processImageFile(file, file.name && file.name !== 'image.png' ? file.name : 'Pasted image', 'Loaded image from clipboard');
        return;
      }
      const target = e.target as HTMLElement | null;
      const typing = Boolean(
        target && (target.closest('input, textarea, select') || target.isContentEditable)
      );
      if (typing) return;
      const text = (data.getData('text/plain') || '').trim();
      if (looksLikeImageLink(text)) {
        e.preventDefault();
        void loadImageFromUrl(text);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [loadImageFromUrl, processImageFile]);

  // Drag and drop anywhere on the page. The drop overlay appears only while something droppable
  // (files, or an image dragged from another tab) is being dragged over the window.
  useEffect(() => {
    let depth = 0;
    const droppable = (e: DragEvent) => {
      const types = Array.from(e.dataTransfer?.types || []);
      return types.includes('Files') || types.includes('text/uri-list');
    };
    const onEnter = (e: DragEvent) => {
      if (!droppable(e)) return;
      e.preventDefault();
      depth += 1;
      setDragActive(true);
    };
    const onOver = (e: DragEvent) => {
      if (!droppable(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };
    const onLeave = (e: DragEvent) => {
      if (!droppable(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragActive(false);
    };
    const onDrop = (e: DragEvent) => {
      if (!droppable(e)) return;
      e.preventDefault();
      depth = 0;
      setDragActive(false);
      const file = Array.from(e.dataTransfer?.files || [])[0];
      if (file) {
        void processImageFile(file);
        return;
      }
      const uri = firstUriFromList(e.dataTransfer?.getData('text/uri-list') || '');
      if (uri) void loadImageFromUrl(uri);
    };
    // Dragging stopped without a drop (Esc, or released outside the window).
    const onEnd = () => {
      depth = 0;
      setDragActive(false);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', onEnd);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', onEnd);
    };
  }, [loadImageFromUrl, processImageFile]);

  const inspectCanvasPointer = useCallback((clientX: number, clientY: number): LoupeState | null => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const relX = Math.min(rect.width, Math.max(0, clientX - rect.left));
    const relY = Math.min(rect.height, Math.max(0, clientY - rect.top));
    const px = Math.min(canvas.width - 1, Math.max(0, Math.floor((relX / rect.width) * canvas.width)));
    const py = Math.min(canvas.height - 1, Math.max(0, Math.floor((relY / rect.height) * canvas.height)));

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const pxData = ctx.getImageData(px, py, 1, 1).data;
    const hex = rgbToHex({ r: pxData[0], g: pxData[1], b: pxData[2] });
    const cells = readLoupePatch(ctx, canvas.width, canvas.height, px, py);

    return {
      active: true,
      px,
      py,
      relX,
      relY,
      displayW: rect.width,
      displayH: rect.height,
      hex,
      cells,
    };
  }, []);

  const handleCanvasMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const next = inspectCanvasPointer(e.clientX, e.clientY);
    if (next) setLoupe(next);
  };

  const handleCanvasClick = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const next = inspectCanvasPointer(e.clientX, e.clientY);
    if (!next) return;
    setLoupe(next);
    pushSampledColor(next.hex);
    showToast(`Sampled ${next.hex} at (${next.px}, ${next.py})`);
  };

  const handleNativeEyeDropper = async () => {
    if (!supportsNativeEyeDropper || !winWithDropper?.EyeDropper) return;
    try {
      const picker = new winWithDropper.EyeDropper();
      const result = await picker.open();
      const picked = normalizeHex(result?.sRGBHex || '');
      if (picked) {
        pushSampledColor(picked);
        showToast(`Screen EyeDropper sampled ${picked}`, 'success');
      }
    } catch {
      // User pressed Escape or cancelled native dropper
    }
  };

  const handleSaveExtractedPalette = async () => {
    const colors = dominantPalette.map((item) => item.hex).slice(0, 5);
    if (colors.length < 2) {
      showToast('Extract at least 2 colors before saving a palette.', 'error');
      return;
    }
    if (!requireAuth('Save extracted palettes to your personal Prizm cloud library.')) {
      return;
    }
    setSavingPalette(true);
    setStorageLimitError('');
    const trimmedTitle = paletteTitle.trim() || 'Image Extracted Palette';
    try {
      const res = await apiClient.savePalette({
        name: trimmedTitle,
        colors,
      });
      if (!res.ok) {
        if (res.code === 'STORAGE_LIMIT_REACHED' || res.data?.code === 'STORAGE_LIMIT_REACHED') {
          const msg =
            res.data?.error ||
            'Saved palette storage limit reached. Upgrade to Pro for up to 50 saved palettes and 200 colors.';
          setStorageLimitError(msg);
          showToast(msg, 'warning');
          openCheckoutModal('Storage limit reached. Upgrade to Pro to save up to 50 palettes and 200 colors.');
          return;
        }
        showToast(res.data?.error || 'Could not save extracted palette.', 'error');
        return;
      }
      setSavedPalettes(res.data?.savedPalettes || []);
      showToast(`Saved "${trimmedTitle}" palette`, 'success');
    } finally {
      setSavingPalette(false);
    }
  };

  const formats = useMemo(() => getAllColorFormats(selectedHex), [selectedHex]);
  const nearestCatalogMatch = useMemo(() => {
    const exact = COLOR_CATALOG.find((c) => normalizeHex(c.hex) === selectedHex);
    if (exact) return exact.name;
    return findSimilarColors(selectedHex, 1)[0]?.name || selectedHex;
  }, [selectedHex]);

  const extractedHexes = useMemo(
    () => dominantPalette.map((item) => item.hex),
    [dominantPalette]
  );

  const copyRow = async (key: string, label: string, value: string) => {
    await copyTextToClipboard(value);
    setCopiedKey(key);
    showToast(`Copied ${label}: ${value}`);
  };

  // Position loupe safely away from canvas edges
  const loupeFlipX = loupe.relX > loupe.displayW - 156;
  const loupeFlipY = loupe.relY > loupe.displayH - 170;

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-7xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] flex items-center gap-2.5">Image Eyedropper</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">Pick colors with a pixel loupe and pull the 5 main colors from any image. Images are read on your device; links that some sites block are fetched through Prizm and not stored.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
          {supportsNativeEyeDropper ? (
            <button
              type="button"
              onClick={handleNativeEyeDropper}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent)] cursor-pointer prizm-ui-noselect min-h-10"
            >
              <Pipette size={14} /> Native screen EyeDropper
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text-secondary)] prizm-ui-noselect">
              <Sparkles size={13} className="text-[var(--accent)]" />
              Universal Canvas Pixel Loupe works natively in all browsers (Safari / Firefox / Chromium)
            </span>
          )}

          <button
            type="button"
            onClick={loadSampleArtwork}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Image size={14} /> Load sample artwork
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Upload size={14} /> Choose image
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processImageFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Drop Zone + Interactive Canvas & 9x9 Loupe */}
        <div className="xl:col-span-8 space-y-5">
          {/* Image sources: link, paste, file. (Drag and drop works anywhere on the page.) */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void loadImageFromUrl(urlDraft);
              }}
            >
              <div className="relative flex-1 min-w-[200px]">
                <Link2
                  size={14}
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                />
                <input
                  type="url"
                  inputMode="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="Paste an image link (https://…)"
                  aria-label="Image link"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!urlDraft.trim() || urlLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 prizm-ui-noselect min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                {urlLoading ? <Loader2 size={14} className="animate-spin motion-reduce:animate-none" /> : <Image size={14} />}
                {urlLoading ? 'Loading…' : 'Load Link'}
              </button>
              <button
                type="button"
                onClick={() => void pasteFromClipboard()}
                title={`Paste an image or image link (${PASTE_SHORTCUT})`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
              >
                <ClipboardPaste size={14} /> Paste
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
              >
                <Upload size={14} /> Browse file
              </button>
            </form>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <span className="font-medium text-[var(--text)]">No need to save the image first:</span> press{' '}
              <kbd className="px-1.5 py-0.5 rounded-md border border-[var(--border)] bg-[var(--panel)] font-mono text-xs text-[var(--text)]">
                {PASTE_SHORTCUT}
              </kbd>{' '}
              to paste a copied image, paste an image link above, or drag an image (or a picture from another tab) anywhere
              onto this page.
            </p>

            <div className="text-xs text-[var(--text-secondary)] truncate border-t border-[var(--border)]/70 pt-2.5">
              Active canvas: <span className="font-medium text-[var(--text)]">{imageMeta.name}</span> ({imageMeta.width}&times;{imageMeta.height}px, capped &le; {MAX_CANVAS_SIDE}px)
            </div>
          </div>

          {/* Drop overlay: only shown while an image is being dragged over the page. */}
          {dragActive ? (
            <div
              aria-hidden="true"
              className="fixed inset-0 z-[65] pointer-events-none flex items-center justify-center p-6 bg-black/55 backdrop-blur-sm prizm-ui-noselect"
            >
              <div className="w-full max-w-xl rounded-3xl border-2 border-dashed border-[var(--accent)] bg-[var(--surface)]/95 shadow-2xl px-8 py-12 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                  <Upload size={26} />
                </div>
                <div className="text-lg font-bold text-[var(--text)]">Drop to inspect this image</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  PNG, JPG, WebP, GIF, SVG, or a picture dragged from another tab. Files never leave your device.
                </div>
              </div>
            </div>
          ) : null}
          {/* Screen readers hear when dragging starts. */}
          <div className="sr-only" aria-live="polite">
            {dragActive ? 'Drop the image anywhere to load it.' : ''}
          </div>

          {loadError && (
            <div
              className="p-3.5 rounded-2xl border border-prizm-status-danger text-xs prizm-status-danger flex items-center gap-2"
              style={{ backgroundColor: 'color-mix(in srgb, var(--status-danger) 12%, transparent)' }}
            >
              <AlertCircle size={15} className="shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {/* Interactive Canvas Stage */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] prizm-ui-noselect">
              <span>Move cursor to inspect 9&times;9 pixel loupe, Click anywhere to sample color</span>
              {loupe.active && (
                <span className="font-mono font-medium text-[var(--text)]">
                  px ({loupe.px}, {loupe.py}), {loupe.hex}
                </span>
              )}
            </div>

            <div className="rounded-2xl overflow-hidden outline outline-1 -outline-offset-1 outline-[var(--border)] bg-[var(--background)] flex items-center justify-center p-2">
              <div className="relative inline-block max-w-full">
                <canvas
                  ref={canvasRef}
                  onPointerMove={handleCanvasMove}
                  onPointerLeave={() => setLoupe((prev) => ({ ...prev, active: false }))}
                  onClick={handleCanvasClick}
                  aria-label="Interactive image color sampling canvas"
                  className="max-w-full max-h-[520px] w-auto h-auto block cursor-crosshair select-none rounded-xl"
                />

                {/* 9x9 Magnified Pixel Loupe Overlay */}
                {loupe.active && loupe.cells.length === LOUPE_GRID_SIZE * LOUPE_GRID_SIZE && (
                  <div
                    className="pointer-events-none absolute z-20 rounded-2xl bg-[var(--panel)]/95 p-2 shadow-2xl prizm-ui-noselect"
                    style={{
                      left: Math.max(8, loupe.relX + (loupeFlipX ? -144 : 18)),
                      top: Math.max(8, loupe.relY + (loupeFlipY ? -156 : 18)),
                    }}
                  >
                    <div
                      className="grid gap-0 rounded-xl overflow-hidden border border-[var(--border)]"
                      style={{
                        gridTemplateColumns: `repeat(${LOUPE_GRID_SIZE}, 12px)`,
                        gridTemplateRows: `repeat(${LOUPE_GRID_SIZE}, 12px)`,
                      }}
                    >
                      {loupe.cells.map((cell) => (
                        <div
                          key={cell.key}
                          style={{
                            backgroundColor: cell.hex,
                            opacity: cell.outOfBounds ? 0.35 : 1,
                          }}
                          className={
                            cell.isCenter
                              ? 'ring-2 ring-white outline outline-1 outline-black relative z-10'
                              : 'border-[0.5px] border-black/15'
                          }
                        />
                      ))}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs font-mono font-bold text-[var(--text)]">
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-white/25"
                          style={{ backgroundColor: loupe.hex }}
                        />
                        {loupe.hex}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {loupe.px},{loupe.py}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Sampled Swatches Strip */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between prizm-ui-noselect">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Recent Sampled Swatches ({recentSamples.length})
                </span>
                {recentSamples.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRecentSamples([])}
                    className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer prizm-ui-noselect"
                  >
                    Clear strip
                  </button>
                )}
              </div>

              {recentSamples.length === 0 ? (
                <div className="text-xs text-[var(--text-secondary)] py-2">
                  Click pixels on the canvas or use the Native Screen EyeDropper to build your sampled swatch strip.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentSamples.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSelectedHex(hex)}
                      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-mono cursor-pointer transition-all prizm-ui-noselect min-h-10 ${
                        selectedHex === hex
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)] font-bold'
                          : 'border-[var(--border)] bg-[var(--background)] text-[var(--text)] hover:border-[var(--accent)]'
                      }`}>
                      <span
                        className="w-4 h-4 rounded-md border border-white/15 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="select-text">{hex}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right: Selected Pixel Card + K-Means (k = 5) Palette Panel */}
        <aside className="xl:col-span-4 space-y-6">
          {/* Selected Pixel Card */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div
              className="p-5 min-h-[116px] flex flex-col justify-between"
              style={{ backgroundColor: selectedHex, color: recommendedTextColor(selectedHex) }}
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider prizm-ui-noselect">
                <span>Selected pixel</span>
                <span className="px-2 py-0.5 rounded-full prizm-swatch-chip">{nearestCatalogMatch}</span>
              </div>
              <div className="text-2xl font-mono font-bold tracking-tight select-text">
                {selectedHex}
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2">
                {[
                  { key: 'hex', label: 'HEX', value: formats.strings.hex },
                  { key: 'rgb', label: 'RGB', value: formats.strings.rgb },
                  { key: 'hsl', label: 'HSL', value: formats.strings.hsl },
                  { key: 'oklch', label: 'OKLCH', value: formats.strings.oklch },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] mr-2 prizm-ui-noselect">
                        {row.label}
                      </span>
                      <code className="font-mono text-xs text-[var(--text)] select-text">
                        {row.value}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyRow(row.key, row.label, row.value)}
                      aria-label={`Copy ${row.label}`}
                      className="p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer shrink-0 prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      {copiedKey === row.key ? <Check size={13} className="prizm-status-success" /> : <Copy size={13} />}
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 prizm-ui-noselect">
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(selectedHex);
                    navigate('explorer');
                  }}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
                >
                  <Compass size={13} /> Explore
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(selectedHex);
                    showToast(`Active color set to ${selectedHex}`);
                  }}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
                >
                  <Pipette size={13} /> Set active
                </button>
                <button
                  type="button"
                  onClick={() => saveColorToAccount(selectedHex, nearestCatalogMatch)}
                  className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  <Bookmark size={13} /> Save
                </button>
              </div>
            </div>
          </section>

          {/* K-Means (k = 5) Dominant Palette Panel */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
                  <Palette size={17} className="text-[var(--accent)]" /> K-Means Dominant Palette
                </h2>
                <p className="text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                  Top <code className="font-mono">k = 5</code> quantized color clusters by pixel share.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  runKMeansExtraction();
                  showToast('Re-extracted K-Means palette');
                }}
                title="Re-extract dominant colors"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
              >
                <RotateCcw size={13} /> Re-extract
              </button>
            </div>

            <div className="space-y-2.5">
              {dominantPalette.length === 0 ? (
                <div className="p-4 rounded-2xl bg-[var(--panel)] text-xs text-[var(--text-secondary)] text-center">
                  Load an image to compute its 5 dominant colors.
                </div>
              ) : (
                dominantPalette.map((cluster, idx) => {
                  const pct = Math.max(1, Math.round(cluster.share * 1000) / 10);
                  return (
                    <div
                      key={`${cluster.hex}_${idx}`}
                      className="p-3 rounded-2xl bg-[var(--panel)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => pushSampledColor(cluster.hex)}
                            aria-label={`Select cluster color ${cluster.hex}`}
                            className="w-10 h-10 outline outline-1 -outline-offset-1 outline-[var(--border)] shrink-0 cursor-pointer prizm-ui-noselect"
                            style={{ backgroundColor: cluster.hex }}
                          />
                          <div className="min-w-0">
                            <code className="block font-mono text-xs font-bold text-[var(--text)] select-text">
                              {cluster.hex}
                            </code>
                            <span className="text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                              Cluster #{idx + 1}, {pct}% share
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => copyRow(`kmeans_${idx}`, 'HEX', cluster.hex)}
                          aria-label={`Copy ${cluster.hex}`}
                          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
                        >
                          {copiedKey === `kmeans_${idx}` ? (
                            <Check size={13} className="prizm-status-success" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </div>

                      <div className="h-2 rounded-full bg-[var(--panel)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(4, Math.round(cluster.share * 100)))}%`,
                            backgroundColor: cluster.hex,
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div>
              <label
                htmlFor="eyedropper-palette-title"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1 prizm-ui-noselect"
              >
                Palette name
              </label>
              <input
                id="eyedropper-palette-title"
                type="text"
                value={paletteTitle}
                onChange={(e) => setPaletteTitle(e.target.value)}
                maxLength={60}
                className="w-full px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {storageLimitError && (
              <div className="p-3.5 rounded-2xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] space-y-2.5 prizm-ui-noselect">
                <div className="flex items-start gap-2 text-xs text-[var(--text)]">
                  <AlertCircle size={15} className="shrink-0 text-[var(--crown-gold)] mt-0.5" />
                  <span>{storageLimitError}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(
                      'Upgrade to Prizm Pro to save up to 50 palettes and 200 colors.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--crown-gold)]/50 text-xs font-medium text-[var(--text)] hover:border-[var(--crown-gold)] cursor-pointer prizm-ui-noselect min-h-10"
                >
                  <CrownBadge label="Pro" size={12} />
                  <span>Upgrade for 50 Saved Palettes</span>
                </button>
              </div>
            )}

            <div className="space-y-2 pt-1 prizm-ui-noselect">
              <button
                type="button"
                disabled={extractedHexes.length < 2}
                onClick={() => {
                  setActivePalette(extractedHexes);
                  showToast('Loaded extracted palette to workspace', 'success');
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer disabled:opacity-50 prizm-ui-noselect min-h-10"
              >
                Load active palette
              </button>
              <button
                type="button"
                disabled={extractedHexes.length < 2}
                onClick={() => {
                  setActivePalette(extractedHexes);
                  navigate('palette-maker');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer disabled:opacity-50 prizm-ui-noselect min-h-10"
              >
                <Sliders size={13} /> Open in Palette Maker
              </button>
              <button
                type="button"
                disabled={extractedHexes.length < 2 || savingPalette}
                onClick={handleSaveExtractedPalette}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 prizm-ui-noselect min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                <Bookmark size={13} /> {savingPalette ? 'Saving...' : 'Save Palette'}
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
