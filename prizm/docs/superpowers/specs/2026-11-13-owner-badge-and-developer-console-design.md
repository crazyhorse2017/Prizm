# Prizm Owner Identity, Public Gem Badge & DB-Backed Developer Console — Design Spec

**Date:** 2026-11-13  
**Size:** Major feature suite (Approach 1: Modular Worker + Auto-Bootstrapped D1 Schema)  
**Status:** Pending user approval

---

## 1. Intent & Why

Establish a distinct, wordless public identity for the Prizm owner (`@ghostrider279`) alongside a full-featured, database-backed Developer & Moderation Console:

1. **Public Icon-Only Owner Badge:** Replace visible `"Owner"` text pills and gold owner labels with a custom hollow faceted diamond SVG crest (`#042A8A` in light mode, `#07AEF5` in dark mode) with hover tooltip `"Owner"` and zero visible text anywhere on screen, while ensuring `@ghostrider279` automatically unlocks full Owner Studio quotas and exports.
2. **DB-Backed Developer Console (Zero Secret Keys):** Replace ad-hoc secrets or manual D1 Studio SQL queries with an authenticated Developer Console backed by an `admin_users` permissions table, giving the permanent owner (`@ghostrider279`) and delegated team members role-scoped access to analytics, all Cloudflare D1 tables, post/user/account moderation, Color of the Day timer resets/overrides, styled pinned public announcements (visible even to guests), and an immutable audit trail.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Permanent Owner Locking (`@ghostrider279`):** Rely on Prizm's existing case-insensitive username uniqueness (`idx_users_username_lower` in `0001_init.sql`, `/api/auth/register` duplicate check, and immutable `username` in `PUT /api/profile`) to permanently resolve `@ghostrider279` (`LOWER(username) = 'ghostrider279'`) to tier `'owner'` and permanent `owner` role in `admin_users`.
- **Custom Adaptive Hollow Diamond Crest (`OwnerGemBadge.tsx`):** Pure vector SVG hollow gem (no emoji), styled with CSS tokens `--owner-badge: #042A8A` (light mode) and `--owner-badge: #07AEF5` (dark mode), showing `"Owner"` only on hover/focus tooltip and `aria-label="Owner"`, removing all `"Owner"` pills from Profile Studio, Sidebar footer, Community Feed, and Friends list.
- **Granular Permission Hierarchy (Option A):** Support `owner`, `admin`, and `moderator` roles in `admin_users` with toggleable permissions (`analytics`, `tables`, `moderate_posts`, `moderate_users`, `daily_color`, `announcements`, `manage_admins`, `site_controls`). Only `owner` / `manage_admins` can manage teammates, and `@ghostrider279` can never be demoted, suspended, deleted, or stripped of permissions.
- **Server-Wide Site Controls & Under Construction Displays:** DB-persisted `site_settings` allowing `owner`/`site_controls` admins to freeze all non-admin write APIs (`SITE_FROZEN` read-only mode), toggle site-wide or per-page `"Under Construction"` overlays with customizable title/message/ETA and admin live-preview bypass, pause registrations/posting/AI individually, and force-revoke all non-admin active sessions.
- **Auto-Bootstrapped D1 Schema + Clean Migration (`0003_developer_console.sql`):** Provide both `migrations/0003_developer_console.sql` and a fast idempotent Worker bootstrap (`ensureDeveloperSchema`) so `vite build && wrangler deploy` works cleanly on production immediately without failing before manual CLI migrations run.
- **All-Table D1 Explorer + Secret Redaction:** View, search, sort, filter, inspect, and export (JSON/CSV) every table (`ai_daily_usage`, `daily_color_history`, `friends`, `post_likes`, `post_saves`, `posts`, `saved_colors`, `saved_palettes`, `saved_payment_methods`, `sessions`, `users`, plus new admin/announcement/audit tables) while strictly redacting `password_hash`, `password_salt`, `pending_code`, raw `sessions.token_hash`, and sensitive internal preference blobs.
- **Guarded Moderation & Account Dossier:** Inspect, edit metadata/tags, and delete any post; view user dossiers, suspend/unban accounts (enforced across login and active sessions), revoke active sessions, override/gift plan tiers, manually verify emails, reset today's `ai_daily_usage`, and delete non-owner accounts.
- **Color of the Day Timer Reset & Override (Option A):** Immediately re-roll today's pick in `daily_color_history` (excluding today's outgoing hex), sync `reset_at` / `reset_count` via `GET /api/daily-color`, support manual hex + name overrides, and allow clearing pick history.
- **Public Pinned Announcements Style Studio (Option A):** Build custom styled announcements with live Dark/Light preview (`hero_banner`, `accent_card`, `alert_strip`, `changelog` layouts, custom hex surface/border/accent/text pickers, clickable color swatches, CTA links, priority sorting, optional scheduling/expiration, and optional dismiss toggle), pinned to the top of `FeedPage` for all users and guest profiles across feed filters.
- **Full Analytics & Audit Trail:** Platform KPIs and activity metrics plus `admin_audit_logs` recording every privileged action.

### Non-Goals
- Executing arbitrary destructive `DROP TABLE` / raw `UPDATE` / `DELETE` SQL strings directly from the browser UI.
- Exposing plaintext password hashes, verification OTP hashes, or usable bearer session hashes over `/api/admin/*`.

### Anti-Goals
- Trusting client-side state or CSS visibility alone to guard the Developer Console (every `/api/admin/*` handler verifies session authentication, non-suspended status, and D1 `admin_users` permission on the server).
- Rendering raw unescaped HTML or allowing `javascript:`/`data:` links in public announcements (XSS risk for guests and logged-in users).

---

## 3. Architecture & File Breakdown (Approach 1)

### 3.1 Database Schema (`migrations/0003_developer_console.sql` + `src/worker/schema.ts`)
1. **`users` columns added cleanly (`ALTER TABLE` via migration & `PRAGMA table_info` check in `ensureDeveloperSchema`):**
   - `suspended_at TEXT` (ISO timestamp when suspended, `NULL` if active)
   - `suspended_reason TEXT NOT NULL DEFAULT ''`
   - `suspended_by TEXT`
2. **`admin_users`:**
   - `user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE`
   - `role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'moderator'))`
   - `permissions_json TEXT NOT NULL DEFAULT '{}'` (`analytics`, `tables`, `moderate_posts`, `moderate_users`, `daily_color`, `announcements`, `manage_admins`)
   - `granted_by TEXT REFERENCES users(id) ON DELETE SET NULL`
   - `notes TEXT NOT NULL DEFAULT ''`
   - `created_at TEXT NOT NULL`
   - `updated_at TEXT NOT NULL`
3. **`daily_color_meta`:**
   - `id INTEGER PRIMARY KEY CHECK (id = 1)`
   - `reset_at TEXT`
   - `reset_by TEXT REFERENCES users(id) ON DELETE SET NULL`
   - `override_pick_date TEXT`
   - `override_hex TEXT`
   - `override_name TEXT`
   - `reset_count INTEGER NOT NULL DEFAULT 0`
   - `updated_at TEXT NOT NULL`
4. **`announcements`:**
   - `id TEXT PRIMARY KEY`
   - `author_id TEXT REFERENCES users(id) ON DELETE SET NULL`
   - `title TEXT NOT NULL`
   - `body TEXT NOT NULL`
   - `badge_label TEXT NOT NULL DEFAULT ''`
   - `cta_label TEXT NOT NULL DEFAULT ''`
   - `cta_url TEXT NOT NULL DEFAULT ''`
   - `colors_json TEXT NOT NULL DEFAULT '[]'`
   - `style_json TEXT NOT NULL DEFAULT '{}'`
   - `priority INTEGER NOT NULL DEFAULT 100`
   - `dismissible INTEGER NOT NULL DEFAULT 0`
   - `active INTEGER NOT NULL DEFAULT 1`
   - `starts_at TEXT`
   - `expires_at TEXT`
   - `created_at TEXT NOT NULL`
   - `updated_at TEXT NOT NULL`
5. **`admin_audit_logs`:**
   - `id TEXT PRIMARY KEY`
   - `actor_user_id TEXT NOT NULL`
   - `actor_username TEXT NOT NULL`
   - `action TEXT NOT NULL`
   - `target_type TEXT NOT NULL`
   - `target_id TEXT NOT NULL`
   - `details_json TEXT NOT NULL DEFAULT '{}'`
   - `created_at TEXT NOT NULL`
   - Indexed on `created_at DESC`.

`ensureDeveloperSchema(db)` memoizes readiness per `D1Database` object reference in isolate memory, executes idempotent `CREATE TABLE IF NOT EXISTS`, adds missing `users.suspended_*` columns via `PRAGMA table_info(users)`, and ensures `@ghostrider279` (`LOWER(username) = 'ghostrider279'`) has an active `owner` record in `admin_users` with all permission flags enabled whenever that user exists in `users`.

### 3.2 Backend Modules (`src/worker/admin.ts`, `src/worker/router.ts`, `src/utils/plans.ts`, `src/types/prizm.ts`)
- **`src/types/prizm.ts`:**
  - Add `'developer'` to `RouteId`.
  - Add `AdminPermissionKey`, `AdminRole`, `AdminAccessSummary`, `AnnouncementRecord`, `AnnouncementStyleConfig`, `AdminAuditLogRecord`.
  - Add optional `isOwner?: boolean` and `adminAccess?: AdminAccessSummary | null` to `UserProfile` / public author shapes.
- **`src/utils/plans.ts`:**
  - Export `PERMANENT_OWNER_USERNAME = 'ghostrider279'` and `isPermanentOwnerUsername(username?: string | null): boolean`.
  - Update `resolveEffectiveTier(userRow, env, nowIso)` so `isPermanentOwnerUsername(userRow?.username)` always resolves to `'owner'`.
- **`src/worker/router.ts` Integrations:**
  - Enforce suspension checks in `getSessionUser` (returning `null` / flagging suspended session and refusing login in `POST /api/auth/login` with HTTP `403` + reason).
  - Prevent registration edge cases and ensure `/api/auth/register` runs `ensureDeveloperSchema` before seeding if username matches `@ghostrider279`.
  - Include `isOwner` in `sanitizeUserRow` and `sanitizePublicAuthor`, and attach server-verified `adminAccess` to `sanitizeUserRow` / `/api/auth/me` bundle.
  - Enhance `GET /api/posts` to query active scheduled/unexpired pinned rows from `announcements` (`priority DESC, updated_at DESC`) and include `announcements: [...]` for both signed-in users and guests.
  - Enhance `GET /api/daily-color` to read `daily_color_meta` (`resetAt`, `resetCount`, `isManualOverride`) and honor valid overrides for today's date.
  - Delegate all `/api/admin/*` routes cleanly to `handleAdminRequest(request, path, method, env, currentUser)` in `src/worker/admin.ts`.
- **`src/worker/admin.ts` Protected Endpoints:**
  - Strict `requireAdmin(currentUser, env, requiredPermission)` returning `401` if unauthenticated, `403` if suspended or missing DB `admin_users` record/permission.
  - `GET /api/admin/overview` (`analytics`): aggregate stats, tier counts, post/engagement breakdowns, AI usage stats, recent registrations/activity.
  - `GET /api/admin/tables` (`tables`): live table list via `sqlite_master`, column definitions via `PRAGMA table_info`, exact row counts.
  - `GET /api/admin/tables/:table` & `GET /api/admin/tables/:table/export` (`tables`): validated against live whitelist of table names, paginated, searchable, sortable, with mandatory redaction of `password_hash`, `password_salt`, `pending_code`, `sessions.token_hash` (prefix+suffix mask only), and `_verification` internal preference blobs.
  - `GET /api/admin/posts`, `PATCH /api/admin/posts/:id`, `DELETE /api/admin/posts/:id` (`moderate_posts`): inspect, edit title/caption/tags, delete any post.
  - `GET /api/admin/users`, `GET /api/admin/users/:id`, and `POST`/`DELETE` actions (`moderate_users`):
    - `POST /api/admin/users/:id/suspend` (clears all `sessions` for user; blocks modifying `@ghostrider279`)
    - `POST /api/admin/users/:id/unsuspend`
    - `POST /api/admin/users/:id/revoke-sessions`
    - `POST /api/admin/users/:id/plan` (gift/adjust plan tier & optional expiry; blocks downgrading `@ghostrider279`)
    - `POST /api/admin/users/:id/verify-email`
    - `POST /api/admin/users/:id/reset-ai-usage`
    - `DELETE /api/admin/users/:id` (blocks `@ghostrider279`, other owners unless owner, and self)
  - `GET /api/admin/daily-color`, `POST /api/admin/daily-color/reset`, `POST /api/admin/daily-color/override`, `POST /api/admin/daily-color/clear-history` (`daily_color`).
  - `GET /api/admin/announcements`, `POST /api/admin/announcements`, `PATCH /api/admin/announcements/:id`, `DELETE /api/admin/announcements/:id` (`announcements`): validates hex inputs & safe `http:`/`https:`/`/`/`#` CTA links.
  - `GET /api/admin/team`, `POST /api/admin/team`, `DELETE /api/admin/team/:userId` (`manage_admins`): manages co-admins & granular permissions; blocks editing/removing permanent owner `@ghostrider279` and prevents non-owners from granting `manage_admins`. Also one-time auto-seeds `@genai` (guarded by `site_settings` marker `seeded_default_admin_genai`) as `admin` (`getDefaultAdminPermissions('admin')`) whenever `@genai` exists in `users`, preserving any later changes the Owner makes.
  - **Forgot Password Flow (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`):**
    - Reuses Prizm's existing Brevo (`BREVO_API_KEY`) / Resend (`RESEND_API_KEY`) transactional email delivery (plus sandbox dev fallback strictly when no email provider key is configured) with SHA-256 OTP hash, 10-minute expiration, 60-second resend cooldown, and 5-attempt lockout stored inside `users.preferences_json._passwordReset`.
    - Valid reset hashes the new password with a fresh salt (`hashPassword`), clears `_passwordReset`, and revokes all active `sessions` for that user. Wired into `src/components/ui/AuthPromptModal.tsx` (`"Forgot password?"` step).
  - **Server-Wide Site Controls (`site_controls` + public `GET /api/site-status`):**
    - `site_settings` table (`key TEXT PRIMARY KEY`, `value_json TEXT NOT NULL`, `updated_by TEXT`, `updated_at TEXT NOT NULL`).
    - Public state included in `GET /api/auth/me` and `GET /api/site-status` (`siteFrozen`, `freezeMessage`, `underConstructionAll`, `underConstructionPages`, `constructionTitle`, `constructionMessage`, `constructionEta`, `allowAdminBypass`, `disableRegistrations`, `disablePosting`, `disableAiStudio`).
    - Server-side enforcement in `router.ts`: when `siteFrozen === true`, block non-admin mutating requests (`POST`/`PUT`/`PATCH`/`DELETE`, excluding `/api/auth/login` & `/api/auth/logout` so Owner/Admins can still sign in cleanly) with `503 SITE_FROZEN`; also enforce `disableRegistrations` (`503 REGISTRATIONS_PAUSED`), `disablePosting` (`503 POSTING_PAUSED`), and `disableAiStudio` (`503 AI_PAUSED`).
    - `GET /api/admin/site-controls`, `PUT /api/admin/site-controls`, `POST /api/admin/site-controls/revoke-all-sessions` (revokes all non-admin `sessions` while keeping active admin/owner sessions alive, logged in `admin_audit_logs`).
  - `GET /api/admin/audit-logs` (`analytics` or `manage_admins`): filterable audit stream.

### 3.3 Frontend Modules
- **`src/index.css`:**
  - `:root, html.dark { --owner-badge: #07AEF5; --owner-badge-soft: rgba(7, 174, 245, 0.14); --admin-badge: #EF4444; --admin-badge-soft: rgba(239, 68, 68, 0.14); }`
  - `html:not(.dark) { --owner-badge: #042A8A; --owner-badge-soft: rgba(4, 42, 138, 0.10); --admin-badge: #DC2626; --admin-badge-soft: rgba(220, 38, 38, 0.10); }`
- **`src/components/ui/OwnerGemBadge.tsx`:**
  - Pure hollow geometric diamond crest SVG (`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">`) tinted strictly with `var(--owner-badge)`.
  - Zero text nodes or pills; `aria-label="Owner"`, `role="img"`, native/accessible `"Owner"` hover & focus tooltip (`data-tooltip="Owner"` / styled hover bubble).
- **`src/components/ui/AdminShieldBadge.tsx`:**
  - Pure crimson-red hollow shield SVG icon (`--admin-badge` `#DC2626` light / `#EF4444` dark) with **zero visible text or pills**, `role="img"`, `aria-label="Admin"`, and `"Admin"` hover/focus tooltip. Rendered across `FeedPage`, `ProfilePage` (header & Friends list), `Sidebar`, and `DeveloperPage` Team table strictly for non-owner admins/moderators (`isAdmin && !isOwner` — applies to `@genai`, never to `@ghostrider279`).
- **Badge & Pill Cleanup (`CrownBadge.tsx`, `Sidebar.tsx`, `ProfilePage.tsx`, `FeedPage.tsx`):**
  - Replace all visible `"Owner"` badge/pill renders (`FeedPage` post authors, `ProfilePage` header + Subscription & Plan Tier card + Friends list, `Sidebar` footer) with `<OwnerGemBadge />`. Paid non-owner tiers (`plus`, `pro`) continue using `<CrownBadge />`.
  - Profile Studio `Subscription & Plan Tier` card displays `<OwnerGemBadge />` in its header corner (no `"Owner"` text pill) while clearly showing full unlimited quotas & export entitlements.
- **`src/components/AnnouncementBanner.tsx` & `FeedPage.tsx`:**
  - Pinned above feed filters/cards on `FeedPage` for all signed-in users and guests across `All`, `Palettes`, `Colors`, and `Friends`.
  - Applies owner-configured `Hero Banner`, `Accent Card`, `Alert Strip`, or `Changelog` layout + custom validated hex palette (preserving legible contrast fallback tokens when custom hexes aren't overridden per field), optional `@ghostrider279` author row with `<OwnerGemBadge />`, clickable hex swatch pills (click to copy or load into active Prizm workspace), optional safe CTA button, and optional dismiss button stored per ID in `localStorage`.
- **`src/pages/ColorOfTheDayPage.tsx`:**
  - Syncs `resetAt` / `isManualOverride` from `GET /api/daily-color`, displays reset timestamp/indicator when refreshed by owner/admin, and keeps the UTC refresh countdown accurate.
- **Developer Console (`DeveloperPage.tsx`, `src/utils/apiClient.ts`, `Sidebar.tsx`, `App.tsx`):**
  - Render `Developer` item in `Sidebar.tsx` strictly when `user?.adminAccess` is present.
  - Render **Site Freeze Banner** and **Page Under Construction** gate (`UnderConstructionView` in `App.tsx`) cleanly whenever `siteStatus` marks `siteFrozen`, `underConstructionAll`, or the current `route` inside `underConstructionPages` — always providing a clean Owner/Admin Sign-In escape hatch and keeping `'developer'` accessible when `user?.adminAccess` is present (and respecting `allowAdminBypass`).
  - Modular 8-tab Developer Console filtered automatically by the signed-in admin's granted permissions: **Overview**, **Site Controls** (Site Freeze toggle, All-Pages & Per-Page Under Construction checklists, custom maintenance title/message/ETA, Registration/Posting/AI pause toggles, Force Logout All Non-Admin Sessions), **D1 Tables**, **Moderation**, **Color of the Day**, **Announcements Studio** (with real-time Dark/Light preview card), **Team & Permissions**, and **Audit Log**.

---

## 4. Verification Plan
- **Existing + New Repo Checks (`tests/verify_repo.py`):**
  - Verify `migrations/0003_developer_console.sql` upgrades both fresh V2 (`0001_init.sql`) and incremental `0001 -> 0002 -> 0003` cleanly.
  - Validate every prepared SQL statement in both `src/worker/router.ts` and `src/worker/admin.ts` compiles cleanly via `EXPLAIN` in SQLite.
- **TypeScript + Worker Suite (`pnpm run typecheck`, `pnpm run build`, `tests/run_js_tests.py`):**
  - Unit & integration tests covering:
    - `@ghostrider279` permanent `owner` resolution, quota unlocks, and anti-demotion/anti-suspension guarantees.
    - Non-owner / unauthenticated `401`/`403` enforcement across `/api/admin/*`.
    - Granular Option A permission gating (`moderate_posts` cannot manage admins; etc.).
    - D1 table explorer whitelist + redaction of `password_hash`, `password_salt`, `pending_code`, `token_hash`.
    - User suspension revoking sessions and blocking login.
    - Color of the Day immediate re-roll (never repeats outgoing hex on same day reset), custom override, and `resetAt` propagation.
    - Announcement creation, CTA URL sanitization (`javascript:` rejected), guest visibility in `GET /api/posts`, priority order, and audit log generation.
- **Modern Web Standards Compliance:** Execute `pnpx modern-web-guidance@latest` lookups prior to implementing frontend components (accessible tooltips, tables, forms, dark/light tokens, dismissible banners).
