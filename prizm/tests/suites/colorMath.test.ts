import {
  PALETTE_MAX_COLORS,
  PALETTE_MIN_COLORS,
  normalizeHex,
  isValidHex,
  parseRgbInput,
  parseHslInput,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  rgbToHsv,
  rgbToHsvExact,
  hsvToRgb,
  rgbToHwb,
  hwbToRgb,
  rgbToCmyk,
  rgbToOklch,
  oklchToRgb,
  oklabDistance,
  rgbToLab,
  labToRgb,
  contrastRatio,
  findReadablePartner,
  wcagLevel,
  recommendedTextColor,
  CVD_LINEAR_MATRICES,
  simulateColorblindness,
  generateHarmony,
  generateQuickCreatePalette,
  generateTintsAndShades,
  mixColorsWeighted,
  interpolateGradientColor,
  sampleGradientStops,
  buildGradientCss,
  computeLinearGradientCoords,
  computeRadialGradientParams,
  describeColor,
  assignPaletteRoles,
  gradePalette,
} from '../../src/utils/colorMath.ts';
import {
  exportGradientToPng,
  renderGradientPixelData,
} from '../../src/utils/gradientExport.ts';
import {
  formatW3cTokensJson,
  formatBatchLibraryCss,
  formatBatchLibraryBundle,
  formatBatchLibraryFiles,
} from '../../src/utils/exportHelpers.ts';
import { createZip, crc32 } from '../../src/utils/zipWriter.ts';
import { PALETTE_PRESETS, matchingPresetId } from '../../src/data/palettePresets.ts';
import {
  DESIGN_PREVIEW_PRESETS,
  DESIGN_ROLE_ORDER,
  matchingDesignPresetId,
} from '../../src/data/designPreviewPresets.ts';
import { firstUriFromList, imageNameFromUrl, looksLikeImageLink } from '../../src/utils/imageLinks.ts';
import {
  IMAGE_PROXY_MAX_BYTES,
  serveImageProxy,
  imageProxyUrlProblem,
  sniffImageType,
} from '../../src/worker/imageProxy.ts';
import {
  convertImageDataUrl,
  imageSaveFileName,
  rasterDataUrlType,
  resolveImageSaveType,
} from '../../src/utils/attachmentFiles.ts';
import { cleanSheetNames, columnLetter, createXlsx, escapeXml } from '../../src/utils/xlsxWriter.ts';
import { buildLiveSheetScript, databaseExportToSheets } from '../../src/utils/databaseExportSheets.ts';
import { sanitizeExportRow, sanitizeExportValue } from '../../src/worker/dataExport.ts';

export function register(test: any, assert: any): void {
  test('Color Pairing partners: a dark and a light in the base hue that read on it', () => {
    const lightness = (hex: string) => rgbToHsl(hexToRgb(hex)).l;
    // [base, side] pairs where a partner exists; each one reads at 4.5:1 and sits on its side.
    const cases: Array<[string, 'dark' | 'light']> = [
      ['#8B75C9', 'dark'],
      ['#E0AF68', 'dark'],
      ['#3FA88A', 'dark'],
      ['#0B3D5C', 'light'],
      ['#5A2A82', 'light'],
    ];
    for (const [base, side] of cases) {
      const partner = findReadablePartner(base, side);
      assert.ok(partner, `${base} has a ${side} partner`);
      assert.ok(contrastRatio(partner, base) >= 4.5, `${base} ${side} partner ${partner} reads at 4.5:1`);
      assert.ok(side === 'dark' ? lightness(partner as string) < lightness(base) : lightness(partner as string) > lightness(base));
    }
    // No partner when none can reach the ratio: mid purple has no light one, near-black no dark one.
    assert.equal(findReadablePartner('#8B75C9', 'light'), null);
    assert.equal(findReadablePartner('#111111', 'dark'), null);
    assert.equal(findReadablePartner('#F4F4F4', 'light'), null);
    assert.equal(findReadablePartner('not a color', 'dark'), null);
  });

  test('Design Preview presets: every palette preset, readable in every role', () => {
    assert.deepEqual(DESIGN_PREVIEW_PRESETS.map((p) => p.id), PALETTE_PRESETS.map((p) => p.id));
    for (const dp of DESIGN_PREVIEW_PRESETS) {
      const base = PALETTE_PRESETS.find((p) => p.id === dp.id);
      assert.ok(base, `${dp.name} matches a Palette Maker preset`);
      const six = DESIGN_ROLE_ORDER.map((k) => dp.roles[k]);
      assert.equal(new Set(six).size, 6, `${dp.name}: six different colors`);
      for (const c of six) assert.equal(normalizeHex(c), c, `${dp.name}: ${c} is upper-case #RRGGBB`);
      // The preset's colors fill every role but the added ones (Saltwater Sunset adds two, so one of its five sits out).
      const kept = (base as any).colors.filter((c: string) => six.includes(c));
      assert.equal(kept.length, 6 - dp.addedRoles.length, `${dp.name} keeps its own colors in every other role`);
      assert.ok(dp.addedRoles.length <= 2, `${dp.name}: at most two added colors`);
      const extra = six.filter((c) => !(base as any).colors.includes(c));
      assert.deepEqual(extra, dp.addedRoles.map((k) => dp.roles[k]), `${dp.name}: added colors sit in ${dp.addedRoles.join(', ')}`);
      // Readability where the mockup uses it.
      assert.ok(contrastRatio(dp.roles.text, dp.roles.background) >= 7, `${dp.name}: text on background ≥ 7:1`);
      assert.ok(contrastRatio(dp.roles.text, dp.roles.surface) >= 7, `${dp.name}: text on surface ≥ 7:1`);
      assert.ok(contrastRatio(dp.roles.accent, dp.roles.surface) >= 4.5, `${dp.name}: accent on surface ≥ 4.5:1`);
      for (const k of ['primary', 'secondary', 'accent'] as const) {
        assert.ok(contrastRatio(dp.roles[k], recommendedTextColor(dp.roles[k])) >= 4.5, `${dp.name}: text on ${k} buttons ≥ 4.5:1`);
      }
      const g = gradePalette(six);
      assert.equal(g.grade, 'A', `${dp.name} six-color set grades A (got ${g.grade} ${g.score})`);
      // No colorblind warning (the grader warns at 70% or lower); Dracula, like the original, sits at 84%.
      assert.ok(g.cvdDistinctScore >= 75, `${dp.name}: no colorblind warning (got ${g.cvdDistinctScore}%)`);
      assert.ok(!g.advice.some((a) => /color blindness|protanopia|deuteranopia|tritanopia/.test(a) && a.includes(' look ')), `${dp.name}: no CVD advice`);
      assert.equal(matchingDesignPresetId({ ...dp.roles, primary: dp.roles.primary.toLowerCase() }), dp.id);
    }
  });

  test('Palette presets: six valid palettes that all earn an A from the grader', () => {
    assert.equal(PALETTE_PRESETS.length, 6);
    const ids = new Set<string>();
    for (const preset of PALETTE_PRESETS) {
      assert.ok(!ids.has(preset.id), `unique id ${preset.id}`);
      ids.add(preset.id);
      assert.equal(preset.colors.length, preset.colorNames.length, `${preset.name}: one name per color`);
      assert.ok(preset.colors.length >= PALETTE_MIN_COLORS && preset.colors.length <= PALETTE_MAX_COLORS);
      for (const c of preset.colors) assert.equal(normalizeHex(c), c, `${preset.name}: ${c} is upper-case #RRGGBB`);
      const g = gradePalette(preset.colors);
      assert.equal(g.grade, 'A', `${preset.name} should grade A (got ${g.grade} ${g.score})`);
      assert.equal(matchingPresetId(preset.colors.map((c) => c.toLowerCase())), preset.id);
    }
    // Prizm's default palette is the Prismarine preset.
    assert.equal(matchingPresetId(['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB']), 'prismarine');
    assert.equal(matchingPresetId(['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22']), null);
  });

  test('Eyedropper image links: names, paste detection and the locked-down image fetcher', async () => {
    assert.equal(imageNameFromUrl(new URL('https://cdn.example.com/a/b/Sunset%20Beach.jpg?w=800')), 'Sunset Beach.jpg');
    assert.equal(imageNameFromUrl(new URL('https://www.example.com/')), 'example.com');
    assert.equal(looksLikeImageLink(' https://x.com/a.png '), true);
    assert.equal(looksLikeImageLink('data:image/png;base64,AAA'), true);
    assert.equal(looksLikeImageLink('hello https://x.com'), false);
    assert.equal(looksLikeImageLink('javascript:alert(1)'), false);
    assert.equal(firstUriFromList('# comment\r\nhttps://a.com/x.png\r\nhttps://b.com'), 'https://a.com/x.png');

    // URL rules: public http(s) only.
    assert.equal(imageProxyUrlProblem('https://images.example.com/cat.png', 'prizmstudios.app'), null);
    for (const bad of [
      'ftp://example.com/a.png',
      'file:///etc/passwd',
      'https://user:pw@example.com/a.png',
      'https://example.com:8080/a.png',
      'http://127.0.0.1/a.png',
      'http://169.254.169.254/latest/meta-data',
      'http://[::1]/a.png',
      'http://localhost/a.png',
      'http://intranet/a.png',
      'https://printer.local/a.png',
      'https://prizmstudios.app/api/auth/me',
      'https://api.prizmstudios.app/x',
      'not a url',
    ]) {
      assert.ok(imageProxyUrlProblem(bad, 'prizmstudios.app'), `refuses ${bad}`);
    }

    // Image sniffing: real image bytes only.
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    assert.equal(sniffImageType(png), 'image/png');
    assert.equal(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
    assert.equal(sniffImageType(new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ')), 'image/webp');
    assert.equal(sniffImageType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg">')), null);
    assert.equal(sniffImageType(new TextEncoder().encode('<!doctype html><html>')), null);

    // Handler, with the outside world stubbed.
    const realFetch = globalThis.fetch;
    const upstream: Record<string, () => Response> = {
      'https://img.example.com/ok.png': () => new Response(png, { status: 200, headers: { 'Content-Type': 'image/png' } }),
      'https://img.example.com/page.html': () => new Response('<html>hi</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      'https://img.example.com/evil.svg': () => new Response('<svg onload="alert(1)"/>', { status: 200, headers: { 'Content-Type': 'image/svg+xml' } }),
      'https://img.example.com/to-internal': () => new Response(null, { status: 302, headers: { Location: 'http://169.254.169.254/' } }),
      'https://img.example.com/to-ok': () => new Response(null, { status: 301, headers: { Location: '/ok.png' } }),
      'https://img.example.com/huge.png': () =>
        new Response(new Uint8Array(IMAGE_PROXY_MAX_BYTES + 10), { status: 200, headers: { 'Content-Type': 'image/png' } }),
    };
    const seen: { url: string; headers: Record<string, string> }[] = [];
    (globalThis as any).fetch = async (input: any, init: any) => {
      const url = String(input);
      seen.push({ url, headers: init?.headers || {} });
      const make = upstream[url];
      return make ? make() : new Response('nope', { status: 404 });
    };
    // (Browsers drop Sec-Fetch-Site from hand-built requests, so it is passed in directly.)
    const ask = (url: string, site: string | null = 'same-origin') =>
      serveImageProxy({
        method: 'GET',
        requestUrl: `https://prizmstudios.app/api/image-proxy?url=${encodeURIComponent(url)}`,
        secFetchSite: site,
      });
    try {
      const ok = await ask('https://img.example.com/ok.png');
      assert.equal(ok.status, 200);
      assert.equal(ok.headers.get('Content-Type'), 'image/png');
      assert.equal(ok.headers.get('X-Content-Type-Options'), 'nosniff');
      assert.ok(String(ok.headers.get('Content-Security-Policy')).includes('sandbox'));
      assert.equal((await ask('https://img.example.com/ok.png', 'cross-site')).status, 403, 'other sites cannot use it');
      assert.equal((await ask('https://img.example.com/ok.png', null)).status, 403, 'scripts without the browser header cannot use it');
      assert.equal((await ask('https://img.example.com/page.html')).status, 415, 'HTML is refused');
      assert.equal((await ask('https://img.example.com/evil.svg')).status, 415, 'SVG is refused');
      assert.equal((await ask('https://img.example.com/to-internal')).status, 400, 'redirects to internal addresses are refused');
      assert.ok(!seen.some((s) => s.url.includes('169.254')), 'the internal address is never contacted');
      assert.equal((await ask('https://img.example.com/to-ok')).status, 200, 'normal redirects are followed');
      assert.equal((await ask('https://img.example.com/huge.png')).status, 413, 'over 8 MB is refused');
      assert.equal((await ask('http://localhost/x.png')).status, 400);
      assert.ok(seen.every((s) => !('Cookie' in s.headers) && !('Authorization' in s.headers)), 'no credentials go upstream');
    } finally {
      (globalThis as any).fetch = realFetch;
    }
  });

  test('DM "Save image": sensible file names, raster images only', () => {
    const sent = new Date(2026, 10, 18, 9, 5).toISOString();
    assert.equal(imageSaveFileName('data:image/png;base64,AAAA', 'sunset.png', sent), 'sunset.png');
    assert.equal(imageSaveFileName('data:image/jpeg;base64,AAAA', 'IMG_2041.HEIC', sent), 'IMG_2041.jpg');
    assert.equal(imageSaveFileName('data:image/webp;base64,AAAA', '', sent), 'prizm-image-20261118-0905.webp');
    assert.equal(imageSaveFileName('data:image/gif;base64,AAAA', undefined, sent, 1, 3), 'prizm-image-20261118-0905-2.gif');
    assert.equal(imageSaveFileName('data:image/png;base64,AAAA', 'pic', sent, 0, 2), 'pic.png');
    assert.equal(imageSaveFileName('data:image/png;base64,AAAA', 'pic', sent, 1, 2), 'pic-2.png');
    // Never anything that isn't a base64 raster image.
    assert.equal(imageSaveFileName('data:image/svg+xml;base64,AAAA', 'x', sent), null);
    assert.equal(imageSaveFileName('javascript:alert(1)', 'x', sent), null);
    assert.equal(imageSaveFileName('https://example.com/a.png', 'x', sent), null);
    assert.equal(imageSaveFileName('data:text/html;base64,AAAA', 'x', sent), null);
    // With a save type, the extension follows it.
    assert.equal(imageSaveFileName('data:image/png;base64,AAAA', 'photo.webp', sent, 0, 1, 'image/png'), 'photo.png');
  });

  test('DM "Save image" keeps the uploaded file type (images are sent as WebP)', async () => {
    // Newer messages say what they were uploaded as.
    assert.equal(resolveImageSaveType('image/webp', 'image/png', 'shot.png'), 'image/png');
    assert.equal(resolveImageSaveType('image/webp', 'image/jpeg', 'IMG_1.JPG'), 'image/jpeg');
    assert.equal(resolveImageSaveType('image/webp', 'image/webp', 'a.webp'), 'image/webp');
    // Older messages: the file name's extension decides.
    assert.equal(resolveImageSaveType('image/webp', undefined, 'holiday.jpeg'), 'image/jpeg');
    assert.equal(resolveImageSaveType('image/webp', undefined, 'logo.PNG'), 'image/png');
    // Types a browser can't write: closest match.
    assert.equal(resolveImageSaveType('image/webp', 'image/heic', 'IMG_9.HEIC'), 'image/jpeg');
    assert.equal(resolveImageSaveType('image/webp', 'image/gif', 'cat.gif'), 'image/png');
    assert.equal(resolveImageSaveType('image/gif', 'image/gif', 'cat.gif'), 'image/gif', 'animated GIFs sent as GIF stay GIF');
    // No clue: save as sent.
    assert.equal(resolveImageSaveType('image/webp', undefined, 'pasted image'), 'image/webp');
    assert.equal(resolveImageSaveType('image/webp', undefined, undefined), 'image/webp');

    assert.equal(rasterDataUrlType('data:image/jpg;base64,AA'), 'image/jpeg');
    assert.equal(rasterDataUrlType('data:image/svg+xml;base64,AA'), null);

    // Real conversion through the browser's canvas: a WebP becomes a PNG / JPEG.
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 3;
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    ctx.fillStyle = '#8B75C9';
    ctx.fillRect(0, 0, 4, 3);
    const webp = canvas.toDataURL('image/webp', 0.9);
    assert.ok(webp.startsWith('data:image/webp;base64,'), 'test browser can make WebP');
    const png = await convertImageDataUrl(webp, 'image/png');
    assert.ok(png.startsWith('data:image/png;base64,'));
    const jpg = await convertImageDataUrl(webp, 'image/jpeg');
    assert.ok(jpg.startsWith('data:image/jpeg;base64,'));
    assert.equal(await convertImageDataUrl(webp, 'image/webp'), webp, 'same type is left untouched');
    assert.equal(await convertImageDataUrl('javascript:alert(1)', 'image/png'), 'javascript:alert(1)', 'non-images are never processed');
    // Converted image keeps its size.
    const img = await new Promise<HTMLImageElement>((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.src = png;
    });
    assert.equal(`${img.naturalWidth}x${img.naturalHeight}`, '4x3');
  });

  test('Owner database export: .xlsx parts, safe text cells, redaction and the live sheet script', () => {
    assert.equal(columnLetter(0), 'A');
    assert.equal(columnLetter(25), 'Z');
    assert.equal(columnLetter(26), 'AA');
    assert.equal(columnLetter(701), 'ZZ');
    assert.equal(columnLetter(702), 'AAA');
    assert.deepEqual(cleanSheetNames(['users', 'users', 'a/b:c', 'x'.repeat(40), '', 'History']), [
      'users',
      'users (2)',
      'a b c',
      'x'.repeat(31),
      'Sheet5',
      'Sheet6',
    ]);
    assert.equal(escapeXml('<a href="x">&\u0001</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');

    // Export rows: redaction + spreadsheet-safe values.
    const userRow = sanitizeExportRow('users', ['username', 'password_hash', 'avatar_data_url', 'e2ee_public_key_json'], {
      username: 'maggie',
      password_hash: 'abc',
      avatar_data_url: 'data:image/png;base64,' + 'A'.repeat(4000),
      e2ee_public_key_json: '{"kty":"EC"}',
    });
    assert.deepEqual(userRow, ['maggie', '[REDACTED]', '[image data · 3 KB]', '[public key]']);
    assert.deepEqual(
      sanitizeExportRow('direct_messages', ['encrypted_payload_json', 'iv'], { encrypted_payload_json: 'xyz', iv: 'q' }),
      ['[end-to-end encrypted]', '[REDACTED]']
    );
    assert.deepEqual(sanitizeExportRow('sessions', ['token_hash'], { token_hash: 'abcdef0123456789' }), ['[REDACTED]']);
    assert.deepEqual(
      sanitizeExportRow('site_settings', ['key', 'value_json'], { key: 'live_sheet_sync', value_json: '{"tokenHash":"x"}' }),
      ['live_sheet_sync', '[REDACTED]']
    );
    const long = sanitizeExportValue('y'.repeat(5000)) as string;
    assert.ok(long.length < 2100 && long.includes('5,000 chars, shortened'));
    assert.equal(sanitizeExportValue('[{"dataUrl":"data:image/png;base64,QUJD"}]'), '[{"dataUrl":"[image data]"}]');
    assert.equal(sanitizeExportValue(42), 42);
    assert.equal(sanitizeExportValue(undefined), null);

    // Workbook: About tab + one tab per table; formulas stay text.
    const sheets = databaseExportToSheets({
      generatedAt: '2026-11-18T14:30:00.000Z',
      rowLimit: 5000,
      tables: [
        { name: 'users', columns: ['id', 'username'], rows: [['u1', '=HYPERLINK("http://evil")'], ['u2', 7]], totalRows: 2, truncated: false },
      ],
    });
    assert.deepEqual(sheets.map((s) => s.name), ['About', 'users']);
    const xlsx = createXlsx(sheets, new Date(2026, 10, 18, 14, 30, 0));
    const view = new DataView(xlsx.buffer, xlsx.byteOffset, xlsx.byteLength);
    const dec = new TextDecoder();
    const eocd = xlsx.length - 22;
    let cd = view.getUint32(eocd + 16, true);
    const parts: Record<string, string> = {};
    for (let i = 0; i < view.getUint16(eocd + 10, true); i++) {
      const nameLen = view.getUint16(cd + 28, true);
      const size = view.getUint32(cd + 24, true);
      const local = view.getUint32(cd + 42, true);
      const name = dec.decode(xlsx.subarray(cd + 46, cd + 46 + nameLen));
      const start = local + 30 + view.getUint16(local + 26, true);
      parts[name] = dec.decode(xlsx.subarray(start, start + size));
      cd += 46 + nameLen;
    }
    for (const required of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']) {
      assert.ok(parts[required], `missing ${required}`);
    }
    assert.ok(parts['xl/workbook.xml'].includes('<sheet name="users" sheetId="2" r:id="rId2"/>'));
    const usersXml = parts['xl/worksheets/sheet2.xml'];
    assert.ok(usersXml.includes('t="inlineStr"><is><t xml:space="preserve">=HYPERLINK(&quot;http://evil&quot;)</t>'));
    assert.ok(!usersXml.includes('<f>'), 'no formulas are ever written');
    assert.ok(usersXml.includes('<c r="B3"><v>7</v></c>'));
    assert.ok(usersXml.includes('state="frozen"') && usersXml.includes('<autoFilter ref="A1:B3"/>'));

    // Live sheet script: token comes from script properties, formulas are neutralized.
    const script = buildLiveSheetScript('https://prizmstudios.app/api/live-sheet/v1/export');
    assert.ok(script.includes('const PRIZM_EXPORT_URL = "https://prizmstudios.app/api/live-sheet/v1/export";'));
    assert.ok(script.includes("getProperty('PRIZM_LIVE_SHEET_TOKEN')"));
    assert.ok(script.includes('/^[=+@-]/'), 'formula-looking text is neutralized');
    assert.ok(!script.includes('\\'), 'no backslashes (the script lives in a template literal)');
    assert.ok(!script.includes('${'), 'no unresolved template placeholders');
    for (const fn of ['refreshPrizmData', 'writeTableTab_', 'writeAboutTab_', 'installHourlyRefresh', 'onOpen']) {
      assert.ok(script.includes(`function ${fn}(`), `script defines ${fn}`);
    }
    assert.ok(script.includes('applyRowBanding') && script.includes('setTabColor'), 'script styles the sheet');
    assert.ok(!/pzls_[A-Za-z0-9]/.test(script), 'the script never contains a token');
    // The generated script is valid JavaScript (Apps Script runs V8).
    let parseError = '';
    try {
      new Function(script);
    } catch (err: any) {
      parseError = String(err?.message || err);
    }
    assert.equal(parseError, '', 'generated Apps Script parses');

    // Dry run against a stand-in for Google's Apps Script services: every method is chainable and
    // recorded, so typos and logic errors in the script surface here instead of in the Owner's sheet.
    const calls: string[] = [];
    const gsSheets: Record<string, any> = {};
    const chain = (label: string): any =>
      new Proxy(function () {}, {
        get: (_t, prop: string) => {
          if (prop === 'getBandings') return () => [];
          if (prop === 'getFilter') return () => null;
          if (prop === 'getLastRow') return () => 0;
          if (prop === 'getColumnWidth') return () => 120;
          if (prop === 'getSheetId') return () => 42;
          if (prop === 'getValues') return () => [['#8B75C9'], ['not-a-color']];
          return (...args: any[]) => {
            calls.push(`${label}.${prop}`);
            return chain(`${label}.${prop}`);
          };
        },
      });
    const makeSheet = (name: string) => {
      const s = chain(`sheet:${name}`);
      gsSheets[name] = s;
      return s;
    };
    const fakeData = {
      generatedAt: '2026-11-18T22:00:00.000Z',
      rowLimit: 5000,
      tables: [
        {
          name: 'badges',
          columns: ['id', 'name', 'color_hex', 'created_at', 'rank'],
          rows: [['b1', '=cmd', '#8B75C9', '2026-11-01T10:00:00.000Z', 3], ['b2', 'Ok', 'nope', null, 4]],
          totalRows: 2,
          truncated: false,
        },
        { name: 'users', columns: ['id', 'username'], rows: [], totalRows: 0, truncated: true },
      ],
    };
    const gss = {
      getSheetByName: (n: string) => gsSheets[n] || null,
      insertSheet: (n: string) => makeSheet(n),
      setActiveSheet: () => {},
      moveActiveSheet: () => {},
      getSheets: () => Object.values(gsSheets),
      deleteSheet: () => {},
    };
    const globals = {
      PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'pzls_test' }) },
      UrlFetchApp: {
        fetch: (_u: string, opts: any) => {
          calls.push(`fetch:${opts.headers.Authorization}`);
          return { getResponseCode: () => 200, getContentText: () => JSON.stringify(fakeData) };
        },
      },
      SpreadsheetApp: {
        getActiveSpreadsheet: () => gss,
        WrapStrategy: { CLIP: 'CLIP' },
        BandingTheme: { LIGHT_GREY: 'LIGHT_GREY' },
        BorderStyle: { SOLID_THICK: 'SOLID_THICK' },
        newRichTextValue: () => chain('rich'),
      },
    };
    let runError = '';
    try {
      const run = new Function(...Object.keys(globals), `${script}\nrefreshPrizmData();`);
      run(...Object.values(globals));
    } catch (err: any) {
      runError = String(err?.stack || err?.message || err);
    }
    assert.equal(runError, '', 'live sheet script runs end to end');
    assert.ok(calls.includes('fetch:Bearer pzls_test'), 'token is sent only as a Bearer header');
    assert.ok(gsSheets.About && gsSheets.badges && gsSheets.users, 'About + one tab per table');
    assert.ok(calls.some((c) => c.startsWith('sheet:badges') && c.endsWith('.applyRowBanding')), 'rows are banded');
    assert.ok(calls.some((c) => c.endsWith('.setBackgrounds')), 'hex columns get color swatches');
    assert.ok(calls.some((c) => c === 'sheet:users.getRange'), 'empty tables still get a styled tab');
  });

  test('Bundle .zip: CRC-32 check values and archive parses back to the exact files', () => {
    const enc = new TextEncoder();
    assert.equal(crc32(enc.encode('123456789')), 0xcbf43926); // standard CRC-32 check value
    assert.equal(crc32(enc.encode('hello')), 0x3610a686);
    assert.equal(crc32(new Uint8Array(0)), 0);

    const files = [
      { name: 'prizm-tokens/tokens.css', content: ':root {\n  --primary: #8B75C9;\n}\n' },
      { name: 'prizm-tokens/tokens.json', content: '{ "a": 1 }\n' },
      { name: 'prizm-tokens/Paletté ✓.md', content: 'ünïcødé' },
    ];
    const zip = createZip(files, new Date(2026, 10, 17, 12, 30, 10));
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    const dec = new TextDecoder();

    // End of central directory record is the last 22 bytes (no archive comment).
    const eocd = zip.length - 22;
    assert.equal(view.getUint32(eocd, true), 0x06054b50);
    assert.equal(view.getUint16(eocd + 10, true), files.length);
    let cd = view.getUint32(eocd + 16, true);
    assert.equal(cd + view.getUint32(eocd + 12, true), eocd);

    for (const file of files) {
      assert.equal(view.getUint32(cd, true), 0x02014b50);
      assert.equal(view.getUint16(cd + 8, true) & 0x0800, 0x0800); // UTF-8 names flag
      const nameLen = view.getUint16(cd + 28, true);
      const size = view.getUint32(cd + 24, true);
      const crc = view.getUint32(cd + 16, true);
      const local = view.getUint32(cd + 42, true);
      assert.equal(dec.decode(zip.subarray(cd + 46, cd + 46 + nameLen)), file.name);
      assert.equal(view.getUint32(local, true), 0x04034b50);
      assert.equal(view.getUint16(local + 8, true), 0); // stored
      const dataStart = local + 30 + view.getUint16(local + 26, true);
      const data = zip.subarray(dataStart, dataStart + size);
      assert.equal(dec.decode(data), file.content);
      assert.equal(crc32(data), crc);
      cd += 46 + nameLen;
    }

    const lib = formatBatchLibraryFiles([{ name: 'Ocean Vibe', colors: ['#0B0F19', '#65BFA5'] }]);
    assert.ok(lib.css.includes('--ocean-vibe-1: #0B0F19;'));
    assert.ok(lib.scss.includes('$ocean-vibe-2: #65BFA5;'));
    assert.ok(lib.tailwind.startsWith('@theme {') && lib.tailwind.includes('--color-ocean-vibe-1'));
    assert.ok(JSON.parse(lib.json)['ocean-vibe']);
  });

  test('Color picker HSV round trip keeps typed HEX exact (#708090 must not become #6F7F8F)', () => {
    const roundTrip = (hex: string) => rgbToHex(hsvToRgb(rgbToHsvExact(hexToRgb(hex) as any)));
    for (const hex of ['#708090', '#000000', '#FFFFFF', '#808080', '#8B75C9', '#0B0F19', '#E0AF68', '#010203']) {
      assert.equal(roundTrip(hex), hex);
    }
    // The rounded variant is what drifted: document the old failure mode.
    assert.equal(rgbToHex(hsvToRgb(rgbToHsv(hexToRgb('#708090') as any))), '#6F7F8F');
    let seed = 12345;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % 256;
    };
    for (let i = 0; i < 2000; i++) {
      const hex = rgbToHex({ r: rand(), g: rand(), b: rand() });
      assert.equal(roundTrip(hex), hex);
    }
  });

  test('HEX and RGB conversions match spec benchmarks and reject malformed inputs', () => {
    assert.equal(normalizeHex('ff00ff'), '#FF00FF');
    assert.equal(normalizeHex('#abc'), '#AABBCC');
    assert.equal(normalizeHex('#ZZZ'), null);
    assert.equal(isValidHex('#16A8D9'), true);
    assert.equal(isValidHex('#12345'), false);

    assert.deepEqual(hexToRgb('#16A8D9'), { r: 22, g: 168, b: 217 });
    assert.deepEqual(hexToRgb('#FF00FF'), { r: 255, g: 0, b: 255 });
    assert.equal(rgbToHex({ r: 22, g: 168, b: 217 }), '#16A8D9');

    assert.equal(parseRgbInput('rgb(999, -5, 12)'), null);
    assert.deepEqual(parseRgbInput('rgb(139, 117, 201)'), { r: 139, g: 117, b: 201 });
    assert.equal(parseHslInput('hsl(400, 120%, -10%)'), null);
    assert.deepEqual(parseHslInput('hsl(256, 44%, 62%)'), { h: 256, s: 44, l: 62 });
  });

  test('HSL, HSV, HWB, CMYK, and OKLCH conversions stay consistent', () => {
    const base = hexToRgb('#8B75C9');
    const hsl = rgbToHsl(base);
    assert.equal(hsl.h, 256);
    const backFromHsl = hslToRgb(hsl);
    assert.ok(Math.abs(backFromHsl.r - base.r) <= 2);
    assert.ok(Math.abs(backFromHsl.g - base.g) <= 2);
    assert.ok(Math.abs(backFromHsl.b - base.b) <= 2);

    const hsv = rgbToHsv(base);
    const backFromHsv = hsvToRgb(hsv);
    assert.ok(Math.abs(backFromHsv.r - base.r) <= 2);

    const hwb = rgbToHwb(base);
    const backFromHwb = hwbToRgb(hwb);
    assert.ok(Math.abs(backFromHwb.r - base.r) <= 2);

    assert.deepEqual(rgbToCmyk({ r: 255, g: 0, b: 0 }), { c: 0, m: 100, y: 100, k: 0 });

    const oklch = rgbToOklch(base);
    assert.ok(oklch.l > 55 && oklch.l < 70);
    const backFromOklch = oklchToRgb(oklch);
    assert.ok(Math.abs(backFromOklch.r - base.r) <= 3);
    assert.ok(Math.abs(backFromOklch.b - base.b) <= 3);

    assert.equal(oklabDistance('#8B75C9', '#8B75C9'), 0);
    assert.ok(oklabDistance('#8B75C9', '#945FC8') < oklabDistance('#8B75C9', '#22C55E'));
  });

  test('WCAG 2.1 contrast ratio, levels, and recommended text color are exact', () => {
    assert.equal(Number(contrastRatio('#000000', '#FFFFFF').toFixed(2)), 21);
    assert.equal(Number(contrastRatio('#8B75C9', '#8B75C9').toFixed(2)), 1);
    assert.equal(wcagLevel(21), 'AAA');
    assert.equal(wcagLevel(4.6), 'AA');
    assert.equal(wcagLevel(3.2), 'AA Large');
    assert.equal(wcagLevel(2.1), 'Fail');
    assert.equal(recommendedTextColor('#0B0F19'), '#FFFFFF');
    assert.equal(recommendedTextColor('#FFFFFF'), '#0B0F19');
  });

  test('Machado-Oliveira-Fernandes CVD matrices preserve neutrals and shift primaries', () => {
    for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']) {
      assert.equal(simulateColorblindness('#FFFFFF', mode), '#FFFFFF');
      assert.equal(simulateColorblindness('#000000', mode), '#000000');
      assert.notEqual(simulateColorblindness('#FF0000', mode), '#FF0000');
    }
    assert.equal(simulateColorblindness('#8B75C9', 'normal'), '#8B75C9');
  });

  test('Harmonies, Quick Create, tints/shades, and weighted mixing handle normal and edge cases', () => {
    assert.equal(generateHarmony('#8B75C9', 'complementary').length, 2);
    assert.equal(generateHarmony('#8B75C9', 'analogous').length, 3);
    assert.equal(generateHarmony('#8B75C9', 'triadic').length, 3);
    assert.equal(generateHarmony('#8B75C9', 'split-complementary').length, 3);
    assert.equal(generateHarmony('#8B75C9', 'tetradic').length, 4);
    assert.equal(generateHarmony('#8B75C9', 'monochromatic').length, 5);

    for (const mode of ['complementary', 'analogous', 'triadic', 'split-complementary', 'tetradic', 'monochromatic']) {
      assert.equal(generateQuickCreatePalette('#8B75C9', mode).length, 5);
    }

    const ts = generateTintsAndShades('#8B75C9');
    assert.equal(ts.length, 11);
    assert.ok(ts.includes('#8B75C9'));

    const zeroMix = mixColorsWeighted([
      { id: '1', hex: '#FF0000', weight: 0 },
      { id: '2', hex: '#0000FF', weight: 0 },
    ]);
    assert.match(zeroMix, /^#[0-9A-F]{6}$/);
    assert.equal(mixColorsWeighted([{ id: '1', hex: '#16A8D9', weight: 100 }]), '#16A8D9');
  });

  test('Gradient CSS builder sorts stops, emits interpolation spaces, and canvas coords match CSS geometry', () => {
    const baseStops = [
      { id: 'b', color: '#00FF00', position: 80 },
      { id: 'a', color: '#FF0000', position: 20 },
    ];
    const cssDefault = buildGradientCss({
      type: 'linear',
      angle: 135,
      radialShape: 'ellipse',
      centerX: 50,
      centerY: 50,
      stops: baseStops,
    });
    assert.equal(cssDefault, 'linear-gradient(135deg in oklch, #FF0000 20%, #00FF00 80%)');

    const cssOklch = buildGradientCss({
      type: 'linear',
      angle: 135,
      space: 'oklch',
      stops: baseStops,
    });
    assert.equal(cssOklch, 'linear-gradient(135deg in oklch, #FF0000 20%, #00FF00 80%)');

    const cssLab = buildGradientCss({
      type: 'linear',
      angle: 90,
      space: 'lab',
      stops: baseStops,
    });
    assert.equal(cssLab, 'linear-gradient(90deg in lab, #FF0000 20%, #00FF00 80%)');

    const cssSrgb = buildGradientCss({
      type: 'linear',
      angle: 135,
      space: 'srgb',
      stops: baseStops,
    });
    assert.equal(cssSrgb, 'linear-gradient(135deg, #FF0000 20%, #00FF00 80%)');

    const radialOklch = buildGradientCss({
      type: 'radial',
      radialShape: 'circle',
      centerX: 30,
      centerY: 70,
      space: 'oklch',
      stops: baseStops,
    });
    assert.ok(radialOklch.startsWith('radial-gradient(circle'));
    assert.ok(radialOklch.includes('in oklch'));
    assert.ok(radialOklch.endsWith('#FF0000 20%, #00FF00 80%)'));

    const radialLab = buildGradientCss({
      type: 'radial',
      radialShape: 'ellipse',
      centerX: 50,
      centerY: 50,
      space: 'lab',
      stops: baseStops,
    });
    assert.ok(radialLab.startsWith('radial-gradient(ellipse'));
    assert.ok(radialLab.includes('in lab'));

    const radialSrgb = buildGradientCss({
      type: 'radial',
      radialShape: 'circle',
      space: 'srgb',
      stops: baseStops,
    });
    assert.ok(radialSrgb.startsWith('radial-gradient(circle'));
    assert.ok(!radialSrgb.includes(' in '));

    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
      assert.ok(CSS.supports('background-image', cssDefault), `Unsupported CSS: ${cssDefault}`);
      assert.ok(CSS.supports('background-image', cssLab), `Unsupported CSS: ${cssLab}`);
      assert.ok(CSS.supports('background-image', cssSrgb), `Unsupported CSS: ${cssSrgb}`);
      assert.ok(CSS.supports('background-image', radialOklch), `Unsupported CSS: ${radialOklch}`);
      assert.ok(CSS.supports('background-image', radialLab), `Unsupported CSS: ${radialLab}`);
      assert.ok(CSS.supports('background-image', radialSrgb), `Unsupported CSS: ${radialSrgb}`);
    }

    const coords = computeLinearGradientCoords(90, 1600, 900);
    assert.ok(Math.abs(coords.x0 - 0) < 1 && Math.abs(coords.x1 - 1600) < 1);
    assert.ok(Math.abs(coords.y0 - 450) < 1 && Math.abs(coords.y1 - 450) < 1);

    const radial = computeRadialGradientParams('circle', 50, 50, 1600, 900);
    assert.equal(radial.cx, 800);
    assert.equal(radial.cy, 450);
    assert.ok(radial.rx === radial.ry && radial.rx > 0);
    assert.equal(radial.rx, 450, 'Centered circle closest-side radius in 1600x900 must be 450px so circle is not clipped');

    const radialScaled = computeRadialGradientParams('circle', 50, 50, 1600, 900, 150);
    assert.equal(radialScaled.rx, 675);

    const radialHalfCss = buildGradientCss({
      type: 'radial',
      radialShape: 'circle',
      centerX: 50,
      centerY: 50,
      radialSize: 50,
      space: 'oklch',
      stops: baseStops,
    });
    assert.ok(radialHalfCss.includes('closest-side'));
    assert.ok(radialHalfCss.endsWith('#FF0000 10%, #00FF00 40%)'));
  });

  test('CVD_LINEAR_MATRICES exports Machado 3x3 matrices and BT.709 achromatopsia weights', () => {
    assert.deepEqual(CVD_LINEAR_MATRICES.protanopia, [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ]);
    assert.deepEqual(CVD_LINEAR_MATRICES.deuteranopia, [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.011820, 0.042940, 0.968881],
    ]);
    assert.deepEqual(CVD_LINEAR_MATRICES.tritanopia, [
      [1.255528, -0.076749, -0.178779],
      [-0.078411, 0.930809, 0.147602],
      [0.004733, 0.691367, 0.303900],
    ]);
    assert.equal(CVD_LINEAR_MATRICES.achromatopsia.length, 3);
    for (const row of CVD_LINEAR_MATRICES.achromatopsia) {
      assert.deepEqual(row, [0.2126, 0.7152, 0.0722]);
      const sum = row[0] + row[1] + row[2];
      assert.ok(Math.abs(sum - 1) < 1e-6);
    }
  });

  test('rgbToLab and labToRgb roundtrip primary, neutral, and pastel colors within <= 2 channel tolerance', () => {
    const samples = ['#FF0000', '#00FF00', '#0000FF', '#000000', '#FFFFFF', '#808080', '#8B75C9', '#E0AF68'];
    for (const hex of samples) {
      const rgb = hexToRgb(hex);
      const lab = rgbToLab(rgb);
      assert.ok(Number.isFinite(lab.l) && Number.isFinite(lab.a) && Number.isFinite(lab.b));
      const back = labToRgb(lab);
      assert.ok(Math.abs(back.r - rgb.r) <= 2, `${hex} r mismatch: ${back.r} vs ${rgb.r}`);
      assert.ok(Math.abs(back.g - rgb.g) <= 2, `${hex} g mismatch: ${back.g} vs ${rgb.g}`);
      assert.ok(Math.abs(back.b - rgb.b) <= 2, `${hex} b mismatch: ${back.b} vs ${rgb.b}`);
    }
    const blackLab = rgbToLab({ r: 0, g: 0, b: 0 });
    assert.ok(Math.abs(blackLab.l) < 0.01);
    const whiteLab = rgbToLab({ r: 255, g: 255, b: 255 });
    assert.ok(Math.abs(whiteLab.l - 100) < 0.01);
    assert.ok(Math.abs(whiteLab.a) < 0.05 && Math.abs(whiteLab.b) < 0.05);
  });

  test('interpolateGradientColor preserves chroma, shortest-arc hue, achromatic safety, and edge clamping', () => {
    for (const space of ['oklch', 'lab']) {
      const redGreenMid = interpolateGradientColor('#FF0000', '#00FF00', 0.5, space);
      assert.ok(rgbToOklch(redGreenMid).c > 0.08, `Expected vibrant #FF0000->#00FF00 midpoint in ${space}`);
    }

    // Perceptual OKLCH avoids gray dead-zone between blue and yellow (#3B82F6 -> #FACC15)
    const blueYellowOklch = interpolateGradientColor('#3B82F6', '#FACC15', 0.5, 'oklch');
    assert.ok(rgbToOklch(blueYellowOklch).c > 0.08, 'Expected vibrant #3B82F6->#FACC15 midpoint in oklch');
    const blueYellowSrgb = interpolateGradientColor('#3B82F6', '#FACC15', 0.5, 'srgb');
    assert.ok(rgbToOklch(blueYellowOklch).c > rgbToOklch(blueYellowSrgb).c);

    // CIELAB matches exact Cartesian Lab midpoint and preserves chroma for red->blue
    const redBlueLab = interpolateGradientColor('#FF0000', '#0000FF', 0.5, 'lab');
    assert.ok(rgbToOklch(redBlueLab).c > 0.08, 'Expected vibrant #FF0000->#0000FF midpoint in lab');
    const labBlue = rgbToLab(hexToRgb('#3B82F6'));
    const labYellow = rgbToLab(hexToRgb('#FACC15'));
    assert.deepEqual(
      interpolateGradientColor('#3B82F6', '#FACC15', 0.5, 'lab'),
      labToRgb({
        l: (labBlue.l + labYellow.l) / 2,
        a: (labBlue.a + labYellow.a) / 2,
        b: (labBlue.b + labYellow.b) / 2,
      })
    );

    // Shortest-arc wrap across 0deg: #FF0040 (~10deg/355deg) -> #FF8800 (~48deg) stays warm
    const warmMid = interpolateGradientColor('#FF0040', '#FF8800', 0.5, 'oklch');
    assert.ok(warmMid.r > 200 && warmMid.r > warmMid.g && warmMid.r > warmMid.b);
    const warmHue = rgbToOklch(warmMid).h;
    assert.ok(warmHue < 70 || warmHue > 330, `Expected warm hue without cyan loop, got ${warmHue}`);

    // Achromatic endpoint handling: #FFFFFF -> #3B82F6 stays clean neutral-to-blue
    const whiteBlueMid = interpolateGradientColor('#FFFFFF', '#3B82F6', 0.5, 'oklch');
    assert.ok(whiteBlueMid.b >= whiteBlueMid.r && whiteBlueMid.b >= whiteBlueMid.g);
    assert.ok(whiteBlueMid.b - whiteBlueMid.r >= 20);

    // Edge clamping & sRGB blend
    assert.deepEqual(interpolateGradientColor('#FF0000', '#0000FF', -0.25, 'oklch'), { r: 255, g: 0, b: 0 });
    assert.deepEqual(interpolateGradientColor('#FF0000', '#0000FF', 1.5, 'oklch'), { r: 0, g: 0, b: 255 });
    const srgbMid = interpolateGradientColor('#FF0000', '#0000FF', 0.5, 'srgb');
    assert.deepEqual(srgbMid, { r: 128, g: 0, b: 128 });
  });

  test('sampleGradientStops sorts stops, handles duplicates, and clamps out-of-bounds positions', () => {
    assert.deepEqual(sampleGradientStops([], 0.5), hexToRgb('#8B75C9'));
    assert.deepEqual(sampleGradientStops([{ color: '#16A8D9', position: 40 }], 0.9), hexToRgb('#16A8D9'));

    const unsorted = [
      { color: '#00FF00', position: 80 },
      { color: '#FF0000', position: 20 },
    ];
    assert.deepEqual(sampleGradientStops(unsorted, 0.1, 'oklch'), hexToRgb('#FF0000'));
    assert.deepEqual(sampleGradientStops(unsorted, 0.9, 'oklch'), hexToRgb('#00FF00'));
    assert.deepEqual(
      sampleGradientStops(unsorted, 0.5, 'oklch'),
      interpolateGradientColor('#FF0000', '#00FF00', 0.5, 'oklch')
    );

    const dupes = [
      { color: '#FF0000', position: 0 },
      { color: '#00FF00', position: 50 },
      { color: '#0000FF', position: 50 },
      { color: '#FFFFFF', position: 100 },
    ];
    const atHardStop = sampleGradientStops(dupes, 0.5, 'oklch');
    assert.ok(Number.isInteger(atHardStop.r) && Number.isInteger(atHardStop.g) && Number.isInteger(atHardStop.b));
    const afterHardStop = sampleGradientStops(dupes, 0.75, 'oklch');
    assert.ok(afterHardStop.b > 180);

    const oob = [
      { color: '#FF0000', position: -25 },
      { color: '#00FF00', position: 140 },
    ];
    assert.deepEqual(sampleGradientStops(oob, -0.5, 'oklch'), hexToRgb('#FF0000'));
    assert.deepEqual(sampleGradientStops(oob, 1.5, 'oklch'), hexToRgb('#00FF00'));
  });

  test('gradientExport renderGradientPixelData produces vibrant OKLCH and CIELAB pixel buffers', () => {
    assert.equal(typeof exportGradientToPng, 'function');
    for (const space of ['oklch', 'lab']) {
      const buf = renderGradientPixelData(
        {
          type: 'linear',
          angle: 90,
          space,
          stops: [
            { color: '#FF0000', position: 0 },
            { color: '#00FF00', position: 100 },
          ],
        },
        100,
        20
      );
      assert.equal(buf.length, 100 * 20 * 4);
      const midIdx = (10 * 100 + 50) * 4;
      const midRgb = { r: buf[midIdx], g: buf[midIdx + 1], b: buf[midIdx + 2] };
      assert.equal(buf[midIdx + 3], 255);
      assert.ok(rgbToOklch(midRgb).c > 0.08, `Expected vibrant PNG pixel midpoint in ${space}`);
    }

    const oklchBlueYellow = renderGradientPixelData(
      {
        type: 'linear',
        angle: 90,
        space: 'oklch',
        stops: [
          { color: '#3B82F6', position: 0 },
          { color: '#FACC15', position: 100 },
        ],
      },
      100,
      20
    );
    const byIdx = (10 * 100 + 50) * 4;
    assert.ok(
      rgbToOklch({ r: oklchBlueYellow[byIdx], g: oklchBlueYellow[byIdx + 1], b: oklchBlueYellow[byIdx + 2] }).c > 0.08
    );

    const radialBuf = renderGradientPixelData(
      {
        type: 'radial',
        radialShape: 'circle',
        centerX: 50,
        centerY: 50,
        space: 'oklch',
        stops: [
          { color: '#FF0000', position: 0 },
          { color: '#00FF00', position: 100 },
        ],
      },
      40,
      40
    );
    const centerIdx = (20 * 40 + 20) * 4;
    assert.ok(radialBuf[centerIdx] > 230 && radialBuf[centerIdx + 3] === 255);
    const midRadIdx = (20 * 40 + 34) * 4;
    const midRadRgb = { r: radialBuf[midRadIdx], g: radialBuf[midRadIdx + 1], b: radialBuf[midRadIdx + 2] };
    assert.ok(rgbToOklch(midRadRgb).c > 0.08);
  });

  test('exportHelpers formatW3cTokensJson, formatBatchLibraryCss, and formatBatchLibraryBundle produce valid tokens', () => {
    const w3cRaw = formatW3cTokensJson(['#8B75C9', '#65BFA5'], 'Brand Core!');
    const parsed = JSON.parse(w3cRaw);
    assert.ok(parsed['brand-core']);
    const tokens = Object.values(parsed['brand-core']);
    assert.equal(tokens.length, 2);
    assert.equal(tokens[0].$type, 'color');
    assert.equal(tokens[0].$value, '#8B75C9');
    assert.equal(typeof tokens[0].$description, 'string');
    assert.equal(tokens[1].$value, '#65BFA5');

    const palettes = [
      { name: 'Ocean Vibe', colors: ['#0B0F19', '#16A8D9'] },
      { name: 'Warm Clay', colors: ['#E0AF68'] },
    ];
    const batchCss = formatBatchLibraryCss(palettes);
    assert.ok(batchCss.startsWith(':root {'));
    assert.ok(batchCss.endsWith('}'));
    assert.ok(batchCss.includes('/* Ocean Vibe */'));
    assert.ok(batchCss.includes('--ocean-vibe-1: #0B0F19;'));
    assert.ok(batchCss.includes('--ocean-vibe-2: #16A8D9;'));
    assert.ok(batchCss.includes('--warm-clay-1: #E0AF68;'));

    const bundle = formatBatchLibraryBundle(palettes);
    assert.ok(bundle.includes(':root {') && bundle.includes('--ocean-vibe-1: #0B0F19;'));
    assert.ok(bundle.includes('$ocean-vibe-1: #0B0F19;'));
    assert.ok(bundle.includes('@theme {') && bundle.includes('--color-ocean-vibe-1: #0B0F19;'));
    assert.ok(bundle.includes('"$type": "color"') && bundle.includes('"$value": "#E0AF68"'));
  });

  test('Rule-based color description, palette role mapping, and Palette Grader work accurately', () => {
    const sky = describeColor('#16A8D9');
    assert.equal(sky.family, 'Cyan');
    assert.equal(sky.temperature, 'Cool');

    const rolesFromTwo = assignPaletteRoles(['#0B0F19', '#8B75C9']);
    assert.ok(contrastRatio(rolesFromTwo.text, rolesFromTwo.background) >= 4.5);

    const grade = gradePalette(['#0B0F19', '#181F2E', '#8B75C9', '#E0AF68', '#E5E7EB']);
    assert.ok(grade.bestContrast >= 10);
    assert.ok(grade.score >= 70);
  });

  test('Accessibility grade: good palettes earn A/B, unreadable, duplicate and colorblind-unsafe ones do not', () => {
    const g = (p: string[]) => gradePalette(p);
    // Well-regarded UI palettes: A.
    for (const [name, pal] of [
      ['Prizm original default', ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68']],
      ['Prizm teal default', ['#43D6C5', '#2FAFA3', '#0D3B3D', '#071F22', '#E8FFFB']],
      ['Nord', ['#2E3440', '#3B4252', '#88C0D0', '#81A1C1', '#ECEFF4']],
      ['Dracula', ['#282A36', '#44475A', '#F8F8F2', '#BD93F9', '#FF79C6']],
      ['Black & white', ['#000000', '#FFFFFF']],
    ] as [string, string[]][]) {
      assert.equal(g(pal).grade, 'A', `${name} should be an A (got ${g(pal).score})`);
    }
    // Harmonious palettes with an AA pair but no extreme anchor: at least a B (were D/F before).
    for (const [name, pal] of [
      ['Coolors classic', ['#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51']],
      ['GitHub light (white + off-white surface)', ['#FFFFFF', '#F6F8FA', '#24292F', '#0969DA', '#1A7F37']],
    ] as [string, string[]][]) {
      assert.ok(['A', 'B'].includes(g(pal).grade), `${name} should be A or B (got ${g(pal).grade} ${g(pal).score})`);
    }
    // No colorful color carries a readable label, so the required "label on primary" pair fails AA:
    // the grade holds at C and the advice says which pair.
    for (const [name, pal] of [
      ['Coolors ocean', ['#05668D', '#028090', '#00A896', '#02C39A', '#F0F3BD']],
      ['Coolors forest', ['#DAD7CD', '#A3B18A', '#588157', '#3A5A40', '#344E41']],
    ] as [string, string[]][]) {
      assert.equal(g(pal).grade, 'C', `${name} is held at C (got ${g(pal).grade} ${g(pal).score})`);
      assert.ok(g(pal).advice.some((a) => a.startsWith('Label on primary')), `${name} names the failing pair`);
    }
    // No readable pair at all: still F.
    assert.equal(g(['#F94144', '#F3722C', '#F8961E', '#F9C74F', '#90BE6D']).grade, 'F', 'sunset has no readable pair');
    assert.equal(g(['#CDB4DB', '#FFC8DD', '#FFAFCC', '#BDE0FE', '#A2D2FF']).grade, 'F', 'pastels have no readable pair');
    assert.equal(g(['#777777', '#888888', '#999999']).grade, 'F', 'muddy greys');
    // Near-identical colors cap at D, even with perfect contrast elsewhere.
    const dupes = g(['#3366CC', '#3468CB', '#3366CF', '#FFFFFF']);
    assert.ok(dupes.score <= 57, `near-duplicates capped (got ${dupes.score})`);
    assert.ok(dupes.advice.some((a) => a.includes('almost identical')));
    // Red error + green success that collapse for colorblind users cap at C, and say why.
    const redGreen = g(['#FFFFFF', '#111111', '#D32F2F', '#388E3C']);
    assert.ok(redGreen.score <= 73, `CVD collapse capped (got ${redGreen.score})`);
    assert.ok(redGreen.advice.some((a) => a.includes('#D32F2F') && a.includes('#388E3C') && /red-green/.test(a)));
    // Stats.
    const nord = g(['#2E3440', '#3B4252', '#88C0D0', '#81A1C1', '#ECEFF4']);
    assert.equal(nord.colorCount, 5);
    assert.ok(nord.readableCount >= 4);
    assert.ok(nord.cvdDistinctScore >= 90);
    // Black and white reads perfectly but is a small general palette with no primary: an A, not 100.
    assert.equal(g(['#000000', '#FFFFFF']).grade, 'A');
    assert.ok(g(['#000000', '#FFFFFF']).score < 100);
  });
}
