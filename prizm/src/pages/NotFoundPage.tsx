import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { contentList } from '../utils/content.ts';
import copy from '../../content/pages/not-found.json';

/**
 * 404 screen for URLs that match no Studio page (see NOT_FOUND_PAGE in PrizmContext), in the Grid
 * document style (.nf in src/styles/pages.css). Marked noindex in seoPages.ts ('not-found'), so
 * search engines drop mistyped URLs instead of indexing copies of the home page. Wording and the
 * suggested tools are in content/pages/not-found.json (Pages CMS).
 */

/** Splits the CMS message around {path}, so the address can be styled. */
function messageParts(path: string) {
  const [before, ...rest] = copy.message.split('{path}');
  return { before, after: rest.join(path), hasPath: rest.length > 0 };
}

export function NotFoundPage() {
  const { navigate } = usePrizm();
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const message = messageParts(path);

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
          {copy.title}
        </h1>
        <p className="doc-top__lede">
          {message.before}
          {message.hasPath ? <span className="nf__path">{path}</span> : null}
          {message.after}
        </p>
        <div className="doc-top__meta hm-actions">
          <a href="/" onClick={go('home')} className="hm-btn hm-btn--primary">
            {copy.home_button}
          </a>
        </div>

        <nav aria-label="Popular tools" className="nf__tools">
          <h2 className="doc-sec__head">{copy.tools_title}</h2>
          <ul>
            {contentList(copy.tools).filter(({ page }) => STUDIO_PAGE_TO_PATH[page]).map(({ page, label }) => (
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
