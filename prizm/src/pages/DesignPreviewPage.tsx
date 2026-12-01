import { useEffect, useMemo, useState } from 'react';
import { Check, Code2, RotateCcw, Share2, Sliders, Undo2 } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { assignPaletteRoles, recommendedTextColor } from '../utils/colorMath.ts';
import type { PaletteRoles } from '../utils/colorMath.ts';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';
import {
  DESIGN_PREVIEW_PRESETS,
  DESIGN_ROLE_ORDER,
  matchingDesignPresetId,
} from '../data/designPreviewPresets.ts';
import type { DesignPreviewPreset } from '../data/designPreviewPresets.ts';

const ROLE_KEYS: { key: keyof PaletteRoles; label: string }[] = [
  { key: 'background', label: 'Page Background' },
  { key: 'surface', label: 'Card Surface' },
  { key: 'primary', label: 'Primary Brand' },
  { key: 'secondary', label: 'Secondary Panel' },
  { key: 'accent', label: 'Accent Highlight' },
  { key: 'text', label: 'Body Text' },
];
const ROLE_LABELS = Object.fromEntries(ROLE_KEYS.map((r) => [r.key, r.label])) as Record<keyof PaletteRoles, string>;

export function DesignPreviewPage() {
  const {
    activePalette,
    navigate,
    openColorPicker,
    requireAuth,
    designPreviewRoles,
    setDesignPreviewRoles,
    shareWebpagePaletteToFeed,
    showToast,
  } = usePrizm();

  const [roles, setRoles] = useState<PaletteRoles>(() =>
    designPreviewRoles ? { ...designPreviewRoles } : assignPaletteRoles(activePalette)
  );

  useEffect(() => {
    if (designPreviewRoles) {
      setRoles({ ...designPreviewRoles });
      setDesignPreviewRoles(null);
      return;
    }
    setRoles(assignPaletteRoles(activePalette));
  }, [activePalette, designPreviewRoles, setDesignPreviewRoles]);

  // Presets set all six roles at once; the previous roles can be restored once with Undo.
  const [undoRoles, setUndoRoles] = useState<PaletteRoles | null>(null);
  const activePresetId = useMemo(() => matchingDesignPresetId(roles), [roles]);
  const activePreset = DESIGN_PREVIEW_PRESETS.find((p) => p.id === activePresetId) || null;

  const applyPreset = (preset: DesignPreviewPreset) => {
    if (activePresetId === preset.id) return;
    setUndoRoles({ ...roles });
    setRoles({ ...preset.roles });
    showToast(`Previewing the ${preset.name} preset`);
  };

  const undoPreset = () => {
    if (!undoRoles) return;
    setRoles(undoRoles);
    setUndoRoles(null);
  };

  // Preset colors get their names in the role pickers ("Prismarine · Aqua").
  const presetNames = new Map<string, string>();
  if (activePreset) {
    DESIGN_ROLE_ORDER.forEach((k) => presetNames.set(activePreset.roles[k], `${activePreset.name}, ${activePreset.roleNames[k]}`));
  }

  const roleValues = Object.values(roles);
  const allSwatches = [...new Set([...activePalette, '#FFFFFF', '#0B0F19', ...roleValues])];
  const swatchOptions = allSwatches.map((hex, i) => ({
    value: hex,
    label:
      i < activePalette.length
        ? `Palette #${i + 1} (${hex})`
        : presetNames.has(hex)
          ? `${presetNames.get(hex)} (${hex})`
          : hex === '#FFFFFF' || hex === '#0B0F19'
            ? `Utility (${hex})`
            : `Custom (${hex})`,
  }));

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Design Preview</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">See your colors on a sample webpage, then share it as a Webpage Palette.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRoles(assignPaletteRoles(activePalette))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
          >
            <RotateCcw size={14} /> Auto-Map Roles
          </button>
          <button
            type="button"
            onClick={() => navigate('palette-maker')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
          >
            <Sliders size={14} /> Edit swatches
          </button>
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to post your Webpage Palette creation to the Community Feed.')) {
                return;
              }
              shareWebpagePaletteToFeed(roles);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:opacity-90 cursor-pointer min-h-10"
          >
            <Share2 size={14} /> Post Webpage Palette
          </button>
          <button
            type="button"
            onClick={() => navigate('css-generator')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Code2 size={14} /> Generate CSS
          </button>
        </div>
      </div>

      {/* Presets: six colors, one per webpage role */}
      <section aria-labelledby="design-presets-title" className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 prizm-ui-noselect">
          <h2 id="design-presets-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Presets <span className="normal-case tracking-normal font-medium">· 6 colors, one per role</span>
          </h2>
          {undoRoles ? (
            <button
              type="button"
              onClick={undoPreset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer min-h-10"
            >
              <Undo2 size={12} /> Undo
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {DESIGN_PREVIEW_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={active}
                title={DESIGN_ROLE_ORDER.map((k) => `${ROLE_LABELS[k]}: ${preset.roleNames[k]} ${preset.roles[k]}`).join('\n')}
                className={`text-left rounded-2xl border bg-[var(--surface)] p-3 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect ${
                  active ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--border)] hover:border-[var(--accent)]/60'
                }`}
              >
                <div className="flex h-9 rounded-lg overflow-hidden border border-[var(--border)]">
                  {DESIGN_ROLE_ORDER.map((k) => (
                    <span key={k} className="flex-1" style={{ backgroundColor: preset.roles[k] }} />
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text)] truncate">{preset.name}</span>
                  {active ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
                      <Check size={11} /> In use
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-snug line-clamp-2">{preset.vibe}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Manual Role Swapper Controls */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ROLE_KEYS.map((rk) => (
          <div key={rk.key} className="flex items-end gap-2.5">
            <button
              type="button"
              onClick={() =>
                openColorPicker(roles[rk.key], (chosen) =>
                  setRoles((prev) => ({ ...prev, [rk.key]: chosen }))
                )
              }
              title={`Click to pick custom color for ${rk.label}`}
              className="w-10 h-10 rounded-xl border border-[var(--border)] hover:border-[var(--accent)] shrink-0 cursor-pointer transition-transform hover:scale-105"
              style={{ backgroundColor: roles[rk.key] }}
            />
            <div className="flex-1 min-w-0">
              <CustomSelect
                label={rk.label}
                value={roles[rk.key]}
                options={swatchOptions}
                onChange={(val) => setRoles((prev) => ({ ...prev, [rk.key]: val }))}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Full Realistic Mockup Driven by Semantic Roles */}
      <div
        className="rounded-3xl border border-[var(--border)] overflow-hidden shadow-2xl transition-colors"
        style={{ backgroundColor: roles.background, color: roles.text }}
      >
        {/* Mockup Top Navbar */}
        <header
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ backgroundColor: roles.surface, borderColor: 'rgba(148,163,184,0.2)' }}
        >
          <div className="flex items-center gap-2.5 font-bold text-sm">
            <span className="w-4 h-4 rounded-md" style={{ backgroundColor: roles.primary }} />
            <span>NovaAnalytics</span>
          </div>
          <div className="hidden sm:flex items-center gap-6 text-xs opacity-80">
            <span>Overview</span>
            <span>Pipelines</span>
            <span>Billing</span>
          </div>
          <span
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium"
            style={{ backgroundColor: roles.primary, color: recommendedTextColor(roles.primary) }}
          >
            Deploy app
          </span>
        </header>

        {/* Mockup Hero + KPIs */}
        <div className="p-6 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span
                className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: roles.accent,
                  color: recommendedTextColor(roles.accent),
                }}
              >
                Release 4.2 Ready
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
                Ship coherent product systems with verified contrast.
              </h2>
              <p className="text-sm opacity-80 leading-relaxed max-w-xl">
                Every button, stat tile, table row, and badge below inherits directly from your 6 active Prizm semantic role tokens.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <span
                  className="px-5 py-2.5 rounded-xl text-xs font-medium shadow-sm"
                  style={{
                    backgroundColor: roles.primary,
                    color: recommendedTextColor(roles.primary),
                  }}
                >
                  Start Free trial
                </span>
                <span
                  className="px-5 py-2.5 rounded-xl text-xs font-medium border"
                  style={{
                    backgroundColor: roles.secondary,
                    color: recommendedTextColor(roles.secondary),
                    borderColor: 'rgba(148,163,184,0.25)',
                  }}
                >
                  View architecture
                </span>
              </div>
            </div>

            {/* Mockup Feature Card */}
            <div
              className="lg:col-span-5 rounded-2xl p-5 border space-y-4"
              style={{ backgroundColor: roles.surface, borderColor: 'rgba(148,163,184,0.2)' }}
            >
              <div className="text-xs font-bold uppercase tracking-wider opacity-70">
                Weekly throughput
              </div>
              <div className="text-3xl font-mono font-bold" style={{ color: roles.accent }}>
                99.98%
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[38, 64, 92].map((h, i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl flex items-end p-2 text-xs font-mono font-bold"
                    style={{
                      backgroundColor: roles.secondary,
                      color: recommendedTextColor(roles.secondary),
                    }}
                  >
                    <div
                      className="w-full rounded-md"
                      style={{ height: `${h}%`, backgroundColor: i === 2 ? roles.primary : roles.accent }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Mini Feature Panels */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { title: 'Semantic Surfaces', tag: 'Token 01', desc: 'Crisp layered elevation separating chrome from focal cards.' },
              { title: 'Accessible Emphasis', tag: 'Token 02', desc: 'Readable CTA buttons and high-visibility status pills.' },
              { title: 'Export Ready', tag: 'Token 03', desc: 'Compile directly to CSS custom properties or Tailwind @theme.' },
            ].map((item) => (
              <div
                key={item.title}
                className="p-5 rounded-2xl border space-y-2"
                style={{ backgroundColor: roles.surface, borderColor: 'rgba(148,163,184,0.2)' }}
              >
                <span className="text-xs font-mono font-bold" style={{ color: roles.accent }}>
                  {item.tag}
                </span>
                <div className="text-sm font-bold">{item.title}</div>
                <p className="text-xs opacity-80 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
