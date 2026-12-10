import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Crown,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { PLAN_CATALOG } from '../../utils/plans.ts';
import type { PlanTier } from '../../types/prizm.ts';
import { CrownBadge } from './CrownBadge.tsx';

export const CHECKOUT_REASON_LABELS: Record<string, string> = Object.freeze({
  'sidebar-footer': 'Unlock higher limits, more AI credits, advanced token exports, and your public Gold Crown badge.',
  'pro-export': 'Unlock SCSS, Tailwind v4 @theme, W3C Design Tokens JSON, and full bundle exports with Prizm Plus or Pro.',
  'storage-limit': 'Storage quota reached. Upgrade to Prizm Plus (15 palettes / 50 colors) or Pro (50 palettes / 200 colors).',
  'batch-export': 'Unlock batch library exports (.txt, SCSS, Tailwind, W3C JSON) with Prizm Pro.',
  'profile-billing': 'Choose Prizm Plus or Prizm Pro and wear the Gold Crown badge next to your profile across Prizm.',
  'ai-quota': 'Daily AI credit quota reached. Upgrade to Plus (1,000/day) or Pro (3,000/day).',
  'ai-mood-quota': 'Daily mood synth limit reached. Upgrade to Plus (10/day) or Pro (Unlimited).',
  'image-export': 'Unlock high-resolution lossless palette and gradient exports with Prizm Plus or Pro.',
});

type IntervalTab = 'month' | 'year' | 'one_time';

const INTERVAL_OPTIONS: ReadonlyArray<{ id: IntervalTab; label: string; tag: string }> = [
  { id: 'month', label: 'Monthly', tag: 'Up to 40% OFF 1st mo' },
  { id: 'year', label: 'Yearly', tag: 'Save up to 25%' },
  { id: 'one_time', label: 'Lifetime', tag: 'Pay Once Forever' },
];

const PLUS_PLAN_BY_INTERVAL: Record<IntervalTab, PlanTier> = {
  month: 'plus_monthly',
  year: 'plus_yearly',
  one_time: 'plus_lifetime',
};

const PRO_PLAN_BY_INTERVAL: Record<IntervalTab, PlanTier> = {
  month: 'pro_monthly',
  year: 'pro_yearly',
  one_time: 'pro_lifetime',
};

function formatDollars(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

export interface PremiumCheckoutModalProps {
  initialTier?: PlanTier;
  returnPath?: '/' | '/developer-portal';
}

function getIntervalFromTier(tier?: PlanTier): IntervalTab {
  if (!tier) return 'month';
  if (tier.endsWith('_yearly')) return 'year';
  if (tier.endsWith('_lifetime')) return 'one_time';
  return 'month';
}

export function PremiumCheckoutModal(props: PremiumCheckoutModalProps = {}) {
  const {
    checkoutModal,
    closeCheckoutModal,
    user,
    planTier,
    requireAuth,
    refreshSession,
    showToast,
  } = usePrizm();

  const resolvedInitialTier = props.initialTier ?? checkoutModal?.initialTier;
  const resolvedReturnPath = props.returnPath ?? checkoutModal?.returnPath ?? '/';

  const [interval, setIntervalTab] = useState<IntervalTab>(() =>
    getIntervalFromTier(resolvedInitialTier)
  );
  const [loadingPlan, setLoadingPlan] = useState<PlanTier | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (checkoutModal?.open && resolvedInitialTier) {
      setIntervalTab(getIntervalFromTier(resolvedInitialTier));
    }
  }, [checkoutModal?.open, resolvedInitialTier]);

  const handleClose = () => {
    setLoadingPlan(null);
    setError('');
    closeCheckoutModal();
  };

  useEffect(() => {
    if (!checkoutModal?.open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [checkoutModal?.open]);

  if (!checkoutModal?.open) return null;

  const plusPlanId = PLUS_PLAN_BY_INTERVAL[interval];
  const proPlanId = PRO_PLAN_BY_INTERVAL[interval];
  const plusPlan = PLAN_CATALOG[plusPlanId];
  const proPlan = PLAN_CATALOG[proPlanId];

  const handleSignInRedirect = () => {
    handleClose();
    requireAuth('Sign in or create a Prizm account to upgrade to Plus or Pro.');
  };

  const handleSelectPlan = async (targetPlanId: PlanTier) => {
    if (!user) {
      handleSignInRedirect();
      return;
    }

    setError('');
    setLoadingPlan(targetPlanId);

    try {
      const res = await apiClient.checkoutBilling({
        planId: targetPlanId,
        returnPath: resolvedReturnPath,
      });
      if (!res.ok) {
        setError(res.data?.error || 'Could not start Stripe Checkout session.');
        return;
      }

      if (res.data?.mode === 'stripe_redirect' && res.data?.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }

      await refreshSession();
      const targetDef = PLAN_CATALOG[targetPlanId];
      showToast(`Activated ${targetDef.label}. Your Gold Crown is now live!`, 'success');
      handleClose();
    } catch {
      setError('An unexpected error occurred while starting checkout.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const reasonDisplay =
    (checkoutModal?.reason && CHECKOUT_REASON_LABELS[checkoutModal.reason]) ||
    checkoutModal?.reason ||
    CHECKOUT_REASON_LABELS['sidebar-footer'];

  const renderPriceHeader = (plan: typeof plusPlan) => {
    if (plan.billingInterval === 'month') {
      return (
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums text-[var(--text)]">
              {formatDollars(plan.firstMonthPriceCents)}
            </span>
            <span className="text-sm font-medium text-[var(--text-secondary)] line-through">
              {formatDollars(plan.priceCents)}
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">first month</span>
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-1">
            then <strong className="text-[var(--text)]">{formatDollars(plan.priceCents)}/mo</strong>, cancel anytime
          </div>
        </div>
      );
    }

    if (plan.billingInterval === 'year') {
      return (
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums text-[var(--text)]">
              {formatDollars(plan.priceCents)}
            </span>
            <span className="text-sm font-medium text-[var(--text-secondary)] line-through">
              {formatDollars(plan.baselineAnnualCents)}
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">/ year</span>
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-1">
            Effective <strong className="text-[var(--text)]">{formatDollars(plan.effectiveMonthlyCents)}/mo</strong>, Save {formatDollars(plan.annualSavingsCents)}/yr
          </div>
        </div>
      );
    }

    return (
      <div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tabular-nums text-[var(--text)]">
            {formatDollars(plan.priceCents)}
          </span>
          <span className="text-xs font-medium text-[var(--text-secondary)]">one-time payment</span>
        </div>
        <div className="text-xs text-[var(--text-secondary)] mt-1">
          Pay once, own forever, Breaks even in {plan.breakEvenMonths} months
        </div>
      </div>
    );
  };

  const renderDiscountPill = (plan: typeof plusPlan) => {
    if (plan.billingInterval === 'month') {
      return `${plan.discountPercent}% OFF 1ST MONTH`;
    }
    if (plan.billingInterval === 'year') {
      return `${plan.discountPercent}% OFF, SAVE ${formatDollars(plan.annualSavingsCents)}/YR`;
    }
    return `14-MO BREAK-EVEN, LIFETIME`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={handleClose}
      data-clarity-mask="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm prizm-modal-enter prizm-ui-noselect"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-5 sm:p-7"
        style={{ overscrollBehavior: 'contain' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] shrink-0">
              <Crown size={22} fill="currentColor" fillOpacity={0.22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="checkout-modal-title" className="text-lg sm:text-xl font-bold text-[var(--text)]">
                  Upgrade your Prizm studio
                </h2>
                <CrownBadge label="Gold Crown Flex" size={12} />
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {reasonDisplay}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center"
            aria-label="Close checkout modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Billing Interval Toggle */}
        <div className="mt-5 flex justify-center">
          <div className="inline-grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[var(--panel)] w-full sm:w-auto">
            {INTERVAL_OPTIONS.map((opt) => {
              const active = interval === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIntervalTab(opt.id)}
                  className={`px-3.5 py-2 rounded-xl text-left sm:text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                    active
                      ? 'bg-[var(--surface)] border border-[var(--accent)] shadow-sm text-[var(--text)]'
                      : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}>
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className="text-xs font-medium text-[var(--crown-gold)] mt-0.5">
                    {opt.tag}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Signed Out Prompt */}
        {!user && (
          <div className="mt-4 p-3.5 rounded-2xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[var(--text)]">
              <AlertCircle size={18} className="text-[var(--crown-gold)] shrink-0" />
              <span>Sign in or create a free Prizm account first so your subscription and Gold Crown attach to your profile.</span>
            </div>
            <button
              type="button"
              onClick={handleSignInRedirect}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer shrink-0 min-h-10"
            >
              <Lock size={13} />
              <span>Sign in</span>
            </button>
          </div>
        )}

        {/* Side-by-Side Tier Cards: Prizm Plus & Prizm Pro */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Prizm Plus Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[var(--text)]">Prizm Plus</h3>
                  <CrownBadge label={plusPlan.badge} size={11} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  {renderDiscountPill(plusPlan)}
                </span>
              </div>

              {renderPriceHeader(plusPlan)}

              <ul className="space-y-2 text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border)]">
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--accent)]" />
                  <span><strong className="text-[var(--text)]">15</strong> saved palettes &amp; <strong className="text-[var(--text)]">50</strong> saved colors</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--accent)]" />
                  <span><strong className="text-[var(--text)]">1,000</strong> daily AI studio credits</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--accent)]" />
                  <span><strong className="text-[var(--text)]">10</strong> free Mood syntheses / day</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--accent)]" />
                  <span>Unlock <strong className="text-[var(--text)]">SCSS</strong> &amp; <strong className="text-[var(--text)]">Tailwind v4 @theme</strong> exports</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span>Public <strong className="text-[var(--crown-gold)]">Gold Crown</strong> profile flex badge</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingPlan !== null || planTier === plusPlanId}
              onClick={() => handleSelectPlan(plusPlanId)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[var(--accent)] bg-[var(--surface)] hover:bg-[var(--accent-soft)] text-xs font-bold text-[var(--text)] transition-colors cursor-pointer disabled:opacity-50 min-h-10"
            >
              {loadingPlan === plusPlanId ? (
                <span>Redirecting to Checkout...</span>
              ) : planTier === plusPlanId ? (
                <span>Current plan</span>
              ) : (
                <>
                  <span>Continue with Plus</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>

          {/* Prizm Pro Card */}
          <div className="rounded-2xl border-2 border-[var(--crown-gold)]/70 bg-[var(--background)] p-5 flex flex-col justify-between space-y-5 relative shadow-lg">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[var(--text)]">Prizm Pro</h3>
                  <CrownBadge label={proPlan.badge} size={11} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] border border-[var(--crown-gold)]/30">
                  {renderDiscountPill(proPlan)}
                </span>
              </div>

              {renderPriceHeader(proPlan)}

              <ul className="space-y-2 text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border)]">
                <li className="flex items-center gap-2">
                  <Sparkles size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span><strong className="text-[var(--text)]">50</strong> saved palettes &amp; <strong className="text-[var(--text)]">200</strong> saved colors</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span><strong className="text-[var(--text)]">3,000</strong> daily AI studio credits (3× Plus)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span><strong className="text-[var(--text)]">Unlimited</strong> Mood Synthesizer runs (0 credits)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span><strong className="text-[var(--text)]">All exports</strong>: SCSS, Tailwind v4, W3C JSON, .txt &amp; Full Bundle</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span>
                    Unlocks all{' '}
                    <a
                      href="/developer-portal"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="font-medium text-[var(--accent)] underline decoration-[var(--accent)]/70 underline-offset-2 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm"
                    >
                      Developer tools
                    </a>
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--crown-gold)]" />
                  <span>Public <strong className="text-[var(--crown-gold)]">Gold Pro crown</strong> profile flex badge</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingPlan !== null || planTier === proPlanId}
              onClick={() => handleSelectPlan(proPlanId)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer shadow-md disabled:opacity-50 min-h-10"
            >
              {loadingPlan === proPlanId ? (
                <span>Redirecting to Checkout...</span>
              ) : planTier === proPlanId ? (
                <span>Current plan</span>
              ) : (
                <>
                  <Crown size={14} fill="currentColor" fillOpacity={0.22} />
                  <span>Continue with Pro</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-prizm-status-danger/10 border border-prizm-status-danger/30 text-xs prizm-status-danger flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Stripe Security Note */}
        <div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-[var(--accent)] shrink-0" />
            <span>
              Secured by <strong className="text-[var(--text)]">Stripe checkout</strong>, Card, Apple Pay, Google Pay, Link &amp; Cash App Pay supported
            </span>
          </div>
          <span>Cancel recurring plans anytime from Profile Studio</span>
        </div>
      </div>
    </div>
  );
}
