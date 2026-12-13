import type { MouseEvent, ReactNode } from 'react';
import { CssGeneratorArt, LibraryArt, LiveIdeArt, MarketplaceArt } from '../../components/dev/DevToolArt.tsx';

/*
 * /dev, the Developer Portal's home: its four tools, each with a fixed-color drawing
 * (components/dev/DevToolArt.tsx), in the portal's light theme.
 */

export type PortalView = 'home' | 'css' | 'catalog' | 'library' | 'ide';

export const PORTAL_VIEW_PATH: Record<PortalView, string> = {
  home: '/dev',
  css: '/dev/css-generator',
  catalog: '/dev?tab=catalog',
  library: '/dev?tab=library',
  ide: '/dev?tab=ide',
};

type Tool = { view: PortalView; name: string; job: string; art: ReactNode; account: boolean };

const TOOLS: ReadonlyArray<Tool> = [
  { view: 'css', name: 'CSS Generator', job: 'Export your palette as CSS, SCSS, Tailwind or JSON tokens.', art: <CssGeneratorArt />, account: false },
  { view: 'ide', name: 'Live IDE', job: 'Write HTML, CSS and JavaScript and see the page as you type.', art: <LiveIdeArt />, account: true },
  { view: 'catalog', name: 'Marketplace', job: 'Components, templates, snippets and CLI tools, $5 to $35 each.', art: <MarketplaceArt />, account: true },
  { view: 'library', name: 'Library', job: 'Everything you own, ready to open in the IDE or download.', art: <LibraryArt />, account: true },
];

export function DevPortalHome({ signedIn, onOpen }: { signedIn: boolean; onOpen: (view: PortalView) => void }) {
  const go = (view: PortalView) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onOpen(view);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      <header>
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--portal-ink)]">Developer Portal</h1>
        <p className="text-base text-[var(--portal-muted)] mt-2 max-w-2xl">
          Turn your colors into code, and build with ready-made parts.
          {signedIn ? null : ' The editor is free with any Prizm account; Prizm Developer includes marketplace items.'}
        </p>
      </header>

      <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        {TOOLS.map((tool) => (
          <li key={tool.view} className="min-w-0">
            <a
              href={PORTAL_VIEW_PATH[tool.view]}
              onClick={go(tool.view)}
              className="group block h-full border border-[var(--portal-border)] bg-[var(--portal-surface)] hover:border-[var(--portal-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
            >
              <span className="block bg-[var(--portal-surface-muted)] border-b border-[var(--portal-border)] px-4 py-3">{tool.art}</span>
              <span className="block px-4 py-3">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-[var(--portal-ink)] group-hover:underline underline-offset-4">{tool.name}</span>
                  {tool.account && !signedIn ? (
                    <span className="text-xs text-[var(--portal-muted)] shrink-0">Needs an account</span>
                  ) : null}
                </span>
                <span className="block text-sm text-[var(--portal-muted)] mt-0.5">{tool.job}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
