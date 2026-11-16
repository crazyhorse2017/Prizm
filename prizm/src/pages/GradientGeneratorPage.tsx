import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Copy,
  Download,
  Palette,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { buildGradientCss } from '../utils/colorMath.ts';
import { exportGradientToPng } from '../utils/gradientExport.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { CustomSlider } from '../components/ui/CustomSlider.tsx';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';

interface GradientStopItem {
  id: string;
  color: string;
  position: number;
}

interface GradientPresetConfig {
  name: string;
  type: 'linear' | 'radial' | string;
  angle: number;
  radialShape: 'ellipse' | 'circle' | string;
  radialSize?: number;
  centerX: number;
  centerY: number;
  space: 'oklch' | 'lab' | 'srgb' | string;
  stops: GradientStopItem[];
}

const GRADIENT_PRESETS: GradientPresetConfig[] = [
  {
    name: 'Prizm Nebula',
    type: 'linear',
    angle: 135,
    radialShape: 'ellipse',
    radialSize: 100,
    centerX: 50,
    centerY: 50,
    space: 'oklch',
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
    radialSize: 100,
    centerX: 50,
    centerY: 50,
    space: 'oklch',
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
    radialSize: 100,
    centerX: 50,
    centerY: 50,
    space: 'oklch',
    stops: [
      { id: 'r1', color: '#E0AF68', position: 0 },
      { id: 'r2', color: '#8B75C9', position: 52 },
      { id: 'r3', color: '#0B0F19', position: 100 },
    ],
  },
  {
    name: 'Classic Rainbow',
    type: 'linear',
    angle: 90,
    radialShape: 'ellipse',
    radialSize: 100,
    centerX: 50,
    centerY: 50,
    space: 'oklch',
    stops: [
      { id: 'rb1', color: '#EF4444', position: 0 },
      { id: 'rb2', color: '#F97316', position: 20 },
      { id: 'rb3', color: '#EAB308', position: 40 },
      { id: 'rb4', color: '#22C55E', position: 60 },
      { id: 'rb5', color: '#3B82F6', position: 80 },
      { id: 'rb6', color: '#8B5CF6', position: 100 },
    ],
  },
  {
    name: 'Cyber Horizon',
    type: 'linear',
    angle: 90,
    radialShape: 'ellipse',
    radialSize: 100,
    centerX: 50,
    centerY: 50,
    space: 'oklch',
    stops: [
      { id: 'y1', color: '#1A3B42', position: 0 },
      { id: 'y2', color: '#75A9D6', position: 50 },
      { id: 'y3', color: '#A855F7', position: 100 },
    ],
  },
];

const INTERPOLATION_SPACES = [
  { id: 'oklch', label: 'OKLCH' },
  { id: 'lab', label: 'CIELAB' },
  { id: 'srgb', label: 'sRGB' },
];

const QUICK_ANGLES = [0, 45, 90, 135, 180, 225, 270];

export function GradientGeneratorPage() {
  const { openColorPicker, savePaletteToAccount, requireAuth, openDmShare, showToast } = usePrizm();

  const [config, setConfig] = useState<GradientPresetConfig>(GRADIENT_PRESETS[0]);

  const activeSpace = config.space || 'oklch';
  const spaceLabel =
    INTERPOLATION_SPACES.find((s) => s.id === activeSpace)?.label || 'OKLCH';

  const cssValue = useMemo(
    () => buildGradientCss({ ...config, space: activeSpace }),
    [config, activeSpace]
  );
  const fullCssSnippet = `background: ${cssValue};`;

  const updateStop = (id: string, patch: Partial<GradientStopItem>) => {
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

  const removeStop = (id: string) => {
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
    exportGradientToPng(
      { ...config, space: activeSpace },
      'prizm-gradient-1600x900.png',
      1600,
      900
    );
    showToast('Exported 1600×900 gradient PNG', 'success');
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Gradient Generator</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Design multi-stop Linear &amp; Radial gradients with perceptual OKLCH/CIELAB interpolation, copyable CSS, and 1600×900 PNG export.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 prizm-ui-noselect">
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to send gradients in Direct Messages.')) return;
              openDmShare({
                type: 'gradient',
                name: config.name || 'Custom Gradient',
                css: cssValue,
                gradientType: config.type === 'radial' ? 'radial' : 'linear',
                angle: config.angle,
              });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect"
          >
            <Send size={14} /> Send in DM
          </button>
          <button
            type="button"
            onClick={() =>
              savePaletteToAccount(
                config.stops.slice(0, 5).map((s) => s.color),
                'Gradient Stops Palette'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect"
          >
            <Bookmark size={14} /> Save Stops
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shadow-md prizm-ui-noselect"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Download size={14} /> Export to PNG (1600×900)
          </button>
        </div>
      </div>

      {/* Live Preview Banner */}
      <div
        className="w-full h-80 sm:h-96 lg:h-[420px] rounded-3xl border border-[var(--border)] shadow-xl relative overflow-hidden prizm-ui-noselect"
        style={{ background: cssValue }}
      >
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 prizm-ui-noselect">
          <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-mono prizm-ui-noselect">
            {config.type === 'linear'
              ? `Linear ${config.angle}° · ${spaceLabel} · ${config.stops.length} stops`
              : `Radial ${config.radialShape} · ${config.radialSize ?? 100}% size · (${config.centerX}%, ${config.centerY}%) · ${spaceLabel}`}
          </span>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(fullCssSnippet);
              showToast('Copied gradient CSS');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white text-xs font-semibold cursor-pointer transition-colors prizm-ui-noselect"
          >
            <Copy size={13} /> Copy CSS
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Type, Interpolation Space & Geometry */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] prizm-ui-noselect">
                {['linear', 'radial'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, type: t }))}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer prizm-ui-noselect ${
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
                <div className="w-40 prizm-ui-noselect">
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

            {/* Color Space Interpolation Selector */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)] prizm-ui-noselect">
                  Color Space Interpolation
                </span>
                <div className="inline-flex p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] prizm-ui-noselect">
                  {INTERPOLATION_SPACES.map((sp) => {
                    const active = activeSpace === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, space: sp.id }))}
                        aria-pressed={active}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer prizm-ui-noselect ${
                          active
                            ? 'bg-[var(--panel)] text-[var(--accent)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                        }`}
                      >
                        {sp.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed select-text">
                OKLCH and CIELAB interpolate perceptually across lightness and hue, eliminating muddy gray dead zones across complementary colors.
              </p>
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
                <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
                  {QUICK_ANGLES.map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, angle: deg }))}
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs border cursor-pointer prizm-ui-noselect ${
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
              <div className="space-y-4">
                <CustomSlider
                  label={config.radialShape === 'circle' ? 'Circle Size' : 'Ellipse Size'}
                  value={config.radialSize ?? 100}
                  min={20}
                  max={200}
                  unit="%"
                  onChange={(radialSize) => setConfig((p) => ({ ...p, radialSize }))}
                />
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
              </div>
            )}
          </section>

          {/* Stops Editor */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 prizm-ui-noselect">
              <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
                <Palette size={16} className="text-[var(--accent)]" /> Color Stops ({config.stops.length}/8)
              </h2>
              <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
                <button
                  type="button"
                  onClick={reverseStops}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                >
                  <ArrowLeftRight size={12} /> Reverse
                </button>
                <button
                  type="button"
                  onClick={distributeStops}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                >
                  Distribute
                </button>
                <button
                  type="button"
                  onClick={addStop}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer prizm-ui-noselect"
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
                <div className="flex items-center gap-2.5 shrink-0 prizm-ui-noselect">
                  <button
                    type="button"
                    onClick={() =>
                      openColorPicker(stop.color, (color) => updateStop(stop.id, { color }))
                    }
                    className="w-10 h-10 rounded-xl border border-[var(--border)] cursor-pointer prizm-ui-noselect"
                    style={{ backgroundColor: stop.color }}
                    aria-label={`Edit stop ${idx + 1} color`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      openColorPicker(stop.color, (color) => updateStop(stop.id, { color }))
                    }
                    className="font-mono text-xs font-semibold text-[var(--text)] hover:text-[var(--accent)] cursor-pointer prizm-ui-noselect"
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
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] self-end sm:self-center cursor-pointer prizm-ui-noselect"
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
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
              <Sparkles size={16} className="text-[var(--accent)]" /> Gradient Presets
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 prizm-ui-noselect">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setConfig(preset)}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-left cursor-pointer transition-colors prizm-ui-noselect"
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
            <div className="flex items-center justify-between prizm-ui-noselect">
              <h2 className="text-sm font-bold text-[var(--text)] prizm-ui-noselect">CSS Code Output</h2>
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(fullCssSnippet);
                  showToast('Copied CSS rule');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer prizm-ui-noselect"
              >
                <Copy size={12} /> Copy
              </button>
            </div>
            <pre className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] whitespace-pre-wrap break-all select-text">
              {fullCssSnippet}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
