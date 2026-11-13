import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  Code2,
  Download,
  Pipette,
  Plus,
  Share2,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import {
  analyzePaletteAccessibility,
  describeColor,
  getRecommendedTextColor,
  simulateColorblindness,
} from '../utils/colorMath';
import { buildPaletteSvgCard } from '../utils/shareUrl';
import { OklchScaleStrip } from '../components/ui/OklchScaleStrip';

export const PaletteMakerPage: React.FC = () => {
  const {
    activePalette,
    setActivePalette,
    openColorPicker,
    savePalette,
    openPaletteInPage,
    copyShareLink,
    showToast,
  } = usePrizm();

  const [paletteName, setPaletteName] = useState('Custom Studio Palette');
  const [colors, setColors] = useState<string[]>(activePalette.slice(0, 5));
  const [selectedSlot, setSelectedSlot] = useState<number>(1);

  const syncColors = (next: string[]) => {
    setColors(next);
    setActivePalette(next);
    if (selectedSlot >= next.length) {
      setSelectedSlot(Math.max(0, next.length - 1));
    }
  };

  const addSlot = () => {
    if (colors.length >= 5) {
      showToast('Palettes support up to 5 colors', 'warning');
      return;
    }
    openColorPicker('#8B75C9', (hex) => syncColors([...colors, hex]), 'Add Palette Color');
  };

  const removeSlot = (idx: number) => {
    if (colors.length <= 2) {
      showToast('Keep at least 2 colors in the palette', 'warning');
      return;
    }
    syncColors(colors.filter((_, i) => i !== idx));
  };

  const moveSlot = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= colors.length) return;
    const copy = [...colors];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    syncColors(copy);
  };

  const exportSvgCard = () => {
    const svg = buildPaletteSvgCard({
      title: paletteName,
      colors,
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(paletteName || 'prizm-palette').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported SVG swatch card', 'success');
  };

  const analysis = analyzePaletteAccessibility(colors);
  const bg = colors[0] ?? '#0B0F19';
  const primary = colors[1] ?? '#8B75C9';
  const secondary = colors[2] ?? '#75A9D6';
  const accent = colors[3] ?? '#65BFA5';
  const textCol = colors[4] ?? getRecommendedTextColor(bg);
  const safeSlot = Math.min(selectedSlot, Math.max(0, colors.length - 1));
  const activeScaleHex = colors[safeSlot] ?? primary;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Palette Maker, Grader &amp; Design Visualizer
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Build custom palettes up to 5 colors, check accessibility grades, generate OKLCH scales, and export SVG cards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {colors.length < 5 && (
            <button
              type="button"
              onClick={addSlot}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Color ({colors.length}/5)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => copyShareLink({ page: 'palette-maker', palette: colors })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Share2 size={14} />
            <span>Share Link</span>
          </button>
          <button
            type="button"
            onClick={exportSvgCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Download size={14} />
            <span>Export SVG Card</span>
          </button>
          <button
            type="button"
            onClick={() => openPaletteInPage(colors, 'css-generator')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Code2 size={14} />
            <span>Generate CSS</span>
          </button>
          <button
            type="button"
            onClick={() => savePalette(paletteName, colors, 'Custom')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <BookmarkPlus size={14} />
            <span>Save Palette</span>
          </button>
        </div>
      </div>

      {/* Palette Name + Swatch Editor */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
        <div className="max-w-sm">
          <label htmlFor="palette-maker-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Palette Name
          </label>
          <input
            id="palette-maker-name"
            type="text"
            value={paletteName}
            onChange={(e) => setPaletteName(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none text-sm text-[var(--text)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {colors.map((hex, idx) => {
            const roleHints = ['Background', 'Primary', 'Secondary', 'Accent', 'Ink / Highlight'];
            const txt = getRecommendedTextColor(hex);
            const isSlotSelected = safeSlot === idx;
            return (
              <div
                key={`${hex}-${idx}`}
                className={`rounded-xl bg-[var(--panel)] border overflow-hidden transition-colors ${
                  isSlotSelected ? 'border-[var(--accent)]' : 'border-[var(--border)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSlot(idx);
                    openColorPicker(
                      hex,
                      (newHex) => syncColors(colors.map((c, i) => (i === idx ? newHex : c))),
                      `Edit Palette Color ${idx + 1}`
                    );
                  }}
                  className="w-full h-28 p-3.5 flex flex-col justify-between text-left cursor-pointer"
                  style={{ backgroundColor: hex, color: txt }}
                >
                  <span className="inline-flex items-center gap-1 text-[11px] opacity-85">
                    <Pipette size={11} />
                    <span>{roleHints[idx] ?? `Slot ${idx + 1}`}</span>
                  </span>
                  <div>
                    <div className="font-mono text-sm font-bold">{hex}</div>
                    <div className="text-[11px] opacity-85">{describeColor(hex).adjective}</div>
                  </div>
                </button>
                <div className="p-2.5 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSlot(idx, -1)}
                      aria-label={`Move ${hex} left`}
                      className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowLeft size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === colors.length - 1}
                      onClick={() => moveSlot(idx, 1)}
                      aria-label={`Move ${hex} right`}
                      className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSlot(idx)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                        isSlotSelected
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                    >
                      Scale
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={colors.length <= 2}
                    onClick={() => removeSlot(idx)}
                    aria-label={`Remove ${hex}`}
                    className="p-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--danger)] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* OKLCH 50-950 Shade Scale for Selected Slot */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)] mr-1">Anchor Slot:</span>
          {colors.map((hex, idx) => (
            <button
              key={`scale-slot-${idx}`}
              type="button"
              onClick={() => setSelectedSlot(idx)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono cursor-pointer ${
                safeSlot === idx
                  ? 'border-[var(--accent)] bg-[var(--panel)] text-[var(--text)] font-semibold'
                  : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text-secondary)]'
              }`}
            >
              <span className="w-3 h-3 rounded-xs border border-black/15" style={{ backgroundColor: hex }} />
              <span>{hex}</span>
            </button>
          ))}
        </div>
        <OklchScaleStrip
          baseHex={activeScaleHex}
          subtitle={`Click any 50–950 step to apply directly into slot #${safeSlot + 1}`}
          onSelectStep={(stepHex) => {
            syncColors(colors.map((c, i) => (i === safeSlot ? stepHex : c)));
            showToast(`Updated slot #${safeSlot + 1} to ${stepHex}`, 'success');
          }}
        />
      </section>

      {/* Palette Grader + Design Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Palette Grader */}
        <section className="lg:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Palette Grader
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Contrast, readability &amp; colorblindness quality assessment
              </p>
            </div>
            <span
              className="font-display text-2xl font-bold tabular-nums"
              style={{
                color:
                  analysis.grade === 'A'
                    ? 'var(--success)'
                    : analysis.grade === 'B'
                      ? 'var(--accent)'
                      : 'var(--warning)',
              }}
            >
              {analysis.grade}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[var(--text-secondary)]">Max Contrast Ratio</div>
              <div className="font-mono text-base font-bold text-[var(--text)] tabular-nums mt-0.5">
                {analysis.maxContrast}:1
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
              <div className="text-[var(--text-secondary)]">WCAG AA Pairs</div>
              <div className="font-mono text-base font-bold text-[var(--text)] tabular-nums mt-0.5">
                {analysis.aaCount} / {analysis.pairs.length}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {analysis.recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                {analysis.cvdSafe && i === 1 ? (
                  <Check size={14} className="text-[var(--success)] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle size={14} className="text-[var(--accent)] shrink-0 mt-0.5" />
                )}
                <span>{rec}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--border)] space-y-2">
            <div className="text-xs text-[var(--text-secondary)]">Protanopia Simulation</div>
            <div className="grid grid-cols-5 gap-2">
              {colors.map((hex, i) => (
                <div
                  key={`${hex}-cvd-${i}`}
                  className="h-9 rounded-lg border border-[var(--border)]"
                  style={{ backgroundColor: simulateColorblindness(hex, 'protanopia') }}
                  title={simulateColorblindness(hex, 'protanopia')}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Design Visualizer */}
        <section className="lg:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Design Visualizer
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Live sample webpage rendered using your active palette slots
            </p>
          </div>

          <div
            className="rounded-2xl border border-[var(--border)] p-6 space-y-5"
            style={{ backgroundColor: bg, color: getRecommendedTextColor(bg) }}
          >
            <div className="flex items-center justify-between border-b border-current/15 pb-3">
              <span className="font-display font-bold text-sm" style={{ color: primary }}>
                Atelier UI
              </span>
              <div className="flex items-center gap-4 text-xs opacity-80">
                <span>Overview</span>
                <span>Systems</span>
                <span
                  className="px-3 py-1 rounded-md font-semibold"
                  style={{ backgroundColor: primary, color: getRecommendedTextColor(primary) }}
                >
                  Get Started
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xl font-bold" style={{ color: textCol }}>
                Balanced Palette Composition
              </h3>
              <p className="text-xs opacity-85 max-w-lg leading-relaxed">
                Evaluate how your background, primary brand color, secondary tone, and accent work
                together on cards and call-to-action controls.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className="p-4 rounded-xl border border-current/15 space-y-2"
                style={{ backgroundColor: secondary, color: getRecommendedTextColor(secondary) }}
              >
                <div className="text-xs font-semibold">Feature Card</div>
                <p className="text-[11px] opacity-85">
                  Secondary surface contrast check with sample copy.
                </p>
              </div>
              <div
                className="p-4 rounded-xl border border-current/15 space-y-2"
                style={{ backgroundColor: accent, color: getRecommendedTextColor(accent) }}
              >
                <div className="text-xs font-semibold">Accent Highlight</div>
                <p className="text-[11px] opacity-85">
                  High-intent focus zone for interactive metrics.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
