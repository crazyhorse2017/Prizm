import type { MouseEvent, ReactNode } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { Markdown } from '../components/content/Markdown.tsx';
import { contentList } from '../utils/content.ts';
import about from '../../content/pages/about.json';

/*
 * About (/about), Hallmark "Grid" theme as a long document: a head on columns 1 to 4 that stays in
 * view while the owner's text runs on 5 to 11. Styles: .doc-* in src/styles/pages.css.
 * The words are the owner's own, kept in content/pages/about.json and edited in Pages CMS. Each
 * section is a list of blocks (text, figures, steps, table, quote, team, rows, chain), drawn below.
 */

type Item = { title?: string; text?: string; label?: string; value?: string };
type Member = { name: string; role: string; does: string; logo?: string };
type Block = {
  _block: string;
  body?: string;
  text?: string;
  label?: string;
  caption?: string;
  first_heading?: string;
  second_heading?: string;
  items?: readonly (Item | string)[];
  rows?: readonly { name: string; value: string }[];
  members?: readonly Member[];
};
type Section = { id: string; title: string; highlight?: boolean; content: readonly Block[] };

const items = (block: Block) => contentList(block.items).filter((i): i is Item => typeof i === 'object' && i !== null);

function AboutBlock({ block }: { block: Block }): ReactNode {
  switch (block._block) {
    case 'text':
      return <Markdown text={block.body} />;
    case 'figures':
      return (
        <dl className="doc-figures">
          {items(block).map((f, i) => (
            <div key={i}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      );
    case 'steps':
      return (
        <ol className="doc-steps">
          {items(block).map((step, i) => (
            <li key={i}>
              <strong>{step.title}</strong> {step.text}
            </li>
          ))}
        </ol>
      );
    case 'table':
      return (
        <table className="doc-table">
          {block.caption ? <caption className="sr-only">{block.caption}</caption> : null}
          <thead>
            <tr>
              <th scope="col">{block.first_heading}</th>
              <th scope="col">{block.second_heading}</th>
            </tr>
          </thead>
          <tbody>
            {contentList(block.rows).map((row, i) => (
              <tr key={i}>
                <th scope="row">{row.name}</th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case 'quote':
      return <blockquote className="doc-quote">{block.text}</blockquote>;
    case 'team':
      return (
        <ul className="doc-team">
          {contentList(block.members).map((p, i) => (
            <li key={i}>
              <span className="doc-team__name">
                {p.logo ? (
                  <img src={p.logo} alt="" aria-hidden="true" width={32} height={32} loading="lazy" decoding="async" className="doc-team__logo" />
                ) : null}
                {p.name}
              </span>
              <span className="doc-team__role">{p.role}</span>
              <span className="doc-team__does">{p.does}</span>
            </li>
          ))}
        </ul>
      );
    case 'rows':
      return (
        <dl className="doc-rows">
          {items(block).map((row, i) => (
            <div key={i}>
              <dt>{row.title}</dt>
              <dd>{row.text}</dd>
            </div>
          ))}
        </dl>
      );
    case 'chain':
      return (
        <ol className="doc-chain" aria-label={block.label || undefined}>
          {contentList(block.items).map((link, i) => (
            <li key={i}>{typeof link === 'string' ? link : link.label}</li>
          ))}
        </ol>
      );
    default:
      return null;
  }
}

function SectionView({ section }: { section: Section }) {
  const { id, title, highlight, content } = section;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={highlight ? 'doc-sec doc-sec--field' : 'doc-sec'}>
      <div className="hm-container hm-cols">
        <h2 id={`${id}-title`} className="doc-sec__head">
          {title}
        </h2>
        <div className="doc-sec__body">
          {contentList(content).map((block, i) => (
            <AboutBlock key={i} block={block} />
          ))}
        </div>
      </div>
    </section>
  );
}

const SECTIONS = contentList(about.sections as readonly Section[]);

export function AboutPage() {
  const { navigate } = usePrizm();
  const closePage = STUDIO_PAGE_TO_PATH[about.close.page] ? about.close.page : 'explorer';

  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
  };

  return (
    <article className="hm doc prizm-page-enter">
      <header className="doc-top">
        <div className="hm-container hm-cols">
          <h1 className="doc-top__title">{about.title}</h1>
          <p className="doc-top__lede">{about.lede}</p>
          <nav className="doc-toc" aria-label={about.toc_label}>
            <ol>
              {SECTIONS.map(({ id, title }) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      {SECTIONS.map((section) => (
        <SectionView key={section.id} section={section} />
      ))}

      <section className="hm-close" aria-labelledby="doc-close-title">
        <div className="hm-container hm-cols">
          <h2 id="doc-close-title">{about.close.title}</h2>
          <div className="hm-actions">
            <a className="hm-btn hm-btn--primary" href={STUDIO_PAGE_TO_PATH[closePage]} onClick={go(closePage)}>
              {about.close.button}
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}
