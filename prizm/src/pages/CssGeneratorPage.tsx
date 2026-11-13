import React, { useState } from 'react';
import { Copy, Download, Pipette } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import { generateDesignTokens, type DesignTokenFormat } from '../utils/designTokens';

const FORMAT_TABS: Array<{ id: DesignTokenFormat; label: string; ext: string; mime: string }> = [
  { id: 'css', label: 'CSS Variables', ext: 'css', mime: 'text/css;charset=utf-8' },
  { id: 'tailwind', label: 'Tailwind v4 @theme', ext: 'css', mime: 'text/css;charset=utf-8' },
  { id: 'scss', label: 'SCSS Maps', ext: 'scss', mime: 'text/x-scss;charset=utf-8' },
  { id: 'json', label: 'W3C tokens.json', ext: 'json', mime: 'application/json;charset=utf-8' },
];

export const CssGeneratorPage: React.FC = () => {
  const { activePalette, setActivePalette, openColorPicker, copyText, showToast } = usePrizm();
  const [format, setFormat] = useState<DesignTokenFormat>('css');
  const [prefix, setPrefix] = useState('prizm');
  const [includeRgbTriplets, setIncludeRgbTriplets] = useState(true);
  const [includeUtilities, setIncludeUtilities] = useState(true);
  const [includeScale, setIncludeScale] = useState(true);

  const colors = activePalette.length > 0 ? activePalette : ['#0B0F19', '#8B75C9', '#75A9D6', '#65BFA5', '#E5E7EB'];
  const semanticNames = ['background', 'primary', 'secondary', 'accent', 'text'];

  const cleanPrefix = prefix.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'prizm';
  const activeMeta = FORMAT_TABS.find((t) => t.id === format) ?? FORMAT_TABS[0];

  const output = generateDesignTokens(format, {
    prefix: cleanPrefix,
    colors,
    includeRgbTriplets,
    includeUtilities,
    includeScale,
  });

  const downloadTokens = () => {
    const filename =
      format === 'json'
        ? `${cleanPrefix}-tokens.json`
        : format === 'tailwind'
          ? `${cleanPrefix}-theme.css`
          : `${cleanPrefix}-tokens.${activeMeta.ext}`;
    const blob = new Blob([output], { type: activeMeta.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`, 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            CSS &amp; Design Token Exporter
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Export CSS custom properties, Tailwind v4 @theme blocks, SCSS maps, and W3C Design Tokens JSON with OKLCH 50–950 scales
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(output, activeMeta.label)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Copy size={14} />
            <span>Copy {activeMeta.ext.toUpperCase()}</span>
          </button>
          <button
            type="button"
            onClick={downloadTokens}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Download size={14} />
            <span>Download .{activeMeta.ext}</span>
          </button>
        </div>
      </div>

      {/* Format Tabs */}
      <div
        role="tablist"
        aria-label="Design token output format"
        className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]"
      >
        {FORMAT_TABS.map((tab) => {
          const active = format === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFormat(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
              style={active ? { backgroundColor: 'var(--accent)' } : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-[var(--text)]">
            Token Configuration
          </h2>

          <div>
            <label htmlFor="css-prefix" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Namespace Prefix
            </label>
            <input
              id="css-prefix"
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none font-mono text-sm text-[var(--text)]"
              placeholder="prizm"
            />
          </div>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center gap-2.5 text-[var(--text)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeScale}
                onChange={(e) => setIncludeScale(e.target.checked)}
                className="accent-[var(--accent)] w-4 h-4"
              />
              <span>Include OKLCH 50–950 primary shade scale</span>
            </label>
            {format === 'css' && (
              <>
                <label className="flex items-center gap-2.5 text-[var(--text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRgbTriplets}
                    onChange={(e) => setIncludeRgbTriplets(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                  <span>Include RGB triplets for alpha transparency</span>
                </label>
                <label className="flex items-center gap-2.5 text-[var(--text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeUtilities}
                    onChange={(e) => setIncludeUtilities(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                  <span>Include semantic utility helper classes</span>
                </label>
              </>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Palette Tokens
            </span>
            {colors.map((hex, i) => (
              <button
                key={`${hex}-${i}`}
                type="button"
                onClick={() =>
                  openColorPicker(
                    hex,
                    (newHex) => setActivePalette(colors.map((c, idx) => (idx === i ? newHex : c))),
                    `Edit --${cleanPrefix}-${semanticNames[i] ?? `color-${i + 1}`}`
                  )
                }
                className="w-full p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-6 h-6 rounded-md border border-[var(--border)]"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="font-mono text-xs text-[var(--text)]">
                    {cleanPrefix}-{semanticNames[i] ?? `color-${i + 1}`}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-secondary)]">
                  <span>{hex}</span>
                  <Pipette size={12} />
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              {activeMeta.label} Output
            </h2>
            <span className="font-mono text-[11px] text-[var(--text-secondary)]">
              {format === 'json' ? 'W3C Design Tokens Format' : format === 'tailwind' ? 'Tailwind CSS v4' : format.toUpperCase()}
            </span>
          </div>
          <pre
            data-testid="token-exporter-output"
            className="p-5 rounded-xl bg-[var(--panel)] border border-[var(--border)] font-mono text-xs text-[var(--text)] overflow-x-auto max-h-[540px] leading-relaxed"
          >
            {output}
          </pre>
        </section>
      </div>
    </div>
  );
};
