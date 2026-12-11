import { SNIPPET_ITEMS_BATCH_1 } from '../../src/worker/portalCatalogSnippets.ts';

// Loads one item's module from its catalog source, exactly as a buyer gets it (minus the licence stamp).
async function load(id: string): Promise<any> {
  const item = SNIPPET_ITEMS_BATCH_1.find((i) => i.id === id);
  if (!item) throw new Error('missing item ' + id);
  const file = Object.keys(item.files).find((n) => n.startsWith('src/') && n.endsWith('.js'));
  if (!file) throw new Error('no module in ' + id);
  const url = URL.createObjectURL(new Blob([item.files[file]], { type: 'text/javascript' }));
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const near = (assert: any, actual: number, expected: number, tol: number, msg: string) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: expected ${expected}, got ${actual}`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function register(test: any, assert: any): void {
  test('Snippets batch 1: ten items, each with a package, a README and one module', () => {
    assert.equal(SNIPPET_ITEMS_BATCH_1.length, 10);
    for (const item of SNIPPET_ITEMS_BATCH_1) {
      assert.deepEqual(Object.keys(item.files).length, 3, item.id);
      assert.ok(item.files['README.md'].length > 200, `${item.id} README`);
      assert.equal(JSON.parse(item.files['package.json']).type, 'module');
    }
  });

  test('Color conversion: reference values and round trips through all eight spaces', async () => {
    const cc = await load('universal-color-conversion-functions');
    const ok = cc.convert('#ff0000', 'hex', 'oklch');
    near(assert, ok.L, 0.628, 0.001, 'oklch L');
    near(assert, ok.C, 0.2577, 0.001, 'oklch C');
    near(assert, ok.H, 29.23, 0.05, 'oklch H');
    const lab = cc.convert('#ff0000', 'hex', 'lab');
    near(assert, lab.L, 53.24, 0.02, 'lab L');
    near(assert, lab.a, 80.09, 0.05, 'lab a');
    near(assert, lab.b, 67.2, 0.05, 'lab b');
    for (const hex of ['#8b75c9', '#000000', '#ffffff', '#00ff00', '#123456', '#fedcba']) {
      for (const space of cc.COLOR_SPACES) {
        assert.equal(cc.convert(cc.convert(hex, 'hex', space), space, 'hex'), hex, `${hex} via ${space}`);
      }
    }
    assert.equal(cc.convert({ h: -150, s: 80, l: 50 }, 'hsl', 'hex'), cc.convert({ h: 210, s: 80, l: 50 }, 'hsl', 'hex'), 'negative hues wrap');
    assert.equal(cc.parseHex('#abc').r, 0xaa);
    assert.equal(cc.inGamut(cc.convert({ L: 0.7, C: 0.4, H: 150 }, 'oklch', 'rgb')), false);
  });

  test('Color difference: CIEDE2000 matches the Sharma test pairs; CIE76 and CIE94 behave', async () => {
    const cd = await load('color-difference-calculator');
    near(assert, cd.deltaE2000({ L: 50, a: 2.6772, b: -79.7751 }, { L: 50, a: 0, b: -82.7485 }), 2.0425, 0.0001, 'pair 1');
    near(assert, cd.deltaE2000({ L: 50, a: 0, b: 0 }, { L: 50, a: -1, b: 2 }), 2.3669, 0.0001, 'pair 7');
    near(assert, cd.deltaE2000({ L: 50, a: 2.5, b: 0 }, { L: 73, a: 25, b: -18 }), 27.1492, 0.0001, 'pair 17');
    near(assert, cd.deltaE2000({ L: 2.0776, a: 0.0795, b: -1.135 }, { L: 0.9033, a: -0.0636, b: -0.5514 }), 0.9082, 0.0001, 'pair 34');
    assert.equal(cd.deltaE76('#8b75c9', '#8b75c9'), 0);
    assert.ok(cd.deltaE94('#ff0000', '#00ff00') > cd.deltaE94('#ff0000', '#ee0000'));
    assert.ok(cd.deltaE94('#ff0000', '#ee0000', { textiles: true }) !== cd.deltaE94('#ff0000', '#ee0000'));
    assert.equal(cd.colorDifference('#000', '#fff', '76'), cd.deltaE76('#000000', '#ffffff'));
    assert.equal(cd.describeDifference(0.5), 'not perceptible');
  });

  test('Palette generation: harmonies keep the seed, stay in gamut, and custom rules work', async () => {
    const pg = await load('palette-generation-algorithm');
    const tri = pg.generatePalette('#8b75c9', 'triadic');
    assert.equal(tri.length, 3);
    assert.equal(tri[0], '#8b75c9', 'the seed comes back unchanged');
    for (const name of Object.keys(pg.SCHEMES)) {
      const pal = pg.generatePalette('#00ff00', name);
      assert.equal(pal.length, pg.SCHEMES[name].length);
      for (const hex of pal) assert.match(hex, /^#[0-9a-f]{6}$/);
    }
    assert.equal(pg.generatePalette('#8b75c9', [0, 45, 90]).length, 3);
    assert.equal(pg.generatePalette('#8b75c9', 'analogous', { spread: 20 }).length, 3);
    const mono = pg.monochromatic('#8b75c9', 5);
    assert.equal(mono.length, 5);
    assert.notEqual(mono[0], mono[4]);
    assert.equal(pg.customPalette('#8b75c9', [{ hue: 0 }, { hue: 180, lightness: 0.85 }]).length, 2);
  });

  test('WCAG contrast: ratios, levels, ranking and the nearest passing color', async () => {
    const wc = await load('wcag-contrast-calculation-utility');
    near(assert, wc.contrastRatio('#000000', '#ffffff'), 21, 1e-9, 'black on white');
    near(assert, wc.contrastRatio('#777777', '#ffffff'), 4.478, 0.001, '#777 on white');
    const ev = wc.evaluateContrast('#777777', '#ffffff');
    assert.equal(ev.normal.AA, false);
    assert.equal(ev.large.AA, true);
    assert.equal(ev.label, '4.47:1', 'label rounds down');
    assert.equal(wc.wcagLevel('#31394d', '#f6f7f9'), 'AAA');
    assert.deepEqual(wc.accessibleForegrounds('#ffffff', ['#999999', '#555555']).map((c: any) => c.color), ['#555555']);
    const fixed = wc.adjustForContrast('#999999', '#ffffff');
    assert.ok(wc.contrastRatio(fixed, '#ffffff') >= 4.5);
    assert.equal(wc.bestTextColor('#111111'), '#ffffff');
  });

  test('CSS token parser: tricky values, nested blocks, references and objects', async () => {
    const tp = await load('css-token-parser');
    const css = `/* note */ :root { --color-primary: #8b75c9; --color-primary-500: var(--color-primary); --font: "a;b{", sans-serif; --img: url(data:image/png;base64,AA==); --gap: var(--missing, 4px); }
@media (prefers-color-scheme: dark) { :root { --color-primary: #ffffff; } }
.card { --radius: 8px; color: red; }`;
    const tokens = tp.parseCustomProperties(css);
    assert.equal(tokens.length, 7);
    assert.equal(tokens.find((t: any) => t.name === '--font').value, '"a;b{", sans-serif');
    assert.equal(tokens.find((t: any) => t.name === '--img').value, 'url(data:image/png;base64,AA==)');
    assert.deepEqual(tokens[5].within, ['@media (prefers-color-scheme: dark)']);
    const resolved = tp.resolveReferences(tokens);
    assert.equal(resolved.find((t: any) => t.name === '--color-primary-500').value, '#8b75c9', 'top-level value wins');
    assert.equal(resolved.find((t: any) => t.name === '--gap').value, '4px', 'fallback used');
    const obj = JSON.parse(tp.toJson(css, { selector: ':root' }));
    assert.deepEqual(obj.color.primary, { DEFAULT: '#8b75c9', 500: '#8b75c9' });
    assert.equal(obj.radius, undefined, 'other selectors left out');
    assert.equal(tp.toObject(tokens, { includeNested: true }).color.primary.DEFAULT, '#ffffff');
    assert.deepEqual(Object.keys(tp.groupTokens(tokens)).sort(), ['color', 'font', 'gap', 'img', 'radius']);
  });

  test('Breakpoints: queries, current breakpoint by width, and live checks', async () => {
    const bp = (await load('responsive-breakpoint-manager')).createBreakpoints();
    assert.equal(bp.up('md'), '(min-width: 768px)');
    assert.equal(bp.down('md'), '(max-width: 767.98px)');
    assert.equal(bp.only('md'), '(min-width: 768px) and (max-width: 1023.98px)');
    assert.equal(bp.only('2xl'), '(min-width: 1536px)');
    assert.equal(bp.current(800), 'md');
    assert.equal(bp.current(100), null);
    assert.equal(typeof bp.isUp('sm'), 'boolean');
    const stop = bp.subscribe(() => {});
    assert.equal(typeof stop, 'function');
    stop();
    const custom = (await load('responsive-breakpoint-manager')).createBreakpoints({ desktop: 1100, phone: 0, tablet: 700 });
    assert.deepEqual(Object.keys(custom.points), ['phone', 'tablet', 'desktop'], 'sorted by width');
  });

  test('Clipboard: reports support and always answers with ok and a method', async () => {
    const cb = await load('clipboard-management-utility');
    const support = cb.clipboardSupport();
    assert.equal(typeof support.text, 'boolean');
    const res = await cb.copyText('hello');
    assert.equal(typeof res.ok, 'boolean');
    assert.ok(['async', 'legacy', 'none'].includes(res.method));
    const img = await cb.copyImage(new Blob(['x'], { type: 'text/plain' }));
    assert.equal(img.ok, false, 'non-PNG images are refused');
  });

  test('Debounce and throttle: one trailing run, leading, cancel, flush, and a steady throttle rate', async () => {
    const tm = await load('debounce-throttle-toolkit');
    const calls: any[] = [];
    const d = tm.debounce((v: any) => calls.push(v), 30);
    d(1); d(2); d(3);
    assert.equal(d.pending(), true);
    await wait(80);
    assert.deepEqual(calls, [3], 'only the last call runs');

    const lead: any[] = [];
    const l = tm.debounce((v: any) => lead.push(v), 30, { leading: true });
    l(1); l(2);
    assert.deepEqual(lead, [1]);
    await wait(80);
    assert.deepEqual(lead, [1, 2]);

    const c: any[] = [];
    const cd = tm.debounce((v: any) => c.push(v), 30);
    cd(1); cd.cancel();
    const f = tm.debounce((v: any) => c.push(v), 30);
    f(9);
    assert.equal(f.flush(), 1, 'flush runs now and returns the result');
    await wait(60);
    assert.deepEqual(c, [9]);

    let runs = 0;
    const t = tm.throttle(() => runs++, 40);
    const started = performance.now();
    while (performance.now() - started < 200) {
      t();
      await wait(5);
    }
    await wait(80);
    assert.ok(runs >= 4 && runs <= 8, `throttle ran ${runs} times in about 200 ms at 40 ms`);
  });

  test('Stored state: JSON, validation, expiry, versions, subscribers and a memory fallback', async () => {
    const { createStoredState } = await load('local-storage-state-manager');
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    const s = createStoredState('t', { defaultValue: 'system', storage, validate: (v: any) => ['light', 'dark', 'system'].includes(v) });
    const seen: any[] = [];
    const stop = s.subscribe((v: any) => seen.push(v));
    assert.equal(s.get(), 'system');
    assert.equal(s.set('dark'), true);
    assert.equal(s.get(), 'dark');
    assert.equal(s.set('purple'), false, 'invalid values refused');
    assert.equal(JSON.parse(mem.get('t') || '{}').value, 'dark');
    s.remove();
    assert.deepEqual(seen, ['dark', 'system']);
    stop();

    const short = createStoredState('e', { defaultValue: 0, storage, ttl: 5 });
    short.set(7);
    await wait(20);
    assert.equal(short.get(), 0, 'expired values read as the default');
    assert.equal(mem.has('e'), false, 'and are removed');

    createStoredState('v', { storage, version: 1 }).set({ a: 1 });
    assert.equal(createStoredState('v', { storage, version: 2, defaultValue: null }).get(), null, 'new version ignores old data');

    const memOnly = createStoredState('m', { storage: null, defaultValue: 1 });
    memOnly.update((n: number) => n + 1);
    assert.equal(memOnly.get(), 2);
    assert.equal(memOnly.persistent, false);
  });

  test('Bezier: CSS-accurate easing and curve maths', async () => {
    const bz = await load('bezier-curve-utility');
    near(assert, bz.EASINGS.easeInOut(0.5), 0.5, 1e-6, 'easeInOut midpoint');
    near(assert, bz.cubicBezier(0, 0, 1, 1)(0.3), 0.3, 1e-6, 'straight curve');
    near(assert, bz.EASINGS.ease(0.25), 0.4085, 0.001, 'ease at 0.25');
    let prev = 0;
    for (let x = 0; x <= 1; x += 0.05) {
      const y = bz.EASINGS.ease(x);
      assert.ok(y >= prev - 1e-9, 'ease never goes backwards');
      prev = y;
    }
    assert.equal(bz.EASINGS.easeOutBack.css, 'cubic-bezier(0.34, 1.56, 0.64, 1)');
    let threw = false;
    try {
      bz.cubicBezier(1.2, 0, 0, 1);
    } catch {
      threw = true;
    }
    assert.ok(threw, 'x outside 0-1 is refused');
    const p = [{ x: 0, y: 0 }, { x: 40, y: 100 }, { x: 60, y: 100 }, { x: 100, y: 0 }];
    assert.deepEqual(bz.pointAt(p[0], p[1], p[2], p[3], 0.5), { x: 50, y: 75 });
    const [left, right] = bz.splitCurve(p[0], p[1], p[2], p[3], 0.5);
    assert.deepEqual(left[3], right[0]);
    assert.deepEqual(left[3], { x: 50, y: 75 });
    near(assert, bz.curveLength({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 1 }), Math.SQRT2, 1e-6, 'straight length');
    assert.equal(bz.interpolate(0, 300, 0.5, bz.EASINGS.easeInOut), 150);
    assert.deepEqual(bz.interpolate([0, 0], [100, 50], 1), [100, 50]);
  });
}
