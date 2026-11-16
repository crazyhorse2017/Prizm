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
