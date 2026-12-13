# Product plans: Free, Color, Design, Developer, All of Prizm (plan, 2026-12-12)

Built 2026-12-13 (see Built, at the end). This replaces Plus, Pro and Premium for new buyers. Prices are the owner's to set.

## Plans

| Plan | Access |
| --- | --- |
| Free | The free features of Color, Design and Developer |
| Color | Premium Color features |
| Design | Premium Design features |
| Developer | Premium Developer features |
| All of Prizm | Premium features across all three |

New plans are sold monthly and yearly. Whether lifetime is sold is still open (see Still to settle 3).

**Pricing guide:** All of Prizm sits clearly below the three single plans added together, about 1.5 to 2 times one plan, so anyone using two products picks it.

## What's free and what each plan adds (draft, owner to confirm)

Today's free tools stay free. They're what brings people in from search.

- **Free, every product:**
  - all the Color tools;
  - the Palette Grader, Contrast Checker, Design Preview, Gradient Generator and basic Photo Editor;
  - the CSS Generator's CSS and SVG;
  - PNG and CSS exports;
  - today's free limits: 3 saved palettes, 7 saved colors, 300 daily AI credits, 3 daily moods.
- **Color:**
  - higher shared limits for saved palettes and colors, and for AI credits;
  - more daily moods.
  - **Owner to decide:** Color has the fewest paid-only features, so it's mostly limits. Consider a lower price, or new Color-only features later.
- **Design:**
  - Photo Editor Pro and Projects (`/design/projects`);
  - design-app swatch files (ASE, ACO, Sketch, Procreate, PDF);
  - Design AI tools;
  - higher shared limits for saved palettes and colors, and for AI credits.
- **Developer:**
  - every code format (Sass, Less, Stylus, Tailwind v3 and v4, CSS-in-JS, CSS Modules);
  - token JSON (W3C, Style Dictionary, Tokens Studio) and the full bundle;
  - Marketplace items that are free with Pro today;
  - higher AI credits.
- **All of Prizm:** everything above, with the highest limits.

Only list what exists. Ideas without a feature behind them (extensions, CLI tools, "ecosystem benefits") stay off the pricing page until they ship.

## Locked decisions (owner, 2026-12-12)

1. **Prizm AI:** one shared daily-credit pool, used on every page. Each plan raises it, whichever product the user is in, and All of Prizm is highest. When a user has several plans, the largest one counts.
2. **Saved palettes and colors** are shared by Color and Design, so either plan raises the shared limit. All of Prizm is highest. Nobody has to buy both just to raise one shared limit.
3. **Photo Editor Pro** belongs to the Design plan. (Until the new plans ship it's gated by `hasProAccess`; see the Photo Editor Pro spec.)
4. **Moderators** get All of Prizm-level access with no subscription. The owner, co-owners and admins keep Unlimited.
5. **Existing customers are grandfathered.** No one is downgraded automatically, and nothing anyone bought is taken away. That covers Plus, Pro, Premium and especially lifetime buyers.
6. **Lifetime purchases** keep their entitlements forever. New plans have no lifetime option for now.
7. **Access comes from Prizm, not from Stripe.** The backend decides what a user can use, and Stripe only reports payment status. That keeps grandfathering, moderator access, bundles and future plan changes simple.

## Entitlements model (backend)

- A new table, **`entitlements`**: `id`, `user_id`, `product` (`color` | `design` | `developer`), `source`, `status` (`active` | `past_due` | `canceled` | `expired`), `starts_at`, `ends_at` (null means it never ends), `stripe_subscription_id` (nullable), `note`, and timestamps.
  - `source` is one of `stripe`, `legacy_plus`, `legacy_pro`, `lifetime`, `staff`, `grant`.
  - All of Prizm is stored as three rows, one per product, from one Stripe subscription.
- **Access** is the set of products with at least one active row. **Limits** come from a table in `plans.ts`: the largest value across the user's products, with a bonus row when all three are held. Staff roles override everything, as today.
- **Stripe webhooks** only write and update `source = 'stripe'` rows. Checkout picks a product or the bundle; the webhook maps the Stripe price to products.
- **Helpers** in `plans.ts`: `hasProduct(ent, 'design')`, `hasAllProducts(ent)`. `hasProAccess` stays during the move and then becomes "has every product" for legacy callers. UI and Worker gates switch to `hasProduct`.
- **Migration:** one idempotent script, plus a runtime guard in `schema.ts` like `ensureDeveloperSchema`. It never touches live D1 without the owner.
  - **Pro and Pro lifetime:** `legacy_pro` rows for all three products. Pro already included everything.
  - **Plus, Premium and their lifetime tiers:** a `legacy_plus` row that keeps exactly today's Plus benefits (limits, the Plus export formats, the Crown). **Owner to decide:** whether legacy Plus also gets any new paid features, such as Photo Editor Pro.
  - **Lifetime** rows have `ends_at = null`. **Recurring legacy** rows follow the existing Stripe subscription until it's canceled.
  - **Moderators:** `staff` rows, kept while the role lasts and removed when it ends.

## Owner's answers (2026-12-12, second round)

1. **Gold Crown:** every paid plan (Color, Design, Developer, All of Prizm), and moderators through their free access. Free users get none. It still means "paying member".
2. **Legacy mapping.** No existing customer loses anything they paid for.
   - **Plus → Color + Design,** with those products' current premium features, Photo Editor Pro included. Today's Plus also includes Sass, Less, Stylus, Tailwind, CSS-in-JS and CSS Modules, which now belong to Developer. Those Plus customers keep the formats through a `legacy_plus` grant.
   - **Premium** (`premium_monthly` and `premium_lifetime`) carries Plus's limits and Stripe product today, so it maps like Plus.
   - **Pro → All of Prizm.**
   - **Lifetime buyers** keep their mapped products permanently (`ends_at = null`).
3. **Prices (proposed starting points, not final):**

   | Plan | Monthly | Yearly | Lifetime |
   | --- | --- | --- | --- |
   | Color | $4.99 | $49.99 | $79.99 |
   | Design | $7.99 | $79.99 | $129.99 |
   | Developer | $13.99 | $79.99 | $209.99 |
   | All of Prizm | $24.99 | $149.99 | $399.99 |

   No automatic first-month discount. Run introductory promotions only when needed.
4. **Limits:**

   | Resource | Free | One product plan | All of Prizm |
   | --- | --- | --- | --- |
   | Saved palettes (shared by Color and Design) | 10 | 100 | 250 |
   | Saved colors | 25 | 250 | 1,000 |
   | Colors per palette | 10 | 10 | 10 |
   | Prizm AI credits a day (shared) | 300 | 1,500 | 3,000 |
   
   - Any one plan raises the shared limits, so no one needs two plans to raise one shared limit.
   - All of Prizm has larger limits, not unlimited ones.
   - The 10-color palette stays free.
   - Existing mood limits stay.

## Revised (owner, 2026-12-12, third round): these replace the matching items above

1. **Prices.** Monthly and yearly only; no new lifetime products. Existing lifetime purchases are grandfathered permanently.

   | Plan | Monthly | Yearly |
   | --- | --- | --- |
   | Color | $4.99 | $49.99 |
   | Design | $7.99 | $79.99 |
   | Developer | $13.99 | $139.99 |
   | All of Prizm | $18.99 | $189.99 |

   All of Prizm is cheaper than Design + Developer ($21.98).
2. **AI credits** keep today's cost system (40 to 125 a request). Daily allowance: Free 300, one product plan 1,500, All of Prizm 3,000.
3. **Moods** keep today's daily generation limits: Free 3, Plus and legacy equivalents 10, Pro and All of Prizm unlimited. The single product plans keep the free 3 until mood generation is given to a product. There is no "saved moods" feature.
4. **The free tier grows** to 10 saved palettes (from 3) and 25 saved colors (from 7). The Updates entry says so as an improvement.

All earlier open questions are settled; only the Color plan's features beyond higher limits are left for later.

## Touches when built

`plans.ts`, `types/prizm.ts`, the Stripe checkout and webhook in `router.ts`, a migration and `schema.ts`, the Pricing page, `PremiumCheckoutModal`, every `hasProAccess` and `canUseExportFormat` gate, the Terms page (what each plan includes), an Updates entry, and tests (`plans` suite: mapping, limits, grandfathering, staff).

## Built (2026-12-13)

What shipped differs from the Entitlements model above in one way: there is **no `entitlements` table**.

- **One plan per account, as before.** `users.plan_tier` holds the plan and the existing `_billing` blob, Stripe webhook, renewal, cancel and refund code are reused. Each `PLAN_CATALOG` entry carries `products` (`color`, `design`, `developer`), and `getTierEntitlements` derives access and limits from them, so legacy tiers are mapped by their catalog entry: Plus to Color + Design (keeping the Plus code formats, `legacyPlusFormats`), Premium and Pro to all three. Staff and moderators get all three.
- **Plans on sale** (`PRODUCT_PLAN_IDS`): `color_*`, `design_*`, `developer_*`, `all_*`, monthly and yearly, plus `color_design_*` ($12.98 / $129.98, the sum of the two). The pair exists because one subscription can't be stacked on another: without it, someone on Color who wants Design would have to drop Color or jump to All of Prizm.
- **Switching plans** replaces the subscription (the old one is cancelled), so `planChangeProblem` refuses a switch that would drop a product the current plan has, and a plan a lifetime purchase already covers.
- **Lifetime purchases are kept underneath.** Taking a subscription on top of a lifetime plan stores it as `_billing.lifetimeTier`; its products and limits still count, and the account falls back to it when the subscription ends, is cancelled or refunded.
- **Stripe prices are made at checkout** (`line_items[0][price_data]`, from `priceCents`) because the new plans have no Price ids, so the catalog and Stripe can't drift. Real Price ids can be added to the catalog later; checkout then uses them.
- **Old checkouts still activate.** Checkout only sells the new plans, but a paid session or renewal for Plus, Pro or Premium (started before the switch) still activates (`ACTIVATABLE_PLANS`).
- **Gates:** `hasProduct(ent, p)`; exports by `exportFormatProduct`; the Developer Portal allowance by `developer`; `hasProAccess` now means all three products.
- Photo Editor Pro is not built yet; its gate becomes `hasProduct(ent, 'design')`.
