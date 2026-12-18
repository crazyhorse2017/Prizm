import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { getStudioPagePath, usePrizm } from '../../context/PrizmContext';

/**
 * True when the browser should handle the click itself: Ctrl/Cmd+click (new tab), Shift+click (new window),
 * Alt+click (download) or a middle/right click.
 */
export function isNewTabClick(e: MouseEvent): boolean {
  return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
}

type PageLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  /** Studio page id, e.g. 'palette-maker'. */
  page: string;
  /** Runs in place of `navigate(page)` on a plain click (e.g. to close a menu first). */
  onNavigate?: (page: string) => void;
};

/**
 * A real link to a Studio page. A plain click routes in the app; modified clicks are left to the
 * browser, so Ctrl/Cmd+click opens a new tab and Shift+click a new window.
 */
export function PageLink({ page, onNavigate, onClick, children, ...rest }: PageLinkProps) {
  const { navigate } = usePrizm();
  return (
    <a
      {...rest}
      href={getStudioPagePath(page)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || isNewTabClick(e)) return;
        e.preventDefault();
        (onNavigate ?? navigate)(page);
      }}
    >
      {children}
    </a>
  );
}
