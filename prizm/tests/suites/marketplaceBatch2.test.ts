import { MARKETPLACE_ITEMS_BATCH_2 } from '../../src/worker/portalCatalogBatch2.ts';
import { buildProjectFile } from '../../src/utils/prizmProject.ts';

// Loads a module from an item's catalog source, exactly as a buyer gets it.
async function load(id: string, file?: string): Promise<any> {
  const item = MARKETPLACE_ITEMS_BATCH_2.find((i) => i.id === id);
  if (!item) throw new Error('missing item ' + id);
  const name = file || Object.keys(item.files).find((n) => n.startsWith('src/') && n.endsWith('.js'));
  if (!name) throw new Error('no module in ' + id);
  const url = URL.createObjectURL(new Blob([item.files[name]], { type: 'text/javascript' }));
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const inflateZlib = async (bytes: Uint8Array) =>
  new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

// A real image encoded by the browser: left 3/4 one color, right 1/4 another.
async function canvasImage(type: string, w = 40, h = 20): Promise<Uint8Array> {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  ctx.fillStyle = '#8b75c9';
  ctx.fillRect(0, 0, w * 0.75, h);
  ctx.fillStyle = '#e89378';
  ctx.fillRect(w * 0.75, 0, w * 0.25, h);
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b as Blob), type, 0.95));
  return new Uint8Array(await blob.arrayBuffer());
}

// Inserts an EXIF block (Make, Orientation 6, a GPS pointer) right after a JPEG's start marker.
function withExif(jpeg: Uint8Array): Uint8Array {
  const tiff = new Uint8Array(64);
  const v = new DataView(tiff.buffer);
  tiff.set([0x49, 0x49, 0x2a, 0x00]);
  v.setUint32(4, 8, true);
  v.setUint16(8, 3, true);
  const entry = (i: number, tag: number, type: number, count: number, value: number) => {
    const at = 10 + i * 12;
    v.setUint16(at, tag, true);
    v.setUint16(at + 2, type, true);
    v.setUint32(at + 4, count, true);
    v.setUint32(at + 8, value, true);
  };
  entry(0, 0x010f, 2, 6, 50); // Make -> offset 50
  entry(1, 0x0112, 3, 1, 6); // Orientation 6 (stored inline)
  entry(2, 0x8825, 4, 1, 0); // GPS pointer
  tiff.set(new TextEncoder().encode('Prizm\0'), 50);
  const body = new Uint8Array(6 + tiff.length);
  body.set(new TextEncoder().encode('Exif\0\0'));
  body.set(tiff, 6);
  const seg = new Uint8Array(4 + body.length);
  seg.set([0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255]);
  seg.set(body, 4);
  const out = new Uint8Array(jpeg.length + seg.length);
  out.set(jpeg.subarray(0, 2));
  out.set(seg, 2);
  out.set(jpeg.subarray(2), 2 + seg.length);
  return out;
}

const near = (assert: any, a: number, b: number, tol: number, msg: string) => assert.ok(Math.abs(a - b) <= tol, `${msg}: expected ${b}, got ${a}`);

export function register(test: any, assert: any): void {
  test('Batch 2: 3 Snippets and 13 CLI Tools, each with a package, README and real code', () => {
    assert.equal(MARKETPLACE_ITEMS_BATCH_2.length, 16);
    assert.equal(MARKETPLACE_ITEMS_BATCH_2.filter((i) => i.category === 'cli').length, 13);
    for (const item of MARKETPLACE_ITEMS_BATCH_2) {
      const pkg = JSON.parse(item.files['package.json']);
      assert.equal(pkg.type, 'module', item.id);
      assert.ok(item.files['README.md'].length > 300, `${item.id} README`);
      if (item.category === 'cli') {
        const bin = Object.values(pkg.bin as Record<string, string>)[0].replace('./', '');
        assert.ok(item.files[bin].startsWith('#!/usr/bin/env node'), `${item.id} bin has a shebang`);
        assert.ok(item.installCommand, `${item.id} install command`);
      }
    }
  });

  test('SVG optimizer: strips editor data, keeps referenced ids and titles, rounds numbers', async () => {
    const { optimizeSvg } = await load('svg-optimization-utility');
    const src = `<?xml version="1.0"?>\n<!-- made in an editor -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="x" version="1.1" viewBox="0 0 24.0000001 24" inkscape:version="1">\n  <title>Logo</title>\n  <metadata>junk</metadata>\n  <defs><linearGradient id="g"><stop offset="0.123456"/></linearGradient></defs>\n  <g id="unused"></g>\n  <path id="p" fill="url(#g)" d="M1.123456 2.987654L3 4z"/>\n</svg>`;
    const res = optimizeSvg(src);
    assert.ok(!/inkscape|metadata|<\?xml|<!--|version=/.test(res.svg), res.svg);
    assert.ok(res.svg.includes('id="g"'), 'referenced id kept');
    assert.ok(!res.svg.includes('id="p"') && !res.svg.includes('id="unused"'), 'unused ids gone');
    assert.ok(res.svg.includes('<title>Logo</title>'), 'title kept by default');
    assert.ok(res.svg.includes('d="M1.123 2.988L3 4z"') && res.svg.includes('viewBox="0 0 24 24"'));
    assert.ok(res.after < res.before && res.savedPercent > 30);
    assert.ok(!optimizeSvg(src, { removeTitle: true }).svg.includes('<title>'));
  });

  test('Image metadata: real PNG and JPEG from the browser, plus EXIF orientation and GPS', async () => {
    const { getImageMetadata, formatBytes } = await load('image-metadata-extractor');
    const png = getImageMetadata(await canvasImage('image/png'));
    assert.equal(png.mime, 'image/png');
    assert.deepEqual([png.width, png.height, png.hasAlpha], [40, 20, true]);
    const jpeg = getImageMetadata(withExif(await canvasImage('image/jpeg')));
    assert.equal(jpeg.mime, 'image/jpeg');
    assert.deepEqual([jpeg.width, jpeg.height], [40, 20]);
    assert.equal(jpeg.exif.make, 'Prizm');
    assert.equal(jpeg.exif.orientation, 6);
    assert.equal(jpeg.exif.hasGps, true);
    assert.deepEqual([jpeg.displayWidth, jpeg.displayHeight], [20, 40], 'orientation 6 swaps the display size');
    const gif = getImageMetadata(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 7, 0, 9, 0, 0, 0, 0]));
    assert.deepEqual([gif.mime, gif.width, gif.height], ['image/gif', 7, 9]);
    const svg = getImageMetadata(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 60"></svg>'));
    assert.deepEqual([svg.width, svg.height], [120, 60]);
    assert.equal(getImageMetadata(new Uint8Array([1, 2, 3, 4, 5, 6])), null);
    assert.equal(formatBytes(2483120), '2.4 MB');
  });

  test('Animation presets: transform and opacity only, reduced motion respected, CSS has a fallback', async () => {
    const { PRESETS, animate } = await load('css-animation-presets', 'src/animate.js');
    for (const [name, p] of Object.entries(PRESETS) as any) {
      for (const frame of p.keyframes) for (const key of Object.keys(frame)) assert.ok(['opacity', 'transform', 'offset'].includes(key), `${name} animates ${key}`);
    }
    const el = document.createElement('div');
    document.body.append(el);
    const anim = animate(el, 'slideUp', { reducedMotion: false });
    assert.ok(anim && typeof anim.cancel === 'function');
    anim.cancel();
    assert.equal(animate(el, 'shake', { reducedMotion: true }), null, 'pure motion is skipped');
    const calm = animate(el, 'slideUp', { reducedMotion: true });
    assert.ok(calm.effect.getKeyframes().every((k: any) => !k.transform || k.transform === 'none'));
    calm.cancel();
    el.remove();
    const css = (MARKETPLACE_ITEMS_BATCH_2.find((i) => i.id === 'css-animation-presets') as any).files['src/animations.css'];
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
    assert.ok(!/transition:\s*all/.test(css));
  });

  test('Prizm Init: valid starters for every framework, names checked', async () => {
    const { createStarter, FRAMEWORKS } = await load('prizm-init-cli');
    for (const framework of FRAMEWORKS) {
      for (const typescript of [true, false]) {
        const files = createStarter('demo-app', { framework, typescript, styling: 'tailwind', structure: 'feature' });
        const pkg = JSON.parse(files['package.json']);
        assert.equal(pkg.devDependencies.vite.startsWith('^8'), true);
        assert.ok(files['index.html'].includes('id="root"'));
        assert.ok(Object.keys(files).some((f) => f.startsWith('src/features/greeting/')), `${framework} feature folder`);
        assert.ok(files[`vite.config.${typescript ? 'ts' : 'js'}`].includes('tailwindcss()'));
        if (typescript) JSON.parse(files['tsconfig.json']);
      }
    }
    let threw = false;
    try {
      createStarter('My App');
    } catch {
      threw = true;
    }
    assert.ok(threw, 'invalid npm names are refused');
  });

  test('Theme generator: every text pair passes WCAG in light, dark and custom themes', async () => {
    const { generateThemes, formatThemes, contrastRatio, ROLES } = await load('theme-generator-cli');
    for (const primary of ['#8b75c9', '#ffd400', '#0a0a0a', '#00ff00']) {
      const themes = generateThemes({ primary }, { custom: { brand: { primary: '#e5484d' } } });
      assert.ok(themes.report.filter((r: any) => r.theme !== 'brand').every((r: any) => r.pass), `${primary}: ${JSON.stringify(themes.report.filter((r: any) => !r.pass))}`);
      for (const t of [themes.light, themes.dark]) {
        assert.deepEqual(Object.keys(t).sort(), [...ROLES].sort());
        assert.ok(contrastRatio(t.text, t.background) >= 7);
      }
    }
    const css = formatThemes(generateThemes({ primary: '#8b75c9' }));
    assert.ok(css.includes('--color-on-primary') && css.includes('[data-theme="dark"]') && css.includes('prefers-color-scheme: dark'));
    JSON.parse(formatThemes(generateThemes({ primary: '#8b75c9' }), 'json'));
  });

  test('Palette extractor: decodes a browser-made PNG and finds its two colors and shares', async () => {
    const { decodePng, extractPalette, formatPalette } = await load('palette-extractor-cli');
    const img = await decodePng(await canvasImage('image/png'), inflateZlib);
    assert.deepEqual([img.width, img.height, img.data.length], [40, 20, 40 * 20 * 4]);
    const colors = extractPalette(img, { count: 4 });
    assert.equal(colors.length, 2, 'only two distinct colors exist');
    assert.equal(colors[0].hex, '#8b75c9');
    assert.equal(colors[0].share, 75);
    assert.equal(colors[1].hex, '#e89378');
    assert.ok(formatPalette(colors, 'gpl').startsWith('GIMP Palette'));
    assert.deepEqual(extractPalette(img, { count: 4 }), colors, 'same input, same palette');
  });

  test('Token validator: catches bad values, broken, circular and mistyped aliases, and naming', async () => {
    const { validateTokens, validateTokenText } = await load('design-token-validator-cli');
    const doc = {
      color: { $type: 'color', brand: { $value: '#8b75c9' }, link: { $value: '{color.brand}' }, bad: { $value: 'blue-ish' }, a: { $value: '{color.b}' }, b: { $value: '{color.a}' }, gone: { $value: '{color.nope}' } },
      space: { $type: 'dimension', sm: { $value: '4px' }, md: { $value: { value: 8, unit: 'px' } }, wrong: { $value: '{color.brand}' } },
      ease: { $type: 'cubicBezier', out: { $value: [0.2, 1, 0.3, 1] }, bad: { $value: [2, 0, 0, 1] } },
      Spacing: { $type: 'number', x: { $value: 1 } },
    };
    const codes = validateTokens(doc, { naming: 'kebab' }).errors.map((e: any) => `${e.path}:${e.code}`).sort();
    assert.deepEqual(codes, ['Spacing:naming', 'color.a:circular-alias', 'color.b:circular-alias', 'color.bad:invalid-value', 'color.gone:broken-alias', 'ease.bad:invalid-value', 'space.wrong:alias-type-mismatch'].sort());
    assert.equal(validateTokens({ color: { $type: 'color', ok: { $value: '#fff' } } }).valid, true);
    assert.equal(validateTokenText('{ nope').errors[0].code, 'invalid-json');
  });

  test('CSS analyzer: duplicates, overrides, fallbacks, specificity, unused properties and classes', async () => {
    const { analyzeCss, specificity } = await load('css-analyzer-cli');
    assert.deepEqual(specificity('#a .b:hover > p::before'), [1, 2, 2]);
    assert.deepEqual(specificity(':where(.x) .y'), [0, 1, 0]);
    assert.deepEqual(specificity(':is(#a, .b) p'), [1, 0, 1]);
    const css = `:root { --used: 1px; --unused: 2px; }
.btn { padding: var(--used); padding: 8px; color: red; color: red; }
.btn { margin: 0; }
.ok { display: -webkit-box; display: flex; width: 100px; width: calc(100% - 2px); }
@media (min-width: 600px) { .btn { margin: 1px; } }
.empty {}
#main .nav ul li a.link:hover { color: blue; }
a[href="x;y"] { content: "a;b{"; }`;
    const res = analyzeCss(css, { markup: '<div class="btn ok"></div><a class="link"></a>' });
    const kinds = res.issues.map((i: any) => i.type);
    assert.ok(kinds.includes('duplicate-declaration') && kinds.includes('overridden-declaration') && kinds.includes('duplicate-selector'));
    assert.ok(!res.issues.some((i: any) => i.selector === '.ok' && i.type === 'overridden-declaration'), 'fallbacks are not flagged');
    assert.equal(res.issues.filter((i: any) => i.type === 'duplicate-selector').length, 1, '@media copy is a different context');
    assert.ok(res.issues.some((i: any) => i.type === 'unused-custom-property' && i.message.includes('--unused')));
    assert.ok(res.issues.some((i: any) => i.type === 'long-selector'));
    assert.ok(res.issues.some((i: any) => i.type === 'unused-selector' && i.selector === '.empty'));
    assert.equal(res.stats.rules, 8);
  });

  test('Token diff: added, removed, changed and renamed, with inherited types', async () => {
    const { diffTokens, formatDiff } = await load('design-token-diff-cli');
    const before = { color: { $type: 'color', brand: { $value: '#8b75c9' }, old: { $value: '#111111' }, gone: { $value: '#222222' }, same: { $value: '#000000' } } };
    const after = { color: { $type: 'color', brand: { $value: '#7761b3' }, 'new-name': { $value: '#111111' }, added: { $value: '#333333' }, same: { $value: '#000000' } } };
    const d = diffTokens(before, after);
    assert.deepEqual(d.added.map((x: any) => x.path), ['color.added']);
    assert.deepEqual(d.removed.map((x: any) => x.path), ['color.gone']);
    assert.deepEqual(d.changed.map((x: any) => [x.path, x.before, x.after]), [['color.brand', '#8b75c9', '#7761b3']]);
    assert.deepEqual(d.renamed, [{ from: 'color.old', to: 'color.new-name', value: '#111111' }]);
    assert.equal(d.unchanged, 1);
    assert.ok(formatDiff(d, 'markdown').includes('### Renamed (1)'));
    assert.equal(diffTokens({ a: { b: 1 } }, { a: { b: 2 } }).changed.length, 1, 'plain JSON works too');
  });

  test('Prizm Export: reads a file saved by the desktop app and writes every format', async () => {
    const { readPrizm, exportProject, FORMATS } = await load('prizm-export-cli');
    const bytes = buildProjectFile({ activeColor: '#8B75C9', palette: ['#8b75c9', '#e89378', '#65bfa5'], paletteNames: ['Orchid', 'Coral & Co', 'Orchid'] });
    const { project } = readPrizm(bytes);
    assert.equal(project.activeColor, '#8b75c9');
    const css = exportProject(project, 'css');
    assert.ok(css.includes('--prizm-orchid: #8b75c9;') && css.includes('--prizm-coral-co: #e89378;') && css.includes('--prizm-orchid-2: #65bfa5;'));
    const tokens = JSON.parse(exportProject(project, 'json'));
    assert.equal(tokens.prizm['coral-co'].$value, '#e89378');
    assert.ok(exportProject(project, 'svg').includes('Coral &amp; Co'), 'SVG text is escaped');
    assert.ok(exportProject(project, 'gpl').includes('139 117 201'));
    for (const f of Object.keys(FORMATS)) assert.ok(exportProject(project, f).length > 20, f);
    let threw = false;
    try {
      readPrizm(new TextEncoder().encode('not a zip at all, sorry'));
    } catch {
      threw = true;
    }
    assert.ok(threw);
  });

  test('Dependency audit: lockfile parsing, version gaps, and a full run against a stubbed registry and OSV', async () => {
    const { readLockfile, versionGap, auditDependencies, failsAt, formatReport } = await load('dependency-audit-cli');
    assert.equal(versionGap('1.2.0', '2.0.0'), 'major');
    assert.equal(versionGap('1.2.0', '1.3.0'), 'minor');
    assert.equal(versionGap('1.2.0', '1.2.1'), 'patch');
    assert.equal(versionGap('1.2.0', '1.2.0'), null);
    assert.equal(versionGap('2.0.0', '1.9.9'), null);
    const pkg = { dependencies: { minimist: '^1.2.0' }, devDependencies: { leftpad: '1.0.0' } };
    const lock = { lockfileVersion: 3, packages: { '': {}, 'node_modules/minimist': { version: '1.2.0' }, 'node_modules/leftpad': { version: '1.0.0', dev: true }, 'node_modules/a/node_modules/minimist': { version: '0.0.8' } } };
    assert.equal(readLockfile(lock, pkg).length, 3);
    const calls: string[] = [];
    const fake = async (url: string, init?: any) => {
      calls.push(url);
      const json = (body: any) => ({ ok: true, status: 200, json: async () => body });
      if (url.endsWith('/minimist/latest')) return json({ version: '1.2.8' });
      if (url.endsWith('/leftpad/latest')) return json({ version: '1.0.0' });
      if (url.endsWith('querybatch')) {
        const queries = JSON.parse(init.body).queries;
        return json({ results: queries.map((q: any) => (q.package.name === 'minimist' && q.version === '1.2.0' ? { vulns: [{ id: 'GHSA-test' }] } : {})) });
      }
      if (url.endsWith('/vulns/GHSA-test')) return json({ summary: 'Prototype Pollution', database_specific: { severity: 'CRITICAL' }, affected: [{ package: { name: 'minimist' }, ranges: [{ events: [{ introduced: '0' }, { fixed: '0.2.1' }] }, { events: [{ introduced: '1.0.0' }, { fixed: '1.2.6' }] }] }] });
      return { ok: false, status: 404, json: async () => ({}) };
    };
    const report = await auditDependencies(pkg, lock, { fetch: fake });
    assert.deepEqual(report.outdated.map((o: any) => [o.name, o.gap]), [['minimist', 'patch']]);
    assert.equal(report.vulnerabilities.length, 1);
    assert.deepEqual([report.vulnerabilities[0].severity, report.vulnerabilities[0].fixedIn], ['critical', '1.2.6']);
    assert.equal(failsAt(report, 'high'), true);
    assert.ok(formatReport(report).includes('fixed in 1.2.6'));
    assert.ok(calls.every((u) => u.startsWith('https://registry.npmjs.org/') || u.startsWith('https://api.osv.dev/')), 'only the two documented services');
  });

  test('Image converter: resize specs, target sizes and output plans', async () => {
    const { parseResize, targetSize, planConversions } = await load('image-batch-converter-cli');
    assert.deepEqual(parseResize('800x'), { width: 800 });
    assert.deepEqual(parseResize('x600'), { height: 600 });
    assert.deepEqual(parseResize('50%'), { scale: 0.5 });
    assert.deepEqual(targetSize(4000, 3000, parseResize('800x600')), { width: 800, height: 600 });
    assert.deepEqual(targetSize(400, 300, parseResize('800x')), { width: 400, height: 300 }, 'never enlarges by default');
    assert.deepEqual(targetSize(400, 300, parseResize('800x'), { enlarge: true }), { width: 800, height: 600 });
    assert.deepEqual(targetSize(1000, 500, parseResize('50%')), { width: 500, height: 250 });
    const jobs = planConversions(['a.png', 'sub\\b.JPG', 'notes.txt'], { to: 'avif', suffix: '-800', outDir: 'out' });
    assert.deepEqual(jobs.map((j: any) => j.output), ['out/a-800.avif', 'out/sub/b-800.avif']);
    assert.equal(jobs[0].quality, 55);
    assert.equal(jobs[0].stripMetadata, true, 'metadata (GPS) is stripped by default');
    let clash = '';
    try {
      planConversions(['a.png', 'sub/a.png'], { flatten: true });
    } catch (err: any) {
      clash = err.message;
    }
    assert.ok(clash.includes('would both write'));
  });

  test('CSS compatibility: prefixes, fallbacks and removals follow the targets', async () => {
    const { transformCss, parseTargets } = await load('css-prefix-compatibility-cli');
    assert.deepEqual(parseTargets('chrome 100, edge 90, safari 15.4, ios_saf 14'), { chrome: 90, firefox: null, safari: 14 });
    const css = '.a { user-select: none; -moz-user-select: none; color: oklch(62.8% 0.2577 29.23); inset: 0 1px; min-height: 100dvh; }\n.b:has(img) { position: sticky; }';
    const old = transformCss(css, { targets: 'chrome 100, safari 12, firefox 115' });
    assert.ok(old.css.includes('-webkit-user-select: none; user-select: none'));
    assert.ok(!old.css.includes('-moz-user-select'), 'firefox 115 no longer needs -moz-');
    assert.ok(old.css.includes('color: #ff0000; color: oklch('));
    assert.ok(old.css.includes('top: 0; right: 1px; bottom: 0; left: 1px; inset: 0 1px'));
    assert.ok(old.css.includes('min-height: 100vh; min-height: 100dvh'));
    assert.ok(old.css.includes('position: -webkit-sticky; position: sticky'));
    assert.ok(old.warnings.some((w: string) => w.includes(':has()')));
    const fresh = transformCss(css, { targets: 'chrome 125, safari 18, firefox 125' });
    assert.ok(!fresh.css.includes('#ff0000') && !fresh.css.includes('100vh') && fresh.warnings.length === 0);
    assert.ok(fresh.css.includes('-webkit-user-select'), 'Safari still needs it');
  });

  test('Component generator: every framework, safe names, CSS modules only for React', async () => {
    const { generateComponent, FRAMEWORKS } = await load('component-generator-cli');
    const react = generateComponent('user card', { test: true });
    assert.deepEqual(Object.keys(react).sort(), ['UserCard/UserCard.css', 'UserCard/UserCard.test.tsx', 'UserCard/UserCard.tsx', 'UserCard/index.ts']);
    assert.ok(react['UserCard/UserCard.tsx'].includes('export function UserCard({ children }: UserCardProps)'));
    for (const framework of FRAMEWORKS) {
      const files = generateComponent('price-tag', { framework, typescript: false, test: true });
      assert.ok(Object.keys(files).length >= 2, framework);
    }
    assert.ok(Object.keys(generateComponent('color chip', { framework: 'web-component' })).includes('color-chip/color-chip.ts'));
    for (const bad of [() => generateComponent('chip', { framework: 'web-component' }), () => generateComponent('x', { framework: 'vue', style: 'module' }), () => generateComponent('!!!')]) {
      let threw = false;
      try {
        bad();
      } catch {
        threw = true;
      }
      assert.ok(threw);
    }
  });

  test('Accessibility audit: finds planted problems without false alarms', async () => {
    const { auditHtml, contrast } = await load('accessibility-audit-cli');
    const page = `<!doctype html><html><head><meta name="viewport" content="width=device-width, user-scalable=no"><title>Shop</title></head><body>
<img src="a.png"><img src="b.png" alt="">
<button><svg aria-hidden="true"></svg></button><button aria-label="Close">x</button>
<a href="/x">click here</a><a href="/y"><img src="logo.png" alt="Home"></a>
<label>Email <input type="email"></label><input type="text" placeholder="Search"><label for="n">Name</label><input id="n">
<h1>Title</h1><h3>Skipped</h3>
<div role="buton" aria-lable="x" tabindex="3">bad</div>
<p style="color:#777777; background-color:#ffffff">grey</p><p style="color:#595959; background:#fff">fine</p>
<div id="n"></div><script>if (a < b) document.write('<img src=x>')</script></body></html>`;
    const rules = auditHtml(page).issues.map((i: any) => i.rule).sort();
    assert.deepEqual(rules, ['aria-attr', 'aria-role', 'button-name', 'color-contrast', 'duplicate-id', 'form-label', 'heading-order', 'html-lang', 'img-alt', 'landmark-main', 'link-purpose', 'meta-viewport', 'tabindex'].sort());
    const clean = '<!doctype html><html lang="en"><head><title>Ok</title></head><body><main><h1>Hi</h1><img src="a" alt="A"><label for="q">Search</label><input id="q"></main></body></html>';
    assert.deepEqual(auditHtml(clean).issues, []);
    near(assert, contrast([119, 119, 119], [255, 255, 255]), 4.478, 0.001, 'contrast');
    assert.deepEqual(auditHtml('<button></button>', { fragment: true }).issues.map((i: any) => i.rule), ['button-name']);
  });
}
