import { LegalPage, LegalTerm } from '../components/legal/LegalPage.tsx';
import type { LegalSection } from '../components/legal/LegalPage.tsx';
import { MONACO_VERSION } from './developer-portal/MonacoCodeEditor.tsx';

/**
 * Credits (/credits): the open-source code, fonts and services Prizm is built on. Licenses come from
 * package-lock.json (re-check them when dependencies change); services match the Privacy page.
 */

const LAST_UPDATED = 'December 10, 2026';

/** [name, link, license, what it is used for] */
type Credit = readonly [string, string, string, string];

const CODE: readonly Credit[] = [
  ['React and React DOM', 'https://react.dev', 'MIT', 'The interface'],
  ['Lucide', 'https://lucide.dev', 'ISC', 'Icons'],
  ['Monaco Editor', 'https://microsoft.github.io/monaco-editor/', 'MIT', `The Developer Portal code editor (version ${MONACO_VERSION})`],
  ['Vite', 'https://vite.dev', 'MIT', 'Building the site'],
  ['Tailwind CSS', 'https://tailwindcss.com', 'MIT', 'Styling'],
  ['TypeScript', 'https://www.typescriptlang.org', 'Apache 2.0', 'Type checking'],
  ['Wrangler and the Cloudflare Vite plugin', 'https://developers.cloudflare.com/workers/wrangler/', 'MIT or Apache 2.0', 'Running and deploying the backend'],
  ['Playwright', 'https://playwright.dev', 'Apache 2.0', 'Browser testing'],
];

const FONTS: readonly Credit[] = [
  ['Radio Canada Big', 'https://fonts.google.com/specimen/Radio+Canada+Big', 'SIL Open Font License 1.1', 'Headings'],
  ['Radio Canada', 'https://fonts.google.com/specimen/Radio+Canada', 'SIL Open Font License 1.1', 'Body text'],
  ['JetBrains Mono', 'https://www.jetbrains.com/lp/mono/', 'SIL Open Font License 1.1', 'Code and color values'],
];

/** [name, link, what it does for Prizm] */
const SERVICES: readonly (readonly [string, string, string])[] = [
  ['Cloudflare', 'https://www.cloudflare.com', 'Hosting, the database, email forwarding and the Turnstile sign-up check'],
  ['Stripe', 'https://stripe.com', 'Payments'],
  ['Brevo', 'https://www.brevo.com', 'Account emails'],
  ['Google Gemini', 'https://ai.google.dev', 'Prizm AI answers'],
  ['Google Fonts and jsDelivr', 'https://www.jsdelivr.com', 'Serving fonts and the code editor'],
  ['Google Analytics and Microsoft Clarity', 'https://clarity.microsoft.com', 'Usage statistics, only with your consent'],
];

function CreditTable({ rows, caption }: { rows: readonly Credit[]; caption: string }) {
  return (
    <div className="pr-scroll">
      <table className="doc-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">License</th>
            <th scope="col">Used for</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, href, license, use]) => (
            <tr key={name}>
              <th scope="row">
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {name}
                </a>
              </th>
              <td>{license}</td>
              <td>{use}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'code',
    title: 'Open-source code',
    body: (
      <>
        <p>Prizm runs on these open-source projects. Each one keeps its own license and copyright.</p>
        <CreditTable rows={CODE} caption="Open-source code" />
      </>
    ),
  },
  {
    id: 'fonts',
    title: 'Fonts',
    body: <CreditTable rows={FONTS} caption="Fonts" />,
  },
  {
    id: 'services',
    title: 'Services',
    body: (
      <>
        <p>These companies run parts of Prizm. Listing them here doesn&apos;t mean they endorse it.</p>
        <ul>
          {SERVICES.map(([name, href, use]) => (
            <li key={name}>
              <LegalTerm>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {name}
                </a>
                :
              </LegalTerm>{' '}
              {use}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  {
    id: 'made-by',
    title: 'Who makes Prizm',
    body: <p>Prizm Studios is designed and built independently. Thank you to everyone who reports bugs and shares their palettes.</p>,
  },
];

export function CreditsPage() {
  return (
    <LegalPage
      title="Credits"
      lastUpdated={LAST_UPDATED}
      intro={<p>The open-source code, fonts and services Prizm is built with.</p>}
      sections={SECTIONS}
    />
  );
}
