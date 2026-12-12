import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../../context/PrizmContext.tsx';

/*
 * Saved palettes and colors on the Prizm Color and Design Studio home pages. Both read the same
 * account list, so a palette saved in one product is there in the other. Picking one makes it the
 * palette (or color) every tool works with. Not shown in the Developer Portal.
 */

const SHOWN_PALETTES = 4;
const SHOWN_COLORS = 10;

export function SavedShelf() {
  const { user, savedPalettes, savedColors, setActivePalette, setActiveColor, navigate, requireAuth, showToast } = usePrizm();

  const goSaved = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate('saved');
    window.scrollTo({ top: 0 });
  };

  const heading = (
    <h2 id="saved-shelf-title" className="text-xl font-semibold text-[var(--text)]">
      Saved
    </h2>
  );

  if (!user) {
    return (
      <section aria-labelledby="saved-shelf-title" className="space-y-2">
        {heading}
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
          Palettes and colors you save show up here, in Prizm Color and in Design Studio.{' '}
          <button
            type="button"
            onClick={() => requireAuth('Create a free Prizm account to save palettes and colors.')}
            className="underline underline-offset-4 text-[var(--text)] cursor-pointer"
          >
            Sign in to start saving
          </button>
        </p>
      </section>
    );
  }

  const palettes = (Array.isArray(savedPalettes) ? savedPalettes : [])
    .filter((p) => Array.isArray(p?.colors) && p.colors.length >= 2)
    .slice(0, SHOWN_PALETTES);
  const colors = (Array.isArray(savedColors) ? savedColors : []).slice(0, SHOWN_COLORS);

  return (
    <section aria-labelledby="saved-shelf-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        {heading}
        <a
          href={STUDIO_PAGE_TO_PATH.saved}
          onClick={goSaved}
          className="text-sm underline underline-offset-4 text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          All saved palettes and colors
        </a>
      </div>

      {palettes.length === 0 && colors.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">
          Nothing saved yet. Save a palette from Palette Maker or a color from the color picker, and it shows up here.
        </p>
      ) : null}

      {palettes.length > 0 ? (
        <ul className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {palettes.map((p, i) => {
            const name = String(p.name || p.title || `Palette ${i + 1}`);
            return (
              <li key={p.id || `${name}-${i}`} className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActivePalette(p.colors);
                    showToast(`Now using ${name}`);
                  }}
                  className="group w-full text-left border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-secondary)] cursor-pointer"
                >
                  <span aria-hidden="true" className="flex h-12">
                    {p.colors.slice(0, 8).map((c: string, j: number) => (
                      <span key={`${c}-${j}`} className="flex-1" style={{ backgroundColor: c }} />
                    ))}
                  </span>
                  <span className="block px-3 py-2">
                    <span className="block text-sm font-semibold text-[var(--text)] truncate group-hover:underline underline-offset-4">{name}</span>
                    <span className="block text-sm text-[var(--text-secondary)]">Use this palette</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {colors.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Saved colors">
          {colors.map((c, i) => {
            const hex = String((c as any)?.hex || c);
            return (
              <li key={`${hex}-${i}`}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(hex);
                    showToast(`Your color is now ${hex.toUpperCase()}`);
                  }}
                  title={`Use ${hex.toUpperCase()}`}
                  aria-label={`Use ${hex.toUpperCase()} as your color`}
                  className="w-10 h-10 border border-[var(--border)] hover:outline-2 hover:outline-offset-2 hover:outline-[var(--text-secondary)] cursor-pointer"
                  style={{ backgroundColor: hex }}
                />
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
