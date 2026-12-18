import type { PortalIdeDraft, PortalIdeDraftMode } from '../../types/prizm.ts';
import { SANDBOX_FORM_SHIM } from '../../utils/sandboxForms.ts';
import { DEFAULT_IDE_LANGUAGE, IDE_LANGUAGE_FILES } from '../../data/ideLanguages.ts';

/** "Any language" mode holds one file, named for its language (data/ideLanguages.ts). */
export const DEFAULT_CODE_FILES: Readonly<Record<string, string>> = Object.freeze({
  [DEFAULT_IDE_LANGUAGE.file]: DEFAULT_IDE_LANGUAGE.starter,
});

export const WEB_FILE_KEYS = ['index.html', 'styles.css', 'app.js'] as const;
export const STYLESHEET_FILE_KEYS = ['tokens.css', 'tokens.scss', 'tailwind.css'] as const;

export type WebFileKey = (typeof WEB_FILE_KEYS)[number];
export type StylesheetFileKey = (typeof STYLESHEET_FILE_KEYS)[number];

export const DEFAULT_WEB_FILES: Readonly<Record<WebFileKey, string>> = Object.freeze({
  'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Daylight Color Specimen</title>
</head>
<body>
  <main class="specimen-shell">
    <header class="specimen-head">
      <div>
        <span class="eyebrow">Prizm Sandbox Starter</span>
        <h1>Daylight Color Specimen</h1>
      </div>
      <div class="accent-pills" role="group" aria-label="Accent Swatches">
        <button type="button" class="pill active" data-hex="#6D28D9" data-name="Prismatic Violet">Violet</button>
        <button type="button" class="pill" data-hex="#0EA5E9" data-name="Daylight Cyan">Cyan</button>
        <button type="button" class="pill" data-hex="#10B981" data-name="Emerald Mint">Emerald</button>
        <button type="button" class="pill" data-hex="#F43F5E" data-name="Rose Coral">Rose</button>
      </div>
    </header>

    <section class="preview-card" id="preview-card">
      <div class="swatch-banner" id="swatch-banner">
        <span class="swatch-chip" id="swatch-hex">#6D28D9</span>
        <span class="contrast-badge" id="contrast-badge">White text · 7.1:1 AAA</span>
      </div>
      <div class="card-body">
        <h2 id="swatch-title">Prismatic Violet</h2>
        <p>Edit HTML, CSS, or JS on the left to test components live inside the isolated sandbox.</p>
        <div class="actions">
          <button type="button" class="primary-btn" id="inspect-btn">Log Specimen Tokens</button>
          <span class="meta-note" id="meta-note">Ready in isolated iframe</span>
        </div>
      </div>
    </section>
  </main>
</body>
</html>`,
  'styles.css': `:root {
  --portal-bg: #F8FAFC;
  --portal-surface: #FFFFFF;
  --portal-surface-muted: #F1F5F9;
  --portal-border: #CBD5E1;
  --portal-ink: #0F172A;
  --portal-muted: #475569;
  --portal-accent: #6D28D9;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  background: var(--portal-bg);
  color: var(--portal-ink);
  min-height: 100vh;
  padding: 24px;
  display: grid;
  place-items: center;
}

.specimen-shell {
  width: min(680px, 100%);
  background: var(--portal-surface);
  border: 1px solid var(--portal-border);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06);
  display: grid;
  gap: 18px;
}

.specimen-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.eyebrow {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--portal-accent);
  margin-bottom: 4px;
}

h1 {
  font-size: 20px;
  letter-spacing: -0.02em;
}

.accent-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill,
.primary-btn {
  appearance: none;
  border: 1px solid var(--portal-border);
  background: var(--portal-surface-muted);
  color: var(--portal-ink);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
}

.pill.active,
.primary-btn {
  background: var(--portal-accent);
  border-color: var(--portal-accent);
  color: #FFFFFF;
}

.preview-card {
  border: 1px solid var(--portal-border);
  border-radius: 16px;
  overflow: hidden;
  background: var(--portal-surface);
}

.swatch-banner {
  height: 116px;
  padding: 14px 16px;
  background: var(--portal-accent);
  color: #FFFFFF;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  transition: background 180ms ease;
}

.swatch-chip,
.contrast-badge {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.28);
  color: #FFFFFF;
}

.card-body {
  padding: 18px;
  display: grid;
  gap: 10px;
}

.card-body h2 {
  font-size: 16px;
}

.card-body p {
  font-size: 13px;
  color: var(--portal-muted);
  line-height: 1.5;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 4px;
}

.meta-note {
  font-size: 12px;
  color: var(--portal-muted);
}`,
  'app.js': `const banner = document.getElementById('swatch-banner');
const hexLabel = document.getElementById('swatch-hex');
const titleLabel = document.getElementById('swatch-title');
const contrastBadge = document.getElementById('contrast-badge');
const metaNote = document.getElementById('meta-note');

function relativeLuminance(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastOnBg(hex) {
  const lum = relativeLuminance(hex);
  const onWhite = 1.05 / (lum + 0.05);
  const onInk = (lum + 0.05) / 0.068;
  return onWhite >= onInk
    ? { fg: '#FFFFFF', text: 'White text · ' + onWhite.toFixed(1) + ':1' }
    : { fg: '#0F172A', text: 'Dark text · ' + onInk.toFixed(1) + ':1' };
}

function applySpecimen(hex, name) {
  document.documentElement.style.setProperty('--portal-accent', hex);
  if (banner) banner.style.background = hex;
  if (hexLabel) hexLabel.textContent = hex;
  if (titleLabel) titleLabel.textContent = name;
  const pair = contrastOnBg(hex);
  if (contrastBadge) contrastBadge.textContent = pair.text;
}

document.querySelectorAll('[data-hex]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-hex]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const hex = btn.getAttribute('data-hex') || '#6D28D9';
    const name = btn.getAttribute('data-name') || 'Specimen';
    applySpecimen(hex, name);
    console.log('Switched specimen:', name, hex);
  });
});

document.getElementById('inspect-btn')?.addEventListener('click', () => {
  const active = hexLabel?.textContent || '#6D28D9';
  const name = titleLabel?.textContent || 'Prismatic Violet';
  if (metaNote) metaNote.textContent = 'Logged ' + active + ' to sandbox console';
  console.log('Specimen token snapshot:', { name, hex: active });
});

applySpecimen('#6D28D9', 'Prismatic Violet');
console.log('Prizm Sandbox ready.');`,
});

export const DEFAULT_STYLESHEET_FILES: Readonly<Record<StylesheetFileKey, string>> = Object.freeze({
  'tokens.css': `:root {
  --portal-bg: #F8FAFC;
  --portal-surface: #FFFFFF;
  --portal-surface-muted: #F1F5F9;
  --portal-border: #CBD5E1;
  --portal-ink: #0F172A;
  --portal-muted: #475569;
  --portal-accent: #6D28D9;
  --portal-cyan: #0EA5E9;
  --portal-emerald: #10B981;
  --portal-rose: #F43F5E;
}`,
  'tokens.scss': `$portal-bg: #F8FAFC;
$portal-surface: #FFFFFF;
$portal-surface-muted: #F1F5F9;
$portal-border: #CBD5E1;
$portal-ink: #0F172A;
$portal-muted: #475569;
$portal-accent: #6D28D9;
$portal-cyan: #0EA5E9;
$portal-emerald: #10B981;
$portal-rose: #F43F5E;`,
  'tailwind.css': `@theme {
  --color-portal-bg: #F8FAFC;
  --color-portal-surface: #FFFFFF;
  --color-portal-muted: #F1F5F9;
  --color-portal-border: #CBD5E1;
  --color-portal-ink: #0F172A;
  --color-portal-accent: #6D28D9;
  --color-portal-cyan: #0EA5E9;
  --color-portal-emerald: #10B981;
  --color-portal-rose: #F43F5E;
}`,
});

const CONSOLE_PROXY_SCRIPT = `(function () {
  function serializeArg(val) {
    if (typeof val === 'string') return val;
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (val instanceof Error) return val.stack || (val.name + ': ' + val.message);
    if (typeof val === 'object') {
      try {
        return JSON.stringify(val);
      } catch (e) {
        return String(val);
      }
    }
    return String(val);
  }
  function emit(level, args) {
    try {
      var text = Array.prototype.slice.call(args).map(serializeArg).join(' ');
      window.parent.postMessage({ type: 'prizm-portal-console', level: level, text: text }, '*');
    } catch (e) {
      // ignore postMessage errors in sandbox
    }
  }
  ['log', 'info', 'warn', 'error'].forEach(function (lvl) {
    var orig = console[lvl] ? console[lvl].bind(console) : null;
    console[lvl] = function () {
      emit(lvl === 'info' ? 'log' : lvl, arguments);
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function (ev) {
    emit('error', [ev && ev.message ? ev.message : 'Uncaught script error']);
  });
  window.addEventListener('unhandledrejection', function (ev) {
    var reason = ev && ev.reason ? ev.reason : 'Unhandled promise rejection';
    emit('error', [reason]);
  });
})();`;

function escapeHtmlText(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeCssForStyleTag(css: string): string {
  return String(css ?? '')
    .replace(/<\/style/gi, '\\3c /style')
    .replace(/<\/?([a-zA-Z!/])/g, (match) => `\\3c ${match.slice(1)}`);
}

function sanitizeJsForScriptTag(js: string): string {
  return String(js ?? '').replace(/<\/script/gi, '<\\/script');
}

/**
 * Guarantees a complete 3-key file map (`index.html`/`styles.css`/`app.js` for 'web',
 * `tokens.css`/`tokens.scss`/`tailwind.css` for 'stylesheet') while preserving explicit empty strings.
 */
export function normalizeDraftFiles(
  mode: PortalIdeDraftMode,
  files?: Record<string, unknown> | null
): Record<string, string> {
  const input = files && typeof files === 'object' && !Array.isArray(files) ? files : {};
  if (mode === 'code') {
    const key = Object.keys(input).find((k) => IDE_LANGUAGE_FILES.has(k) && typeof input[k] === 'string');
    return key ? { [key]: input[key] as string } : { ...DEFAULT_CODE_FILES };
  }
  const defaults = mode === 'stylesheet' ? DEFAULT_STYLESHEET_FILES : DEFAULT_WEB_FILES;
  const keys = mode === 'stylesheet' ? STYLESHEET_FILE_KEYS : WEB_FILE_KEYS;

  const out: Record<string, string> = {};
  for (const key of keys) {
    const candidate = input[key];
    out[key] = typeof candidate === 'string' ? candidate : defaults[key as keyof typeof defaults];
  }
  return out;
}

/**
 * Builds an isolated HTML srcDoc document combining HTML, CSS, JS, and a postMessage console proxy
 * safe for `<iframe sandbox="allow-scripts">` (never requires same-origin access).
 */
export function buildSandboxSrcDoc(webFiles: Record<string, string | undefined>): string {
  const html = typeof webFiles?.['index.html'] === 'string'
    ? webFiles['index.html']
    : DEFAULT_WEB_FILES['index.html'];
  const safeCss = sanitizeCssForStyleTag(
    typeof webFiles?.['styles.css'] === 'string' ? webFiles['styles.css'] : ''
  );
  const safeJs = sanitizeJsForScriptTag(
    typeof webFiles?.['app.js'] === 'string' ? webFiles['app.js'] : ''
  );

  const proxyTag = `<script data-prizm-console-proxy>\n${CONSOLE_PROXY_SCRIPT}\n${SANDBOX_FORM_SHIM}\n</script>`;
  const styleTag = `<style data-prizm-sandbox-style>\n${safeCss}\n</style>`;
  const scriptTag = `<script data-prizm-sandbox-script>\n${safeJs}\n</script>`;

  const hasHeadClose = /<\/head>/i.test(html);
  const hasBodyClose = /<\/body>/i.test(html);

  if (hasHeadClose || hasBodyClose) {
    let doc = html;
    if (/<head\b[^>]*>/i.test(doc)) {
      doc = doc.replace(/<head\b[^>]*>/i, (match) => `${match}\n${proxyTag}`);
    } else if (hasHeadClose) {
      doc = doc.replace(/<\/head>/i, () => `${proxyTag}\n</head>`);
    } else {
      doc = `${proxyTag}\n${doc}`;
    }

    if (hasHeadClose) {
      doc = doc.replace(/<\/head>/i, () => `${styleTag}\n</head>`);
    } else if (hasBodyClose) {
      doc = doc.replace(/<\/body>/i, () => `${styleTag}\n</body>`);
    } else {
      doc = `${styleTag}\n${doc}`;
    }

    if (hasBodyClose) {
      doc = doc.replace(/<\/body>/i, () => `${scriptTag}\n</body>`);
    } else {
      doc = `${doc}\n${scriptTag}`;
    }
    return doc;
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${proxyTag}
  ${styleTag}
</head>
<body>
${html}
${scriptTag}
</body>
</html>`;
}

interface ParsedCssToken {
  name: string;
  value: string;
}

function parseCssCustomProperties(cssText: string): ParsedCssToken[] {
  const tokens: ParsedCssToken[] = [];
  const seen = new Set<string>();
  const uncommented = String(cssText ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /--([a-zA-Z0-9_-]+)\s*:\s*([^;{}\n]+)/g;
  let match: RegExpExecArray | null = null;
  while ((match = re.exec(uncommented)) !== null && tokens.length < 48) {
    const name = match[1].trim();
    const value = match[2].trim();
    if (!name || !value || seen.has(name)) continue;
    seen.add(name);
    tokens.push({ name, value });
  }
  return tokens;
}

function countPatternMatches(text: string, regex: RegExp): number {
  const matches = String(text ?? '').match(regex);
  return matches ? matches.length : 0;
}

/**
 * Renders a safe daylight token preview document from Stylesheet Studio files (`tokens.css`, `tokens.scss`, `tailwind.css`),
 * neutralizing any `</style>` or `<script>` breakout attempts and omitting runtime scripts entirely.
 */
export function buildStylesheetPreviewHtml(sheetFiles: Record<string, string | undefined>): string {
  const tokensCss = typeof sheetFiles?.['tokens.css'] === 'string'
    ? sheetFiles['tokens.css']
    : DEFAULT_STYLESHEET_FILES['tokens.css'];
  const tokensScss = typeof sheetFiles?.['tokens.scss'] === 'string' ? sheetFiles['tokens.scss'] : '';
  const tailwindCss = typeof sheetFiles?.['tailwind.css'] === 'string' ? sheetFiles['tailwind.css'] : '';

  const safeSheetCss = sanitizeCssForStyleTag(tokensCss);
  const parsedTokens = parseCssCustomProperties(tokensCss);
  const scssVarCount = countPatternMatches(tokensScss, /^\s*\$[a-zA-Z0-9_-]+\s*:/gm);
  const tailwindVarCount = countPatternMatches(tailwindCss, /--[a-zA-Z0-9_-]+\s*:/g);

  const tokenCardsHtml = parsedTokens.length
    ? parsedTokens
        .map((tok) => {
          const safeName = escapeHtmlText(tok.name);
          const safeValue = escapeHtmlText(tok.value);
          return `<div class="tok-card">
            <div class="tok-swatch" style="background: var(--${safeName}, #E2E8F0);"></div>
            <div class="tok-meta">
              <div class="tok-name">--${safeName}</div>
              <div class="tok-val">${safeValue}</div>
            </div>
          </div>`;
        })
        .join('\n')
    : `<div class="empty-note">Define CSS custom properties inside <code>:root { --token: #6D28D9; }</code> in <strong>tokens.css</strong> to preview live swatches.</div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Stylesheet Token Preview</title>
  <style data-prizm-user-tokens>
${safeSheetCss}
  </style>
  <style data-prizm-sheet-specimen>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background: var(--portal-bg, var(--bg, var(--background, #F8FAFC)));
      color: var(--portal-ink, var(--ink, var(--text, #0F172A)));
      padding: 20px;
      line-height: 1.5;
    }
    .sheet-wrap {
      max-width: 780px;
      margin: 0 auto;
      display: grid;
      gap: 16px;
    }
    .specimen-panel {
      background: var(--portal-surface, var(--surface, #FFFFFF));
      border: 1px solid var(--portal-border, var(--border, #CBD5E1));
      border-radius: 16px;
      padding: 20px;
      display: grid;
      gap: 14px;
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.05);
    }
    .specimen-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .specimen-title {
      font-size: 16px;
      font-weight: 700;
    }
    .specimen-sub {
      font-size: 12px;
      color: var(--portal-muted, var(--muted, var(--text-secondary, #475569)));
    }
    .pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .btn-primary {
      border: none;
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      background: var(--portal-accent, var(--accent, var(--primary, #6D28D9)));
      color: #FFFFFF;
    }
    .btn-secondary {
      border: 1px solid var(--portal-border, var(--border, #CBD5E1));
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      background: var(--portal-surface-muted, var(--panel, #F1F5F9));
      color: var(--portal-ink, var(--ink, var(--text, #0F172A)));
    }
    .badge-accent {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      background: var(--portal-surface-muted, #F1F5F9);
      color: var(--portal-accent, var(--accent, #6D28D9));
      border: 1px solid var(--portal-border, #CBD5E1);
    }
    .tok-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 10px;
    }
    .tok-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      border-radius: 12px;
      background: var(--portal-surface, #FFFFFF);
      border: 1px solid var(--portal-border, #CBD5E1);
    }
    .tok-swatch {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: 1px solid rgba(15, 23, 42, 0.14);
      flex-shrink: 0;
    }
    .tok-meta { min-width: 0; }
    .tok-name {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
      word-break: break-all;
    }
    .tok-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: var(--portal-muted, #475569);
      word-break: break-all;
    }
    .empty-note {
      font-size: 12px;
      color: var(--portal-muted, #475569);
      padding: 12px;
      border-radius: 10px;
      background: var(--portal-surface-muted, #F1F5F9);
    }
  </style>
</head>
<body>
  <main class="sheet-wrap">
    <section class="specimen-panel">
      <div class="specimen-top">
        <div>
          <div class="specimen-title">Live Stylesheet Token Specimen</div>
          <div class="specimen-sub">${parsedTokens.length} CSS custom properties · ${scssVarCount} SCSS vars · ${tailwindVarCount} Tailwind @theme tokens</div>
        </div>
        <span class="badge-accent">Daylight Token Preview</span>
      </div>
      <div class="pill-row">
        <span class="btn-primary">Primary Surface Action</span>
        <span class="btn-secondary">Muted Surface Control</span>
      </div>
    </section>
    <section class="tok-grid">
      ${tokenCardsHtml}
    </section>
  </main>
</body>
</html>`;
}

function isValidDraftCandidate(candidate: unknown): candidate is PortalIdeDraft {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return false;
  }
  const d = candidate as Record<string, any>;
  if (d.mode !== 'web' && d.mode !== 'stylesheet' && d.mode !== 'code') {
    return false;
  }
  if (!d.files || typeof d.files !== 'object' || Array.isArray(d.files)) {
    return false;
  }
  const entries = Object.entries(d.files);
  if (entries.length === 0) {
    return false;
  }
  return entries.some(([, val]) => typeof val === 'string');
}

function cloneNormalizedDraft(draft: PortalIdeDraft): PortalIdeDraft {
  const itemId =
    typeof draft.itemId === 'string' && draft.itemId.trim() ? draft.itemId.trim() : '__scratch__';
  const normalized: PortalIdeDraft = {
    itemId,
    mode: draft.mode,
    files: normalizeDraftFiles(draft.mode, draft.files),
    updatedAt: typeof draft.updatedAt === 'string' ? draft.updatedAt : '',
  };
  if (typeof draft.id === 'string' && draft.id.trim()) {
    normalized.id = draft.id.trim();
  }
  return normalized;
}

/**
 * Resolves the newest valid draft between consent-exempt localStorage state and Cloudflare D1 remote state.
 */
export function mergeLatestDraft(
  localDraft: unknown,
  remoteDraft: unknown
): PortalIdeDraft | null {
  const validLocal = isValidDraftCandidate(localDraft) ? cloneNormalizedDraft(localDraft) : null;
  const validRemote = isValidDraftCandidate(remoteDraft) ? cloneNormalizedDraft(remoteDraft) : null;

  if (!validLocal && !validRemote) return null;
  if (!validLocal) return validRemote;
  if (!validRemote) return validLocal;

  const localMs = Date.parse(validLocal.updatedAt || '');
  const remoteMs = Date.parse(validRemote.updatedAt || '');

  if (!Number.isFinite(localMs) && !Number.isFinite(remoteMs)) {
    return validRemote;
  }
  if (!Number.isFinite(localMs)) {
    return validRemote;
  }
  if (!Number.isFinite(remoteMs)) {
    return validLocal;
  }
  return localMs > remoteMs ? validLocal : validRemote;
}

/**
 * Folds a three-file web draft (index.html, styles.css, app.js) into one HTML page, for scratch work
 * saved before the IDE dropped its Web sandbox mode. The CSS goes in a <style> and the JS in a <script>.
 */
export function webDraftToSinglePage(webFiles: Record<string, string | undefined>): string {
  const html = typeof webFiles['index.html'] === 'string' ? webFiles['index.html'] : '';
  const css = (webFiles['styles.css'] ?? '').trim();
  const js = (webFiles['app.js'] ?? '').trim();
  const styleTag = css ? `<style>\n${sanitizeCssForStyleTag(css)}\n</style>` : '';
  const scriptTag = js ? `<script>\n${sanitizeJsForScriptTag(js)}\n</script>` : '';
  let doc = html;
  if (styleTag) {
    doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, () => `${styleTag}\n</head>`) : `${styleTag}\n${doc}`;
  }
  if (scriptTag) {
    doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, () => `${scriptTag}\n</body>`) : `${doc}\n${scriptTag}`;
  }
  return doc;
}
