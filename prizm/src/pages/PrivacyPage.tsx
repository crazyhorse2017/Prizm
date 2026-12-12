import { LegalList, LegalPage, LegalTerm } from '../components/legal/LegalPage.tsx';
import type { LegalSection } from '../components/legal/LegalPage.tsx';
import { SUPPORT_EMAIL } from '../utils/contactEmails.ts';

/**
 * Privacy Policy (/privacy). Describes what the site actually does; update it whenever a new
 * service or kind of data is added (e.g. a new analytics tool or email provider).
 */

const LAST_UPDATED = 'December 10, 2026';

const mail = (
  <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-[var(--accent-text)] underline underline-offset-2">
    {SUPPORT_EMAIL}
  </a>
);

const SECTIONS: readonly LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    body: (
      <p>
        Prizm Studios (&ldquo;Prizm&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) runs the color studio at prizmstudios.app. This
        policy explains what information we collect, why, who we share it with, and the choices you have. You can
        reach us at {mail}.
      </p>
    ),
  },
  {
    id: 'what-we-collect',
    title: 'Information we collect',
    body: (
      <>
        <p>You can use most of Prizm&apos;s color tools without an account. When you do create one, we collect:</p>
        <LegalList
          items={[
            <>
              <LegalTerm>Account details:</LegalTerm> your username, display name, and, if you add it, your email
              address. Your password is stored only as a salted hash, never in plain text.
            </>,
            <>
              <LegalTerm>What you create and save:</LegalTerm> saved colors and palettes, profile details and picture,
              posts, comments, likes, follows, friend requests, and Developer Portal drafts.
            </>,
            <>
              <LegalTerm>Direct messages:</LegalTerm> messages are end-to-end encrypted in your browser. We store them
              in encrypted form and cannot read their contents.
            </>,
            <>
              <LegalTerm>Purchases:</LegalTerm> your plan, purchase history, and basic card details shown back to you
              (such as brand and last four digits). Full card numbers are handled by Stripe and never reach our
              servers.
            </>,
            <>
              <LegalTerm>Usage and safety records:</LegalTerm> daily Prizm AI usage counts, sign-in security records
              (for example, wrong-password attempts), and reports or moderation actions.
            </>,
            <>
              <LegalTerm>Flagged Prizm AI messages:</LegalTerm> we do not save your Prizm AI conversations. When a
              message is flagged as possibly breaking our Terms of Service (for example, asking for help with weapons,
              illegal drugs, hacking or violence, or for sexual content involving minors), we save that message, the
              reply, and the two messages before it, so our team can review it. When a message mentions suicide or
              self-harm, we record only that it happened, never what was said.
            </>,
            <>
              <LegalTerm>Developer Portal activity:</LegalTerm> which marketplace items you view, open, download or copy,
              kept for 3 days to detect bulk downloading, and the project name you give when you add an item.
            </>,
          ]}
        />
        <p>
          Your browser also stores your settings (such as theme and accent color) and work-in-progress locally on your
          device. See the cookies section below.
        </p>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: 'How we use your information',
    body: (
      <LegalList
        items={[
          'To run your account, save your work, and show your public profile and posts to other people.',
          'To send account emails you ask for, such as verification and password reset codes.',
          'To process payments and unlock paid plans and Developer Portal items.',
          'To keep Prizm safe: preventing spam, password guessing, and abuse, and enforcing our Terms of Service.',
          'To understand which features people use and fix problems, through privacy-masked analytics (only if you allow them).',
        ]}
      />
    ),
  },
  {
    id: 'sharing',
    title: 'Who we share it with',
    body: (
      <>
        <p>We do not sell your personal information. We share it only with services that help run Prizm:</p>
        <LegalList
          items={[
            <>
              <LegalTerm>Cloudflare</LegalTerm> hosts the site and its database, and provides the Turnstile security
              check on sign-up.
            </>,
            <>
              <LegalTerm>Stripe</LegalTerm> processes payments on its own secure checkout pages.
            </>,
            <>
              <LegalTerm>Brevo</LegalTerm> sends account emails such as verification and password reset codes.
            </>,
            <>
              <LegalTerm>Google Gemini</LegalTerm> answers Prizm AI requests. The text you send to Prizm AI is passed
              to Google to generate a reply, so please don&apos;t include personal information in it.
            </>,
            <>
              <LegalTerm>Google Analytics (via Google Tag Manager) and Microsoft Clarity</LegalTerm> provide usage
              statistics, heatmaps, and session recordings, but only if you accept analytics cookies. Private screens
              (messages, settings, profile, sign-in, checkout, and administration) are masked from recordings.
            </>,
          ]}
        />
        <p>
          We may also disclose information if the law requires it, or to protect the safety of our users or the
          service.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and local storage',
    body: (
      <>
        <LegalList
          items={[
            <>
              <LegalTerm>Essential:</LegalTerm> a secure sign-in cookie keeps you logged in, your cookie choice is
              remembered, and the color and palette you're working with are kept for the open tab so they follow you
              between Prizm's pages. These are always on.
            </>,
            <>
              <LegalTerm>Preferences:</LegalTerm> your theme, accent color, and similar settings saved on your device.
            </>,
            <>
              <LegalTerm>Analytics:</LegalTerm> Google Analytics and Microsoft Clarity cookies, used only after you
              accept them.
            </>,
          ]}
        />
        <p>
          You can change your choice at any time from the cookie settings. Declining removes optional data stored by
          Prizm and turns analytics off. Advertising cookies are never used.
        </p>
      </>
    ),
  },
  {
    id: 'public-content',
    title: 'What other people can see',
    body: (
      <p>
        Your username, display name, profile picture, badges, and anything you post to the Community Feed (including
        comments and likes) are public. Your email address, saved items you keep private, and the contents of your
        direct messages are not shown to other users.
      </p>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <p>
        We keep your account information for as long as your account exists. Flagged Prizm AI messages are deleted
        after 90 days, and Developer Portal activity after 3 days. If you ask us to delete your account, we delete your
        profile and the content linked to it, including any flagged messages, except where we must keep limited records
        for legal, payment, or safety reasons (for example, records of purchases or of accounts banned for abuse).
      </p>
    ),
  },
  {
    id: 'your-choices',
    title: 'Your choices and rights',
    body: (
      <>
        <LegalList
          items={[
            'You can view and edit your profile and settings in your account at any time.',
            'You can turn analytics on or off from the cookie settings.',
            <>You can ask us for a copy of your data, to correct it, or to delete your account by emailing {mail}.</>,
          ]}
        />
        <p>
          Depending on where you live, you may have additional rights under laws such as the GDPR or state privacy
          laws in the United States. We will respond to requests within a reasonable time.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    body: (
      <p>
        Prizm is served only over HTTPS, passwords are hashed, direct messages are end-to-end encrypted, and repeated
        wrong passwords pause sign-in to an account. No online service can be perfectly secure, so please use a
        strong password that you don&apos;t use anywhere else.
      </p>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    body: (
      <p>
        Prizm is not intended for children under 13, and we do not knowingly collect information from them. If you
        believe a child under 13 has created an account, contact us and we will delete it.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: (
      <p>
        If we change this policy, we will update the date at the top of this page. For significant changes, we will
        also let signed-in users know on the site.
      </p>
    ),
  },
];

export function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          What Prizm collects, what it&apos;s used for, who helps run the site, and what you can change or delete.
        </p>
      }
      sections={SECTIONS}
    />
  );
}
