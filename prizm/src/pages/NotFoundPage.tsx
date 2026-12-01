import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';

/**
 * 404 screen for URLs that match no Studio page (see NOT_FOUND_PAGE in PrizmContext), in the Grid
 * document style (.nf in src/styles/pages.css). Marked noindex in seoPages.ts ('not-found'), so
 * search engines drop mistyped URLs instead of indexing copies of the home page.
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
    <section aria-labelledby="prizm-404-title" className="hm doc nf prizm-page-enter">
      <div className="hm-container hm-cols">
        <h1 id="prizm-404-title" className="doc-top__title">
          This page doesn&rsquo;t exist
        </h1>
        <p className="doc-top__lede">
          Nothing lives at <span className="nf__path">{path}</span>. The link may be mistyped, or the page may have
          moved.
        </p>
        <div className="doc-top__meta hm-actions">
          <a href="/" onClick={go('home')} className="hm-btn hm-btn--primary">
            Go to the home page
          </a>
        </div>

        <nav aria-label="Popular tools" className="nf__tools">
          <h2 className="doc-sec__head">Or open a tool</h2>
          <ul>
            {SUGGESTIONS.map(([page, label]) => (
              <li key={page}>
                <a href={STUDIO_PAGE_TO_PATH[page]} onClick={go(page)} className="hm-link">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
