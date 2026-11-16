/**
 * Prizm's public domain and email addresses (one place to change them).
 * Mail to these addresses is forwarded by Cloudflare Email Routing; automated mail is sent
 * through Brevo from the verified noreply sender.
 */
export const PRIZM_SITE_ORIGIN = 'https://prizmstudios.app';

/** Sender for automated emails (verification codes, notifications). Must be a verified Brevo sender. */
export const NOREPLY_EMAIL = 'noreply@prizmstudios.app';
export const NOREPLY_SENDER = `Prizm Studio <${NOREPLY_EMAIL}>`;

/** General support; replies to automated emails and account appeals go here. */
export const SUPPORT_EMAIL = 'support@prizmstudios.app';
export const APPEAL_EMAIL = SUPPORT_EMAIL;

/** Bug reports (Bug Reports button and the Under Construction "Continue Anyway" notice). */
export const BUG_REPORT_EMAIL = 'bugs@prizmstudios.app';

/** Gmail web compose window (opens in a new tab) with To / Subject / Body pre-filled. */
export function buildGmailComposeUrl(to: string, subject = '', body = ''): string {
  let url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}`;
  if (subject) url += `&su=${encodeURIComponent(subject)}`;
  if (body) url += `&body=${encodeURIComponent(body)}`;
  return url;
}

/** `mailto:` link for the computer's default email app (fallback for non-Gmail users). */
export function buildMailtoUrl(to: string, subject = ''): string {
  return `mailto:${to}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}
