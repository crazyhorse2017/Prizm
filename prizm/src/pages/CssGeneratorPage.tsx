import { useMemo, useState } from 'react';
import { Code2, Copy, Download, Layers, Sliders } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import {
  copyTextToClipboard,
  downloadTextFile,
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
  formatW3cTokensJson,
} from '../utils/exportHelpers.ts';

export function CssGeneratorPage() {
  const {
    activePalette,
    navigate,
    showToast,
    canUseExport,
    openCheckoutModal,
  } = usePrizm();

  const [namingMode, setNamingMode] = useState<'semantic' | 'numbered' | string>('semantic');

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
  const w3cTokens = useMemo(
    () => formatW3cTokensJson(activePalette, 'prizm-palette'),
    [activePalette]
  );

  const combinedBundle = useMemo(
    () =>
      [
        '/* Prizm Design Tokens Bundle */',
        '/* Generated with Prizm Studio (https://prizm.app) */',
        '',
        '/* === 1. CSS Custom Properties === */',
        cssVars,
        '',
        '/* === 2. SCSS Variables === */',
        scssVars,
        '',
        '/* === 3. Tailwind CSS v4 @theme === */',
        tailwindTheme,
        '',
        '/* === 4. W3C Design Tokens JSON === */',
        w3cTokens,
        '',
      ].join('\n'),
    [cssVars, scssVars, tailwindTheme, w3cTokens]
  );

  const canScss = canUseExport('scss');
  const canTailwind = canUseExport('tailwind');
  const canJson = canUseExport('json');
  const canBundle = canUseExport('bundle');

  const handleProAction = () => {
    openCheckoutModal(
      'Unlock SCSS, Tailwind v4 @theme, W3C Design Tokens JSON, and full bundle exports with Prizm Pro.'
    );
  };

  const copyBlock = async (label: string, text: string) => {
    await copyTextToClipboard(text);
    showToast(`Copied ${label} snippet`);
  };

  const handleDownloadFreeCss = () => {
    // Download .css downloads ONLY cssVars (Free per Ruling 5)
    downloadTextFile('prizm-tokens.css', cssVars, 'text/css;charset=utf-8');
    showToast('Downloaded prizm-tokens.css', 'success');
  };

  const handleDownloadBundle = () => {
    if (!canBundle) {
      handleProAction();
      return;
    }
    downloadTextFile('prizm-tokens-bundle.txt', combinedBundle, 'text/plain;charset=utf-8');
    showToast('Downloaded prizm-tokens-bundle.txt', 'success');
  };

  const panels = [
    {
      id: 'css',
      title: 'CSS Custom Properties',
      format: 'css',
      isPro: false,
      badgeLabel: '',
      unlocked: true,
      filename: 'prizm-tokens.css',
      mime: 'text/css;charset=utf-8',
      code: cssVars,
      description: 'Standard W3C :root custom properties for modern browsers and stylesheets.',
    },
    {
      id: 'scss',
      title: 'SCSS Variables',
      format: 'scss',
      isPro: true,
      badgeLabel: 'Plus',
      unlocked: canScss,
      filename: 'prizm-variables.scss',
      mime: 'text/x-scss;charset=utf-8',
      code: scssVars,
      description: 'Sass preprocessor variables for component-scoped Sass workflows.',
    },
    {
      id: 'tailwind',
      title: 'Tailwind v4 @theme',
      format: 'tailwind',
      isPro: true,
      badgeLabel: 'Plus',
      unlocked: canTailwind,
      filename: 'prizm-tailwind-theme.css',
      mime: 'text/css;charset=utf-8',
      code: tailwindTheme,
      description: 'Modern Tailwind CSS v4 CSS-first @theme token directive declarations.',
    },
    {
      id: 'json',
      title: 'W3C Design Tokens JSON',
      format: 'json',
      isPro: true,
      badgeLabel: 'Pro',
      unlocked: canJson,
      filename: 'prizm-tokens.json',
      mime: 'application/json;charset=utf-8',
      code: w3cTokens,
      description: 'Design Tokens Community Group (DTCG) JSON format for Figma and Style Dictionary.',
    },
  ];

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4 prizm-ui-noselect">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">CSS &amp; Token Generator</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Turn your active palette into copy-ready CSS Custom Properties, SCSS variables, Tailwind v4 <code className="font-mono">@theme</code> tokens, or W3C JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('palette-maker')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <Sliders size={14} /> Edit Palette
          </button>
          <button
            type="button"
            onClick={handleDownloadFreeCss}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            title="Download pure CSS Custom Properties (Free)"
          >
            <Download size={14} /> Download .css
          </button>
          <button
            type="button"
            onClick={handleDownloadBundle}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer border transition-colors ${
              canBundle
                ? 'bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] border-[var(--border)]'
                : 'bg-[var(--crown-gold-soft)] border-[var(--crown-gold)]/40 text-[var(--text)] hover:border-[var(--crown-gold)]'
            }`}
            title={canBundle ? 'Download complete 4-format bundle (.txt)' : 'Unlock combined multi-format bundle with Prizm Pro'}
          >
            <Layers size={14} className={canBundle ? 'text-[var(--accent)]' : 'text-[var(--crown-gold)]'} />
            <span>Download Bundle</span>
            {!canBundle && <CrownBadge label="Pro" size={12} />}
          </button>
        </div>
      </div>

      {/* Active Swatch Strip + Naming Mode */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 prizm-ui-noselect">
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

      {/* 4 Token Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {panels.map((block) => (
          <section
            key={block.id}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between space-y-3 relative overflow-hidden"
          >
            <div className="flex items-center justify-between prizm-ui-noselect">
              <div className="flex items-center gap-2 min-w-0">
                <Code2 size={16} className="text-[var(--accent)] shrink-0" />
                <h2 className="text-sm font-bold text-[var(--text)] truncate">
                  {block.title}
                </h2>
                {block.isPro && (
                  <CrownBadge label={block.badgeLabel || 'Pro'} size={11} className="shrink-0" />
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!block.unlocked) {
                      handleProAction();
                      return;
                    }
                    copyBlock(block.title, block.code);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    block.unlocked
                      ? 'bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--accent)]'
                      : 'bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] hover:bg-[var(--crown-gold-soft)]/80'
                  }`}
                  title={block.unlocked ? `Copy ${block.title}` : 'Unlock with Prizm Pro'}
                >
                  <Copy size={12} />
                  <span>{block.unlocked ? 'Copy' : 'Unlock'}</span>
                </button>

                {block.unlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile(block.filename, block.code, block.mime);
                      showToast(`Downloaded ${block.filename}`, 'success');
                    }}
                    aria-label={`Download ${block.filename}`}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
                    title={`Download ${block.filename}`}
                  >
                    <Download size={13} />
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed prizm-ui-noselect">
              {block.description}
            </p>

            {block.unlocked ? (
              <pre className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] overflow-x-auto leading-relaxed select-text min-h-[170px] max-h-[320px]">
                {block.code}
              </pre>
            ) : (
              <div className="relative rounded-2xl overflow-hidden min-h-[170px]">
                {/* Truncated 3-line blurred stub in DOM so full tokens are never exposed while locked */}
                <pre
                  aria-hidden="true"
                  className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] leading-relaxed overflow-hidden select-none filter blur-[3px] opacity-35 max-h-[170px]"
                >
                  {block.code.split('\n').slice(0, 3).join('\n') + '\n/* Upgrade to Pro to unlock full tokens... */'}
                </pre>

                {/* Pro Locked Overlay */}
                <div className="absolute inset-0 rounded-2xl bg-[var(--surface)]/85 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center space-y-2.5 prizm-ui-noselect border border-[var(--border)]">
                  <CrownBadge label="Pro Token Format" size={14} />
                  <div className="text-xs font-bold text-[var(--text)]">
                    Unlock with Prizm Pro
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] max-w-xs leading-normal">
                    Copy, customize, and export {block.title} alongside full design token bundles.
                  </p>
                  <button
                    type="button"
                    onClick={handleProAction}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shadow-sm"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                  >
                    Unlock w/ Pro
                  </button>
                </div>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
