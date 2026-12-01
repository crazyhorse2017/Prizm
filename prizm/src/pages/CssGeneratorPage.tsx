import { useMemo, useState } from 'react';
import { Code2, Copy, Download, Layers, Sliders } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import { downloadZipFile } from '../utils/zipWriter.ts';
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

  // Pro bundle: a real .zip with one file per format (folder "prizm-tokens/" inside the archive).
  const bundleEntries = useMemo(
    () => [
      { name: 'prizm-tokens/tokens.css', content: `${cssVars}\n` },
      { name: 'prizm-tokens/variables.scss', content: `${scssVars}\n` },
      { name: 'prizm-tokens/tailwind-theme.css', content: `${tailwindTheme}\n` },
      { name: 'prizm-tokens/tokens.json', content: `${w3cTokens}\n` },
      {
        name: 'prizm-tokens/README.md',
        content: [
          '# Prizm design tokens',
          '',
          `Palette: ${activePalette.join(', ')}`,
          '',
          '| File | Use it for |',
          '| --- | --- |',
          '| tokens.css | CSS custom properties (`:root { --name: value }`) |',
          '| variables.scss | Sass variables |',
          '| tailwind-theme.css | Tailwind CSS v4 `@theme` block (import it in your main CSS) |',
          '| tokens.json | W3C Design Tokens (DTCG) JSON for Figma plugins and Style Dictionary |',
          '',
          'Generated with Prizm Studio: https://prizmstudios.app',
          '',
        ].join('\n'),
      },
    ],
    [cssVars, scssVars, tailwindTheme, w3cTokens, activePalette]
  );

  const canScss = canUseExport('scss');
  const canTailwind = canUseExport('tailwind');
  const canJson = canUseExport('json');
  const canBundle = canUseExport('bundle');

  // Each locked format names the cheapest plan that includes it and opens checkout on that plan:
  // SCSS + Tailwind come with Plus (and Pro); W3C JSON + the full bundle are Pro only.
  const handleUnlock = (plan: 'plus' | 'pro', formatTitle?: string) => {
    if (plan === 'plus') {
      openCheckoutModal(
        `${formatTitle || 'SCSS and Tailwind'} exports are included with Prizm Plus ($5/mo) and Prizm Pro. Pro adds W3C JSON and the full bundle.`,
        { initialTier: 'plus_monthly' }
      );
      return;
    }
    openCheckoutModal(
      `${formatTitle || 'W3C Design Tokens JSON and the full bundle'} ${formatTitle ? 'is' : 'are'} included with Prizm Pro, along with SCSS and Tailwind exports.`,
      { initialTier: 'pro_monthly' }
    );
  };
  const handleProAction = () => handleUnlock('pro');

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
    downloadZipFile('prizm-tokens.zip', bundleEntries);
    showToast('Downloaded prizm-tokens.zip', 'success');
  };

  const panels = [
    {
      id: 'css',
      title: 'CSS Custom Properties',
      format: 'css',
      isPro: false,
      requiredPlan: null as 'plus' | 'pro' | null,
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
      requiredPlan: 'plus' as 'plus' | 'pro' | null,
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
      requiredPlan: 'plus' as 'plus' | 'pro' | null,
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
      requiredPlan: 'pro' as 'plus' | 'pro' | null,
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
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">CSS and token generator</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">Turn your palette into CSS custom properties, SCSS variables, Tailwind v4 <code className="font-mono">@theme</code> tokens or W3C JSON.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('palette-maker')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
          >
            <Sliders size={14} /> Edit palette
          </button>
          <button
            type="button"
            onClick={handleDownloadFreeCss}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            title="Download pure CSS Custom Properties (Free)"
          >
            <Download size={14} /> Download .css
          </button>
          <button
            type="button"
            onClick={handleDownloadBundle}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer border transition-colors min-h-10 ${
              canBundle
                ? 'bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--text)] border-[var(--border)]'
                : 'bg-[var(--crown-gold-soft)] border-[var(--crown-gold)]/40 text-[var(--text)] hover:border-[var(--crown-gold)]'
            }`}
            title={
              canBundle
                ? 'Download all 4 formats as prizm-tokens.zip (CSS, SCSS, Tailwind, W3C JSON + README)'
                : 'Download all 4 formats as one .zip with Prizm Pro'
            }
          >
            <Layers size={14} className={canBundle ? 'text-[var(--accent)]' : 'text-[var(--crown-gold)]'} />
            <span>Download bundle</span>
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

        <div className="inline-flex p-1 rounded-xl bg-[var(--panel)] self-start sm:self-auto">
          {[
            { id: 'semantic', label: 'Semantic Roles' },
            { id: 'numbered', label: 'Numbered (--color-1)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setNamingMode(m.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-10 ${
                namingMode === m.id
                  ? 'bg-[var(--panel)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Token Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {panels.map((block) => {
          const plan = block.requiredPlan || 'pro';
          const planName = plan === 'plus' ? 'Plus' : 'Pro';
          const includedIn = plan === 'plus' ? 'Included with Plus or Pro' : 'Included with Pro';
          return (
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
                      handleUnlock(plan, block.title);
                      return;
                    }
                    copyBlock(block.title, block.code);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors min-h-10 ${
                    block.unlocked
                      ? 'bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[var(--accent)]'
                      : 'bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] hover:bg-[var(--crown-gold-soft)]/80'
                  }`}
                  title={block.unlocked ? `Copy ${block.title}` : `${includedIn}. Unlock with Prizm ${planName}.`}
                >
                  <Copy size={12} />
                  <span>{block.unlocked ? 'Copy' : `Unlock with ${planName}`}</span>
                </button>

                {block.unlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      downloadTextFile(block.filename, block.code, block.mime);
                      showToast(`Downloaded ${block.filename}`, 'success');
                    }}
                    aria-label={`Download ${block.filename}`}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                    title={`Download ${block.filename}`}
                  >
                    <Download size={13} />
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed prizm-ui-noselect">
              {block.description}
            </p>

            {block.unlocked ? (
              <pre className="p-4 rounded-2xl bg-[var(--panel)] font-mono text-xs text-[var(--text)] overflow-x-auto leading-relaxed select-text min-h-[170px] max-h-[320px]">
                {block.code}
              </pre>
            ) : (
              <div className="relative rounded-2xl overflow-hidden min-h-[170px]">
                {/* Truncated 3-line blurred stub in DOM so full tokens are never exposed while locked */}
                <pre
                  aria-hidden="true"
                  className="p-4 rounded-2xl bg-[var(--background)] outline outline-1 -outline-offset-1 outline-[var(--border)] font-mono text-xs text-[var(--text)] leading-relaxed overflow-hidden select-none filter blur-[3px] opacity-35 max-h-[170px]"
                >
                  {block.code.split('\n').slice(0, 3).join('\n') +
                    `\n/* ${plan === 'plus' ? 'Unlock with Plus or Pro' : 'Unlock with Pro'} to see the full tokens... */`}
                </pre>

                {/* Locked overlay: names the same plan as the card's badge */}
                <div className="absolute inset-0 rounded-2xl bg-[var(--panel)]/85 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center space-y-2.5 prizm-ui-noselect">
                  <CrownBadge label={`${planName} Format`} size={14} />
                  <div className="text-xs font-bold text-[var(--text)]">{includedIn}</div>
                  <p className="text-xs text-[var(--text-secondary)] max-w-xs leading-normal">
                    {plan === 'plus'
                      ? `Copy and download ${block.title} with Prizm Plus ($5/mo). Pro includes it too, plus W3C JSON and the full bundle.`
                      : `Copy and download ${block.title} with Prizm Pro, along with SCSS, Tailwind, and the full bundle.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleUnlock(plan, block.title)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer shadow-sm min-h-10"
                    style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                  >
                    Unlock with {planName}
                  </button>
                </div>
              </div>
            )}
          </section>
          );
        })}
      </div>
    </div>
  );
}
