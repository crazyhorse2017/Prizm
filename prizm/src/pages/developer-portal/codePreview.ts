import type { IdeLanguage } from '../../data/ideLanguages.ts';
import { buildSandboxSrcDoc } from './defaultIdeTemplates.ts';

/**
 * How the "Any language" IDE previews a file. Only languages a browser can really run get a preview:
 * - page: HTML as written, or CSS applied to a sample page
 * - script: JavaScript (TypeScript after transpiling) run on a blank page, output in the console
 * - python: Pyodide (CPython compiled to WebAssembly), fetched only when the person presses Run; output prints on the page
 * - data: JSON / YAML parsed and shown as a tree, rendered by React with no iframe
 * - none: needs a compiler, server or database the browser doesn't have
 * Every frame runs in <iframe sandbox="allow-scripts">, never allow-same-origin.
 */
export type CodePreviewKind = 'page' | 'script' | 'python' | 'data' | 'none';

const KIND_BY_LANGUAGE: Readonly<Record<string, CodePreviewKind>> = {
  html: 'page',
  css: 'page',
  javascript: 'script',
  typescript: 'script',
  python: 'python',
  json: 'data',
  yaml: 'data',
};

export function previewKindFor(language: IdeLanguage): CodePreviewKind {
  return KIND_BY_LANGUAGE[language.id] ?? 'none';
}

/** Pyodide release served from jsDelivr (already allowed by the CSP in public/_headers). */
export const PYODIDE_VERSION = '314.0.8';
const PYODIDE_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

// Plain elements with no classes, so a stylesheet shows what it does to ordinary HTML.
const CSS_SAMPLE_PAGE = `<header>
  <h1>Heading one</h1>
  <p>A paragraph with <a href="#">a link</a>, <strong>bold</strong>, <em>italic</em> and <code>inline code</code>.</p>
</header>
<main>
  <h2>Heading two</h2>
  <p>Your stylesheet is applied to this sample page. Element selectors such as h1, p, a, button and table show their effect here.</p>
  <h3>Heading three</h3>
  <ul><li>List item one</li><li>List item two</li></ul>
  <ol><li>First</li><li>Second</li></ol>
  <blockquote>A short quotation.</blockquote>
  <form>
    <label>Name <input type="text" placeholder="Your name"></label>
    <label><input type="checkbox" checked> A checkbox</label>
    <button type="button">A button</button>
  </form>
  <table>
    <thead><tr><th>Color</th><th>Hex</th></tr></thead>
    <tbody><tr><td>Orchid</td><td>#8B75C9</td></tr><tr><td>Mint</td><td>#65BFA5</td></tr></tbody>
  </table>
  <pre><code>const sample = 'preformatted text';</code></pre>
  <hr>
  <small>Small print</small>
</main>`;

const NOTE_STYLE = `<style data-prizm-preview-base>
  .prizm-preview-note { font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #5b6474; margin: 16px; }
</style>`;

/** Makes text safe to place inside an inline <script> as a JS string literal. */
function scriptStringLiteral(value: string): string {
  return JSON.stringify(value).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** HTML or CSS: a full page, with the console proxy and form shim from the web sandbox. */
export function buildPagePreview(language: IdeLanguage, code: string): string {
  if (language.id === 'css') {
    return buildSandboxSrcDoc({ 'index.html': CSS_SAMPLE_PAGE, 'styles.css': code, 'app.js': '' });
  }
  return buildSandboxSrcDoc({ 'index.html': code, 'styles.css': '', 'app.js': '' });
}

/** JavaScript (or TypeScript already transpiled to JavaScript) on a blank page; output goes to the console. */
export function buildScriptPreview(fileName: string, js: string): string {
  const body = `<p class="prizm-preview-note">Running ${escapeHtml(fileName)}. Its console output appears below; anything it adds to the page shows here.</p>`;
  // A module script, so import/export and top-level await work. Errors still reach the console proxy.
  const doc = buildSandboxSrcDoc({ 'index.html': `${NOTE_STYLE}\n${body}`, 'styles.css': '', 'app.js': '' });
  const moduleTag = `<script type="module">\n${js.replace(/<\/script/gi, '<\\/script')}\n</script>`;
  return doc.replace(/<\/body>/i, () => `${moduleTag}\n</body>`);
}

/** Python via Pyodide, loaded from the CDN inside the sandbox. Output prints on the page; errors also reach the console. */
export function buildPythonPreview(fileName: string, code: string): string {
  const body = `${NOTE_STYLE}
<style>
  #prizm-py-out { font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #1d2433; margin: 0 16px 16px; white-space: pre-wrap; word-break: break-word; }
  #prizm-py-out .err { color: #b4232f; }
</style>
<p class="prizm-preview-note" id="prizm-py-status">Loading Python for ${escapeHtml(fileName)}. The first run downloads about 10 MB; your browser keeps it after that.</p>
<pre id="prizm-py-out"></pre>
<script src="${PYODIDE_BASE}pyodide.js" crossorigin="anonymous"></script>
<script>
(async function () {
  var status = document.getElementById('prizm-py-status');
  var out = document.getElementById('prizm-py-out');
  function write(text, isError) {
    var line = document.createElement('span');
    if (isError) line.className = 'err';
    line.textContent = text + '\\n';
    out.appendChild(line);
  }
  // Pyodide's tracebacks start inside its own runner; keep the header and the frames from the person's file.
  function cleanTrace(message) {
    var lines = String(message).split('\\n');
    var first = -1;
    for (var i = 0; i < lines.length; i++) { if (lines[i].indexOf('File "<exec>"') !== -1) { first = i; break; } }
    var kept = first > 0 ? [lines[0]].concat(lines.slice(first)) : lines;
    return kept.join('\\n').split('File "<exec>"').join('File "${escapeHtml(fileName)}"');
  }
  var source = ${scriptStringLiteral(code)};
  if (typeof loadPyodide !== 'function') {
    status.textContent = "Python couldn't load (offline or blocked network).";
    console.error("Python couldn't load from the CDN.");
    return;
  }
  try {
    var py = await loadPyodide({
      stdout: function (line) { write(line, false); },
      stderr: function (line) { write(line, true); console.warn(line); }
    });
    status.textContent = 'Running ${escapeHtml(fileName)}...';
    await py.loadPackagesFromImports(source);
    await py.runPythonAsync(source);
    status.textContent = '${escapeHtml(fileName)} finished.';
  } catch (err) {
    var message = cleanTrace(err && err.message ? err.message : String(err));
    status.textContent = '${escapeHtml(fileName)} stopped with an error.';
    write(message, true);
    console.error(message);
  }
})();
</script>`;
  return buildSandboxSrcDoc({ 'index.html': body, 'styles.css': '', 'app.js': '' });
}

/** Parses JSON or YAML for the tree view. YAML's parser is loaded only when a YAML file is previewed. */
export async function parseDataFile(
  language: IdeLanguage,
  code: string
): Promise<{ ok: true; value: unknown } | { ok: false; error: string }> {
  if (code.trim() === '') return { ok: false, error: 'The file is empty.' };
  try {
    if (language.id === 'yaml') {
      const { parse } = await import('yaml');
      return { ok: true, value: parse(code) };
    }
    return { ok: true, value: JSON.parse(code) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
