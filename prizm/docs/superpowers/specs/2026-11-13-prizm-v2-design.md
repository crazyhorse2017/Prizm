# Prizm V2 — Expanded Feature & Monetization Architecture Design Document

**Date:** 2026-11-13  
**Target Workspace:** `C:\Users\Ghost\.gemini\antigravity\scratch\prizm`  
**Status:** Checked & Updated — Ready for User Approval  
**Supersedes / Extends:** [2026-11-12-prizm-design.md](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/docs/superpowers/specs/2026-11-12-prizm-design.md)

---

## 1. Intent & Why

Prizm V2 evolves Prizm from an open sandbox of color calculators into a personalized, accessible, sustainable design platform while strictly honoring its **zero-external-API-key, card-free Cloudflare Workers + D1** engineering foundation (`AGENTS.md`). It adds:
1. Orchid Purple default visual branding with customizable dynamic accent syncing (`Active Color` as accent) and matching homepage ripple feedback.
2. Full accessibility guidelines compliance: **WCAG 2.2 AAA High Contrast Mode** + **both** Assistive Color Universal Design (Okabe–Ito) UI re-coloring and whole-screen **Machado–Oliveira–Fernandes (2009)** linear-RGB simulation across all 4 colorblindness classes (`Protanopia`, `Deuteranopia`, `Tritanopia`, `Achromatopsia`).
3. Anti-frustration interaction polish: unselectable UI display chrome (`user-select: none`) to prevent accidental highlighting while clicking banner ripples or controls, GDPR-honest cookie consent (`Decline` truly suppresses non-essential browser persistence), MDN `CSS Reference` footer link, and a streamlined modal + row-paginated `Color Catalog (Over 900 colors)`.
4. Three major creative & scientific upgrades: **Color of the Day** (global D1 384-day cooldown across all 975 catalog entries), **Image Eyedropper & K-Means Palette Extractor**, and **OKLCH / CIELAB perceptually uniform gradients** (both CSS Color 4 output and custom math-interpolated PNG exports).
5. **Prizm AI Revamp** (chat-first UI, 300 daily credits Free / 1,000 Pro, 40–125 complexity-scaled prompt cost, 3 free daily Mood & Theme uses then Option A `40` credits on Free or Unlimited on Pro, daily reset with zero rollover, expanded color-engineering tools) paired with **Free vs. Pro Tiers**, **PNG + CSS free / SCSS + Tailwind v4 + Pro bundles gated**, a **custom in-app sandbox checkout** (no external Stripe embeds; `$5/mo` with 20% off first month at `$4`, or `$40` one-time Lifetime), Gold-Crown (`#E0AF68`) locked indicators, and an **exclusive unlimited `owner` tier** strictly bound to the creator's account.

---

## 2. Selected Architectural Approach (Approach 1)

**Full-Stack Worker + Additive Cloudflare D1 Migration (`migrations/0002_v2_features.sql`)**

- Preserves all existing live `prizm-db` users and saved data by running an additive SQL migration (`migrations/0002_v2_features.sql`) while updating `migrations/0001_init.sql` only for clean fresh deployments.
- Cloudflare Workers (`src/worker/router.js`) is authoritative for:
  - Shared daily **Color of the Day** selection and its 384-day exclusion window (`daily_color_history`).
  - Per-user daily AI credits (`300/day` Free, `1,000/day` Pro, `∞` Owner) and daily Mood Synthesizer uses (`3 free/day` then `40` credits on Free; `∞` on Pro & Owner) in `ai_daily_usage`.
  - Storage cap enforcement (`3 palettes / 7 colors` Free, `15 palettes / 50 colors` Pro, `∞` Owner).
  - Account-scoped preference synchronization (`theme`, `accent`, `highContrast`, `cvdMode`, `cvdAssist`, `cvdSimulateScreen`).
  - Custom in-app sandbox checkout, plan switching/cancellation, and non-sensitive masked payment preview methods (`saved_payment_methods`).

---

## 3. Database Schema Extensions (`migrations/0002_v2_features.sql`)

Additive SQL statements (executed once in Cloudflare `prizm-db` Console; also mirrored into `0001_init.sql` for fresh installs):

1. **`users` column extensions:**
   - `plan_tier TEXT NOT NULL DEFAULT 'free'` (`'free' | 'premium_monthly' | 'premium_lifetime' | 'owner'`)
   - `preferences_json TEXT NOT NULL DEFAULT '{}'` (stores `{ theme, accent, highContrast, cvdMode, cvdAssist, cvdSimulateScreen }`)
   - `premium_expires_at TEXT` (ISO billing period date for monthly subscriptions; `NULL` for Free/Lifetime/Owner)
2. **`daily_color_history` table (shared across all visitors):**
   - `pick_date TEXT PRIMARY KEY` (`YYYY-MM-DD` UTC)
   - `hex TEXT NOT NULL`
   - `name TEXT NOT NULL`
   - `created_at TEXT NOT NULL`
   - Index: `idx_daily_color_hex_date` on `(hex, pick_date DESC)`
3. **`ai_daily_usage` table:**
   - `user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
   - `usage_date TEXT NOT NULL` (`YYYY-MM-DD` UTC)
   - `credits_used INTEGER NOT NULL DEFAULT 0`
   - `mood_uses INTEGER NOT NULL DEFAULT 0`
   - `updated_at TEXT NOT NULL`
   - `PRIMARY KEY (user_id, usage_date)`
4. **`saved_payment_methods` table (PCI-safe sandbox display metadata only):**
   - `id TEXT PRIMARY KEY` (`pm_<uuid>`)
   - `user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
   - `method_type TEXT NOT NULL DEFAULT 'card'` (`'card' | 'apple_pay' | 'google_pay' | 'paypal' | 'link' | 'cash_app'`)
   - `label TEXT NOT NULL DEFAULT ''`
   - `brand TEXT NOT NULL DEFAULT 'Card'`
   - `last4 TEXT` *(nullable — card types store 4 digits only; express wallets may leave `NULL`)*
   - `exp_month TEXT` *(nullable)*
   - `exp_year TEXT` *(nullable)*
   - `created_at TEXT NOT NULL`

---

## 4. Detailed Feature Specifications

### 4.1 Accent System, Orchid Purple Default, Dynamic Active Color & Click Ripples (#1, #5, #7)
- **Default Accent (`#8B75C9` Orchid Purple):** `:root` / `html.dark` sets `--accent: #8B75C9`, `--accent-contrast: #FFFFFF`, `--accent-soft: rgba(139, 117, 201, 0.16)` (Light mode default `--accent: #725BB8`). `DEFAULT_GUEST.accent` and Settings Reset both default to `'purple'`.
- **Fixed Crown Gold Token (`--crown-gold: #E0AF68`):** Always stays Prizm Gold (`#E0AF68`) regardless of selected accent, Light/Dark polarity, or Active-Color override so every `<Crown />` badge on Pro-locked controls/exports consistently renders in Prizm Gold.
- **Active Color as Accent (`accent: 'active'`):**
  - Settings includes an interactive `"Active Color"` option tile alongside the 5 named presets (`Orchid Purple`, `Prizm Gold`, `Coral Spark`, `Mint Jade`, `Sky Cobalt`).
  - Whenever `settings.accent === 'active'`, `PrizmContext` applies computed CSS custom properties on `document.documentElement`:
    - `--accent: activeColor`
    - `--accent-contrast: recommendedTextColor(activeColor)`
    - `--accent-soft: rgba(r, g, b, 0.16)`
  - Updating `activeColor` anywhere dynamically updates the UI accent while `'active'` is enabled.
  - **Persistence:** Synced via `PUT /api/preferences` into `users.preferences_json` in D1 whenever signed in so it persists across sessions for that account; stored locally in `localStorage` only while cookie preferences allow (`prizm_cookie_consent.preferences === true`), clearing cleanly when cookies/storage are cleared or declined.
- **Homepage Ripple Colors (`RippleBannerCanvas.jsx`):**
  - Ambient/base rings stay in their original neutral slate (`rgba(148, 163, 184, alpha)` dark / `rgba(71, 85, 105, alpha)` light).
  - Click-triggered pulses read resolved `--accent` dynamically from `document.documentElement` computed style (`getComputedStyle`), rendering clicked ripples in Orchid Purple by default or matching whichever accent / Active Color is enabled in Settings.

### 4.2 High Contrast Mode & Dual-Mode Colorblindness Accessibility (#3)
Located in `SettingsPage.jsx`:
1. **High Contrast Mode (`highContrast` toggle):**
   - Applies `data-high-contrast="true"` on `<html>`.
   - Dark High Contrast: `#000000` background, `#0A0D14` surface, `#141923` panel, `#FFFFFF` text (`21:1`), `#E2E8F0` secondary text (`>= 13:1`), crisp `2px` `#CBD5E1` borders, opaque containers, `3px` focus outlines, underlined links.
   - Light High Contrast: `#FFFFFF` background, `#F8FAFC` surface, `#EEF2F7` panel, `#000000` text (`21:1`), `#1E293B` secondary text (`>= 12:1`), `2px` `#1E293B` borders, enforced readable accent polarity.
2. **All 4 Colorblindness Modes (`cvdMode`: `normal | protanopia | deuteranopia | tritanopia | achromatopsia`):**
   - **A. Assistive CVD-Safe UI Re-coloring (`cvdAssist`, enabled by default when `cvdMode !== 'normal'`):**
     Remaps semantic status tokens to **Okabe–Ito Color Universal Design (CUD)** / WCAG luminance-safe pairs (`protanopia` & `deuteranopia` -> `#0072B2` success / `#E69F00` warning / `#D55E00` danger; `tritanopia` -> `#009E73` success / `#CC79A7` warning / `#E11D48` danger; `achromatopsia` -> distinct high-luminance monochrome separation + border style differentiation).
   - **B. Whole-App Vision Simulation Filter (`cvdSimulateScreen` toggle):**
     Embeds `<filter id="prizm-cvd-screen-filter" color-interpolation-filters="linearRGB">` using the exact **Machado–Oliveira–Fernandes (2009)** matrices (`protanopia`, `deuteranopia`, `tritanopia`) and **ITU-R BT.709** luminance matrix (`achromatopsia`) applied across the workspace container (plus a floating high-contrast `Exit Vision Simulation` reset pill when active).

### 4.3 Unselectable Display Chrome (`user-select: none`) (#4)
- `.prizm-ui-noselect` (`user-select: none; -webkit-user-select: none;`) applied across display chrome:
  - Sidebar header (`PrizmLogo`, icon controls), section titles, nav items, footer (`Active Color`, `Profile` badge, `CSS Reference` link).
  - Homepage hero banner text/buttons/`COLOR SYSTEMS` badges & interactive ripple banner zone, plus Workspace Module cards.
  - All tool selector buttons, mode tabs (`HSL`/`RGB`/`HWB`, Harmony selectors, CVD selectors, Accent presets, Gradient presets/spaces, filter chips, `Load More Colors`, modal headers/action buttons, sliders, dropdowns).
- Regular copyable content stays freely selectable (`select-text`): paragraphs, color theory text, Color Catalog modal copy, HEX/RGB/HSL/OKLCH/CMYK values, code blocks (`<pre>/<code>`), AI chat replies, inputs/textareas, and Community Feed posts.

### 4.4 Cookie Consent Banner & Strict Decline Semantics (#8)
- Fixed bottom bar (`CookieConsentBanner.jsx`) featuring **Accept**, **Decline**, and **Customize** buttons.
- Remains open across pages until an option is chosen; disappears permanently once submitted (`Customize` includes Necessary Auth Cookie [always required only if user signs in] vs Workspace Preferences [`localStorage` guest theme/accent/activeColor/palette]).
- **Decline Enforcement:** Clicking **Decline** (or disabling Preferences in Customize) immediately removes `prizm_v1_guest_state` and any non-essential storage keys, blocks writing workspace preferences to `localStorage`/cookies for signed-out sessions, and keeps only the minimal compliance tombstone (`prizm_cookie_consent`) so the banner stays dismissed cleanly. Settings exposes a `"Cookie Preferences"` button to update consent anytime.

### 4.5 Color of the Day (`ColorOfTheDayPage.jsx` + `/api/daily-color`) (#2)
- **Sidebar Placement:** Dedicated sidebar section `Daily Highlight` -> `Color of the Day` (route `'daily-color'`).
- **Global Catalog Pool (975 colors) & 384-Day Cooldown:**
  - `GET /api/daily-color` keys on today's UTC date (`YYYY-MM-DD`).
  - If `daily_color_history` already has `pick_date = today`, returns today's record immediately so all users see the same Color of the Day.
  - Otherwise, selects all `hex` picked within the last **384 days** (`pick_date > date(today, '-384 days')`), filters `COLOR_CATALOG` (`975` colors) down to the eligible unblocked set, and chooses one color uniformly at random via Web Crypto `crypto.getRandomValues` (each unblocked color — including ones whose 384-day cooldown just ended — has an equal `1 / eligible.length` probability with no priority or forced re-pick). Persists via `INSERT OR IGNORE` and re-reads to guarantee atomicity.
  - Shows pool stats (`X / 975 colors eligible · 384-day cooldown`), full catalog metadata, WCAG contrast badges, formats, recent daily archive, and one-click `Explore`, `Set Active Color`, `Mix`, and `Save Color`.
  - *(Our Call)* Offline / No-D1 fallback deterministically maps date -> `COLOR_CATALOG` index with an `"Offline Preview"` badge.

### 4.6 Color Catalog (`Color Catalog (Over 900 colors)`) & Modal Pagination (#14)
- Catalog stays at **975** unique colors (no further expansion); page header reads **`Color Catalog (Over 900 colors)`** (`HomePage` card updated to `"Search over 900 colors..."`).
- Right inspector sidebar (`<aside>`) is removed; swatch grid spans full width (`grid-cols-2 sm:grid-cols-3 md:grid-cols-4`).
- Tracks responsive column count (`2`, `3`, or `4`) so **12 rows** appear initially (`48` cards desktop, `36` tablet, `24` mobile) and each **`Load More Colors`** click adds **+15 rows** (`+60` cards desktop).
- Clicking a swatch card opens a centered **Color Info Modal** (`ColorDetailModal`, Escape/backdrop/X close) with swatch preview, CVD filter badge if active, copyable HEX/RGB/HSL/OKLCH codes, Description, History & Heritage, Psychology & Mood, Design Applications, White/Black WCAG scores, and `Open in Explorer` / `Save Color` actions.

### 4.7 Gradient Presets (`Classic Rainbow`) & OKLCH / CIELAB Interpolation (#6, #12)
- Replaces `Coral Twilight` with **`Classic Rainbow`** (`#EF4444` 0%, `#F97316` 20%, `#EAB308` 40%, `#22C55E` 60%, `#3B82F6` 80%, `#8B5CF6` 100%).
- Interpolation space toggle defaulting to **`OKLCH`**, with **`CIELAB`** (`lab`) and **`sRGB`** options so users get vivid transitions with zero muddy desaturated gray midtones between complementary colors.
- `buildGradientCss(config)` emits CSS Color 4 syntax (`linear-gradient(135deg in oklch, ...)` / `in lab`, radial equivalents).
- `src/utils/gradientExport.js` uses exact pixel-level JS OKLCH (shortest-arc hue interpolation) and CIELAB math interpolation (`colorMath.js`) directly onto an `ImageData` canvas buffer so exported `1600×900` PNGs (Free!) match the vibrant perceptual preview without native Canvas2D sRGB gray dead zones.

### 4.8 Sidebar Footer `CSS Reference` Link (#13)
- Subtle unselectable footer credit link labeled **`CSS Reference`** with right-aligned external arrow (`ArrowUpRight`), linking to `https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value` (`target="_blank" rel="noopener noreferrer"`).

### 4.9 Image Eyedropper & K-Means Palette Extractor (#11)
- New page `ImageEyedropperPage.jsx` (`id: 'eyedropper'`) under *Create & Validate* in `Sidebar.jsx`.
- Local image upload (drag-and-drop / file selector rendered locally in `<canvas>`, zero remote upload).
- **Native Chromium `EyeDropper` API** button when `'EyeDropper' in window` (with clear browser-support fallback note on Safari/Firefox).
- **Universal Offscreen / Interactive Canvas `getImageData(x, y)` Picker** working in **all** browsers (Safari, Firefox, Chrome, Edge) with zoomed `9×9` pixel loupe, sample history, and instant Explorer/Save actions.
- **K-Means Clustering (`k = 5`, `src/utils/imageQuantizer.js`):** Deterministic K-means++ pixel clustering over downsampled image buffer extracting 5 dominant swatches with share percentages and `Apply to Active Palette`, `Open in Palette Maker`, and `Save Palette` buttons.

### 4.10 Prizm AI Revamp (#9)
- **Layout (`PrizmAiPage.jsx`):** **Studio Assistant Chatbox** promoted to the primary focal pane (`lg:col-span-8` / hero element with scrollable conversation, rich interactive swatch cards, copyable code panels, daily quota bar, and live pre-send prompt cost indicator `~40–125 credits`). **Base-Color Suggestions** and **Mood & Theme Synthesizer** stay prominent as secondary companion cards (`lg:col-span-4` column).
- **Quotas & Credit Metering:**
  - **Daily Credits (`ai_daily_usage`):** **Free = 300/day**, **Pro = 1,000/day (+700)**, **Owner = ∞ Unlimited**. Strictly resets per UTC day (`usage_date = YYYY-MM-DD`) with zero rollover.
  - **Chat Prompt Cost (`40–125` credits):** `scorePromptCreditCost(message)` computes `40` base + length weight (up to `+35`) + complexity signals (multi-hex comparisons, design system tokens, WCAG matrix fixes, OKLCH 11-step ramps, CVD repair, multi-step prompts up to `+50`), strictly clamped `[40, 125]`.
  - **Base-Color Suggestions (`mode: 'base'`):** Always free (`0` credits), updates live without quota consumption.
  - **Mood & Theme Synthesizer (`mode: 'mood'`):** **Free accounts receive 3 free Mood & Theme runs per day** (`mood_uses < 3`, `0` credits). *(Our Call reconciling Option A + caveat)* After 3 free uses on the same day, Free accounts can optionally spend **`40` daily AI credits** per additional Mood generation (if credits remain) or click the Gold `<Crown />` Pro CTA; **Pro & Owner accounts receive Unlimited free Mood & Theme uses (`0` credits)**.
  - *(Our Call on Guests)* Signed-out guest preview enforces a local `300`-credit / `3`-mood daily allowance per browser day (held strictly in React RAM when cookies are Declined so no tracking/IP hash violates GDPR Decline; prompts users to sign in for cloud daily persistence).
- **Expanded Algorithmic Capabilities (`prizmIntelligence.js`):**
  - Full Light + Dark semantic Design Token generator (**Free CSS `:root`**, **Pro SCSS & Tailwind v4 `@theme` / JSON**)
  - OKLCH 11-step shade ramp generator (`50`–`950`)
  - Multi-pair WCAG AA/AAA contrast matrix audit & one-click auto-remediator
  - CVD collision detector & CUD/luminance auto-repair across all 4 deficiencies
  - Perceptual `Delta-E (OKLab)` comparison & nearest pigment lookup across the 975 `COLOR_CATALOG` entries.

### 4.11 Tiers, Gold Crowns, Pro Exports, Custom Checkout & Exclusive Owner Account (#10)
- **Plan Definitions (`src/utils/plans.js`):**
  - `free`: `3` saved palettes, `7` saved colors, `300` daily AI credits, `3` free daily Mood & Theme uses.
  - `premium_monthly` (`$5.00/mo`, **20% off first month = `$4.00`**): `15` saved palettes, `50` saved colors, `1,000` daily AI credits, Unlimited Mood & Theme uses, all Pro exports & Vault.
  - `premium_lifetime` (`$40.00` one-time purchase, no recurring billing): identical Pro entitlements for life.
  - `owner`: `∞` saved palettes, `∞` saved colors, `∞` daily AI credits, `∞` Mood & Theme uses, all Pro exports & Vault enabled free.
- **Export Permission Matrix (Free vs. Gold `<Crown />` Pro):**
  - **FREE:** **PNG exports** (Gradient Generator `1600×900` PNG), **CSS Custom Properties** (`:root { ... }` & `.css` download on CSS Generator, Palette CSS snippet, Saved Palette `.css` download), individual HEX/RGB/HSL/OKLCH copy.
  - **PRO-LOCKED (`<Crown />` in `#E0AF68` gold regardless of accent setting):**
    - **SCSS Variables** panel, copy & `.scss` download (`CssGeneratorPage`)
    - **Tailwind v4 `@theme`** panel, copy & download (`CssGeneratorPage` & Tailwind/JSON bundle triggers inside `PrizmAiPage`)
    - **Combined Multi-Format Token Bundle & Batch Library Export / `.txt` downloads** (`CssGeneratorPage` & `SavedPalettesPage`)
    - Expanding storage past `3 palettes / 7 colors` (up to `15 / 50`)
    - Expanding AI credits past `300/day` (to `1,000/day`) & exceeding `3/day` free Mood runs
    - Saved Payment Methods Vault management in `ProfilePage`.
  - *(Our Call)* Prizm AI Chat still answers CSS `:root`, math, OKLCH, contrast, and CVD questions on Free (`40–125` credits), while generating/downloading SCSS or Tailwind v4 / JSON design token bundles displays a Pro `<Crown />` gate if `plan_tier === 'free'`.
- **Custom In-App Sandbox Checkout (`PremiumCheckoutModal.jsx` + `/api/billing/*`, zero Stripe embeds):**
  - Billing Plan Toggle: **Monthly ($4.00 first month — 20% off, then $5.00/mo)** vs **Lifetime ($40.00 once — lifetime unlock)**.
  - **6 Payment Methods:**
    1. **Pay with Card:** Interactive card preview form + **explicit before-submit choice: "One-time purchase (do not save card)" vs "Save card for future payments"** + radio list of any existing masked saved cards. Stores zero real PAN/CVV — strictly sandbox preview (`brand`, masked `last4`, `exp_month`, `exp_year`) labeled `"In-App Sandbox Checkout — No Real Charges"`. *(Our Call)* Free users can check `"Save card"` during their upgrade checkout; viewing/removing saved methods afterward lives in `ProfilePage` under a Pro-badged Billing & Vault card.
    2. **Apple Pay**
    3. **Google Pay**
    4. **PayPal**
    5. **Link**
    6. **Cash App Pay**
  - *(Our Call on Downgrade / Cancellation)* Profile Billing section supports **Cancel Monthly Subscription** (`POST /api/billing/cancel`), reverting `plan_tier` to `'free'` (checks `premium_expires_at` if expired). Any already-saved items exceeding `3 palettes / 7 colors` stay readable, copyable, `.css` exportable, and deletable, while adding new saves past the Free cap returns HTTP `403 STORAGE_LIMIT_REACHED`.
- **Exclusive Owner Account (`resolveEffectiveTier(userRow, env)`):**
  - Strictly server-resolved: returns `'owner'` ONLY if `userRow.plan_tier === 'owner'` OR (`env.OWNER_EMAIL` matches verified/registered `userRow.email`) OR (`env.OWNER_USERNAME` matches `userRow.username`).
  - Public `/api/auth/register` and `/api/billing/*` strictly block assigning `'owner'`. `DEPLOY.md` documents how the creator activates `owner` via Cloudflare Worker Variables (`OWNER_EMAIL` / `OWNER_USERNAME`) and/or a one-line D1 SQL `UPDATE`.

---

## 5. What Is Left to the Builder

- Exact Tailwind utility classes and modal transitions for new/updated pages (`ColorOfTheDayPage.jsx`, `ImageEyedropperPage.jsx`, `PremiumCheckoutModal.jsx`, `CookieConsentBanner.jsx`, `ColorDetailModal` in `ColorCatalogPage.jsx`, Pro export gates in `CssGeneratorPage.jsx` & `SavedPalettesPage.jsx`).
- Updating [AGENTS.md](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/AGENTS.md) and [DEPLOY.md](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/DEPLOY.md) to reflect Prizm V2 `migrations/0002_v2_features.sql`, Pro tier architecture, and `OWNER_EMAIL` / `OWNER_USERNAME` Worker variable instructions.
- Expanding [tests/verify_repo.py](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/tests/verify_repo.py) and [tests/suites/](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/tests/suites) across all 19 routes (`17` + `daily-color` + `eyedropper`), new SQL tables/columns, daily color 384-day exclusion math, OKLCH/CIELAB gradient interpolation, K-means palette extraction, credit scoring (`40–125`) & caps (`300`/`1000`/`∞`), 3/day Mood uses, storage limits (`3/7` vs `15/50` vs `∞`), export locks (CSS/PNG free, SCSS/Tailwind Pro), and exclusive Owner bypass.
