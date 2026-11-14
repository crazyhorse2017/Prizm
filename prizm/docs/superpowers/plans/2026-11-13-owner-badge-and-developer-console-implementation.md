# Prizm Owner Gem Badge & DB-Backed Developer Console Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `@ghostrider279` an immutable wordless adaptive hollow-diamond SVG Owner icon (`#042A8A` light / `#07AEF5` dark) and full Owner tier quotas across Prizm, and build a DB-backed, role-gated Developer Console (`admin_users`) with full Cloudflare D1 table inspection/export (credential-redacted), post/user/account moderation, Color of the Day re-roll/override controls, styled pinned public announcements (visible to guests), platform analytics, and audit logs.

**Architecture:** `migrations/0003_developer_console.sql` and a memoized Worker bootstrapper (`src/worker/schema.ts`) create the new D1 tables (`admin_users`, `daily_color_meta`, `announcements`, `admin_audit_logs`) and `users.suspended_*` moderation columns cleanly on deploy. `src/utils/plans.ts` permanently maps `LOWER(username) === 'ghostrider279'` to `'owner'`, `src/worker/admin.ts` handles all permission-gated `/api/admin/*` endpoints plus D1 row redaction and audit trails, `src/worker/router.ts` integrates suspension checks, `GET /api/posts` pinned announcements, and `GET /api/daily-color` reset metadata, while `OwnerGemBadge.tsx`, `AnnouncementBanner.tsx`, and `DeveloperPage.tsx` deliver the frontend experience.

**Tech Stack:** React 19, TypeScript 5.8 (pure erasable `.ts`/`.tsx` syntax), Vite 6, Tailwind CSS v4, Cloudflare Workers & D1 SQLite, CPython 3.12 (`verify_repo.py` + `run_js_tests.py` + headless Chrome V8).

**Spec:** `C:\Users\Ghost\.gemini\antigravity\scratch\prizm\docs\superpowers\specs\2026-11-13-owner-badge-and-developer-console-design.md`

## Global Constraints

- **Host Environment (`AGENTS.md`):** `node`, `npm`, `npx`, `pnpm`, and `git` are not installed locally on Windows; run static checks via `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"` and JS/V8 test suites via `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" all` (using `BypassSandbox: true` for Chrome CDP loopback if needed).
- **TypeScript Rules:** Strictly erasable TypeScript (`type`, `interface`, `import type`, `export type`, `: Type`, `as Type` — zero `enum`, `namespace`, or parameter properties) compatible with both `tsc --noEmit` (`"strict": true`) and `tests/ts_strip.py`.
- **UI Primitives (`verify_repo.py` enforced):** Zero native `alert()`, `confirm()`, `prompt()`, `<select>`, `<input type="color">`, or `<input type="range">`. Always use `CustomSelect`, `ConfirmModal`, custom buttons/swatches/inputs, and Prizm UI tokens.
- **No Owner Pills & Adaptive Colors:** Zero emojis for the Owner icon, zero inline `"Owner"` text/pills on screen (hover/focus tooltip + `aria-label="Owner"` only), styled strictly via `--owner-badge: #042A8A` (light mode) and `--owner-badge: #07AEF5` (dark mode).
- **Empty Initial State:** Migrations and schema bootstrappers must never insert dummy users, fake sessions, or fake Community Feed posts; `admin_users` auto-seeding only promotes `LOWER(username) = 'ghostrider279'` when that real row exists in `users`.

## Review Focus

1. **Unauthenticated & Non-Owner Privilege Escalation on `/api/admin/*`:** Guests (`401`), non-admin users (`403`), and admins missing a specific permission (e.g., `moderate_posts` calling `/api/admin/team` or `/api/admin/tables`) must fail closed on the server (tested in Task 3 `workerApi.test.ts`).
2. **Immutable Permanent Owner (`@ghostrider279`) Protection:** `@ghostrider279` (case-insensitive) must resolve to `'owner'` even with `users.plan_tier = 'free'` and empty env vars, auto-receive `owner` role in `admin_users`, and reject suspension, plan downgrade, account deletion, or admin revocation with `403` (tested in Task 1 `plans.test.ts` & Task 3 `workerApi.test.ts`).
3. **Credential Redaction Across D1 Table Browser & Exports:** `GET /api/admin/tables/users`, `/sessions`, `/export` must mask `password_hash`, `password_salt`, `pending_code`, full `sessions.token_hash`, and internal `_verification`/`_billing` blobs (tested in Task 3 `workerApi.test.ts`).
4. **Suspended Account Session Invalidation & Re-Login Lockout:** Suspending an account must clear all active `sessions` for that `user_id`, immediately fail `getSessionUser` for any existing session token, and reject `POST /api/auth/login` with `403` (tested in Task 3 `workerApi.test.ts`).
5. **Non-Repeating Daily Color Reset & Safe Announcement URL Validation:** `POST /api/admin/daily-color/reset` must select a new hex distinct from today's previous hex and update `resetAt`/`resetCount`, while `POST`/`PATCH /api/admin/announcements` must reject `javascript:`/`data:` CTA URLs and malformed hex style tokens with `400` (tested in Task 3 `workerApi.test.ts`).

---

### Task 1: Shared Owner Identity Types, Plan Entitlements & Permanent `@ghostrider279` Resolution

**Files:**
- Modify: `src/types/prizm.ts`
- Modify: `src/utils/plans.ts`
- Test: `tests/suites/plans.test.ts`

**Interfaces:**
- Produces in `src/types/prizm.ts`:
  - `RouteId` expanded with `'developer'`
  - `export type AdminRole = 'owner' | 'admin' | 'moderator';`
  - `export type AdminPermissionKey = 'analytics' | 'tables' | 'moderate_posts' | 'moderate_users' | 'daily_color' | 'announcements' | 'manage_admins';`
  - `export type AdminPermissionsMap = Record<AdminPermissionKey, boolean>;`
  - `export interface AdminAccessSummary { role: AdminRole; permissions: AdminPermissionsMap; isPermanentOwner: boolean; }`
  - `export type AnnouncementLayout = 'hero_banner' | 'accent_card' | 'alert_strip' | 'changelog';`
  - `export interface AnnouncementStyleConfig { layout: AnnouncementLayout; surfaceBg?: string; gradientEnd?: string; borderColor?: string; accentColor?: string; textColor?: string; mutedTextColor?: string; titleScale?: 'sm' | 'md' | 'lg'; showAuthor?: boolean; }`
  - `export interface AnnouncementRecord { id: string; title: string; body: string; badgeLabel: string; ctaLabel: string; ctaUrl: string; colors: string[]; style: AnnouncementStyleConfig; priority: number; dismissible: boolean; active: boolean; startsAt: string | null; expiresAt: string | null; createdAt: string; updatedAt: string; author?: { id: string; username: string; displayName: string; avatarDataUrl?: string; isOwner?: boolean; } | null; }`
  - `export interface AdminAuditLogRecord { id: string; actorUserId: string; actorUsername: string; action: string; targetType: string; targetId: string; details: Record<string, any>; createdAt: string; }`
  - Optional `isOwner?: boolean` and `adminAccess?: AdminAccessSummary | null` on `UserProfile`, `FeedPost['author']`, and `FriendRecord`.
- Produces in `src/utils/plans.ts`:
  - `export const PERMANENT_OWNER_USERNAME = 'ghostrider279';`
  - `export const ADMIN_PERMISSION_KEYS: readonly AdminPermissionKey[]`
  - `export function isPermanentOwnerUsername(username?: unknown): boolean`
  - `export function getDefaultAdminPermissions(role: AdminRole): AdminPermissionsMap`
  - Updated `resolveEffectiveTier(userRow: any, env?: any, nowIso?: string): PlanTier` (checks `isPermanentOwnerUsername(userRow?.username)` before DB column / env vars).

- [ ] **Step 1: Add failing tests in `tests/suites/plans.test.ts`**
  - Verify `isPermanentOwnerUsername('ghostrider279') === true`, `isPermanentOwnerUsername('@GhostRider279') === true`, `isPermanentOwnerUsername('genai') === false`.
  - Verify `resolveEffectiveTier({ username: 'GhostRider279', plan_tier: 'free' }, {}, nowIso) === 'owner'`.
  - Verify `getTierEntitlements('owner')` returns unlimited quotas (`Infinity`), `allowProExports === true`, `allowFullBundleExports === true`, and `canUseExportFormat('owner', 'bundle') === true`.
  - Verify `getDefaultAdminPermissions('owner')` sets all 7 `ADMIN_PERMISSION_KEYS` to `true`, while `'moderator'` defaults `manage_admins: false` and `tables: false`.

- [ ] **Step 2: Run `plans` test suite to verify it fails**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" plans` (with `BypassSandbox: true` if Chrome CDP requires it)
  - Expected: FAIL due to missing `isPermanentOwnerUsername` / `getDefaultAdminPermissions`.

- [ ] **Step 3: Implement type additions in `src/types/prizm.ts` and owner/admin permission helpers in `src/utils/plans.ts`**
  - Add erasable TypeScript interfaces & `RouteId` update in `src/types/prizm.ts`.
  - Add `PERMANENT_OWNER_USERNAME`, `ADMIN_PERMISSION_KEYS`, `isPermanentOwnerUsername`, `getDefaultAdminPermissions`, and update `resolveEffectiveTier` in `src/utils/plans.ts`.

- [ ] **Step 4: Run `plans` test suite & `verify_repo.py` to confirm pass**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" plans`
  - Expected: PASS (`0 failed`).

---

### Task 2: D1 Migration (`0003_developer_console.sql`), Runtime Schema Guard (`src/worker/schema.ts`) & `verify_repo.py` SQL Check Upgrade

**Files:**
- Create: `migrations/0003_developer_console.sql`
- Create: `src/worker/schema.ts`
- Modify: `tests/verify_repo.py`

**Interfaces:**
- Consumes: `PERMANENT_OWNER_USERNAME`, `ADMIN_PERMISSION_KEYS`, `getDefaultAdminPermissions` from `src/utils/plans.ts`.
- Produces in `migrations/0003_developer_console.sql`:
  - `ALTER TABLE users ADD COLUMN suspended_at TEXT;`
  - `ALTER TABLE users ADD COLUMN suspended_reason TEXT NOT NULL DEFAULT '';`
  - `ALTER TABLE users ADD COLUMN suspended_by TEXT;`
  - `CREATE TABLE IF NOT EXISTS admin_users (...)`, `daily_color_meta (...)`, `announcements (...)`, `admin_audit_logs (...)` + indexes.
- Produces in `src/worker/schema.ts`:
  - `export async function ensureDeveloperSchema(db: any, nowIso?: string): Promise<void>` (memoized per `db` object via `WeakSet<object>` so it runs once per D1 instance; ensures all 4 new tables/indexes + `users.suspended_*` columns via `PRAGMA table_info(users)`).
  - `export async function syncPermanentOwnerAdminRow(db: any, nowIso?: string): Promise<void>` (checks `SELECT id FROM users WHERE LOWER(username) = 'ghostrider279' LIMIT 1`; if present, upserts permanent `'owner'` row in `admin_users` with all permissions `true`; never inserts dummy users when absent).

- [ ] **Step 1: Create `migrations/0003_developer_console.sql` & update `tests/verify_repo.py` schema verification**
  - Update `_assert_v2_schema_and_queries` (or add `_assert_v3_schema_and_queries` verifying 15 empty tables including `admin_audit_logs`, `admin_users`, `announcements`, `daily_color_meta` after applying `0001 + 0002 + 0003`, checking `users.suspended_at`, `users.suspended_reason`, `users.suspended_by`, and checking prepared SQL in `router.ts`, `schema.ts`, and `admin.ts`).
  - Run `verify_repo.py` to confirm it fails cleanly before `0003_developer_console.sql` and `src/worker/schema.ts` are created.

- [ ] **Step 2: Create `migrations/0003_developer_console.sql` and `src/worker/schema.ts`**
  - Keep migration tables strictly empty (`0` rows).
  - Implement idempotent `ensureDeveloperSchema` and `syncPermanentOwnerAdminRow` cleanly using pure parameterized D1 SQL statements (including fallback when running inside local SQLite test mock).

- [ ] **Step 3: Run `verify_repo.py`**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
  - Expected: SQLite `0001 -> 0002 -> 0003` verification PASSES.

---

### Task 3: Protected Admin Engine (`src/worker/admin.ts`) & Worker Router Integrations (`src/worker/router.ts`)

**Files:**
- Create: `src/worker/admin.ts`
- Modify: `src/worker/router.ts`
- Test: `tests/suites/workerApi.test.ts`

**Interfaces:**
- Consumes: `ensureDeveloperSchema`, `syncPermanentOwnerAdminRow` (`src/worker/schema.ts`), `isPermanentOwnerUsername`, `ADMIN_PERMISSION_KEYS`, `getDefaultAdminPermissions`, `resolveEffectiveTier`, `getTierEntitlements`, `PLAN_CATALOG` (`src/utils/plans.ts`), `COLOR_CATALOG` (`src/data/colorCatalog.ts`), `getEligibleDailyCatalog`, `pickUniformRandomColor` (`src/utils/dailyColor.ts`), `normalizeHex` (`src/utils/colorMath.ts`).
- Produces in `src/worker/admin.ts`:
  - `export async function getAdminAccessForUser(db: any, userRow: any, nowIso?: string): Promise<AdminAccessSummary | null>`
  - `export function redactTableRow(tableName: string, row: Record<string, any>): Record<string, any>`
  - `export function sanitizeAnnouncementUrl(rawUrl: unknown): string | null` (allows empty string, `/...`, `#...`, `http://...`, `https://...`; returns `null` for invalid or unsafe schemes like `javascript:` or `data:`)
  - `export async function listActivePublicAnnouncements(db: any, env: Env, nowIso: string): Promise<AnnouncementRecord[]>`
  - `export async function handleAdminRequest(request: Request, path: string, method: string, env: Env, currentUser: any, nowIso: string): Promise<Response>`
    - Handles all `/api/admin/*` endpoints:
      - `GET /api/admin/overview` (`analytics`)
      - `GET /api/admin/tables` (`tables`)
      - `GET /api/admin/tables/:tableName` & `/export` (`tables`)
      - `GET /api/admin/posts`, `PATCH /api/admin/posts/:id`, `DELETE /api/admin/posts/:id` (`moderate_posts`)
      - `GET /api/admin/users`, `GET /api/admin/users/:id`, `POST /api/admin/users/:id/suspend`, `POST /api/admin/users/:id/unsuspend`, `POST /api/admin/users/:id/revoke-sessions`, `POST /api/admin/users/:id/plan`, `POST /api/admin/users/:id/verify-email`, `POST /api/admin/users/:id/reset-ai-usage`, `DELETE /api/admin/users/:id` (`moderate_users`)
      - `GET /api/admin/daily-color`, `POST /api/admin/daily-color/reset`, `POST /api/admin/daily-color/override`, `POST /api/admin/daily-color/clear-history` (`daily_color`)
      - `GET /api/admin/announcements`, `POST /api/admin/announcements`, `PATCH /api/admin/announcements/:id`, `DELETE /api/admin/announcements/:id` (`announcements`)
      - `GET /api/admin/team`, `POST /api/admin/team`, `DELETE /api/admin/team/:userId` (`manage_admins`)
      - `GET /api/admin/audit-logs` (`analytics` or `manage_admins`)

- [ ] **Step 1: Add comprehensive Worker API tests in `tests/suites/workerApi.test.ts` (extending D1 SQLite mock/migrations cleanly)**
  - Test `@ghostrider279` signup -> auto-promotes to `'owner'` tier + `adminAccess.role === 'owner'` + all permissions `true`.
  - Test guest (`401`), regular user `@genai` (`403`), and limited-perm moderator (`moderate_posts: true`, `manage_admins: false`) getting `403` on `/api/admin/team`, `/api/admin/tables`, while allowed on `DELETE /api/admin/posts/:id`.
  - Test `GET /api/admin/tables` returns all 15 tables, and `GET /api/admin/tables/users` + `/sessions` redact `password_hash`, `password_salt`, `pending_code`, full `token_hash`.
  - Test `POST /api/admin/users/:id/suspend` clears target's active sessions, blocks existing session cookie, blocks `POST /api/auth/login` with `403`, and refuses suspending/downgrading/deleting `@ghostrider279` (`403`).
  - Test `POST /api/admin/daily-color/reset` picks a hex !== previous today hex, increments `resetCount`, sets `resetAt`, and reflects in `GET /api/daily-color` for guests; test `/override` sets specific hex+name.
  - Test `POST /api/admin/announcements` rejects `javascript:alert(1)` CTA (`400`), persists styled announcement, and `GET /api/posts` returns `announcements` pinned for guests & logged-in users ordered by `priority DESC`.
  - Test `GET /api/admin/audit-logs` records all privileged actions.

- [ ] **Step 2: Run `workerApi` test suite to verify new tests fail**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi`
  - Expected: FAIL due to missing `/api/admin/*` endpoints & schema tables.

- [ ] **Step 3: Implement `src/worker/admin.ts` and integrate with `src/worker/router.ts`**
  - Update `router.ts` to run `ensureDeveloperSchema(env.DB, nowIso)` on API requests (fast memoized check), block suspended users cleanly in `getSessionUser` & `POST /api/auth/login` (`403`), populate `isOwner` & `adminAccess` in `sanitizeUserRow`/`sanitizePublicAuthor`, return `resetAt`/`resetCount`/`isManualOverride` in `GET /api/daily-color` (respecting `daily_color_meta` override if matching today's UTC date), return active `announcements` in `GET /api/posts`, and route `/api/admin/*` to `handleAdminRequest`.
  - Implement all `/api/admin/*` handlers, secret redaction, SQL identifier whitelist, input validation, immutable owner checks, and audit logging in `src/worker/admin.ts`.

- [ ] **Step 4: Run `workerApi` tests & `verify_repo.py` to confirm pass**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi` and `verify_repo.py` (expect route count assertion still pending Task 5 only — no new `App.tsx` routes added yet).
  - Expected: `workerApi` PASS (`0 failed`).

---

### Task 3B: Server-Wide Site Controls (`site_settings` Table, Site Freeze, Per-Page/Full-Site "Under Construction" & Global Session Purge)

**Files:**
- Modify: `src/types/prizm.ts`
- Modify: `src/utils/plans.ts` (`site_controls` permission key)
- Modify: `migrations/0003_developer_console.sql` & `src/worker/schema.ts` & `tests/verify_repo.py` (`16` empty tables including `site_settings`)
- Modify: `src/worker/admin.ts` & `src/worker/router.ts`
- Test: `tests/suites/plans.test.ts`, `tests/suites/workerApi.test.ts`

**Interfaces:**
- Produces in `src/types/prizm.ts`:
  - Expand `AdminPermissionKey` with `'site_controls'`.
  - `export interface SiteControlsState { siteFrozen: boolean; freezeMessage: string; underConstructionAll: boolean; underConstructionPages: RouteId[]; constructionTitle: string; constructionMessage: string; constructionEta: string; allowAdminBypass: boolean; disableRegistrations: boolean; disablePosting: boolean; disableAiStudio: boolean; updatedAt: string | null; updatedBy: string | null; }`
- Produces in Worker (`src/worker/admin.ts` + `src/worker/router.ts`):
  - `GET /api/site-status` (public endpoint) + attaches `siteStatus` on `GET /api/auth/me` and `/api/auth/login` / `/api/auth/register`.
  - Server-side middleware in `router.ts`: when `siteFrozen` is enabled and caller is not an active `admin_users` member, block mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`, excluding `/api/auth/login` & `/api/auth/logout` so Owner/Admins can sign in) with `503 SITE_FROZEN`; also enforce `disableRegistrations` (`503 REGISTRATIONS_PAUSED`), `disablePosting` (`503 POSTING_PAUSED`), and `disableAiStudio` (`503 AI_PAUSED`).
  - Admin endpoints (`site_controls` perm): `GET /api/admin/site-controls`, `PUT /api/admin/site-controls`, `POST /api/admin/site-controls/revoke-all-sessions` (revokes all non-admin sessions while preserving active admin/owner sessions + logs audit entry).

- [ ] **Step 1: Add failing tests for `site_controls` permission, `site_settings` schema, `SITE_FROZEN` blocking non-admin writes while letting `@ghostrider279` / admins operate, `disableRegistrations` / `disablePosting` / `disableAiStudio`, `GET /api/site-status`, and `revoke-all-sessions` keeping admin sessions intact**
- [ ] **Step 2: Run `verify_repo.py` & `run_js_tests.py` (`plans`, `workerApi`) to verify RED**
- [ ] **Step 3: Implement `site_settings` table + permission key + Worker middleware + `/api/admin/site-controls*` routes + mock D1 support**
- [ ] **Step 4: Run `verify_repo.py` & `run_js_tests.py all` (GREEN)**

---

### Task 3C: Forgot Password Backend (`/api/auth/forgot-password`, `/api/auth/reset-password`) & One-Time `@genai` Admin Auto-Seed

**Files:**
- Modify: `src/worker/schema.ts`
- Modify: `src/worker/router.ts`
- Modify: `tests/suites/workerApi.test.ts`

**Interfaces:**
- Produces in `src/worker/schema.ts`:
  - `export async function syncDefaultTeamAdminRows(db: any, nowIso?: string): Promise<void>`: runs alongside `syncPermanentOwnerAdminRow`; checks `SELECT value_json FROM site_settings WHERE key = 'seeded_default_admin_genai' LIMIT 1`; if absent and `SELECT id FROM users WHERE LOWER(username) = 'genai' LIMIT 1` exists, inserts `@genai` into `admin_users` (`role = 'admin'`, `permissions_json = JSON.stringify(getDefaultAdminPermissions('admin'))`) via `INSERT OR IGNORE` and records `'seeded_default_admin_genai'` = `'1'` in `site_settings` so subsequent Owner edits/removals of `@genai` stick across restarts while fresh prod deploys auto-grant `@genai`. Also preserve `0` initial rows on completely fresh/empty DBs without a `@genai` user!
- Produces in `src/worker/router.ts`:
  - Expose public `isAdmin?: boolean` (`Boolean(adminRole && adminRole !== 'owner' && !isOwner)`) on `UserProfile` (`sanitizeUserRow`, `loadUserBundle`, `PUT /api/profile`) and `PublicAuthor` (`sanitizePublicAuthor`, joining `LEFT JOIN admin_users au ON au.user_id = u.id` in `GET /api/posts`, `loadUserBundle` friends query, and `POST /api/friends`). Ensure `@ghostrider279` (`isOwner === true`) NEVER returns `isAdmin: true`.
  - `POST /api/auth/forgot-password` (`{ identifier, sandbox? }`): looks up user by email or `@username`, checks `!userRow.suspended_at` (`403 ACCOUNT_SUSPENDED`), reuses `BREVO_API_KEY` / `RESEND_API_KEY` transactional email dispatch with SHA-256 hashed 6-digit OTP in `users.preferences_json._passwordReset` (`expiresAt` +10m, `lastSentAt` 60s cooldown -> `429`, `attempts: 0`). Never returns `simulatedCode` when live email provider is active; returns safe generic response if email not found in live mode without enumerating accounts, or `{ ok: true, delivery: 'sandbox', simulatedCode }` in local/sandbox mode when an email/user is matched cleanly.
  - `POST /api/auth/reset-password` (`{ identifier, code, newPassword }`): validates `newPassword.length >= 6`, checks `_passwordReset.expiresAt` and `< 5` failed attempts (`429` + clears reset on lock), verifies SHA-256 OTP hash, hashes new password (`hashPassword`), updates `users.password_hash` / `password_salt`, clears `_passwordReset` (preserving other prefs like `_billing`/`theme`), and revokes all active `sessions WHERE user_id = ?`.

- [ ] **Step 1: Write RED tests in `tests/suites/workerApi.test.ts`**
  - Verify existing or newly registered `@genai` automatically receives `'admin'` role with `getDefaultAdminPermissions('admin')`, AND if Owner `@ghostrider279` later revokes or edits `@genai`, re-running `ensureDeveloperSchema` / auth check does NOT overwrite Owner's change.
  - Verify `POST /api/auth/forgot-password` + `POST /api/auth/reset-password` flow: wrong OTP increments attempts (locks at 5 -> `429`), expired OTP rejected (`400`), valid OTP updates password hash/salt, clears old active session tokens, allows login with new password, rejects old password, and rejects suspended user (`403`).
- [ ] **Step 2: Run `workerApi` test suite to verify RED**
- [ ] **Step 3: Implement `syncDefaultTeamAdminRows` in `src/worker/schema.ts` and `/api/auth/forgot-password` + `/api/auth/reset-password` + `/api/auth/register` hook in `src/worker/router.ts`**
- [ ] **Step 4: Run `verify_repo.py` and `run_js_tests.py all` (GREEN)**

---

### Task 4: Adaptive Public Hollow Diamond Owner Crest (`OwnerGemBadge.tsx`), Red Shield `AdminShieldBadge.tsx` & Zero-Pill Owner UI Cleanup

**Files:**
- Create: `src/components/ui/OwnerGemBadge.tsx`
- Create: `src/components/ui/AdminShieldBadge.tsx`
- Modify: `src/index.css`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/pages/FeedPage.tsx`
- Modify: `src/pages/ProfilePage.tsx`
- Modify: `src/pages/ColorOfTheDayPage.tsx`

**Interfaces:**
- Produces in `src/index.css`:
  - Dark mode CSS custom properties `--owner-badge: #07AEF5; --owner-badge-soft: rgba(7, 174, 245, 0.14); --admin-badge: #EF4444; --admin-badge-soft: rgba(239, 68, 68, 0.14);`
  - Light mode (`html:not(.dark)`) CSS custom properties `--owner-badge: #042A8A; --owner-badge-soft: rgba(4, 42, 138, 0.10); --admin-badge: #DC2626; --admin-badge-soft: rgba(220, 38, 38, 0.10);`
- Produces in `src/components/ui/OwnerGemBadge.tsx`:
  - `export function OwnerGemBadge({ size = 16, className = '' }: { size?: number; className?: string })`: renders hollow vector diamond SVG (`role="img"`, `aria-label="Owner"`, `tabIndex={0}`) with `stroke="currentColor"`, color `var(--owner-badge)`, internal facet lines, **zero visible text**, and subtle CSS hover/focus tooltip `"Owner"`.
- Produces in `src/components/ui/AdminShieldBadge.tsx`:
  - `export function AdminShieldBadge({ size = 15, className = '' }: { size?: number; className?: string })`: renders a wordless crimson-red hollow vector Shield SVG icon (`--admin-badge` `#DC2626` light / `#EF4444` dark, `role="img"`, `aria-label="Admin"`, `tabIndex={0}`) with **zero visible text** and an `"Admin"` hover/focus tooltip. Applied across `FeedPage`, `ProfilePage` (header & Friends list), `Sidebar` footer, and `DeveloperPage` Team table whenever `isAdmin && !isOwner` (applies to `@genai`; never renders on `@ghostrider279`).

- [ ] **Step 1: Add CSS tokens (`src/index.css`) and implement `src/components/ui/OwnerGemBadge.tsx`**
  - Pure hollow diamond SVG paths (`viewBox="0 0 24 24"`, crisp facet geometry, `fill="none"`, `stroke="currentColor"`, `strokeWidth="1.9"`, `strokeLinecap="round"`, `strokeLinejoin="round"`). Zero emojis, zero visible words/pills.
  - Hover + keyboard focus tooltip showing `"Owner"`.

- [ ] **Step 2: Replace all Owner pills/gold owner badges with `<OwnerGemBadge />` across `Sidebar.tsx`, `FeedPage.tsx`, and `ProfilePage.tsx`, and sync `ColorOfTheDayPage.tsx` reset metadata**
  - `ProfilePage.tsx`:
    - `renderTierBadge()`: for `planTier === 'owner'`, render `<OwnerGemBadge size={18} />` only (zero `"Owner"` text pill!).
    - Profile header next to `@username`: when `entitlements.tierGroup === 'owner'` or `user.isOwner`, render `<OwnerGemBadge size={16} />` instead of `<CrownBadge />`.
    - Friends list: when `f.planTier === 'owner'` or `f.isOwner`, render `<OwnerGemBadge size={15} />` instead of `<CrownBadge />`.
  - `FeedPage.tsx`:
    - Post author row: when `post.author?.planTier === 'owner'` or `post.author?.isOwner`, render `<OwnerGemBadge size={15} />`; otherwise for paid non-owner posts render `<CrownBadge />`.
  - `Sidebar.tsx`:
    - User footer: when `resolvedPlan.tierGroup === 'owner'` or `user?.isOwner`, render `<OwnerGemBadge size={15} />` instead of `<CrownBadge />` (`"Owner"` pill completely gone!).
  - `ColorOfTheDayPage.tsx`:
    - Track `resetAt` and `isManualOverride` from `GET /api/daily-color` response and display an indicator when refreshed/overridden by Prizm Owner/Admin alongside the live UTC countdown.

- [ ] **Step 3: Run `verify_repo.py` and existing test suites**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
  - Expected: Clean pass on imports/exports/JSX tags/banned primitives.

---

### Task 5: Public Pinned `AnnouncementBanner.tsx`, `UnderConstructionView` + Site Freeze UI, Client Admin API (`src/utils/apiClient.ts`), Navigation & 8-Tab `DeveloperPage.tsx`

**Files:**
- Create: `src/components/AnnouncementBanner.tsx`
- Create: `src/pages/DeveloperPage.tsx`
- Modify: `src/context/PrizmContext.tsx` (`siteStatus` state synced from `/api/auth/me` & `/api/site-status`)
- Modify: `src/utils/apiClient.ts`
- Modify: `src/components/ui/AuthPromptModal.tsx` (`"Forgot password?"` OTP email/sandbox recovery flow)
- Modify: `src/pages/FeedPage.tsx`
- Modify: `src/components/Sidebar.tsx`
- Modify: `src/App.tsx`
- Modify: `tests/verify_repo.py` (update route count expectation from `19` to `20`)

**Interfaces:**
- Produces in `src/components/AnnouncementBanner.tsx`:
  - `export function AnnouncementBanner({ announcement, onDismiss, onSelectHex, onNavigate, isPreview = false }: AnnouncementBannerProps)`
  - Renders `hero_banner`, `accent_card`, `alert_strip`, `changelog` layouts using validated hex style tokens (with accessible fallback defaults), optional author row (`@username` + `<OwnerGemBadge />` when `isOwner`), clickable hex swatches (sets/copies color), safe CTA link/route action, and optional dismiss control (`prizm_dismissed_announcements` in `localStorage` via safe consent check).
- Produces in `src/utils/apiClient.ts`:
  - Public `getSiteStatus` + Admin methods (`adminOverview`, `adminGetSiteControls`, `adminUpdateSiteControls`, `adminRevokeAllNonAdminSessions`, `adminListTables`, `adminInspectTable`, `adminExportTableUrl`, `adminListPosts`, `adminUpdatePost`, `adminDeletePost`, `adminListUsers`, `adminGetUserDossier`, `adminSuspendUser`, `adminUnsuspendUser`, `adminRevokeSessions`, `adminSetUserPlan`, `adminVerifyUserEmail`, `adminResetAiUsage`, `adminDeleteUser`, `adminGetDailyColor`, `adminResetDailyColor`, `adminOverrideDailyColor`, `adminClearDailyColorHistory`, `adminListAnnouncements`, `adminCreateAnnouncement`, `adminUpdateAnnouncement`, `adminDeleteAnnouncement`, `adminListTeam`, `adminSaveTeamMember`, `adminRemoveTeamMember`, `adminListAuditLogs`).
- Produces in `src/pages/DeveloperPage.tsx`:
  - 8 permission-filtered tabs: `Overview`, `Site Controls` (Site Freeze read-only toggle + banner message, Whole-Site & Per-Page Under Construction checklists with custom title/message/ETA and Admin Preview Bypass toggle, Registrations/Posting/AI pause switches, and Force Logout All Non-Admin Sessions), `D1 Tables`, `Moderation` (Posts & Users), `Color of the Day`, `Announcements Studio` (composer + Dark/Light live `<AnnouncementBanner isPreview />`), `Team & Permissions`, `Audit Log`.
  - Uses ONLY Prizm custom components (`CustomSelect`, `ConfirmModal`, `ColorPickerModal`/hex input + swatch palette, custom Tailwind/CSS tables with `tabular-nums`, keyboard-accessible focus states) — ZERO `alert()`, `confirm()`, `prompt()`, `<select>`, `<input type="color">`, or `<input type="range">`.

- [ ] **Step 1: Add `/api/admin/*` methods in `src/utils/apiClient.ts` and implement `src/components/AnnouncementBanner.tsx` + wire pinned announcements into `FeedPage.tsx`**
  - `FeedPage.tsx` stores `announcements` from `GET /api/posts`, filters out dismissed IDs (only for `dismissible === true`), and renders `<AnnouncementBanner />` stack at the very top of the feed for all users & guests across filters.

- [ ] **Step 2: Implement `src/pages/DeveloperPage.tsx` and wire `'developer'` route into `Sidebar.tsx` and `App.tsx`**
  - `Sidebar.tsx` adds a dedicated Admin section (`Developer`) visible ONLY when `user?.adminAccess` is present.
  - `App.tsx` adds `case 'developer': return <DeveloperPage />;` and `'developer': 'Developer Console'` in `PAGE_TITLES`. If a non-admin visits `'developer'` manually, `DeveloperPage` shows a clean access-restricted panel with a button back to Home/Profile.
  - Update `tests/verify_repo.py` route count check (`19` -> `20` routes).

- [ ] **Step 3: Run `verify_repo.py` & `run_js_tests.py all`**
  - Run both commands and fix any TS, export, UI primitive, or test failures cleanly.

---

### Task 6: Final Whole-Change Verification & Cleanup

**Files:**
- Modify (only if review/tests find issues): relevant target files

- [ ] **Step 1: Run complete static & V8 test verification after all final edits**
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
  - Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" all`
  - Inspect `git` status? (Note: `git` is not installed on Windows — inspect changed files cleanly using Python/directory checks and read modified files if confirming details).
  - Verify zero banned UI primitives (`alert`/`confirm`/`prompt`/`<select>`/`<input type="color">`/`<input type="range">`), zero emojis in Owner badge, light/dark `#042A8A`/`#07AEF5` CSS variables exact, and all SQL queries compile cleanly against D1 schema.
