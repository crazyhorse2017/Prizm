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
import { exportGradientCard, exportGradientToPng } from '../utils/gradientExport.ts';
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

  const quietBtn =
    'inline-flex items-center gap-1.5 h-10 px-3 text-sm font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect';
  const segBtn = (on: boolean) =>
    `h-10 px-4 text-sm font-medium cursor-pointer prizm-ui-noselect ${
      on ? 'bg-[var(--text)] text-[var(--background)]' : 'text-[var(--text)] hover:bg-[var(--panel)]'
    }`;
  const summary =
    config.type === 'linear'
      ? `Linear, ${config.angle}°, ${spaceLabel}, ${config.stops.length} stops`
      : `Radial ${config.radialShape}, ${config.radialSize ?? 100}% size, center ${config.centerX}% ${config.centerY}%, ${spaceLabel}`;

  return (
    <div className="prizm-page-enter pb-12 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Gradient Generator</h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            Build linear and radial gradients with up to 8 color stops, then copy the CSS or export a PNG.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 prizm-ui-noselect">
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
            className={quietBtn}
          >
            <Send size={16} /> Send in DM
          </button>
          <button
            type="button"
            onClick={() =>
              savePaletteToAccount(
                config.stops.slice(0, 5).map((s) => s.color),
                'Gradient Stops Palette'
              )
            }
            className={quietBtn}
          >
            <Bookmark size={16} /> Save stops as a palette
          </button>
          <button
            type="button"
            onClick={() => {
              exportGradientCard({ ...config, space: activeSpace }, config.name || 'Prizm gradient');
              showToast('Exported the gradient card', 'success');
            }}
            className={quietBtn}
          >
            <Download size={16} /> Card with color names
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="ml-2 inline-flex items-center gap-2 h-11 px-5 text-sm font-medium cursor-pointer bg-[var(--text)] text-[var(--background)] hover:opacity-90 prizm-ui-noselect"
          >
            <Download size={16} /> Export PNG
          </button>
        </div>
      </header>

      {/* The gradient itself leads */}
      <figure className="m-0">
        <div
          className="w-full h-80 sm:h-96 lg:h-[440px] outline outline-1 -outline-offset-1 outline-[var(--border)] prizm-ui-noselect"
          style={{ background: cssValue }}
          role="img"
          aria-label={`Gradient preview: ${summary}`}
        />
        <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-sm text-[var(--text-secondary)]">{summary}</span>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(fullCssSnippet);
              showToast('Copied gradient CSS');
            }}
            className={quietBtn}
          >
            <Copy size={16} /> Copy CSS
          </button>
        </figcaption>
      </figure>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-10">
          {/* Shape and blending */}
          <section aria-labelledby="gradient-shape-title" className="space-y-5">
            <h2 id="gradient-shape-title" className="text-xl font-bold text-[var(--text)] border-b border-[var(--border)] pb-3">
              Shape and blending
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex border border-[var(--border)]" role="group" aria-label="Gradient type">
                {['linear', 'radial'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setConfig((p) => ({ ...p, type: t }))}
                    aria-pressed={config.type === t}
                    className={`${segBtn(config.type === t)} capitalize`}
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

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--text-secondary)] prizm-ui-noselect">Blend in</span>
                <div className="inline-flex border border-[var(--border)]" role="group" aria-label="Color space to blend in">
                  {INTERPOLATION_SPACES.map((sp) => {
                    const active = activeSpace === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setConfig((p) => ({ ...p, space: sp.id }))}
                        aria-pressed={active}
                        className={segBtn(active)}
                      >
                        {sp.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed select-text">
                OKLCH and CIELAB blend by lightness and hue, so complementary colors don&rsquo;t pass through a muddy gray
                in the middle.
              </p>
            </div>

            {config.type === 'linear' ? (
              <div className="space-y-3">
                <CustomSlider
                  label="Angle"
                  value={config.angle}
                  min={0}
                  max={359}
                  unit="°"
                  onChange={(angle) => setConfig((p) => ({ ...p, angle }))}
                />
                <div className="flex flex-wrap gap-1 prizm-ui-noselect" role="group" aria-label="Quick angles">
                  {QUICK_ANGLES.map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, angle: deg }))}
                      aria-pressed={config.angle === deg}
                      className={`h-10 px-3 font-mono text-sm cursor-pointer prizm-ui-noselect ${
                        config.angle === deg
                          ? 'bg-[var(--text)] text-[var(--background)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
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
                  label={config.radialShape === 'circle' ? 'Circle size' : 'Ellipse size'}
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

          {/* Stops */}
          <section aria-labelledby="gradient-stops-title">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3 prizm-ui-noselect">
              <h2 id="gradient-stops-title" className="text-xl font-bold text-[var(--text)]">
                Color stops <span className="font-normal text-[var(--text-secondary)]">{config.stops.length} of 8</span>
              </h2>
              <div className="flex flex-wrap items-center gap-1">
                <button type="button" onClick={reverseStops} className={quietBtn}>
                  <ArrowLeftRight size={16} /> Reverse
                </button>
                <button type="button" onClick={distributeStops} className={quietBtn}>
                  Space evenly
                </button>
                <button type="button" onClick={addStop} className={quietBtn}>
                  <Plus size={16} /> Add stop
                </button>
              </div>
            </div>

            <ol>
              {config.stops.map((stop, idx) => (
                <li key={stop.id} className="py-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3 shrink-0 prizm-ui-noselect">
                    <button
                      type="button"
                      onClick={() => openColorPicker(stop.color, (color) => updateStop(stop.id, { color }))}
                      className="w-11 h-11 outline outline-1 -outline-offset-1 outline-[var(--border)] cursor-pointer prizm-ui-noselect"
                      style={{ backgroundColor: stop.color }}
                      aria-label={`Edit stop ${idx + 1} color`}
                    />
                    <button
                      type="button"
                      onClick={() => openColorPicker(stop.color, (color) => updateStop(stop.id, { color }))}
                      className="font-mono text-sm font-medium text-[var(--text)] hover:text-[var(--color-mark)] cursor-pointer prizm-ui-noselect"
                    >
                      {stop.color}
                    </button>
                  </div>

                  <div className="flex-1">
                    <CustomSlider
                      label="Position"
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
                      aria-label={`Remove stop ${idx + 1}`}
                      className="w-10 h-10 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--panel)] self-end sm:self-center cursor-pointer prizm-ui-noselect"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-10">
          {/* Presets */}
          <section aria-labelledby="gradient-presets-title">
            <h2 id="gradient-presets-title" className="text-xl font-bold text-[var(--text)] border-b border-[var(--border)] pb-3">
              Presets
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 prizm-ui-noselect">
              {GRADIENT_PRESETS.map((preset) => (
                <li key={preset.name} className="border-b border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setConfig(preset)}
                    className="group w-full flex items-center gap-4 py-3 text-left cursor-pointer hover:bg-[var(--panel)] prizm-ui-noselect"
                  >
                    <span className="w-20 h-12 shrink-0" style={{ background: buildGradientCss(preset) }} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-base font-medium text-[var(--text)] group-hover:text-[var(--color-mark)]">{preset.name}</span>
                      <span className="block text-sm text-[var(--text-secondary)] capitalize">
                        {preset.type}, {preset.stops.length} stops
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* CSS */}
          <section aria-labelledby="gradient-css-title" className="space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3 prizm-ui-noselect">
              <h2 id="gradient-css-title" className="text-xl font-bold text-[var(--text)]">
                CSS
              </h2>
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(fullCssSnippet);
                  showToast('Copied CSS rule');
                }}
                className={quietBtn}
              >
                <Copy size={16} /> Copy
              </button>
            </div>
            <pre className="p-4 bg-[var(--panel)] font-mono text-sm text-[var(--text)] whitespace-pre-wrap break-all select-text">
              {fullCssSnippet}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}