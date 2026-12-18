import type { MouseEvent, ReactNode } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import copy from '../../content/pages/design-home.json';
import {
  ContrastCheckerArt,
  DesignPreviewArt,
  GradientGeneratorArt,
  PaletteExportArt,
  PaletteGraderArt,
  PhotoEditorArt,
  StylesheetStudioArt,
} from '../components/design/DesignToolArt.tsx';
import { SavedShelf } from '../components/saved/SavedShelf.tsx';

/*
 * /design, Design Studio's home page: tools for putting colors to work, sorted by whether the
 * person is checking their colors or making something with them. Each tile shows a fixed-color
 * drawing of the tool (components/design/DesignToolArt.tsx).
 */

type Tool = { id: string; name: string; job: string; art: ReactNode };
type ToolText = Record<string, { name: string; job: string } | undefined>;

/** A tool's name and line from the CMS (content/pages/design-home.json); tools missing there are skipped. */
function withText(tools: readonly { id: string; art: ReactNode }[], text: ToolText): Tool[] {
  return tools.flatMap((tool) => {
    const t = text[tool.id];
    return t?.name ? [{ ...tool, name: t.name, job: t.job ?? '' }] : [];
  });
}

// Which tools appear, their order and their drawings are fixed here.
const CHECK = withText(
  [
    { id: 'palette-grader', art: <PaletteGraderArt /> },
    { id: 'contrast', art: <ContrastCheckerArt /> },
    { id: 'design-preview', art: <DesignPreviewArt /> },
  ],
  copy.check.tools,
);

const MAKE = withText(
  [
    { id: 'gradient-generator', art: <GradientGeneratorArt /> },
    { id: 'photo-editor', art: <PhotoEditorArt /> },
    { id: 'palette-export', art: <PaletteExportArt /> },
    { id: 'stylesheet-studio', art: <StylesheetStudioArt /> },
  ],
  copy.make.tools,
);

// Three across on wide screens; four tiles go four across. An odd last tile spans the two-column row.
const gridCols = (count: number) => (count === 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3');
const lastTileSpan = (count: number, i: number) =>
  count % 2 === 1 && i === count - 1 ? 'sm:col-span-2 lg:col-span-1' : '';

function ToolTile({ tool, onGo }: { tool: Tool; onGo: (page: string) => (e: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <a
      href={STUDIO_PAGE_TO_PATH[tool.id]}
      onClick={onGo(tool.id)}
      className="group block h-full border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <span className="block bg-[var(--panel)] border-b border-[var(--border)] px-4 py-3">{tool.art}</span>
      <span className="block px-4 py-3">
        <span className="block text-sm font-semibold text-[var(--text)] group-hover:underline underline-offset-4">{tool.name}</span>
        <span className="block text-sm text-[var(--text-secondary)] mt-0.5">{tool.job}</span>
      </span>
    </a>
  );
}

export function DesignHomePage() {
  const { activePalette, navigate } = usePrizm();

  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="space-y-12 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">{copy.title}</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">{copy.intro}</p>
        </div>
        <a
          href={STUDIO_PAGE_TO_PATH['palette-maker']}
          onClick={go('palette-maker')}
          className="inline-flex items-center gap-3 pl-1.5 pr-4 py-1.5 border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-secondary)] min-h-10 prizm-ui-noselect focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <span aria-hidden="true" className="flex h-9 border border-black/10">
            {activePalette.slice(0, 6).map((c, i) => (
              <span key={`${c}-${i}`} className="w-5 h-full" style={{ backgroundColor: c }} />
            ))}
          </span>
          <span className="text-left leading-tight">
            <span className="block text-xs text-[var(--text-secondary)]">{copy.your_palette}</span>
            <span className="block text-sm text-[var(--text)]">
              {activePalette.length} {activePalette.length === 1 ? copy.palette_color : copy.palette_colors}
            </span>
          </span>
          <span className="sr-only">{copy.edit_palette}</span>
        </a>
      </header>

      <section aria-labelledby="design-home-check">
        <h2 id="design-home-check" className="text-xl font-semibold text-[var(--text)] mb-4">
          {copy.check.title}
        </h2>
        <ul className={`grid gap-4 grid-cols-1 ${gridCols(CHECK.length)}`}>
          {CHECK.map((tool, i) => (
            <li key={tool.id} className={`min-w-0 ${lastTileSpan(CHECK.length, i)}`}>
              <ToolTile tool={tool} onGo={go} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="design-home-make">
        <h2 id="design-home-make" className="text-xl font-semibold text-[var(--text)] mb-4">
          {copy.make.title}
        </h2>
        <ul className={`grid gap-4 grid-cols-1 ${gridCols(MAKE.length)}`}>
          {MAKE.map((tool, i) => (
            <li key={tool.id} className={`min-w-0 ${lastTileSpan(MAKE.length, i)}`}>
              <ToolTile tool={tool} onGo={go} />
            </li>
          ))}
        </ul>
      </section>

      <SavedShelf />
    </div>
  );
}
