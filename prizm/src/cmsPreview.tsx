import type { Root } from 'react-dom/client';
import about from '../content/pages/about.json';
import colorHome from '../content/pages/color-home.json';
import credits from '../content/pages/credits.json';
import designHome from '../content/pages/design-home.json';
import faq from '../content/pages/faq.json';
import home from '../content/pages/home.json';
import notFound from '../content/pages/not-found.json';
import pricing from '../content/pages/pricing.json';
import privacy from '../content/pages/privacy.json';
import terms from '../content/pages/terms.json';
import footer from '../content/site/footer.json';
import App from './App.tsx';
import { connectCmsPreview, replaceContents } from './cmsPreviewClient.ts';

// The content files the editor (/cms/) can show live, by the name each has in public/cms/config.yml.
const files: Record<string, object> = {
  about, 'color-home': colorHome, credits, 'design-home': designHome, faq, footer, home, 'not-found': notFound, pricing, privacy, terms,
};

export function startPreview(root: Root) {
  let version = 0;
  connectCmsPreview(({ file = '', data }) => {
    if (!files[file]) return;
    replaceContents(files[file], data);
    // A new key redraws every part, also the ones that would skip a render because their props did not change.
    root.render(<App key={++version} />);
  });
}
