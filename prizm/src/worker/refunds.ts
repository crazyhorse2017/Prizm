/**
 * Self-serve 7-day refunds for a subscription's first payment (Pricing page and Terms, 2026-12-10).
 * Pure decision helpers; the Stripe calls live in POST /api/billing/refund in router.ts.
 */

export const AUTO_REFUND_WINDOW_DAYS = 7;
const WINDOW_MS = AUTO_REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export type AutoRefundDecision =
  | { ok: true; invoiceId: string; amountCents: number; currency: string }
  | { ok: false; code: 'NO_FIRST_PAYMENT' | 'NOT_PAID' | 'RENEWED' | 'WINDOW_PASSED' | 'ALREADY_USED' | 'NOTHING_PAID' };

/**
 * Decides from the subscription's Stripe invoices whether its first payment can be refunded now.
 * Only the invoice Stripe marks `subscription_create` counts; once a renewal has been paid, or 7 days
 * have passed since the first payment went through, the request goes to support instead.
 */
export function decideAutoRefund(invoices: any[], nowMs: number, alreadyUsedAt: unknown): AutoRefundDecision {
  if (alreadyUsedAt) return { ok: false, code: 'ALREADY_USED' };
  const list = Array.isArray(invoices) ? invoices : [];
  const first = list.find((inv) => inv?.billing_reason === 'subscription_create');
  if (!first) return { ok: false, code: 'NO_FIRST_PAYMENT' };
  if (first.status !== 'paid') return { ok: false, code: 'NOT_PAID' };
  const renewed = list.some((inv) => inv !== first && inv?.status === 'paid' && Number(inv?.amount_paid) > 0);
  if (renewed) return { ok: false, code: 'RENEWED' };
  const paidAtSec = Number(first?.status_transitions?.paid_at);
  if (!Number.isFinite(paidAtSec) || paidAtSec <= 0) return { ok: false, code: 'NOT_PAID' };
  if (nowMs - paidAtSec * 1000 > WINDOW_MS) return { ok: false, code: 'WINDOW_PASSED' };
  const amountCents = Number(first.amount_paid);
  if (!Number.isFinite(amountCents) || amountCents <= 0) return { ok: false, code: 'NOTHING_PAID' };
  return { ok: true, invoiceId: String(first.id), amountCents, currency: String(first.currency || 'usd') };
}

/** Message shown to the member for each refusal; every one points to support. */
export function autoRefundRefusalMessage(code: string, supportEmail: string): string {
  switch (code) {
    case 'WATCHLISTED':
      return `You're on Prizm's watchlist, so automatic refunds are currently unavailable. Email ${supportEmail} for support.`;
    case 'WINDOW_PASSED':
    case 'RENEWED':
      return `Automatic refunds cover the first 7 days after your first payment. Email ${supportEmail} to request one.`;
    case 'ALREADY_USED':
      return `This account has already had an automatic refund. Email ${supportEmail} to request another.`;
    case 'NOT_PAID':
      return `Your first payment hasn't finished processing yet. Try again shortly, or email ${supportEmail}.`;
    default:
      return `This plan has no payment we can refund automatically. Email ${supportEmail} for help.`;
  }
}

/** The PaymentIntent or Charge behind an invoice, across Stripe API versions. */
export function invoicePaymentRef(invoice: any, invoicePayments: any[] = []): { payment_intent?: string; charge?: string } | null {
  const pi = typeof invoice?.payment_intent === 'string' ? invoice.payment_intent : invoice?.payment_intent?.id;
  if (pi) return { payment_intent: pi };
  const ch = typeof invoice?.charge === 'string' ? invoice.charge : invoice?.charge?.id;
  if (ch) return { charge: ch };
  for (const p of invoicePayments) {
    const pay = p?.payment || {};
    const piId = typeof pay.payment_intent === 'string' ? pay.payment_intent : pay.payment_intent?.id;
    if (piId && p?.status !== 'canceled') return { payment_intent: piId };
    const chId = typeof pay.charge === 'string' ? pay.charge : pay.charge?.id;
    if (chId && p?.status !== 'canceled') return { charge: chId };
  }
  return null;
}
