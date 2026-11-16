# Developer Portal, Role Hierarchy, Mutual Friends & UX Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver all 10 approved parts of the Prizm overhaul: remove Color Theory, rename Developer Console to Administrator Tools, fix tier/role entitlements & badges (`@ghostrider279` Owner, `@genai` Admin Unlimited, Moderators Free Pro + Green Shield, Maggie Rose badge), add the Pro feature link to Developer Tools, launch the isolated light-mode `/developer-portal` Web/CSS IDE + 14-item server-gated Stripe Marketplace + automatic consent-exempt draft sync, enforce Purple accent reset on account switch/sign-out, eliminate autofill on auth/verification modals, upgrade friendships to mutual requests with accept/deny/cancel, and simplify Prizm AI responses.

**Architecture:** React 19 + TypeScript + Tailwind v4 SPA backed by a single Cloudflare Worker (`src/worker/`) and Cloudflare D1 SQLite database (`migrations/0004_developer_portal.sql` + `src/worker/schema.ts`). All security-critical logic—Pro/Moderator/Admin/Owner entitlements (`hasProAccess`), 14-item portal catalog source code (`src/worker/portalCatalog.ts`), friend requests, IDE drafts, and Stripe Checkout verification—is enforced server-side inside the Worker. Note that `node`, `npm`, `git`, `bash`, and `rg` are NOT installed in this Windows sandbox environment; static/TS AST/SQLite/schema checks and real ES-module Chromium tests run via Python (`uv run --no-project --python 3.12 python tests/...`).

**Tech Stack:** React 19, TypeScript 5.8 (erasable TS syntax only for `tests/ts_strip.py`), Tailwind CSS v4, Lucide Icons, Cloudflare Workers + D1 SQLite, Stripe REST Checkout & Webhooks (`crypto.subtle` HMAC-SHA256), Python 3.12 + Headless Chromium/Edge (`tests/verify_repo.py`, `tests/run_js_tests.py`, `tests/chrome_cdp.py`).

**Authoritative Design Spec:** `docs/superpowers/specs/2026-11-14-developer-portal-and-admin-restructure-design.md`

---

## Global Constraints (Copy Verbatim into Every Subagent & Reviewer Brief)

1. **Tooling & Environment Rules:**
   - Workspace root: `C:\Users\Ghost\.gemini\antigravity\scratch\prizm`.
   - `git`, `bash`, `node`, `npm`, `npx`, `rg` do NOT exist in PATH. Use PowerShell / Python only, and always run `uv run --no-project --python 3.12 python tests/verify_repo.py` and `uv run --no-project --python 3.12 python tests/run_js_tests.py <suite|all>` for verification.
   - **No non-erasable TypeScript syntax:** `tests/ts_strip.py` runs in headless Chrome by stripping TypeScript syntax directly—use `import type`, standard interfaces/types, and NEVER use `enum`, `namespace`, or constructor parameter properties (`constructor(private x: number)`).
   - Zero external AI/third-party runtime keys (`@google/genai`, OpenAI, Firebase, R2).
2. **Database & Seeding Rules (`AGENTS.md`):**
   - Migrations (`0001..0004`) must start with an **EMPTY initial database** (no dummy posts, announcements, friendships, purchases, or users—only existing permanent Owner `@ghostrider279` / `ghostrider279` + one-time `@genai` admin auto-seed when existing rows match, plus Maggie's Rose badge assigned by Owner via Administrator Tools).
   - Legacy `friends` migration in `0004_developer_portal.sql` & `schema.ts`: keep already-mutual `(A, B) + (B, A)` rows intact; convert unaccepted one-way `(A, B)` rows into `'pending'` `friend_requests` (`sender_id = A, recipient_id = B`) and remove the unreciprocated row from `friends`.
3. **UI & Accessibility Invariants (`AGENTS.md` + Project Standards):**
   - ZERO browser-native `alert()`, `confirm()`, `prompt()`, `<select>`, `<input type="color">`, or `<input type="range">` (`CustomSelect`, `CustomSlider`, `ConfirmModal` only).
   - User profile pictures (`<img>` or initial avatars) MUST remain **rounded squares (`rounded-[20%]`)**, NEVER circles (`rounded-full` forbidden on avatars).
   - NEVER put `prizm-ui-noselect` or `user-select: none` on editable/copyable text, code editors, previews, inputs, or `<textarea>`.
   - Interactive tooltips on badges/buttons must work on both hover AND keyboard focus (`tabIndex={0}` / focus styles) and respect `@media (prefers-reduced-motion: reduce)`.
4. **Role, Entitlement & Badge Contracts:**
   - Exact `RouteId` count in `App.tsx`: `19` (`'theory'` removed; `'developer-portal'` renders via pathname `/developer-portal`, NOT inside Studio `Sidebar`/`ROUTE_PAGES`).
   - Internal DB/route identifiers `'developer'` (Administrator Tools page) and `/api/admin/*` MUST keep their slugs unchanged so existing site controls continue working seamlessly.
   - `getTierEntitlements(tier, { isAdmin, adminRole })` returns `allowDeveloperPortal: boolean` (`true` for `pro_*`, `premium_*`, `owner`, `admin`, `moderator`; `false` for `free` and `plus_*`).
   - `hasProAccess(entitlements)` returns `Boolean(entitlements && (entitlements.tierGroup === 'pro' || entitlements.tierGroup === 'owner' || entitlements.unlimited || entitlements.allowDeveloperPortal))`. Use `hasProAccess(...)`—NOT `isPaidTier(planTier)`—for every Pro feature gate across client & Worker!
   - `@ghostrider279`: permanent `'owner'`, `Admin Unlimited` + `<OwnerGemBadge />` (`"Owner"`).
   - `@genai`: `admin_users.role = 'admin'`, `Admin Unlimited` + crimson `<AdminShieldBadge variant="admin" />` (`"Admin"`). Never shows `'free'`.
   - Moderators (`admin_users.role = 'moderator'`): receive **Free Pro plan** (`50` saved palettes, `200` saved colors, `3,000` daily AI credits, unlimited moods, all exports, Vault & Developer Portal, `unlimited: false`) + green `<AdminShieldBadge variant="moderator" />` (`"Moderator"`). Can manage content moderation & daily color per permissions, cannot promote admins/toggle site controls.
   - Maggie (`custom_badge = 'maggie_rose'`): full `Admin Unlimited` perks + pink `<MaggieRoseBadge />` (`"Maggie"` tooltip) in place of the crimson Admin shield (Owner-assignable in Administrator Tools).
   - Overview `Total Accounts` `tierCounts` must mutually-exclusively bucket every account into `{ free, plus, pro, owner, admin, moderator }` summing to `totalUsers`.
5. **Developer Portal Security & Isolation Contracts:**
   - **Account Required (`401 AUTH_REQUIRED`):** Unauthenticated users cannot browse catalog source, save D1 drafts, or use the portal IDE/Catalog. `/developer-portal` shows an explicit Account Required gate + `AuthPromptModal`.
   - **Paid Asset Isolation:** `src/worker/portalCatalog.ts` MUST NEVER be imported by any client module (`src/pages/`, `src/components/`, `src/context/`, `src/utils/`). Locked item code (`files`) must NEVER appear in `GET /api/portal/catalog` or client bundles; `GET /api/portal/items/:id/source` returns `403 ENTITLEMENT_REQUIRED` unless unlocked via `hasProAccess` or `developer_purchases` row.
   - **IDE vs Inspector Split:** Fixed `web` (`index.html`, `styles.css`, `app.js`) and `stylesheet` (`tokens.css`, `tokens.scss`, `tailwind.css`) draft keys ONLY. Browser-runnable `#1–#6` & `#14` load into IDE; `#7–#13` open in a Multi-File Copy/Download Inspector. Preview `<iframe sandbox="allow-scripts">` NEVER sets `allow-same-origin`.
   - **Consent-Exempt Automatic Drafts:** `prizm_portal_ide_draft_<userId>` is exempt from cookie-consent suppression (`src/utils/cookieConsent.ts`) and saves automatically.
   - **Stripe Hardening:** When `STRIPE_SECRET_KEY` is configured, NEVER allow `body.sandbox === true` to bypass Stripe Checkout on `/api/billing/checkout` or `/api/portal/checkout`. Webhook handles `metadata.type === 'portal_item'` idempotently and `charge.refunded` revokes refunded portal purchases.
   - **Standalone Daylight Theme:** `.prizm-portal-theme` forces Prizm light daylight palette regardless of main Studio dark mode or high-contrast setting.

---

## Review Focus (Top 5 High-Risk Areas for Reviewers)

1. **Privilege & Sandbox Escalation:** Verify `@genai` / Owner / Moderator checks in `admin.ts`, `router.ts`, and `portal.ts`; ensure Moderators do NOT get `unlimited: true` (`allowManageAdmins = false`, `dailyAiCredits = 3000`); ensure `sandbox: true` cannot bypass `STRIPE_SECRET_KEY` checkout; ensure `<iframe sandbox="allow-scripts">` omits `allow-same-origin`.
2. **Server Catalog Source Leaks:** Verify `src/worker/portalCatalog.ts` is strictly server-side (`verify_repo.py` check) and `GET /api/portal/catalog` returns zero `files` source strings for locked items.
3. **Reciprocal Friendship & Mutual Query Integrity:** Verify `POST /api/friends` never inserts a 1-way `friends` row unless mutual pending request exists (auto-accept), `loadUserBundle` enforces mutual intersection, and `DELETE /api/friends/:id` deletes both directions.
4. **Account Switch / Sign-Out Purple Reset & Form Reset:** Verify `PrizmContext` clears `activeColor` (`#8B75C9`), `activePalette`, `settings.accent` (`'purple'`), and user-scoped lists atomically before hydrating the incoming session, and that auth/verification modals clear inputs cleanly on open without browser autofill retention.
5. **TS Stripper & Headless Browser Compatibility:** Verify every edited/created `.ts`/`.tsx` uses only erasable TypeScript syntax and passes `verify_repo.py` + every `tests/suites/*.test.ts` suite in headless Chromium.

---

## File Structure Overview

- **Deleted:** `src/pages/ColorTheoryPage.tsx`
- **Created:**
  - `migrations/0004_developer_portal.sql`
  - `src/components/ui/MaggieRoseBadge.tsx`
  - `src/components/ui/UserIdentityBadges.tsx`
  - `src/worker/portalCatalog.ts`
  - `src/worker/portal.ts`
  - `src/styles/developerPortal.css`
  - `src/pages/developer-portal/defaultIdeTemplates.ts`
  - `src/pages/developer-portal/DeveloperPortalIde.tsx`
  - `src/pages/developer-portal/DeveloperPortalCatalog.tsx`
  - `src/pages/developer-portal/DeveloperPortalPage.tsx`
  - `tests/suites/developerPortal.test.ts`
- **Modified:**
  - `src/types/prizm.ts`, `src/utils/plans.ts`, `src/utils/keyboardShortcuts.ts`, `src/utils/siteStateHelpers.ts`, `src/utils/cookieConsent.ts`, `src/utils/apiClient.ts`, `src/utils/prizmIntelligence.ts`
  - `src/worker/schema.ts`, `src/worker/admin.ts`, `src/worker/router.ts`
  - `src/components/ui/AdminShieldBadge.tsx`, `src/components/ui/AuthPromptModal.tsx`, `src/components/ui/PremiumCheckoutModal.tsx`, `src/components/ui/UnderConstructionView.tsx`, `src/components/Sidebar.tsx`, `src/components/AnnouncementBanner.tsx`
  - `src/context/PrizmContext.tsx`, `src/App.tsx`, `src/index.css`
  - `src/pages/DeveloperPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/FeedPage.tsx`, `src/pages/PrizmAiPage.tsx`, `src/pages/CssGeneratorPage.tsx`, `src/pages/SavedPalettesPage.tsx`, `src/pages/ImageEyedropperPage.tsx`
  - `tests/verify_repo.py`, `tests/suites/keyboardShortcuts.test.ts`, `tests/suites/siteControlsUi.test.ts`, `tests/suites/plans.test.ts`, `tests/suites/cookieConsent.test.ts`, `tests/suites/prizmIntelligence.test.ts`, `tests/suites/workerApi.test.ts`

---

## Task 1: Remove Color Theory & Rename Developer Console to Administrator Tools

**Files:**
- Delete: `src/pages/ColorTheoryPage.tsx`
- Modify: `src/types/prizm.ts`, `src/App.tsx`, `src/components/Sidebar.tsx`, `src/utils/keyboardShortcuts.ts`, `src/utils/siteStateHelpers.ts`, `src/components/ui/UnderConstructionView.tsx`, `src/pages/DeveloperPage.tsx`, `src/worker/admin.ts`
- Test/Verify: `tests/verify_repo.py`, `tests/suites/keyboardShortcuts.test.ts`, `tests/suites/siteControlsUi.test.ts`

- [ ] **Step 1: Update tests first (RED)**
  - In `tests/suites/keyboardShortcuts.test.ts`: assert `resolveKeyboardShortcut({ key: '5', target: divTarget }, false)?.pageId === 'catalog'` (no longer `'theory'`), and verify `'theory'` is absent from `KEYBOARD_SHORTCUTS` descriptions.
  - In `tests/suites/siteControlsUi.test.ts`: assert `normalizeRouteId('theory') === 'home'` and assert `!CONSTRUCTION_ROUTE_OPTIONS.some((o) => o.id === 'theory')`.
  - In `tests/verify_repo.py`: update `len(app_routes) == 19` (line 504) and the summary print string `19 routes` (line 546). Also add a check verifying `src/pages/ColorTheoryPage.tsx` does NOT exist and no `src/` file contains `'Developer Console'`.
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py keyboardShortcuts` and `siteControlsUi` + `tests/verify_repo.py` and confirm they FAIL for the expected reasons (`'5'` resolves `'theory'`, `20 routes` vs `19`, `'Developer Console'` present).

- [ ] **Step 2: Remove Color Theory page & route references**
  - Delete `src/pages/ColorTheoryPage.tsx`.
  - `src/types/prizm.ts`: remove `| 'theory'` from `RouteId`.
  - `src/App.tsx`: remove `ColorTheoryPage` import, `case 'theory':`, `'theory'` from `PAGE_TITLES`, `'theory'` from `PAGE_FULL_TITLES`, and map initial/URL route `'theory'` gracefully to `'home'` via `normalizeRouteId`.
  - `src/components/Sidebar.tsx`: remove `{ id: 'theory', label: 'Color Theory', icon: BookOpen }` from nav groups (`BookOpen` import too if unused!).
  - `src/utils/keyboardShortcuts.ts`: map `'5': 'catalog'` (removing `'theory'`).
  - `src/utils/siteStateHelpers.ts`: remove `'theory'` from `CONSTRUCTION_ROUTE_OPTIONS`, add `'theory': 'home'` in `ROUTE_ALIASES` (so any saved bookmark/state redirects home smoothly!).
  - `src/worker/admin.ts`: remove `'theory'` from valid construction route allowlist (`VALID_CONSTRUCTION_ROUTES`).

- [ ] **Step 3: Rename "Developer Console" to "Administrator Tools" across UI copy (preserving `'developer'` RouteId & `/api/admin/*`)**
  - `src/App.tsx`: update `PAGE_TITLES.developer = 'Administrator Tools'`, `PAGE_FULL_TITLES.developer = 'Administrator Tools — Prizm'`, and fallback gate button `'Administrator Tools'`.
  - `src/components/Sidebar.tsx`: update `'Developer Console'` -> `'Administrator Tools'` (or nav item label `'Administration'` / `'Administrator Tools'` matching clean sidebar width, preserving `route.id === 'developer'`).
  - `src/components/ui/UnderConstructionView.tsx`: update `'Open Developer Console'` -> `'Open Administrator Tools'`.
  - `src/pages/DeveloperPage.tsx`: update all user-visible `'Developer Console'` headings/subtitles/confirmation messages/restriction alerts/banners to `'Administrator Tools'` (`lines 602, 606, 1016, 1114, 2929`, plus check if any other lines mention `Developer Console`). Do NOT change component export names (`DeveloperPage`) or API endpoints (`/api/admin/*`)!
  - `src/worker/admin.ts` / `src/worker/schema.ts` / `src/utils/siteStateHelpers.ts` / `src/types/prizm.ts`: update comments or user-facing error text `'Developer Console'` -> `'Administrator Tools'` if any API error messages mention `'Developer Console'`.

- [ ] **Step 4: Verify GREEN & Self-Review**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`.
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`.
  - Confirm zero failures, zero `'theory'` in `RouteId`/`App.tsx`/`Sidebar.tsx`, and zero `'Developer Console'` in `src/`.

---

## Task 2: Database Migration `0004_developer_portal.sql`, Schema Bootstrapper & Static Isolation Guards

**Files:**
- Create: `migrations/0004_developer_portal.sql`
- Modify: `src/worker/schema.ts`, `tests/verify_repo.py`

- [ ] **Step 1: Add failing schema & static isolation assertions in `tests/verify_repo.py` (RED)**
  - Add expected new tables `'developer_purchases'`, `'developer_ide_drafts'`, `'friend_requests'` to `tests/verify_repo.py` (`19` tables total).
  - Write `_assert_v4_schema_and_queries(conn)` in `tests/verify_repo.py` verifying:
    - All 19 tables exist (`developer_purchases`, `developer_ide_drafts`, `friend_requests`, plus `admin_users` has columns `custom_badge` and `custom_badge_label`).
    - When pre-v4 DB has a mutual friendship `(u1, u2) + (u2, u1)` AND a legacy one-way friendship `(u1, u3)` before running `0004_developer_portal.sql`: after running `0004_developer_portal.sql`, `(u1, u2) + (u2, u1)` remain in `friends`, `(u1, u3)` is removed from `friends`, and `(sender_id='u1', recipient_id='u3', status='pending')` exists in `friend_requests`!
    - Also test fresh `0001 -> 0002 -> 0003 -> 0004` clean migration on an empty DB (still empty user/post/friend counts!).
  - Add static client-isolation check in `verify_source_modules()`: fail if ANY file under `src/pages/`, `src/components/`, `src/context/`, `src/utils/` imports `portalCatalog`. (Also ensure JSX rules pass!).
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py` and confirm it FAILS because `0004_developer_portal.sql` doesn't exist yet.

- [ ] **Step 2: Create `migrations/0004_developer_portal.sql` & update `src/worker/schema.ts` (GREEN)**
  - `migrations/0004_developer_portal.sql`:
    ```sql
    -- Prizm Migration v4: Developer Portal Purchases, Cloud IDE Drafts, Mutual Friend Requests & Custom Staff Badges
    ALTER TABLE admin_users ADD COLUMN custom_badge TEXT;
    ALTER TABLE admin_users ADD COLUMN custom_badge_label TEXT;

    CREATE TABLE IF NOT EXISTS developer_purchases (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      stripe_session_id TEXT,
      stripe_payment_intent_id TEXT,
      status TEXT NOT NULL DEFAULT 'paid',
      created_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_purchases_user_item ON developer_purchases(user_id, item_id);
    CREATE INDEX IF NOT EXISTS idx_dev_purchases_pi ON developer_purchases(stripe_payment_intent_id);

    CREATE TABLE IF NOT EXISTS developer_ide_drafts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      item_id TEXT,
      mode TEXT NOT NULL DEFAULT 'web',
      files_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_drafts_user_item ON developer_ide_drafts(user_id, COALESCE(item_id, '__scratch__'));

    CREATE TABLE IF NOT EXISTS friend_requests (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      recipient_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      responded_at TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_req_pair ON friend_requests(sender_id, recipient_id);
    CREATE INDEX IF NOT EXISTS idx_friend_req_recipient ON friend_requests(recipient_id, status);

    -- Legacy one-way friends -> pending friend requests; retain existing mutual friendships
    INSERT OR IGNORE INTO friend_requests (id, sender_id, recipient_id, status, created_at)
    SELECT 'fr_mig_' || f.user_id || '_' || f.friend_id, f.user_id, f.friend_id, 'pending', f.created_at
    FROM friends f
    WHERE NOT EXISTS (
      SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id
    );

    DELETE FROM friends
    WHERE NOT EXISTS (
      SELECT 1 FROM friends f2 WHERE f2.user_id = friends.friend_id AND f2.friend_id = friends.user_id
    );
    ```
    *Note carefully for SQLite:* Index expressions using `COALESCE(...)` inside `CREATE UNIQUE INDEX`: test in Python's bundled `sqlite3` (v3.4x) via `verify_repo.py` — or use a non-null sentinel `'__scratch__'` as `item_id TEXT NOT NULL DEFAULT '__scratch__'` so `UNIQUE(user_id, item_id)` works cleanly across EVERY SQLite/D1 version without expression-index quirks! **Prefer `item_id TEXT NOT NULL DEFAULT '__scratch__'` with `CREATE UNIQUE INDEX idx_dev_drafts_user_item ON developer_ide_drafts(user_id, item_id)`** (much cleaner & universally supported in D1!).
  - `src/worker/schema.ts`:
    - Add DDL for `developer_purchases`, `developer_ide_drafts`, `friend_requests` + indexes + safe `PRAGMA table_info(admin_users)` / `ALTER TABLE admin_users ADD COLUMN ...` helper for `custom_badge` and `custom_badge_label` + idempotent one-way `friends` normalization statement!

- [ ] **Step 3: Verify `verify_repo.py` & tests pass (GREEN)**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`.
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py workerApi`.

---

## Task 3: Tier Entitlements (`hasProAccess`), Moderator Free Pro, Owner/Admin/Maggie Roles & Admin Overview Fix

**Files:**
- Modify: `src/types/prizm.ts`, `src/utils/plans.ts`, `src/worker/admin.ts`, `src/worker/router.ts`, `tests/suites/siteControlsUi.test.ts` (update inline mock `entitlements` type), `tests/suites/plans.test.ts`, `tests/suites/workerApi.test.ts`

- [ ] **Step 1: Write failing tests for entitlements, moderator free Pro, Overview `Total Accounts`, `@genai`/`@ghostrider279`, Maggie custom badge & Stripe sandbox bypass removal (RED)**
  - In `tests/suites/plans.test.ts`:
    - `getTierEntitlements('free', { isAdmin: true, adminRole: 'admin' })` -> `unlimited: true`, `allowDeveloperPortal: true`, `label: 'Admin Unlimited'`, `badge: 'Admin'`.
    - `getTierEntitlements('free', { isAdmin: false, adminRole: 'moderator' })` -> `unlimited: false`, `tierGroup: 'pro'`, `maxSavedPalettes: 50`, `maxSavedColors: 200`, `dailyAiCredits: 3000`, `unlimitedMoodUses: true`, `allowProExports: true`, `allowFullBundleExports: true`, `allowVault: true`, `allowDeveloperPortal: true`, `label: 'Moderator Pro'`, `badge: 'Pro'`.
    - `getTierEntitlements('plus_monthly')` -> `allowDeveloperPortal: false`. `getTierEntitlements('pro_monthly')` -> `allowDeveloperPortal: true`. `getTierEntitlements('owner')` -> `allowDeveloperPortal: true`, `unlimited: true`.
    - `hasProAccess(...)` returns `true` for `pro_*`, `premium_*`, `owner`, `admin`, `moderator`; `false` for `free` and `plus_*`.
  - In `tests/suites/workerApi.test.ts`:
    - Admin Overview `GET /api/admin/overview` returns `tierCounts` `{ free, plus, pro, owner, admin, moderator }` summing accurately to `totalUsers`, counting `@ghostrider279` in `owner` and `@genai` in `admin` and moderators in `moderator` (neither `@ghostrider279` nor `@genai` counted in `free`).
    - `GET /api/admin/users` returns `effectivePlanLabel` (`'Owner'` / `'Admin Unlimited'` / `'Moderator Pro'`), `isOwner`, `isAdmin`, `isModerator`, `isPro: true` (for admin/owner/moderator), `customBadge`, `customBadgeLabel` so `@genai` & `@ghostrider279` do NOT appear as `free`.
    - Owner assigning `role: 'moderator'` to a free user: moderator gets Pro limits (`maxSavedPalettes: 50`, `3000` AI credits, `allowDeveloperPortal: true`, NOT `unlimited: true`), cannot call `POST /api/admin/admins` (`403 OWNER_ONLY`), CANNOT bypass `manage_admins`.
    - Owner assigning `customBadge: 'maggie_rose', customBadgeLabel: 'Maggie'` via `POST /api/admin/admins` succeeds for Owner, fails `403` for regular Admin (`@genai`), propagates `customBadge: 'maggie_rose'` across `GET /api/auth/me`, `GET /api/feed`, `GET /api/announcements`, and `GET /api/admin/users`.
    - `POST /api/billing/checkout` with `STRIPE_SECRET_KEY` set AND `{ planId: 'plus_monthly', sandbox: true }` MUST still return `mode: 'stripe_redirect'` (no longer sandbox bypass!). Update line 2015-2020 in `tests/suites/workerApi.test.ts` accordingly and add `returnPath: '/developer-portal'` URL check!
  - Update `workerApi.test.ts` mock D1 engine to handle `custom_badge`, `custom_badge_label`, `LEFT JOIN admin_users` on `announcements` and `users` queries, and `tierCounts`.
  - Run tests and verify failure (`RED`).

- [ ] **Step 2: Implement Backend & Entitlement Logic (GREEN)**
  - `src/types/prizm.ts`:
    - Update `AdminRole = 'owner' | 'admin' | 'moderator'`.
    - Add `CustomBadgeId = 'maggie_rose' | null`.
    - Add `allowDeveloperPortal?: boolean` (or required on `PlanEntitlements`), `isModerator?: boolean`, `customBadge?: CustomBadgeId`, `customBadgeLabel?: string | null` on `PublicUser`, `PublicAuthor`, `FriendRecord`, `AdminAccessSummary`, `AdminUserEntry`, `AnnouncementRecord['author']`.
  - `src/utils/plans.ts`:
    - Add `allowDeveloperPortal: boolean` to `PLAN_CATALOG` (`true` for `pro_*`, `premium_*`, `owner`; `false` for `free`, `plus_*`).
    - Fix legacy `premium_monthly`/`premium_lifetime` descriptions/credits? Check lines 286-322: keep `priceCents`/`stripeProductId`/`stripePriceId` intact, set `allowDeveloperPortal: true` (since `tierGroup: 'pro'`). Wait: leave `premium_*` dailyAiCredits as `3000` or `1000`? Check `workerApi.test.ts` to ensure no existing test breaks—in `workerApi.test.ts:1326-1327` only `maxSavedColors: 50, maxSavedPalettes: 15` is checked, while `1632-1643` checks `pro` dailyLimit! Read `workerApi.test.ts:1625-1655` first if needed (`<100` lines) so legacy `premium_*` vs `pro_*` stays 100% consistent!
    - Update `getTierEntitlements(tier, options?: { isAdmin?: boolean; adminRole?: string | null })`:
      - If `plan.id === 'owner'` or `options?.adminRole === 'owner'`: return Owner unlimited + `allowDeveloperPortal: true`.
      - Else if `options?.adminRole === 'admin'` or (`options?.isAdmin === true && options?.adminRole !== 'moderator'`): return `Admin Unlimited` + `allowDeveloperPortal: true` + `unlimited: true`.
      - Else if `options?.adminRole === 'moderator'`: return Pro-level quotas (`maxSavedPalettes: Math.max(50, plan.maxSavedPalettes)`, `maxSavedColors: Math.max(200, plan.maxSavedColors)`, `dailyAiCredits: Math.max(3000, plan.dailyAiCredits)`, `dailyFreeMoodUses: Infinity`, `unlimitedMoodUses: true`, `allowProExports: true`, `allowFullBundleExports: true`, `allowVault: true`, `allowDeveloperPortal: true`, `unlimited: plan.unlimited`, `tierGroup: 'pro'`, `label: plan.id === 'free' ? 'Moderator Pro' : `${plan.label} (Moderator Pro)``, `badge: plan.id === 'free' ? 'Pro' : plan.badge`).
    - Export `hasProAccess(entitlements)`: returns `Boolean(entitlements && (entitlements.tierGroup === 'pro' || entitlements.tierGroup === 'owner' || entitlements.unlimited || entitlements.allowDeveloperPortal))`.
    - Update `getDefaultPermissionsForRole(role)`: handle `'moderator'` (`analytics: false`, `tables: false`, `moderate_posts: true`, `moderate_users: true`, `daily_color: true`, `announcements: false`, `manage_admins: false`, `site_controls: false` — or allow `analytics: true` read-only moderation stats per spec).
  - `src/worker/admin.ts`:
    - Update `resolveAdminRecord` to fetch `custom_badge, custom_badge_label` from `admin_users` and expose `isModerator` / `customBadge` / `customBadgeLabel`.
    - Fix `getAdminOverview`: query users left-joined with `admin_users` and compute mutually exclusive `tierCounts: { free, plus, pro, owner, admin, moderator }` using `resolveEffectiveTier` + `admin_users.role`.
    - Fix `listAdminUsers`, `getAdminUserDossier`, `listAdminTeam`, `listActivePublicAnnouncements`: ALWAYS `LEFT JOIN admin_users au ON au.user_id = u.id` and compute `effectiveTier`, `adminRole`, `entitlements = getTierEntitlements(effectiveTier, { isAdmin: isFullAdmin, adminRole })`, `isOwner`, `isAdmin`, `isModerator`, `isPro = hasProAccess(entitlements)`, `badge`, `customBadge`, `customBadgeLabel`, `effectivePlanLabel`.
    - Update `POST /api/admin/admins`: validate `role IN ('admin', 'moderator')` AND Owner-only `customBadge` (`'maggie_rose' | null`) & `customBadgeLabel` (`<= 24` chars, default `'Maggie'` when `'maggie_rose'`).
  - `src/worker/router.ts`:
    - Replace `isPaidTier(effectiveTier)` at lines `462`, `653` (and feed/profile builders) with `hasProAccess(entitlements)`! Ensure `buildPublicUser` and feed queries include `custom_badge, custom_badge_label, admin_role`.
    - Update line `1064`: `'...upgrade to Pro for 3,000 daily credits.'`
    - Update `POST /api/billing/checkout`: remove `&& body?.sandbox !== true` when `STRIPE_SECRET_KEY` is configured! Accept optional `body.returnPath` (`'/' | '/developer-portal'`) for `success_url` / `cancel_url`.
  - Update `tests/suites/siteControlsUi.test.ts` inline mock `entitlements` if needed (`allowDeveloperPortal`).

- [ ] **Step 3: Run tests & confirm PASS (GREEN)**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`

---

## Task 4: Badge Components, Universal Badge Placement, Moderator Pro UI Gates & Pro Feature List Link

**Files:**
- Create: `src/components/ui/MaggieRoseBadge.tsx`, `src/components/ui/UserIdentityBadges.tsx`
- Modify: `src/components/ui/AdminShieldBadge.tsx`, `src/index.css`, `src/components/Sidebar.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/FeedPage.tsx`, `src/components/AnnouncementBanner.tsx`, `src/pages/PrizmAiPage.tsx`, `src/pages/CssGeneratorPage.tsx`, `src/pages/SavedPalettesPage.tsx`, `src/pages/ImageEyedropperPage.tsx`, `src/pages/DeveloperPage.tsx`, `src/components/ui/PremiumCheckoutModal.tsx`

- [ ] **Step 1: Build `<MaggieRoseBadge />`, upgrade `<AdminShieldBadge />`, and create `<UserIdentityBadges />`**
  - `src/components/ui/MaggieRoseBadge.tsx`:
    - Props: `{ size?: number; label?: string; className?: string }` (default `label = 'Maggie'`, `size = 15`).
    - Bespoke SVG layered pink rose bloom + emerald sepal leaf (`.prizm-rose-badge`, petal colors `#F9A8D4` / `#EC4899` / `#DB2777`), focusable `tabIndex={0}` button/span with accessible `aria-label={label}` and crisp hover + `:focus-within` floating tooltip displaying `{label}` (`"Maggie"`).
  - `src/components/ui/AdminShieldBadge.tsx`:
    - Add `variant?: 'admin' | 'moderator'` (default `'admin'`).
    - `'admin'`: crimson shield (`#EF4444` / `#DC2626`) with `"Admin"` hover/focus tooltip.
    - `'moderator'`: green shield (`#34D399` / `#059669`) with `"Moderator"` hover/focus tooltip (`tabIndex={0}` + `focus-within` support).
  - `src/components/ui/UserIdentityBadges.tsx`:
    - Single shared helper taking `{ user, size?: 'xs' | 'sm' | 'md' | 'lg', showCrown?: boolean }`:
      - Derives `isOwner`, `customBadge` (`maggie_rose`), `adminRole` (`'owner' | 'admin' | 'moderator' | null`), `isAdmin`, `isModerator`, `isPro = Boolean(user?.isPro || hasProAccess(user?.entitlements))`.
      - Renders in exact priority order:
        1. `<OwnerGemBadge />` if `isOwner`
        2. Else if `customBadge === 'maggie_rose'` -> `<MaggieRoseBadge label={user.customBadgeLabel || 'Maggie'} />`
        3. Else if `isModerator` -> `<AdminShieldBadge variant="moderator" />`
        4. Else if `isAdmin` -> `<AdminShieldBadge variant="admin" />`
      - And renders `<CrownBadge label={crownLabel} />` alongside when `showCrown !== false && isPro && !isOwner && !isFullAdminWithoutPaidPlan` — specifically: show `<CrownBadge label="Pro" />` for paid `plus_*`/`pro_*`/`premium_*` subscribers AND for `Moderators` (whose perk is free Pro!), while suppressing `<CrownBadge />` for `Owner`, full `Admin`, and `Maggie` unless they want/need no Crown duplication (matching spec §3 verbatim!).
  - `src/index.css`: add `.prizm-rose-badge` gentle bloom hover/focus scale & `.prizm-badge-tooltip` focus-visible styles + `@media (prefers-reduced-motion: reduce)` safeguard.

- [ ] **Step 2: Apply `<UserIdentityBadges />` Everywhere & Switch Pro Gates to `hasProAccess`**
  - Replace all manual `OwnerGemBadge` / `AdminShieldBadge` / `CrownBadge` user-badge clusters across:
    - `src/components/Sidebar.tsx` (expanded + collapsed user card + staff badge!)
    - `src/pages/ProfilePage.tsx` (account hero, friends cards, admin section, friend request cards; update `getBadge()` / Pro checks from `isPaidTier(planTier)` to `hasProAccess(entitlements)`)
    - `src/pages/FeedPage.tsx` (post author badges)
    - `src/components/AnnouncementBanner.tsx` (author badges for Owner / Maggie / Admin / Moderator)
    - `src/pages/PrizmAiPage.tsx` (`hasProAccess(user?.entitlements)` for `isProOrOwner` + identity badges + **fix ALL stale `'1,000'` Pro copy at lines `442, 445, 623, 701, 788, 794, 1095` to `'3,000'`**!)
    - `src/pages/CssGeneratorPage.tsx`, `src/pages/SavedPalettesPage.tsx`, `src/pages/ImageEyedropperPage.tsx` (ensure `canBundle` / export / Vault Pro checks use `entitlements` / `hasProAccess(entitlements)` instead of raw `isPaidTier(planTier)`).
  - `src/pages/DeveloperPage.tsx` (Administrator Tools):
    - Overview `Total Accounts` card: display accurate breakdown (`Free`, `Plus`, `Pro`, `Moderators`, `Admins`, `Owner`).
    - Users list + Dossier: display `effectivePlanLabel` (`Owner`, `Admin Unlimited`, `Moderator Pro`, `Pro`, `Plus`, `Free`) and `<UserIdentityBadges />` so `@genai` (`Admin Unlimited` + Crimson Shield) and `@ghostrider279` (`Owner` + Diamond) show correctly.
    - Team Management: allow choosing `'admin'` vs `'moderator'` via `<CustomSelect>` (NOT `<select>`!), plus Owner-only toggle/control `"Assign Maggie Rose Crest"` (`customBadge: 'maggie_rose' | null`, `customBadgeLabel: 'Maggie'`) when managing an admin/user!
    - Restrict Team Management / Site Controls UI gracefully if a `'moderator'` opens `/developer` (showing only Moderation & Daily Color panels).

- [ ] **Step 3: Update `PremiumCheckoutModal.tsx` Pro Feature List**
  - In `src/components/ui/PremiumCheckoutModal.tsx`:
    - Add `"Unlocks all Developer Tools"` to Prizm Pro's feature bullet list, where `"Developer Tools"` is a real clickable `<a href="/developer-portal" target="_blank" rel="noopener noreferrer">` styled prominently with accent color & hover underline (`ExternalLink` icon optional, `onClick={(e) => e.stopPropagation()}` so clicking inside a card never misfires plan selection).
    - Double check `src/utils/plans.ts` Pro descriptions mention unlocking Developer Tools as well.

- [ ] **Step 4: Verify GREEN & UI Rules**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py` (verifies every import/export & JSX component!).
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`.
  - Confirm ZERO `<select>`, `alert`, `confirm`, `rounded-full` avatars.

---

## Task 5: Mutual Friend Requests Backend & UI (`friend_requests`, Accept/Deny/Cancel, Reciprocal Unfriend)

**Files:**
- Modify: `src/worker/router.ts`, `src/worker/admin.ts`, `src/utils/apiClient.ts`, `src/context/PrizmContext.tsx`, `src/pages/ProfilePage.tsx`, `src/components/Sidebar.tsx`, `tests/suites/workerApi.test.ts`

- [ ] **Step 1: Update & Write Failing Friend Request Tests in `tests/suites/workerApi.test.ts` (RED)**
  - Upgrade existing tests (`lines 1039, 2136, 3942, 3950`) from 1-step `POST /api/friends` to explicit 2-step request + accept!
  - Add mock D1 handlers for `friend_requests` (`INSERT`, `SELECT`, `UPDATE`, `DELETE`) and reciprocal `EXISTS (SELECT 1 FROM friends f2 ...)` query in `workerApi.test.ts`.
  - Write new test assertions covering:
    1. `POST /api/friends` creates `'pending'` request in `outgoing` for sender and `incoming` for recipient; `friends` remains empty (`[]`) until accepted.
    2. Duplicate request returns safe status/error; self-request returns `400`; unknown user returns `404`; already mutual returns `409`.
    3. Non-recipient attempting `POST /api/friends/requests/:id/accept` or `/deny` gets `403`.
    4. Recipient `POST /api/friends/requests/:id/accept` establishes reciprocal `(A, B)` and `(B, A)` in `friends` + removes pending request.
    5. Recipient `POST /api/friends/requests/:id/deny` / `/decline` declines request without adding to `friends`; sender `DELETE /api/friends/requests/:id` cancels outgoing request.
    6. Mutual auto-accept: if `B` already has pending request to `A`, `A` sending `POST /api/friends` to `B` auto-accepts bilaterally into `friends`.
    7. `DELETE /api/friends/:id` removes BOTH directions symmetrically.
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py workerApi` and verify `RED`.

- [ ] **Step 2: Implement Backend & Client Friend Requests (GREEN)**
  - `src/worker/router.ts`:
    - Update `loadUserBundle`: enforce mutual intersection on `friends` (`EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id)`) + join `admin_users` for `admin_role, custom_badge, custom_badge_label`; query `friendRequests: { incoming, outgoing }` (`status = 'pending'`, joined with `users` & `admin_users`, decorated with full identity badge/Pro fields).
    - Replace `POST /api/friends` instant insert with full request logic + reciprocal auto-accept check (`env.DB.batch([...])` for atomic bilateral insert when accepting).
    - Add `POST /api/friends/requests/:id/accept`, `POST /api/friends/requests/:id/deny`, `POST /api/friends/requests/:id/decline`, and `DELETE /api/friends/requests/:id`.
    - Update `DELETE /api/friends/:id` to delete BOTH `(currentUser.id, targetId)` and `(targetId, currentUser.id)` + clean `friend_requests` between them.
  - `src/worker/admin.ts`: delete `friend_requests` rows involving deleted user inside account deletion cleanup!
  - `src/utils/apiClient.ts`: add `sendFriendRequest`, `acceptFriendRequest`, `denyFriendRequest`, `cancelFriendRequest`, update `removeFriend`.
  - `src/context/PrizmContext.tsx`: expose `friendRequests`, and friend actions calling API + updating state from returned bundle (`friends`, `friendRequests`).
  - `src/pages/ProfilePage.tsx`:
    - Change `"Add Friend"` button text -> `"Send Friend Request"`.
    - Render `Incoming Requests ({friendRequests.incoming.length})` section with sender avatar (`rounded-[20%]`), `<UserIdentityBadges />`, `"Accept"` button, `"Decline"` button.
    - Render `Sent Requests` with `"Pending"` indicator & `"Cancel"` button.
    - Keep `Friends` list with mutual removal confirm via `<ConfirmModal />` (NO `confirm()`!).
  - `src/components/Sidebar.tsx`: show incoming friend-request count badge pill on the `Profile` nav link when signed in & `friendRequests.incoming.length > 0`.

- [ ] **Step 3: Verify GREEN**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`

---

## Task 6: Purple Accent Reset on Account Switch/Sign-Out & Clean Autofill-Free Modals

**Files:**
- Modify: `src/context/PrizmContext.tsx`, `src/components/ui/AuthPromptModal.tsx`, `src/pages/ProfilePage.tsx`
- Test: add targeted unit/helper test in `tests/suites/siteControlsUi.test.ts` or pure state helper if extracted cleanly!

- [ ] **Step 1: Add failing test for account-switch purple default helper (RED)**
  - Extract a pure exported helper `resolveNextSessionPreferences(nextUserPrefs?: UserPreferences | null)` (in `src/utils/siteStateHelpers.ts` or `PrizmContext.tsx` / imported cleanly by test!):
    - Switching from user A (`accent: 'coral'`, `activeColor: '#E58B72'`) to user B with `{}` preferences -> MUST return `{ settings: { ...DEFAULT_SITE_SETTINGS, accent: 'purple' }, activeColor: '#8B75C9' }`!
    - Switching to user C with `{ accent: 'green' }` -> returns `{ settings: { ...DEFAULT_SITE_SETTINGS, accent: 'green' }, ... }`.
    - Signing out (`user = null`) -> resets to `accent: 'purple'`, `activeColor: '#8B75C9'`.
  - Write unit test covering User A (`coral`) -> Sign Out (`purple`) -> User B (`{}` -> `purple`) -> User C (`blue` -> `blue`) -> User B (`{}` -> `purple`, `#8B75C9`!). Run test and verify `RED`.

- [ ] **Step 2: Implement `applyAuthSessionBundle` in `PrizmContext.tsx` & Clear Modal Inputs (GREEN)**
  - `src/context/PrizmContext.tsx`:
    - Create `DEFAULT_SITE_SETTINGS` (`theme: 'dark', accent: 'purple', highContrast: false, cvdMode: 'none', cvdAssist: false, cvdSimulateScreen: false`) and `DEFAULT_ACTIVE_COLOR = '#8B75C9'`.
    - Implement `applyAuthSessionBundle(bundle, opts?: { preserveStudioColor?: boolean })`:
      - Always resets `activeColor` to `'#8B75C9'`, `activePalette` to default studio palette, and `settings` to `DEFAULT_SITE_SETTINGS` FIRST whenever signing out OR switching `user.id !== prevUserId`!
      - Hydrates ONLY the new signed-in user's D1 `preferences` (so any account without an explicit saved `accent` starts cleanly on `'purple'`), clears prior user's `savedColors`, `savedPalettes`, `friends`, `friendRequests` immediately.
      - Update `signOut`, `login`, `register`, `setUser` / `refreshSession` so EVERY auth transition funnels through `applyAuthSessionBundle` (never letting previous user's `coral`/`green`/`gold` leak across switches!).
  - `src/components/ui/AuthPromptModal.tsx`:
    - Add a `formKey` / `openNonce` incremented whenever `isOpen` becomes `true` OR user switches tabs (`signin` / `register` / `forgot`) to remount clean inputs with `key={`${mode}-${openNonce}`}`.
    - Reset ALL state values (`identifier`, `username`, `displayName`, `email`, `password`, `forgotCode`, `forgotNewPassword`, `error`, `info`, step state) inside a `useEffect` whenever `isOpen` opens/closes AND on tab change.
    - Add `autoComplete="off"` on `<form>` and identifiers/codes, `autoComplete="new-password"` on password registration/reset inputs (preventing Chrome/Edge saved credential injection!). Ensure `placeholder` text remains crisp and helpful.
  - `src/pages/ProfilePage.tsx`:
    - Clear email verification address / 6-digit verification code / error state whenever verification panel opens/closes or `user?.id` changes, and set `autoComplete="off"` / `autoComplete="one-time-code"` cleanly!

- [ ] **Step 3: Verify GREEN**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`

---

## Task 7: Developer Portal Backend Catalog (`portalCatalog.ts`), Entitlements, D1 Draft Sync & Stripe Webhooks

**Files:**
- Create: `src/worker/portalCatalog.ts`, `src/worker/portal.ts`, `tests/suites/developerPortal.test.ts`
- Modify: `src/worker/router.ts`, `src/utils/cookieConsent.ts`, `src/utils/apiClient.ts`, `tests/suites/cookieConsent.test.ts`, `tests/suites/workerApi.test.ts`

- [ ] **Step 1: Write comprehensive failing tests in `tests/suites/developerPortal.test.ts` + `cookieConsent.test.ts` (RED)**
  - In `tests/suites/cookieConsent.test.ts`: test that rejecting optional cookies still allows reading/writing `prizm_portal_ide_draft_u1` (essential account-gated IDE autosave exemption!), while still suppressing non-essential Studio preference keys!
  - In `tests/suites/developerPortal.test.ts` (using realistic Worker mock D1 + `handleApiRequest`):
    1. All `/api/portal/*` routes (`GET /api/portal/catalog`, `GET /api/portal/items/:id/source`, `GET/PUT /api/portal/draft`, `POST /api/portal/checkout`, `POST /api/portal/verify-session`) MUST return `401 AUTH_REQUIRED` when signed out!
    2. Signed-in Free user: `GET /api/portal/catalog` returns all 14 items (`#1–#14`), `unlocked: false`, ZERO source code `files` leaked anywhere in the response!
    3. Signed-in Free user calling `GET /api/portal/items/token-sync-cli/source` returns `403 ENTITLEMENT_REQUIRED` (`unlocked: false`, no `files`!).
    4. Signed-in Free user CAN read & save Free Web/Stylesheet IDE drafts (`GET/PUT /api/portal/draft`) automatically! Invalid `mode`, non-allowlisted file keys (`../evil.js`), or oversized payloads (> 64 KB/file) return `400`.
    5. Free user purchasing item `#2` (`prizm-color-wheel-widget`, `$6.00`) via `POST /api/portal/checkout` + `POST /api/portal/verify-session` (with Stripe Checkout `mode: 'payment'`, `metadata.type === 'portal_item'`, `success_url` -> `/developer-portal?checkout=success&item=...`) unlocks ONLY item `#2` (`#2` source `200`, other items still `403`).
    6. Sandbox purchase bypass test: when `STRIPE_SECRET_KEY` is configured, `{ itemId, sandbox: true }` MUST STILL redirect to Stripe (`mode: 'stripe_redirect'`), NOT free-unlock!
    7. Webhook `checkout.session.completed` with `metadata.type === 'portal_item'` idempotently inserts into `developer_purchases` (without corrupting user subscription plan); `charge.refunded` revokes unlocked access on refunded item (`#2` reverts to `403`)!
    8. `pro_monthly`, `moderator`, `admin` (`@genai`), and `owner` (`@ghostrider279`) have ALL 14 items `unlocked: true` in `GET /api/portal/catalog` and receive `200` full `files` from `GET /api/portal/items/:id/source`; calling `POST /api/portal/checkout` while already unlocked returns `409 ALREADY_UNLOCKED`!
    9. `plus_monthly` user still has `unlocked: false` (`403` on locked items, needs Pro or individual purchase!).
    10. Verify `#1–#6` + `#14` have `runnableInIde: true` and `#7–#13` have `runnableInIde: false`.
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py developerPortal` and `cookieConsent` and confirm `RED`.

- [ ] **Step 2: Build `src/worker/portalCatalog.ts`, `src/worker/portal.ts`, Router Mount & Cookie Exemption (GREEN)**
  - `src/worker/portalCatalog.ts`:
    - Pure data/helper module (zero client imports!).
    - Contains exact 14 production-grade items (`#1–#14` per Spec §5 table: ID, title, category, description, priceCents `$500`–`$1000`, `freeWithPro: true`, `runnableInIde` (`true` for `#1–#6` + `#14`, `false` for `#7–#13`), `entryFile`, `tags`, `previewSummary`, and rich real working `files: Record<string, string>` bundles!).
    - Runnable items `#1–#6` & `#14` MUST include valid `'index.html'`, `'styles.css'`, `'app.js'` keys so `"Load in IDE"` executes live inside `<DeveloperPortalIde />` with zero missing globals!
    - Package items `#7–#13` MUST include realistic clean multi-file `.ts`/`.tsx`/`.css`/`.json`/`.md` implementations!
  - `src/worker/portal.ts`:
    - Handlers for `/api/portal/catalog`, `/api/portal/items/:id/source`, `/api/portal/draft` (`GET` & `PUT`), `/api/portal/checkout` (`POST`), `/api/portal/verify-session` (`POST`), plus helper functions called by Stripe Webhook (`grantPortalPurchaseFromWebhook` & `revokePortalPurchaseByCharge`).
    - Enforce `hasProAccess(entitlements)` + active `developer_purchases` (`status = 'paid'`) lookup.
  - `src/worker/router.ts`:
    - Dispatch `/api/portal/*` (requiring authenticated session FIRST -> `401 AUTH_REQUIRED`).
    - Update `POST /api/billing/webhook` (`checkout.session.completed` branch for `metadata.type === 'portal_item'`, plus `charge.refunded` branch).
    - Also clean `developer_purchases` & `developer_ide_drafts` when user deletes their account (and in `admin.ts` admin delete user cleanup!).
  - `src/utils/cookieConsent.ts`:
    - Add `isEssentialAccountStorageKey(key)` / exempt prefix `'prizm_portal_ide_draft_'` so IDE autosave works cleanly even if optional cookie consent isn't granted!
  - `src/utils/apiClient.ts`:
    - Export typed API methods for catalog, source, draft get/put, item checkout, and portal session verify.

- [ ] **Step 3: Verify GREEN**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py` (confirms `portalCatalog.ts` zero client imports + all queries valid!)
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`

---

## Task 8: Standalone Light-Mode `/developer-portal` Web App UI, Sandbox Preview & Sidebar Entry Link

**Files:**
- Create: `src/styles/developerPortal.css`, `src/pages/developer-portal/defaultIdeTemplates.ts`, `src/pages/developer-portal/DeveloperPortalIde.tsx`, `src/pages/developer-portal/DeveloperPortalCatalog.tsx`, `src/pages/developer-portal/DeveloperPortalPage.tsx`
- Modify: `src/App.tsx`, `src/context/PrizmContext.tsx`, `src/components/Sidebar.tsx`, `src/index.css` (import `developerPortal.css` or import in `DeveloperPortalPage.tsx` / `main.tsx` cleanly while preserving `ts_strip` test safety!)

*Note on CSS imports & `verify_repo.py`:* Only import `.css` files from `.tsx` page entry points OR `src/index.css`/`src/main.tsx` (never from `src/utils/` or `src/worker/` imported by `tests/`!), and ensure `verify_repo.py` CSS/relative import checks recognize `.css` imports cleanly!

- [ ] **Step 1: Create Isolated Daylight Theme & Kinetic Motion Styles (`src/styles/developerPortal.css`)**
  - Define `.prizm-portal-theme` high-craft light tokens (`--portal-bg: #F8FAFC`, `--portal-surface: #FFFFFF`, `--portal-panel: #F1F5F9`, `--portal-ink: #0F172A`, `--portal-muted: #475569`, `--portal-border: #CBD5E1`, prismatic `#6D28D9` / `#0EA5E9` / `#10B981` / `#F43F5E` accents).
  - Add kinetic CSS classes: `.portal-hero-shimmer`, `.portal-card-hover`, `.portal-stagger-in`, `.portal-modal-enter` — ALL safely gated under `@media (prefers-reduced-motion: reduce) { ... }`!

- [ ] **Step 2: Build Starter Templates, Live Sandbox IDE & 14-Item Marketplace Components**
  - `src/pages/developer-portal/defaultIdeTemplates.ts`: starter Web Sandbox (`index.html`, `styles.css`, `app.js`) + Stylesheet Studio (`tokens.css`, `tokens.scss`, `tailwind.css`) — zero paid catalog code!
  - `src/pages/developer-portal/DeveloperPortalIde.tsx`:
    - Requires signed-in `user` (`user.id`).
    - Mode toggle (`Web Sandbox` | `Stylesheet Studio`), file tab strip (`index.html` / `styles.css` / `app.js` or `tokens.css` / `tokens.scss` / `tailwind.css`), clean code `<textarea>` editor (NO `prizm-ui-noselect`!, `spellCheck={false}`), Copy & Download File buttons, Reset to Starter button.
    - Preview pane: renders compiled standalone HTML inside `<iframe sandbox="allow-scripts" title="Developer Portal Live Preview" ... />` (STRICTLY `allow-scripts` only — NEVER `allow-same-origin`!), intercepts `console.log`/`error` safely via `window.addEventListener('message', ...)` checking `event.source === iframeRef.current?.contentWindow`, plus viewport size switcher (`Desktop` / `Tablet` / `Mobile`). For `Stylesheet Studio`, compiles tokens live against an interactive preview card (contrast badges, swatches, buttons)!
    - Automatic consent-exempt persistence: reads/writes `localStorage.getItem('prizm_portal_ide_draft_' + user.id)` immediately on keystroke + debounced (600ms) `PUT /api/portal/draft` sync with clear status badge (`"Autosaving..."` / `"Synced to Cloud"` / `"Saved locally"`). Rehydrates from cloud or newer local draft on mount without overwriting user edits.
  - `src/pages/developer-portal/DeveloperPortalCatalog.tsx`:
    - Category tabs (`All`, `Components`, `Templates`, `Snippets`, `CLI Tools`), clean unlocked/price badges (`"Included with Pro"` or `"Purchased"` or `"$X.XX"`).
    - Unlocked item click: fetches `GET /api/portal/items/:id/source`; if `runnableInIde` (`#1–#6`, `#14`), offers both **`"Load in IDE"`** AND **`"Inspect & Copy Files"`**; if `#7–#13` (`runnableInIde: false`), opens **`Multi-File Inspector Modal`** with file selector tabs, syntax-friendly viewer, Copy File button, and Download File / Bundle button.
    - Locked item click: shows preview card, `"Unlock for $X.XX"` (`POST /api/portal/checkout` -> Stripe redirect or sandbox activate), and `"Upgrade to Prizm Pro — Unlock all 14 Tools"` (opens `PremiumCheckoutModal` on `pro_monthly` with `returnPath: '/developer-portal'`).

- [ ] **Step 3: Build `DeveloperPortalPage.tsx`, Route Mount (`App.tsx`), Dark-Mode Guard (`PrizmContext.tsx`) & Sidebar New-Tab Link**
  - `src/pages/developer-portal/DeveloperPortalPage.tsx`:
    - Handles `?checkout=success&item=...&session_id=...` and `?checkout=canceled` URL query parameters automatically cleanly (verifies via `verifyPortalSession` or `verifyCheckoutSession`, refreshes catalog & shows confirmation toast!).
    - When `user === null` (signed out): renders Account Required Gate screen (`"Sign in or create a free Prizm account to use the Developer Portal IDE and Marketplace"`) with primary buttons opening `<AuthPromptModal />` directly — zero IDE editing or catalog browsing when signed out!
    - Signed in header: `[← Back to Prizm App]` (`href="/"`), Portal prism emblem, tab switch (`Web & CSS IDE` | `Developer Marketplace (14)`), and signed-in account pill with `<UserIdentityBadges />` & Sign Out.
  - `src/App.tsx`:
    - Check `window.location.pathname.replace(/\/+$/, '') === '/developer-portal'` -> render `<DeveloperPortalPage />` cleanly (standalone chrome, NO Studio Sidebar, keeping the 19-case `renderPage()` switch untouched so `verify_repo.py` asserts `19` routes cleanly!). Also handle `popstate` cleanly.
  - `src/context/PrizmContext.tsx`:
    - In the theme `useEffect` applying `.dark` / `data-accent` / `data-high-contrast` to `document.documentElement`, if `window.location.pathname.replace(/\/+$/, '') === '/developer-portal'`, force `root.classList.remove('dark')` & clear Studio high-contrast override so `.prizm-portal-theme` NEVER inherits dark/black contrast surfaces!
  - `src/components/Sidebar.tsx`:
    - Add `"Developer Portal"` link `<a href="/developer-portal" target="_blank" rel="noopener noreferrer">` under Studio / Resources section with `ExternalLink` indicator (`Code2` / `Terminal` icon + `ExternalLink`). Also wire `"View Terms"` / Pro modal links smoothly!

- [ ] **Step 4: Verify GREEN**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`

---

## Task 9: Clearer, Simpler Prizm AI Replies

**Files:**
- Modify: `src/utils/prizmIntelligence.ts`, `src/pages/PrizmAiPage.tsx`, `tests/suites/prizmIntelligence.test.ts`

- [ ] **Step 1: Write failing tests in `tests/suites/prizmIntelligence.test.ts` (RED)**
  - `"What is White in RGB"` -> reply clearly states `rgb(255, 255, 255)`, does NOT dump `OKLCH`, `CMYK`, or `HWB`, and `reply.colors` is ONLY `['#FFFFFF']` (length 1, no random extra palette swatches!).
  - `"What is #FFFFFF in RGB"` -> same crisp RGB-only reply + `reply.colors` `['#FFFFFF']`.
  - `"Convert coral to RGB and HSL"` -> includes `rgb(...)` and `hsl(...)`, omits `OKLCH`/`CMYK`, returns 1 coral swatch (`['#FF7F50']` / catalog coral hex).
  - `"convert #8B75C9"` (no specific target format named) -> gives clean requested/all conversions (`HEX`, `RGB`, `HSL`, `OKLCH`, etc.) + `reply.colors` `['#8B75C9']` (no extra active palette swatches appended!).
  - `"dark mode SaaS palette"` -> treated as a palette request, NOT misinterpreted as `'dark'` color conversion!
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py prizmIntelligence` and confirm `RED`.

- [ ] **Step 2: Simplify `src/utils/prizmIntelligence.ts` & Clean Up `PrizmAiPage.tsx` Swatch Tray (GREEN)**
  - In `src/utils/prizmIntelligence.ts`:
    - Build `extractPromptColors(prompt)` extracting:
      1. Explicit hexes (`#fff`, `#ffffff`), `rgb(...)`, `hsl(...)`
      2. Explicit CSS/standard color names (`white -> #FFFFFF`, `black -> #000000`, `red -> #FF0000`, `green -> #008000`, `blue -> #0000FF`, `yellow -> #FFFF00`, `orange -> #FFA500`, `purple -> #800080`, `pink -> #FFC0CB`, `cyan -> #00FFFF`, `magenta -> #FF00FF`, `teal -> #008080`, `indigo -> #4B0082`, `navy -> #000080`, `coral -> #FF7F50`, `gold -> #FFD700`, `silver -> #C0C0C0`, `gray/grey -> #808080`, `ivory -> #FFFFF0`, `beige -> #F5F5DC`, `lavender -> #E6E6FA`, `emerald -> #10B981`, `amber -> #F59E0B`, `rose -> #F43F5E`, `slate -> #64748B`, `violet -> #8B5CF6`, etc.) ONLY when matched as standalone color subjects (ignoring UI phrases like `"dark mode"`, `"light theme"`, `"white space"`, `"black box"`, `"background"` when in design/theme prompts!).
    - Build `detectRequestedConversionFormats(prompt)` returning `Set<'hex' | 'rgb' | 'hsl' | 'hwb' | 'cmyk' | 'oklch'>`.
    - When `intent === 'convert'`:
      - Format ONLY the requested formats (e.g., `"#FFFFFF in RGB is rgb(255, 255, 255)."` — 1 crisp line!). If no specific format was named (e.g., `"convert coral"`), output a clean compact summary (`HEX`, `RGB`, `HSL`, `OKLCH`) without verbose filler!
      - Return `colors: [targetHex]` (1 swatch ONLY — NEVER merge active workspace `currentPalette` onto single-color answers!).
    - Simplify `contrast`, `pigment`, and `mood` replies to clean, plain-English 2–3 line summaries without intimidating walls of decimals unless asked.
  - In `src/pages/PrizmAiPage.tsx`:
    - When `msg.colors.length === 1` (single-color conversion/lookup), keep swatch card clean & hide `"Save Palette"` / multi-color `"Load in Palette Maker"` bloat or render concise `"Explore #FFFFFF ->"` + Copy action instead of treating 1 color like a 5-color studio palette!

- [ ] **Step 3: Verify GREEN**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py`
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all`

---

## Task 10: Final End-to-End Integration, Whole-Repo Verification & Live Headless Browser Smoke Check

**Files:** Verify across whole repo (fix any residual warnings or cross-task mismatches if spotted).

- [ ] **Step 1: Full Static & Unit/Integration Suite Verification**
  - Run `uv run --no-project --python 3.12 python tests/verify_repo.py` -> confirm 100% PASS (19 routes, 19 tables, V1->V4 upgrade + empty seed check, `portalCatalog.ts` client isolation, zero `'Developer Console'`, zero `'theory'`).
  - Run `uv run --no-project --python 3.12 python tests/run_js_tests.py all` -> confirm 100% suites PASS with zero warnings or skipped assertions.

- [ ] **Step 2: Live Headless Browser Smoke Check (`tests/chrome_cdp.py` / Headless Check)**
  - Run static/JS grep check across `src/` ensuring:
    - Zero raw `alert(`, `confirm(`, `prompt(`, `<select`, `<input type="color"`, `<input type="range"` in UI components.
    - Zero circular `rounded-full` avatar images (all PFPs remain `rounded-[20%]`).
    - Zero `prizm-ui-noselect` on `<textarea>` / `<input>` / IDE code blocks.
    - `<iframe` in `DeveloperPortalIde.tsx` uses strictly `sandbox="allow-scripts"` (no `allow-same-origin`).
  - Check `tests/chrome_cdp.py` availability cleanly (document exact command output observed).

- [ ] **Step 3: Update SDD Ledger & Prepare Honest Final Report**
  - Ensure every modified file, exact test count, and verified output is recorded before finishing!
