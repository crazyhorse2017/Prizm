import { LegalPage } from '../components/legal/LegalPage.tsx';
import type { LegalSection } from '../components/legal/LegalPage.tsx';
import { STUDIO_PAGE_TO_PATH } from '../context/PrizmContext.tsx';
import { BUG_REPORT_EMAIL, SUPPORT_EMAIL } from '../utils/contactEmails.ts';

/**
 * FAQ (/faq), in the same Grid document layout as Privacy and Terms. Every answer must stay true to
 * what the site does today: check pricing against plans.ts and policy against TermsPage.tsx.
 */

const LAST_UPDATED = 'December 10, 2026';

const link = (href: string, text: string) => (
  <a href={href} className="font-medium text-[var(--accent-text)] underline underline-offset-2">
    {text}
  </a>
);

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'what',
    title: 'What is Prizm?',
    body: (
      <p>
        A set of color and design tools: a palette maker, gradient generator, photo editor, contrast checker, a
        catalog of 975 named colors and more. It also has a community feed, Prizm AI for color questions, and a
        Developer Portal with a code sandbox and a marketplace of components and tools.
      </p>
    ),
  },
  {
    id: 'account',
    title: 'Do I need an account?',
    body: (
      <p>
        You need one to save colors and palettes, post or message in the community, and buy anything. Accounts are
        free and use an email address and password.
      </p>
    ),
  },
  {
    id: 'cost',
    title: 'What does it cost?',
    body: (
      <p>
        The tools are free. Plus and Pro raise your limits and add export formats, and Pro includes every
        marketplace item. {link(STUDIO_PAGE_TO_PATH.pricing, 'Pricing')} lists every plan and what it includes.
      </p>
    ),
  },
  {
    id: 'cancel',
    title: 'How do I cancel a plan?',
    body: (
      <p>
        In Settings, any time. Cancelling stops future charges and moves your account back to Free straight away.
        One-time plans and marketplace items never renew, so there is nothing to cancel.
      </p>
    ),
  },
  {
    id: 'marketplace',
    title: 'Do I keep marketplace items?',
    body: (
      <p>
        Yes. Items you buy, and items you add to your library with Pro, stay unlocked on your account even after Pro
        ends. Pro adds up to 5 items every 30 days. You may use unlocked code in personal and commercial work, but not
        resell or share the source files.
      </p>
    ),
  },
  {
    id: 'desktop',
    title: 'Is there a desktop app?',
    body: (
      <p>
        Not yet. A desktop version is in the works. Until it ships, Prizm runs in your browser and needs an internet
        connection.
      </p>
    ),
  },
  {
    id: 'privacy',
    title: 'What happens to my data?',
    body: (
      <p>
        Direct messages are end-to-end encrypted, analytics only run if you accept them, and your data is never sold.
        The {link(STUDIO_PAGE_TO_PATH.privacy, 'Privacy policy')} has the details.
      </p>
    ),
  },
  {
    id: 'ai',
    title: 'Can I trust Prizm AI?',
    body: (
      <p>
        Use it for ideas, and check anything that matters. Its answers can be wrong, so confirm accessibility results
        with the {link(STUDIO_PAGE_TO_PATH.contrast, 'Contrast Checker')}.
      </p>
    ),
  },
  {
    id: 'help',
    title: 'Found a bug or need help?',
    body: (
      <p>
        Send bugs to {link(`mailto:${BUG_REPORT_EMAIL}`, BUG_REPORT_EMAIL)}. For anything else, including deleting
        your account, write to {link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}.
      </p>
    ),
  },
];

export function FaqPage() {
  return (
    <LegalPage
      title="Questions"
      lastUpdated={LAST_UPDATED}
      intro={<p>Short answers about accounts, plans, the marketplace and your data.</p>}
      sections={SECTIONS}
    />
  );
}
