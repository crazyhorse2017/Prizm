import type { ReactNode } from 'react';
import { SUPPORT_EMAIL } from '../../utils/contactEmails.ts';
import { Markdown } from '../content/Markdown.tsx';
import { contentList, fillTokens, formatContentDate } from '../../utils/content.ts';
import siteText from '../../../content/site/site.json';

/**
 * Shared layout for the Privacy Policy and Terms of Service pages, in the Grid document style
 * (.doc-* in src/styles/pages.css): the title, the date and a contents list, then each section's head
 * on the left beside its text. The wording lives in content/pages/*.json, edited in Pages CMS.
 * Text stays selectable (no prizm-ui-noselect), as CLAUDE.md requires for paragraphs.
 */

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

interface LegalPageProps {
  title: string;
  intro: ReactNode;
  lastUpdated: string;
  sections: readonly LegalSection[];
  /** Optional drawing beside the title (decorative, hidden from screen readers). */
  mark?: ReactNode;
}

export function LegalPage({ title, intro, lastUpdated, sections, mark }: LegalPageProps) {
  return (
    <article className="hm doc prizm-page-enter">
      <header className="doc-top">
        <div className="hm-container hm-cols">
          <h1 className="doc-top__title">{title}</h1>
          {mark ? (
            <div className="doc-top__mark" aria-hidden="true">
              {mark}
            </div>
          ) : null}
          <div className="doc-top__intro">
            <div className="doc-top__lede">{intro}</div>
            <p className="doc-top__meta">Last updated: {lastUpdated}</p>
          </div>
          <nav className="doc-toc doc-toc--index" aria-label={`${title} sections`}>
            <ol>
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>
                    <span className="doc-toc__num" aria-hidden="true">
                      {i + 1}
                    </span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      {sections.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="doc-sec">
          <div className="hm-container hm-cols">
            <h2 id={`${s.id}-title`} className="doc-sec__head">
              {i + 1}. {s.title}
            </h2>
            <div className="doc-sec__body">{s.body}</div>
          </div>
        </section>
      ))}

      <aside className="doc-contact">
        <div className="hm-container hm-cols">
          <Markdown text={fillTokens(siteText.document_contact, { support_email: SUPPORT_EMAIL })} linkClassName="" />
        </div>
      </aside>
    </article>
  );
}

/** A document page as Pages CMS stores it (content/pages/faq.json, privacy.json, terms.json). */
export interface DocumentContent {
  title: string;
  intro: string;
  last_updated: string;
  sections: readonly { id: string; title: string; body: string }[];
}

/** Renders a CMS document file in the shared layout; section bodies are Markdown. */
export function ContentDocumentPage({ doc, mark }: { doc: DocumentContent; mark?: ReactNode }) {
  return (
    <LegalPage
      title={doc.title}
      lastUpdated={formatContentDate(doc.last_updated)}
      intro={<Markdown text={doc.intro} />}
      mark={mark}
      sections={contentList(doc.sections).map((s) => ({ id: s.id, title: s.title, body: <Markdown text={s.body} /> }))}
    />
  );
}
