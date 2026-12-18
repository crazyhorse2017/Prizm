import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { FEATURED_BADGES } from './home/FeaturedBadgesStrip.tsx';
import { contentList, fillTokens } from '../utils/content.ts';
import footer from '../../content/site/footer.json';

/**
 * Studio footer, Grid "mast": the name set large over the site's real links, then where Prizm is
 * listed and the legal line. Styles: .ft-* in src/styles/home.css.
 */

// Columns, link labels and the legal line are in content/site/footer.json (Pages CMS). A link names a
// Studio page id; ids the site doesn't know are skipped. "developer-portal" goes to /dev.
const linkHref = (page: string) => (page === 'developer-portal' ? '/dev' : STUDIO_PAGE_TO_PATH[page]);

export function SiteFooter() {
  const { navigate, currentPage } = usePrizm();

  // Real links (crawlable, open in new tab with a middle-click), routed in-app on a normal click.
  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
    window.scrollTo({ top: 0 });
  };

  return (
    <footer className="ft" aria-label="Site">
      <div className="hm-container">
        <p className="ft-mast">
          <span className="ft-mast__mark" aria-hidden="true" />
          <span className="ft-mast__name">
            <span>Prizm</span>
            <span>Studios</span>
          </span>
        </p>

        <div className="ft-links">
          {contentList(footer.columns).map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="ft-head">{column.title}</h2>
              <ul>
                {contentList(column.links)
                  .filter(({ page }) => linkHref(page))
                  .map(({ page, label }) => (
                    <li key={page}>
                      {page === 'developer-portal' ? (
                        <a href={linkHref(page)}>{label}</a>
                      ) : (
                        <a href={linkHref(page)} onClick={go(page)} aria-current={currentPage === page ? 'page' : undefined}>
                          {label}
                        </a>
                      )}
                    </li>
                  ))}
              </ul>
            </nav>
          ))}
        </div>

        <nav className="ft-listed" aria-label="Where Prizm is listed">
          <h2 className="ft-head">{footer.listed_title}</h2>
          <ul>
            {/* Directories only: the Google search link and Microsoft Clarity (our analytics) are not listings. */}
            {FEATURED_BADGES.filter((b) => b.id !== 'google' && b.id !== 'microsoft-clarity').map((b) => (
              <li key={b.id}>
                <a
                  href={b.href}
                  target="_blank"
                  rel={b.rel}
                  aria-label={b.ariaLabel}
                  {...(b.dataAttributes || {})}
                >
                  {b.kind === 'pill' ? b.name : b.alt}
                </a>
              </li>
            ))}
            {contentList(footer.extra_listed).map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ft-legal">
          <span>{fillTokens(footer.legal_line, { year: new Date().getFullYear() })}</span>
          <nav aria-label="Legal">
            <a href={STUDIO_PAGE_TO_PATH.privacy} onClick={go('privacy')} aria-current={currentPage === 'privacy' ? 'page' : undefined}>
              {footer.privacy_link}
            </a>
            <a href={STUDIO_PAGE_TO_PATH.terms} onClick={go('terms')} aria-current={currentPage === 'terms' ? 'page' : undefined}>
              {footer.terms_link}
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
