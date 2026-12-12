/**
 * Pro's Developer Marketplace allowance (owner decision 2026-12-10).
 *
 * Pro members add up to 5 new items to their library in any 30 days. An item added ("claimed") stays
 * theirs after Pro ends, like a purchase; re-opening or re-downloading it is always free. Staff with
 * unlimited entitlements skip the allowance. Every file served is stamped with a licence header.
 */

export const PRO_ITEMS_PER_WINDOW = 5;
export const ALLOWANCE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const PROJECT_NAME_MAX = 80;

export type AllowanceState = { limit: number; used: number; remaining: number; nextFreeAt: string | null };

/** How much of the allowance is left, from the times of the account's claims. */
export function allowanceState(claimTimes: readonly string[], nowMs: number): AllowanceState {
  const inWindow = claimTimes
    .map((t) => Date.parse(t))
    .filter((t) => Number.isFinite(t) && t <= nowMs && nowMs - t < ALLOWANCE_WINDOW_MS)
    .sort((a, b) => a - b);
  const used = inWindow.length;
  const remaining = Math.max(0, PRO_ITEMS_PER_WINDOW - used);
  // When the allowance is used up, the oldest claim in the window frees a slot when it ages out.
  const nextFreeAt = remaining === 0 && used > 0 ? new Date(inWindow[used - PRO_ITEMS_PER_WINDOW] + ALLOWANCE_WINDOW_MS).toISOString() : null;
  return { limit: PRO_ITEMS_PER_WINDOW, used, remaining, nextFreeAt };
}

/** A project name as typed, trimmed and cleaned; null when empty or too long. */
export function cleanProjectName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.replace(/[\u0000-\u001f\u007f*/<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return name && name.length <= PROJECT_NAME_MAX ? name : null;
}

/** The licence ID for one account and item; the same inputs always give the same ID, so it can be traced. */
export async function licenceIdFor(userId: string, itemId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`prizm-licence:${userId}:${itemId}`));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return `PZL-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`.toUpperCase();
}

const BLOCK_COMMENT_EXT = /\.(css|scss|js|mjs|cjs|jsx|ts|tsx)$/i;
const MARKUP_COMMENT_EXT = /\.(html|htm|md|svg)$/i;

const clean = (l: string) => l.replace(/\*\/|-->|[\r\n]/g, '').trim();

/**
 * Puts the item's label ("Color Picker - Prizm") and the licence lines at the top of a file as comments
 * that change nothing about how it runs. CSS/JS use a /*! block, which minifiers keep. HTML also gets a
 * prizm-licence meta tag in its head. A shebang or doctype stays first; JSON and unknown types (no comment
 * syntax) are returned unchanged.
 */
export function stampLicenceHeader(fileName: string, content: string, lines: readonly string[], label = ''): string {
  const text = lines.map(clean).filter(Boolean);
  const name = clean(label);
  let header = '';
  if (BLOCK_COMMENT_EXT.test(fileName)) {
    header = `${name ? `/* ${name} */\n` : ''}/*!\n${text.map((l) => ` * ${l}`).join('\n')}\n */\n`;
  } else if (MARKUP_COMMENT_EXT.test(fileName)) {
    header = `${name ? `<!-- ${name} -->\n` : ''}<!--\n${text.map((l) => `  ${l}`).join('\n')}\n-->\n`;
  }
  if (!header) return content;
  const licenceId = /PZL-[A-Z0-9-]+/.exec(text.join(' '))?.[0];
  const body = licenceId ? watermarkBody(fileName, content, licenceId) : content;
  const lead = /^(#![^\n]*\n|<!doctype[^>]*>\s*\n|<\?xml[^>]*\?>\s*\n)/i.exec(body);
  return lead ? lead[0] + header + body.slice(lead[0].length) : header + body;
}

// Top-level lines where a whole-line comment can go without changing the code.
const JS_TOP_LINE = /^(?:export |function |async function |const |let |class |document\.|window\.|\/\/ )/;
const CSS_TOP_LINE = /^(?:[.#:@a-z*\[]|\/\* )/i;

/**
 * Watermarks inside the file, so deleting the top comment does not remove them: a licence comment
 * near the middle of code and stylesheets, before </body> in HTML (plus a meta tag in its head), and an
 * unused --prizm-licence custom property at the end of stylesheets, which survives comment stripping.
 */
function watermarkBody(fileName: string, content: string, licenceId: string): string {
  const mark = `Prizm licence ${licenceId}`;
  if (/\.html?$/i.test(fileName)) {
    return content
      .replace(/<head\b[^>]*>/i, (tag) => `${tag}\n  <meta name="prizm-licence" content="${licenceId}" />`)
      .replace(/<\/body>/i, (tag) => `<!-- ${mark} -->\n${tag}`);
  }
  const isCss = /\.(css|scss)$/i.test(fileName);
  if (!isCss && !BLOCK_COMMENT_EXT.test(fileName)) return content;
  const lines = content.split('\n');
  const top = isCss ? CSS_TOP_LINE : JS_TOP_LINE;
  let at = -1;
  for (let i = 1; i < lines.length; i++) {
    if (top.test(lines[i]) && (at < 0 || Math.abs(i - lines.length / 2) < Math.abs(at - lines.length / 2))) at = i;
  }
  if (at > 0) lines.splice(at, 0, isCss ? `/* ${mark} */` : `// ${mark}`);
  // A script with no top-level line (one wrapped in a function, a one-line .d.ts) carries the mark at its end
  else if (!isCss) lines.push(`// ${mark}`);
  let out = lines.join('\n');
  if (isCss) out = `${out.replace(/\s*$/, '')}\n\n:root { --prizm-licence: "${licenceId}"; }\n`;
  return out;
}

/** 8 hex characters from FNV-1a: stable for one input, different across items. */
function fnv8(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * The item's canary marks: the same in every copy of one item, different between items, and dressed
 * as ordinary code so they are not stripped with the licence comments. Finding one in someone else's
 * code shows which Prizm item it came from (canaryMarksFor lists them).
 */
export function canaryMarksFor(itemId: string): { cssVar: string; htmlAttr: string; gitHead: string } {
  const h = fnv8(`prizm-canary:${itemId}`);
  return {
    cssVar: `--tint-shift: 0.${String(parseInt(h, 16) % 100000).padStart(5, '0')}deg;`,
    htmlAttr: `data-build="${h}"`,
    gitHead: [0, 1, 2, 3, 4].map((i) => fnv8(`prizm-canary:${itemId}:${i}`)).join(''),
  };
}

/** Puts the item's canary into a file: an unused custom property in the first CSS rule, a build attribute on <html>, a gitHead in package.json. */
export function addItemCanary(fileName: string, content: string, itemId: string): string {
  const marks = canaryMarksFor(itemId);
  if (/\.(css|scss)$/i.test(fileName)) {
    return content.replace(/^([^@\s/][^{\n]*\{)[ \t]*$/m, (rule) => `${rule}\n  ${marks.cssVar}`);
  }
  if (/\.html?$/i.test(fileName)) return content.replace(/<html\b/i, (tag) => `${tag} ${marks.htmlAttr}`);
  if (/(^|\/)package\.json$/i.test(fileName)) {
    try {
      return JSON.stringify({ ...JSON.parse(content), gitHead: marks.gitHead }, null, 2);
    } catch {
      return content;
    }
  }
  return content;
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The product download: one standalone HTML file that opens in any browser. Web items (index.html +
 * styles.css + app.js) are inlined into a working page; everything else is shown as its source files.
 * Either way it carries the label, the licence comment and the meta tag.
 */
export function buildStandalonePreview(
  item: { title: string; label: string; files: Record<string, string>; installCommand?: string; preview?: string },
  lines: readonly string[],
  stampedFiles: Record<string, string>
): string {
  const f = item.files;
  let doc: string;
  if (item.preview) {
    doc = item.preview;
  } else if (typeof f['index.html'] === 'string') {
    // The inlined CSS and JS are the served (labelled and watermarked) versions when available.
    const css = (stampedFiles['styles.css'] ?? f['styles.css'] ?? '').replace(/<\/style/gi, '<\\/style');
    const js = (stampedFiles['app.js'] ?? f['app.js'] ?? '').replace(/<\/script/gi, '<\\/script');
    doc = f['index.html'];
    if (css) doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, () => `<style>\n${css}\n</style>\n</head>`) : `<style>\n${css}\n</style>\n${doc}`;
    if (js) doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, () => `<script>\n${js}\n</script>\n</body>`) : `${doc}\n<script>\n${js}\n</script>`;
  } else {
    const sections = Object.entries(stampedFiles)
      .map(([name, code]) => `  <section>\n    <h2>${escapeHtml(name)}</h2>\n    <pre><code>${escapeHtml(code)}</code></pre>\n  </section>`)
      .join('\n');
    const install = item.installCommand ? `  <p>Install: <code>${escapeHtml(item.installCommand)}</code></p>\n` : '';
    doc = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(item.title)}</title>
  <style>
    body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; color: #1d1d1f; }
    pre { background: #f4f4f6; padding: 1rem; overflow-x: auto; font-size: 0.85rem; }
  </style>
</head>
<body>
  <h1>${escapeHtml(item.title)}</h1>
${install}${sections}
</body>
</html>`;
  }
  return stampLicenceHeader('index.html', doc, lines, item.label);
}

export function licenceLines(info: { licenceId: string; username: string; project: string | null; kind: 'pro' | 'purchase' | 'staff' }): string[] {
  const how =
    info.kind === 'pro' ? 'added with Prizm Pro' : info.kind === 'purchase' ? 'bought individually' : 'Prizm staff copy';
  return [
    `Prizm Developer Marketplace licence ${info.licenceId}`,
    `Licensed to @${info.username} (${how})${info.project ? ` for the project "${info.project}"` : ''}.`,
    'Use it in your own and client projects. Do not resell, share or publish these source files.',
    'Terms: https://prizmstudios.app/terms#developer-portal',
  ];
}

/** README.md at the top of the product .zip: what the item is and what each part of the folder holds. */
export function buildBundleReadme(
  item: { title: string; label: string; description: string; files: Record<string, string>; installCommand?: string; preview?: string },
  lines: readonly string[]
): string {
  const runs = typeof item.files['index.html'] === 'string' || Boolean(item.preview);
  const parts = [
    `# ${item.title}`,
    '',
    item.description,
    '',
    "## What's in this folder",
    '',
    runs
      ? '- preview.html: the item working in one file. Open it in any browser.'
      : '- preview.html: every source file on one page, for reading in a browser.',
    `- source/: the original files (${Object.keys(item.files).join(', ')}), ready to copy into your project.`,
  ];
  if (item.installCommand) parts.push('', '## Install', '', '```', item.installCommand, '```');
  return stampLicenceHeader('README.md', `${parts.join('\n')}\n`, lines, item.label);
}
