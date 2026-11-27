import { useEffect, useState } from 'react';
import { Code2, RotateCcw, Share2, Sliders } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { assignPaletteRoles, recommendedTextColor } from '../utils/colorMath.ts';
import type { PaletteRoles } from '../utils/colorMath.ts';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';

const ROLE_KEYS: { key: keyof PaletteRoles; label: string }[] = [
  { key: 'background', label: 'Page Background' },
  { key: 'surface', label: 'Card Surface' },
  { key: 'primary', label: 'Primary Brand' },
  { key: 'secondary', label: 'Secondary Panel' },
  { key: 'accent', label: 'Accent Highlight' },
  { key: 'text', label: 'Body Text' },
];

export function DesignPreviewPage() {
  const {
    activePalette,
    navigate,
    openColorPicker,
    requireAuth,
    designPreviewRoles,
    setDesignPreviewRoles,
    shareWebpagePaletteToFeed,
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

  const roleValues = Object.values(roles);
  const allSwatches = [...new Set([...activePalette, '#FFFFFF', '#0B0F19', ...roleValues])];
  const swatchOptions = allSwatches.map((hex, i) => ({
    value: hex,
    label:
      i < activePalette.length
        ? `Palette #${i + 1} (${hex})`
        : hex === '#FFFFFF' || hex === '#0B0F19'
          ? `Utility (${hex})`
          : `Custom (${hex})`,
  }));

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Design Preview</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Preview how your colors map to webpage roles and share your Webpage Palette creation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRoles(assignPaletteRoles(activePalette))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <RotateCcw size={14} /> Auto-Map Roles
          </button>
          <button
            type="button"
            onClick={() => navigate('palette-maker')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            <Sliders size={14} /> Edit Swatches
          </button>
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to post your Webpage Palette creation to the Community Feed.')) {
                return;
              }
              shareWebpagePaletteToFeed(roles);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <Share2 size={14} /> Post Webpage Palette
          </button>
          <button
            type="button"
            onClick={() => navigate('css-generator')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Code2 size={14} /> Generate CSS
          </button>
        </div>
      </div>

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
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: roles.primary, color: recommendedTextColor(roles.primary) }}
          >
            Deploy App
          </span>
        </header>

        {/* Mockup Hero + KPIs */}
        <div className="p-6 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span
                className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: roles.accent,
                  color: recommendedTextColor(roles.accent),
                }}
              >
                Release 4.2 Ready
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Ship coherent product systems with verified contrast.
              </h2>
              <p className="text-sm opacity-80 leading-relaxed max-w-xl">
                Every button, stat tile, table row, and badge below inherits directly from your 6 active Prizm semantic role tokens.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <span
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold shadow-sm"
                  style={{
                    backgroundColor: roles.primary,
                    color: recommendedTextColor(roles.primary),
                  }}
                >
                  Start Free Trial
                </span>
                <span
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold border"
                  style={{
                    backgroundColor: roles.secondary,
                    color: recommendedTextColor(roles.secondary),
                    borderColor: 'rgba(148,163,184,0.25)',
                  }}
                >
                  View Architecture
                </span>
              </div>
            </div>

            {/* Mockup Feature Card */}
            <div
              className="lg:col-span-5 rounded-2xl p-5 border space-y-4"
              style={{ backgroundColor: roles.surface, borderColor: 'rgba(148,163,184,0.2)' }}
            >
              <div className="text-xs font-bold uppercase tracking-wider opacity-70">
                Weekly Throughput
              </div>
              <div className="text-3xl font-mono font-extrabold" style={{ color: roles.accent }}>
                99.98%
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[38, 64, 92].map((h, i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl flex items-end p-2 text-[10px] font-mono font-bold"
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
                <span className="text-[11px] font-mono font-bold" style={{ color: roles.accent }}>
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
