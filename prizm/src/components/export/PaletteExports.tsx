import { useMemo, useState } from 'react';
import { Copy, Download, Layers, Lock, Sliders } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { CrownBadge } from '../ui/CrownBadge.tsx';
import { NamingToggle, useExportNaming } from './NamingToggle.tsx';
import { labelColors } from '../../utils/paletteImages.ts';
import { downloadZipFile } from '../../utils/zipWriter.ts';
import { nearestCatalogName } from '../../data/colorCatalog.ts';
import { PALETTE_PRESETS, matchingPresetId } from '../../data/palettePresets.ts';
import { copyTextToClipboard, downloadTextFile } from '../../utils/exportHelpers.ts';
import { downloadBytes } from '../../utils/paletteFormats.ts';
import { BUNDLE_FORMATS, cleanBundleFormats } from '../../utils/bundleFormats.ts';
import type { BundleGroup } from '../../utils/bundleFormats.ts';
import { exportFormatProduct } from '../../utils/plans.ts';
import { BundleFormatsModal } from '../saved/BundleFormatsModal.tsx';

/*
 * Every palette export in one place, shared by the CSS Generator (/dev/css-generator) and Design
 * Studio's Palette Export (/design/export). Code formats show a preview to copy; design-app swatch
 * files download. Each format is gated by plan in utils/plans.ts (canUseExportFormat).
 */

// The product a locked format needs.
type Plan = 'design' | 'developer' | null;

type CodeFormat = { id: string; label: string; file: string; mime: string; plan: Plan; about: string; code: string };
type DesignFile = { id: string; label: string; app: string; group: BundleGroup; file: string; mime: string; plan: Plan; bytes: () => Uint8Array | string };

const PLAN_NAME = { design: 'Design', developer: 'Developer' };

// What each code format is for, shown above its preview.
const ABOUT: Record<string, string> = {
  css: 'Custom properties on :root.',
  scss: 'Sass variables.',
  less: 'Less variables.',
  stylus: 'Stylus variables.',
  tailwind: 'A Tailwind v4 @theme block to import in your main CSS.',
  tailwind3: 'A tailwind.config.js that adds the colors as prizm-*.',
  cssinjs: 'A theme object for Styled Components, Emotion or Vanilla Extract.',
  cssmodules: 'CSS Modules @value names to import into any module.',
  txt: 'The colors as plain text.',
  json: 'Design Tokens Community Group (DTCG) JSON.',
  styledictionary: 'Source tokens for Style Dictionary to build into any platform.',
  tokensstudio: 'A token set to load into Tokens Studio for Figma.',
  plainjson: 'A plain JSON object of names and values.',
  csv: 'Names and values for a spreadsheet.',
  android: 'A colors.xml resource for Android.',
  compose: 'Color values for Jetpack Compose.',
  swiftui: 'Colors for SwiftUI.',
  flutter: 'Colors for Flutter.',
};

// Card title and where each file opens.
const FILES: Record<string, [string, string]> = {
  png: ['PNG swatch sheet', 'Any app or website'],
  svg: ['SVG swatch sheet', 'Any browser or vector app'],
  pdf: ['PDF swatch sheet', 'Print or share'],
  eps: ['EPS swatch sheet', 'Print shops and vector apps'],
  html: ['HTML swatch page', 'Opens in any browser'],
  social: ['Instagram post', '1080×1350'],
  story: ['Instagram story', '1080×1920'],
  wallpaper: ['Phone wallpaper', '1170×2532, OKLCH gradient'],
  desktop: ['Desktop wallpaper', '2560×1440, OKLCH gradient'],
  ase: ['Adobe Swatch Exchange (.ase)', 'Illustrator, Photoshop, InDesign, Affinity'],
  aco: ['Photoshop swatches (.aco)', 'Photoshop'],
  sketch: ['Sketch palette', 'Sketch, with the Sketch Palettes plugin'],
  procreate: ['Procreate swatches', 'Procreate on iPad'],
  gpl: ['GIMP palette (.gpl)', 'GIMP, Inkscape, Krita'],
  paintnet: ['Paint.NET palette', 'Paint.NET'],
  jascpal: ['JASC palette (.pal)', 'Paint Shop Pro, Aseprite'],
  soc: ['LibreOffice palette (.soc)', 'LibreOffice, OpenOffice'],
  corel: ['CorelDRAW palette (.xml)', 'CorelDRAW'],
};

const MIME: Record<string, string> = {
  css: 'text/css', scss: 'text/x-scss', less: 'text/x-less', styl: 'text/x-stylus', js: 'text/javascript',
  json: 'application/json', txt: 'text/plain', csv: 'text/csv', xml: 'application/xml', kt: 'text/plain',
  swift: 'text/plain', dart: 'text/plain', png: 'image/png', svg: 'image/svg+xml', pdf: 'application/pdf',
  eps: 'application/postscript', html: 'text/html', gpl: 'text/plain', pal: 'text/plain', soc: 'application/xml',
};
const mimeOf = (file: string) => MIME[file.slice(file.lastIndexOf('.') + 1)] || 'application/octet-stream';

const FILE_GROUPS: BundleGroup[] = ['Images and print', 'Design apps'];

export function PaletteExports({ title, intro, designFirst = false }: { title: string; intro: string; designFirst?: boolean }) {
  const { activePalette, navigate, showToast, canUseExport, openCheckoutModal, settings, setSettings } = usePrizm();
  const [mode] = useExportNaming();
  const labeled = useMemo(() => labelColors(activePalette), [activePalette]);
  const names = labeled.map((c) => c.name);
  // Files are named <palette>-<what it is>.<ext>: a preset keeps its name, anything else is named for its first color.
  const presetId = matchingPresetId(activePalette);
  const paletteTitle = PALETTE_PRESETS.find((p) => p.id === presetId)?.name || `${nearestCatalogName(activePalette[0] || '#000000')} palette`;
  const slug = paletteTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'prizm-palette';
  const [active, setActive] = useState('css');
  const [bundleOpen, setBundleOpen] = useState(false);

  // Every format comes from the shared list in utils/bundleFormats.ts: code and tokens preview here, the rest download.
  const code: CodeFormat[] = useMemo(
    () =>
      BUNDLE_FORMATS.filter((f) => f.group === 'Code' || f.group === 'Design tokens').map((f) => ({
        id: f.id,
        label: f.label,
        file: `${slug}-${f.file}`,
        mime: mimeOf(f.file),
        plan: exportFormatProduct(f.id),
        about: ABOUT[f.id] || f.label,
        code: String(f.build(activePalette, paletteTitle, mode, names)).replace(/\n+$/, ''),
      })),
    [activePalette, mode, slug, paletteTitle, labeled]
  );

  const design: DesignFile[] = useMemo(
    () =>
      BUNDLE_FORMATS.filter((f) => FILE_GROUPS.includes(f.group)).map((f) => ({
        id: f.id,
        label: FILES[f.id]?.[0] || f.label,
        app: FILES[f.id]?.[1] || '',
        group: f.group,
        file: `${slug}-${f.file}`,
        mime: mimeOf(f.file),
        plan: exportFormatProduct(f.id),
        bytes: () => f.build(activePalette, paletteTitle, mode, names),
      })),
    [activePalette, mode, labeled, slug, paletteTitle]
  );

  const unlock = (plan: Plan, what: string) =>
    openCheckoutModal(`${what} comes with Prizm ${PLAN_NAME[plan || 'developer']} or All of Prizm.`, {
      initialTier: plan === 'design' ? 'design_monthly' : 'developer_monthly',
    });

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

  const openBundle = () => (canBundle ? setBundleOpen(true) : unlock('developer', 'The bundle'));

  const downloadBundle = (ids: string[]) => {
    const chosen = BUNDLE_FORMATS.filter((f) => ids.includes(f.id) && canUseExport(f.id));
    downloadZipFile(`${slug}.zip`, [
      ...chosen.map((f) => {
        const out = f.build(activePalette, paletteTitle, mode, names);
        return { name: `${slug}/${slug}-${f.file}`, content: typeof out === 'string' ? `${out.replace(/\n+$/, '')}\n` : out };
      }),
      {
        name: `${slug}/README.md`,
        content: [
          `# ${paletteTitle}`,
          '',
          `Colors: ${labeled.map((c) => `${c.name} ${c.hex}`).join(', ')}`,
          '',
          '| File | Format |',
          '| --- | --- |',
          ...chosen.map((f) => `| ${slug}-${f.file} | ${f.label} |`),
          '',
          'Made with Prizm: https://prizmstudios.app',
          '',
        ].join('\n'),
      },
    ]);
    setBundleOpen(false);
    showToast(`Downloaded ${slug}.zip`, 'success');
  };

  const codeSection = (
    <section aria-labelledby="pe-code" className="space-y-3">
      <h2 id="pe-code" className="text-lg font-semibold text-[var(--text)]">Code</h2>
      <div className="flex flex-wrap gap-x-1 border-b border-[var(--border)] prizm-ui-noselect" role="tablist" aria-label="Code format">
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
              <CrownBadge label={PLAN_NAME[current.plan || 'developer']} size={14} />
              <p className="text-sm text-[var(--text)]">
                {current.label} comes with Prizm {PLAN_NAME[current.plan || 'developer']} or All of Prizm.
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
    <section aria-labelledby="pe-design" className="space-y-4">
      <h2 id="pe-design" className="text-lg font-semibold text-[var(--text)]">Files</h2>
      {FILE_GROUPS.map((group) => (
        <div key={group} className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text)]">{group}</h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {design.filter((f) => f.group === group).map((f) => {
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
                    <CrownBadge label={PLAN_NAME[f.plan || 'developer']} size={12} className="shrink-0 mt-0.5" />
                  )}
                </button>
              </li>
            );
          })}
          </ul>
        </div>
      ))}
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
            onClick={openBundle}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-10 text-sm font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            <Layers size={14} /> Download a bundle (.zip)
            {!canBundle && <CrownBadge label="Developer" size={12} />}
          </button>
        </div>
      </div>

      <div className="border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 prizm-ui-noselect">
        <div className="flex items-center gap-2" aria-label="Your palette">
          {labeled.map(({ hex, name }, i) => (
            <span key={`${hex}_${i}`} title={`${name} ${hex}`} className="w-10 h-10 border border-[var(--border)]" style={{ backgroundColor: hex }} />
          ))}
        </div>
        <NamingToggle className="self-start sm:self-auto" />
      </div>

      <BundleFormatsModal
        open={bundleOpen}
        initial={cleanBundleFormats(settings.bundleFormats)}
        paletteCount={1}
        subtitle={`Pick the formats for ${paletteTitle}. They download as one .zip.`}
        onClose={() => setBundleOpen(false)}
        onSave={(ids) => {
          setSettings({ bundleFormats: ids });
          showToast('Bundle formats saved', 'success');
        }}
        onDownload={downloadBundle}
      />

      {designFirst ? designSection : codeSection}
      {designFirst ? codeSection : designSection}
    </div>
  );
}
