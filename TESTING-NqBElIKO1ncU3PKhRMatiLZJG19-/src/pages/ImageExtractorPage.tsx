import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Blend,
  BookmarkPlus,
  Contrast,
  Copy,
  Crosshair,
  ImagePlus,
  Paintbrush,
  Sparkles,
  Upload,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import { describeColor, getRecommendedTextColor, rgbToHex } from '../utils/colorMath';
import { extractDominantPalette } from '../utils/imageQuantize';

export const ImageExtractorPage: React.FC = () => {
  const {
    openPaletteInPage,
    openPairInContrast,
    openColorsInGradient,
    savePalette,
    saveColor,
    copyText,
    showToast,
  } = usePrizm();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loupeRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageLabel, setImageLabel] = useState('Prism Refraction Study (Built-in Sample)');
  const [extracted, setExtracted] = useState<string[]>([
    '#0B0F19',
    '#8B75C9',
    '#16A8D9',
    '#65BFA5',
    '#E58B72',
  ]);
  const [hoverPixel, setHoverPixel] = useState<{ hex: string; x: number; y: number } | null>(null);
  const [pickedPixel, setPickedPixel] = useState<string>('#8B75C9');
  const [dragActive, setDragActive] = useState(false);

  const extractFromCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const palette = extractDominantPalette(imgData.data, 5);
    setExtracted(palette);
    if (palette[2]) setPickedPixel(palette[2]);
  }, []);

  const drawSampleArtwork = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 720;
    const h = 420;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Rich dark prism editorial backdrop with distinct color regions
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#0B0F19');
    bgGrad.addColorStop(0.55, '#1A243B');
    bgGrad.addColorStop(1, '#102A2E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Amethyst sphere
    const g1 = ctx.createRadialGradient(210, 190, 12, 210, 190, 150);
    g1.addColorStop(0, '#A78BFA');
    g1.addColorStop(0.55, '#8B75C9');
    g1.addColorStop(1, 'rgba(139, 117, 201, 0)');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(210, 190, 150, 0, Math.PI * 2);
    ctx.fill();

    // Cyan ribbon
    ctx.fillStyle = '#16A8D9';
    ctx.beginPath();
    ctx.roundRect(330, 80, 175, 115, 22);
    ctx.fill();

    // Coral accent disc
    ctx.fillStyle = '#E58B72';
    ctx.beginPath();
    ctx.arc(535, 260, 92, 0, Math.PI * 2);
    ctx.fill();

    // Verdigris mint highlight bar
    ctx.fillStyle = '#65BFA5';
    ctx.beginPath();
    ctx.roundRect(140, 295, 225, 58, 16);
    ctx.fill();

    // Warm ivory geometric crystal
    ctx.fillStyle = '#F5EFE6';
    ctx.beginPath();
    ctx.moveTo(395, 210);
    ctx.lineTo(455, 315);
    ctx.lineTo(335, 315);
    ctx.closePath();
    ctx.fill();

    setImageLabel('Prism Refraction Study (Built-in Sample)');
    extractFromCanvas();
  }, [extractFromCanvas]);

  useEffect(() => {
    drawSampleArtwork();
  }, [drawSampleArtwork]);

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid PNG, JPG, WebP, or SVG image file', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const maxW = 760;
        const maxH = 460;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setImageLabel(file.name);
        extractFromCanvas();
        showToast(`Extracted 5-color palette from ${file.name}`, 'success');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const inspectPointer = (clientX: number, clientY: number, lockPick: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * canvas.width)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * canvas.height)));

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex({ r: pixel[0], g: pixel[1], b: pixel[2] });
    setHoverPixel({ hex, x, y });
    if (lockPick) {
      setPickedPixel(hex);
      showToast(`Sampled pixel ${hex}`, 'success');
    }

    // Draw 9x9 magnified loupe
    const loupe = loupeRef.current;
    if (loupe) {
      const lctx = loupe.getContext('2d');
      if (lctx) {
        const grid = 9;
        const half = Math.floor(grid / 2);
        const cellSize = loupe.width / grid;
        lctx.imageSmoothingEnabled = false;
        lctx.clearRect(0, 0, loupe.width, loupe.height);
        for (let dy = -half; dy <= half; dy++) {
          for (let dx = -half; dx <= half; dx++) {
            const sx = Math.min(canvas.width - 1, Math.max(0, x + dx));
            const sy = Math.min(canvas.height - 1, Math.max(0, y + dy));
            const d = ctx.getImageData(sx, sy, 1, 1).data;
            lctx.fillStyle = `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
            lctx.fillRect((dx + half) * cellSize, (dy + half) * cellSize, cellSize, cellSize);
          }
        }
        lctx.strokeStyle = 'rgba(255,255,255,0.22)';
        lctx.lineWidth = 1;
        for (let i = 1; i < grid; i++) {
          lctx.beginPath();
          lctx.moveTo(i * cellSize, 0);
          lctx.lineTo(i * cellSize, loupe.height);
          lctx.stroke();
          lctx.beginPath();
          lctx.moveTo(0, i * cellSize);
          lctx.lineTo(loupe.width, i * cellSize);
          lctx.stroke();
        }
        lctx.strokeStyle = '#FFFFFF';
        lctx.lineWidth = 2;
        lctx.strokeRect(half * cellSize, half * cellSize, cellSize, cellSize);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Image Palette Extractor &amp; Pixel Eyedropper
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Drop or upload any image onto the HTML5 canvas for automatic 5-color quantization and magnified pixel picking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadImageFile(f);
            }}
          />
          <button
            type="button"
            onClick={drawSampleArtwork}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Sparkles size={14} />
            <span>Load Sample Artwork</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Upload size={14} />
            <span>Upload Image</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive HTML5 Canvas & Dropzone */}
        <section className="xl:col-span-8 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[var(--text)]">
              <ImagePlus size={15} className="text-[var(--accent)]" />
              <span>{imageLabel}</span>
            </span>
            <span className="text-[var(--text-secondary)]">
              Move pointer to magnify · Click canvas to lock pixel color
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) loadImageFile(f);
            }}
            className={`relative rounded-xl border-2 border-dashed p-2 transition-colors flex items-center justify-center bg-[var(--panel)] ${
              dragActive ? 'border-[var(--accent)]' : 'border-[var(--border)]'
            }`}
          >
            <canvas
              ref={canvasRef}
              data-testid="image-extractor-canvas"
              onMouseMove={(e) => inspectPointer(e.clientX, e.clientY, false)}
              onClick={(e) => inspectPointer(e.clientX, e.clientY, true)}
              className="max-w-full h-auto rounded-lg cursor-crosshair block"
            />
          </div>

          {/* Extracted 5-Color Palette */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                Extracted 5-Color Dominant Palette
              </h2>
              <button
                type="button"
                onClick={extractFromCanvas}
                className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                Re-run Quantization
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" data-testid="extracted-palette-grid">
              {extracted.map((hex, i) => {
                const txt = getRecommendedTextColor(hex);
                return (
                  <div
                    key={`${hex}-${i}`}
                    className="rounded-xl bg-[var(--panel)] border border-[var(--border)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => copyText(hex, 'HEX')}
                      className="w-full h-20 p-2.5 flex flex-col justify-between text-left cursor-pointer"
                      style={{ backgroundColor: hex, color: txt }}
                    >
                      <span className="text-[10px] font-mono opacity-80">Swatch {i + 1}</span>
                      <span className="font-mono text-xs font-bold">{hex}</span>
                    </button>
                    <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                      <span className="text-[var(--text-secondary)] truncate">
                        {describeColor(hex).family}
                      </span>
                      <button
                        type="button"
                        onClick={() => saveColor(hex)}
                        aria-label={`Save extracted color ${hex}`}
                        className="p-1 rounded hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <BookmarkPlus size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Magnified Loupe & Cross-Tool Handoff */}
        <aside className="xl:col-span-4 space-y-5">
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Crosshair size={16} className="text-[var(--accent)]" />
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                Magnified Pixel Eyedropper
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <canvas
                ref={loupeRef}
                width={108}
                height={108}
                className="w-[108px] h-[108px] rounded-xl border border-[var(--border)] bg-[var(--panel)] shrink-0"
              />
              <div className="space-y-2 min-w-0 flex-1">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {hoverPixel ? `Cursor (${hoverPixel.x}, ${hoverPixel.y})` : 'Locked Pixel'}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-md border border-[var(--border)] shrink-0"
                    style={{ backgroundColor: hoverPixel?.hex ?? pickedPixel }}
                  />
                  <span className="font-mono text-sm font-bold text-[var(--text)]">
                    {hoverPixel?.hex ?? pickedPixel}
                  </span>
                </div>
                <div className="pt-1 border-t border-[var(--border)] flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-secondary)]">Picked: {pickedPixel}</span>
                  <button
                    type="button"
                    onClick={() => copyText(pickedPixel, 'Picked HEX')}
                    className="p-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                    aria-label="Copy picked pixel HEX"
                  >
                    <Copy size={12} />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => saveColor(pickedPixel, `Sample ${pickedPixel}`)}
                className="px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Save Picked Color
              </button>
              <button
                type="button"
                onClick={() => setExtracted((prev) => [pickedPixel, ...prev.slice(0, 4)])}
                className="px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Inject into Palette
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Send Extracted Colors To
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Transfer this palette straight into any Prizm workspace tool
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => openPaletteInPage(extracted, 'palette-maker')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Paintbrush size={14} className="text-[var(--accent)]" />
                  <span>Open in Palette Maker</span>
                </span>
                <span className="text-[var(--text-secondary)]">5 stops</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openPairInContrast(extracted[extracted.length - 1] ?? '#FFFFFF', extracted[0] ?? '#0B0F19')
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Contrast size={14} className="text-[var(--accent)]" />
                  <span>Test in Contrast Checker</span>
                </span>
                <span className="text-[var(--text-secondary)]">FG / BG</span>
              </button>
              <button
                type="button"
                onClick={() => openColorsInGradient(extracted)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Blend size={14} className="text-[var(--accent)]" />
                  <span>Build in Gradient Generator</span>
                </span>
                <span className="text-[var(--text-secondary)]">Stops</span>
              </button>
              <button
                type="button"
                onClick={() => savePalette(imageLabel.slice(0, 36), extracted, 'Extracted')}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <BookmarkPlus size={14} />
                <span>Save to Saved Palettes</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
