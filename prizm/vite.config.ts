import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { parse as parseYaml } from 'yaml';

/**
 * Markdown files under content/ (written by Pages CMS) become modules exporting
 * { data, body }: the YAML front matter and the Markdown below it. Parsed at build time,
 * so no Markdown or YAML parser ships to the browser.
 */
function contentMarkdown(): Plugin {
  const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;
  return {
    name: 'prizm-content-markdown',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0].replace(/\\/g, '/');
      if (!file.endsWith('.md') || !file.includes('/content/')) return null;
      const match = FRONT_MATTER.exec(code);
      const data: unknown = match ? (parseYaml(match[1]) ?? {}) : {};
      const body = (match ? match[2] : code).trim();
      return { code: `export default ${JSON.stringify({ data, body })};`, map: null };
    },
  };
}

export default defineConfig({
  plugins: [
    contentMarkdown(),
    react(),
    tailwindcss(),
    cloudflare(),
  ],
});
