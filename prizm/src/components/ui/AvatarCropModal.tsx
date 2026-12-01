import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Crop, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AVATAR_BORDER_RADIUS_PERCENT,
  AVATAR_MAX_ZOOM,
  AVATAR_MIN_ZOOM,
  computeCropLayout,
  renderCroppedAvatarDataUrl,
} from '../../utils/avatarGenerator.ts';
import { CustomSlider } from './CustomSlider.tsx';

export interface AvatarCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  fileName?: string;
  onCancel: () => void;
  onApply: (croppedDataUrl: string) => void;
}

const DEFAULT_STAGE_SIZE = 304;
const DEFAULT_CROP_SIZE = 240;
const CROP_STAGE_RATIO = DEFAULT_CROP_SIZE / DEFAULT_STAGE_SIZE;
const LIVE_SILHOUETTE_SIZE = 32;

const FRAME_ANCHORS = [
  'top-0 left-0 -translate-x-1/2 -translate-y-1/2',
  'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2',
  'top-0 right-0 translate-x-1/2 -translate-y-1/2',
  'top-1/2 right-0 translate-x-1/2 -translate-y-1/2',
  'bottom-0 right-0 translate-x-1/2 translate-y-1/2',
  'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2',
  'bottom-0 left-0 -translate-x-1/2 translate-y-1/2',
  'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2',
];

export function AvatarCropModal({
  isOpen,
  imageSrc,
  fileName,
  onCancel,
  onApply,
}: AvatarCropModalProps) {
  const [zoom, setZoom] = useState<number>(AVATAR_MIN_ZOOM);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [applying, setApplying] = useState<boolean>(false);
  const [stageSize, setStageSize] = useState<number>(DEFAULT_STAGE_SIZE);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const backdropPointerDownRef = useRef<boolean>(false);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const zoomRef = useRef<number>(AVATAR_MIN_ZOOM);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const imageSizeRef = useRef<{ width: number; height: number } | null>(null);
  const cropSize = Math.round(stageSize * CROP_STAGE_RATIO);
  const inset = (stageSize - cropSize) / 2;
  const cropSizeRef = useRef<number>(cropSize);
  cropSizeRef.current = cropSize;

  const isModalVisible = Boolean(isOpen && imageSrc && typeof document !== 'undefined');

  const updatePanClamped = useCallback((nextX: number, nextY: number) => {
    const imgSize = imageSizeRef.current;
    if (!imgSize) return;
    const clampedLayout = computeCropLayout({
      imageWidth: imgSize.width,
      imageHeight: imgSize.height,
      cropSize: cropSizeRef.current,
      zoom: zoomRef.current,
      panX: nextX,
      panY: nextY,
    });
    const nextPan = { x: clampedLayout.panX, y: clampedLayout.panY };
    panRef.current = nextPan;
    setPan(nextPan);
  }, []);

  const updateZoomAndClampPan = useCallback((nextZoom: number) => {
    const clampedZoom = Number(
      Math.min(AVATAR_MAX_ZOOM, Math.max(AVATAR_MIN_ZOOM, nextZoom)).toFixed(4)
    );
    zoomRef.current = clampedZoom;
    setZoom(clampedZoom);

    const imgSize = imageSizeRef.current;
    if (!imgSize) return;
    const clampedLayout = computeCropLayout({
      imageWidth: imgSize.width,
      imageHeight: imgSize.height,
      cropSize: cropSizeRef.current,
      zoom: clampedZoom,
      panX: panRef.current.x,
      panY: panRef.current.y,
    });
    const nextPan = { x: clampedLayout.panX, y: clampedLayout.panY };
    panRef.current = nextPan;
    setPan(nextPan);
  }, []);

  const handleResetView = useCallback(() => {
    zoomRef.current = AVATAR_MIN_ZOOM;
    panRef.current = { x: 0, y: 0 };
    setZoom(AVATAR_MIN_ZOOM);
    setPan({ x: 0, y: 0 });
  }, []);

  // Load imageSrc cleanly whenever modal opens or image changes
  useEffect(() => {
    if (!isOpen || !imageSrc) {
      loadedImgRef.current = null;
      imageSizeRef.current = null;
      dragRef.current = null;
      return;
    }

    let cancelled = false;
    loadedImgRef.current = null;
    imageSizeRef.current = null;
    dragRef.current = null;
    zoomRef.current = AVATAR_MIN_ZOOM;
    panRef.current = { x: 0, y: 0 };
    setZoom(AVATAR_MIN_ZOOM);
    setPan({ x: 0, y: 0 });
    setImageSize(null);
    setError('');
    setApplying(false);
    setLoading(true);

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (width <= 0 || height <= 0) {
        setLoading(false);
        setError('Selected file could not be decoded as a valid image.');
        return;
      }
      loadedImgRef.current = img;
      const dims = { width, height };
      imageSizeRef.current = dims;
      setImageSize(dims);
      setLoading(false);
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoading(false);
      setError('Selected file could not be decoded as an image.');
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [isOpen, imageSrc]);

  // Save trigger focus on open, focus stage/close button, and restore focus on close/unmount
  useEffect(() => {
    if (!isModalVisible) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const rafId = window.requestAnimationFrame(() => {
      if (stageRef.current && stageRef.current.tabIndex >= 0) {
        stageRef.current.focus();
      } else {
        closeBtnRef.current?.focus();
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [isModalVisible]);

  // Move focus to close button if image decoding fails while stage held focus
  useEffect(() => {
    if (!isModalVisible || !error) return;
    if (document.activeElement === stageRef.current || !dialogRef.current?.contains(document.activeElement)) {
      closeBtnRef.current?.focus();
    }
  }, [isModalVisible, error]);

  // Keep stage dimensions exact (304px desktop, scaled proportionally on narrow mobile)
  useEffect(() => {
    if (!isModalVisible) return;
    const el = stageRef.current;
    if (!el) return;

    const syncStageSize = () => {
      const measured = Math.round(el.clientWidth);
      if (measured <= 0) return;
      const clamped = Math.max(120, Math.min(DEFAULT_STAGE_SIZE, measured));
      const nextCropSize = Math.round(clamped * CROP_STAGE_RATIO);
      cropSizeRef.current = nextCropSize;
      setStageSize((prev) => (prev === clamped ? prev : clamped));

      const imgSize = imageSizeRef.current;
      if (imgSize) {
        const clampedLayout = computeCropLayout({
          imageWidth: imgSize.width,
          imageHeight: imgSize.height,
          cropSize: nextCropSize,
          zoom: zoomRef.current,
          panX: panRef.current.x,
          panY: panRef.current.y,
        });
        const nextPan = { x: clampedLayout.panX, y: clampedLayout.panY };
        panRef.current = nextPan;
        setPan(nextPan);
      }
    };

    syncStageSize();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncStageSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isModalVisible, imageSrc]);

  // Escape dismissal & Tab / Shift+Tab focus trap inside modal dialog
  useEffect(() => {
    if (!isModalVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
        return;
      }

      if (e.key === 'Tab') {
        const dialogEl = dialogRef.current;
        if (!dialogEl) return;
        const focusables = Array.from(
          dialogEl.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => {
          if (el.getAttribute('aria-disabled') === 'true') return false;
          if (el.offsetParent === null && el.getClientRects().length === 0) return false;
          return true;
        });

        if (focusables.length === 0) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;

        if (e.shiftKey) {
          if (!active || !dialogEl.contains(active) || active === first) {
            e.preventDefault();
            e.stopPropagation();
            last.focus();
          }
        } else {
          if (!active || !dialogEl.contains(active) || active === last) {
            e.preventDefault();
            e.stopPropagation();
            first.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isModalVisible, onCancel]);

  // Non-passive wheel listener on crop stage for smooth zoom without scroll bleed
  useEffect(() => {
    if (!isModalVisible) return;
    const el = stageRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!imageSizeRef.current) return;
      const normalizedDeltaY = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const delta = -normalizedDeltaY * 0.0018;
      if (!Number.isFinite(delta) || delta === 0) return;
      updateZoomAndClampPan(zoomRef.current + delta);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [isModalVisible, imageSrc, updateZoomAndClampPan]);

  const layout = useMemo(
    () =>
      computeCropLayout({
        imageWidth: imageSize?.width || 0,
        imageHeight: imageSize?.height || 0,
        cropSize,
        zoom,
        panX: pan.x,
        panY: pan.y,
      }),
    [imageSize, cropSize, zoom, pan]
  );

  // Keep panRef synced to clamped layout so pointer/wheel updates never drift
  panRef.current = { x: layout.panX, y: layout.panY };

  const miniPreviewLayout = useMemo(() => {
    if (!imageSize || cropSize <= 0) return null;
    const ratio = LIVE_SILHOUETTE_SIZE / cropSize;
    return computeCropLayout({
      imageWidth: imageSize.width,
      imageHeight: imageSize.height,
      cropSize: LIVE_SILHOUETTE_SIZE,
      zoom,
      panX: layout.panX * ratio,
      panY: layout.panY * ratio,
    });
  }, [imageSize, cropSize, zoom, layout.panX, layout.panY]);

  if (!isModalVisible) return null;

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!imageSize || error) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: layout.panX,
      startPanY: layout.panY,
    };
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    if (e.pointerType === 'mouse' && e.buttons !== 1) return;
    const dx = e.clientX - active.startX;
    const dy = e.clientY - active.startY;
    updatePanClamped(active.startPanX + dx, active.startPanY + dy);
  };

  const endStageDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  const handleStageKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!imageSize || error) return;
    const step = e.shiftKey ? 16 : 4;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      updatePanClamped(layout.panX - step, layout.panY);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      updatePanClamped(layout.panX + step, layout.panY);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      updatePanClamped(layout.panX, layout.panY - step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      updatePanClamped(layout.panX, layout.panY + step);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      e.stopPropagation();
      updateZoomAndClampPan(zoomRef.current + 0.1);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      e.stopPropagation();
      updateZoomAndClampPan(zoomRef.current - 0.1);
    } else if (e.key === '0') {
      e.preventDefault();
      e.stopPropagation();
      handleResetView();
    }
  };

  const handleApply = () => {
    const img = loadedImgRef.current;
    if (!img || !imageSize || error || applying) return;
    setApplying(true);
    try {
      const dataUrl = renderCroppedAvatarDataUrl(img, layout, 256);
      onApply(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export cropped avatar.');
    } finally {
      setApplying(false);
    }
  };

  const isDefaultView =
    Math.abs(zoom - AVATAR_MIN_ZOOM) < 0.005 &&
    Math.abs(layout.panX) < 0.5 &&
    Math.abs(layout.panY) < 0.5;

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm prizm-ui-noselect"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-avatar-crop-title"
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const shouldCancel = e.target === e.currentTarget && backdropPointerDownRef.current;
        backdropPointerDownRef.current = false;
        if (shouldCancel) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-5 sm:p-6 prizm-modal-enter"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation();
        }}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Crop size={19} />
            </div>
            <div className="min-w-0">
              <h2 id="prizm-avatar-crop-title" className="text-base font-bold text-[var(--text)]">
                Crop profile picture
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {fileName ? fileName : 'Drag to reposition, scroll or slide to zoom'}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onCancel}
            aria-label="Close avatar cropper"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer shrink-0 min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        {/* Interactive Stage + Zoom Controls */}
        <div className="mt-5 flex flex-col items-center gap-4">
          <div
            ref={stageRef}
            role="application"
            aria-roledescription="interactive image cropper"
            tabIndex={error ? -1 : 0}
            aria-label="Crop area: drag or use arrow keys to reposition, plus or minus to zoom, 0 to reset"
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={endStageDrag}
            onPointerCancel={endStageDrag}
            onKeyDown={handleStageKeyDown}
            className="w-full max-w-[304px] aspect-square overflow-hidden relative rounded-2xl bg-[#090D16] border border-[var(--border)] select-none touch-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[var(--text-secondary)]">
                Loading image...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center"
              >
                <AlertTriangle size={22} className="text-[var(--danger)]" />
                <p className="text-xs font-medium text-[var(--danger)] leading-relaxed">{error}</p>
              </div>
            )}

            {imageSize && !error && (
              <>
                <img
                  src={imageSrc}
                  alt={fileName ? `Crop preview for ${fileName}` : 'Avatar crop preview'}
                  draggable={false}
                  className="pointer-events-none select-none max-w-none max-h-none"
                  style={{
                    position: 'absolute',
                    left: `${layout.offsetX + inset}px`,
                    top: `${layout.offsetY + inset}px`,
                    width: `${layout.renderedWidth}px`,
                    height: `${layout.renderedHeight}px`,
                  }}
                />

                {/* Centered Rounded-Square Crop Aperture + Discord-style Context Framing */}
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: `${inset}px`,
                    top: `${inset}px`,
                    width: `${cropSize}px`,
                    height: `${cropSize}px`,
                  }}
                >
                  {/* Subtle outer square bounding frame */}
                  <div className="absolute inset-0 border border-white/25 pointer-events-none" />

                  {/* Rounded-square 20% aperture with outside dimming cutout */}
                  <div
                    className="absolute inset-0 rounded-[20%] overflow-hidden border-2 border-[var(--accent)] pointer-events-none"
                    style={{ boxShadow: '0 0 0 9999px rgba(9, 13, 22, 0.72)' }}
                  >
                    {/* Rule-of-thirds dashed grid */}
                    <div className="absolute top-0 bottom-0 left-1/3 border-l border-dashed border-white/35" />
                    <div className="absolute top-0 bottom-0 left-2/3 border-l border-dashed border-white/35" />
                    <div className="absolute left-0 right-0 top-1/3 border-t border-dashed border-white/35" />
                    <div className="absolute left-0 right-0 top-2/3 border-t border-dashed border-white/35" />

                    {/* Crisp centered + crosshair */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="relative w-4 h-4">
                        <span className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-white/80 shadow-sm" />
                        <span className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-white/80 shadow-sm" />
                      </div>
                    </div>
                  </div>

                  {/* Corner and edge-midpoint anchor dots */}
                  {FRAME_ANCHORS.map((posClass, idx) => (
                    <span
                      key={idx}
                      className={`absolute w-2 h-2 rounded-full bg-[var(--accent)] border border-white shadow-sm pointer-events-none ${posClass}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Zoom Bar using shared CustomSlider */}
          <div className="w-full rounded-2xl bg-[var(--panel)] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Zoom</span>
                <span className="px-2 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] font-mono text-xs font-medium text-[var(--text)]">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              <button
                type="button"
                onClick={handleResetView}
                disabled={!imageSize || isDefaultView}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors min-h-10"
              >
                <RotateCcw size={12} />
                Reset view
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateZoomAndClampPan(zoom - 0.1)}
                disabled={!imageSize || zoom <= AVATAR_MIN_ZOOM}
                aria-label="Zoom out"
                className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <ZoomOut size={14} />
              </button>

              <CustomSlider
                value={zoom}
                min={AVATAR_MIN_ZOOM}
                max={AVATAR_MAX_ZOOM}
                step={0.01}
                showValue={false}
                ariaLabel="Zoom"
                disabled={!imageSize || Boolean(error)}
                onChange={updateZoomAndClampPan}
                className="flex-1"
              />

              <button
                type="button"
                onClick={() => updateZoomAndClampPan(zoom + 0.1)}
                disabled={!imageSize || zoom >= AVATAR_MAX_ZOOM}
                aria-label="Zoom in"
                className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <ZoomIn size={14} />
              </button>
            </div>
          </div>

          {/* Live Rounded-Square Silhouette Preview & Note */}
          <div className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[var(--panel)] border border-[var(--border)]">
            <div className="rounded-[20%] border border-[var(--accent)]/60 bg-[#090D16] shrink-0">
              <div className="w-8 h-8 rounded-[20%] overflow-hidden relative flex items-center justify-center">
                {miniPreviewLayout && !error ? (
                  <img
                    src={imageSrc}
                    alt=""
                    draggable={false}
                    className="pointer-events-none select-none max-w-none max-h-none"
                    style={{
                      position: 'absolute',
                      left: `${miniPreviewLayout.offsetX}px`,
                      top: `${miniPreviewLayout.offsetY}px`,
                      width: `${miniPreviewLayout.renderedWidth}px`,
                      height: `${miniPreviewLayout.renderedHeight}px`,
                    }}
                  />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/50" />
                )}
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-snug">
              Avatars use Prizm&apos;s uniform <strong className="text-[var(--text)]">{AVATAR_BORDER_RADIUS_PERCENT}% rounded-square</strong> frame across Profile, Feed, and the top navigation bar.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2.5">
          <span className="hidden sm:inline text-xs text-[var(--text-secondary)]">
            Arrows pan, +/- zoom, 0 reset
          </span>

          <div className="flex items-center justify-end gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer min-h-10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={!imageSize || Boolean(error) || applying}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Check size={14} />
              {applying ? 'Applying...' : 'Apply Avatar'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
