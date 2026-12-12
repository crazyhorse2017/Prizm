import type { MouseEvent, ReactNode } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import {
  ContrastCheckerArt,
  DesignPreviewArt,
  GradientGeneratorArt,
  PaletteExportArt,
  PaletteGraderArt,
  PhotoEditorArt,
} from '../components/design/DesignToolArt.tsx';
import { SavedShelf } from '../components/saved/SavedShelf.tsx';

/*
 * /design, Design Studio's home page: tools for putting colors to work, sorted by whether the
 * person is checking their colors or making something with them. Each tile shows a fixed-color
 * drawing of the tool (components/design/DesignToolArt.tsx).
 */

type Tool = { id: string; name: string; job: string; art: ReactNode };

const CHECK: ReadonlyArray<Tool> = [
  { id: 'palette-grader', name: 'Palette Grader', job: 'A full grade for what your palette is for.', art: <PaletteGraderArt /> },
  { id: 'contrast', name: 'Contrast Checker', job: 'Test any two colors against WCAG.', art: <ContrastCheckerArt /> },
  { id: 'design-preview', name: 'Design Preview', job: 'See your palette on a real interface.', art: <DesignPreviewArt /> },
];

const MAKE: ReadonlyArray<Tool> = [
  { id: 'gradient-generator', name: 'Gradient Generator', job: 'Blend colors into CSS gradients.', art: <GradientGeneratorArt /> },
  { id: 'photo-editor', name: 'Photo Editor', job: 'Adjust photos and add filters and effects.', art: <PhotoEditorArt /> },
  { id: 'palette-export', name: 'Palette Export', job: 'Swatch files for Adobe, Sketch and Procreate, or code.', art: <PaletteExportArt /> },
];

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
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">Design Studio</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
            Put your colors to work: check them, grade them and see them in real designs.
          </p>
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
            <span className="block text-xs text-[var(--text-secondary)]">Your palette</span>
            <span className="block text-sm text-[var(--text)]">
              {activePalette.length} {activePalette.length === 1 ? 'color' : 'colors'}
            </span>
          </span>
          <span className="sr-only">Edit it in Palette Maker</span>
        </a>
      </header>

      <section aria-labelledby="design-home-check">
        <h2 id="design-home-check" className="text-xl font-semibold text-[var(--text)] mb-4">
          Check your colors
        </h2>
        <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {CHECK.map((tool, i) => (
            <li key={tool.id} className={`min-w-0 ${i === CHECK.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
              <ToolTile tool={tool} onGo={go} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="design-home-make">
        <h2 id="design-home-make" className="text-xl font-semibold text-[var(--text)] mb-4">
          Make something with them
        </h2>
        <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {MAKE.map((tool, i) => (
            <li key={tool.id} className={`min-w-0 ${i === MAKE.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
              <ToolTile tool={tool} onGo={go} />
            </li>
          ))}
        </ul>
      </section>

      <SavedShelf />
    </div>
  );
}
