import { MARKETPLACE_ITEMS_BATCH_3 } from '../../src/worker/portalCatalogBatch3.ts';
import { buildSandboxSrcDoc } from '../../src/pages/developer-portal/defaultIdeTemplates.ts';

type Mounted = { win: any; doc: Document; errors: string[]; done: () => void };

// Runs an item exactly as the portal IDE previews it (same srcDoc builder), in a same-origin frame so
// the test can reach inside. Script errors are collected.
async function mount(id: string): Promise<Mounted> {
  const item = MARKETPLACE_ITEMS_BATCH_3.find((i) => i.id === id);
  if (!item) throw new Error('missing item ' + id);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:1000px;height:800px;border:0';
  document.body.append(frame);
  const files = { ...item.files, 'app.js': "window.__errors = []; addEventListener('error', (e) => __errors.push(e.message));\n" + item.files['app.js'] };
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  frame.srcdoc = buildSandboxSrcDoc(files);
  await loaded;
  const win = frame.contentWindow as any;
  return { win, doc: frame.contentDocument as Document, errors: win.__errors, done: () => frame.remove() };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const key = (win: any, el: Element, k: string, extra: Record<string, unknown> = {}) => el.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }));
function throws(fn: () => unknown): boolean {
  try {
    fn();
  } catch {
    return true;
  }
  return false;
}

export function register(test: any, assert: any): void {
  test('Components: 15 runnable items that load without errors and keep the shared rules', async () => {
    assert.equal(MARKETPLACE_ITEMS_BATCH_3.length, 15);
    for (const item of MARKETPLACE_ITEMS_BATCH_3) {
      assert.deepEqual(Object.keys(item.files), ['index.html', 'styles.css', 'app.js', 'README.md'], item.id);
      assert.equal(item.runnableInIde, true);
      const css = item.files['styles.css'];
      assert.ok(css.includes('prefers-reduced-motion: reduce') && css.includes(':focus-visible'), `${item.id} motion and focus`);
      assert.ok(!/transition:\s*all/.test(css), `${item.id} transition: all`);
      assert.ok(!/<script\s+src|<link\s/.test(item.files['index.html']), `${item.id} has no external files`);
      const m = await mount(item.id);
      assert.deepEqual(m.errors, [], `${item.id} runs without errors`);
      assert.ok(m.doc.querySelector('h1'), `${item.id} demo rendered`);
      m.done();
    }
  });

  test('Color picker: exact conversions, keyboard control and hex entry', async () => {
    const m = await mount('advanced-color-picker');
    const { formats } = m.win.PrizmColor;
    const red = formats([255, 0, 0]);
    assert.equal(red.oklch, 'oklch(0.628 0.258 29.23)');
    assert.equal(red.lab, 'lab(54.29 80.8 69.88)');
    assert.equal(red.hsl, 'hsl(0 100% 50%)');
    assert.equal(formats([255, 0, 0], 0.5).rgb, 'rgb(255 0 0 / 0.5)');
    assert.equal(formats([128, 128, 128]).oklch.endsWith(' 0)'), true, 'greys have no hue');
    const hex = m.doc.querySelector('.cp-hex input') as HTMLInputElement;
    hex.value = '#00ff00';
    hex.dispatchEvent(new m.win.Event('input', { bubbles: true }));
    assert.equal(m.doc.querySelector('[data-f="oklch"]')?.textContent, 'oklch(0.866 0.295 142.5)');
    const area = m.doc.querySelector('.cp-area') as HTMLElement;
    key(m.win, area, 'ArrowDown', { shiftKey: true });
    assert.ok(area.getAttribute('aria-valuetext')?.includes('brightness 90%'));
    hex.value = 'nope';
    hex.dispatchEvent(new m.win.Event('input', { bubbles: true }));
    assert.equal(hex.getAttribute('aria-invalid'), 'true');
    m.done();
  });

  test('Type scale and spacing: clamp() math, rem output and design tokens', async () => {
    const t = await mount('typography-scale-generator');
    const steps = t.win.PrizmTypeScale.generate();
    assert.equal(steps.find((s: any) => s.step === 0).clamp, 'clamp(1rem, 0.9489rem + 0.2273vw, 1.125rem)');
    assert.equal(t.win.PrizmTypeScale.sizeAt(0, 800), 17);
    assert.equal(t.win.PrizmTypeScale.sizeAt(0, 4000), 18, 'stops at the large size');
    assert.ok(throws(() => t.win.PrizmTypeScale.generate({ minWidth: 900, maxWidth: 800 })));
    (t.doc.querySelector('[data-for="maxRatio"] [data-value="1.5"]') as HTMLElement).click();
    assert.ok(t.doc.getElementById('ts-css')?.textContent?.includes('--step-5: clamp('));
    t.done();
    const s = await mount('spacing-sizing-system');
    const S = s.win.PrizmSpacing;
    const lin = S.generate({ base: 4 });
    assert.deepEqual([lin.space[0].value, lin.space[4].value, lin.space[9].value], [2, 16, 96]);
    const geo = S.generate({ base: 4, method: 'geometric', ratio: 1.5 });
    assert.deepEqual([geo.space[4].value, geo.space[5].value], [16, 24]);
    const odd = S.generate({ base: 5 });
    assert.ok(odd.size.every((x: any) => x.value % 5 === 0), 'sizes stay on the grid');
    assert.ok(S.toCss(lin).includes('--space-md: 1rem; /* 16px */'));
    assert.equal(JSON.parse(S.toTokens(lin)).space.md.$value.value, 16);
    assert.ok(S.toUtilities(lin).includes('.px-lg { padding-inline: var(--space-lg); }'));
    s.done();
  });

  test('Toasts: stacking limit, live regions, sticky errors, timed dismissal and pause on hover', async () => {
    const m = await mount('notification-toast-system');
    const T = m.win.PrizmToast;
    T.success('Saved', 'Ocean Dusk is in your library.');
    assert.equal(m.doc.querySelector('[role="status"]')?.textContent, 'Saved. Ocean Dusk is in your library.');
    const err = T.error('Upload failed', 'Too big');
    assert.equal(m.doc.querySelector('[role="alert"]')?.textContent, 'Upload failed. Too big');
    assert.ok(!m.doc.querySelector(`[data-id="${err}"] .tn-timer`), 'errors stay until dismissed');
    for (let i = 0; i < 4; i++) T.info(`n${i}`);
    assert.equal(T.active.length, 4, 'max 4 at once');
    T.clear();
    assert.equal(m.doc.querySelectorAll('.tn').length, 0);
    const quick = T.show({ type: 'info', title: 'Quick', duration: 60 });
    const paused = T.show({ type: 'info', title: 'Hover me', duration: 60 });
    m.doc.querySelector(`[data-id="${paused}"]`)?.dispatchEvent(new m.win.PointerEvent('pointerenter'));
    await wait(700);
    assert.ok(!T.active.includes(quick), 'timed toast left');
    assert.ok(T.active.includes(paused), 'hovered toast waits');
    T.show({ title: '<img src=x onerror=1>' });
    assert.ok(!m.doc.querySelector('.tn img'), 'text is escaped');
    m.done();
  });

  test('Data table: natural sort, filter, paging, column toggles and selection across pages', async () => {
    const m = await mount('advanced-data-table');
    const { query } = m.win.PrizmDataTable;
    const cols = [{ key: 'name' }, { key: 'n', type: 'number' }];
    const rows = [{ name: 'Item 10', n: 3 }, { name: 'Item 2', n: 1 }, { name: 'Other', n: 2 }];
    assert.deepEqual(query(rows, { sortKey: 'name', sortDir: 'asc', page: 1, pageSize: 10 }, cols).rows.map((r: any) => r.name), ['Item 2', 'Item 10', 'Other']);
    assert.deepEqual(query(rows, { filter: 'item', sortKey: 'n', sortDir: 'desc', page: 9, pageSize: 1 }, cols).rows.map((r: any) => r.name), ['Item 2'], 'page clamps to the last one');
    const head = () => [...m.doc.querySelectorAll('tbody tr')].map((tr) => (tr.querySelector('td[data-label="Uses"]') as HTMLElement).textContent);
    (m.doc.querySelector('[data-key="uses"]') as HTMLElement).click();
    assert.equal(m.doc.querySelector('th[aria-sort]')?.getAttribute('aria-sort'), 'ascending');
    const sorted = head().map(Number);
    assert.deepEqual(sorted, [...sorted].sort((a, b) => a - b));
    const all = m.doc.querySelector('thead .dt-check input') as HTMLInputElement;
    all.checked = true;
    all.dispatchEvent(new m.win.Event('change', { bubbles: true }));
    (m.doc.querySelector('[data-page="next"]') as HTMLElement).click();
    assert.ok(m.doc.querySelector('.dt-footer [aria-live]')?.textContent?.includes('11 to 20 of 24 rows, 10 selected'));
    const nameBox = m.doc.querySelector('.dt-columns-menu input[value="name"]') as HTMLInputElement;
    nameBox.checked = false;
    nameBox.dispatchEvent(new m.win.Event('change', { bubbles: true }));
    assert.ok(!m.doc.querySelector('td[data-label="Name"]'), 'column hidden');
    const search = m.doc.querySelector('.dt-search') as HTMLInputElement;
    search.value = 'zzz';
    search.dispatchEvent(new m.win.Event('input', { bubbles: true }));
    assert.ok(m.doc.querySelector('.dt-empty')?.textContent?.includes('zzz'));
    m.done();
  });

  test('Dialogs: promise results, Escape on the top dialog only, focus return', async () => {
    const m = await mount('modal-dialog-system');
    const D = m.win.PrizmDialog;
    const opener = m.doc.getElementById('md-info') as HTMLElement;
    opener.focus();
    const first = D.open({ title: 'One', actions: [{ label: 'No', value: 'no' }, { label: 'Yes', value: 'yes' }] });
    const second = D.open({ title: 'Two' });
    assert.equal(D.openCount, 2);
    const dialogs = [...m.doc.querySelectorAll('dialog.md')] as HTMLDialogElement[];
    dialogs[0].dispatchEvent(new m.win.Event('cancel', { cancelable: true }));
    assert.equal(D.openCount, 2, 'Escape on the lower dialog is ignored');
    dialogs[1].dispatchEvent(new m.win.Event('cancel', { cancelable: true }));
    assert.equal(await second, null);
    (dialogs[0].querySelector('[data-index="1"]') as HTMLElement).click();
    assert.equal(await first, 'yes');
    assert.equal(D.openCount, 0);
    assert.equal(m.doc.activeElement, opener, 'focus is back on the opener');
    const asked = D.ask('Remove?');
    (m.doc.querySelector('dialog.md [data-index="0"]') as HTMLElement).click();
    assert.equal(await asked, false);
    m.done();
  });

  test('Menus: arrow keys, submenus, Escape, and fuzzy command search', async () => {
    const m = await mount('dropdown-command-menu');
    const { score, matchesCombo } = m.win.PrizmCommand;
    assert.ok(score('expc', 'Export as CSS'));
    assert.equal(score('zq', 'Export as CSS'), null);
    assert.ok(score('ex', 'Export').score > score('ex', 'Index').score, 'word starts rank higher');
    const isMac = /Mac|iPhone|iPad/.test(m.win.navigator.platform || '');
    assert.equal(matchesCombo(new m.win.KeyboardEvent('keydown', { key: 'k', ctrlKey: !isMac, metaKey: isMac }), 'Mod+K'), true);
    assert.equal(matchesCombo(new m.win.KeyboardEvent('keydown', { key: 'k' }), 'Mod+K'), false);
    const btn = m.doc.getElementById('cm-menu') as HTMLElement;
    btn.click();
    assert.equal(btn.getAttribute('aria-expanded'), 'true');
    const menu = m.doc.querySelector('[role="menu"]') as HTMLElement;
    assert.equal(m.doc.activeElement?.textContent?.trim(), 'DuplicateCtrl D'.replace('Ctrl D', isMac ? '⌘D' : 'Ctrl D'));
    key(m.win, menu, 'ArrowDown');
    key(m.win, menu, 'ArrowDown');
    key(m.win, menu, 'ArrowRight');
    assert.equal(m.doc.querySelectorAll('[role="menu"]').length, 2, 'submenu open');
    key(m.win, m.doc.activeElement as Element, 'Escape');
    assert.equal(m.doc.querySelectorAll('[role="menu"]').length, 1, 'Escape closes one level');
    key(m.win, menu, 'End');
    assert.equal(m.doc.activeElement?.textContent?.trim(), 'Delete', 'End skips the disabled item to the last one');
    key(m.win, menu, 'Enter');
    assert.equal(m.doc.getElementById('cm-result')?.textContent, 'Delete chosen');
    assert.equal(btn.getAttribute('aria-expanded'), 'false');
    m.done();
  });

  test('Loading states: templates, accessible progress and busy containers', async () => {
    const m = await mount('skeleton-loading-components');
    const L = m.win.PrizmLoading;
    const box = m.doc.createElement('div');
    box.innerHTML = L.template('card', 2);
    assert.equal(box.querySelectorAll('.ld-card').length, 2);
    assert.ok(throws(() => L.template('nope')));
    const bar = L.progress(m.doc.getElementById('ld-progress'));
    assert.equal(bar.set(150), 100);
    assert.equal(m.doc.getElementById('ld-progress')?.getAttribute('aria-valuenow'), '100');
    bar.indeterminate();
    assert.equal(m.doc.getElementById('ld-progress')?.hasAttribute('aria-valuenow'), false);
    const target = m.doc.createElement('div');
    m.doc.body.append(target);
    let release: (v: string) => void = () => {};
    const job = L.whileLoading(target, 'list', new Promise<string>((r) => (release = r)), { render: (v: string, el: HTMLElement) => (el.textContent = v) });
    assert.equal(target.getAttribute('aria-busy'), 'true');
    release('ready');
    assert.equal(await job, 'ready');
    assert.equal(target.textContent, 'ready');
    assert.equal(target.hasAttribute('aria-busy'), false);
    m.done();
  });

  test('Navigation: current page marking opens its group, phone menu and breadcrumbs', async () => {
    const m = await mount('responsive-navigation-system');
    const side = m.doc.querySelector('.nv-side') as HTMLElement;
    const found = m.win.PrizmNav.markCurrent(side, `${m.win.location.href.split('#')[0]}#tools/mixer`);
    assert.equal(found?.textContent, 'Color mixer');
    assert.equal(found.getAttribute('aria-current'), 'page');
    assert.equal((m.doc.getElementById('nv-g2') as HTMLElement).hidden, false, 'its group opened');
    const toggle = m.doc.querySelector('.nv-toggle') as HTMLElement;
    toggle.click();
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    assert.ok(m.doc.getElementById('nv-main')?.hasAttribute('data-open'));
    key(m.win, toggle, 'Escape');
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    assert.equal((m.doc.getElementById('nv-main') as HTMLElement).hidden, false, 'the bar is never hidden on wide screens');
    const crumbs = m.doc.createElement('nav');
    m.win.PrizmNav.breadcrumbs(crumbs, [{ label: 'Home', href: '/' }, { label: '<b>Tools</b>' }]);
    assert.equal(crumbs.querySelector('[aria-current="page"]')?.textContent, '<b>Tools</b>');
    m.done();
  });

  test('Form wizard: field rules, conditional questions and step validation', async () => {
    const m = await mount('multi-step-form-wizard');
    const { validateField, visibleSteps } = m.win.PrizmWizard;
    assert.equal(validateField({ name: 'e', label: 'Email', type: 'email', required: true }, ''), 'Email is required');
    assert.ok(validateField({ name: 'e', label: 'Email', type: 'email' }, 'nope').includes('email address'));
    assert.equal(validateField({ name: 'n', label: 'Size', type: 'number', min: 2 }, '1'), 'Size must be at least 2');
    assert.equal(validateField({ name: 'x', label: 'X', required: true, showIf: () => false }, ''), '', 'hidden fields are skipped');
    assert.equal(visibleSteps([{ id: 'a' }, { id: 'b', showIf: (v: any) => v.on }], {}).length, 1);
    const form = () => m.doc.querySelector('form.wz') as HTMLFormElement;
    form().requestSubmit();
    assert.equal(m.doc.querySelector('[name="name"]')?.getAttribute('aria-invalid'), 'true');
    assert.equal(m.doc.activeElement?.getAttribute('name'), 'name', 'focus moves to the first error');
    (m.doc.querySelector('[name="name"]') as HTMLInputElement).value = 'Ada';
    (m.doc.querySelector('[name="email"]') as HTMLInputElement).value = 'ada@example.com';
    form().requestSubmit();
    assert.equal(m.doc.querySelector('.wz h2')?.textContent, 'How you work');
    assert.ok(!m.doc.querySelector('[name="teamSize"]'));
    const team = m.doc.querySelector('[name="usage"][value="team"]') as HTMLInputElement;
    team.checked = true;
    team.dispatchEvent(new m.win.Event('change', { bubbles: true }));
    assert.ok(m.doc.querySelector('[name="teamSize"]'), 'team size appears for teams');
    assert.equal(m.doc.activeElement?.getAttribute('value'), 'team', 'focus stays on the choice');
    m.done();
  });

  test('Tooltips and popovers: flip and shift math, ARIA wiring, Escape', async () => {
    const m = await mount('tooltip-popover-system');
    const { compute } = m.win.PrizmPosition;
    const vp = { width: 800, height: 600 };
    const nearTop = { top: 10, bottom: 40, left: 100, right: 140, width: 40, height: 30 };
    assert.equal(compute(nearTop, { width: 100, height: 30 }, vp, 'top').placement, 'bottom', 'flips when there is no room');
    const nearLeft = { top: 300, bottom: 330, left: 0, right: 20, width: 20, height: 30 };
    assert.equal(compute(nearLeft, { width: 200, height: 30 }, vp, 'top').x, 8, 'shifts to stay on screen');
    const btn = m.doc.querySelector('[data-tooltip="Copy hex value"]') as HTMLElement;
    btn.dispatchEvent(new m.win.FocusEvent('focus'));
    await wait(20);
    const tip = m.doc.querySelector('[role="tooltip"]') as HTMLElement;
    assert.ok(tip && btn.getAttribute('aria-describedby') === tip.id);
    key(m.win, btn, 'Escape');
    assert.ok(!m.doc.querySelector('[role="tooltip"]'));
    const share = m.doc.getElementById('tp-share') as HTMLElement;
    share.click();
    assert.equal(share.getAttribute('aria-expanded'), 'true');
    assert.equal(m.doc.activeElement?.tagName, 'INPUT', 'focus moves into the popover');
    key(m.win, m.doc.activeElement as Element, 'Escape');
    assert.equal(share.getAttribute('aria-expanded'), 'false');
    assert.equal(m.doc.activeElement, share);
    m.done();
  });

  test('Charts: round ticks, every series drawn, legend toggles and a data table', async () => {
    const m = await mount('interactive-chart-components');
    const { niceTicks } = m.win.PrizmChart;
    assert.deepEqual(niceTicks(0, 310), [0, 100, 200, 300, 400]);
    assert.deepEqual(niceTicks(-3, 7), [-4, -2, 0, 2, 4, 6, 8]);
    assert.deepEqual(niceTicks(0, 0.9), [0, 0.2, 0.4, 0.6, 0.8, 1]);
    assert.equal(m.doc.querySelectorAll('.ch-point').length, 24);
    assert.ok(m.doc.querySelector('.ch-point')?.getAttribute('aria-label')?.startsWith('Web, Jan: 120'));
    (m.doc.querySelector('.ch-legend [data-i="1"]') as HTMLElement).click();
    assert.equal(m.doc.querySelectorAll('.ch-point').length, 16);
    assert.equal(m.doc.querySelector('.ch-legend [data-i="1"]')?.getAttribute('aria-pressed'), 'false');
    assert.equal(m.doc.querySelectorAll('.ch table tbody tr').length, 8);
    (m.doc.querySelector('[data-type="pie"]') as HTMLElement).click();
    assert.equal(m.doc.querySelectorAll('.ch-slice').length, 8);
    (m.doc.querySelector('[data-type="bar"]') as HTMLElement).click();
    assert.equal(m.doc.querySelectorAll('.ch-bar').length, 16);
    m.done();
  });

  test('File uploader: accept rules, size limits, upload progress, failure and retry', async () => {
    const m = await mount('drag-and-drop-file-uploader');
    const U = m.win.PrizmUploader;
    const png = new m.win.File(['x'.repeat(10)], 'photo.PNG', { type: 'image/png' });
    const pdf = new m.win.File(['x'], 'doc.pdf', { type: 'application/pdf' });
    assert.equal(U.matchesAccept(png, ['image/*']), true);
    assert.equal(U.matchesAccept(pdf, ['.pdf']), true);
    assert.equal(U.matchesAccept(pdf, ['image/*']), false);
    assert.ok(U.validate(png, { maxSize: 5 }).includes('the limit is 5 B'));
    assert.ok(U.validate(png, { maxFiles: 1 }, 1).startsWith('Only 1 file'));
    const host = m.doc.createElement('div');
    m.doc.body.append(host);
    let fail = true;
    const up = U.create(host, {
      accept: ['image/*'],
      maxSize: 1000,
      upload: async (_f: File, progress: (p: number) => void) => {
        progress(0.5);
        if (fail) throw new Error('Server said no');
        progress(1);
        return 'ok';
      },
    });
    const problems = up.add([png, pdf]);
    assert.equal(problems.length, 1, 'the PDF is refused');
    await wait(10);
    assert.equal(up.files[0].state, 'error');
    assert.ok(host.querySelector('.up-errors')?.textContent?.includes('doc.pdf'));
    fail = false;
    (host.querySelector('[data-act="retry"]') as HTMLElement).click();
    await wait(10);
    assert.equal(up.files[0].state, 'done');
    assert.equal(up.files[0].result, 'ok');
    assert.ok(host.querySelector('img.up-thumb')?.getAttribute('src')?.startsWith('blob:'), 'image preview');
    up.clear();
    assert.equal(up.files.length, 0);
    m.done();
  });

  test('Calendar: month grids, date safety, keyboard, ranges and disabled days', async () => {
    const m = await mount('color-coded-calendar-date-picker');
    const C = m.win.PrizmCalendar;
    const grid = C.monthGrid(2026, 1, 1);
    assert.equal(C.toISO(grid[0][0]), '2026-01-26', 'February 2026 grid starts on Monday 26 January');
    assert.equal(C.parseISO('2026-02-30'), null);
    assert.equal(C.toISO(C.addMonths(C.parseISO('2026-01-31'), 1)), '2026-02-28');
    const host = m.doc.createElement('div');
    m.doc.body.append(host);
    const picked: any[] = [];
    const cal = C.create(host, {
      mode: 'range',
      value: { start: '2026-03-02' },
      disabled: ['2026-03-12'],
      events: [{ date: '2026-03-05', label: 'Review', tone: 'warning' }],
      onChange: (v: any) => picked.push(v),
    });
    cal.setValue({ start: null, end: null });
    cal.goTo('2026-03-02');
    const day = (iso: string) => host.querySelector(`[data-date="${iso}"]`) as HTMLElement;
    assert.ok(day('2026-03-05').getAttribute('aria-label')?.endsWith('Review'), 'events are in the label');
    day('2026-03-02').click();
    day('2026-03-06').click();
    assert.deepEqual(picked[0], { start: '2026-03-02', end: '2026-03-06' });
    assert.equal(day('2026-03-04').hasAttribute('data-in-range'), true);
    day('2026-03-10').click();
    day('2026-03-14').click();
    assert.deepEqual(cal.value, { start: '2026-03-14', end: null }, 'a range cannot cross a disabled day');
    day('2026-03-12').click();
    assert.equal(cal.value.start, '2026-03-14', 'disabled days cannot be picked');
    key(m.win, day('2026-03-14'), 'ArrowRight');
    assert.equal(m.doc.activeElement?.getAttribute('data-date'), '2026-03-15');
    key(m.win, m.doc.activeElement as Element, 'PageDown');
    assert.equal(m.doc.activeElement?.getAttribute('data-date'), '2026-04-15');
    m.done();
  });

  test('Icons: element rendering, labels, export and safe registration', async () => {
    const m = await mount('interactive-svg-icon-system');
    const I = m.win.PrizmIcons;
    assert.equal(I.names.length, 24);
    const svg = I.toSvg('check', { size: 32, stroke: 1.5, color: '#6e56b8', title: 'Done' });
    assert.ok(svg.includes('width="32"') && svg.includes('stroke-width="1.5"') && svg.includes('<title>Done</title>'));
    assert.ok(new m.win.DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror') === null, 'export is valid SVG');
    const icon = m.doc.createElement('prizm-icon');
    icon.setAttribute('name', 'heart');
    m.doc.body.append(icon);
    assert.ok(icon.querySelector('svg path'));
    assert.equal(icon.getAttribute('aria-hidden'), 'true', 'decorative by default');
    icon.setAttribute('label', 'Favourite');
    assert.equal(icon.getAttribute('role'), 'img');
    assert.equal(icon.hasAttribute('aria-hidden'), false);
    icon.setAttribute('size', '9999');
    assert.ok(icon.querySelector('svg')?.getAttribute('width') === '512', 'sizes are clamped');
    assert.ok(throws(() => I.register('bad', '<path onload="x()"/>')));
    I.register('dot', '<circle cx="12" cy="12" r="2"/>');
    assert.ok(I.names.includes('dot'));
    m.done();
  });
}
