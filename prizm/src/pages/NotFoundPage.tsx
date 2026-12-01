import type { MouseEvent } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';

/**
 * 404 screen for URLs that match no Studio page (see NOT_FOUND_PAGE in PrizmContext).
 * The page is marked noindex (seoPages.ts 'not-found'), so search engines drop mistyped URLs
 * instead of indexing copies of the home page.
 */

const SUGGESTIONS: [string, string][] = [
  ['palette-maker', 'Palette Maker'],
  ['gradient-generator', 'Gradient Generator'],
  ['contrast', 'Contrast Checker'],
  ['eyedropper', 'Image Eyedropper'],
  ['explorer', 'Color Explorer'],
  ['catalog', 'Color Catalog'],
];

export function NotFoundPage() {
  const { navigate } = usePrizm();
  const path = typeof window !== 'undefined' ? window.location.pathname : '';

  // Real links (crawlable, middle-click opens a tab), routed in-app on a normal click.
  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
  };

  return (
    <section
      aria-labelledby="prizm-404-title"
      className="prizm-page-enter max-w-2xl mx-auto py-10 sm:py-16 text-center"
    >
      <div
        aria-hidden="true"
        className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center bg-[var(--accent-soft)] text-[var(--accent)]"
      >
        <Compass size={30} />
      </div>
      <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)] prizm-ui-noselect">
        Error 404
      </p>
      <h1 id="prizm-404-title" className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">
        This page doesn&apos;t exist
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
        We couldn&apos;t find <code className="px-1.5 py-0.5 rounded-md bg-[var(--panel)] text-[var(--text)] break-all">{path}</code>.
        The link may be mistyped, or the page may have moved.
      </p>

      <a
        href="/"
        onClick={go('home')}
        className="mt-7 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
      >
        Go to the home page <ArrowRight size={16} />
      </a>

      <nav aria-label="Popular tools" className="mt-10">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)] prizm-ui-noselect">
          Or try a popular tool
        </h2>
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map(([page, label]) => (
            <li key={page}>
              <a
                href={STUDIO_PAGE_TO_PATH[page]}
                onClick={go(page)}
                className="inline-block px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--accent)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
