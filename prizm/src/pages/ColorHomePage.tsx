import type { MouseEvent, ReactNode } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import copy from '../../content/pages/color-home.json';
import { SavedShelf } from '../components/saved/SavedShelf.tsx';
import {
  ColorExplorerArt,
  ColorHarmonyArt,
  ColorPairingArt,
  PaletteMakerArt,
  QuickCreateArt,
} from '../components/color/ToolArt.tsx';

/*
 * /color, Prizm Color's home page. Tools are sorted by where a person starts: from the color they
 * already have (each tile shows a fixed-color drawing of the tool: components/color/ToolArt)
 * or from somewhere else (a photo, the catalog, the daily picks).
 */

type Tool = { id: string; name: string; job: string };
type ToolText = Record<string, { name: string; job: string } | undefined>;

/** A tool's name and line from the CMS (content/pages/color-home.json); tools missing there are skipped. */
function withText<T extends { id: string }>(tools: readonly T[], text: ToolText): (T & Tool)[] {
  return tools.flatMap((tool) => {
    const t = text[tool.id];
    return t?.name ? [{ ...tool, name: t.name, job: t.job ?? '' }] : [];
  });
}

// Which tools appear, their order and their drawings are fixed here. Each drawing has fixed colors
// (components/color/ToolArt.tsx), so a tool always looks the same.
const FROM_YOUR_COLOR = withText<{ id: string; art: ReactNode; wide?: boolean }>(
  [
    { id: 'quick-create', art: <QuickCreateArt />, wide: true },
    { id: 'palette-maker', art: <PaletteMakerArt />, wide: true },
    { id: 'explorer', art: <ColorExplorerArt /> },
    { id: 'harmony', art: <ColorHarmonyArt /> },
    { id: 'pairing', art: <ColorPairingArt /> },
  ],
  copy.from_your_color.tools,
);

const FROM_ELSEWHERE = withText(
  [{ id: 'eyedropper' }, { id: 'catalog' }, { id: 'daily-color' }, { id: 'daily-palette' }],
  copy.from_elsewhere.tools,
);

export function ColorHomePage() {
  const { activeColor, setActiveColor, openColorPicker, navigate } = usePrizm();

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
        <button
          type="button"
          onClick={() => openColorPicker(activeColor, setActiveColor)}
          className="inline-flex items-center gap-3 pl-1.5 pr-4 py-1.5 border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-secondary)] cursor-pointer min-h-10 prizm-ui-noselect"
        >
          <span
            aria-hidden="true"
            className="w-9 h-9 border border-black/10"
            style={{ backgroundColor: activeColor }}
          />
          <span className="text-left leading-tight">
            <span className="block text-xs text-[var(--text-secondary)]">{copy.your_color}</span>
            <span className="block text-sm font-mono text-[var(--text)]">{activeColor.toUpperCase()}</span>
          </span>
          <span className="sr-only">{copy.change_color}</span>
        </button>
      </header>

      <section aria-labelledby="color-home-yours">
        <h2 id="color-home-yours" className="text-xl font-semibold text-[var(--text)] mb-4">
          {copy.from_your_color.title}
        </h2>
        <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-6">
          {FROM_YOUR_COLOR.map((tool) => (
            <li
              key={tool.id}
              className={`min-w-0 ${tool.wide ? 'lg:col-span-3' : 'lg:col-span-2'} ${tool.id === 'pairing' ? 'sm:col-span-2 lg:col-span-2' : ''}`}
            >
              <a
                href={STUDIO_PAGE_TO_PATH[tool.id]}
                onClick={go(tool.id)}
                className="group block h-full border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span className="block bg-[var(--panel)] border-b border-[var(--border)] px-4 py-3">{tool.art}</span>
                <span className="block px-4 py-3">
                  <span className="block text-sm font-semibold text-[var(--text)] group-hover:underline underline-offset-4">
                    {tool.name}
                  </span>
                  <span className="block text-sm text-[var(--text-secondary)] mt-0.5">{tool.job}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <SavedShelf />

      <section aria-labelledby="color-home-elsewhere">
        <h2 id="color-home-elsewhere" className="text-xl font-semibold text-[var(--text)] mb-4">
          {copy.from_elsewhere.title}
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 border-t border-[var(--border)]">
          {FROM_ELSEWHERE.map((tool) => (
            <li key={tool.id} className="border-b border-[var(--border)]">
              <a
                href={STUDIO_PAGE_TO_PATH[tool.id]}
                onClick={go(tool.id)}
                className="group flex flex-col py-3 pr-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span className="text-sm font-semibold text-[var(--text)] group-hover:underline underline-offset-4">
                  {tool.name}
                </span>
                <span className="text-sm text-[var(--text-secondary)]">{tool.job}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
