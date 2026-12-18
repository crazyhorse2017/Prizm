import { useState } from 'react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { PLAN_CATALOG, PRODUCT_LIMITS } from '../utils/plans.ts';
import type { PlanDefinition } from '../utils/plans.ts';
import { SUPPORT_EMAIL } from '../utils/contactEmails.ts';
import type { PlanTier } from '../types/prizm.ts';
import { Markdown } from '../components/content/Markdown.tsx';
import { contentList, fillTokens } from '../utils/content.ts';
import copy from '../../content/pages/pricing.json';

/**
 * Pricing (/pricing), a Grid document page. Every price and limit is read from PLAN_CATALOG in
 * src/utils/plans.ts, so this page can't drift from what Stripe charges. Buttons open the existing
 * checkout modal. The wording is in content/pages/pricing.json (Pages CMS); numbers stay here.
 * Styles: .doc-* and .pr-* in src/styles/pages.css.
 */

type Billing = 'monthly' | 'yearly';

const BILLING_OPTIONS: ReadonlyArray<{ id: Billing; label: string }> = [
  { id: 'monthly', label: copy.monthly },
  { id: 'yearly', label: copy.yearly },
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
  if (plan.billingInterval === 'month') return { price: `${dollars(plan.priceCents)}${copy.per_month}`, note: '' };
  if (plan.billingInterval === 'year') {
    return { price: `${dollars(plan.effectiveMonthlyCents)}${copy.per_month}`, note: '', save: yearlySavingPercent(plan) };
  }
  return { price: `${dollars(plan.priceCents)} ${copy.once}`, note: '' };
}

const has = (plan: PlanDefinition, product: 'design' | 'developer') => plan.products.includes(product);

const { rows: ROW, values: V } = copy;
const count = (n: number) => n.toLocaleString('en-US');
const yesNo = (on: boolean) => (on ? V.yes : V.no);

const ROWS: ReadonlyArray<{ label: string; value: (plan: PlanDefinition) => string }> = [
  { label: ROW.palettes, value: (p) => count(p.maxSavedPalettes) },
  { label: ROW.colors, value: (p) => count(p.maxSavedColors) },
  { label: ROW.ai_credits, value: (p) => count(p.dailyAiCredits) },
  { label: ROW.moods, value: (p) => (p.unlimitedMoodUses ? V.unlimited : String(p.dailyFreeMoodUses)) },
  { label: ROW.basic_exports, value: () => V.yes },
  { label: ROW.design_files, value: (p) => yesNo(has(p, 'design')) },
  { label: ROW.code_files, value: (p) => yesNo(has(p, 'developer')) },
  { label: ROW.marketplace, value: (p) => (has(p, 'developer') ? V.marketplace_plan : V.marketplace_free) },
  { label: ROW.crown, value: (p) => yesNo(p.tierGroup !== 'free') },
];

export function PricingPage() {
  const { openCheckoutModal } = usePrizm();
  const [billing, setBilling] = useState<Billing>('yearly');

  const columns: ReadonlyArray<{ name: string; plan: PlanDefinition }> = [
    { name: copy.plan_names.free, plan: PLAN_CATALOG.free },
    { name: copy.plan_names.color, plan: PLAN_CATALOG[`color_${billing}` as PlanTier] },
    { name: copy.plan_names.design, plan: PLAN_CATALOG[`design_${billing}` as PlanTier] },
    { name: copy.plan_names.developer, plan: PLAN_CATALOG[`developer_${billing}` as PlanTier] },
    { name: copy.plan_names.full, plan: PLAN_CATALOG[`all_${billing}` as PlanTier] },
  ];
  const pair = PLAN_CATALOG[`color_design_${billing}` as PlanTier];

  const tokens = {
    free_palettes: PRODUCT_LIMITS.free.palettes,
    free_colors: PRODUCT_LIMITS.free.colors,
    support_email: SUPPORT_EMAIL,
  };

  const choose = (tier: PlanTier) => () => openCheckoutModal(undefined, { initialTier: tier });


  return (
    <article className="hm doc prizm-page-enter">
      <header className="doc-top">
        <div className="hm-container hm-cols">
          <h1 className="doc-top__title">{copy.title}</h1>
          <div className="doc-top__lede">
            <Markdown text={copy.intro} />
          </div>
        </div>
      </header>

      <section className="pr-plans" aria-labelledby="pr-plans-title">
        <div className="hm-container">
          <h2 id="pr-plans-title" className="pr-plans__title">
            {copy.plans_title}
          </h2>
          <div className="pr-billing" role="group" aria-label={copy.billing_label}>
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
                  <th scope="row">{copy.price_row}</th>
                  {columns.map((c) => {
                    const { price, note, save } = priceLine(c.plan);
                    return (
                      <td key={c.name}>
                        <span className="pr-table__price">{price}</span>
                        {save ? <span className="pr-save">{fillTokens(copy.save, { percent: save })}</span> : null}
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
                          {fillTokens(copy.choose, { plan: c.name })}
                        </button>
                      </td>
                    ) : (
                      <td key={c.name}>
                        <button type="button" className="hm-link" onClick={choose(c.plan.id)}>
                          {fillTokens(copy.choose, { plan: c.name })}
                        </button>
                      </td>
                    )
                  )}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="pr-pair">
            {fillTokens(copy.pair, { price: priceLine(pair).price })}{' '}
            <button type="button" className="hm-link" onClick={choose(pair.id)}>
              {copy.pair_button}
            </button>
          </p>
        </div>
      </section>

      {contentList(copy.sections).map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="doc-sec">
          <div className="hm-container hm-cols">
            <h2 id={`${section.id}-title`} className="doc-sec__head">
              {section.title}
            </h2>
            <div className="doc-sec__body">
              <Markdown text={fillTokens(section.body, tokens)} linkClassName="" />
            </div>
          </div>
        </section>
      ))}
    </article>
  );
}
