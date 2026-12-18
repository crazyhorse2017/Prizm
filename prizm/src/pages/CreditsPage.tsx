import { LegalPage } from '../components/legal/LegalPage.tsx';
import type { LegalSection } from '../components/legal/LegalPage.tsx';
import { Markdown } from '../components/content/Markdown.tsx';
import { contentList, fillTokens, formatContentDate } from '../utils/content.ts';
import { MONACO_VERSION } from './developer-portal/MonacoCodeEditor.tsx';
import credits from '../../content/pages/credits.json';

/**
 * Credits (/credits): the open-source code, fonts and services Prizm is built on. The wording and links
 * are in content/pages/credits.json, edited in Pages CMS. Licenses come from package-lock.json (re-check
 * them when dependencies change); services must match the Privacy page.
 */

interface CreditLink { label: string; url: string; note: string }

/** The site a link goes to ("developer.mozilla.org"); the label already names the page. */
function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** One quiet bordered button per link: its name, and a grey line saying where it goes or what it is. */
function LinkList({ links }: { links: readonly CreditLink[] }) {
  return (
    <ul>
      {links.map(({ label, url, note }) => (
        <li key={`${label} ${url}`}>
          <a className="doc-link" href={url} target="_blank" rel="noopener noreferrer">
            {label}
            <span className="sr-only"> (opens in a new tab)</span>
            <span className="doc-link__note">{note}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const tokens = { monaco_version: MONACO_VERSION };

/** A credit list as buttons, with "what it does, license" as the grey line. */
function creditLinks(items: readonly { name: string; url: string; purpose: string; license?: string }[]): CreditLink[] {
  return contentList(items).map((item) => {
    const purpose = fillTokens(item.purpose, tokens);
    return { label: item.name, url: item.url, note: item.license ? `${purpose}, ${item.license}` : purpose };
  });
}

function hostLinks(links: readonly { label: string; url: string }[]): CreditLink[] {
  return contentList(links).map((link) => ({ label: link.label, url: link.url, note: linkHost(link.url) }));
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

const { code, fonts, services, learning, claude_skills: skills, made_by: madeBy } = credits;

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'code',
    title: code.title,
    body: (
      <>
        <Markdown text={code.intro} />
        <div className="doc-links"><LinkList links={creditLinks(code.items)} /></div>
      </>
    ),
  },
  {
    id: 'fonts',
    title: fonts.title,
    body: <div className="doc-links"><LinkList links={creditLinks(fonts.items)} /></div>,
  },
  {
    id: 'services',
    title: services.title,
    body: (
      <>
        <Markdown text={services.intro} />
        <div className="doc-links"><LinkList links={creditLinks(services.items)} /></div>
      </>
    ),
  },
  {
    id: 'learning',
    title: learning.title,
    body: (
      <>
        <Markdown text={learning.intro} />
        <div className="doc-links">
          {contentList(learning.groups).map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <LinkList links={hostLinks(group.links)} />
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: 'claude-skills',
    title: skills.title,
    body: (
      <>
        <Markdown text={skills.intro} />
        <div className="doc-links"><LinkList links={hostLinks(skills.links)} /></div>
      </>
    ),
  },
  {
    id: 'made-by',
    title: madeBy.title,
    body: <Markdown text={madeBy.body} />,
  },
];

export function CreditsPage() {
  return (
    <LegalPage
      title={credits.title}
      lastUpdated={formatContentDate(credits.last_updated)}
      intro={<Markdown text={credits.intro} />}
      mark={<CreditsQuill />}
      sections={SECTIONS}
    />
  );
}
