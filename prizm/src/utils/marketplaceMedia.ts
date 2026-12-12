/** Where Prizm hosts the sample photos that ship with marketplace templates (public/marketplace-media). */
export const MARKETPLACE_MEDIA_ROOT = '/marketplace-media';

/**
 * Templates reference their photos as relative `images/...` paths, which is what the buyer's .zip
 * holds. Previews have no folder next to them, so this points those paths at the hosted copies
 * (or at another folder, e.g. `source/` for the .zip's preview.html).
 */
export function withHostedImages(text: string, itemId: string, prefix = `${MARKETPLACE_MEDIA_ROOT}/${itemId}/`): string {
  return text.replace(/(^|["'(\s,=])images\//g, `$1${prefix}images/`);
}
