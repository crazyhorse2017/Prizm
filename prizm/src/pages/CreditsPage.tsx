import { LegalPage } from '../components/legal/LegalPage.tsx';
import type { LegalSection } from '../components/legal/LegalPage.tsx';
import { MONACO_VERSION } from './developer-portal/MonacoCodeEditor.tsx';
import { CLAUDE_SKILLS, LEARNING_GROUPS } from '../data/creditResources.ts';
import type { CreditLink } from '../data/creditResources.ts';

/**
 * Credits (/credits): the open-source code, fonts and services Prizm is built on. Licenses come from
 * package-lock.json (re-check them when dependencies change); services match the Privacy page.
 */

const LAST_UPDATED = 'December 11, 2026';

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
  ['Patrick Hand', 'https://fonts.google.com/specimen/Patrick+Hand', 'SIL Open Font License 1.1', 'All text outside the Developer Portal'],
  ['Radio Canada Big', 'https://fonts.google.com/specimen/Radio+Canada+Big', 'SIL Open Font License 1.1', 'Characters Patrick Hand lacks'],
  ['Radio Canada', 'https://fonts.google.com/specimen/Radio+Canada', 'SIL Open Font License 1.1', 'Characters Patrick Hand lacks'],
  ['JetBrains Mono', 'https://www.jetbrains.com/lp/mono/', 'SIL Open Font License 1.1', 'Code, color values and the Developer Portal'],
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

/** The site a link goes to ("developer.mozilla.org"); the label already names the page. */
const linkHost = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** One quiet bordered button per link: its name, and a grey line saying where it goes or what it is. */
function LinkList({ links, note = (href) => linkHost(href) }: { links: readonly CreditLink[]; note?: (href: string, i: number) => string }) {
  return (
    <ul>
      {links.map(([label, href], i) => (
        <li key={href}>
          <a className="doc-link" href={href} target="_blank" rel="noopener noreferrer">
            {label}
            <span className="sr-only"> (opens in a new tab)</span>
            <span className="doc-link__note">{note(href, i)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** A credit list as buttons, with "what it does, license" as the grey line. */
function CreditList({ rows }: { rows: readonly Credit[] }) {
  return (
    <div className="doc-links">
      <LinkList links={rows.map(([name, href]) => [name, href] as const)} note={(_, i) => `${rows[i][3]}, ${rows[i][2]}`} />
    </div>
  );
}

/**
 * The page's mark: a quill drawn for Prizm, after Lucide's feather. A notched vane on a long shaft,
 * three barbs, and the line it has just written under the nib in the Swiss-red mark.
 */
function CreditsQuill() {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(45 60 60)">
        <path
          d="M60 10C72 20 80 34 80 44L73 48L80 52C79 66 72 78 60 86C46 80 40 70 40 60L46 56L40 52C40 36 47 20 60 10Z"
          strokeWidth="2.5"
        />
        <path d="M60 22V112" strokeWidth="2.5" />
        <path d="M60 36L48 44M60 66L46 73M60 60L72 66" strokeWidth="1.5" />
      </g>
      <path className="credits-quill__line" d="M16 106C30 101 44 108 58 103C66 100 72 102 78 104" strokeWidth="2.5" />
    </svg>
  );
}

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'code',
    title: 'Open-source code',
    body: (
      <>
        <p>Prizm runs on these open-source projects. Each one keeps its own license and copyright.</p>
        <CreditList rows={CODE} />
      </>
    ),
  },
  {
    id: 'fonts',
    title: 'Fonts',
    body: <CreditList rows={FONTS} />,
  },
  {
    id: 'services',
    title: 'Services',
    body: (
      <>
        <p>These companies run parts of Prizm. Listing them here doesn&apos;t mean they endorse it.</p>
        <div className="doc-links">
          <LinkList links={SERVICES.map(([name, href]) => [name, href] as const)} note={(_, i) => SERVICES[i][2]} />
        </div>
      </>
    ),
  },
  {
    id: 'learning',
    title: 'Learning resources',
    body: (
      <>
        <p>The documentation, references and practice sites Prizm was learned from and built with.</p>
        <div className="doc-links">
          {LEARNING_GROUPS.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <LinkList links={group.links} />
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: 'claude-skills',
    title: 'Claude skills',
    body: (
      <>
        <p>Skill collections for Claude, by these authors, that shaped how Prizm is designed, written and tested.</p>
        <div className="doc-links">
          <LinkList links={CLAUDE_SKILLS} />
        </div>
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
      intro={<p>The open-source code, fonts and services Prizm is built with, and the guides it was learned from.</p>}
      mark={<CreditsQuill />}
      sections={SECTIONS}
    />
  );
}
