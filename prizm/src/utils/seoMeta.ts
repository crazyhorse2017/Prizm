/**
 * Applies a page's search metadata to <head> as the visitor moves around the single-page app:
 * title, description, canonical URL, robots, and the Open Graph / Twitter tags. Google renders
 * JavaScript, so it sees these per page (see src/data/seoPages.ts for the content).
 */
import { SITE_ORIGIN } from '../data/seoPages.ts';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoMeta(meta: { title: string; description: string; path: string; index: boolean }): void {
  if (typeof document === 'undefined') return;
  const url = `${SITE_ORIGIN}${meta.path === '/' ? '/' : meta.path}`;
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.index ? 'index, follow' : 'noindex, follow');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = url;
}
