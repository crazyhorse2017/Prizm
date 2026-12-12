import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { FEATURED_BADGES } from './home/FeaturedBadgesStrip.tsx';

/**
 * Studio footer, Grid "mast": the name set large over the site's real links, then where Prizm is
 * listed and the legal line. Styles: .ft-* in src/styles/home.css.
 */

// One column per product (2026-12-12 split). Prizm AI and the feed leave the footer: the AI becomes the
// floating chat and the feed is being hidden.
const GROUPS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Color',
    links: [
      ['palette-maker', 'Palette Maker'],
      ['eyedropper', 'Image Eyedropper'],
      ['explorer', 'Color Explorer'],
      ['catalog', 'Color Catalog'],
      ['daily-color', 'Color of the Day'],
    ],
  },
  {
    title: 'Design Studio',
    links: [
      ['photo-editor', 'Photo Editor'],
      ['gradient-generator', 'Gradient Generator'],
      ['contrast', 'Contrast Checker'],
      ['design-preview', 'Design Preview'],
    ],
  },
  {
    title: 'Developer',
    links: [['css-generator', 'CSS Generator']],
  },
];

const STUDIO_LINKS: [string, string][] = [
  ['updates', 'Updates'],
  ['pricing', 'Pricing'],
  ['faq', 'Questions'],
  ['credits', 'Credits'],
];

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
          {GROUPS.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <h2 className="ft-head">{g.title}</h2>
              <ul>
                {g.links.map(([page, label]) => (
                  <li key={page}>
                    <a href={STUDIO_PAGE_TO_PATH[page]} onClick={go(page)}>
                      {label}
                    </a>
                  </li>
                ))}
                {g.title === 'Developer' ? (
                  <li>
                    <a href="/dev" target="_blank" rel="noopener noreferrer">
                      Developer Portal
                    </a>
                  </li>
                ) : null}
              </ul>
            </nav>
          ))}

          <nav aria-label="Studio">
            <h2 className="ft-head">Studio</h2>
            <ul>
              <li>
                <a href={STUDIO_PAGE_TO_PATH.about} onClick={go('about')} aria-current={currentPage === 'about' ? 'page' : undefined}>
                  About us
                </a>
              </li>
              {STUDIO_LINKS.map(([page, label]) => (
                <li key={page}>
                  <a href={STUDIO_PAGE_TO_PATH[page]} onClick={go(page)} aria-current={currentPage === page ? 'page' : undefined}>
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <a href={STUDIO_PAGE_TO_PATH.settings} onClick={go('settings')}>
                  Settings
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <nav className="ft-listed" aria-label="Where Prizm is listed">
          <h2 className="ft-head">Listed on</h2>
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
            <li>
              <a
                href="https://www.buymeacoffee.com/PrizmStudios2026"
                target="_blank"
                rel="noopener noreferrer"
              >
                Buy Me a Coffee
              </a>
            </li>
          </ul>
        </nav>

        <div className="ft-legal">
          <span>© {new Date().getFullYear()} Prizm Studios. Independently developed.</span>
          <nav aria-label="Legal">
            <a href={STUDIO_PAGE_TO_PATH.privacy} onClick={go('privacy')} aria-current={currentPage === 'privacy' ? 'page' : undefined}>
              Privacy policy
            </a>
            <a href={STUDIO_PAGE_TO_PATH.terms} onClick={go('terms')} aria-current={currentPage === 'terms' ? 'page' : undefined}>
              Terms of service
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
