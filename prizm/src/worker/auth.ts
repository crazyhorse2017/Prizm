/**
 * Web Crypto Authentication Utilities for Cloudflare Workers + V8 Tests
 * Zero external packages required (uses native crypto.subtle).
 */

const enc = new TextEncoder();

export function toHex(buffer: ArrayBuffer | Uint8Array): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function randomHex(byteCount: number = 16): string {
  const buf = new Uint8Array(byteCount);
  crypto.getRandomValues(buf);
  return toHex(buf);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(String(text || '')) as BufferSource);
  return toHex(digest);
}

export async function hashPassword(
  password: string,
  existingSalt: string | null = null
): Promise<{ salt: string; hash: string }> {
  const salt = existingSalt || randomHex(16);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(password || '')) as BufferSource,
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: fromHex(salt) as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return { salt, hash: toHex(bits) };
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  if (!salt || !expectedHash) return false;
  const derived = await hashPassword(password, salt);
  if (derived.hash.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < derived.hash.length; i++) {
    diff |= derived.hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function parseSessionCookie(request: Request): string | null {
  const raw = request.headers.get('Cookie') || '';
  const parts = raw.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === 'prizm_session' && val) return decodeURIComponent(val);
  }
  const authHeader = request.headers.get('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return null;
}

export function makeSessionCookieHeader(
  token: string,
  urlString: string,
  clear: boolean = false
): string {
  const isHttps = String(urlString || '').startsWith('https://');
  const securePart = isHttps ? '; Secure' : '';
  if (clear) {
    return `prizm_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${securePart}`;
  }
  return `prizm_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${securePart}`;
}

export function parseSupportSessionCookie(request: Request): string | null {
  const raw = request.headers.get('Cookie') || '';
  const parts = raw.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === 'prizm_support_session' && val) return decodeURIComponent(val);
  }
  const headerToken = request.headers.get('X-Prizm-Support-Session') || '';
  if (headerToken.trim()) return headerToken.trim();
  return null;
}

export function makeSupportSessionCookieHeader(
  token: string,
  urlString: string,
  clear: boolean = false
): string {
  const isHttps = String(urlString || '').startsWith('https://');
  const securePart = isHttps ? '; Secure' : '';
  if (clear) {
    return `prizm_support_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${securePart}`;
  }
  return `prizm_support_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${securePart}`;
}
