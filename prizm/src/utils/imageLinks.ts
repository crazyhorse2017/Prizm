/** Helpers for loading images from links (Image Eyedropper: paste a link, drop an image from another tab). */

/** A readable name for an image link: its file name, else the site's name. */
export function imageNameFromUrl(url: URL): string {
  const last = url.pathname.split('/').filter(Boolean).pop() || '';
  let decoded = last;
  try {
    decoded = decodeURIComponent(last);
  } catch {
    // keep raw
  }
  const clean = decoded.replace(/[^\w.\- ()]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  return clean && /[a-z0-9]/i.test(clean) ? clean : url.hostname.replace(/^www\./, '');
}

/** True when pasted/dropped text is a single link the eyedropper can try to load. */
export function looksLikeImageLink(text: string): boolean {
  return /^(https?:\/\/|data:image\/)\S+$/i.test(String(text || '').trim());
}

/** First real link in a dragged "text/uri-list" (skips comment lines). */
export function firstUriFromList(list: string): string {
  return (
    String(list || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith('#')) || ''
  );
}
