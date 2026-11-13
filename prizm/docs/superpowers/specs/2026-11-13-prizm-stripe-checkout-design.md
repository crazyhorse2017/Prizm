# Prizm Live Stripe Checkout, Plus & Pro Tiers, and Public Gold Crown Flex — Design Specification

**Date:** 2026-11-13  
**Status:** Ready for Approval  
**Stripe Account:** `Prizm Labs` (`acct_1UbRt2PLEC1hgHe1`, Live Mode)

---

## 1. Intent & Goals
- **Why:** Replace Prizm's crowded simulated checkout modal with a clean, production-backed **Stripe Checkout** integration mapped to the 6 live Stripe Products/Prices in `acct_1UbRt2PLEC1hgHe1`, surface transparent discount math for Monthly/Yearly/Lifetime options, and let paying members flex a public Gold Crown (`#E0AF68`) next to their profile across the Community Feed and Friends lists.
- **Goals:**
  1. Support **Plus** (`Basic` in Stripe) and **Pro** (`Midtier` in Stripe) across **Monthly**, **Yearly**, and **Lifetime** billing intervals with exact discount badges and auto-applied first-month Stripe coupons.
  2. Streamline `PremiumCheckoutModal.tsx` into a clean 2-tier comparison with a `[ Monthly | Yearly | Lifetime ]` interval toggle and a single **Continue to Stripe Checkout** CTA.
  3. Wire Cloudflare Worker (`src/worker/router.ts`) to create live Stripe Checkout Sessions (`POST /v1/checkout/sessions`), verify completed sessions on return (`POST /api/billing/verify-session`), verify signed Stripe webhooks (`POST /api/billing/webhook` via Web Crypto HMAC-SHA256), cancel live Stripe subscriptions on `POST /api/billing/cancel` or plan upgrades, and retain offline/sandbox test compatibility when `STRIPE_SECRET_KEY` is not set.
  4. Display `<CrownBadge />` (`#E0AF68`) publicly next to Plus, Pro, and Owner users on Community Feed posts (`FeedPage.tsx`), Friends lists (`ProfilePage.tsx`), Profile headers, and the Sidebar.
- **Non-Goals:**
  - Third-party iframe embeds inside the modal (Approach 2 rejected in favor of Approach 1).
  - Email/SMS verification delivery (scheduled as the next separate checklist item after Checkout).
- **Anti-Goals:**
  - Storing raw credit card numbers or CVVs anywhere in D1 or Worker logs.
  - Leaving a Stripe subscription active if a user cancels in-app or upgrades to another plan/lifetime tier.

---

## 2. Approaches Considered
1. **Approach 1 (Selected): Streamlined Plan Picker Modal → Stripe Hosted Checkout (`checkout.stripe.com`) + Return & Webhook Sync**
   - Removes manual card inputs and payment-method clutter from `PremiumCheckoutModal.tsx`. Clicking **Continue** creates a Stripe Checkout Session on the Cloudflare Worker with the appropriate Price ID and first-month coupon (`PRIZM_PLUS_FIRST_MONTH_20` or `PRIZM_PRO_FIRST_MONTH_40`), redirects to Stripe's hosted page (supporting Card, Apple Pay, Google Pay, Link, and Cash App Pay), and verifies payment on return (`?checkout=success&session_id=...`) and via webhook.
2. **Approach 2 (Rejected): Two-Step Modal with Embedded Stripe Checkout (`ui_mode: 'embedded'`)**
   - Rejected to keep the modal lightweight and avoid third-party iframe sizing/script overhead.

---

## 3. Tier Matrix, Live Stripe IDs & Discount Math

### 3.1 Live Stripe Catalog & Discount Calculations

| Plan ID | Tier | Interval | Stripe Product ID | Stripe Price ID | Price | Auto Coupon (1st Mo) | Effective Monthly | Discount / Value Badge |
|---|---|---|---|---|---|---|---|---|
| `plus_monthly` | **Plus** | Monthly | `prod_VchN8fyuda4t7M` | `price_1UbRzAPLEC1hgHe1oNmyMP2b` | `$5.00/mo` | `PRIZM_PLUS_FIRST_MONTH_20` (`$4.00` 1st mo) | `$5.00/mo` (`$4.00` mo 1) | `20% OFF First Month` |
| `plus_yearly` | **Plus** | Yearly | `prod_VchbcIrqfKw9DY` | `price_1UbSCSPLEC1hgHe1bdRisgqL` | `$45.00/yr` | — | `$3.75/mo` | `25% OFF (Save $15/yr vs $60/yr)` |
| `plus_lifetime` | **Plus** | Lifetime | `prod_VchYzj8El7NVCZ` | `price_1UbS9GPLEC1hgHe1N0OOU91Z` | `$70.00` once | — | `$0 recurring` | `Pay Once Forever (14-mo break-even)` |
| `pro_monthly` | **Pro** | Monthly | `prod_VchZYEMGm5aFfO` | `price_1UbS9zPLEC1hgHe15YCNL1Pm` | `$10.00/mo` | `PRIZM_PRO_FIRST_MONTH_40` (`$6.00` 1st mo) | `$10.00/mo` (`$6.00` mo 1) | `40% OFF First Month` |
| `pro_yearly` | **Pro** | Yearly | `prod_Vchcv6ORfZu6Ih` | `price_1UbSD8PLEC1hgHe1OQwHEhj8` | `$99.00/yr` | — | `$8.25/mo` | `17.5% OFF (Save $21/yr vs $120/yr)` |
| `pro_lifetime` | **Pro** | Lifetime | `prod_VchaJxM3A61Alr` | `price_1UbSBVPLEC1hgHe1tyi7Hb5p` | `$140.00` once | — | `$0 recurring` | `Pay Once Forever (14-mo break-even)` |

*(Backward compatibility: legacy stored values `'premium_monthly'` and `'premium_lifetime'` resolve to `plus_monthly` / `pro_monthly` and `pro_lifetime` equivalents so existing D1 rows and tests continue to work seamlessly.)*

### 3.2 Entitlements & Perks by Tier

| Capability | Free (`free`) | Prizm Plus (`plus_*`) | Prizm Pro (`pro_*`) | Owner (`owner`) |
|---|---|---|---|---|
| **Saved Palettes** | `3` | `15` | `50` | `∞` (`Infinity`) |
| **Saved Colors** | `7` | `50` | `200` | `∞` (`Infinity`) |
| **Daily AI Credits** | `300 / day` | `1,000 / day` | `3,000 / day` | `∞` (`Infinity`) |
| **Mood Synthesizer** | `3 free / day` (then `40` credits) | `10 free / day` (then `40` credits) | **Unlimited** (`0` credits) | **Unlimited** (`0` credits) |
| **Allowed Exports** | `PNG`, `CSS (:root)` | `PNG`, `CSS`, `SCSS`, `Tailwind v4` | `PNG`, `CSS`, `SCSS`, `Tailwind v4`, `W3C JSON`, `TXT`, `Full Bundle` | All (`∞`) |
| **Public Gold Crown** | No | **Yes (`#E0AF68` Crown)** | **Yes (`#E0AF68` Crown)** | **Yes (`#E0AF68` Crown)** |

---

## 4. Technical Architecture & Engineering Calls

1. **Plan Engine (`src/utils/plans.ts` & `src/types/prizm.ts`):**
   - Export `PLAN_CATALOG` with all 6 paid plan variants (`plus_monthly`, `plus_yearly`, `plus_lifetime`, `pro_monthly`, `pro_yearly`, `pro_lifetime`) + `free` + `owner` (plus legacy aliases `premium_monthly` / `premium_lifetime`), including `tierGroup` (`'free' | 'plus' | 'pro' | 'owner'`), `stripeProductId`, `stripePriceId`, `stripeCouponId`, `discountPercent`, `firstMonthPriceCents`, `effectiveMonthlyCents`, `annualSavingsCents`, `baselineAnnualCents`, and `breakEvenMonths`.
   - Export helper `isPaidTier(tier)` returning `true` for any `plus_*`, `pro_*`, `premium_*`, or `owner` tier.
   - Update `canUseExportFormat(tier, format)` so Plus unlocks `scss` and `tailwind`, while Pro and Owner additionally unlock `json`, `txt`, and `bundle`.
2. **Cloudflare Worker Stripe Endpoints (`src/worker/router.ts`):**
   - **`POST /api/billing/checkout`:**
     - Validates `planId` (rejects `owner` with `403 OWNER_PLAN_RESTRICTED`; accepts `plus_monthly`, `plus_yearly`, `plus_lifetime`, `pro_monthly`, `pro_yearly`, `pro_lifetime`, and legacy aliases `premium_monthly` / `premium_lifetime`).
     - **Live Stripe Mode** (`env.STRIPE_SECRET_KEY` present and `body?.sandbox !== true`):
       - Calls `POST https://api.stripe.com/v1/checkout/sessions` (form-urlencoded) with:
         - `mode`: `'subscription'` for Monthly/Yearly, `'payment'` for Lifetime
         - `line_items[0][price]`: `plan.stripePriceId`, `line_items[0][quantity]`: `'1'`
         - `discounts[0][coupon]`: `plan.stripeCouponId` (for `plus_monthly` -> `PRIZM_PLUS_FIRST_MONTH_20`, `pro_monthly` -> `PRIZM_PRO_FIRST_MONTH_40`)
         - `client_reference_id`: `currentUser.id`
         - `metadata[user_id]`: `currentUser.id`, `metadata[plan_id]`: `plan.id`
         - For `mode === 'subscription'`: `subscription_data[metadata][user_id] = currentUser.id`, `subscription_data[metadata][plan_id] = plan.id`
         - `success_url`: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`
         - `cancel_url`: `${origin}/?checkout=canceled`
       - Returns `{ ok: true, mode: 'stripe_redirect', checkoutUrl: session.url, sessionId: session.id }`.
     - **Sandbox / Offline Test Mode** (`!env.STRIPE_SECRET_KEY` or `body?.sandbox === true`):
       - Activates `plan.id` immediately in D1 (`30` days expiry for monthly, `365` days for yearly, `NULL` for lifetime) and returns `{ ok: true, mode: 'sandbox', tier: bundle.user.planTier, entitlements: bundle.user.entitlements, user: bundle.user, savedPaymentMethods: bundle.savedPaymentMethods }`.
   - **`POST /api/billing/verify-session`:**
     - Accepts `{ sessionId }`, fetches `GET https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription&expand[]=payment_intent.payment_method` with `env.STRIPE_SECRET_KEY`.
     - Verifies `session.status === 'complete'` (or `session.payment_status === 'paid'`) and `session.client_reference_id === currentUser.id || session.metadata?.user_id === currentUser.id`.
     - **Engineering Call — Upgrade & Subscription Replacement:** Stores `stripeCustomerId` and `stripeSubscriptionId` inside `users.preferences_json` (`_billing` metadata key, avoiding any new SQL schema migration). If the user previously had a different active `stripeSubscriptionId`, cancels the old subscription via `DELETE https://api.stripe.com/v1/subscriptions/${oldSubId}` so upgrading from Plus → Pro or Monthly → Yearly/Lifetime never double-bills.
     - Updates `users.plan_tier = planId` and sets `premium_expires_at` (from `subscription.current_period_end` or `+30`/`+365` days for recurring, `NULL` for lifetime).
   - **`POST /api/billing/webhook`:**
     - **Engineering Call — Full Recurring Lifecycle:** Verifies `Stripe-Signature` header using Web Crypto `HMAC-SHA256` against `env.STRIPE_WEBHOOK_SECRET`. Handles:
       - `checkout.session.completed`: Activates `metadata.plan_id` for `metadata.user_id` and records `stripeCustomerId` / `stripeSubscriptionId`.
       - `invoice.paid`: Extends `premium_expires_at` for the subscription's `metadata.user_id` on recurring monthly/yearly renewals.
       - `customer.subscription.deleted`: Reverts `users.plan_tier = 'free'` and `premium_expires_at = NULL`.
   - **`POST /api/billing/cancel`:**
     - **Engineering Call — Live Stripe Cancellation:** If `env.STRIPE_SECRET_KEY` is present and the user has an active `stripeSubscriptionId` in `preferences_json`, calls `DELETE https://api.stripe.com/v1/subscriptions/${subId}` on Stripe before resetting `plan_tier = 'free'` and `premium_expires_at = NULL` in D1.
3. **Public Gold Crown Flex (`src/worker/router.ts`, `FeedPage.tsx`, `ProfilePage.tsx`, `Sidebar.tsx`):**
   - Update `GET /api/posts`, `GET /api/friends`, and `POST /api/friends` SQL queries to select `u.plan_tier, u.premium_expires_at, u.email` and compute `planTier` and `isPro: isPaidTier(tier)` on `post.author` and `friend` objects.
   - Render `<CrownBadge />` beside the author's display name on every Community Feed card (`FeedPage.tsx`), beside every friend in `ProfilePage.tsx`, and beside the signed-in user's name in `ProfilePage.tsx` and `Sidebar.tsx`.
4. **Clean Checkout Modal & Return Handler (`src/components/ui/PremiumCheckoutModal.tsx` & `src/context/PrizmContext.tsx`):**
   - `PremiumCheckoutModal.tsx`: Clean `[ Monthly | Yearly | Lifetime ]` interval switcher with discount badges (`Up to 40% OFF 1st mo`, `Save up to 25%`, `Pay Once Forever`), side-by-side **Prizm Plus** & **Prizm Pro** cards showing exact prices, effective monthly breakdown, discount callout (`20% OFF 1st mo` / `25% OFF` / `40% OFF 1st mo` / `17.5% OFF` / `Pays for itself in 14 mo`), feature checklist, and a single **Continue to Stripe Checkout** button per tier (redirecting to `res.data.checkoutUrl` when returned, or completing in-place in sandbox mode).
   - `PrizmContext.tsx`: On initial mount, checks `window.location.search` for `?checkout=success&session_id=...` (or `?checkout=canceled`), calls `apiClient.verifyCheckoutSession(sessionId)` to activate the tier, cleans the URL query params via `window.history.replaceState`, and shows a celebratory toast.
