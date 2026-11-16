/**
 * Avatar links for posts, comments, and announcements.
 *
 * Avatars are stored as data URLs (about 12 KB each). Embedding that string in every post and
 * comment made each feed page download the same avatar again and again. Instead, authors get a
 * short versioned link — /api/avatars/<userId>?v=<fingerprint> — that the browser downloads once
 * and caches. The fingerprint changes whenever the avatar changes, so a new picture shows up
 * immediately while unchanged ones stay cached for a year.
 */

const AVATAR_DATA_URL_RE = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i;

/** Short, stable fingerprint of an avatar (FNV-1a 32-bit + length). */
export function avatarFingerprint(dataUrl: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < dataUrl.length; i++) {
    hash ^= dataUrl.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${hash.toString(36)}${dataUrl.length.toString(36)}`;
}

/**
 * Link to use as an author's avatar. Empty avatars stay empty (the UI shows initials);
 * anything that isn't a stored image data URL is passed through unchanged.
 */
export function avatarUrlFor(userId: unknown, dataUrl: unknown): string {
  const raw = typeof dataUrl === 'string' ? dataUrl : '';
  const id = String(userId || '');
  if (!raw || !id) return raw;
  if (!AVATAR_DATA_URL_RE.test(raw)) return raw;
  return `/api/avatars/${encodeURIComponent(id)}?v=${avatarFingerprint(raw)}`;
}

/** Decode a stored avatar data URL into an image response, or null when it isn't a safe image. */
export function avatarImageResponse(dataUrl: unknown, versioned: boolean): Response | null {
  const match = typeof dataUrl === 'string' ? AVATAR_DATA_URL_RE.exec(dataUrl) : null;
  if (!match) return null;
  let bytes: Uint8Array;
  try {
    const binary = atob(match[2]);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  } catch {
    return null;
  }
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  return new Response(bytes.buffer as ArrayBuffer, {
    status: 200,
    headers: {
      'Content-Type': mime,
      // Versioned links never change content, so browsers can keep them for a year.
      'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
