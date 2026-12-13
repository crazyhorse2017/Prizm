import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Crown, Lock, ShieldCheck, X } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { PLAN_CATALOG, PRODUCT_LIMITS, planChangeProblem } from '../../utils/plans.ts';
import type { PlanTier } from '../../types/prizm.ts';
import { CrownBadge } from './CrownBadge.tsx';

export const CHECKOUT_REASON_LABELS: Record<string, string> = Object.freeze({
  'sidebar-footer': 'Higher limits, more AI credits, the paid exports and the Gold Crown.',
  'pro-export': 'Design-app files come with Prizm Design; code and token files with Prizm Developer.',
  'storage-limit': `Storage limit reached. Any paid plan saves ${PRODUCT_LIMITS.some.palettes} palettes and ${PRODUCT_LIMITS.some.colors} colors.`,
  'batch-export': 'Library exports come with Prizm Developer or All of Prizm.',
  'profile-billing': 'Pick the parts of Prizm you use. Every paid plan wears the Gold Crown.',
  'ai-quota': `Daily AI credits used up. Any paid plan gives ${PRODUCT_LIMITS.some.aiCredits.toLocaleString('en-US')} a day, All of Prizm ${PRODUCT_LIMITS.all.aiCredits.toLocaleString('en-US')}.`,
  'ai-mood-quota': 'Daily mood generations used up. All of Prizm makes them unlimited.',
  'image-export': 'Print and design-app files come with Prizm Design.',
});

type IntervalTab = 'monthly' | 'yearly';

// The plans on sale, in the order people compare them. Color + Design is for people who use both.
const PLAN_ROWS: ReadonlyArray<{ base: string; name: string; includes: string }> = [
  { base: 'color', name: 'Color', includes: 'Higher limits for palettes, colors and Prizm AI' },
  { base: 'design', name: 'Design', includes: 'Print and design-app files: PDF, ASE, ACO, Sketch, Procreate and more' },
  { base: 'developer', name: 'Developer', includes: 'Code and token files, the bundle, 5 marketplace items a month' },
  { base: 'color_design', name: 'Color + Design', includes: 'Both plans on one subscription' },
  { base: 'all', name: 'All of Prizm', includes: 'Everything, with the highest limits and unlimited moods' },
];

const planId = (base: string, interval: IntervalTab) => `${base}_${interval}` as PlanTier;

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export interface PremiumCheckoutModalProps {
  initialTier?: PlanTier;
  returnPath?: '/' | '/dev';
}

function baseOf(tier?: PlanTier): string {
  const row = PLAN_ROWS.find((r) => tier === planId(r.base, 'monthly') || tier === planId(r.base, 'yearly'));
  return row ? row.base : 'all';
}

export function PremiumCheckoutModal(props: PremiumCheckoutModalProps = {}) {
  const { checkoutModal, closeCheckoutModal, user, planTier, requireAuth, refreshSession, showToast } = usePrizm();

  const resolvedInitialTier = props.initialTier ?? checkoutModal?.initialTier;
  const resolvedReturnPath = props.returnPath ?? checkoutModal?.returnPath ?? '/';

  const [interval, setIntervalTab] = useState<IntervalTab>(() =>
    resolvedInitialTier?.endsWith('_yearly') ? 'yearly' : 'monthly'
  );
  const [selected, setSelected] = useState<string>(() => baseOf(resolvedInitialTier));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!checkoutModal?.open) return;
    setSelected(baseOf(resolvedInitialTier));
    setIntervalTab(resolvedInitialTier?.endsWith('_yearly') ? 'yearly' : 'monthly');
    setError('');
  }, [checkoutModal?.open, resolvedInitialTier]);

  const handleClose = () => {
    setLoading(false);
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

  const lifetimeTier = user?.lifetimeTier || null;
  // Signed-out visitors see every plan; the server checks the switch again at checkout.
  const problemFor = (id: PlanTier) => (user ? planChangeProblem(planTier, id, lifetimeTier) : null);
  const chosenId = planId(selected, interval);
  const chosen = PLAN_CATALOG[chosenId];
  const chosenProblem = problemFor(chosenId);

  const handleSignInRedirect = () => {
    handleClose();
    requireAuth('Sign in or create a Prizm account to choose a plan.');
  };

  const handleContinue = async () => {
    if (!user) {
      handleSignInRedirect();
      return;
    }
    if (chosenProblem) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.checkoutBilling({ planId: chosenId, returnPath: resolvedReturnPath });
      if (!res.ok) {
        setError(res.data?.error || 'Could not start checkout.');
        return;
      }
      if (res.data?.mode === 'stripe_redirect' && res.data?.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }
      await refreshSession();
      showToast(`Prizm ${chosen.badge} is active.`, 'success');
      handleClose();
    } catch {
      setError('Something went wrong starting checkout. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const reasonDisplay =
    (checkoutModal?.reason && CHECKOUT_REASON_LABELS[checkoutModal.reason]) ||
    checkoutModal?.reason ||
    CHECKOUT_REASON_LABELS['sidebar-footer'];

  const per = interval === 'yearly' ? 'yr' : 'mo';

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
        className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-5 sm:p-7"
        style={{ overscrollBehavior: 'contain' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="checkout-modal-title" className="text-lg sm:text-xl font-bold text-[var(--text)]">
              Choose a plan
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">{reasonDisplay}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div role="radiogroup" aria-label="Billing" className="mt-5 inline-grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[var(--panel)]">
          {(['monthly', 'yearly'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={interval === opt}
              onClick={() => setIntervalTab(opt)}
              className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                interval === opt
                  ? 'bg-[var(--surface)] border border-[var(--accent)] text-[var(--text)]'
                  : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {opt === 'monthly' ? 'Monthly' : 'Yearly, about 2 months free'}
            </button>
          ))}
        </div>

        {!user && (
          <div className="mt-4 p-3.5 rounded-2xl bg-[var(--panel)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[var(--text)]">
              <AlertCircle size={18} className="text-[var(--crown-gold)] shrink-0" />
              <span>Sign in first, so the plan attaches to your account.</span>
            </div>
            <button
              type="button"
              onClick={handleSignInRedirect}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] text-sm font-medium cursor-pointer shrink-0 min-h-10"
            >
              <Lock size={13} />
              <span>Sign in</span>
            </button>
          </div>
        )}

        <div role="radiogroup" aria-label="Plan" className="mt-4 space-y-2">
          {PLAN_ROWS.map((row) => {
            const id = planId(row.base, interval);
            const plan = PLAN_CATALOG[id];
            const current = planTier === id;
            const active = selected === row.base;
            const problem = active && !current ? problemFor(id) : null;
            return (
              <button
                key={row.base}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelected(row.base)}
                className={`w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  active ? 'border-[var(--accent)] bg-[var(--panel)]' : 'border-[var(--border)] hover:bg-[var(--panel)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded-full border-2 shrink-0 inline-flex items-center justify-center ${
                    active ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]' : 'border-[var(--border)]'
                  }`}
                >
                  {active ? <Check size={12} strokeWidth={3} /> : null}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--text)]">
                      {row.name}
                      {current ? <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">Current plan</span> : null}
                    </span>
                    <span className="text-sm tabular-nums text-[var(--text)] shrink-0">
                      {formatDollars(plan.priceCents)}
                      <span className="text-[var(--text-secondary)]">/{per}</span>
                    </span>
                  </span>
                  <span className="block text-sm text-[var(--text-secondary)] mt-0.5">{row.includes}</span>
                  {problem ? <span className="block text-sm text-[var(--text)] mt-1">{problem}</span> : null}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-[var(--text-secondary)]">
          Every plan saves {PRODUCT_LIMITS.some.palettes} palettes and {PRODUCT_LIMITS.some.colors} colors, gives{' '}
          {PRODUCT_LIMITS.some.aiCredits.toLocaleString('en-US')} AI credits a day and wears the Gold Crown{' '}
          <CrownBadge label="Gold Crown" showLabel={false} size={11} />. All of Prizm raises those to {PRODUCT_LIMITS.all.palettes},{' '}
          {PRODUCT_LIMITS.all.colors.toLocaleString('en-US')} and {PRODUCT_LIMITS.all.aiCredits.toLocaleString('en-US')}.
        </p>

        {error && (
          <div role="alert" className="mt-4 p-3 rounded-xl bg-prizm-status-danger/10 border border-prizm-status-danger/30 text-sm prizm-status-danger flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading || Boolean(chosenProblem) || planTier === chosenId}
          onClick={handleContinue}
          className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-11"
        >
          {loading ? (
            <span>Opening checkout…</span>
          ) : (
            <>
              <Crown size={15} fill="currentColor" fillOpacity={0.22} />
              <span>
                {user ? `Continue to payment, ${formatDollars(chosen.priceCents)}/${per}` : 'Sign in to continue'}
              </span>
              <ArrowRight size={15} />
            </>
          )}
        </button>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck size={15} className="text-[var(--accent)] shrink-0" />
            Paid through Stripe checkout
          </span>
          <span>Cancel anytime from your profile</span>
        </div>
      </div>
    </div>
  );
}
