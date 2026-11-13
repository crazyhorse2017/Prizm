import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Copy,
  Download,
  Palette,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { buildGradientCss } from '../utils/colorMath.js';
import { exportGradientToPng } from '../utils/gradientExport.js';
import { copyTextToClipboard } from '../utils/exportHelpers.js';
import { CustomSlider } from '../components/ui/CustomSlider.jsx';
import { CustomSelect } from '../components/ui/CustomSelect.jsx';

const GRADIENT_PRESETS = [
  {
    name: 'Prizm Nebula',
    type: 'linear',
    angle: 135,
    radialShape: 'ellipse',
    centerX: 50,
    centerY: 50,
    stops: [
      { id: 'p1', color: '#8B75C9', position: 0 },
      { id: 'p2', color: '#E58B72', position: 50 },
      { id: 'p3', color: '#E0AF68', position: 100 },
    ],
  },
  {
    name: 'Lagoon Mint',
    type: 'linear',
    angle: 120,
    radialShape: 'ellipse',
    centerX: 50,
    centerY: 50,
    stops: [
      { id: 'l1', color: '#0B0F19', position: 0 },
      { id: 'l2', color: '#16A8D9', position: 52 },
      { id: 'l3', color: '#65BFA5', position: 100 },
    ],
  },
  {
    name: 'Radial Halo',
    type: 'radial',
    angle: 0,
    radialShape: 'circle',
    centerX: 50,
    centerY: 38,
    stops: [
      { id: 'r1', color: '#E0AF68', position: 0 },
      { id: 'r2', color: '#8B75C9', position: 48 },
      { id: 'r3', color: '#0B0F19', position: 100 },
    ],
  },
  {
    name: 'Coral Twilight',
    type: 'linear',
    angle: 45,
    radialShape: 'ellipse',
    centerX: 50,
    centerY: 50,
    stops: [
      { id: 'c1', color: '#3F2334', position: 0 },
      { id: 'c2', color: '#E58B72', position: 55 },
      { id: 'c3', color: '#FFE4C4', position: 100 },
    ],
  },
  {
    name: 'Cyber Horizon',
    type: 'linear',
    angle: 90,
    radialShape: 'ellipse',
    centerX: 50,
    centerY: 50,
    stops: [
      { id: 'y1', color: '#1A3B42', position: 0 },
      { id: 'y2', color: '#75A9D6', position: 50 },
      { id: 'y3', color: '#A855F7', position: 100 },
    ],
  },
];

const QUICK_ANGLES = [0, 45, 90, 135, 180, 225, 270];

export function GradientGeneratorPage() {
  const { openColorPicker, savePaletteToAccount, showToast } = usePrizm();

  const [config, setConfig] = useState(GRADIENT_PRESETS[0]);

  const cssValue = useMemo(() => buildGradientCss(config), [config]);
  const fullCssSnippet = `background: ${cssValue};`;

  const updateStop = (id, patch) => {
    setConfig((prev) => ({
      ...prev,
      stops: prev.stops.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addStop = () => {
    if (config.stops.length >= 8) {
      showToast('Gradients support up to 8 color stops.');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        { id: `s_${Date.now()}`, color: '#65BFA5', position: 50 },
      ],
    }));
  };

  const removeStop = (id) => {
    if (config.stops.length <= 2) {
      showToast('Keep at least 2 color stops.');
      return;
    }
    setConfig((prev) => ({
      ...prev,
      stops: prev.stops.filter((s) => s.id !== id),
    }));
  };

  const reverseStops = () => {
    setConfig((prev) => ({
      ...prev,
      stops: [...prev.stops]
        .reverse()
        .map((s) => ({ ...s, position: 100 - Number(s.position) })),
    }));
  };

  const distributeStops = () => {
    setConfig((prev) => {
      const sorted = [...prev.stops].sort((a, b) => a.position - b.position);
      const n = sorted.length;
      return {
        ...prev,
        stops: sorted.map((s, idx) => ({
          ...s,
          position: Math.round((idx / Math.max(1, n - 1)) * 100),
        })),
      };
    });
  };

  const handleExportPng = () => {
    exportGradientToPng(config, 'prizm-gradient-1600x900.png', 1600, 900);
    showToast('Exported 1600×900 gradient PNG', 'success');
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Gradient Generator</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Design multi-stop Linear &amp; Radial gradients with curated presets, copyable CSS, and 1600×900 PNG export.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              savePaletteToAccount(
                config.stops.slice(0, 5).map((s) => s.color),
                'Gradient Stops Palette'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <Bookmark size={14} /> Save Stops
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shadow-md"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Download size={14} /> Export to PNG (1600×900)
          </button>
        </div>
      </div>

      {/* Live Preview Banner */}
      <div
        className="w-full h-60 sm:h-72 rounded-3xl border border-[var(--border)] shadow-xl relative overflow-hidden"
        style={{ background: cssValue }}
      >
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-mono">
            {config.type === 'linear'
              ? `Linear ${config.angle}° · ${config.stops.length} stops`
              : `Radial ${config.radialShape} (${config.centerX}%, ${config.centerY}%)`}
          </span>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(fullCssSnippet);
              showToast('Copied gradient CSS');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Copy size={13} /> Copy CSS
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Type & Geometry */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                {['linear', 'radial'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, type: t }))}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                      config.type === t
                        ? 'bg-[var(--panel)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {config.type === 'radial' && (
                <div className="w-40">
                  <CustomSelect
                    value={config.radialShape}
                    options={[
                      { value: 'ellipse', label: 'Ellipse' },
                      { value: 'circle', label: 'Circle' },
                    ]}
                    onChange={(radialShape) => setConfig((p) => ({ ...p, radialShape }))}
                  />
                </div>
              )}
            </div>

            {config.type === 'linear' ? (
              <div className="space-y-3">
                <CustomSlider
                  label="Linear Angle"
                  value={config.angle}
                  min={0}
                  max={359}
                  unit="°"
                  onChange={(angle) => setConfig((p) => ({ ...p, angle }))}
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ANGLES.map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, angle: deg }))}
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs border cursor-pointer ${
                        config.angle === deg
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                          : 'bg-[var(--background)] border-[var(--border)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomSlider
                  label="Center X"
                  value={config.centerX}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(centerX) => setConfig((p) => ({ ...p, centerX }))}
                />
                <CustomSlider
                  label="Center Y"
                  value={config.centerY}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(centerY) => setConfig((p) => ({ ...p, centerY }))}
                />
              </div>
            )}
          </section>

          {/* Stops Editor */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
                <Palette size={16} className="text-[var(--accent)]" /> Color Stops ({config.stops.length}/8)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={reverseStops}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <ArrowLeftRight size={12} /> Reverse
                </button>
                <button
                  type="button"
                  onClick={distributeStops}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  Distribute
                </button>
                <button
                  type="button"
                  onClick={addStop}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Plus size={13} /> Add Stop
                </button>
              </div>
            </div>

            {config.stops.map((stop, idx) => (
              <div
                key={stop.id}
                className="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      openColorPicker(stop.color, (color) => updateStop(stop.id, { color }))
                    }
                    className="w-10 h-10 rounded-xl border border-[var(--border)] cursor-pointer"
                    style={{ backgroundColor: stop.color }}
                    aria-label={`Edit stop ${idx + 1} color`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      openColorPicker(stop.color, (color) => updateStop(stop.id, { color }))
                    }
                    className="font-mono text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {stop.color}
                  </button>
                </div>

                <div className="flex-1">
                  <CustomSlider
                    label="Offset"
                    value={stop.position}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(position) => updateStop(stop.id, { position })}
                  />
                </div>

                {config.stops.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeStop(stop.id)}
                    aria-label="Remove stop"
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] self-end sm:self-center cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </section>
        </div>

        {/* Presets Panel + CSS Output */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
              <Sparkles size={16} className="text-[var(--accent)]" /> Gradient Presets
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setConfig(preset)}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-left cursor-pointer transition-colors"
                >
                  <div
                    className="w-16 h-11 rounded-xl shrink-0 border border-white/10"
                    style={{ background: buildGradientCss(preset) }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text)]">{preset.name}</div>
                    <div className="text-[11px] font-mono text-[var(--text-secondary)] capitalize">
                      {preset.type} &middot; {preset.stops.length} stops
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--text)]">CSS Code Output</h2>
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(fullCssSnippet);
                  showToast('Copied CSS rule');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                <Copy size={12} /> Copy
              </button>
            </div>
            <pre className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] whitespace-pre-wrap break-all">
              {fullCssSnippet}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
