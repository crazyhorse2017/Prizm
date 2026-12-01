import type { MouseEvent } from 'react';
import { ArrowUpRight, Info } from 'lucide-react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { PrizmLogo } from './ui/PrizmLogo.tsx';

const GROUPS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Create',
    links: [
      ['palette-maker', 'Palette Maker'],
      ['gradient-generator', 'Gradient Generator'],
      ['photo-editor', 'Photo Editor'],
      ['eyedropper', 'Image Eyedropper'],
    ],
  },
  {
    title: 'Explore',
    links: [
      ['explorer', 'Color Explorer'],
      ['catalog', 'Color Catalog'],
      ['daily-color', 'Color of the Day'],
      ['contrast', 'Contrast Checker'],
    ],
  },
  {
    title: 'Community',
    links: [
      ['feed', 'Community Feed'],
      ['messages', 'Messages'],
      ['ai', 'Prizm AI'],
      ['updates', 'Updates'],
    ],
  },
];

/** Studio footer: brand, page links, and a prominent About Us link. */
export function SiteFooter() {
  const { navigate, currentPage } = usePrizm();

  // Real links (crawlable, open in new tab with a middle-click), routed in-app on a normal click.
  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
    window.scrollTo({ top: 0 });
  };

  const linkClass =
    'text-[13px] text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded';

  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]" aria-label="Site">
      <div className="prizm-footer-spectrum" aria-hidden="true" />
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 py-10 grid grid-cols-2 md:grid-cols-[1.4fr_repeat(4,1fr)] gap-x-6 gap-y-8">
        <div className="col-span-2 md:col-span-1 space-y-3 max-w-xs">
          <div className="flex items-center gap-2.5">
            <PrizmLogo size={28} showText={false} />
            <span className="text-base font-extrabold tracking-tight text-[var(--text)]">Prizm Studios</span>
          </div>
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            An independently developed creative and development platform for designers, developers, and anyone who
            likes to make things.
          </p>
          <a
            href={STUDIO_PAGE_TO_PATH.about}
            onClick={go('about')}
            aria-current={currentPage === 'about' ? 'page' : undefined}
            className="group inline-flex items-center gap-2 mt-1 px-3.5 py-2 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] text-[13px] font-semibold text-[var(--accent-text)] hover:border-[var(--accent)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Info size={15} />
            About Us
            <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>

        {GROUPS.map((g) => (
          <nav key={g.title} aria-label={g.title} className="space-y-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text)]">{g.title}</h2>
            <ul className="space-y-2">
              {g.links.map(([page, label]) => (
                <li key={page}>
                  <a href={STUDIO_PAGE_TO_PATH[page]} onClick={go(page)} className={linkClass}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <nav aria-label="Studio" className="space-y-3">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text)]">Studio</h2>
          <ul className="space-y-2">
            <li>
              <a href={STUDIO_PAGE_TO_PATH.about} onClick={go('about')} className={linkClass}>
                About Us
              </a>
            </li>
            <li>
              <a href="/developer-portal" target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-1`}>
                Developer Portal <ArrowUpRight size={12} />
              </a>
            </li>
            <li>
              <a href={STUDIO_PAGE_TO_PATH.settings} onClick={go('settings')} className={linkClass}>
                Settings
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-[var(--border)]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[12px] text-[var(--text-secondary)]">
          <span>© {new Date().getFullYear()} Prizm Studios. Independently developed.</span>
          <nav aria-label="Legal" className="flex items-center gap-4">
            <a
              href={STUDIO_PAGE_TO_PATH.privacy}
              onClick={go('privacy')}
              aria-current={currentPage === 'privacy' ? 'page' : undefined}
              className="hover:text-[var(--text)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
            >
              Privacy Policy
            </a>
            <a
              href={STUDIO_PAGE_TO_PATH.terms}
              onClick={go('terms')}
              aria-current={currentPage === 'terms' ? 'page' : undefined}
              className="hover:text-[var(--text)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
            >
              Terms of Service
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
