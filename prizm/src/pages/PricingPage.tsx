import { useState } from 'react';
import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { PLAN_CATALOG, PRODUCT_LIMITS } from '../utils/plans.ts';
import type { PlanDefinition } from '../utils/plans.ts';
import { SUPPORT_EMAIL } from '../utils/contactEmails.ts';
import type { PlanTier } from '../types/prizm.ts';

/**
 * Pricing (/pricing), a Grid document page. Every price and limit is read from PLAN_CATALOG in
 * src/utils/plans.ts, so this page can't drift from what Stripe charges. Buttons open the existing
 * checkout modal. Styles: .doc-* and .pr-* in src/styles/pages.css.
 */

type Billing = 'monthly' | 'yearly';

const BILLING_OPTIONS: ReadonlyArray<{ id: Billing; label: string }> = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

function dollars(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

/** Whole-percent saving of a yearly plan against twelve months of its monthly plan, rounded down. */
function yearlySavingPercent(plan: PlanDefinition): number {
  const monthly = PLAN_CATALOG[plan.id.replace('_yearly', '_monthly') as PlanTier];
  if (!monthly || plan.billingInterval !== 'year') return 0;
  return Math.floor((1 - plan.priceCents / (monthly.priceCents * 12)) * 100);
}

// Yearly shows the per-month figure; the yearly total appears at checkout (owner's choice, 2026-12-10).
function priceLine(plan: PlanDefinition): { price: string; note: string; save?: number } {
  if (plan.billingInterval === 'none') return { price: '$0', note: '' };
  if (plan.billingInterval === 'month') return { price: `${dollars(plan.priceCents)}/mo`, note: '' };
  if (plan.billingInterval === 'year') {
    return { price: `${dollars(plan.effectiveMonthlyCents)}/mo`, note: '', save: yearlySavingPercent(plan) };
  }
  return { price: `${dollars(plan.priceCents)} once`, note: '' };
}

const has = (plan: PlanDefinition, product: 'design' | 'developer') => plan.products.includes(product);

const ROWS: ReadonlyArray<{ label: string; value: (plan: PlanDefinition) => string }> = [
  { label: 'Saved palettes', value: (p) => p.maxSavedPalettes.toLocaleString('en-US') },
  { label: 'Saved colors', value: (p) => p.maxSavedColors.toLocaleString('en-US') },
  { label: 'Prizm AI credits a day', value: (p) => p.dailyAiCredits.toLocaleString('en-US') },
  { label: 'Mood generations a day', value: (p) => (p.unlimitedMoodUses ? 'Unlimited' : String(p.dailyFreeMoodUses)) },
  { label: 'PNG, SVG, CSS and image exports', value: () => 'Yes' },
  { label: 'PDF, ASE, ACO, Sketch, Procreate and other design files', value: (p) => (has(p, 'design') ? 'Yes' : 'No') },
  { label: 'Sass, Tailwind, token JSON and the other code files, and the bundle', value: (p) => (has(p, 'developer') ? 'Yes' : 'No') },
  {
    label: 'Developer Marketplace',
    value: (p) => (has(p, 'developer') ? '5 items every 30 days' : 'Buy items one at a time'),
  },
  { label: 'Gold crown badge', value: (p) => (p.tierGroup === 'free' ? 'No' : 'Yes') },
];

export function PricingPage() {
  const { openCheckoutModal, navigate } = usePrizm();
  const [billing, setBilling] = useState<Billing>('yearly');

  const columns: ReadonlyArray<{ name: string; plan: PlanDefinition }> = [
    { name: 'Free', plan: PLAN_CATALOG.free },
    { name: 'Color', plan: PLAN_CATALOG[`color_${billing}` as PlanTier] },
    { name: 'Design', plan: PLAN_CATALOG[`design_${billing}` as PlanTier] },
    { name: 'Developer', plan: PLAN_CATALOG[`developer_${billing}` as PlanTier] },
    { name: 'All of Prizm', plan: PLAN_CATALOG[`all_${billing}` as PlanTier] },
  ];
  const pair = PLAN_CATALOG[`color_design_${billing}` as PlanTier];

  const choose = (tier: PlanTier) => () => openCheckoutModal(undefined, { initialTier: tier });

  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
    window.scrollTo({ top: 0 });
  };

  return (
    <article className="hm doc prizm-page-enter">
      <header className="doc-top">
        <div className="hm-container hm-cols">
          <h1 className="doc-top__title">Pricing</h1>
          <div className="doc-top__lede">
            <p>
              The color tools are free. Each plan adds one part of Prizm, and All of Prizm adds all three.
            </p>
          </div>
        </div>
      </header>

      <section className="pr-plans" aria-labelledby="pr-plans-title">
        <div className="hm-container">
          <h2 id="pr-plans-title" className="pr-plans__title">
            Plans
          </h2>
          <div className="pr-billing" role="group" aria-label="Billing">
            {BILLING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="hm-link"
                aria-pressed={billing === opt.id}
                onClick={() => setBilling(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="pr-scroll">
            <table className="doc-table pr-table">
              <thead>
                <tr>
                  <td />
                  {columns.map((c) => (
                    <th key={c.name} scope="col" className="pr-table__plan">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Price</th>
                  {columns.map((c) => {
                    const { price, note, save } = priceLine(c.plan);
                    return (
                      <td key={c.name}>
                        <span className="pr-table__price">{price}</span>
                        {save ? <span className="pr-save">Save {save}% a year</span> : null}
                        {note ? <span className="pr-table__note">{note}</span> : null}
                      </td>
                    );
                  })}
                </tr>
                {ROWS.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {columns.map((c) => (
                      <td key={c.name}>{row.value(c.plan)}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td />
                  <td />
                  {columns.slice(1).map((c, i, paid) =>
                    i === paid.length - 1 ? (
                      <td key={c.name}>
                        <button type="button" className="hm-btn hm-btn--primary" onClick={choose(c.plan.id)}>
                          Choose {c.name}
                        </button>
                      </td>
                    ) : (
                      <td key={c.name}>
                        <button type="button" className="hm-link" onClick={choose(c.plan.id)}>
                          Choose {c.name}
                        </button>
                      </td>
                    )
                  )}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="pr-pair">
            Use Color and Design? Both come on one plan for {priceLine(pair).price}.{' '}
            <button type="button" className="hm-link" onClick={choose(pair.id)}>
              Choose Color + Design
            </button>
          </p>
        </div>
      </section>

      <section id="earlier-plans" aria-labelledby="earlier-plans-title" className="doc-sec">
        <div className="hm-container hm-cols">
          <h2 id="earlier-plans-title" className="doc-sec__head">
            Plus, Pro and Premium
          </h2>
          <div className="doc-sec__body">
            <p>
              These plans are no longer sold, and nobody who has one loses anything. Plus now includes Color and Design
              and keeps the code formats it had. Pro and Premium include all of Prizm. One-time purchases keep their
              plan for good, even if you add a monthly plan on top.
            </p>
            <p>
              Free accounts now save {PRODUCT_LIMITS.free.palettes} palettes and {PRODUCT_LIMITS.free.colors} colors,
              up from 3 and 7.
            </p>
          </div>
        </div>
      </section>

      <section id="marketplace" aria-labelledby="marketplace-title" className="doc-sec">
        <div className="hm-container hm-cols">
          <h2 id="marketplace-title" className="doc-sec__head">
            Marketplace items
          </h2>
          <div className="doc-sec__body">
            <p>
              Items in the Developer Marketplace cost $5 to $35 each, paid once. Prizm Developer and All of Prizm add up
              to 5 items to your library every 30 days, and you can buy more on top. Items you add with your plan or buy
              stay unlocked on your account, even after the plan ends. Items you haven&apos;t added lock again when it
              ends.
            </p>
            <p>
              You can use unlocked code in personal and commercial projects, client work included. Reselling or
              publishing the source files themselves isn&apos;t allowed. The{' '}
              <a href={`${STUDIO_PAGE_TO_PATH.terms}#developer-portal`} onClick={go('terms')}>
                Terms of Service
              </a>{' '}
              have the full license.
            </p>
          </div>
        </div>
      </section>

      <section id="cancelling" aria-labelledby="cancelling-title" className="doc-sec">
        <div className="hm-container hm-cols">
          <h2 id="cancelling-title" className="doc-sec__head">
            Cancelling and refunds
          </h2>
          <div className="doc-sec__body">
            <p>
              Monthly and yearly plans renew until you cancel, which you can do any time in Settings. Cancelling stops
              future charges and moves your account back to Free straight away, or to a one-time plan you bought before.
              One-time plans and marketplace items never renew.
            </p>
            <p>
              Automatic refunds are available for up to 7 days after your first subscription payment fully processes.
              Each account can receive one automatic refund. After those 7 days, or for any later refund, requests must be sent to our support team. Every refund is judged case by case,
              and no outcome is guaranteed.
            </p>
            <p>
              Payments go through Stripe&apos;s own checkout page, so your card number never reaches Prizm. If a charge
              looks wrong, email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}
