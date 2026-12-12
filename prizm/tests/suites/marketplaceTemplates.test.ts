import { MARKETPLACE_ITEMS_BATCH_4 } from '../../src/worker/portalCatalogBatch4.ts';
import { buildSandboxSrcDoc } from '../../src/pages/developer-portal/defaultIdeTemplates.ts';
import { buildStandalonePreview } from '../../src/worker/marketplaceAllowance.ts';
import { withHostedImages } from '../../src/utils/marketplaceMedia.ts';
import { withSandboxForms } from '../../src/utils/sandboxForms.ts';

// The test server serves the project root, so the hosted photos are under /public/marketplace-media
const mediaPrefix = (id: string) => `/public/marketplace-media/${id}/`;
const itemById = (id: string) => {
  const item = MARKETPLACE_ITEMS_BATCH_4.find((i) => i.id === id);
  if (!item) throw new Error('missing item ' + id);
  return item;
};

type Report = { errors: string[]; h1: string; images: { src: string; ok: boolean }[]; steps?: string[]; timeout?: boolean };

// Runs an item's preview the way the portal shows it: the page the server builds, photos pointed at the hosted
// copies, inside <iframe sandbox="allow-scripts">. A small script reports back by postMessage once the page has
// a heading and its photos have finished (the React and Next.js previews render after their modules load).
// drive: the body of an async function run inside the frame once it is ready; it returns a list of what it saw.
async function runPreview(id: string, drive = ''): Promise<Report> {
  const item = itemById(id);
  const token = `t${Math.random().toString(36).slice(2)}`;
  const reporter = `<script>(() => {
    const errors = [];
    addEventListener('error', (e) => errors.push(String(e.message || e.error)));
    addEventListener('unhandledrejection', (e) => errors.push('Unhandled: ' + String((e.reason && e.reason.message) || e.reason)));
    const started = Date.now();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const waitFor = async (fn) => { for (let i = 0; i < 100 && !fn(); i++) await wait(50); return fn(); };
    const h1 = () => (document.querySelector('h1') || {}).textContent || '';
    const note = (s) => parent.postMessage({ token: '${token}', progress: s + ' @ ' + h1() + ' errors=' + errors.join('|') }, '*');
    const click = (text) => { const el = [...document.querySelectorAll('a, button')].find((e) => e.textContent.trim() === text); if (!el) throw new Error('No control: ' + text); const handled = !el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); note('click ' + text + ' handled=' + handled + ' tag=' + el.tagName + ' href=' + el.getAttribute('href')); };
    const drive = async () => { ${drive}
 return []; };
    const check = async () => {
      const images = [...document.images];
      for (const img of images) img.loading = 'eager';
      const ready = document.querySelector('h1') && images.every((img) => img.complete);
      if (ready || Date.now() - started > 15000) {
        let steps = [];
        try { steps = await drive(); } catch (err) { errors.push('Drive: ' + err.message); }
        parent.postMessage({ token: '${token}', errors, steps, h1: (document.querySelector('h1') || {}).textContent || '', images: images.map((img) => ({ src: img.currentSrc || img.src, ok: img.complete && img.naturalWidth > 0 })) }, '*');
      } else setTimeout(check, 100);
    };
    addEventListener('load', () => setTimeout(check, 400));
  })();<\/script>`;
  // As the catalog's preview modal does it: the server's page, then the form shim
  const page = withSandboxForms(withHostedImages(buildStandalonePreview(item, ['Test preview'], item.files), id, mediaPrefix(id)));
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  // On screen (nearly transparent): Chrome throttles timers in off-screen cross-origin frames to about one a second
  frame.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:900px;border:0;opacity:0.01;pointer-events:none';
  const report = new Promise<Report>((resolve) => {
    let progress = '';
    const onMessage = (e: MessageEvent) => {
      if (!e.data || e.data.token !== token) return;
      if (e.data.progress) { progress = e.data.progress; return; }
      removeEventListener('message', onMessage);
      resolve(e.data);
    };
    addEventListener('message', onMessage);
    setTimeout(() => resolve({ errors: ['Timed out after: ' + progress], h1: '', images: [], timeout: true }), 45000);
  });
  frame.srcdoc = /<head>/i.test(page) ? page.replace(/<head>/i, (h) => h + reporter) : reporter + page;
  document.body.append(frame);
  const result = await report;
  frame.remove();
  return result;
}

// Same-origin mount of an HTML template, so the test can drive it
type Mounted = { win: any; doc: Document; errors: string[]; done: () => void };
async function mount(id: string): Promise<Mounted> {
  const item = itemById(id);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:-14000px;top:0;width:1280px;height:900px;border:0';
  document.body.append(frame);
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  frame.srcdoc = withHostedImages(buildSandboxSrcDoc({ ...item.files, 'app.js': "window.__errors = []; addEventListener('error', (e) => __errors.push(e.message));\n" + item.files['app.js'] }), id, mediaPrefix(id));
  await loaded;
  const win = frame.contentWindow as any;
  return { win, doc: frame.contentDocument as Document, errors: win.__errors, done: () => frame.remove() };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(check: () => boolean, ms = 4000): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return true;
    await wait(40);
  }
  return check();
}
const key = (m: Mounted, el: Element, k: string) => el.dispatchEvent(new m.win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const typeInto = (m: Mounted, el: Element | null, value: string) => {
  const input = el as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new m.win.Event('input', { bubbles: true }));
};

export function register(test: any, assert: any): void {
  test('Templates: fifteen items, priced $20 to $35 in $5 steps, free with Pro, with READMEs and photo credits', () => {
    assert.equal(MARKETPLACE_ITEMS_BATCH_4.length, 15);
    for (const item of MARKETPLACE_ITEMS_BATCH_4) {
      assert.equal(item.category, 'template', item.id);
      assert.ok(item.priceCents >= 2000 && item.priceCents <= 3500 && item.priceCents % 500 === 0, `${item.id} price`);
      assert.equal(item.freeWithPro, true, `${item.id} free with Pro`);
      assert.ok(item.files['README.md'], `${item.id} README`);
      if (item.preview) assert.ok(item.installCommand, `${item.id} install command`);
      for (const asset of item.assets || []) {
        assert.ok(item.files['README.md'].includes('## Photos'), `${item.id} README explains the photos`);
        assert.ok(item.files['CREDITS.md'] && item.files['CREDITS.md'].includes(asset.replace(/^public\//, '')), `${item.id} credits ${asset}`);
      }
    }
  });

  test('Templates: every preview runs in the portal sandbox with no errors, a heading and all its photos', async () => {
    for (const item of MARKETPLACE_ITEMS_BATCH_4) {
      const r = await runPreview(item.id);
      assert.ok(!r.timeout, `${item.id} reported back`);
      assert.deepEqual(r.errors, [], `${item.id} runs without errors`);
      assert.ok(r.h1.trim().length > 0, `${item.id} rendered a heading`);
      // An <img> with no src yet (a product page not opened) is not a broken photo
      assert.ok(r.images.every((i) => i.ok || !i.src), `${item.id} photos load: ${JSON.stringify(r.images.filter((i) => !i.ok))}`);
      if (item.assets && item.assets.length) assert.ok(r.images.some((i) => i.src.includes('/marketplace-media/')), `${item.id} shows its own photos`);
    }
  });

  test('Templates: the storefront adds to the cart', async () => {
    const m = await mount('e-commerce-storefront');
    m.win.location.hash = '#/product/derby-shoes';
    await wait(60);
    (m.doc.querySelector('.add-to-cart') as HTMLButtonElement).click();
    assert.ok(await until(() => m.doc.querySelector('.cart-count')?.textContent === '1'), 'cart shows one item');
    assert.deepEqual(m.errors, []);
    m.done();
  });

  test('Templates: the docs search opens with "/" and finds a page', async () => {
    const m = await mount('technical-documentation-portal');
    key(m, m.doc.body, '/');
    assert.ok((m.doc.querySelector('dialog.search') as HTMLDialogElement).open, 'search opened');
    typeInto(m, m.doc.getElementById('q'), 'retr');
    assert.ok(m.doc.getElementById('results')?.textContent?.includes('Retries'), 'Retries found');
    assert.deepEqual(m.errors, []);
    m.done();
  });

  test('Templates: the project board moves a card with the keyboard and announces it', async () => {
    const m = await mount('project-management-dashboard');
    const card = m.doc.querySelector('[data-status="todo"] .card') as HTMLElement;
    const id = card.dataset.id;
    card.focus();
    key(m, card, ' ');
    key(m, m.doc.activeElement as Element, 'ArrowRight');
    key(m, m.doc.activeElement as Element, ' ');
    assert.ok(m.doc.querySelector(`[data-status="doing"] [data-id="${id}"]`), 'card moved to the next column');
    assert.ok(m.doc.getElementById('announce')?.textContent?.includes('Dropped'), 'the move was announced');
    try { m.win.localStorage.removeItem('pz-project-board'); } catch {}
    m.done();
  });

  test('Templates: the account portal refuses a wrong password and signs in the demo account', async () => {
    const m = await mount('authentication-user-portal');
    const form = m.doc.querySelector('[data-form="sign-in"]') as HTMLFormElement;
    (m.doc.getElementById('in-email') as HTMLInputElement).value = 'demo@fieldnote.example';
    (m.doc.getElementById('in-password') as HTMLInputElement).value = 'wrong password';
    form.requestSubmit();
    assert.ok(await until(() => Boolean(form.querySelector('.form-msg')?.textContent)), 'a wrong password is refused');
    (m.doc.getElementById('in-password') as HTMLInputElement).value = 'correct horse battery';
    form.requestSubmit();
    assert.ok(await until(() => Boolean((m.doc.getElementById('p-name') as HTMLInputElement).value)), 'profile filled after sign-in');
    assert.deepEqual(m.errors, []);
    m.done();
  });

  test('Templates: the reporting portal refuses reversed custom dates', async () => {
    const m = await mount('analytics-reporting-portal');
    (m.doc.querySelector('[data-compare="none"]') as HTMLButtonElement).click();
    (m.doc.querySelector('[data-days="custom"]') as HTMLButtonElement).click();
    (m.doc.querySelector('[name="from"]') as HTMLInputElement).value = '2026-05-10';
    (m.doc.querySelector('[name="to"]') as HTMLInputElement).value = '2026-05-01';
    (m.doc.querySelector('[data-apply]') as HTMLButtonElement).click();
    assert.ok(m.doc.querySelector('.custom-msg')?.textContent, 'reversed dates are refused');
    assert.deepEqual(m.errors, []);
    m.done();
  });

  test('Templates: the React starter preview routes between pages and keeps tasks', async () => {
    const r = await runPreview('react-vite-application-starter', `
      const seen = [h1()];
      click('Open tasks'); await waitFor(() => h1() === 'Tasks'); seen.push(h1());
      const before = document.querySelectorAll('input[type=checkbox]').length;
      const input = document.querySelector('form input:not([type=checkbox])');
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(input, 'Write the tests'); input.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(50); // let React store the typed value before submitting
      input.form.requestSubmit();
      await waitFor(() => document.querySelectorAll('input[type=checkbox]').length === before + 1);
      seen.push(String(document.querySelectorAll('input[type=checkbox]').length - before));
      return seen;`);
    assert.deepEqual(r.errors, []);
    assert.deepEqual((r.steps || []).slice(1), ['Tasks', '1'], 'went to Tasks and added one: ' + JSON.stringify(r.steps));
  });

  test('Templates: the Next.js starter preview runs the middleware, the sign-in API and the server pages', async () => {
    const r = await runPreview('next-js-full-stack-starter', `
      const seen = [];
      click('My loans'); await waitFor(() => h1() === 'Sign in'); seen.push(h1());
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      const email = document.querySelector('input[name=email]'), pw = document.querySelector('input[name=password]');
      set.call(email, 'reader@readingroom.example'); set.call(pw, 'quiet please');
      email.form.querySelector('button[type=submit]').click(); // a real click: the form shim turns it into a submit
      await waitFor(() => h1().startsWith('Hello')); seen.push(h1().startsWith('Hello') ? 'dashboard' : h1() + ' ' + ((document.querySelector('.error') || {}).textContent || ''));
      seen.push(document.title);
      click('Collection'); await waitFor(() => h1() === 'The collection'); seen.push(h1());
      return seen;`);
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.steps, ['Sign in', 'dashboard', 'My loans | Reading Room', 'The collection']);
  });
}
