# CLAUDE.md — Prizm Engineering, Architecture & Design System Rules

**Workspace:** `C:\Users\Ghost\.gemini\antigravity\scratch\prizm`  
**Stack:** React 19 + TypeScript 5.8 (strict erasable syntax) + Vite 6 + Tailwind CSS v4 + Cloudflare Workers + Cloudflare D1 (`prizm-db`)  
**Deployment:** Remote build & deploy via **GitHub + Cloudflare Workers Builds** (`npm run build` / `npx wrangler deploy`).

---

## 1. Windows Host Environment & Verification Commands (CRITICAL)
- **Node.js Allowed / No Git / No `.venv`:** Node.js (`node`, `npm`, `npx`) is **allowed** as of 2026-12-01 (Alex's decision; he installs it himself; check `node --version` first). `pnpm` and `git` are NOT installed. **Never** run MSI/UAC installers yourself, **never** create `.venv` folders, and **never** download or execute unsigned local binaries (blocked by Windows Smart App Control `os error 4551`).
- **Always Verify With CPython 3.12:** After every change, run both verification scripts using signed CPython 3.12:
  1. Static repo, SQLite D1 schema/query compiler & AST/JSX integrity audit:
     ```powershell
     uv run --no-project --python 3.12 python tests/verify_repo.py
     ```
  2. Headless Chromium V8 ES-module test suite (strips erasable TypeScript on the fly via `tests/ts_strip.py`):
     ```powershell
     uv run --no-project --python 3.12 python tests/run_js_tests.py all
     ```
  3. Full TypeScript type check (`tsc --noEmit` equivalent, no Node.js): runs the official TypeScript compiler inside the same headless Chromium. First run downloads TypeScript + type definitions from the npm registry with Python stdlib (sha512-verified), keeps only type files, and caches them OUTSIDE the project in `%LOCALAPPDATA%\prizm-typecheck-cache`; later runs are offline. Must report `0 error(s)`:
     ```powershell
     uv run --no-project --python 3.12 python tests/typecheck.py
     ```
     *(VS Code shows hundreds of "Cannot find module 'react'" / JSX `any` errors because the project has no `node_modules`; those are expected. Trust `typecheck.py`.)*
     *(Individual suites: `colorMath`, `colorCatalog`, `keyboardShortcuts`, `rippleMath`, `prizmIntelligence`, `plans`, `dailyAndQuantizer`, `cookieConsent`, `siteControlsUi`, `developerPortal`, `workerApi`.)*

- **Always Sync the Upload Copy:** The owner uploads to GitHub from `C:\Users\Ghost\.claude\College_and_Career\Obsidian\03_Software_and_Web_Development\Prizm_Studios\Development\prizm`. After every change (once the checks pass), sync this project into it: dry-run `robocopy <this folder> <that folder> /MIR /L /XD node_modules .git /XF prizm-users.txt` and stop if it lists `Older`/`EXTRA` files; otherwise copy with `/E` (never `/MIR`) and the same excludes. Never copy `prizm-users.txt`.

## 2. Permanent Design, Copy & Engineering Standard
- Apply senior web developer, UI/UX, frontend architecture, accessibility, performance, security, and maintainability judgment to every change. First understand the product, audience, existing implementation, user journeys, technical constraints, and information architecture.
- Use the `/hallmark` and `/humanizer` principles when those skills are available. If they are unavailable, apply the equivalent standards below. Use Wikipedia's "Signs of AI writing" as editorial context, not as a rigid checklist.
- Remove generic AI writing patterns: empty marketing claims, repeated rhetorical contrasts, artificial three-part lists, manufactured drama, inflated explanations, elaborate synonyms, excessive headings, repeated conclusions, and artificial enthusiasm. Keep copy specific, direct, accurate, and in Prizm's own voice.
- Build around Prizm's actual purpose and existing Hallmark/Grid identity rather than familiar AI-generated website templates. Do not default to centered hero patterns, purple or blue gradients, floating shapes, glassmorphism, repeated cards, identical feature grids, dashboard layouts, generic testimonials, decorative counters, stock imagery, or pill-shaped controls. A pattern is justified only when it serves the product.
- Make intentional decisions about typography, composition, hierarchy, spacing, color, imagery, navigation, component structure, responsiveness, and interaction. Do not make every section look identical or confuse visual consistency with template repetition.
- Never invent users, testimonials, ratings, statistics, business history, certifications, guarantees, pricing, partnerships, product capabilities, or imagery. Omit unavailable facts or clearly label placeholders that need confirmation.
- Every control must perform its stated action. Test navigation, forms, validation, loading and error states, keyboard access, focus visibility, touch behavior, unusual viewports, and reduced-motion preferences. Do not add fake functionality merely to make a demonstration appear complete.
- Avoid unnecessary abstractions, dependencies, state management, component fragmentation, duplicated logic, generic helpers, or comments that explain obvious code. Use erasable TypeScript meaningfully and never suppress type or compiler errors.
- Before completion, explicitly review user-facing copy, actual rendered design, mobile and desktop layouts, and functionality. Continue refining until the result is coherent and deliberately made. Run the project verification commands and do not claim success without evidence.

---

## 3. Canonical Spec & File Map (Read Before Major Changes)
When working on a subsystem, read the corresponding spec in `docs/superpowers/specs/` for full edge-case details:
- **Core V1 & 77-Section Baseline:** `docs/superpowers/specs/README.md` & `2026-11-12-prizm-design.md`
- **V2 Features, Quotas, Cooldown & Gradients:** `docs/superpowers/specs/2026-11-13-prizm-v2-design.md`
- **Owner Badge & Administrator Tools:** `docs/superpowers/specs/2026-11-13-owner-badge-and-developer-console-design.md`
- **Brevo Real Email Verification:** `docs/superpowers/specs/2026-11-13-prizm-email-verification-design.md`
- **Live Stripe Checkout & Gold Crown:** `docs/superpowers/specs/2026-11-13-prizm-stripe-checkout-design.md`
- **Developer Portal, Staff Badges & UX Overhaul:** `docs/superpowers/specs/2026-11-14-developer-portal-and-admin-restructure-design.md`

### Key Codebase Locations
- **Migrations & D1 Schema:** `migrations/0001_init.sql` through `0007_co_owner_role.sql` (30 tables) + idempotent runtime guard `src/worker/schema.ts` (`ensureDeveloperSchema`, which also rebuilds `admin_users` to allow `'co_owner'` if 0007 was never run).
- **Cloudflare Worker Backend:** `src/worker/index.ts`, `src/worker/router.ts`, `src/worker/admin.ts` (`/api/admin/*`), `src/worker/portal.ts` (`/api/portal/*`), `src/worker/portalCatalog.ts` (**server-only**), `src/worker/auth.ts`.
- **Core Math & Domain Engines:** `src/utils/colorMath.ts`, `src/data/colorCatalog.ts` (975 entries), `src/utils/dailyColor.ts` (384-day cooldown), `src/utils/imageQuantizer.ts` (K-means++), `src/utils/prizmIntelligence.ts` (zero-API-key AI + `40–125` credit scorer), `src/utils/plans.ts`, `src/utils/cookieConsent.ts`, `src/utils/keyboardShortcuts.ts`, `src/utils/siteStateHelpers.ts`.
- **SEO:** per-page Google title/description/canonical/robots in `src/data/seoPages.ts` (applied by `src/utils/seoMeta.ts`; every route needs an entry, enforced by `verify_repo.py`), keyword plan in `docs/seo/keyword-map.md`, structured data + home defaults in `index.html`, plus `public/sitemap.xml` / `robots.txt`. Google Tag Manager is `GTM-W2FHJTV5` behind Consent Mode.
- **Frontend Shell & State:** `src/App.tsx` (24 Studio routes + `/developer-portal`), `src/context/PrizmContext.tsx`, `src/components/Topbar.tsx` (horizontal mega-menu navigation; replaced the old Sidebar), `src/index.css`, `src/styles/developerPortal.css`.

---

## 4. TypeScript & Security Boundaries
- **Strictly Erasable TypeScript Only:** `tests/ts_strip.py` strips TypeScript types directly for V8 execution. Use `import type`, `export type`, `interface`, `type`, `: Type`, and `as Type`. **NEVER** use `enum`, `namespace`, or constructor parameter properties (`constructor(private x: number)`).
- **AI & Cloud Dependencies:** Prizm AI uses Google Gemini through the REST API (`GEMINI_API_KEY` secret, optional `GEMINI_MODEL` variable, default `gemini-3.8-flash`; see `src/worker/aiBrain.ts`) with Prizm Core as the fallback; approved by the owner on 2026-11-17. Do not add SDK packages for it (no `@google/genai`), and never introduce OpenAI keys, Firebase keys, third-party Stripe iframe embeds, Cloudflare R2 is allowed since 2026-12-10 (owner's decision) for Marketplace files, previews and uploads: private bucket, downloads only through Worker-checked entitlements or signed URLs. The desktop app is Electron (Tauri dropped 2026-12-10: Rust build tools are blocked on the dev PC). It lives in `desktop/` with its own `package.json`. Keep Electron out of the root `package.json`, so the website deploy never downloads it. It is built, packaged and launch-checked only in GitHub Actions (`.github/workflows/desktop.yml`); see `desktop/README.md`. The page reaches it only through `window.prizmDesktop` (`src/components/DesktopBridge.tsx`). `.prizm` files are read and written by `src/utils/prizmProject.ts`.
- **Server-Only Portal Catalog Isolation:** `src/worker/portalCatalog.ts` holds paid Developer Portal source files (`$5–$10` a la carte / free with Pro). **NEVER** import `portalCatalog.ts` from any client file (`src/pages/**`, `src/components/**`, `src/context/**`, `src/utils/**`), and never return locked item `files` in `GET /api/portal/catalog`.
- **Marketplace Item Files, Labels & Downloads:** every item in `portalCatalog.ts` needs a `label`, a short plain name in the form `"<what it is> - Prizm"` (e.g. `'Color Picker - Prizm'`; no marketing words). The source endpoint (`portal.ts`, helpers in `marketplaceAllowance.ts`) puts that label as the first comment of every served file (`<!-- Color Picker - Prizm -->`, `/* Color Picker - Prizm */`), then the licence watermark (`/*! ... */` block that minifiers keep, `<!-- -->` in HTML/Markdown, plus a `prizm-licence` meta tag in HTML heads). Inside each file, `watermarkBody` adds a `Prizm licence PZL-…` comment near the middle of code and stylesheets (on its own line before a top-level statement or rule), one before `</body>` in HTML, and an unused `:root { --prizm-licence: "PZL-…"; }` at the end of stylesheets. JSON can't hold comments and is served as is. Each item also gets fixed per-item canary marks (`addItemCanary`: `data-build` on `<html>`, an unused `--tint-shift` in the first CSS rule, a `gitHead` in package.json), listed in `docs/marketplace-canaries.md`; regenerate that table when adding items. View source / Copy / Download file give the raw file in its own language. The product download ("Download .zip") is `<id>.zip` holding `<id>/README.md` (`buildBundleReadme`), `<id>/preview.html` (`buildStandalonePreview`: web items inlined into one working page, others shown as their source) and `<id>/source/<original paths>`. Write item code with short, plain comments on its main parts.
- **Preview Sandbox Security:** Any live preview `<iframe>` inside `/developer-portal` must strictly use `sandbox="allow-scripts"` and **NEVER** include `allow-same-origin`.
- **Sign-in Integrity:** Every account is a password account (`auth_provider = 'local'`); Prizm has no real OAuth, so never reintroduce "Continue with Google/Apple/Microsoft" buttons or any login that skips `verifyPassword` unless it does a genuine OAuth exchange server-side. `/api/auth/login` pauses an account for 15 min after 5 wrong passwords (`_loginGuard` internal pref, stripped from responses; a password reset clears it). Sign-up uses Cloudflare Turnstile only when both `TURNSTILE_SITE_KEY` (variable) and `TURNSTILE_SECRET_KEY` (secret) are set on the Worker (`components/ui/TurnstileWidget.tsx`, `verifyTurnstileToken` in `router.ts`).
- **Security Headers:** `public/_headers` sets HSTS, `nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, a `Permissions-Policy` (camera, microphone, geolocation, payment off) and an **enforced** `Content-Security-Policy` (enforced 2026-12-01 at the owner's request). Its allowlist: scripts from Cloudflare Web Analytics (`static.cloudflareinsights.com`, injected by Cloudflare), Google Tag Manager, Microsoft Clarity, Turnstile and jsDelivr (Monaco); styles/fonts from Google Fonts and jsDelivr; any https image; connections to Cloudflare Insights, Google Analytics (incl. `www.google.com`, `stats.g.doubleclick.net`), Clarity (incl. `c.bing.com`), Turnstile, jsDelivr; workers from `blob:`/jsDelivr; plus object-src none, base-uri/form-action/frame-ancestors self, upgrade-insecure-requests. **Any new third-party script, font, API or embed must be added there or the browser blocks it.** Developer Portal previews inherit the policy, so code that loads a library from another CDN is blocked until that CDN is added.
- **Per-IP Rate Limits:** `checkIpRateLimit` in `router.ts` runs before every `/api/*` write (GET/HEAD/OPTIONS and `/api/billing/webhook` are never limited), keyed by `CF-Connecting-IP`: auth endpoints use `AUTH_LIMITER` (10/min), all other writes `API_LIMITER` (120/min), both Workers rate-limit bindings in `wrangler.jsonc` (`ratelimits`). Missing bindings or a throwing limiter never block requests.
- **Stripe & Billing Integrity:** Never allow `body.sandbox === true` to bypass Stripe Hosted Checkout when `STRIPE_SECRET_KEY` is set. Redact `password_hash`, `password_salt`, `pending_code`, `sessions.token_hash`, and internal `_verification`/`_billing` blobs from public and admin table endpoints.

---

## 5. UI & UX Design System Rules (Enforced by `verify_repo.py`)
- **Zero Native Browser Dialogs or Form Controls:** **NEVER** use `alert()`, `confirm()`, `prompt()`, `<select>`, `<input type="color">`, or `<input type="range">`. Always use `CustomSelect`, `CustomSlider`, `ColorPickerModal`, `ColorMixerModal`, `ConfirmModal`, `AuthPromptModal`, `ToastContainer`, and `PremiumCheckoutModal`.
- **Avatar Shape Invariant:** All user profile pictures (`<img>` or initial avatars) must remain **rounded squares (`rounded-[20%]`)**—never circular (`rounded-full` is forbidden on avatars).
- **Selection Discipline (`.prizm-ui-noselect`):** Keep `prizm-ui-noselect` on navigation/display chrome (sidebar, hero banner, tabs, selector buttons), and **NEVER** put `prizm-ui-noselect` or `user-select: none` on copyable values, paragraphs, inputs, `<textarea>`, or IDE code editors.
- **Theme, Contrast & Crown Tokens:**
  - **Hallmark "Grid" redesign (started 2026-12-01, owner-approved full redesign; only the idea is fixed).** Colours, faces and the scale live in `src/styles/tokens.css` (OKLCH: paper, ink, muted, rule, the ultramarine field, the Swiss-red mark, print inks), light on `:root` and re-derived on `html.dark`; `index.css` maps the older names (`--background`, `--surface`, `--panel`, `--border`, `--text`, `--text-secondary`) onto them. Faces: Radio Canada Big (display) over Radio Canada (body), JetBrains Mono only for code and colour codes. Tailwind's radius, shadow and tracking scales are zeroed in `@theme`; `uppercase` and positive tracking are switched off site-wide (Hallmark gate 67). The CSS stamp on line 1 of `index.css` records the run; marketing pages use `src/styles/home.css` (`.hm-*`, `.ft-*`). Backup of the pre-redesign project: `C:\Users\Ghost\.claude\prizm-backup-before-hallmark-2026-12-01`.
  - Dark Mode stays the default mode (now Grid's derived dark), with the `#8B75C9` Orchid Purple accent preset as the default accent.
  - Fixed Crown Gold (`--crown-gold: #E0AF68`) always stays gold regardless of active accent preset.
  - Support Light Mode, WCAG 2.2 AAA High Contrast (`data-high-contrast="true"`), and all 4 CVD modes (`protanopia`, `deuteranopia`, `tritanopia`, `achromatopsia`), plus `@media (prefers-reduced-motion: reduce)`.

---

## 6. Routes, Roles, Quotas & State Invariants
- **Exact Studio Route Count (`29` Routes):** `src/App.tsx` page switch must contain exactly `29` routes (enforced by `verify_repo.py`; latest additions (2026-12-10): `'pricing'` / `PricingPage.tsx` at `/pricing` (reads every price from `PLAN_CATALOG`; buttons open the checkout modal), `'faq'` / `FaqPage.tsx` at `/faq` and `'credits'` / `CreditsPage.tsx` at `/credits` (licenses from `package-lock.json`), all linked from the footer's Studio column; before that `'privacy'` / `PrivacyPage.tsx` at `/privacy` and `'terms'` / `TermsPage.tsx` at `/terms`, both on `components/legal/LegalPage.tsx` and linked from the footer's bottom bar; keep their text in step with what the site really collects and charges. Unknown URLs resolve to `NOT_FOUND_PAGE` (`'not-found'`, PrizmContext) and render `NotFoundPage.tsx` *before* the switch, so it is not a counted route; its SEO entry is noindex. Before that `'about'` / `AboutPage.tsx` at `/about`, linked from the site footer `src/components/SiteFooter.tsx`; before that `'photo-editor'` / `PhotoEditorPage.tsx`, engine in `src/utils/photoEditor.ts`) (`'theory'` / `ColorTheoryPage.tsx` was permanently removed; legacy `'theory'` aliases map to `'home'`).
- **Standalone `/developer-portal` Route:** Renders via `window.location.pathname === '/developer-portal'` outside `<AppShell />` in an isolated daylight-first light theme (`.prizm-portal-theme`). Never include it in the Studio topbar routes and never let it overwrite main Studio dark mode preferences.
- **Terminology Separation:** Internal admin tools are always labeled **"Administrator Tools"** / **"Administration"** in UI copy (never `"Developer Console"`), while keeping internal route ID `'developer'` and `/api/admin/*` endpoints intact.
- **Empty Initial State:** Migrations (`0001`–`0004`) and `src/worker/schema.ts` must never seed fake users, fake posts, dummy friends, or sample purchases.
- **Role & Staff Identity Hierarchy (``):**
  1. **Owner (`@ghostrider279`):** Permanent `'owner'` tier, Free Unlimited (`Infinity`), hollow diamond crest `<OwnerGemBadge />` (`#042A8A` light / `#07AEF5` dark, `"Owner"` tooltip, zero text pills). Cannot be demoted, suspended, or deleted.
  1b. **Co-Owner (`admin_users.role === 'co_owner'`):** Appointed ONLY by the Owner (Team Management). Every owner right (`hasOwnerRights` in `admin.ts`) + Admin Unlimited perks; only the Owner can appoint, edit, moderate, or remove Co-Owners. Crest falls back to the Admin shield with a `"Co-Owner"` label.
  - **Badge slots (`getMaxAssignedBadgesForUser` in `plans.ts`):** members & moderators 3, Admins (incl. Maggie) 5, Owner & Co-Owner 7 — enforced server-side on assignment.
  - **Global Site Freeze:** acts as full-site Under Construction for non-admins (freeze title/message/ETA, editable defaults); staff are never locked out by a freeze.
  2. **Maggie (`custom_badge === 'maggie_shark'`):** Owner-assignable in Administrator Tools -> Team Management; renders pink shark crest `<MaggieRoseBadge />` (`"Maggie"` tooltip) in place of the red Admin shield with full Admin Unlimited perks.
  3. **Administrators (`@genai` / `role === 'admin'`):** Free Unlimited (`Infinity`), crimson shield `<AdminShieldBadge variant="admin" />` (`"Admin"` tooltip).
  4. **Moderators (`role === 'moderator'`):** Receive **Free Pro Plan** (`50` palettes, `200` colors, `3,000` daily AI credits, unlimited moods, all exports & Developer Portal, `unlimited: false`) + green shield `<AdminShieldBadge variant="moderator" />` (`"Moderator"` tooltip).
  5. **Paid Subscribers (`plus_*`, `pro_*`, `premium_*`):** Public `<CrownBadge />` (`#E0AF68`).
- **Pro Feature Gate Helper:** Always check `hasProAccess(entitlements)` (from `src/utils/plans.ts`)—never raw `isPaidTier(planTier)`—so Moderators and Staff receive their entitled Pro/Unlimited access across UI and Worker endpoints.
- **Account Switch, Modals, Friends & Cookies:**
  - Switching accounts or signing out resets `activeColor` (`#8B75C9`) and `settings.accent` (`'purple'`) cleanly before hydrating the incoming user's saved preferences.
  - Auth, password-reset, and email verification modals clear all inputs on open/tab-switch and use `autoComplete="off"` / `autoComplete="new-password"`.
  - Friendships operate strictly via two-step `friend_requests` (`Send Request` -> `Accept` / `Decline`) with reciprocal `friends` rows.
  - Declining cookies (`src/utils/cookieConsent.ts`) purges optional guest `localStorage`, while preserving essential account-gated IDE drafts (`prizm_portal_ide_draft_*`).