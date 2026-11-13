import { useMemo, useState } from 'react';
import { Code2, Copy, Download, Sliders } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
} from '../utils/exportHelpers.js';

export function CssGeneratorPage() {
  const { activePalette, navigate, showToast } = usePrizm();

  const [namingMode, setNamingMode] = useState('semantic');

  const cssVars = useMemo(
    () => formatCssVariablesExport(activePalette, namingMode),
    [activePalette, namingMode]
  );
  const scssVars = useMemo(
    () => formatScssExport(activePalette, namingMode),
    [activePalette, namingMode]
  );
  const tailwindTheme = useMemo(
    () => formatTailwindThemeExport(activePalette),
    [activePalette]
  );

  const combinedDownload = `${cssVars}\n\n/* SCSS */\n${scssVars}\n\n/* Tailwind CSS v4 */\n${tailwindTheme}\n`;

  const copyBlock = async (label, text) => {
    await copyTextToClipboard(text);
    showToast(`Copied ${label} snippet`);
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">CSS &amp; Token Generator</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Turn your active palette into copy-ready CSS Custom Properties, SCSS variables, or Tailwind v4 <code className="font-mono">@theme</code> tokens.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('palette-maker')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <Sliders size={14} /> Edit Palette
          </button>
          <button
            type="button"
            onClick={() => {
              downloadTextFile('prizm-tokens.css', combinedDownload, 'text/css;charset=utf-8');
              showToast('Downloaded prizm-tokens.css', 'success');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Download size={14} /> Download .css
          </button>
        </div>
      </div>

      {/* Active Swatch Strip + Naming Mode */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {activePalette.map((hex, i) => (
            <div
              key={`${hex}_${i}`}
              title={hex}
              className="w-10 h-10 rounded-xl border border-[var(--border)] shadow-sm"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[var(--background)] border border-[var(--border)] self-start sm:self-auto">
          {[
            { id: 'semantic', label: 'Semantic Roles' },
            { id: 'numbered', label: 'Numbered (--color-1)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setNamingMode(m.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                namingMode === m.id
                  ? 'bg-[var(--panel)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Token Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[
          { title: 'CSS Custom Properties', code: cssVars },
          { title: 'SCSS Variables', code: scssVars },
          { title: 'Tailwind v4 @theme', code: tailwindTheme },
        ].map((block) => (
          <section
            key={block.title}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--text)] flex items-center gap-1.5">
                <Code2 size={15} className="text-[var(--accent)]" />
                {block.title}
              </h2>
              <button
                type="button"
                onClick={() => copyBlock(block.title, block.code)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-semibold text-[var(--accent)] cursor-pointer"
              >
                <Copy size={12} /> Copy
              </button>
            </div>
            <pre className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] overflow-x-auto leading-relaxed">
              {block.code}
            </pre>
          </section>
        ))}
      </div>
    </div>
  );
}
