import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  ImageDown,
  MousePointerClick,
  Pipette,
  Plus,
  RotateCw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { GradientMotionPreset, GradientStop, GradientType, MeshPoint } from '../types/prizm';
import {
  buildGradientCss,
  buildGradientMotionCss,
  getRecommendedTextColor,
  mixColors,
  normalizeHex,
} from '../utils/colorMath';
import { exportGradientToPdf, exportGradientToPng } from '../utils/gradientExport';
import {
  clampMeshCoords,
  findNearestMeshPoint,
  pointerToMeshPercent,
  renderMeshToCanvas,
} from '../utils/meshGradient';
import { CustomSlider } from '../components/ui/CustomSlider';
import { CustomSelect } from '../components/ui/CustomSelect';

interface GradientPreset {
  name: string;
  description: string;
  type: GradientType;
  angle: number;
  radialShape?: 'circle' | 'ellipse';
  radialPosition?: string;
  stops: Array<{ color: string; position: number }>;
  meshPoints?: Array<{ color: string; x: number; y: number }>;
  motion?: GradientMotionPreset;
}

const DEFAULT_MESH_COORDS = [
  { x: 18, y: 22 },
  { x: 82, y: 20 },
  { x: 78, y: 80 },
  { x: 20, y: 78 },
  { x: 50, y: 50 },
];

const GRADIENT_PRESETS: GradientPreset[] = [
  {
    name: 'Sunset',
    description: 'Warm coral horizon & amber glow',
    type: 'linear',
    angle: 125,
    stops: [
      { color: '#FF6B6B', position: 0 },
      { color: '#E58B72', position: 48 },
      { color: '#F59E0B', position: 100 },
    ],
  },
  {
    name: 'Ocean',
    description: 'Deep marine trench to sunlit aqua',
    type: 'linear',
    angle: 135,
    stops: [
      { color: '#0F172A', position: 0 },
      { color: '#16A8D9', position: 55 },
      { color: '#65BFA5', position: 100 },
    ],
  },
  {
    name: 'Forest',
    description: 'Pine shadow into emerald canopy',
    type: 'linear',
    angle: 145,
    stops: [
      { color: '#0B2419', position: 0 },
      { color: '#1F5E3B', position: 52 },
      { color: '#65BFA5', position: 100 },
    ],
  },
  {
    name: 'Prism Dial',
    description: '360° conic spectrum sweep',
    type: 'conic',
    angle: 45,
    radialPosition: 'center',
    stops: [
      { color: '#8B75C9', position: 0 },
      { color: '#16A8D9', position: 35 },
      { color: '#65BFA5', position: 70 },
      { color: '#8B75C9', position: 100 },
    ],
  },
  {
    name: 'Silk Mesh',
    description: 'Multi-point diffused silk aura',
    type: 'mesh',
    angle: 0,
    stops: [
      { color: '#8B75C9', position: 0 },
      { color: '#16A8D9', position: 35 },
      { color: '#E58B72', position: 70 },
      { color: '#0B0F19', position: 100 },
    ],
    meshPoints: [
      { color: '#8B75C9', x: 18, y: 22 },
      { color: '#16A8D9', x: 82, y: 24 },
      { color: '#E58B72', x: 75, y: 80 },
      { color: '#0B0F19', x: 20, y: 78 },
    ],
    motion: 'aura-drift',
  },
  {
    name: 'Aurora Halo',
    description: 'Radial night-sky luminescence',
    type: 'radial',
    angle: 0,
    radialShape: 'circle',
    radialPosition: 'center',
    stops: [
      { color: '#8B75C9', position: 0 },
      { color: '#1E3A8A', position: 55 },
      { color: '#0B0F19', position: 100 },
    ],
  },
  {
    name: 'Twilight Rose',
    description: 'Indigo dusk into warm rose',
    type: 'linear',
    angle: 120,
    stops: [
      { color: '#1E1B4B', position: 0 },
      { color: '#8B75C9', position: 50 },
      { color: '#E58B72', position: 100 },
    ],
  },
  {
    name: 'Citrus Glow',
    description: 'Solar ochre & crisp botanical lime',
    type: 'linear',
    angle: 110,
    stops: [
      { color: '#F59E0B', position: 0 },
      { color: '#D6A85F', position: 50 },
      { color: '#22C55E', position: 100 },
    ],
  },
];

const RADIAL_POSITIONS = [
  { value: 'center', label: 'Center' },
  { value: 'top left', label: 'Top Left' },
  { value: 'top right', label: 'Top Right' },
  { value: 'bottom left', label: 'Bottom Left' },
  { value: 'bottom right', label: 'Bottom Right' },
];

const MOTION_PRESETS: Array<{ id: GradientMotionPreset; label: string }> = [
  { id: 'none', label: 'Static' },
  { id: 'slow-rotate', label: 'Slow Rotate' },
  { id: 'aura-drift', label: 'Aura Drift' },
  { id: 'prism-shimmer', label: 'Prism Shimmer' },
];

export const GradientGeneratorPage: React.FC = () => {
  const {
    activeColor,
    sharedGradient,
    setSharedGradient,
    openColorPicker,
    copyText,
    copyShareLink,
    showToast,
  } = usePrizm();

  const [gradientType, setGradientType] = useState<GradientType>(sharedGradient?.type ?? 'linear');
  const [angle, setAngle] = useState<number>(sharedGradient?.angle ?? 135);
  const [radialShape, setRadialShape] = useState<'circle' | 'ellipse'>('circle');
  const [radialPosition, setRadialPosition] = useState<string>('center');
  const [motion, setMotion] = useState<GradientMotionPreset>('none');
  const [showOverlayText, setShowOverlayText] = useState<boolean>(true);
  const [showMeshHandles, setShowMeshHandles] = useState<boolean>(true);
  const [selectedMeshIndex, setSelectedMeshIndex] = useState<number>(0);
  const [activePresetName, setActivePresetName] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const meshCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingMeshIdxRef = useRef<number | null>(null);

  const [stops, setStops] = useState<GradientStop[]>(
    sharedGradient?.stops ?? [
      { id: 'stop-1', color: activeColor, position: 0 },
      { id: 'stop-2', color: '#16A8D9', position: 55 },
      { id: 'stop-3', color: '#65BFA5', position: 100 },
    ]
  );
  const [meshPoints, setMeshPoints] = useState<MeshPoint[]>(() =>
    (sharedGradient?.stops ?? [
      { id: 'stop-1', color: activeColor, position: 0 },
      { id: 'stop-2', color: '#16A8D9', position: 55 },
      { id: 'stop-3', color: '#65BFA5', position: 100 },
    ]).map((s, idx) => {
      const coord = DEFAULT_MESH_COORDS[idx % DEFAULT_MESH_COORDS.length];
      return { id: `mesh-${s.id}`, color: s.color, x: coord.x, y: coord.y };
    })
  );

  useEffect(() => {
    if (!sharedGradient) return;
    setGradientType(sharedGradient.type);
    setAngle(sharedGradient.angle);
    setStops(sharedGradient.stops);
    setMeshPoints(
      sharedGradient.stops.map((s, idx) => {
        const coord = DEFAULT_MESH_COORDS[idx % DEFAULT_MESH_COORDS.length];
        return { id: `mesh-${s.id}`, color: s.color, x: coord.x, y: coord.y };
      })
    );
    setSharedGradient(null);
  }, [sharedGradient, setSharedGradient]);

  // Keep mesh point colors synced with stops count/colors when stops change
  useEffect(() => {
    setMeshPoints((prev) =>
      stops.map((s, idx) => {
        const existing = prev.find((p) => p.id === `mesh-${s.id}`) ?? prev[idx];
        const coord = DEFAULT_MESH_COORDS[idx % DEFAULT_MESH_COORDS.length];
        return {
          id: existing?.id ?? `mesh-${s.id}`,
          color: s.color,
          x: existing?.x ?? coord.x,
          y: existing?.y ?? coord.y,
        };
      })
    );
    setSelectedMeshIndex((curr) => Math.min(curr, Math.max(0, stops.length - 1)));
  }, [stops]);

  // Paint live organic mesh onto HTML5 canvas whenever meshPoints change
  useEffect(() => {
    if (gradientType !== 'mesh') return;
    const canvas = meshCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderMeshToCanvas(ctx, canvas.width, canvas.height, meshPoints);
  }, [gradientType, meshPoints]);

  const gradientValue = buildGradientCss({
    type: gradientType,
    angle,
    radialShape,
    radialPosition,
    stops,
    meshPoints,
  });

  const sortedStops = [...stops].sort((a, b) => a.position - b.position);
  const linearStopTrack = `linear-gradient(90deg, ${sortedStops
    .map((s) => `${s.color} ${s.position}%`)
    .join(', ')})`;

  const midpointColor = mixColors(stops.map((s) => ({ color: s.color, weight: 1 })));
  const previewTextColor = getRecommendedTextColor(midpointColor);

  const fullCssSnippet = buildGradientMotionCss({
    motion,
    type: gradientType,
    gradientCss: gradientValue,
    fallbackColor: sortedStops[0]?.color ?? '#8B75C9',
  });

  const motionClass =
    motion === 'slow-rotate'
      ? 'prizm-motion-slow-rotate'
      : motion === 'aura-drift'
        ? 'prizm-motion-aura-drift'
        : motion === 'prism-shimmer'
          ? 'prizm-motion-prism-shimmer'
          : '';

  const addStop = () => {
    if (stops.length >= 8) {
      showToast('Maximum of 8 color stops reached', 'warning');
      return;
    }
    const nextColor = mixColors([
      { color: sortedStops[0].color, weight: 1 },
      { color: sortedStops[sortedStops.length - 1].color, weight: 1 },
    ]);
    openColorPicker(nextColor, (hex) => {
      setStops((prev) => [
        ...prev,
        {
          id: `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          color: hex,
          position: 50,
        },
      ]);
    }, 'Add Gradient Stop Color');
  };

  const removeStop = (id: string) => {
    if (stops.length <= 2) {
      showToast('A gradient requires at least 2 color stops', 'warning');
      return;
    }
    setStops((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStopColor = (id: string, color: string) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s)));
  };

  const updateStopPosition = (id: string, position: number) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, position } : s)));
  };

  const updateMeshPointCoord = useCallback((idx: number, axis: 'x' | 'y', val: number) => {
    const clamped = clampMeshCoords(axis === 'x' ? val : 0, axis === 'y' ? val : 0);
    setMeshPoints((prev) =>
      prev.map((pt, i) =>
        i === idx ? { ...pt, [axis]: axis === 'x' ? clamped.x : clamped.y } : pt
      )
    );
  }, []);

  const placeMeshAnchorAt = useCallback(
    (xPct: number, yPct: number) => {
      if (stops.length >= 8) {
        showToast('Maximum of 8 mesh anchor points reached', 'warning');
        return;
      }
      const nextColor = normalizeHex(
        stops.length % 2 === 0
          ? activeColor
          : mixColors([
              { color: activeColor, weight: 1 },
              { color: stops[stops.length - 1]?.color ?? '#16A8D9', weight: 1 },
            ])
      );
      const stopId = `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const clamped = clampMeshCoords(xPct, yPct);
      const pos = Math.round((stops.length / 7) * 100);
      setMeshPoints((prev) => [
        ...prev,
        { id: `mesh-${stopId}`, color: nextColor, x: clamped.x, y: clamped.y },
      ]);
      setStops((prev) => [...prev, { id: stopId, color: nextColor, position: pos }]);
      setSelectedMeshIndex(stops.length);
      showToast(`Placed anchor #${stops.length + 1} at (${clamped.x}%, ${clamped.y}%)`, 'default');
    },
    [activeColor, showToast, stops]
  );

  const handleMeshCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = meshCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { x, y } = pointerToMeshPercent(e.clientX, e.clientY, rect);
    const hit = findNearestMeshPoint(meshPoints, x, y, 7.5);
    if (hit) {
      draggingMeshIdxRef.current = hit.index;
      setSelectedMeshIndex(hit.index);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      placeMeshAnchorAt(x, y);
    }
  };

  const handleMeshCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const dragIdx = draggingMeshIdxRef.current;
    if (dragIdx === null) return;
    const canvas = meshCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { x, y } = pointerToMeshPercent(e.clientX, e.clientY, rect);
    setMeshPoints((prev) =>
      prev.map((pt, i) => (i === dragIdx ? { ...pt, x, y } : pt))
    );
  };

  const handleMeshCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingMeshIdxRef.current !== null) {
      draggingMeshIdxRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const reverseStops = () => {
    setStops((prev) =>
      prev.map((s) => ({
        ...s,
        position: 100 - s.position,
      }))
    );
  };

  const distributeEvenly = () => {
    const ordered = [...stops].sort((a, b) => a.position - b.position);
    setStops(
      ordered.map((s, idx) => ({
        ...s,
        position: ordered.length === 1 ? 0 : Math.round((idx / (ordered.length - 1)) * 100),
      }))
    );
  };

  const applyPreset = (preset: GradientPreset) => {
    setGradientType(preset.type);
    setAngle(preset.angle);
    if (preset.radialShape) setRadialShape(preset.radialShape);
    if (preset.radialPosition) setRadialPosition(preset.radialPosition);
    setMotion(preset.motion ?? 'none');
    setActivePresetName(preset.name);
    const nextStops = preset.stops.map((s, i) => ({
      id: `preset-${Date.now()}-${i}`,
      color: s.color,
      position: s.position,
    }));
    setStops(nextStops);
    if (preset.meshPoints) {
      setMeshPoints(
        preset.meshPoints.map((pt, i) => ({
          id: `preset-mesh-${Date.now()}-${i}`,
          color: pt.color,
          x: pt.x,
          y: pt.y,
        }))
      );
    }
    showToast(`Applied ${preset.name} preset`, 'success');
  };

  const downloadCssFile = () => {
    const blob = new Blob([fullCssSnippet], { type: 'text/css;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prizm-gradient.css';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded prizm-gradient.css', 'success');
  };

  const handleExportPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      await exportGradientToPng({
        type: gradientType,
        angle,
        radialShape,
        radialPosition,
        stops,
        meshPoints,
        width: 1600,
        height: 900,
        filename: 'prizm-gradient.png',
      });
      showToast('Exported prizm-gradient.png (1600×900)', 'success');
    } catch {
      showToast('Unable to export PNG image in this browser', 'danger');
    } finally {
      setExportingPng(false);
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportGradientToPdf({
        type: gradientType,
        angle,
        radialShape,
        radialPosition,
        stops,
        meshPoints,
        filename: 'prizm-gradient-spec.pdf',
      });
      showToast('Exported prizm-gradient-spec.pdf', 'success');
    } catch {
      showToast('Unable to export PDF specification in this browser', 'danger');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Gradient Generator
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Compose linear, radial, conic, and multi-point mesh gradients with CSS motion presets, PNG, and PDF export
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              copyShareLink({
                page: 'gradient-generator',
                gradient: { type: gradientType, angle, stops },
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] whitespace-nowrap cursor-pointer"
          >
            <Share2 size={14} />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => copyText(fullCssSnippet, 'Gradient CSS')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] whitespace-nowrap cursor-pointer"
          >
            <Copy size={14} />
            <span>Copy CSS</span>
          </button>
          <button
            type="button"
            onClick={downloadCssFile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] whitespace-nowrap cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSS</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <FileText size={14} />
            <span>{exportingPdf ? 'Building PDF...' : 'Export to PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            disabled={exportingPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <ImageDown size={14} />
            <span>{exportingPng ? 'Exporting...' : 'Export to PNG'}</span>
          </button>
        </div>
      </div>

      {/* Live Preview Stage */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
        {gradientType === 'mesh' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                <MousePointerClick size={14} className="text-[var(--accent)]" />
                <span>
                  <strong className="text-[var(--text)]">Interactive Mesh Canvas:</strong> Drag anchor
                  points to sculpt color fields, or click empty canvas space to place a new point ({meshPoints.length}/8)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMeshHandles((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  {showMeshHandles ? <EyeOff size={12} /> : <Eye size={12} />}
                  <span>{showMeshHandles ? 'Hide Anchors' : 'Show Anchors'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOverlayText((v) => !v)}
                  className="px-3 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  {showOverlayText ? 'Hide Sample Text' : 'Show Sample Text'}
                </button>
              </div>
            </div>

            <div
              data-testid="gradient-live-preview"
              className={`relative h-72 sm:h-80 rounded-2xl border border-[var(--border)] overflow-hidden select-none ${motionClass}`}
            >
              <canvas
                ref={meshCanvasRef}
                data-testid="mesh-gradient-canvas"
                width={960}
                height={420}
                onPointerDown={handleMeshCanvasPointerDown}
                onPointerMove={handleMeshCanvasPointerMove}
                onPointerUp={handleMeshCanvasPointerUp}
                onPointerCancel={handleMeshCanvasPointerUp}
                className="w-full h-full block cursor-crosshair touch-none"
              />

              {/* Visual Draggable Anchor Handles (pointer-events-none so canvas captures drags seamlessly) */}
              {showMeshHandles &&
                meshPoints.map((pt, idx) => {
                  const isSelected = selectedMeshIndex === idx;
                  return (
                    <div
                      key={pt.id}
                      data-testid={`mesh-anchor-handle-${idx}`}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border-2 shadow-lg transition-transform"
                      style={{
                        left: `${pt.x}%`,
                        top: `${pt.y}%`,
                        width: isSelected ? '28px' : '22px',
                        height: isSelected ? '28px' : '22px',
                        backgroundColor: pt.color,
                        borderColor: isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.8)',
                        boxShadow: isSelected
                          ? '0 0 0 3px var(--accent), 0 4px 12px rgba(0,0,0,0.45)'
                          : '0 2px 8px rgba(0,0,0,0.45)',
                        color: getRecommendedTextColor(pt.color),
                      }}
                    >
                      <span className="font-mono text-[10px] font-bold">{idx + 1}</span>
                    </div>
                  );
                })}

              {showOverlayText && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/50 via-black/15 to-transparent text-white">
                  <div className="font-display text-xl font-bold tracking-tight">
                    Interactive Mesh Canvas
                  </div>
                  <div className="font-mono text-[11px] opacity-90 mt-0.5 truncate">
                    {meshPoints.map((p, i) => `#${i + 1} ${p.color} (${p.x}%, ${p.y}%)`).join(' · ')}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            data-testid="gradient-live-preview"
            className={`h-64 rounded-2xl border border-[var(--border)] p-6 flex flex-col justify-between transition-all duration-150 ${motionClass}`}
            style={{
              backgroundColor: sortedStops[0]?.color ?? '#0B0F19',
              backgroundImage: gradientValue,
              color: previewTextColor,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium px-3 py-1 rounded-lg bg-black/25 text-white backdrop-blur-xs capitalize">
                {gradientType} gradient · {stops.length} stops{motion !== 'none' ? ` · ${motion}` : ''}
              </span>
              <button
                type="button"
                onClick={() => setShowOverlayText((v) => !v)}
                className="text-xs font-medium px-3 py-1 rounded-lg bg-black/25 text-white hover:bg-black/40 cursor-pointer"
              >
                {showOverlayText ? 'Hide Sample Text' : 'Show Sample Text'}
              </button>
            </div>

            {showOverlayText && (
              <div>
                <div className="font-display text-2xl font-bold tracking-tight">
                  Live Gradient Surface
                </div>
                <div className="font-mono text-xs opacity-90 mt-1 break-all">{gradientValue}</div>
              </div>
            )}
          </div>
        )}

        {/* Continuous Stop Bar Visualization */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Stop Distribution Strip (0% → 100%)</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={distributeEvenly}
                className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
              >
                Distribute Evenly
              </button>
              <button
                type="button"
                onClick={reverseStops}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                <ArrowLeftRight size={12} />
                <span>Reverse</span>
              </button>
            </div>
          </div>
          <div
            className="relative h-7 rounded-lg border border-[var(--border)]"
            style={{ backgroundImage: linearStopTrack }}
          >
            {sortedStops.map((stop) => (
              <div
                key={stop.id}
                title={`${stop.color} at ${stop.position}%`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white shadow"
                style={{ left: `${stop.position}%`, backgroundColor: stop.color }}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Geometry & Presets */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Gradient Geometry &amp; Motion
            </h2>

            {/* Type Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Gradient Type
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                {(['linear', 'radial', 'conic', 'mesh'] as GradientType[]).map((type) => {
                  const active = gradientType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setGradientType(type)}
                      className={`py-2 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        active
                          ? 'text-[var(--accent-contrast)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                      style={active ? { backgroundColor: 'var(--accent)' } : undefined}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            {(gradientType === 'linear' || gradientType === 'conic') && (
              <div className="space-y-4">
                <CustomSlider
                  id="gradient-angle-slider"
                  label={gradientType === 'conic' ? 'Start Angle' : 'Angle'}
                  value={angle}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={setAngle}
                />
                <div className="flex flex-wrap gap-1.5">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setAngle(deg)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono border cursor-pointer ${
                        angle === deg
                          ? 'border-[var(--accent)] text-[var(--text)] bg-[var(--panel)]'
                          : 'border-[var(--border)] text-[var(--text-secondary)] bg-[var(--panel)]'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAngle((a) => (a + 45) % 360)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border border-[var(--border)] bg-[var(--panel)] text-[var(--text)] cursor-pointer"
                  >
                    <RotateCw size={11} />
                    <span>+45°</span>
                  </button>
                </div>
              </div>
            )}

            {(gradientType === 'radial' || gradientType === 'conic') && (
              <div className="space-y-4">
                {gradientType === 'radial' && (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[var(--text-secondary)]">
                      Radial Shape
                    </span>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                      {(['circle', 'ellipse'] as const).map((shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => setRadialShape(shape)}
                          className={`py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                            radialShape === shape
                              ? 'text-[var(--accent-contrast)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                          style={
                            radialShape === shape ? { backgroundColor: 'var(--accent)' } : undefined
                          }
                        >
                          {shape}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <CustomSelect
                  label={gradientType === 'conic' ? 'Conic Center Point' : 'Radial Center Position'}
                  value={radialPosition}
                  options={RADIAL_POSITIONS}
                  onChange={setRadialPosition}
                />
              </div>
            )}

            {gradientType === 'mesh' && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-medium text-[var(--text-secondary)]">
                    Mesh Anchor Points ({meshPoints.length}/8)
                  </span>
                  <button
                    type="button"
                    onClick={() => placeMeshAnchorAt(50, 50)}
                    disabled={stops.length >= 8}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] disabled:opacity-45 cursor-pointer"
                  >
                    <Plus size={11} />
                    <span>Add Anchor</span>
                  </button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {meshPoints.map((pt, idx) => {
                    const isSelected = selectedMeshIndex === idx;
                    const linkedStop = stops[idx];
                    return (
                      <div
                        key={pt.id}
                        onClick={() => setSelectedMeshIndex(idx)}
                        className={`p-3 rounded-xl bg-[var(--panel)] border space-y-2 cursor-pointer transition-colors ${
                          isSelected ? 'border-[var(--accent)]' : 'border-[var(--border)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs gap-2">
                          <div className="inline-flex items-center gap-2 font-mono text-[var(--text)]">
                            {linkedStop && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openColorPicker(
                                    pt.color,
                                    (hex) => updateStopColor(linkedStop.id, hex),
                                    `Edit Anchor #${idx + 1} Color`
                                  );
                                }}
                                aria-label={`Edit anchor ${idx + 1} color`}
                                className="w-5 h-5 rounded-md border border-white/25 cursor-pointer shrink-0"
                                style={{ backgroundColor: pt.color }}
                              />
                            )}
                            <span>Anchor #{idx + 1}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                              ({pt.x}%, {pt.y}%)
                            </span>
                            {linkedStop && stops.length > 2 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeStop(linkedStop.id);
                                }}
                                aria-label={`Delete anchor ${idx + 1}`}
                                className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[10px] text-[var(--text-secondary)] space-y-1">
                            <span>X {pt.x}%</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={pt.x}
                              onChange={(e) => updateMeshPointCoord(idx, 'x', Number(e.target.value))}
                              className="prizm-slider"
                            />
                          </label>
                          <label className="text-[10px] text-[var(--text-secondary)] space-y-1">
                            <span>Y {pt.y}%</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={pt.y}
                              onChange={(e) => updateMeshPointCoord(idx, 'y', Number(e.target.value))}
                              className="prizm-slider"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CSS Motion Preset Selector */}
            <div className="pt-3 border-t border-[var(--border)] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <Sparkles size={13} className="text-[var(--accent)]" />
                <span>CSS Motion Preset</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {MOTION_PRESETS.map((m) => {
                  const active = motion === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMotion(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'text-[var(--accent-contrast)] border-transparent'
                          : 'bg-[var(--panel)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                      style={active ? { backgroundColor: 'var(--accent)' } : undefined}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Dedicated Presets Panel */}
          <section
            aria-labelledby="gradient-presets-heading"
            className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
          >
            <div>
              <h2
                id="gradient-presets-heading"
                className="font-display text-base font-semibold text-[var(--text)]"
              >
                Presets
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Curated linear, radial, conic, and silk mesh presets — click any swatch to apply
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {GRADIENT_PRESETS.map((preset) => {
                const bg = buildGradientCss({
                  type: preset.type,
                  angle: preset.angle,
                  radialShape: preset.radialShape,
                  radialPosition: preset.radialPosition,
                  stops: preset.stops.map((s, i) => ({
                    id: String(i),
                    color: s.color,
                    position: s.position,
                  })),
                  meshPoints: preset.meshPoints,
                });
                const isSelected = activePresetName === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`p-2.5 rounded-xl bg-[var(--panel)] border text-left space-y-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent)]'
                        : 'border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <div
                      className="h-10 rounded-lg border border-black/15"
                      style={{
                        backgroundColor: preset.stops[0]?.color ?? '#0B0F19',
                        backgroundImage: bg,
                      }}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        {preset.name}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)] truncate">
                        {preset.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Color Stops & CSS Output */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--text)]">
                  Color Stops ({stops.length}/8)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  At least 2 stops required. Pick colors or tune percentage offsets.
                </p>
              </div>
              <button
                type="button"
                onClick={addStop}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <Plus size={14} />
                <span>Add Stop</span>
              </button>
            </div>

            <div className="space-y-3">
              {stops.map((stop, idx) => (
                <div
                  key={stop.id}
                  className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          openColorPicker(
                            stop.color,
                            (hex) => updateStopColor(stop.id, hex),
                            `Edit Stop ${idx + 1} Color`
                          )
                        }
                        className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        <span
                          className="w-5 h-5 rounded-md border border-[var(--border)]"
                          style={{ backgroundColor: stop.color }}
                        />
                        <span className="font-mono text-xs font-semibold text-[var(--text)]">
                          {stop.color}
                        </span>
                        <Pipette size={12} className="text-[var(--text-secondary)]" />
                      </button>
                      <span className="text-xs text-[var(--text-secondary)]">
                        Stop #{idx + 1}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={stops.length <= 2}
                      onClick={() => removeStop(stop.id)}
                      aria-label={`Remove stop ${idx + 1}`}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <CustomSlider
                    id={`stop-pos-${stop.id}`}
                    label="Stop Position"
                    value={stop.position}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(pos) => updateStopPosition(stop.id, pos)}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* CSS Code Output */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                CSS Output {motion !== 'none' ? `(+ ${motion} @keyframes)` : ''}
              </h2>
              <button
                type="button"
                onClick={() => copyText(fullCssSnippet, 'CSS snippet')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <Copy size={13} />
                <span>Copy</span>
              </button>
            </div>
            <pre
              data-testid="gradient-css-output"
              className="p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-mono text-[var(--text)] overflow-x-auto leading-relaxed"
            >
              {fullCssSnippet}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
};
