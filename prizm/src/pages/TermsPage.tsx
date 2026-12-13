import { LegalList, LegalPage } from '../components/legal/LegalPage.tsx';
import type { LegalSection } from '../components/legal/LegalPage.tsx';
import { STUDIO_PAGE_TO_PATH } from '../context/PrizmContext.tsx';
import { SUPPORT_EMAIL } from '../utils/contactEmails.ts';

/** Terms of Service (/terms). Keep in step with what the site actually offers and charges for. */

const LAST_UPDATED = 'December 10, 2026';

const mail = (
  <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-[var(--accent-text)] underline underline-offset-2">
    {SUPPORT_EMAIL}
  </a>
);

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'agreement',
    title: 'Agreeing to these terms',
    body: (
      <p>
        These terms apply to your use of Prizm Studios at prizmstudios.app, including the Developer Portal. By using
        Prizm, you agree to them. If you don&apos;t agree, please don&apos;t use the site.
      </p>
    ),
  },
  {
    id: 'accounts',
    title: 'Your account',
    body: (
      <LegalList
        items={[
          'You must be at least 13 years old to create an account.',
          'Keep your password private. You are responsible for activity on your account.',
          'Give accurate information, and don’t pretend to be another person or organization.',
          'Usernames that impersonate others or are offensive may be changed or removed.',
        ]}
      />
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: (
      <>
        <p>When you use Prizm, please don&apos;t:</p>
        <LegalList
          items={[
            'Post or send anything illegal, hateful, harassing, sexually explicit, or that infringes someone else’s rights.',
            'Spam, scam, or mislead other users.',
            'Try to break into accounts, get around limits or security checks, or disrupt the service.',
            'Scrape the site or use automated tools to create accounts or content.',
            'Resell or redistribute paid Developer Portal files except as the license below allows.',
          ]}
        />
        <p>
          We may remove content, limit features, or suspend or ban accounts that break these rules. Permanent bans are
          final.
        </p>
      </>
    ),
  },
  {
    id: 'your-content',
    title: 'Your content',
    body: (
      <>
        <p>
          You own the palettes, posts, images, and other content you create. By posting content publicly on Prizm, you
          give us permission to store and display it on the site so the feature can work. You can delete your posts at
          any time.
        </p>
        <p>Colors and color codes themselves can&apos;t be owned, so anyone may use the same colors you do.</p>
      </>
    ),
  },
  {
    id: 'paid-plans',
    title: 'Paid plans and purchases',
    body: (
      <LegalList
        items={[
          'Prizm’s core tools are free. Paid plans (Color, Design, Developer and All of Prizm) add higher limits and extra features, at the prices shown at checkout. Plus, Pro and Premium are no longer sold; accounts that have them keep everything those plans included.',
          'Payments are processed by Stripe. Monthly and yearly plans renew automatically until you cancel. You can cancel any time in your settings; cancelling stops future charges and moves your account back to the free plan right away, or to a one-time plan you bought before.',
          'Yearly plans are billed once a year, in advance, for the whole year. A yearly plan’s per-month price is its yearly price divided by 12 and is not a monthly charge; the full yearly amount is shown at checkout before you pay.',
          'One-time unlocks and Developer Portal items bought individually are one-time purchases that do not renew.',
          'Automatic refunds are available for up to 7 days after your first subscription payment fully processes. Each account can receive one automatic refund. Accounts on our moderation watchlist cannot receive automatic refunds, but can still ask our support team. After those 7 days, or for any later refund, requests must be sent to our support team. Every refund is judged case by case, and no outcome is guaranteed.',
          <>If something went wrong with a charge, email {mail} and we will look into it. Refunded purchases are removed from your account.</>,
          'We may change prices for future billing periods, and will show new prices before you pay them.',
        ]}
      />
    ),
  },
  {
    id: 'developer-portal',
    title: 'Developer Portal license',
    body: (
      <>
        <p>
          Prizm Developer and All of Prizm (and the earlier Pro plan) include up to 5 Developer Portal items every 30
          days. You choose them by adding them to your library, and you name the project you will use each one in;
          that name is recorded on its license. Unused items do not carry over. An item you add with your plan or buy
          stays unlocked and licensed to you after the plan ends. Items you have not added lock again when it ends.
        </p>
        <p>
          Components and code you unlock in the Developer Portal may be used in your own personal and commercial
          projects, including client work. You may not resell, share, or publish the source files themselves as a
          standalone product or collection. Files you receive carry a license notice that identifies your account.
        </p>
        <p>
          If you break this license, for example by publishing or reselling the source files, we may warn you,
          restrict or remove your access to the Developer Portal, suspend or close your account, ask services hosting
          the copies to remove them, and end the license for the items concerned. To contest a decision, email {mail}.
        </p>
      </>
    ),
  },
  {
    id: 'prizm-ai',
    title: 'Prizm AI',
    body: (
      <>
        <p>
          Prizm AI suggestions are generated automatically and may be inaccurate. Check important results, such as
          accessibility contrast, with the Contrast Checker before relying on them. Daily AI credit limits depend on
          your plan.
        </p>
        <p>
          Prizm AI is a design assistant for color, design and code. It is instructed never to encourage, plan or give
          instructions for suicide, self-harm, violence, crime, misuse of drugs, alcohol or other substances, or any
          other dangerous or illegal activity, and to point anyone who mentions suicide or self-harm to crisis support.
          Like any AI, it can still make mistakes. It is not a person, and it is not a substitute for professional
          medical, mental-health, legal or financial advice.
        </p>
        <p>
          You are responsible for your own decisions and actions, including how you use anything Prizm AI says. Prizm
          Studios does not encourage and, to the fullest extent the law allows, is not responsible for harm you cause
          to yourself or others, misuse of drugs, alcohol or other substances, or breaking the law. Using Prizm AI to
          seek help with any of these, or trying to get around its safety rules, breaks these terms and may lead to
          your account being suspended or closed.
        </p>
        <p>
          Prizm AI conversations are not saved, except messages our automated checks flag as possibly breaking these
          terms. Flagged messages are kept for 90 days, reviewed by our team, and may lead to the actions above or, where
          the law requires it, be reported to the authorities. Messages that mention suicide or self-harm are never
          saved as text and never lead to action against your account. The{' '}
          <a href={STUDIO_PAGE_TO_PATH.privacy} className="font-medium text-[var(--accent-text)] underline underline-offset-2">
            Privacy Policy
          </a>{' '}
          explains what is kept.
        </p>
        <p>
          If you are thinking about suicide or self-harm, please reach out now. In the US, call or text 988 to reach the
          Suicide &amp; Crisis Lifeline. In an emergency, call 911 or your local emergency number.
        </p>
      </>
    ),
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    body: (
      <p>
        We work to keep Prizm running smoothly, but we can&apos;t promise it will always be available or error-free.
        We may add, change, or remove features, and may pause parts of the site for maintenance.
      </p>
    ),
  },
  {
    id: 'disclaimers',
    title: 'Disclaimers and liability',
    body: (
      <p>
        Prizm is provided &ldquo;as is&rdquo;, without warranties of any kind. To the fullest extent the law allows,
        Prizm Studios is not liable for indirect or consequential losses, or for lost data or profits, arising from
        your use of the site. Our total liability for any claim is limited to the amount you paid us in the 12 months
        before the claim.
      </p>
    ),
  },
  {
    id: 'privacy',
    title: 'Privacy',
    body: (
      <p>
        Our{' '}
        <a href={STUDIO_PAGE_TO_PATH.privacy} className="font-medium text-[var(--accent-text)] underline underline-offset-2">
          Privacy policy
        </a>{' '}
        explains how we handle your information.
      </p>
    ),
  },
  {
    id: 'ending',
    title: 'Ending your use',
    body: (
      <p>
        You can stop using Prizm at any time, and can ask us to delete your account by emailing {mail}. We may suspend
        or close accounts that break these terms.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <p>
        If we change these terms, we will update the date at the top of this page. Continuing to use Prizm after a
        change means you accept the updated terms.
      </p>
    ),
  },
];

export function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      lastUpdated={LAST_UPDATED}
      intro={<p>The rules for using Prizm Studios: your account, what you post, paid plans and Developer Portal licenses.</p>}
      sections={SECTIONS}
    />
  );
}
