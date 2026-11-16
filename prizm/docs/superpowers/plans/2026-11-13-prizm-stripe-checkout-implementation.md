# Prizm Live Stripe Checkout, Plus & Pro Tiers & Public Gold Crown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire Prizm to the 6 live Stripe Products/Prices and 2 first-month Coupons in `Prizm Labs` (`acct_1UbRt2PLEC1hgHe1`) with a streamlined Plus vs. Pro Checkout Modal, transparent Monthly/Yearly/Lifetime discount math, full Stripe Checkout Session + Webhook + Cancellation lifecycle on Cloudflare Workers, and public Gold Crown (`#E0AF68`) badges next to buyers' profiles across the Community Feed and Friends lists.

**Architecture:** `src/utils/plans.ts` defines the 6 paid plan variants (`plus_monthly`, `plus_yearly`, `plus_lifetime`, `pro_monthly`, `pro_yearly`, `pro_lifetime`), their live Stripe Product/Price/Coupon IDs, calculated discount metadata, and tiered entitlements (Plus: 15 palettes, 50 colors, 1,000 AI credits/day, 10 free moods/day, SCSS + Tailwind exports; Pro: 50 palettes, 200 colors, 3,000 AI credits/day, Unlimited moods, all exports including W3C JSON & bundles). `src/worker/router.ts` creates live Stripe Checkout Sessions via `fetch('https://api.stripe.com/v1/checkout/sessions')` when `STRIPE_SECRET_KEY` is configured (falling back to instant D1 sandbox activation in local tests), verifies sessions on return (`POST /api/billing/verify-session`) and via Web Crypto HMAC-SHA256 webhooks (`POST /api/billing/webhook`), cancels prior subscriptions on upgrade or cancellation, and exposes each user's resolved `planTier` + `isPro` flag on public Community Feed posts and Friends lists.

**Tech Stack:** React 19, TypeScript 5.8 (`.ts` / `.tsx`, erasable syntax), Vite 6, Tailwind CSS v4, Cloudflare Workers & D1 SQLite, Stripe REST API (`/v1/checkout/sessions`, `/v1/subscriptions`) + Web Crypto HMAC-SHA256.

**Spec:** `C:\Users\Ghost\.gemini\antigravity\scratch\prizm\docs\superpowers\specs\2026-11-13-prizm-stripe-checkout-design.md`

## Global Constraints

- **Host Environment (`AGENTS.md`):** `node`, `npm`, `npx`, and `git` are not installed on this Windows machine. Run static checks via `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"` and headless Chrome V8 tests via `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" all` (with `BypassSandbox: true` for Chrome CDP loopback).
- **TypeScript Rules:** Strictly erasable TypeScript (`interface`, `type`, `import type`, `export type`, `: Type`, `as Type` — zero `enum`, `namespace`, or parameter properties) compatible with both `tsc --noEmit` (`"strict": true`) and `tests/ts_strip.py`.
- **UI Primitives:** Zero native `alert()`, `confirm()`, `prompt()`, `<select>`, `<input type="color">`, or `<input type="range">`.
- **Backward Compatibility:** Legacy tier IDs `'premium_monthly'` and `'premium_lifetime'` must remain in `PLAN_CATALOG` so existing D1 rows and V2 tests continue to resolve cleanly.

## Review Focus

1. **Plus vs. Pro Export Gating Boundary:** A `plus_monthly`, `plus_yearly`, or `plus_lifetime` user must be allowed `png`, `css`, `scss`, and `tailwind` exports, while `json`, `txt`, and `bundle` remain locked for `pro_*` / `owner` (tested in Task 1 `plans.test.ts` and Task 2 `workerApi.test.ts`).
2. **Subscription Upgrade Double-Billing Prevention:** When an active `plus_monthly` user with an existing `stripeSubscriptionId` completes a `pro_yearly` or `pro_lifetime` Stripe Checkout Session, `/api/billing/verify-session` must issue `DELETE /v1/subscriptions/{oldSubId}` to cancel the old subscription before storing the new state (tested in Task 2 `workerApi.test.ts`).
3. **Webhook HMAC Signature Tampering & Replay Protection:** `POST /api/billing/webhook` must reject missing or forged `Stripe-Signature` headers (`400`) and stale timestamps (`> 300s` drift) before touching D1 (tested in Task 2 `workerApi.test.ts`).
4. **Expired Subscription Public Crown Suppression:** A user whose `plus_monthly` or `pro_yearly` `premium_expires_at` timestamp is in the past must resolve to `planTier: 'free'` and `isPro: false` on `GET /api/posts` and `GET /api/friends` so expired subscriptions do not keep displaying the public Gold Crown (tested in Task 2 `workerApi.test.ts`).
5. **Internal `_billing` Preferences Isolation:** Storing `_billing: { stripeCustomerId, stripeSubscriptionId }` inside `users.preferences_json` must not be wiped when the user saves theme/accent/accessibility settings via `PUT /api/preferences`, and must not leak raw Stripe IDs into public author objects (tested in Task 2 `workerApi.test.ts`).

---

### Task 1: Plus & Pro Plan Engine, Live Stripe Catalog & Discount Math (`src/types/prizm.ts`, `src/utils/plans.ts`, `tests/suites/plans.test.ts`)

**Files:**
- Modify: `src/types/prizm.ts`
- Modify: `src/utils/plans.ts`
- Test: `tests/suites/plans.test.ts`

**Interfaces:**
- Produces in `src/types/prizm.ts`:
  - `export type PlanTier = 'free' | 'plus_monthly' | 'plus_yearly' | 'plus_lifetime' | 'pro_monthly' | 'pro_yearly' | 'pro_lifetime' | 'premium_monthly' | 'premium_lifetime' | 'owner';`
  - `export type BillingInterval = 'none' | 'month' | 'year' | 'one_time';`
  - `export type TierGroup = 'free' | 'plus' | 'pro' | 'owner';`
  - Updated `PublicAuthor` / `FeedPost['author']` & `FriendRecord` with `planTier?: PlanTier; isPro?: boolean; badge?: string;`
- Produces in `src/utils/plans.ts`:
  - `PLAN_CATALOG`: frozen catalog containing `'free'`, `'plus_monthly'`, `'plus_yearly'`, `'plus_lifetime'`, `'pro_monthly'`, `'pro_yearly'`, `'pro_lifetime'`, `'premium_monthly'`, `'premium_lifetime'`, and `'owner'` with exact Stripe Product IDs, Price IDs, Coupon IDs, `discountPercent`, `effectiveMonthlyCents`, `annualSavingsCents`, `baselineAnnualCents`, and `breakEvenMonths`.
  - `export function isPaidTier(tier?: unknown): boolean`
  - `export function isRecurringTier(tier?: unknown): boolean`
  - `export function getTierGroup(tier?: unknown): TierGroup`
  - `export function resolveEffectiveTier(userRow: any, env?: any, nowIso?: string): PlanTier`
  - `export function getTierEntitlements(tier?: string | PlanTier)` (including `tierGroup`, `badge`, `allowProExports`, `allowFullBundleExports`)
  - `export function canUseExportFormat(tier: string | PlanTier, format: string | ExportFormat): boolean`

- [ ] **Step 1: Add failing tests in `tests/suites/plans.test.ts` for Plus & Pro plans, Stripe IDs, discount math, expiry, and split export permissions**

Add assertions in `tests/suites/plans.test.ts` verifying:
- `PLAN_CATALOG` contains `plus_monthly` (`price_1UbRzAPLEC1hgHe1oNmyMP2b`, `500` cents, `firstMonthPriceCents: 400`, `discountPercent: 20`, `stripeCouponId: 'PRIZM_PLUS_FIRST_MONTH_20'`), `plus_yearly` (`price_1UbSCSPLEC1hgHe1bdRisgqL`, `4500` cents, `effectiveMonthlyCents: 375`, `discountPercent: 25`, `annualSavingsCents: 1500`), `plus_lifetime` (`price_1UbS9GPLEC1hgHe1N0OOU91Z`, `7000` cents, `breakEvenMonths: 14`), `pro_monthly` (`price_1UbS9zPLEC1hgHe15YCNL1Pm`, `1000` cents, `firstMonthPriceCents: 600`, `discountPercent: 40`, `stripeCouponId: 'PRIZM_PRO_FIRST_MONTH_40'`), `pro_yearly` (`price_1UbSD8PLEC1hgHe1OQwHEhj8`, `9900` cents, `effectiveMonthlyCents: 825`, `discountPercent: 17.5`, `annualSavingsCents: 2100`), and `pro_lifetime` (`price_1UbSBVPLEC1hgHe1tyi7Hb5p`, `14000` cents, `breakEvenMonths: 14`).
- `getTierEntitlements('plus_monthly')` returns `maxSavedPalettes: 15`, `maxSavedColors: 50`, `dailyAiCredits: 1000`, `dailyFreeMoodUses: 10`, `unlimitedMoodUses: false`, `allowProExports: true`, `allowFullBundleExports: false`.
- `getTierEntitlements('pro_yearly')` returns `maxSavedPalettes: 50`, `maxSavedColors: 200`, `dailyAiCredits: 3000`, `dailyFreeMoodUses: Infinity`, `unlimitedMoodUses: true`, `allowProExports: true`, `allowFullBundleExports: true`.
- `canUseExportFormat('plus_monthly', 'scss') === true`, `canUseExportFormat('plus_monthly', 'tailwind') === true`, `canUseExportFormat('plus_monthly', 'json') === false`, `canUseExportFormat('plus_monthly', 'txt') === false`, `canUseExportFormat('plus_monthly', 'bundle') === false`, while `pro_monthly` / `pro_yearly` / `pro_lifetime` allow all 7 formats.
- `resolveEffectiveTier` checks `premium_expires_at` for `plus_monthly`, `plus_yearly`, `pro_monthly`, `pro_yearly`, and `premium_monthly`, while `plus_lifetime`, `pro_lifetime`, and `premium_lifetime` ignore `premium_expires_at`.
- `isPaidTier` returns `false` for `'free'` and invalid strings, and `true` for all `plus_*`, `pro_*`, `premium_*`, and `owner` tiers.

- [ ] **Step 2: Run the `plans` test suite to verify it fails**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" plans` (with `BypassSandbox: true`)
Expected: FAIL on missing `plus_*` / `pro_*` plans and helper exports.

- [ ] **Step 3: Implement updated types in `src/types/prizm.ts` and plan catalog/helpers in `src/utils/plans.ts`**

Update `src/types/prizm.ts` and `src/utils/plans.ts` with all 6 live Stripe plans, exact discount fields, `isPaidTier`, `isRecurringTier`, `getTierGroup`, `resolveEffectiveTier`, `getTierEntitlements`, and tiered `canUseExportFormat` (`PLUS_EXPORT_FORMATS = new Set(['scss', 'tailwind'])`, `PRO_ONLY_EXPORT_FORMATS = new Set(['json', 'txt', 'bundle'])`).

- [ ] **Step 4: Run `plans` test suite and `verify_repo.py` to confirm pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" plans` (with `BypassSandbox: true`)
Expected: PASS (`0 failed`).

---

### Task 2: Cloudflare Worker Live Stripe Checkout, Session Verification, Webhooks, Cancellation & Public Crown Metadata (`src/worker/router.ts`, `src/utils/apiClient.ts`, `tests/suites/workerApi.test.ts`, `src/utils/prizmIntelligence.ts`, `tests/suites/prizmIntelligence.test.ts`)

**Files:**
- Modify: `src/worker/router.ts`
- Modify: `src/utils/apiClient.ts`
- Modify: `src/utils/prizmIntelligence.ts`
- Test: `tests/suites/workerApi.test.ts`
- Test: `tests/suites/prizmIntelligence.test.ts`

**Interfaces:**
- Consumes from `src/utils/plans.ts`: `PLAN_CATALOG`, `resolveEffectiveTier`, `getTierEntitlements`, `canUseExportFormat`, `isPaidTier`, `isRecurringTier`, `getTierGroup`
- Produces in `src/worker/router.ts`:
  - `POST /api/billing/checkout`: accepts any valid paid `planId` (`plus_monthly`, `plus_yearly`, `plus_lifetime`, `pro_monthly`, `pro_yearly`, `pro_lifetime`, `premium_monthly`, `premium_lifetime`). When `env.STRIPE_SECRET_KEY` is set and `body?.sandbox !== true`, creates a Stripe Checkout Session via `POST https://api.stripe.com/v1/checkout/sessions` with `stripePriceId`, optional `stripeCouponId`, `client_reference_id`, `metadata`, and `subscription_data[metadata]`, returning `{ ok: true, mode: 'stripe_redirect', checkoutUrl, sessionId }`. When `!env.STRIPE_SECRET_KEY` or `body?.sandbox === true`, activates in D1 (`30d` for month, `365d` for year, `NULL` for one_time) and returns `{ ok: true, mode: 'sandbox', tier, entitlements, user, savedPaymentMethods }`.
  - `POST /api/billing/verify-session`: verifies a completed Stripe Checkout Session (`GET https://api.stripe.com/v1/checkout/sessions/{sessionId}?expand[]=subscription&expand[]=payment_intent.payment_method`), checks ownership (`client_reference_id` / `metadata.user_id`), cancels any previous active `stripeSubscriptionId` stored in `preferences_json._billing` if different from the new subscription, updates `users.plan_tier`, `users.premium_expires_at`, and `preferences_json._billing`, and returns `{ ok: true, tier, entitlements, user, savedPaymentMethods }`.
  - `POST /api/billing/webhook`: verifies `Stripe-Signature` header (`t=...,v1=...`) using Web Crypto `HMAC-SHA256` against `env.STRIPE_WEBHOOK_SECRET` (rejecting missing/invalid signatures or timestamps older than `300` seconds with `400`), and handles `checkout.session.completed`, `invoice.paid`, and `customer.subscription.deleted`.
  - `POST /api/billing/cancel`: if `env.STRIPE_SECRET_KEY` is set and `preferences_json._billing.stripeSubscriptionId` exists, calls `DELETE https://api.stripe.com/v1/subscriptions/{subId}` before resetting `plan_tier = 'free'`, `premium_expires_at = NULL`, and clearing `_billing.stripeSubscriptionId`.
  - `PUT /api/preferences`: preserves `existingPrefs._billing` when updating user UI preferences; `sanitizeUserRow` strips `_billing` from returned `user.preferences`.
  - `GET /api/posts`, `GET /api/auth/me` (`friends`), and `POST /api/friends`: SQL selects `u.plan_tier, u.premium_expires_at, u.email` and attaches `planTier`, `isPro: isPaidTier(tier)`, and `badge: getTierEntitlements(tier).badge` to `post.author` and each `friend` entry.
- Produces in `src/utils/apiClient.ts`:
  - `verifyCheckoutSession: (sessionId: string) => requestJson('/api/billing/verify-session', { method: 'POST', body: JSON.stringify({ sessionId }) })`
- Produces in `src/utils/prizmIntelligence.ts`:
  - `answerStudioAssistantMessage` accepts optional `planTier?: string` (in addition to `allowProOutputs?: boolean`) so `plus_*` users can generate `scss` and `tailwind` AI token outputs while `json` and `bundle` remain gated for `pro_*` / `owner` (keeping `allowProOutputs` backward-compatible when `planTier` is omitted).

- [ ] **Step 1: Add failing tests in `tests/suites/workerApi.test.ts` (and `prizmIntelligence.test.ts`) for live Stripe Checkout Session creation, `verify-session` upgrade cancellation, signed webhooks, `_billing` preservation, and public Crown metadata**

Add test cases in `tests/suites/workerApi.test.ts` testing:
1. Sandbox checkout for `plus_yearly` (`$45/yr`, `365d` expiry, `15` palettes / `50` colors / `1,000` credits / `10` free moods) and `pro_lifetime` (`$140`, `NULL` expiry, `50` palettes / `200` colors / `3,000` credits / unlimited moods).
2. Live Stripe mode (`env.STRIPE_SECRET_KEY = 'sk_live_test_mock'` with mocked `globalThis.fetch`):
   - `POST /api/billing/checkout` with `{ planId: 'plus_monthly' }` sends `price_1UbRzAPLEC1hgHe1oNmyMP2b` and `discounts[0][coupon]=PRIZM_PLUS_FIRST_MONTH_20` to `https://api.stripe.com/v1/checkout/sessions` and returns `{ ok: true, mode: 'stripe_redirect', checkoutUrl, sessionId }`.
   - `POST /api/billing/verify-session` activates `plus_monthly`, stores `_billing` internally, and when the user subsequently upgrades to `pro_yearly` via `verify-session`, issues `DELETE https://api.stripe.com/v1/subscriptions/sub_old_123` to prevent double-billing.
   - `PUT /api/preferences` preserves `_billing` while `GET /api/auth/me` does not leak `_billing` in `user.preferences`.
   - `POST /api/billing/cancel` issues `DELETE https://api.stripe.com/v1/subscriptions/sub_new_456` and reverts `planTier` to `'free'`.
3. `POST /api/billing/webhook`:
   - Rejects forged signature with `400`.
   - Accepts valid Web Crypto HMAC-SHA256 `Stripe-Signature` for `checkout.session.completed`, `invoice.paid` (extending `premium_expires_at`), and `customer.subscription.deleted` (reverting to `'free'`).
4. Public Gold Crown Flex:
   - `GET /api/posts` and `POST /api/friends` return `planTier: 'pro_lifetime'` and `isPro: true` on an active buyer's `post.author` and `friend` entry, and return `planTier: 'free'` and `isPro: false` when a buyer's subscription has expired.

- [ ] **Step 2: Run `workerApi` test suite to verify it fails**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi` (with `BypassSandbox: true`)
Expected: FAIL on new Stripe session/webhook endpoints and public `isPro` fields.

- [ ] **Step 3: Implement Stripe Checkout Session creation, `verify-session`, HMAC-SHA256 `webhook`, live cancellation, and public author `planTier`/`isPro` in `src/worker/router.ts`, `src/utils/apiClient.ts`, and `src/utils/prizmIntelligence.ts`**

Implement the endpoints and helpers in `src/worker/router.ts`, `src/utils/apiClient.ts`, and `src/utils/prizmIntelligence.ts`. Ensure `env.SESSION_SECRET` / `env.STRIPE_SECRET_KEY` / `env.STRIPE_WEBHOOK_SECRET` are added to `Env` in `src/types/prizm.ts`.

- [ ] **Step 4: Run `workerApi` and `prizmIntelligence` test suites + `verify_repo.py` to confirm pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi,prizmIntelligence` (with `BypassSandbox: true`)
Expected: PASS (`0 failed`).

---

### Task 3: Streamlined Checkout Modal (`PremiumCheckoutModal.tsx`), Stripe Return Sync (`PrizmContext.tsx`), Public Gold Crown UI (`FeedPage.tsx`, `ProfilePage.tsx`, `Sidebar.tsx`), and Docs (`DEPLOY.md`)

**Files:**
- Modify: `src/components/ui/PremiumCheckoutModal.tsx`
- Modify: `src/context/PrizmContext.tsx`
- Modify: `src/pages/FeedPage.tsx`
- Modify: `src/pages/ProfilePage.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/pages/CssGeneratorPage.tsx`
- Modify: `src/pages/SavedPalettesPage.tsx`
- Modify: `src/pages/PrizmAiPage.tsx`
- Modify: `DEPLOY.md`

**Interfaces:**
- Consumes from `src/utils/plans.ts`: `PLAN_CATALOG`, `isPaidTier`, `isRecurringTier`, `getTierGroup`, `getTierEntitlements`, `canUseExportFormat`
- Consumes from `src/utils/apiClient.ts`: `apiClient.checkoutBilling`, `apiClient.verifyCheckoutSession`

- [ ] **Step 1: Redesign `src/components/ui/PremiumCheckoutModal.tsx` into the clean Approach 1 Plan & Interval Picker**

Replace the credit-card inputs and 6-method tab clutter in `PremiumCheckoutModal.tsx` with:
- Clean `[ Monthly (Up to 40% OFF 1st mo) | Yearly (Save up to 25%) | Lifetime (Pay Once Forever) ]` interval pill switcher (`'month' | 'year' | 'one_time'`, defaulting to `'year'` or `'month'`).
- Two side-by-side tier cards (**Prizm Plus** vs. **Prizm Pro**):
  - **Prizm Plus:**
    - Monthly (`plus_monthly`): **\$4.00** first month (`20% OFF First Month`), then **\$5.00/mo**
    - Yearly (`plus_yearly`): **\$45.00/yr** (**\$3.75/mo** effective · `25% OFF — Save $15/yr vs $60/yr`)
    - Lifetime (`plus_lifetime`): **\$70.00** one-time (`Pay Once Forever · Breaks even in 14 months`)
    - Features: `15` saved palettes & `50` saved colors, `1,000` daily AI credits, `10` free Mood syntheses/day, `SCSS` + `Tailwind v4` exports, Public Gold Crown profile badge (`<CrownBadge label="Plus" />`).
  - **Prizm Pro (`MOST POPULAR`):**
    - Monthly (`pro_monthly`): **\$6.00** first month (`40% OFF First Month`), then **\$10.00/mo**
    - Yearly (`pro_yearly`): **\$99.00/yr** (**\$8.25/mo** effective · `17.5% OFF — Save $21/yr vs $120/yr`)
    - Lifetime (`pro_lifetime`): **\$140.00** one-time (`Pay Once Forever · Breaks even in 14 months`)
    - Features: `50` saved palettes & `200` saved colors, `3,000` daily AI credits, **Unlimited** Mood Synthesizer, All exports (`SCSS`, `Tailwind v4`, `W3C JSON`, `.txt`, Full Bundle), Public Gold Crown profile badge (`<CrownBadge label="Pro" />`).
- Clicking **Continue with Plus** or **Continue with Pro**:
  - Calls `apiClient.checkoutBilling({ planId })`.
  - If `res.data?.checkoutUrl` is returned (`mode === 'stripe_redirect'`), redirects via `window.location.assign(res.data.checkoutUrl)`.
  - If `mode === 'sandbox'` (local dev / test mode without `STRIPE_SECRET_KEY`), refreshes session, shows a success toast, and closes the modal.

- [ ] **Step 2: Add Stripe Checkout Return Handler in `src/context/PrizmContext.tsx`**

In `src/context/PrizmContext.tsx`, inspect `window.location.search` on mount:
- When `checkout=success` and `session_id` are present, call `apiClient.verifyCheckoutSession(sessionId)`, call `refreshSession()`, strip `checkout` and `session_id` from the URL with `window.history.replaceState`, and trigger `showToast('Stripe payment verified — your Prizm upgrade and Gold Crown are now active!', 'success')`.
- When `checkout=canceled` is present, strip `checkout` from the URL and trigger `showToast('Checkout canceled — no charges were made.')`.

- [ ] **Step 3: Render Public Gold Crown Flex (`<CrownBadge />`) in `FeedPage.tsx`, `ProfilePage.tsx`, and `Sidebar.tsx`, and align Plus/Pro labels across `CssGeneratorPage.tsx`, `SavedPalettesPage.tsx`, `PrizmAiPage.tsx`, and `DEPLOY.md`**

- `src/pages/FeedPage.tsx`: Next to `post.author?.displayName || post.author?.username`, render `{post.author?.isPro && <CrownBadge label={post.author?.badge || 'Pro'} size={11} />}`.
- `src/pages/ProfilePage.tsx`:
  - Next to `@user.username` in the profile header, render `{isPaidTier(planTier) && <CrownBadge label={entitlements.badge || 'Pro'} size={12} />}`.
  - Next to each friend's displayName in the Friends list, render `{friend.isPro && <CrownBadge label={friend.badge || 'Pro'} size={11} />}`.
  - Update `renderTierBadge()`, subscription expiry display (`isRecurringTier(planTier)`), cancellation button (`Cancel Subscription`), and upgrade CTA so both Plus and Pro (Monthly, Yearly, Lifetime) display accurately, and allow Plus users to click **Upgrade to Pro** if they want to step up from Plus to Pro.
- `src/components/Sidebar.tsx`: Show `<CrownBadge label={entitlements.badge} size={11} />` next to the signed-in user's name in the sidebar profile pill when `isPaidTier(planTier)` is true.
- `src/pages/CssGeneratorPage.tsx`, `src/pages/SavedPalettesPage.tsx`, `src/pages/PrizmAiPage.tsx`: Show `<CrownBadge label="Plus" />` on SCSS/Tailwind locks and `<CrownBadge label="Pro" />` on W3C JSON / Full Bundle / `.txt` locks.
- `DEPLOY.md`: Document `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` environment variables in Cloudflare Workers.

- [ ] **Step 4: Run full verification suites (`verify_repo.py` and `run_js_tests.py all`)**

Run:
1. `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
2. `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" all` (with `BypassSandbox: true`)
Expected: Both exit `0` with all tests passing and zero console/page errors.
