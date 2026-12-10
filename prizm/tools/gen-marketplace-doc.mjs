// Regenerates MARKETPLACE_CATALOG.md from src/data/marketplaceCatalog.ts.
// Run from prizm/: node tools/gen-marketplace-doc.mjs  (Node 23.6+ strips the TypeScript types itself)
import { writeFileSync } from 'node:fs';
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_PRODUCTS,
  MARKETPLACE_STATUS_LABELS,
} from '../src/data/marketplaceCatalog.ts';

const cell = (s) => String(s).replaceAll('|', '\\|');
const out = [];
const published = MARKETPLACE_PRODUCTS.filter((p) => p.status === 'published');

out.push(
  '# Marketplace catalog',
  '',
  '_Generated from `src/data/marketplaceCatalog.ts` by `node tools/gen-marketplace-doc.mjs`. Edit the data file, not this one._',
  '',
  `The canonical catalog is the 120-product list the owner supplied on 2026-12-10: eight categories, 15 products each. Names and descriptions are copied word for word. ${published.length} of the 120 ship today through an existing portal bundle; the rest are listed in the Marketplace as **Planned** with no price and no buy button.`,
  '',
  '## Status meanings',
  '',
  '| Status | Shown as | Meaning |',
  '|---|---|---|',
  `| cataloged | ${MARKETPLACE_STATUS_LABELS.cataloged} | In the catalog only. No files exist. |`,
  `| designed | ${MARKETPLACE_STATUS_LABELS.designed} | Spec and API written, no working code. |`,
  `| in-development | ${MARKETPLACE_STATUS_LABELS['in-development']} | Code started, not usable yet. |`,
  `| implemented | ${MARKETPLACE_STATUS_LABELS.implemented} | Works, but not covered by tests. |`,
  `| tested | ${MARKETPLACE_STATUS_LABELS.tested} | Tested, not on sale yet. |`,
  `| published | ${MARKETPLACE_STATUS_LABELS.published} | Downloadable from the portal today. "Gaps" lists what the bundle still lacks compared with the description. |`,
  '',
  'Pricing: existing bundles keep their current one-off prices and are included with Pro. Planned products have no price until the owner approves one.',
  ''
);

for (const c of MARKETPLACE_CATEGORIES) {
  const rows = MARKETPLACE_PRODUCTS.filter((p) => p.category === c.id);
  out.push(`## ${c.label} (${rows.length})`, '', '| # | Product | Id | Status | Bundle | Gaps | Description |', '|---|---|---|---|---|---|---|');
  rows.forEach((p, i) => {
    out.push(
      `| ${i + 1} | ${cell(p.name)} | \`${p.id}\` | ${MARKETPLACE_STATUS_LABELS[p.status]} | ${p.liveItemId ? `\`${p.liveItemId}\`` : ''} | ${cell(p.gaps ?? '')} | ${cell(p.description)} |`
    );
  });
  out.push('');
}

out.push(
  '## Earlier releases (not part of the 120)',
  '',
  'These portal bundles existed before the catalog. They stay on sale under "Earlier releases" so past buyers keep access, and they do not count toward the 120. Each is a candidate starting point for a catalog product:',
  '',
  '| Bundle id | Could feed |',
  '|---|---|',
  '| `prizm-swatch-studio` | Advanced Color Picker |',
  '| `prizm-color-wheel-widget` | Advanced Color Picker, Palette Generation Algorithm |',
  '| `prizm-gradient-css-card` | Prizm Gradient Engine |',
  '| `prizm-wcag-contrast-matrix` | WCAG Contrast Calculation Utility, Prizm Accessibility Toolkit |',
  '| `prizm-react-hooks-pack` | Prizm React Toolkit |',
  '| `prizm-css-vars-engine` | Prizm Color SDK |',
  '| `prizm-tailwind-v4-plugin` | Tailwind CSS Design Starter, Token Sync CLI |',
  '| `prizm-cvd-filter-lib` | Prizm Accessibility Toolkit |',
  '| `prizm-badge-system-kit` | Prizm UI Utilities |',
  '| `prizm-image-palette-extractor` | Palette Extractor CLI, Prizm Image Palette Extractor |',
  ''
);

writeFileSync(new URL('../MARKETPLACE_CATALOG.md', import.meta.url), out.join('\n'));
console.log(`Wrote MARKETPLACE_CATALOG.md: ${MARKETPLACE_PRODUCTS.length} products, ${published.length} available.`);
