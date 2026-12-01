import type { ReactNode } from 'react';
import { SUPPORT_EMAIL } from '../../utils/contactEmails.ts';

/**
 * Shared layout for the Privacy Policy and Terms of Service pages: a readable single column with a
 * "last updated" line, numbered sections, and a contact box. Text stays selectable (no
 * prizm-ui-noselect), as CLAUDE.md requires for paragraphs.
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
}

export function LegalPage({ title, intro, lastUpdated, sections }: LegalPageProps) {
  return (
    <article className="prizm-page-enter max-w-3xl mx-auto pb-16 prizm-legal">
      <header className="pt-2 pb-8 border-b border-[var(--border)]">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text)]">{title}</h1>
        <p className="mt-2 text-[13px] text-[var(--text-secondary)]">Last updated: {lastUpdated}</p>
        <div className="mt-5 text-[15px] leading-[1.8] text-[var(--text-secondary)]">{intro}</div>
      </header>

      <nav aria-label={`${title} sections`} className="py-6 border-b border-[var(--border)]">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--text)] mb-3 prizm-ui-noselect">
          On this page
        </h2>
        <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 list-decimal list-inside text-[13px] text-[var(--text-secondary)]">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="hover:text-[var(--text)] underline-offset-2 hover:underline">
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {sections.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24 pt-8">
          <h2 id={`${s.id}-title`} className="text-lg font-bold text-[var(--text)]">
            {i + 1}. {s.title}
          </h2>
          <div className="mt-3 space-y-3 text-[15px] leading-[1.8] text-[var(--text-secondary)]">{s.body}</div>
        </section>
      ))}

      <aside className="mt-10 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-[14px] leading-relaxed text-[var(--text-secondary)]">
        Questions about this page? Email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-[var(--accent-text)] underline underline-offset-2">
          {SUPPORT_EMAIL}
        </a>
        .
      </aside>
    </article>
  );
}

/** Bulleted list styled for the legal pages. */
export function LegalList({ items }: { items: readonly ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5 marker:text-[var(--text-secondary)]">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** Emphasized term at the start of a list item. */
export function LegalTerm({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-[var(--text)]">{children}</strong>;
}
