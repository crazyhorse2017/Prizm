/**
 * Search metadata per Studio page: the title and description Google shows in results.
 *
 * Each page targets its own keyword cluster (see docs/seo/keyword-map.md). Rules, checked in tests:
 *  - title: unique, at most 60 characters, primary keyword first, "Prizm" at the end;
 *  - description: unique, 110–160 characters, written for people (Google may show it as the snippet);
 *  - private/signed-in pages are noindex (they're also blocked in public/robots.txt).
 * Google ignores <meta name="keywords">, so keywords live in these titles/descriptions and on the pages.
 *
 * The titles and descriptions are in content/site/seo.json, edited in Pages CMS. The path and whether a
 * page may be indexed stay here: they follow the router and what is private.
 */

import seoText from '../../content/site/seo.json';

export interface SeoPage {
  title: string;
  description: string;
  /** Path used for the canonical URL. */
  path: string;
  /** false = ask search engines not to index (private or account pages). */
  index: boolean;
}

export const SITE_ORIGIN = 'https://prizmstudios.app';

/** Each page's canonical path and whether search engines may index it. */
const SEO_ROUTES: Record<string, Pick<SeoPage, 'path' | 'index'>> = {
  home: { path: '/', index: true },
  explorer: { path: '/color/explorer', index: true },
  harmony: { path: '/color/harmony', index: true },
  'color-home': { path: '/color', index: true },
  'design-home': { path: '/design', index: true },
  'palette-grader': { path: '/design/palette-grader', index: true },
  'palette-export': { path: '/design/export', index: true },
  'stylesheet-studio': { path: '/design/stylesheets', index: true },
  pairing: { path: '/color/pairing', index: true },
  catalog: { path: '/color/catalog', index: true },
  'daily-color': { path: '/color/daily-color', index: true },
  'daily-palette': { path: '/color/daily-palette', index: true },
  'quick-create': { path: '/color/quick-create', index: true },
  'palette-maker': { path: '/color/palette-maker', index: true },
  'gradient-generator': { path: '/design/gradient-generator', index: true },
  eyedropper: { path: '/color/eyedropper', index: true },
  'photo-editor': { path: '/design/photo-editor', index: true },
  'photo-editor-pro': { path: '/design/photo-editor-pro', index: true },
  contrast: { path: '/design/contrast', index: true },
  'design-preview': { path: '/design/preview', index: true },
  'css-generator': { path: '/dev/css-generator', index: true },
  feed: { path: '/feed', index: false },
  ai: { path: '/prizm-ai', index: false },
  updates: { path: '/updates', index: true },
  about: { path: '/about', index: true },
  privacy: { path: '/privacy', index: true },
  terms: { path: '/terms', index: true },
  pricing: { path: '/pricing', index: true },
  faq: { path: '/faq', index: true },
  credits: { path: '/credits', index: true },
  // Shown for URLs that don't exist (not a route; see NOT_FOUND_PAGE in PrizmContext).
  'not-found': { path: '/404', index: false },
  // Account and private pages: not for search results.
  messages: { path: '/messages', index: false },
  saved: { path: '/saved', index: false },
  profile: { path: '/profile', index: false },
  settings: { path: '/settings', index: false },
  developer: { path: '/administrator-tools', index: false },
};

const TEXT: Record<string, { title?: string; description?: string } | undefined> = seoText;

export const SEO_PAGES: Record<string, SeoPage> = Object.fromEntries(
  Object.entries(SEO_ROUTES).map(([id, route]) => [
    id,
    {
      title: TEXT[id]?.title || TEXT.home?.title || 'Prizm',
      description: TEXT[id]?.description || TEXT.home?.description || '',
      ...route,
    },
  ]),
);

export function seoForPage(pageId: string): SeoPage {
  return SEO_PAGES[pageId] || SEO_PAGES.home;
}
