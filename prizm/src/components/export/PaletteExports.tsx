import { useMemo, useState } from 'react';
import { Copy, Download, Layers, Lock, Sliders } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { CrownBadge } from '../ui/CrownBadge.tsx';
import { downloadZipFile } from '../../utils/zipWriter.ts';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
  formatW3cTokensJson,
} from '../../utils/exportHelpers.ts';
import {
  buildAcoFile,
  buildAseFile,
  buildPdfSwatches,
  buildProcreateSwatches,
  downloadBytes,
  formatCssInJsExport,
  formatCssModulesExport,
  formatLessExport,
  formatSketchPalette,
  formatStyleDictionaryJson,
  formatStylusExport,
  formatSvgSwatches,
  formatTailwindV3Config,
  formatTokensStudioJson,
} from '../../utils/paletteFormats.ts';

/*
 * Every palette export in one place, shared by the CSS Generator (/dev/css-generator) and Design
 * Studio's Palette Export (/design/export). Code formats show a preview to copy; design-app swatch
 * files download. Each format is gated by plan in utils/plans.ts (canUseExportFormat).
 */

type Plan = 'plus' | 'pro' | null;

type CodeFormat = { id: string; label: string; file: string; mime: string; plan: Plan; about: string; code: string };
type DesignFile = { id: string; label: string; app: string; file: string; mime: string; plan: Plan; bytes: () => Uint8Array | string };

const PLAN_NAME = { plus: 'Plus', pro: 'Pro' };

export function PaletteExports({ title, intro, designFirst = false }: { title: string; intro: string; designFirst?: boolean }) {
  const { activePalette, navigate, showToast, canUseExport, openCheckoutModal } = usePrizm();
  const [mode, setMode] = useState<string>('semantic');
  const [active, setActive] = useState('css');

  const code: CodeFormat[] = useMemo(
    () => [
      { id: 'css', label: 'CSS', file: 'prizm-tokens.css', mime: 'text/css', plan: null, about: 'Custom properties on :root.', code: formatCssVariablesExport(activePalette, mode) },
      { id: 'scss', label: 'SCSS', file: 'prizm-variables.scss', mime: 'text/x-scss', plan: 'plus', about: 'Sass variables.', code: formatScssExport(activePalette, mode) },
      { id: 'less', label: 'Less', file: 'prizm-variables.less', mime: 'text/x-less', plan: 'plus', about: 'Less variables.', code: formatLessExport(activePalette, mode) },
      { id: 'stylus', label: 'Stylus', file: 'prizm-variables.styl', mime: 'text/x-stylus', plan: 'plus', about: 'Stylus variables.', code: formatStylusExport(activePalette, mode) },
      { id: 'tailwind', label: 'Tailwind v4', file: 'prizm-tailwind-theme.css', mime: 'text/css', plan: 'plus', about: 'A Tailwind v4 @theme block to import in your main CSS.', code: formatTailwindThemeExport(activePalette) },
      { id: 'tailwind3', label: 'Tailwind v3', file: 'tailwind.config.js', mime: 'text/javascript', plan: 'plus', about: 'A tailwind.config.js that adds the colors as prizm-*.', code: formatTailwindV3Config(activePalette, mode) },
      { id: 'cssinjs', label: 'CSS-in-JS', file: 'prizm-theme.js', mime: 'text/javascript', plan: 'plus', about: 'A theme object for Styled Components, Emotion or Vanilla Extract.', code: formatCssInJsExport(activePalette, mode) },
      { id: 'cssmodules', label: 'CSS Modules', file: 'colors.module.css', mime: 'text/css', plan: 'plus', about: 'CSS Modules @value names to import into any module.', code: formatCssModulesExport(activePalette, mode) },
      { id: 'json', label: 'W3C JSON', file: 'prizm-tokens.json', mime: 'application/json', plan: 'pro', about: 'Design Tokens Community Group (DTCG) JSON.', code: formatW3cTokensJson(activePalette, 'prizm-palette') },
      { id: 'styledictionary', label: 'Style Dictionary', file: 'prizm-style-dictionary.json', mime: 'application/json', plan: 'pro', about: 'Source tokens for Style Dictionary to build into any platform.', code: formatStyleDictionaryJson(activePalette, mode) },
      { id: 'tokensstudio', label: 'Tokens Studio', file: 'prizm-tokens-studio.json', mime: 'application/json', plan: 'pro', about: 'A token set to load into Tokens Studio for Figma.', code: formatTokensStudioJson(activePalette, mode) },
    ],
    [activePalette, mode]
  );

  const design: DesignFile[] = useMemo(
    () => [
      { id: 'svg', label: 'SVG swatch sheet', app: 'Any browser or vector app', file: 'prizm-palette.svg', mime: 'image/svg+xml', plan: null, bytes: () => formatSvgSwatches(activePalette) },
      { id: 'pdf', label: 'PDF swatch sheet', app: 'Print or share', file: 'prizm-palette.pdf', mime: 'application/pdf', plan: 'plus', bytes: () => buildPdfSwatches(activePalette) },
      { id: 'ase', label: 'Adobe Swatch Exchange (.ase)', app: 'Illustrator, Photoshop, InDesign, Affinity', file: 'prizm-palette.ase', mime: 'application/octet-stream', plan: 'plus', bytes: () => buildAseFile(activePalette, mode) },
      { id: 'aco', label: 'Photoshop swatches (.aco)', app: 'Photoshop', file: 'prizm-palette.aco', mime: 'application/octet-stream', plan: 'plus', bytes: () => buildAcoFile(activePalette, mode) },
      { id: 'sketch', label: 'Sketch palette', app: 'Sketch, with the Sketch Palettes plugin', file: 'prizm.sketchpalette', mime: 'application/json', plan: 'plus', bytes: () => formatSketchPalette(activePalette) },
      { id: 'procreate', label: 'Procreate swatches', app: 'Procreate on iPad', file: 'prizm.swatches', mime: 'application/zip', plan: 'plus', bytes: () => buildProcreateSwatches(activePalette) },
    ],
    [activePalette, mode]
  );

  const unlock = (plan: Plan, what: string) =>
    openCheckoutModal(
      plan === 'plus'
        ? `${what} is included with Prizm Plus ($5/mo) and Prizm Pro.`
        : `${what} is included with Prizm Pro, along with every other format and the full bundle.`,
      { initialTier: plan === 'plus' ? 'plus_monthly' : 'pro_monthly' }
    );

  const current = code.find((f) => f.id === active) || code[0];
  const currentOpen = canUseExport(current.id);
  const canBundle = canUseExport('bundle');

  const saveDesignFile = (f: DesignFile) => {
    if (!canUseExport(f.id)) return unlock(f.plan, f.label);
    const out = f.bytes();
    if (typeof out === 'string') downloadTextFile(f.file, out, `${f.mime};charset=utf-8`);
    else downloadBytes(f.file, out, f.mime);
    showToast(`Downloaded ${f.file}`, 'success');
  };

  const downloadBundle = () => {
    if (!canBundle) return unlock('pro', 'The full bundle');
    downloadZipFile('prizm-tokens.zip', [
      ...code.map((f) => ({ name: `prizm-tokens/code/${f.file}`, content: `${f.code}\n` })),
      ...design.map((f) => ({ name: `prizm-tokens/design/${f.file}`, content: f.bytes() })),
      {
        name: 'prizm-tokens/README.md',
        content: [
          '# Prizm palette',
          '',
          `Colors: ${activePalette.join(', ')}`,
          '',
          '| File | Use it for |',
          '| --- | --- |',
          ...code.map((f) => `| code/${f.file} | ${f.label}: ${f.about} |`),
          ...design.map((f) => `| design/${f.file} | ${f.label}: ${f.app} |`),
          '',
          'Made with Prizm: https://prizmstudios.app',
          '',
        ].join('\n'),
      },
    ]);
    showToast('Downloaded prizm-tokens.zip', 'success');
  };

  const codeSection = (
    <section aria-labelledby="pe-code" className="space-y-3">
      <h2 id="pe-code" className="text-lg font-semibold text-[var(--text)]">Code</h2>
      <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] prizm-ui-noselect" role="tablist" aria-label="Code format">
        {code.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={f.id === current.id}
            onClick={() => setActive(f.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 min-h-10 text-sm border-b-2 -mb-px cursor-pointer ${
              f.id === current.id
                ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            {f.label}
            {f.plan && !canUseExport(f.id) ? <Lock size={11} aria-label="Locked" /> : null}
          </button>
        ))}
      </div>

      <div className="border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3" role="tabpanel">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-[var(--text-secondary)]">
            {current.about} <span className="font-mono text-xs">{current.file}</span>
          </p>
          {currentOpen ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  await copyTextToClipboard(current.code);
                  showToast(`Copied ${current.label}`);
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-10 text-sm bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer"
              >
                <Copy size={14} /> Copy
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(current.file, current.code, `${current.mime};charset=utf-8`);
                  showToast(`Downloaded ${current.file}`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-10 text-sm bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] cursor-pointer"
              >
                <Download size={14} /> Download
              </button>
            </div>
          ) : null}
        </div>

        {currentOpen ? (
          <pre className="p-4 bg-[var(--panel)] font-mono text-xs text-[var(--text)] overflow-x-auto leading-relaxed select-text min-h-[170px] max-h-[360px]">
            {current.code}
          </pre>
        ) : (
          <div className="relative min-h-[170px]">
            {/* Only the first lines, blurred, so the tokens aren't in the page while locked. */}
            <pre aria-hidden="true" className="p-4 bg-[var(--background)] font-mono text-xs text-[var(--text)] leading-relaxed overflow-hidden select-none blur-[3px] opacity-35 max-h-[170px]">
              {current.code.split('\n').slice(0, 3).join('\n')}
            </pre>
            <div className="absolute inset-0 bg-[var(--panel)]/85 flex flex-col items-center justify-center p-4 text-center gap-2.5 prizm-ui-noselect">
              <CrownBadge label={PLAN_NAME[current.plan || 'pro']} size={14} />
              <p className="text-sm text-[var(--text)]">
                {current.label} comes with Prizm {current.plan === 'plus' ? 'Plus or Pro' : 'Pro'}.
              </p>
              <button
                type="button"
                onClick={() => unlock(current.plan, current.label)}
                className="inline-flex items-center px-4 min-h-10 text-sm font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                Unlock {current.label}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );

  const designSection = (
    <section aria-labelledby="pe-design" className="space-y-3">
      <h2 id="pe-design" className="text-lg font-semibold text-[var(--text)]">Design files</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {design.map((f) => {
          const open = canUseExport(f.id);
          return (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => saveDesignFile(f)}
                className="w-full h-full text-left flex items-start justify-between gap-3 border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-secondary)] p-4 cursor-pointer"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[var(--text)]">{f.label}</span>
                  <span className="block text-sm text-[var(--text-secondary)] mt-0.5">{f.app}</span>
                </span>
                {open ? (
                  <Download size={16} className="shrink-0 mt-0.5 text-[var(--text-secondary)]" aria-hidden="true" />
                ) : (
                  <CrownBadge label={PLAN_NAME[f.plan || 'pro']} size={12} className="shrink-0 mt-0.5" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="prizm-page-enter space-y-8 pb-12 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="prizm-ui-noselect">
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">{title}</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">{intro}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('palette-maker')}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-10 border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <Sliders size={14} /> Edit palette
          </button>
          <button
            type="button"
            onClick={downloadBundle}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-10 text-sm font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Layers size={14} /> Download everything (.zip)
            {!canBundle && <CrownBadge label="Pro" size={12} />}
          </button>
        </div>
      </div>

      <div className="border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 prizm-ui-noselect">
        <div className="flex items-center gap-2" aria-label="Your palette">
          {activePalette.map((hex, i) => (
            <span key={`${hex}_${i}`} title={hex} className="w-10 h-10 border border-[var(--border)]" style={{ backgroundColor: hex }} />
          ))}
        </div>
        <div className="inline-flex p-1 bg-[var(--panel)] self-start sm:self-auto" role="group" aria-label="Color names">
          {[
            { id: 'semantic', label: 'Role names' },
            { id: 'numbered', label: 'Numbered' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`px-3.5 min-h-10 text-sm cursor-pointer ${
                mode === m.id ? 'bg-[var(--surface)] text-[var(--text)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {designFirst ? designSection : codeSection}
      {designFirst ? codeSection : designSection}
    </div>
  );
}
