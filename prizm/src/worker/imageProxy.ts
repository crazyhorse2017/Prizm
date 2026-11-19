/**
 * GET /api/image-proxy?url=<image url>
 *
 * Lets the Image Eyedropper read pixels from an image link when the image's own site doesn't allow
 * other sites to read it (no CORS headers), which would otherwise "taint" the canvas.
 *
 * Locked down so it can't be used as a general-purpose proxy:
 *  - only same-origin browser requests (Sec-Fetch-Site: same-origin) are served;
 *  - only public http(s) URLs on standard ports: no IP addresses, localhost, internal names, or
 *    credentials in the URL; each redirect is checked the same way (max 3);
 *  - no cookies or auth are ever sent upstream;
 *  - only raster images (PNG, JPEG, WebP, GIF, AVIF, BMP) verified by their first bytes, never SVG
 *    or HTML, at most 8 MB, 10 s timeout;
 *  - the response can't run anything on prizmstudios.app (nosniff + a sandboxed CSP) and isn't stored.
 */

export const IMAGE_PROXY_PATH = '/api/image-proxy';
export const IMAGE_PROXY_MAX_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;

/** Why a URL is refused, or null when it may be fetched. */
export function imageProxyUrlProblem(raw: string, ownHost: string = ''): string | null {
  let u: URL;
  try {
    u = new URL(String(raw || '').trim());
  } catch {
    return 'That is not a valid link.';
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'Only http and https image links are supported.';
  if (u.username || u.password) return 'Links with a username or password are not supported.';
  if (u.port && u.port !== '80' && u.port !== '443') return 'Links on unusual ports are not supported.';
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host.includes('.')) return 'That link does not point to a public website.';
  // IPv4 / IPv6 literals and internal-only names.
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[') || host.includes(':')) {
    return 'Links to IP addresses are not supported.';
  }
  if (
    host === 'localhost' ||
    /\.(localhost|local|internal|intranet|lan|home|corp|test|invalid|onion)$/.test(host)
  ) {
    return 'That link does not point to a public website.';
  }
  if (ownHost && (host === ownHost || host.endsWith(`.${ownHost}`))) {
    return 'Links to Prizm itself are not supported.';
  }
  return null;
}

/** Image type from the file's first bytes (null for anything that isn't a supported raster image). */
export function sniffImageType(bytes: Uint8Array): string | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';
  if (b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d) return 'image/bmp';
  if (b.length >= 12) {
    const ascii = (from: number, to: number) => String.fromCharCode(...Array.from(b.subarray(from, to)));
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
    if (ascii(4, 8) === 'ftyp' && /^(avif|avis)$/.test(ascii(8, 12))) return 'image/avif';
  }
  return null;
}

const problem = (status: number, error: string): Response =>
  new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

async function readLimited(body: ReadableStream<Uint8Array>, max: number): Promise<Uint8Array | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      try {
        await reader.cancel();
      } catch {
        // ignore
      }
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function handleImageProxy(request: Request): Promise<Response> {
  return serveImageProxy({
    method: request.method,
    requestUrl: request.url,
    secFetchSite: request.headers.get('Sec-Fetch-Site'),
  });
}

/** The proxy itself (request details passed in, so tests can set the browser-only header). */
export async function serveImageProxy(req: {
  method: string;
  requestUrl: string;
  secFetchSite: string | null;
}): Promise<Response> {
  if (req.method !== 'GET') return problem(405, 'Method not allowed.');
  if (req.secFetchSite !== 'same-origin') return problem(403, 'This endpoint is only for Prizm pages.');

  const reqUrl = new URL(req.requestUrl);
  let target = reqUrl.searchParams.get('url') || '';
  const ownHost = reqUrl.hostname.toLowerCase();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const why = imageProxyUrlProblem(target, ownHost);
      if (why) return problem(400, why);
      res = await fetch(target, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: { Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif,image/*;q=0.8' },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get('Location')) {
        target = new URL(res.headers.get('Location') as string, target).toString();
        res = null;
        continue;
      }
      break;
    }
    if (!res) return problem(400, 'That link redirects too many times.');
    if (!res.ok || !res.body) return problem(502, `The image site answered with an error (${res.status}).`);
    const declared = Number(res.headers.get('Content-Length') || 0);
    if (declared > IMAGE_PROXY_MAX_BYTES) return problem(413, 'That image is larger than 8 MB.');
    const bytes = await readLimited(res.body, IMAGE_PROXY_MAX_BYTES);
    if (!bytes) return problem(413, 'That image is larger than 8 MB.');
    const type = sniffImageType(bytes);
    if (!type) return problem(415, 'That link is not a PNG, JPEG, WebP, GIF, AVIF or BMP image.');
    return new Response(bytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': type,
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Cross-Origin-Resource-Policy': 'same-origin',
      },
    });
  } catch (err: any) {
    return problem(504, err?.name === 'AbortError' ? 'The image took too long to load.' : 'Could not reach that image.');
  } finally {
    clearTimeout(timer);
  }
}
