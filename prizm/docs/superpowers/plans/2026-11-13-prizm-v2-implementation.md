# Prizm V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement all 14 Prizm V2 features cleanly across React 19 + Tailwind CSS v4 + Cloudflare Workers + D1 (`prizm-db`) while keeping `migrations/0002_v2_features.sql` safely additive for the live database.

**Architecture:** Pure domain helpers (`plans.js`, `dailyColor.js`, `imageQuantizer.js`, upgraded `colorMath.js`, `gradientExport.js`, `exportHelpers.js`, `prizmIntelligence.js`) share deterministic math between Cloudflare Workers (`src/worker/router.js`) and the React client (`PrizmContext.jsx`), enforced server-side via D1 tables and surfaced through custom components (`CookieConsentBanner`, `PremiumCheckoutModal`, `ColorOfTheDayPage`, `ImageEyedropperPage`, upgraded Catalog modal, OKLCH gradients, Prizm AI chat-first workspace, and Settings accessibility controls).

**Tech Stack:** React 19 (JS), Vite 6, Tailwind CSS v4, Cloudflare Workers + D1 SQLite, Lucide icons, Web Crypto API, native Chromium `EyeDropper` + `<canvas>` `getImageData`.

**Spec:** [2026-11-13-prizm-v2-design.md](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/docs/superpowers/specs/2026-11-13-prizm-v2-design.md)

## Global Constraints

- **Host environment (`AGENTS.md`):** No local Node.js, Vite, `.venv`, or `git` CLI installs on Windows; local tests execute via `uv run --no-project --python 3.12 python tests/verify_repo.py` (SQLite + static AST/import/route check) and `uv run --no-project --python 3.12 python tests/run_js_tests.py <suite>` (headless Chrome CDP ES-module V8 runner; run unsandboxed if loopback socket requires it). Remote Vite compilation runs via GitHub push -> Cloudflare Workers Builds.
- **Zero External API Keys / Zero Stripe Embeds:** No external payment SDKs, no `@google/genai`, no R2 dependency; custom sandbox checkout stores only non-sensitive masked metadata (`brand`, `last4`, `exp_month`, `exp_year`).
- **Default Visual & Chrome Rules:** Main default accent is Orchid Purple (`#8B75C9`); fixed Crown gold (`#E0AF68`) ignores accent theme switches; display chrome (`Sidebar`, hero banner, buttons, selector strips) enforces `user-select: none` while copyable values, paragraphs, inputs, and code remain selectable.
- **Tier Quotas & Export Locks:** Free = `3` palettes, `7` colors, `300` daily AI credits (`40–125`/prompt, UTC daily reset, zero rollover), `3` free Mood & Theme runs/day (then `40` credits/run on Free); Pro (`$5/mo` with `$4` first month 20% off, or `$40` Lifetime) = `15` palettes, `50` colors, `1,000` daily AI credits, Unlimited Mood runs; Owner (`plan_tier = 'owner'` or Cloudflare `OWNER_EMAIL`/`OWNER_USERNAME` secret match) = `Infinity` free everywhere. Free exports = **PNG** & **CSS (`:root` / `.css`)**; Pro exports = **SCSS**, **Tailwind v4 `@theme`**, combined multi-format bundles, `.txt`/batch library exports, W3C JSON token bundles.
- **Custom UI Discipline (`tests/verify_repo.py`):** Zero native `alert()`, `confirm()`, `prompt()`, `<select>`, `<input type="color">`, `<input type="range">`, and zero removed Lucide v1 brand icons.

## Review Focus

- **Color of the Day 384-day cooldown boundary:** A hex picked `<= 383` days ago stays excluded; a hex picked `>= 384` days ago returns to the uniform eligible pool (equal chance, never forced); concurrent requests on the same UTC date converge via `INSERT OR IGNORE` + re-select.
- **Cookie Consent `"Decline"` strict enforcement:** Choosing Decline clears existing `prizm_v1_guest_state` and blocks subsequent `localStorage` guest preference writes while dismissing the banner via minimal compliance flag `prizm_cookie_consent`.
- **Prizm AI daily reset & prompt metering (`40–125`):** Usage on Day 1 never reduces or inflates Day 2 beyond cap (`300` Free / `1,000` Pro); prompts clamp strictly inside `[40, 125]`; 4th Mood Synth call in one day on Free deducts `40` credits (or returns `402` if `< 40`), whereas Owner always succeeds with `unlimited: true`.
- **OKLCH / CIELAB complementary gradient midpoint chroma:** Opposite hues (`#FF0000` -> `#00FF00` or `#3B82F6` -> `#FACC15`) retain high chroma at `t = 0.5` instead of collapsing to neutral gray, and both CSS output (`in oklch`/`in lab`) and PNG buffer sampling match.
- **Tier, Over-Quota & Owner Security Boundaries:** Public `/api/auth/register` and `/api/billing/checkout` reject `owner` escalation; cancelling Monthly reverts to Free while keeping `4–15` saved palettes readable/exportable (`.css`)/deletable and blocking new saves past `3/7` (`403 STORAGE_LIMIT_REACHED`); Free accounts calling Pro export endpoints/actions or requesting SCSS/Tailwind bundles receive crisp Pro gate errors/modals.

---

## File Structure

- `migrations/0002_v2_features.sql` (Create) + `migrations/0001_init.sql` (Modify for fresh setups) — `users` columns + `daily_color_history`, `ai_daily_usage`, `saved_payment_methods`.
- `src/utils/plans.js` (Create) — Configurable tier caps (`free`, `premium_monthly`, `premium_lifetime`, `owner`), pricing config, export permissions (`canUseExport`), owner resolver (`resolveEffectiveTier`), and daily cap helpers.
- `src/utils/colorMath.js` (Modify) — Add `rgbToLab`, `labToRgb`, shortest-arc OKLCH & CIELAB color stop interpolation (`interpolateGradientStop`, `sampleGradientLine`), upgraded `buildGradientCss` (`in oklch` / `in lab` / `srgb`), and CVD simulation matrix constants export.
- `src/utils/gradientExport.js` (Modify) — Pixel-accurate `ImageData` OKLCH/CIELAB gradient PNG exporter matching live preview.
- `src/utils/exportHelpers.js` (Modify) — Add W3C JSON design token formatter & batch multi-palette exporter (`formatW3cTokensJson`, `formatBatchLibraryCss`, `formatBatchLibraryBundle`).
- `src/utils/dailyColor.js` (Create) — Pure catalog eligibility filter (384-day exclusion window), uniform CSPRNG selector, deterministic offline date preview fallback.
- `src/utils/imageQuantizer.js` (Create) — Pixel sampler (`downsampleImagePixels`) & deterministic K-means++ (`extractPaletteKMeans(pixels, k = 5)`).
- `src/utils/prizmIntelligence.js` (Modify) — Add `scorePromptCreditCost(prompt)` (`40–125`), OKLCH 11-step scales, Delta-E comparison, multi-surface contrast remediation, CVD repair, nearest pigment lookup, and Tier-aware response metadata.
- `src/worker/router.js` (Modify) + `src/utils/apiClient.js` (Modify) — `/api/daily-color`, `/api/preferences`, `/api/billing/*`, `/api/ai-colors` mood metering, `/api/chat` credit metering, `/api/saved/*` & `/api/posts/*/save` cap checks, sanitized user tier payload.
- `src/index.css` (Modify) — Default `--accent: #8B75C9`, fixed `--crown-gold: #E0AF68`, `data-high-contrast="true"`, `data-cvd-assist` Okabe–Ito themes, `.prizm-ui-noselect` rules.
- `src/context/PrizmContext.jsx` (Modify) — Active Color accent engine, cookie-consent-gated local persistence, preferences sync, AI credit/tier state helpers, Checkout/Premium modal trigger state, SVG CVD filter controller.
- `src/components/ui/*` — Create `CookieConsentBanner.jsx`, `PremiumCheckoutModal.jsx`, `CrownBadge.jsx`; Modify `RippleBannerCanvas.jsx` (live CSS `--accent` pulse colors, keep neutral ambient rings), `CustomSelect.jsx`, `CustomSlider.jsx`.
- `src/components/Sidebar.jsx` (Modify) — Dedicated `Daily Highlight -> Color of the Day` section, `Image Eyedropper` under `Create & Validate`, Pro Crown upgrade CTA in footer, MDN `CSS Reference` footer link, `.prizm-ui-noselect` chrome.
- `src/pages/*` — Create `ColorOfTheDayPage.jsx`, `ImageEyedropperPage.jsx`; Modify `HomePage.jsx` (`Over 900 colors`, noselect banner/cards), `ColorExplorerPage.jsx` (noselect tabs/selectors), `ColorHarmonyPage.jsx` & `ColorPairingPage.jsx` (noselect selector buttons), `ColorCatalogPage.jsx` (`Over 900 colors`, remove `<aside>`, 12-row initial / +15-row Load More, `ColorDetailModal`), `GradientGeneratorPage.jsx` (`Classic Rainbow` replacing `Coral Twilight`, OKLCH/CIELAB/sRGB selector), `PrizmAiPage.jsx` (chatbox hero + credit meter + secondary cards + Mood 3/day & Pro export gates), `CssGeneratorPage.jsx` (CSS free, SCSS & Tailwind v4 Pro `<Crown />`), `SavedPalettesPage.jsx` (storage meter `3/7` vs `15/50` vs `∞`, batch export Pro gates), `ProfilePage.jsx` (tier badge, Billing/Cancel/Saved Cards Vault), `SettingsPage.jsx` (Orchid Purple reset default, `Active Color` accent tile, High Contrast toggle, 4 CVD selector buttons + Assistive Re-coloring vs Screen Vision Filter controls, Cookie Preferences manager).
- `src/App.jsx` (Modify) — Register 19 routes & simplified `PAGE_TITLES`, render global SVG CVD `<filter>`, `CookieConsentBanner`, `PremiumCheckoutModal`, and screen-simulation reset pill.
- `AGENTS.md`, `DEPLOY.md` (Modify) — Document V2 schema migration `0002_v2_features.sql` and optional `OWNER_EMAIL` / `OWNER_USERNAME` Cloudflare setup.
- `tests/` — Add `tests/suites/v2Core.test.js`, update `tests/js_tests.html`, update existing suites & `tests/verify_repo.py` for 19 routes + V2 SQL tables/queries.

---

### Task 1: Additive D1 Schema (`0002_v2_features.sql`), Fresh `0001_init.sql`, Plan Tier Engine (`plans.js`), and SQL Verifier

**Files:**
- Create: `migrations/0002_v2_features.sql`
- Modify: `migrations/0001_init.sql:3-25,85-90`
- Create: `src/utils/plans.js`
- Create: `tests/suites/plans.test.js`
- Modify: `tests/js_tests.html:44-52`, `tests/verify_repo.py:42-80`

**Interfaces:**
- Produces (`src/utils/plans.js`):
  - `PLAN_CATALOG` (config map for `free`, `premium_monthly`, `premium_lifetime`, `owner`)
  - `resolveEffectiveTier(userRow, env): 'free' | 'premium_monthly' | 'premium_lifetime' | 'owner'`
  - `getTierEntitlements(tier): { tier, label, maxSavedPalettes, maxSavedColors, dailyAiCredits, dailyFreeMoodUses, unlimitedMoodUses, allowProExports, allowVault, unlimited }`
  - `canUseExportFormat(tier, format): boolean` (`'png' | 'css'` always true; `'scss' | 'tailwind' | 'json' | 'txt' | 'bundle'` true only when `allowProExports`)

- [ ] **Step 1: Write the failing test in `tests/suites/plans.test.js` and register in `tests/js_tests.html`**

Assert exact tier quotas (`free: 3/7/300/3`, `premium_monthly: 15/50/1000/Infinity`, `premium_lifetime: 15/50/1000/Infinity`, `owner: Infinity`), expiration revert for past `premium_expires_at` on `premium_monthly`, strict `resolveEffectiveTier` owner matching via `OWNER_EMAIL`/`OWNER_USERNAME`/`plan_tier === 'owner'`, and `canUseExportFormat` (`png`/`css` free, `scss`/`tailwind`/`json`/`txt`/`bundle` Pro-only).

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" plans`
Expected: FAIL with module import error (`plans.js` missing).

- [ ] **Step 3: Create `migrations/0002_v2_features.sql`, update `migrations/0001_init.sql`, and implement `src/utils/plans.js`**

Write additive `ALTER TABLE users ADD COLUMN plan_tier ...`, `preferences_json`, `premium_expires_at`, plus `daily_color_history`, `ai_daily_usage`, and `saved_payment_methods` (nullable `last4`, `exp_month`, `exp_year`) in `0002_v2_features.sql`, mirror them cleanly in `0001_init.sql`, and implement `plans.js` per Interfaces above. Also extend `verify_repo.py` `verify_sqlite_schema_and_worker_queries()` to test **both** `0001_init.sql` standalone AND base 8-table schema + `0002_v2_features.sql` migration + all `prepare()` queries.

- [ ] **Step 4: Run tests to verify pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" plans` and `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
Expected: `plans` passes cleanly; SQLite checks pass.

---

### Task 2: Perceptual OKLCH / CIELAB Gradient Math (`colorMath.js`), Pixel PNG Exporter (`gradientExport.js`), and Token Bundle Helpers (`exportHelpers.js`)

**Files:**
- Modify: `src/utils/colorMath.js:120-260,610-632`
- Modify: `src/utils/gradientExport.js:1-63`
- Modify: `src/utils/exportHelpers.js:63-99`
- Modify: `tests/suites/colorMath.test.js`

**Interfaces:**
- Consumes (`src/utils/colorMath.js`): `rgbToOklch`, `oklchToRgb`, `hexToRgb`, `rgbToHex`, `computeLinearGradientCoords`, `computeRadialGradientParams`
- Produces (`src/utils/colorMath.js`):
  - `CVD_LINEAR_MATRICES` (`protanopia`, `deuteranopia`, `tritanopia` + `achromatopsia` luminance weights)
  - `rgbToLab({ r, g, b }): { l, a, b }` and `labToRgb({ l, a, b }): { r, g, b }` (D65 CIE Lab)
  - `interpolateGradientColor(hexA, hexB, t, space = 'oklch'): { r, g, b }` (shortest-arc hue wrap for `oklch`, smooth linear interpolation in `lab`, linear/sRGB for `srgb`)
  - `sampleGradientStops(stops, t, space = 'oklch'): { r, g, b }`
  - Updated `buildGradientCss(config)` defaulting `space = config?.space || 'oklch'` emitting `in oklch` / `in lab` / default sRGB CSS.
- Produces (`src/utils/exportHelpers.js`):
  - `formatW3cTokensJson(colors, name): string`
  - `formatBatchLibraryCss(palettes): string`
  - `formatBatchLibraryBundle(palettes): string`

- [ ] **Step 1: Write failing tests in `tests/suites/colorMath.test.js`**

Add tests pinning Review Focus #4:
- `test_oklch_gradient_preserves_midpoint_chroma`: interpolating `#FF0000` to `#00FF00` or `#3B82F6` to `#FACC15` at `t = 0.5` in `oklch` / `lab` yields vibrant chroma (`rgbToOklch(...).c > 0.08`) instead of gray neutral dead zone.
- `test_lab_roundtrip`: `labToRgb(rgbToLab(rgb))` roundtrips primary/pastel colors within `<= 2` channel tolerance.
- `test_buildGradientCss_spaces`: `buildGradientCss({ type: 'linear', angle: 90, space: 'oklch', stops })` includes `90deg in oklch`, `space: 'lab'` includes `in lab`, `space: 'srgb'` omits `in ...`.

- [ ] **Step 2: Run `colorMath` suite to verify it fails**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" colorMath`
Expected: FAIL (`interpolateGradientColor` / `rgbToLab` undefined).

- [ ] **Step 3: Implement Lab math, `interpolateGradientColor`, `sampleGradientStops`, `buildGradientCss`, `gradientExport.js` pixel sampler, and `exportHelpers.js` token bundlers**

Replace `gradientExport.js` Canvas2D `createLinearGradient` fill with pixel-level `ctx.createImageData(width, height)` rendering across projected linear/radial gradient `t` using `sampleGradientStops(sorted, t, space)` for `oklch`/`lab` (keeping fast native canvas gradient for explicit `srgb`).

- [ ] **Step 4: Run `colorMath` suite to verify pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" colorMath`
Expected: All `colorMath` tests PASS.

---

### Task 3: Daily Color 384-Day Cooldown Engine (`dailyColor.js`) and K-Means Image Quantizer (`imageQuantizer.js`)

**Files:**
- Create: `src/utils/dailyColor.js`
- Create: `src/utils/imageQuantizer.js`
- Create: `tests/suites/dailyAndQuantizer.test.js`
- Modify: `tests/js_tests.html:44-52`

**Interfaces:**
- Consumes (`src/data/colorCatalog.js`): `COLOR_CATALOG` (`975` entries)
- Produces (`src/utils/dailyColor.js`):
  - `DAILY_COOLDOWN_DAYS = 384`
  - `subtractDaysIso(isoDate, days): string` (`YYYY-MM-DD`)
  - `getEligibleDailyCatalog(catalog, historyRows, todayIso, cooldownDays = 384): { eligible, blockedHexes }`
  - `pickUniformRandomColor(eligibleList, randomIntFn): ColorEntry`
  - `getDeterministicPreviewDailyColor(catalog, dateIso): ColorEntry`
- Produces (`src/utils/imageQuantizer.js`):
  - `extractPaletteKMeans(rgbaBuffer, width, height, k = 5, maxSamples = 8000): Array<{ hex, rgb, share, count }>` (ignores `alpha < 128`, deterministic spread K-means++ init, converged centroids sorted by dominance).

- [ ] **Step 1: Write failing tests in `tests/suites/dailyAndQuantizer.test.js`**

Pin Review Focus #1 + Image Quantizer accuracy:
- `test_daily_cooldown_384_boundary`: History with color A picked 383 days ago (still blocked) vs color B picked 384 days ago (eligible again); verify `blockedHexes` includes A and excludes B, and `pickUniformRandomColor` uses uniform index lookup without forcing B over any other eligible color.
- `test_kmeans_extracts_distinct_dominant_colors`: Feed synthetic synthetic RGBA buffer containing 5 distinct pure color blocks (`#E11D48`, `#2563EB`, `#16A34A`, `#F59E0B`, `#8B75C9`) + transparent background pixels; assert `extractPaletteKMeans` returns all 5 dominant colors with shares summing near `1`.

- [ ] **Step 2: Run `dailyAndQuantizer` suite to verify it fails**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" dailyAndQuantizer`
Expected: FAIL with missing modules.

- [ ] **Step 3: Implement `src/utils/dailyColor.js` and `src/utils/imageQuantizer.js`**

- [ ] **Step 4: Run `dailyAndQuantizer` suite to verify pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" dailyAndQuantizer`
Expected: PASS.

---

### Task 4: Revamped Prizm AI Engine (`prizmIntelligence.js`) — Cost Scoring (`40–125`), Expanded Algorithms & Tier Filtering

**Files:**
- Modify: `src/utils/prizmIntelligence.js:1-272`
- Modify: `tests/suites/prizmIntelligence.test.js`

**Interfaces:**
- Produces (`src/utils/prizmIntelligence.js`):
  - `scorePromptCreditCost(message): number` (integer clamped strictly to `[40, 125]`)
  - `generateOklchScale(hex): Array<{ step, hex, oklch }>` (`50..950` 11-step ramp)
  - `auditAndRepairCvdPalette(colors): { safe, issues, repairedColors, summary }`
  - `buildFullDesignSystemTokens(baseColors, name): { lightCss, darkCss, scss, tailwindV4, w3cJson }`
  - Updated `answerStudioAssistantMessage({ message, activeColor, activePalette, history, allowProOutputs = true })`: returns `{ reply, swatches, cssSnippet, proLockedFormat, proOutputRequested, creditCost, suggestedFollowUps }` handling Delta-E comparison, nearest named pigment in `COLOR_CATALOG`, OKLCH scales, WCAG matrix fixes, CVD repair, Light/Dark CSS systems, and cleanly gating `scss`/`tailwind`/`json` bundle payloads behind `allowProOutputs`.

- [ ] **Step 1: Write failing tests in `tests/suites/prizmIntelligence.test.js`**

Add tests for Review Focus #3 & #5:
- `scorePromptCreditCost` bounds (`"hi"` -> `40`, massive multi-system complex query -> `<= 125`, medium query strictly inside `40..125`).
- Expanded intents (`"Build an OKLCH 11-step ramp"`, `"Delta-E between #8B75C9 and #E0AF68"`, `"Audit CVD safety and repair"`, `"Nearest pigment to #8B75C9"`, `"Generate Tailwind v4 tokens"` when `allowProOutputs: false` flags `proLockedFormat: 'tailwind'` without returning unlocked Tailwind snippet!).

- [ ] **Step 2: Run `prizmIntelligence` suite to verify fail**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" prizmIntelligence`
Expected: FAIL on missing functions / assertions.

- [ ] **Step 3: Implement expanded engineering analyzers & cost scorer in `src/utils/prizmIntelligence.js`**

- [ ] **Step 4: Run `prizmIntelligence` suite to verify pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" prizmIntelligence`
Expected: All `prizmIntelligence` tests PASS.

---

### Task 5: Cloudflare Worker V2 Routes & Enforcement (`router.js` + `apiClient.js`)

**Files:**
- Modify: `src/worker/router.js:1-630`
- Modify: `src/utils/apiClient.js:1-50`
- Modify: `tests/suites/workerApi.test.js`

**Interfaces:**
- Consumes: `plans.js` (`resolveEffectiveTier`, `getTierEntitlements`, `canUseExportFormat`), `dailyColor.js` (`getEligibleDailyCatalog`, `pickUniformRandomColor`), `prizmIntelligence.js` (`scorePromptCreditCost`, `answerStudioAssistantMessage`)
- Endpoints in `router.js` + methods in `apiClient.js`:
  - `GET /api/daily-color` (`apiClient.getDailyColor()`) — shared D1 daily color w/ 384-day cooldown + recent 14 picks + pool eligibility counts.
  - `GET /api/auth/me` & `loadUserBundle` extended: `user.planTier`, `user.entitlements`, `aiQuota: { usageDate, creditsRemaining, dailyLimit, freeMoodUsesRemaining, unlimited }`, `savedPaymentMethods`.
  - `PUT /api/preferences` (`apiClient.updatePreferences(prefs)`) — persists `{ theme, accent, highContrast, cvdMode, cvdAssist, cvdSimulateScreen }`.
  - `POST /api/ai-colors` (`mood` metering: checks/increments `mood_uses` up to 3 free/UTC day on Free then deducts `40` credits or `402 AI_QUOTA_EXCEEDED`; Pro & Owner free unlimited; `base` free).
  - `POST /api/chat` (`40–125` credits check/increment on UTC date, `402 AI_QUOTA_EXCEEDED` if insufficient, respects `allowProOutputs`, Owner unlimited).
  - `POST /api/saved/colors`, `POST /api/saved/palettes`, `POST /api/posts/:id/save` — enforce `maxSavedColors` (`7` / `50` / `∞`) and `maxSavedPalettes` (`3` / `15` / `∞`), returning HTTP `403` `STORAGE_LIMIT_REACHED`.
  - `GET /api/billing/status`, `POST /api/billing/checkout` (validates `'premium_monthly' | 'premium_lifetime'`, strictly rejects `'owner'`, accepts 6 methods, handles optional `saveCard` masked metadata), `POST /api/billing/cancel` (reverts monthly to `'free'`), `DELETE /api/billing/payment-methods/:id`.

- [ ] **Step 1: Write failing tests in `tests/suites/workerApi.test.js`**

Test all V2 Worker invariants (Review Focus #1, #3, #5):
- Daily color persistence & 384-day cooldown exclusion in SQLite/mock DB.
- Free save limits (8th color & 4th palette return `403 STORAGE_LIMIT_REACHED`), upgrade to `premium_monthly` unlocks up to 50/15, cancel keeps existing saves readable/deletable while blocking new #11.
- Exclusive Owner lock via `env.OWNER_USERNAME` (never settable from signup/checkout payload -> `403` or ignored) grants infinite saves & infinite AI credits.
- Daily AI reset across mocked `usage_date` days (200 used on Day 1 -> full 300 on Day 2, never 400) + Mood 3 free uses/day then 40 credits then `402`.

- [ ] **Step 2: Run `workerApi` suite to verify fail**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi`
Expected: FAIL on new endpoints / quotas.

- [ ] **Step 3: Implement V2 endpoints & server enforcement in `src/worker/router.js` and `src/utils/apiClient.js`**

- [ ] **Step 4: Run `workerApi` & `verify_repo.py` SQLite compiler check**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi` and `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
Expected: `workerApi` passes; every SQL statement compiles cleanly.

---

### Task 6: Global Theme Tokens, Orchid Default, High Contrast, Dual CVD Mode, Crown Gold, Chrome Noselect, Cookie Banner, Checkout Modal & Accent Ripples

**Files:**
- Modify: `src/index.css:1-242`
- Create: `src/utils/cookieConsent.js`
- Modify: `src/context/PrizmContext.jsx:1-397`
- Create: `src/components/ui/CrownBadge.jsx`, `src/components/ui/CookieConsentBanner.jsx`, `src/components/ui/PremiumCheckoutModal.jsx`, `src/components/ui/CvdScreenFilterSvg.jsx`
- Modify: `src/components/ui/RippleBannerCanvas.jsx`, `src/components/ui/CustomSelect.jsx`, `src/components/ui/CustomSlider.jsx`
- Create: `tests/suites/cookieConsent.test.js` + register in `tests/js_tests.html`

**Interfaces:**
- Produces (`src/context/PrizmContext.jsx` extensions):
  - `settings`: `{ theme, accent ('purple' default | 'active' | 'gold' | 'coral' | 'green' | 'blue'), highContrast, cvdMode, cvdAssist, cvdSimulateScreen }`
  - `cookieConsent`: `{ decided, preferences, analytics }`, `acceptAllCookies()`, `declineCookies()`, `saveCustomCookies({ preferences, analytics })`, `reopenCookieBanner()`
  - `entitlements`, `aiQuota`, `refreshAiQuota`, `savedPaymentMethods`, `openCheckoutModal(reason)`, `canUseExport(format)`
- Consult `modern-web-guidance` skill via CLI (`npx -y modern-web-guidance@latest search ...`) before finalizing Accessible Modal/Dialog/Cookie & CSS High Contrast styling!

- [ ] **Step 1: Write failing unit tests in `tests/suites/cookieConsent.test.js`**

Extract pure storage-gating helpers (`src/utils/cookieConsent.js`) so V8 tests pin Review Focus #2:
- `declineCookies` clears existing `prizm_v1_guest_state` key and forbids `persistGuestPreferences()` from writing back to `localStorage`, while recording `{ decided: true, preferences: false }` compliance marker so `shouldShowBanner()` becomes `false`.
- `acceptAllCookies` allows `persistGuestPreferences()` and hides banner.

- [ ] **Step 2: Run `cookieConsent` test to verify fail**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" cookieConsent`
Expected: FAIL (`cookieConsent.js` missing).

- [ ] **Step 3: Implement `cookieConsent.js`, `index.css` tokens/accessibility/noselect rules, `PrizmContext.jsx`, `CrownBadge.jsx`, `CvdScreenFilterSvg.jsx`, `CookieConsentBanner.jsx`, `PremiumCheckoutModal.jsx`, and dynamic `--accent` pulse color in `RippleBannerCanvas.jsx`**

Verify clicked pulses sample computed `--accent` live while keeping ambient ripples neutral slate (`rgba(148, 163, 184, ...)` / `rgba(71, 85, 105, ...)`).

- [ ] **Step 4: Run `cookieConsent` & `rippleMath` tests to verify pass**

Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" cookieConsent,rippleMath`
Expected: PASS.

---

### Task 7: Sidebar (`CSS Reference` + Sections), HomePage (`Over 900 colors` + Noselect), Catalog Modal & 12-Row Pagination, and Rainbow/OKLCH Gradients

**Files:**
- Modify: `src/components/Sidebar.jsx` (add `Daily Highlight -> Color of the Day`, `Image Eyedropper` under `Create & Validate`, Pro Upgrade CTA with Gold Crown, `CSS Reference` MDN link with `ArrowUpRight`, `.prizm-ui-noselect` across header/nav/footer)
- Modify: `src/pages/HomePage.jsx` (`Over 900 colors` copy, `.prizm-ui-noselect` on banner text/buttons/COLOR SYSTEMS & feature cards)
- Modify: `src/pages/ColorCatalogPage.jsx` (`Over 900 colors`, remove `<aside>`, dynamic 12-row initial / +15-row Load More button, click swatch opens `ColorDetailModal`)
- Modify: `src/pages/GradientGeneratorPage.jsx` (replace `Coral Twilight` with `Classic Rainbow`, OKLCH default / CIELAB / sRGB interpolation toggle)
- Modify: `src/pages/ColorExplorerPage.jsx`, `src/pages/ColorHarmonyPage.jsx`, `src/pages/ColorPairingPage.jsx`, `src/pages/QuickCreatePage.jsx` (apply `.prizm-ui-noselect` on mode tabs, selector strips, flip cards, buttons while leaving selectable values/descriptions untouched)

- [ ] **Step 1: Update `Sidebar.jsx`, `HomePage.jsx`, `ColorCatalogPage.jsx`, `GradientGeneratorPage.jsx`, and selector button classes across Explorer/Harmony/Pairing/QuickCreate**
- [ ] **Step 2: Run static source integrity check (Note: temporary allow route check once `App.jsx` wired in Task 9)**

Verify all JSX tags, relative imports, and native-control bans cleanly.

---

### Task 8: New Pages (`ColorOfTheDayPage.jsx`, `ImageEyedropperPage.jsx`), Chat-First Prizm AI (`PrizmAiPage.jsx`), and Settings Accessibility Controls (`SettingsPage.jsx`)

**Files:**
- Create: `src/pages/ColorOfTheDayPage.jsx`
- Create: `src/pages/ImageEyedropperPage.jsx` (Chromium `window.EyeDropper` + universal `<canvas>` `getImageData` pixel picker w/ loupe + K-means 5-color extractor)
- Modify: `src/pages/PrizmAiPage.jsx` (Chat-first layout, live daily quota & prompt cost indicator `40–125`, secondary Base Suggestions + Mood Synthesizer w/ 3 free/day badge, Pro `<Crown />` gates on Tailwind v4 / JSON bundles)
- Modify: `src/pages/SettingsPage.jsx` (`Orchid Purple` reset default, `Active Color` accent preset card, High Contrast Mode toggle, 4 Colorblindness mode buttons + Assistive CUD UI Re-coloring toggle + Screen Vision Simulation Filter toggle, Cookie Preferences reopen button)

- [ ] **Step 1: Create `ColorOfTheDayPage.jsx` and `ImageEyedropperPage.jsx`**
- [ ] **Step 2: Refactor `PrizmAiPage.jsx` and upgrade `SettingsPage.jsx`**

---

### Task 9: Export Gating (`CssGeneratorPage.jsx`, `SavedPalettesPage.jsx`), Profile Vault/Plan UI (`ProfilePage.jsx`), Root Router (`App.jsx`), Docs (`AGENTS.md`, `DEPLOY.md`), and Full Verification

**Files:**
- Modify: `src/pages/CssGeneratorPage.jsx` (`CSS Custom Properties` free; `SCSS Variables`, `Tailwind v4 @theme`, & Combined Download Pro `<Crown />` gated)
- Modify: `src/pages/SavedPalettesPage.jsx` (Live quota meter `3/7` vs `15/50` vs `∞`, `.css` free download, `.txt` & Batch All-Palettes export Pro `<Crown />` gated)
- Modify: `src/pages/ProfilePage.jsx` (Account plan tier badge, Upgrade/Manage/Cancel subscription button, Pro Saved Cards Vault list/delete)
- Modify: `src/App.jsx` (Add `daily-color` & `eyedropper` routes + `PAGE_TITLES` (`19` total), render `<CvdScreenFilterSvg />`, `<CookieConsentBanner />`, `<PremiumCheckoutModal />`, and Vision Filter exit banner)
- Modify: `AGENTS.md`, `DEPLOY.md`, `docs/superpowers/specs/2026-11-12-prizm-design.md`, `tests/verify_repo.py` (`19` routes check, dual schema verification)

- [ ] **Step 1: Update `CssGeneratorPage.jsx`, `SavedPalettesPage.jsx`, `ProfilePage.jsx`, `App.jsx`, `AGENTS.md`, `DEPLOY.md`, and `tests/verify_repo.py`**
- [ ] **Step 2: Run full `verify_repo.py` & `run_js_tests.py all`**

Run:
- `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
- `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" all`
Expected: `verify_repo.py` exits `0` (`0` broken imports, `0` unresolved JSX tags, `19` routes, all Worker SQL queries compiled cleanly against both fresh `0001_init.sql` and `0001 + 0002_v2_features.sql`); `run_js_tests.py all` reports `100%` passing with `0` failed and zero browser console errors.

- [ ] **Step 3: Stage & hand off Cloudflare deployment instructions**

Confirm `DEPLOY.md` clearly documents running `migrations/0002_v2_features.sql` in the live `prizm-db` D1 Console, optionally adding `OWNER_USERNAME` / `OWNER_EMAIL` in Worker Settings -> Variables & Secrets (or running the 1-line SQL owner promotion), and uploading/pushing updated files to GitHub for Cloudflare Workers Builds.
