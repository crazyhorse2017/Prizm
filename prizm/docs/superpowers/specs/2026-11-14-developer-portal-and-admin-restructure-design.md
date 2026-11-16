# Prizm Developer Portal, Administrator Tools Restructure & Account Display Fix — Design Spec

**Date:** 2026-11-14  
**Size:** Project (Approach 1: Single-Build SPA `/developer-portal` Route + Server-Gated Hybrid `$5–$10` / Free-with-Pro Assets + Admin Display Fix)  
**Status:** Ready for user approval

---

## 1. Intent & Why

Refocus Prizm strictly around Web/UX/UI designers and developers while creating a clean, honest monetization layer to help cover hosting/operating costs without overcharging:

1. **Remove Color Theory (`'theory'` / `ColorTheoryPage.tsx`):** Web/UX/UI designers and developers already understand HEX, RGB, and HSL; an introductory art-teacher explainer dilutes Prizm's positioning as a sharp technical design tool.
2. **Rename `"Developer Console"` -> `"Administrator Tools"`:** Clarify internal admin/moderation controls under `"Administrator Tools"` so they are never confused with external developer tooling.
3. **Fix Account Tiers, Overview Counts & Staff Identity Badges (`@ghostrider279`, `@genai`, Moderators, Maggie):**
   - Fix `@ghostrider279` (`Owner`), `@genai` (`Admin Unlimited`), and overview `"Total Accounts"` bucket counts so Admins and Moderators are not miscounted or mislabeled as `free`.
   - Give **Admins & Owner Free Unlimited** and **Moderators Free Pro Plan** + a **green shield icon** with `"Moderator"` tooltip.
   - Add **Maggie's custom Pink Flower/Rose crest badge** (replacing the red Admin shield when assigned via Administrator Tools -> Team Management, with tooltip `"Maggie"` and full Admin Unlimited perks).
4. **Update Pro Feature List:** Add **"Unlocks all Developer Tools"** to the Prizm Pro card (and catalog descriptions), with the exact words **`Developer Tools`** functioning as a new-tab link directly into the Developer Portal.
5. **Create the New `"Developer Portal"` (`/developer-portal`, Opens in New Tab):** Launch a bright, daylight-first (light mode default), prismatic-color, kinetic standalone experience housing a **free built-in Web/Stylesheet IDE** alongside **server-gated paid IDE Templates, Embeds/Integrations/Plug-ins, and Code Files/Snippets** priced strictly at **$5–$10 max** a la carte — or **automatically unlocked free with Prizm Pro** (plus Owner & active Admins/Moderators).
6. **Workspace, Modal, Social & AI Polish Fixes:**
   - Reset `activeColor` (`#8B75C9`) and site-wide `accent` (`'purple'`) cleanly back to Prizm purple defaults on sign-out and account switching before loading the incoming account's own saved preferences.
   - Clear all textboxes and disable browser autofill on sign-in, create-account, password-reset, and email-verification/6-digit code modals when opened.
   - Upgrade `@username` Friends so adding a friend sends a **pending friend request** requiring explicit **Accept / Decline** by the recipient before connecting accounts.
   - Make **Prizm AI (`Prizm Studio Assistant`)** give clearer, simpler, direct replies: return only the requested format(s) on color conversions (supporting named colors like `"White"` as well as `#HEX`), never attach unrelated studio palette colors to single-color questions, and simplify verbose explanations.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Clean Studio Pruning:** Delete `ColorTheoryPage.tsx` and all active navigation/shortcut/construction references to `'theory'`, while mapping any legacy `'theory'` alias cleanly to `'home'`.
- **Clean Terminology Separation:** Replace every user-facing `"Developer Console"` / `"Developer"` sidebar label with `"Administrator Tools"` / `"Administration"`, keeping internal `'developer'` route IDs and `/api/admin/*` endpoints intact for zero-downtime backwards compatibility with saved D1 `site_settings`.
- **Accurate Owner / Admin / Moderator / Maggie Tier & Badge System:** Join `admin_users` across directory, Overview, team, feed, friends, and announcements; resolve distinct **Admin/Owner = Free Unlimited** vs **Moderator = Free Pro** entitlements; separate `Admin` and `Mod` counts in Overview `"Total Accounts"`; render `<AdminShieldBadge variant="moderator" />` (green shield + `"Moderator"` tooltip) and `<MaggieRoseBadge />` (pink flower/rose crest + `"Maggie"` tooltip, assignable in Team Management).
- **Standalone New-Tab Developer Portal (`/developer-portal`):** Opens in a separate browser tab (`<a href="/developer-portal" target="_blank" rel="noopener noreferrer">`, never a popup window) with an isolated light-mode-default prismatic palette and kinetic animations, sharing Prizm's existing session cookie, `PrizmContext` auth/toasts/checkout modals, and active color/palette state.
- **Account Required for Developer Tools + Free Base IDE Tier:** Guests on `/developer-portal` can preview the Developer Portal showcase and `$5–$10` / Pro feature overview, and are prompted to sign in or create a free Prizm account before launching the built-in IDE, copying/downloading assets, or purchasing items. Once signed in with any free Prizm account, the **Base Web/Stylesheet IDE is 100% free** (HTML/CSS/JS multi-file editing, live CSS/Tailwind/SCSS token preview synced with Prizm's active palette, responsive viewports, safe console capture, local download, and automatic draft persistence).
- **Automatic Non-Consent-Gated Draft Autosave:** Because Developer Tools require an account, IDE work-in-progress autosaves automatically as essential workspace state — independent of optional cookie-consent preferences — using a consent-exempt per-user `localStorage` cache (`prizm_portal_ide_draft_${userId}`) backed by automatic D1 account sync (`developer_ide_drafts`).
- **Honest Hybrid Unlock Model (`$5–$10` OR Free with Pro):**
  - Prizm **Pro** (`pro_monthly`, `pro_yearly`, `pro_lifetime`, plus legacy `premium_*`), **Owner** (`@ghostrider279`), active **Admins** (Free Unlimited), and active **Moderators** (Free Pro) unlock **all** Portal Templates, Embeds/Plugins, and Code Files/Snippets automatically at no extra charge.
  - **Free** and **Prizm Plus** signed-in accounts get full access to the Portal and Base IDE for free, and can buy any individual Template, Embed/Plugin, or Code Pack for **$5–$10 one-time** regardless of Prizm subscription tier.
- **Zero-Leak Paywall Security:** Paid source files reside strictly server-side (`src/worker/portalCatalog.ts`) and are fetched only via authenticated Worker endpoints after entitlement verification — never shipped inside the Vite frontend JS bundle.
- **Account Switch Purple Reset, Clean Auth/Code Modals & Mutual Friend Requests:** Ensure switching accounts resets active color/accent cleanly to `#8B75C9`/`purple`, auth & code modals open with empty placeholder-only inputs (`autoComplete="off"` / `new-password`), and adding friends operates via explicit pending requests (`Accept` / `Decline`).

### Non-Goals
- Running untrusted arbitrary backend runtimes (Node/Python containers) in Workers — the IDE compiles/previews client-side Web languages (`HTML`, `CSS`, `JavaScript`, and live compiled token preview for CSS/SCSS variables) inside a locked null-origin `<iframe sandbox="allow-scripts">`.
- Building a separate subdomain, separate D1 database, or duplicate authentication system (Approach 2/3 rejected).
- Charging subscription fees or >$10 prices for individual Developer Portal items.

### Anti-Goals
- Exposing paid template/embed/snippet source files in frontend TypeScript modules or public unauthenticated API responses.
- Allowing IDE user preview code to execute with `allow-same-origin` (which would expose Prizm session state or parent DOM).
- Polluting the main Prizm Studio's persisted Dark Mode setting (`prizm_state_v1` / `user.preferences.theme`) when the user opens `/developer-portal` in Light Mode.
- Using banned native browser primitives (`alert`, `confirm`, `prompt`, `<select>`, `<input type="color">`, `<input type="range">`) anywhere in `src/`.

---

## 3. Part 1 — Remove Color Theory Page

### 3.1 Files & Symbols Removed / Updated
1. **Delete file:** `src/pages/ColorTheoryPage.tsx`.
2. **`src/types/prizm.ts`:** Remove `'theory'` from the `RouteId` union (lines 36–56).
3. **`src/components/Sidebar.tsx`:**
   - Remove `{ id: 'theory', label: 'Color Theory', icon: BookOpen }` from `NAV_GROUPS` (`Discover`).
   - Remove unused `BookOpen` import from `lucide-react`.
4. **`src/App.tsx`:**
   - Remove `ColorTheoryPage` import, `case 'theory': return <ColorTheoryPage />;`, and `PAGE_TITLES.theory`.
   - Total `<PageView />` switch routes in `App.tsx` becomes **`19`**.
5. **`src/utils/siteStateHelpers.ts`:**
   - Remove `{ id: 'theory', label: 'Color Theory', group: 'Discover' }` from `CONSTRUCTION_ROUTE_OPTIONS`.
   - In `ROUTE_ALIASES`: map legacy `'theory': 'home'` cleanly so stale DB `underConstructionPages` entries or manual redirects normalize safely instead of dead-ending.
6. **`src/worker/admin.ts`:**
   - Remove `'theory'` from `ALLOWED_CONSTRUCTION_ROUTES` (line 339).
7. **`src/utils/keyboardShortcuts.ts`:**
   - Reassign `NAV_SHORTCUT_PAGES['5']` from `'theory'` to `'catalog'` (`Named Colors Catalog`, maintaining `1–9` direct navigation through Home -> Named Colors Catalog -> Quick Create -> Palette Maker -> Gradient Generator -> Contrast Checker).
   - Update `KEYBOARD_SHORTCUTS` (`nav-1-9` description) if needed so copy remains accurate (`Home through Contrast Checker` still accurately describes `1`–`9`!).
8. **`tests/verify_repo.py`:**
   - Update `assert len(app_routes) == 20` (line 504) to `assert len(app_routes) == 19`.
   - Add verification check confirming `src/pages/ColorTheoryPage.tsx` does not exist and `'theory'` is absent from `App.tsx` / `Sidebar.tsx`.

---

## 4. Part 2 — Rename `"Developer Console"` -> `"Administrator Tools"`

1. **Preserved Internals (Zero Breaking Changes):**
   - Keep internal `RouteId` `'developer'` in `src/types/prizm.ts`, `App.tsx`, `siteStateHelpers.ts`, and `/api/admin/*` API endpoints unchanged so existing `site_settings`, audit logs, and test harnesses remain intact.
   - Add optional `'admin': 'developer'` and `'admin-tools': 'developer'` aliases in `ROUTE_ALIASES` (`src/utils/siteStateHelpers.ts`).
2. **UI & Copy Updates:**
   - **`src/components/Sidebar.tsx`:**
     - Change group heading from `'Developer'` to `'Administration'`.
     - Change sidebar item text from `'Developer Console'` to `'Administrator Tools'`.
   - **`src/App.tsx`:**
     - `PAGE_TITLES.developer`: `'Administrator Tools — Prizm'`.
     - Maintenance preview bypass banner button (line 238): `'Developer Console'` -> `'Administrator Tools'`.
   - **`src/components/ui/UnderConstructionView.tsx`:**
     - Button label (line 72): `'Open Developer Console'` -> `'Open Administrator Tools'`.
   - **`src/pages/DeveloperPage.tsx`:**
     - Update headings, gate copy, confirm modal messages, and tooltips (`lines 602, 606, 1016, 1114, 2929`) from `'Developer Console'` to `'Administrator Tools'`.
   - **`tests/` assertions:** Preserve behavior checks; update only if any UI copy test asserts `'Developer Console'`.

---

## 5. Part 3 — Fix Tiers, Overview Counts, Staff Perks & Custom Badges (`@ghostrider279`, `@genai`, Moderators & Maggie)

### 5.1 Root Cause
- `/api/admin/users` (`src/worker/admin.ts:838-850`) and `/api/admin/overview` `recentUsers` (`src/worker/admin.ts:527`) query `SELECT ... FROM users` without joining `admin_users` or resolving effective tiers via `resolveEffectiveTier`, so `@ghostrider279` renders raw DB `plan_tier = 'free'` instead of `'owner'` and `@genai` lacks `isAdmin` / `adminRole` and renders raw DB `plan_tier = 'free'`.
- **Overview `Total Accounts` (`src/worker/admin.ts:513, 531-544` & `DeveloperPage.tsx:1168-1177`):** queries `users` without joining `admin_users`, so `@genai` is counted under `tierCounts.free++` (`Free: 1`) instead of an `Admin` / `Mod` count, and the `Total Accounts` card omits `Admin` / `Mod` counts altogether.
- **Moderator Entitlements (`src/worker/router.ts` & `src/utils/plans.ts`):** `getTierEntitlements(tier, { isAdmin })` previously folded `'admin'` and `'moderator'` together as `isAdmin = true` -> Unlimited (`Infinity`) rather than distinguishing **Admins/Owner = Free Unlimited** vs **Moderators = Free Pro Plan**.
- **Badges:** `AdminShieldBadge` only supports the crimson Admin style + `"Admin"` tooltip; no green `"Moderator"` shield or pink flower/rose badge for Maggie exists yet, and `listActivePublicAnnouncements` (`admin.ts:261`) / `AnnouncementBanner.tsx` only checks `isOwner`.

### 5.2 Staff Tier & Entitlement Model (`src/utils/plans.ts` + Worker Callers)
1. **Owner (`@ghostrider279` / `plan_tier === 'owner'`):** **Free Unlimited** (`unlimited: true`, `Infinity` colors/palettes/credits/moods, `allowProExports: true`, `allowDeveloperPortal: true`, `displayTierLabel: 'Owner'`).
2. **Administrators (`admin_users.role === 'admin'`):** **Free Unlimited** (`unlimited: true`, `Infinity` colors/palettes/credits/moods, `allowProExports: true`, `allowDeveloperPortal: true`, `displayTierLabel: 'Admin Unlimited'`).
3. **Moderators (`admin_users.role === 'moderator'`):** **Free Pro Plan** (`tierGroup: 'pro'`, `maxSavedColors: 200`, `maxSavedPalettes: 50`, `dailyAiCredits: 3000`, `maxMoodUsesPerDay: Infinity`, `allowProExports: true`, `allowDeveloperPortal: true`, `unlimited: false`, `badge: 'Pro'`, `displayTierLabel: 'Moderator · Pro'`).
4. **Signature & Caller Update:**
   - Extend `getTierEntitlements(tier, options?: { isAdmin?: boolean; adminRole?: AdminRole | 'owner' | string | null })`:
     - Treat `tier === 'owner'` OR `adminRole === 'admin'` (or legacy `{ isAdmin: true }` when `adminRole` is omitted) as **Unlimited**.
     - Treat `adminRole === 'moderator'` as **Pro** entitlements (even when underlying DB `plan_tier` is `'free'` or `'plus_*'`).
   - Pass `adminRole` consistently from `router.ts`, `admin.ts`, `portal.ts`, `Sidebar.tsx`, `ProfilePage.tsx`, `PrizmAiPage.tsx`, `DeveloperPage.tsx`, `CssGeneratorPage.tsx`, `SavedPalettesPage.tsx`, and `ImageEyedropperPage.tsx`.
   - Ensure every Pro feature gate in UI & Worker (`ImageEyedropperPage.tsx`, `ProfilePage.tsx`, `Sidebar.tsx`, `CssGeneratorPage.tsx`, `SavedPalettesPage.tsx`, `PrizmAiPage.tsx`, `/api/saved/colors`, `/api/saved/palettes`, `/api/chat`, `/api/portal/*`) checks resolved **`entitlements`** via shared helper `hasProAccess(entitlements)` (`entitlements.tierGroup === 'pro' || entitlements.tierGroup === 'owner' || entitlements.unlimited || entitlements.allowDeveloperPortal` — intentionally NOT checking `allowProExports`, which Plus retains for SCSS/Tailwind while format-specific export gates continue calling `canUseExportFormat(tier, format, { isAdmin, adminRole })`) rather than raw `isPaidTier(planTier)` alone — guaranteeing Moderators whose D1 `plan_tier` is `'free'` receive every Pro privilege without hitting upgrade prompts or AI/export caps (note: also fix existing `1,000` -> `3,000` daily AI quota messaging where stale copy appears).
   - Update `UserProfile`, `PublicAuthor`, and `AdminAccessRecord` types (`src/types/prizm.ts`) with optional `customBadge?: string | null` and `customBadgeLabel?: string | null` alongside `adminRole?: 'admin' | 'moderator' | null`.

### 5.3 Backend Fix (`src/worker/admin.ts`, `src/worker/router.ts`, `src/worker/schema.ts`, `0004_developer_portal.sql`)
1. **`admin_users` Custom Badge Columns (`migrations/0004_developer_portal.sql` + `src/worker/schema.ts` `ensureDeveloperSchema`):**
   - Add `custom_badge TEXT NOT NULL DEFAULT ''` and `custom_badge_label TEXT NOT NULL DEFAULT ''` to `admin_users` (guarded idempotently inside `ensureDeveloperSchema` and tested across fresh + V1->V4 upgrades).
2. **`POST /api/admin/team` (`src/worker/admin.ts:1565+`):**
   - Allow the Owner (`isOwnerCaller`) to optionally set `customBadge` (`'' | 'maggie_rose'`) and `customBadgeLabel` (string trimmed <= 24 chars, defaulting to `'Maggie'` when `customBadge === 'maggie_rose'`) when granting or editing an Admin/Moderator entry. Reject non-owner attempts to assign `customBadge` with `403`.
3. **Overview `Total Accounts` Breakdown (`src/worker/admin.ts:513-544` & `DeveloperPage.tsx:1168-1177`):**
   - Join `admin_users a ON a.user_id = u.id` in the Overview user stats query (`a.role AS admin_role, a.custom_badge, a.custom_badge_label`).
   - Bucket each user into one mutually exclusive category (`owner` > `admin` > `moderator` > `pro` > `plus` > `free`) and return `tierCounts: { free, plus, pro, owner, admin, moderator }`. For `@ghostrider279` + `@genai`, `tierCounts` reports `{ free: 0, plus: 0, pro: 0, admin: 1, moderator: 0, owner: 1 }`.
   - In `DeveloperPage.tsx:1171-1176`, render `{verified} verified · {suspended} suspended · Free: {free}` plus `Admin: {admin}` (`> 0` or always), `Mod: {moderator}` (when `> 0`), `Plus: {plus}` / `Pro: {pro}` (when `> 0`), and `Owner: {owner}` so the 2-account studio displays: `2 verified · 0 suspended · Free: 0 · Admin: 1 · Owner: 1`.
4. **Unified Directory & Session Enrichment:**
   - Update `enrichAdminDirectoryUser(row, env, nowIso)` used by `GET /api/admin/overview` (`recentUsers`), `GET /api/admin/users`, and `GET /api/admin/users/:id`, plus `GET /api/admin/team`, `getAdminAccessForUser`, `sanitizeUserRow`, `sanitizePublicAuthor`, `mapPostRow`, and `listActivePublicAnnouncements` (`LEFT JOIN admin_users au ON au.user_id = u.id`) so every surface receives:
     - `planTier`, `rawPlanTier`, `displayTierLabel` (`'Owner'`, `'Admin Unlimited'`, `'Moderator · Pro'`, or resolved user tier),
     - `isOwner`, `isAdmin`, `adminRole`, `customBadge`, `customBadgeLabel`.

### 5.4 Badge Components & Universal Placement (`AdminShieldBadge`, `MaggieRoseBadge`, `UserIdentityBadges`)
1. **`src/index.css` Tokens:**
   - Dark theme: `--mod-badge: #10B981;`, `--maggie-badge: #F472B6;`
   - Light theme: `--mod-badge: #059669;`, `--maggie-badge: #DB2777;`
2. **`src/components/ui/AdminShieldBadge.tsx`:**
   - Support `variant?: 'admin' | 'moderator'` (`default 'admin'`) and optional `tooltip?: string`.
   - `'admin'`: crimson shield (`var(--admin-badge)`) + hover/focus tooltip **`"Admin"`** (`aria-label="Admin"`).
   - `'moderator'`: green shield (`var(--mod-badge)`) matching the exact Admin shield SVG geometry + hover/focus tooltip **`"Moderator"`** (`aria-label="Moderator"`).
3. **`src/components/ui/MaggieRoseBadge.tsx`:**
   - Faceted pink flower/rose geometric SVG icon aligned to Prizm's faceted emblem craft (`#F9A8D4` / `var(--maggie-badge)` / `#EC4899` layered rose petals + soft center gem), accessible keyboard/hover tooltip **`"Maggie"`** (or custom `label || 'Maggie'`).
   - When `customBadge === 'maggie_rose'`, **replaces** the red `<AdminShieldBadge />` everywhere while keeping her full **Admin Unlimited** privileges.
4. **Shared `<UserIdentityBadges />` Helper & Placement:**
   - Extract `src/components/ui/UserIdentityBadges.tsx` rendering `OwnerGemBadge` (`isOwner`) -> `MaggieRoseBadge` (`customBadge === 'maggie_rose'`) -> `AdminShieldBadge variant="moderator"` (`adminRole === 'moderator'`) -> `AdminShieldBadge variant="admin"` (`isAdmin`) -> `CrownBadge` (`isPro` for non-staff paid tiers).
   - Use `<UserIdentityBadges />` everywhere user badges appear:
     - `Sidebar.tsx`, `ProfilePage.tsx` (header, subscription strip, friends, friend requests), `FeedPage.tsx` (post author headers), `AnnouncementBanner.tsx` (announcement author footer), `PrizmAiPage.tsx`, and `DeveloperPage.tsx` (Overview Total Accounts card subtitle, Overview Recent Accounts, Directory cards + `'staff'` filter, User Dossier header, Team Management roster + Owner Badge Preset `CustomSelect`).

---

## 6. Part 4 — Update Prizm Pro Feature List

### 6.1 `src/components/ui/PremiumCheckoutModal.tsx`
- Inside the **Prizm Pro** tier feature list (`lines 360–381`), add a dedicated bullet item:
  - Icon: `<Code2 size={14} className="shrink-0 text-[var(--crown-gold)]" />` (or `<Check />` / `<Sparkles />` consistent with Pro card styling).
  - Copy: **`Unlocks all Developer Tools`** with the exact phrase **`Developer Tools`** rendered as a styled new-tab link:
    ```tsx
    <span>
      Unlocks all{' '}
      <a
        href="/developer-portal"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-[var(--accent)] underline decoration-[var(--accent)]/50 underline-offset-2 hover:decoration-[var(--accent)] inline-flex items-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
      >
        Developer Tools
        <ArrowUpRight size={11} aria-hidden="true" />
      </a>
    </span>
    ```
  - Clicking **`Developer Tools`** opens `/developer-portal` in a new browser tab so users inspecting Pro before upgrading can immediately try the free Developer Portal & preview the Pro-unlocked catalog without losing their checkout dialog.

### 6.2 `src/utils/plans.ts` & Other Tier Surfaces
- Update `PLAN_CATALOG.pro_monthly`, `pro_yearly`, `pro_lifetime` `.description` strings to include `full Developer Tools access`.
- Add `allowDeveloperPortal: boolean` to `PlanDefinition` and `getTierEntitlements`:
  - `true` for `'pro'` (`pro_monthly`, `pro_yearly`, `pro_lifetime`, `premium_monthly`, `premium_lifetime`), `'owner'`, and `{ isAdmin: true }`.
  - `false` for `'free'` and `'plus'` (`plus_monthly`, `plus_yearly`, `plus_lifetime`) — Free & Plus users keep full free Portal + Base IDE access and pay `$5–$10` a la carte per paid item.

---

## 7. Part 5 — New `"Developer Portal"` Page & Hybrid Marketplace (Approach 1)

### 7.1 Entry Points & Standalone New-Tab Architecture
1. **Route & SPA Entry:**
   - Canonical URL: **`/developer-portal`** (also handles trailing slash `/developer-portal/` cleanly).
   - `wrangler.jsonc` already configures `"not_found_handling": "single-page-application"`, so `/developer-portal` serves `index.html` cleanly and hits `src/main.tsx` / `src/App.tsx`.
   - `src/App.tsx` checks `window.location.pathname.replace(/\/+$/, '') === '/developer-portal'` cleanly at the top level inside `<PrizmProvider>`:
     - When `/developer-portal` is active, Prizm renders `<DeveloperPortalApp />` directly instead of `<AppShell />` (no dark studio `<Sidebar />`, no main studio mobile header).
     - Shares `<PrizmProvider>` auth session cookie, active color/palette (`activeColor`, `activePalette`), `<CookieConsentBanner />`, `ToastContainer`, `AuthPromptModal`, `ConfirmModal`, `ColorPickerModal`, and `PremiumCheckoutModal`.
     - Return from Stripe Portal Checkout (`/developer-portal?portal_checkout=success&item=...&session_id=...` or `?portal_checkout=canceled`), OR from a Pro subscription Checkout initiated via `PremiumCheckoutModal` inside the Portal (`/developer-portal?checkout=success&session_id=...`), strips query params via `window.history.replaceState` preserving `/developer-portal` pathname, calls `POST /api/portal/verify-session` or `/api/billing/verify-session`, refreshes user purchases/entitlements, and toasts unlock confirmation. (`POST /api/billing/checkout` accepts optional safe `returnPath`: `'/' | '/developer-portal'`, defaulting to `'/'`).
   - `Sidebar.tsx` Entry Point:
     - Under the bottom footer rail (right above `CSS Reference`) or as a highlighted `Resources` link, add:
       `<a href="/developer-portal" target="_blank" rel="noopener noreferrer">` labeled **`Developer Portal`** with `Code2` + `ArrowUpRight` icons and subtle prismatic accent pill (`"New Tab"` / `"IDE & Code"` badge) — using standard `target="_blank" rel="noopener noreferrer"` so browsers open a new tab cleanly without spawning popup windows.
     - Also add a `"Return to Prizm Studio"` link (`href="/"`) in the Developer Portal top bar.
   - Keep `SiteControls` bypass hygiene consistent: `/developer-portal` respects `underConstructionAll` (unless admin bypass) OR stays independently informational; recommended: respect `underConstructionAll` for parity, while admins always bypass cleanly.

### 7.2 Visual Identity: Light-Mode Default, Fancier Colors & Cooler Animations
- **Isolated Light-Mode Default (Preserving Main Studio Dark Mode):**
  - `index.html` defaults to `class="dark"` for the main studio, and `PrizmContext` (`src/context/PrizmContext.tsx:351-355`) normally syncs `user.preferences.theme` onto `document.documentElement` after `/api/auth/me` loads. When `window.location.pathname.replace(/\/+$/, '') === '/developer-portal'`, `PrizmContext` skips mutating `document.documentElement`'s `dark` class/high-contrast attributes from studio preferences, and `<DeveloperPortalApp />` removes `dark` on mount while binding `.prizm-portal-theme` directly so Light Mode stays active cleanly even after async `/api/auth/me` hydration.
  - Provide a local portal-only `Daylight / Studio Dusk` preview toggle in the Portal header if the user wants to test light vs dark tokens, strictly defaulting to **`light`** on every fresh tab open and scoped strictly to Portal state (never overwriting `user.preferences.theme` or `prizm_v1_guest_state` for main Studio tabs).
  - **Core Daylight Palette Tokens (`.prizm-portal-theme`):**
    - `--portal-bg: #F6F8FC` (crisp porcelain studio canvas with subtle chromatic ambient glow)
    - `--portal-surface: rgba(255, 255, 255, 0.90)` (glassmorphic elevated cards & workbench panels)
    - `--portal-panel: #EEF2FF` / `#F1F5F9` (recessed toolbar & code-chrome trays)
    - `--portal-border: #DCE3F1`
    - `--portal-text: #0F172A` (high-contrast obsidian slate)
    - `--portal-text-muted: #475569`
- **Fancier Prismatic Colors & Surface Craft:**
  - Multi-hue chromatic identity aligned to Prizm's prism refraction concept:
    - Spectral Indigo (`#4F46E5`) -> Electric Violet (`#7C3AED`) -> Prism Cyan (`#0891B2`) -> Coral Rose (`#E11D48`) -> Amber Pro Gold (`#D97706`).
  - Subtle refracted dot-matrix backdrop + hero mesh aurora gradients + translucent glass navbar + chromatic category color coding (Templates = Violet/Indigo, Embeds/Plugins = Cyan/Teal, Code/Snippets = Rose/Coral, Unlocked/Pro = Gold/Emerald).
- **Cooler Animations (`src/styles/developerPortal.css`, with `@media (prefers-reduced-motion: reduce)`):**
  - `@property --prism-beam-angle` rotating holographic border gradient around featured Pro-Unlock & bundle spotlight cards.
  - Staggered entrance animation (`prizm-portal-rise` opacity + Y translate on mount / category filter switch).
  - Smooth spring-like tab indicator (`cubic-bezier(0.22, 1, 0.36, 1)`) sliding across Portal navigation tabs (`IDE Studio`, `IDE Templates`, `Embeds & Plugins`, `Code & Snippets`, `My Unlocks`).
  - Subtle specular card sheen sweep (`translateX`) on hover + interactive "Inject Prizm Swatch" ripple pulse inside the IDE toolbar.
  - All controls strictly obey Prizm's custom UI discipline (`CustomSelect`, `CustomSlider`, `ConfirmModal`, accessible focus rings, `prizm-ui-noselect` on chrome only — NEVER on editable/selectable code!).

### 7.3 Account Gate & Free Built-in Web / UX / UI IDE (`IDE Studio` Tab)
1. **Account Required Before Using Developer Tools:**
   - **Signed-out visitors (`!user`):** Can view the bright `/developer-portal` header, showcase overview, and catalog summary cards (names, summaries, categories, `$5–$10` / `Free with Pro` badges — NO IDE workbench, NO paid source code, NO actions). An interactive **"Sign In / Create Free Account Required"** gate panel prompts them to sign in or register via `AuthPromptModal`, and clicking any IDE tab or tool button opens `AuthPromptModal` immediately.
   - **Signed-in accounts (Free, Plus, Pro, Admin, Owner):** Immediately unlock full access to the Built-in IDE Studio and account-scoped Portal features.
2. **Two IDE Modes (Free with Any Prizm Account):**
   - **Web Sandbox (`HTML` / `CSS` / `JS`):** Three interactive file tabs (`index.html`, `styles.css`, `app.js`) pre-loaded with a clean free minimal starter canvas (or any browser-runnable HTML/CSS/JS unlocked item from `#1–#6` & `#14` via `"Load in IDE"`).
   - **Stylesheet Studio (`CSS Tokens` / `SCSS` / `Tailwind v4`):** Live stylesheet authoring surface (`tokens.css`, `tokens.scss`, `tailwind.css`) with one-click token injection (`--prizm-primary`, `--prizm-accent`, surface/ink scale) synchronized directly from the user's Prizm `activeColor` / `activePalette`, plus instant WCAG contrast & color swatch pills alongside the stylesheet!
   - **Unlocked Package Inspector (All 14 Catalog Items, Especially `.ts`/`.tsx`/JSON/CLI Items `#7–#13`):** Clicking `"Inspect / Copy Files"` on any unlocked item opens a multi-file source inspector drawer/modal with syntax-highlighted file tabs (`tokens.ts`, `Component.tsx`, `figma-tokens.config.json`, etc.), per-file one-click **Copy**, and **Download File** actions — without requiring an in-browser TypeScript/React bundler or altering the fixed Web/Stylesheet IDE file schema.
3. **Workspace Tooling (All Free for Signed-In Accounts):**
   - Line-numbered lightweight code editor with clean syntax-color layer & `Tab` key / bracket indentation support (zero multi-MB heavyweight editor bundle).
   - Live Hot-Reload Split Preview (toggleable horizontal/vertical or Preview-only / Code-only) + Responsive Viewport Width switcher (`Auto 100%`, `Desktop 1280px`, `Tablet 768px`, `Mobile 390px`) + Dark/Light preview background checker.
   - Interactive **`Insert Prizm Color`** trigger (opens Prizm's `ColorPickerModal` -> inserts chosen HEX/RGB/OKLCH straight at cursor or CSS root!).
   - Collapsible **Sandboxed Console Drawer** capturing `console.log`, `console.warn`, `console.error`, and runtime exceptions from the preview iframe.
   - **Export Single HTML File** & **Reset Starter** (with `ConfirmModal`).
   - **Automatic Draft Autosave (No Cookie Consent Required):** Every edit automatically persists immediately to a per-user `localStorage` key (`prizm_portal_ide_draft_${user.id}`, explicitly exempted alongside `COOKIE_CONSENT_KEY` inside `cookieConsent.ts` `removeAllGuestKeys()` so declining optional cookies never destroys authored code) AND automatically syncs in the background (1s debounce + flush on template load/reset) to D1 (`PUT /api/portal/draft`, restored via `GET /api/portal/draft` on load) so work survives reloads and transfers across devices seamlessly.
4. **Preview Sandbox Security Boundary:**
   - Rendered strictly via `<iframe sandbox="allow-scripts" referrerPolicy="no-referrer" title="Prizm IDE Live Preview" srcDoc={compiledHtml} />`.
   - **NEVER** include `allow-same-origin` — user-authored scripts execute in an opaque null origin and cannot read cookies, `localStorage`, `fetch('/api/*')` with session credentials, or `window.parent` DOM.
   - Console forwarding injects a tiny inline helper inside `srcDoc` posting `{ source: 'prizm-portal-preview', level, text }` via `window.parent.postMessage(..., '*')`; parent listener verifies `event.source === iframeRef.current?.contentWindow` and stringifies plain text safely (no `innerHTML` / `eval` in parent).

### 7.4 Paid Feature Catalog (`$5–$10` A La Carte OR Free w/ Prizm Pro)
All paid items live exclusively server-side in **`src/worker/portalCatalog.ts`** (with public metadata + safe 6-line illustrative header comment / preview description only — **paid implementation code is never bundled into Vite client JS**). Every price is strictly **$5–$10 (`500–1000` cents USD)**:

#### Category A: IDE Templates (`$5–$9`, One-Click `"Load in IDE"`)
1. `tpl-glass-checkout-ui` (**`$5.00` / `500` cents**): *Pricing & Checkout Component Kit* — Interactive Monthly/Yearly/One-Time billing switcher, accessible focus states, promo badge animations.
2. `tpl-portfolio-showcase` (**`$6.00` / `600` cents**): *Creative UX/UI Portfolio Grid* — Responsive masonry/bento cards, category filter pills, micro-hover reveal & case-study modal.
3. `tpl-saas-landing` (**`$7.00` / `700` cents**): *Prismatic SaaS Landing Page Kit* — Hero mesh header, bento showcase, social proof strip, responsive navbar + mobile drawer.
4. `tpl-design-system-docs` (**`$8.00` / `800` cents**): *Interactive Design System Styleguide* — Live CSS variable explorer, typography ramp, button/badge state matrix, automatic WCAG ratio badges.
5. `tpl-dashboard-shell` (**`$9.00` / `900` cents**): *Modern Analytics Dashboard Shell* — Sticky light/dark rail, KPI sparkline cards, filterable table, toast notifications & custom form controls.

#### Category B: Embeds, Integrations & Plug-ins (`$6–$10`, Drop-in For External Websites)
6. `emb-palette-widget` (**`$6.00` / `600` cents**): *Drop-In `<prizm-palette>` Web Component & Embed Script* — Zero-dependency Shadow DOM HTML/CSS/JS widget displaying brand palettes with one-click HEX/RGB/OKLCH copy (supports `"Load in IDE"` + Copy/Download).
7. `emb-contrast-badge` (**`$7.00` / `700` cents**): *Embeddable WCAG AA/AAA Contrast Checker Widget* — Compact Vanilla JS + React (`.tsx`) package for client design handoffs and docs portals (`Copy & Download` multi-file inspector).
8. `emb-tailwind-sync` (**`$8.00` / `800` cents**): *Prizm-to-Tailwind v4 `@theme` & CSS Token Bridge* — TypeScript/Vite build helper & plugin package generating OKLCH + hex fallback variables cleanly (`Copy & Download` multi-file inspector).
9. `emb-figma-tokens-sync` (**`$9.00` / `900` cents**): *W3C DTCG JSON -> Style Dictionary & Figma Tokens Adapter* — Ready-to-run JSON & transform script converting Prizm bundles into iOS/Android/Web/Figma tokens (`Copy & Download` multi-file inspector).
10. `emb-theme-switcher-plugin` (**`$10.00` / `1000` cents**): *Zero-FOUC Multi-Accent & High-Contrast Theme Engine* — Complete head-inline loader + React hook + CSS token architecture handling dark/light, accent presets, and `data-high-contrast` (`Copy & Download` multi-file inspector).

#### Category C: Code Files & Snippets (`$5–$7`, Modular Production Source Files)
11. `snip-cvd-svg-filters` (**`$5.00` / `500` cents**): *CVD Colorblindness Simulation SVG Matrices & Hook* — Production SVG `feColorMatrix` defs + React filter component for Protanopia, Deuteranopia, Tritanopia, and Achromatopsia (`Copy & Download` multi-file inspector).
12. `snip-oklch-color-engine` (**`$6.00` / `600` cents**): *Zero-Dependency TypeScript Color Math & Contrast Module* — Complete typed `HEX <-> RGB <-> HSL <-> OKLCH`, relative luminance, WCAG ratio, and smart auto-contrast solver (`Copy & Download` multi-file inspector).
13. `snip-custom-form-primitives` (**`$6.00` / `600` cents**): *Accessible CustomSelect & Hollow-Thumb CustomSlider Pack* — Clean ARIA-compliant React + CSS custom select listbox and precision pointer slider primitives (`Copy & Download` multi-file inspector).
14. `snip-mesh-gradient-canvas` (**`$7.00` / `700` cents**): *60fps Interactive Ripple & Chromatic Mesh Canvas Renderer* — DPR-aware vanilla HTML/CSS/Canvas engine with `prefers-reduced-motion` pause fallback (supports `"Load in IDE"` + Copy/Download).

> **Marketplace UX Highlight:** Every locked card displays clear honest pricing (**`$5–$10` one-time** OR **Free with Prizm Pro**), a visual preview thumbnail/live interactive card mockup, file list (`styles.css`, `tokens.ts`, etc.), a **"Buy for $X"** CTA (one-click Stripe Checkout for that item), and a secondary **"Or unlock all 14 with Pro"** button opening `PremiumCheckoutModal`!

---

## 8. Database Schema & Backend API (`src/worker/portal.ts`, `migrations/0004_developer_portal.sql`)

### 8.1 Migration & Auto-Bootstrapped Schema
- **New Migration:** `migrations/0004_developer_portal.sql` (and matching `DDL_STATEMENTS` entry in `src/worker/schema.ts` inside `ensureDeveloperSchema` so production auto-initializes cleanly on first Worker hit!):
  ```sql
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS developer_purchases (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    price_cents INTEGER NOT NULL,
    stripe_session_id TEXT UNIQUE,
    stripe_payment_intent_id TEXT,
    status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'refunded')),
    created_at TEXT NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_developer_purchases_user_item
    ON developer_purchases(user_id, item_id);

  CREATE INDEX IF NOT EXISTS idx_developer_purchases_user_created
    ON developer_purchases(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS developer_ide_drafts (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL DEFAULT 'web' CHECK (mode IN ('web', 'stylesheet')),
    files_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    id TEXT PRIMARY KEY,
    sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    created_at TEXT NOT NULL,
    responded_at TEXT
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_pair
    ON friend_requests(sender_id, recipient_id);

  CREATE INDEX IF NOT EXISTS idx_friend_requests_recipient_status
    ON friend_requests(recipient_id, status, created_at DESC);
  ```
- **Legacy Unilateral `friends` Normalization (`0004_developer_portal.sql` + `ensureDeveloperSchema`):**
  - Keep already-mutual pairs intact (rows `(A, B)` in `friends` where reciprocal `(B, A)` also exists).
  - For any pre-existing unaccepted one-way row `(A, B)` where `(B, A)` does NOT exist: insert `('freq_' || ..., A, B, 'pending', f.created_at, NULL)` into `friend_requests` (`ON CONFLICT(sender_id, recipient_id) DO NOTHING`) and delete the unreciprocated one-way row from `friends` so mutual consent applies cleanly going forward without silently granting unilateral friend access.
- **Admin Custom Badge Columns:** `migrations/0004_developer_portal.sql` appends `ALTER TABLE admin_users ADD COLUMN custom_badge TEXT NOT NULL DEFAULT '';` and `ALTER TABLE admin_users ADD COLUMN custom_badge_label TEXT NOT NULL DEFAULT '';` (run once in sequential D1 migrations & `verify_repo.py`), while `ensureDeveloperSchema` in `src/worker/schema.ts` inspects `PRAGMA table_info(admin_users)` first before running those `ALTER TABLE` statements so auto-bootstrapping remains 100% idempotent.
- **Admin Table Redaction (`src/worker/admin.ts` `redactTableRow`):**
  - If viewing `developer_purchases` in Administrator Tools -> Database Tables: mask `stripe_session_id` / `stripe_payment_intent_id` prefixes cleanly (e.g., `cs_live_...abcd` / `[REDACTED]`) while keeping `id`, `user_id`, `item_id`, `price_cents`, `status`, `created_at` auditable.
- **User Dossier (`GET /api/admin/users/:id`):** Include `purchasedPortalCount` / `purchasedPortalItems` list so admins can verify a user's Portal purchases cleanly.

### 8.2 Entitlement Resolution Helper (`resolvePortalAccess`)
Given `(currentUser, env)`:
- Guest (`!currentUser`): `hasProBypass = false`, `bypassReason = null`, `purchasedIds = new Set()`.
- Signed-in user:
  1. Resolve `tier = resolveEffectiveTier(currentUser, env, nowIso)` + `adminAccess = await getAdminAccessForUser(env.DB, currentUser, nowIso)`.
  2. Check global bypass (aligned with `getTierEntitlements(tier, { adminRole: adminAccess?.role || null })`):
     - `tier === 'owner'` -> `{ hasGlobalUnlock: true, reason: 'owner' }`
     - `adminAccess?.role === 'admin'` -> `{ hasGlobalUnlock: true, reason: 'admin' }`
     - `adminAccess?.role === 'moderator'` -> `{ hasGlobalUnlock: true, reason: 'moderator' }` (via Moderator's Free Pro privilege)
     - `PLAN_CATALOG[tier]?.tierGroup === 'pro'` -> `{ hasGlobalUnlock: true, reason: 'pro' }`
     - Note: `plus_*` has `tierGroup: 'plus'` -> `hasGlobalUnlock = false` (must buy individual `$5–$10` items or upgrade to Pro).
  3. Query `SELECT item_id, created_at, price_cents FROM developer_purchases WHERE user_id = ? AND status = 'paid'`.
  4. Per-item access `unlocked = hasGlobalUnlock || purchasedIds.has(item.id)`; `unlockReason = hasGlobalUnlock ? bypassReason : (purchased ? 'purchased' : null)`.

### 8.3 Worker Endpoints (`src/worker/portal.ts` mounted in `src/worker/router.ts`)
All `/api/portal/*` routes respect `getSiteControls`:
- `GET /api/portal/catalog`:
  - Public (`GET`), works for guests and signed-in users so anyone previewing the Portal landing showcase or clicking **"Developer Tools"** from `PremiumCheckoutModal` can see the catalog overview.
  - Returns `{ ok: true, items: PublicPortalItemMeta[], entitlements: { signedIn, hasGlobalUnlock, globalUnlockReason, purchasedItemIds } }`.
  - **NEVER** returns full paid `files[]` contents here!
- `GET /api/portal/draft` & `PUT /api/portal/draft`:
  - Requires signed-in user (`401 AUTH_REQUIRED` for guests; `PUT` blocked during `siteFrozen` for non-admins and suspended users).
  - `GET /api/portal/draft`: Returns the authenticated user's persisted IDE mode and file map from `developer_ide_drafts` (or `{ ok: true, draft: null }` when none exists yet).
  - `PUT /api/portal/draft`: Validates `{ mode: 'web' | 'stylesheet', files }` (`200 KB` max JSON payload, strictly validating allowed file keys — `'index.html' | 'styles.css' | 'app.js'` for `'web'` and `'tokens.css' | 'tokens.scss' | 'tailwind.css'` for `'stylesheet'`) and upserts `developer_ide_drafts` (`ON CONFLICT(user_id) DO UPDATE`) for automatic non-consent-gated persistence.
- `GET /api/portal/assets/:itemId`:
  - Validates `itemId` exists in `PORTAL_CATALOG` (`404` otherwise).
  - If `!currentUser` -> `401` `{ ok: false, code: 'AUTH_REQUIRED', error: 'Sign in or create a free Prizm account to use Developer Tools and access Portal assets.' }`.
  - Checks `resolvePortalAccess`: if NOT unlocked -> `403` `{ ok: false, code: 'PORTAL_PURCHASE_REQUIRED', error: 'Purchase this item or upgrade to Prizm Pro to unlock its full source files.' }`.
  - If unlocked -> `200` `{ ok: true, itemId, unlockReason, files: [{ path, language, content }], usageNotes }`.
- `POST /api/portal/checkout`:
  - Blocked during `siteFrozen` (unless admin) & suspended users.
  - Requires signed-in user (`401` if guest).
  - Validates `{ itemId }` in `PORTAL_CATALOG` (`400` if unknown).
  - Checks `resolvePortalAccess`: if ALREADY unlocked via Pro/Owner/Admin or prior `developer_purchases` row -> returns `409` `{ ok: false, code: 'ALREADY_UNLOCKED', error: 'You already have full access to this item.' }` so nobody ever gets charged twice!
  - **Live Stripe Mode (`env.STRIPE_SECRET_KEY` set — NO client `sandbox` bypass permitted):**
    - `POST https://api.stripe.com/v1/checkout/sessions` using **Standard Stripe Checkout** (matching existing `/api/billing/checkout` on `acct_1UbRt2PLEC1hgHe1`, no `managed_payments[enabled]`):
      - `mode=payment`
      - `line_items[0][price_data][currency]=usd`
      - `line_items[0][price_data][unit_amount]=String(item.priceCents)` (`500`–`1000`)
      - `line_items[0][price_data][product_data][name]=Prizm Developer Portal — ${item.title}`
      - `line_items[0][price_data][product_data][description]=${item.summary}`
      - `line_items[0][quantity]=1`
      - `success_url=${url.origin}/developer-portal?portal_checkout=success&item=${encodeURIComponent(item.id)}&session_id={CHECKOUT_SESSION_ID}`
      - `cancel_url=${url.origin}/developer-portal?portal_checkout=canceled&item=${encodeURIComponent(item.id)}`
      - `client_reference_id=${currentUser.id}`
      - `metadata[purchaseType]=portal_item`
      - `metadata[itemId]=${item.id}`
      - `metadata[userId]=${currentUser.id}`
      - `payment_intent_data[metadata][purchaseType]=portal_item`, `payment_intent_data[metadata][itemId]=${item.id}`, `payment_intent_data[metadata][userId]=${currentUser.id}`
      - `customer_email=${currentUser.email}` (when present)
    - Returns `{ ok: true, mode: 'stripe_redirect', checkoutUrl: stripeData.url, sessionId: stripeData.id, itemId: item.id }`.
  - **Sandbox / Local Test Mode (`!env.STRIPE_SECRET_KEY` or blank only):**
    - Records idempotent row in `developer_purchases` (`status = 'paid'`, `stripe_session_id = sandbox_portal_${randomHex(12)}`) and returns `{ ok: true, mode: 'sandbox', itemId: item.id }`.
  - **Companion Billing Security & Return Path Update (`/api/billing/checkout` in `src/worker/router.ts:1732`):**
    - Remove `&& body?.sandbox !== true` from `/api/billing/checkout` (`if (env.STRIPE_SECRET_KEY && String(env.STRIPE_SECRET_KEY).trim())`) so neither subscription/lifetime plan checkout nor Portal item checkout can be bypassed with `{ sandbox: true }` when Stripe is configured in production (closing a free-Pro loophole that would otherwise unlock all Developer Portal paid assets). Update `tests/suites/workerApi.test.ts:2010` accordingly to assert `{ sandbox: true }` still requires Stripe when `STRIPE_SECRET_KEY` is set, and test sandbox activation when `STRIPE_SECRET_KEY` is unset.
    - Accept optional validated `returnPath` (`'/' | '/developer-portal'`, default `'/'`) so `PremiumCheckoutModal` triggered from `/developer-portal` sets Stripe `success_url` / `cancel_url` back to `${url.origin}/developer-portal?checkout=...` seamlessly.
- `POST /api/portal/verify-session`:
  - Requires signed-in user (`401`).
  - Retrieves Checkout Session from Stripe (`GET /v1/checkout/sessions/:id`), verifies:
    - `sessionData?.metadata?.userId === currentUser.id` (`403` otherwise)
    - `sessionData?.metadata?.purchaseType === 'portal_item'` (`400` otherwise)
    - `itemId = sessionData?.metadata?.itemId` exists in `PORTAL_CATALOG`
    - `payment_status === 'paid'` (or `status === 'complete' && payment_status !== 'unpaid'`)
  - Inserts idempotently (`INSERT INTO developer_purchases ... ON CONFLICT(user_id, item_id) DO UPDATE SET status = 'paid', stripe_session_id = excluded.stripe_session_id, stripe_payment_intent_id = excluded.stripe_payment_intent_id`), returns `{ ok: true, itemId, unlocked: true }`.
- **Stripe Webhook Integration (`src/worker/router.ts` `/api/billing/webhook`):**
  - Inside `checkout.session.completed` (`lines 1117–1145`): check `session?.metadata?.purchaseType === 'portal_item'` FIRST; when true, idempotently record the `developer_purchases` row (`ON CONFLICT(user_id, item_id) DO UPDATE SET status = 'paid', stripe_session_id = COALESCE(excluded.stripe_session_id, stripe_session_id), stripe_payment_intent_id = COALESCE(excluded.stripe_payment_intent_id, stripe_payment_intent_id)`) for `session.metadata.userId` + `session.metadata.itemId` + `session.amount_total` / catalog `priceCents`, guaranteeing fulfillment even if the user closes the tab before returning from Stripe Hosted Checkout.
  - Inside `charge.refunded`: if `event.data?.object?.payment_intent` matches a `developer_purchases.stripe_payment_intent_id` row, update `status = 'refunded'` cleanly.

---

## 9. Part 7 — Account Switch & Sign-Out Purple Default Reset (`activeColor` & Site Accent)

### 9.1 Root Cause (`PrizmContext.tsx` & `AuthPromptModal.tsx`)
- `AuthPromptModal.tsx:65-81` (`applyBundle`) sets `user`, `savedColors`, `savedPalettes`, and `friends`, but never updates or resets `activeColor`, `activePalette`, or `settings` (`accent: 'purple'`, `customAccentHex: '#8B75C9'`, `theme: 'dark'`).
- `PrizmContext.tsx` `refreshSession()` merges `{ ...prev, ...me.data.user.preferences }` onto the previous account's in-memory `prev` settings and never resets `activeColor` -> `'#8B75C9'` or `settings` -> `DEFAULT_GUEST_STATE.settings` on sign-out (`!me.data?.user`) or when switching between accounts.

### 9.2 Design Solution (`src/context/PrizmContext.tsx`, `src/components/ui/AuthPromptModal.tsx`)
1. Track `activeSessionUserIdRef` (`string | null`) inside `PrizmContext.tsx` and expose `applyAuthSessionBundle(data)` for `AuthPromptModal` so **both** login/register modal submissions and `refreshSession()` share one deterministic workspace hydration path:
   - Whenever switching identity (`activeSessionUserIdRef.current !== nextUserId`, including sign-out `userId -> null`, sign-in `null -> B`, or switching `A -> B`):
     1. First reset in-memory workspace state cleanly to Prizm's purple defaults:
        - `activeColor = '#8B75C9'`
        - `activePalette = [...DEFAULT_GUEST_STATE.activePalette]`
        - `settings = { ...DEFAULT_GUEST_STATE.settings }` (`accent: 'purple'`, `customAccentHex: '#8B75C9'`, `theme: 'dark'`, `highContrast: false`)
     2. Then, if `nextUser` is signed in and has saved `nextUser.preferences` stored on **that** account in D1 (`theme`, `accent`, `highContrast`, `cvd*` from `/api/preferences`):
        - Build `nextSettings = { ...DEFAULT_GUEST_STATE.settings, ...sanitizedPrefs }` (strictly from defaults + the new user's DB preferences — **never** merging from `prev`, so any account that hasn't chosen a custom accent defaults cleanly to `accent: 'purple'`).
        - Keep `activeColor = '#8B75C9'` (`DEFAULT_GUEST_STATE.activeColor`) on sign-out / account switch unless explicitly restored from an incoming preference hex (currently `PUT /api/preferences` does not store `activeColor`, so every account switch cleanly starts active color at `#8B75C9`).
     3. Temporarily suppress the `savePreferences` auto-sync effect during the user transition frame (`hydratingAccountRef`) so Account A's or default workspace values are never accidentally written back onto Account B on login!

---

## 10. Part 8 — Clear Modal Textboxes & Disable Browser Autofill (`AuthPromptModal` & `ProfilePage`)

### 10.1 Root Cause
- `AuthPromptModal.tsx` retains previous form state across closes, reopens, and mode switches (and copies values at lines `178` & `567`), while omitting `autoComplete="off"` / `autoComplete="new-password"` on `<form>` and `<input>` elements.
- `ProfilePage.tsx` (`Verify Email` modal) keeps or pre-populates `verifyModal.email`, retains it on `"Change"` (`line 1006`), and uses `autoComplete="one-time-code"` (`line 1031`) without `autoComplete="off"` on `<form>` / `<input>` fields.

### 10.2 Design Solution
1. **`src/components/ui/AuthPromptModal.tsx`:**
   - Add a `resetAllInputs()` helper clearing `identifier`, `username`, `displayName`, `email`, `password`, `forgotIdentifier`, `resetCode`, `newPassword`, `providerHandle`, `simulatedResetCode`, `resetInfo`, `showPassword`, `showNewPassword`, `error`, and resetting `forgotStep = 'request'` and `providerPending = null`.
   - Call `resetAllInputs()` inside a `useEffect` whenever `authModal.open` becomes `true`, inside `close()`, on `"Forgot password?"`, on `"Back to Sign In"`, and when toggling between `"Sign In"` and `"Create Account"` tabs (removing the cross-mode carry-over at lines `178` and `567`).
   - Add `autoComplete="off"` on every `<form>` and non-password `<input>` (`identifier`, `username`, `displayName`, `email`, `forgotIdentifier`, `resetCode`, `providerHandle`) and `autoComplete="new-password"` on `password` and `newPassword` inputs so browsers do not pre-fill previously entered values.
2. **`src/pages/ProfilePage.tsx` (Email Verification & 6-Digit Code Modal):**
   - `openEmailVerificationModal()` opens strictly with `email: ''`, `verifyInput: ''`, `simulatedCode: ''`, `error: ''`, `step: 'email'`.
   - Closing `verifyModal` clears `verifyInput` (`''`); clicking `"Change"` clears `email` & `verifyInput`; clicking `"Enter code"` clears `verifyInput`.
   - Add `autoComplete="off"` to both verification `<form>`s and both `<input>` fields (replacing `autoComplete="one-time-code"` on the 6-digit code `<input>` with `autoComplete="off"`).

---

## 11. Part 9 — Mutual Friend Requests (`Accept` / `Decline` Workflow)

### 11.1 Workflow & Data Rules (`src/worker/router.ts`, `src/worker/admin.ts`, `src/context/PrizmContext.tsx`, `src/pages/ProfilePage.tsx`, `src/components/Sidebar.tsx`)
1. **Sending a Request (`POST /api/friends` with `{ username }`):**
   - Validates handle (non-empty, not self, exists, not suspended).
   - If already mutually in `friends` -> `409` (`"You are already friends with @..."`).
   - If an outgoing `'pending'` request already exists -> `409` (`"Friend request already sent to @..."`).
   - If the target account ALREADY sent you a pending incoming request -> `409` (`code: 'INCOMING_REQUEST_EXISTS'`, `"@... already sent you a friend request — accept or decline it in Incoming Requests."`).
   - Otherwise upserts a `'pending'` row in `friend_requests (sender_id, recipient_id, status='pending')` and returns `201` `{ ok: true, status: 'pending', requestId, friends, friendRequests }` **without inserting into `friends`**.
2. **Recipient Actions:**
   - **`POST /api/friends/requests/:id/accept`:** Verifies `recipient_id === currentUser.id` (`403` otherwise) and `status === 'pending'` (`409` otherwise). Inside a D1 batch, sets `status = 'accepted', responded_at = nowIso` and inserts **both reciprocal rows** `(sender_id, recipient_id)` and `(recipient_id, sender_id)` into `friends`, returning updated `{ friends, friendRequests }`.
   - **`POST /api/friends/requests/:id/deny` (also supports `/decline`):** Verifies `recipient_id === currentUser.id` and `status === 'pending'`; sets `status = 'declined', responded_at = nowIso` without modifying `friends`.
   - **`DELETE /api/friends/requests/:id`:** Allows `sender_id === currentUser.id` to cancel their own pending outgoing request.
3. **Unfriending & Admin Deletion (`DELETE /api/friends/:id` & `admin.ts`):**
   - `DELETE /api/friends/:id` removes **both** directions `(user_id = me AND friend_id = target) OR (user_id = target AND friend_id = me)` from `friends` and clears any prior `'accepted'` `friend_requests` rows between those two users so future requests can be sent cleanly.
   - `loadUserBundle` (`friends` query) and `GET /api/posts` (`filter === 'friends'`) enforce reciprocal `EXISTS (SELECT 1 FROM friends f2 WHERE f2.user_id = f.friend_id AND f2.friend_id = f.user_id)` as a belt-and-suspenders guard alongside the migration cleanup.
   - `admin.ts` user deletion also deletes `friend_requests WHERE sender_id = ? OR recipient_id = ?`.
4. **Bundle & Frontend UI (`ProfilePage.tsx` & `Sidebar.tsx`):**
   - `loadUserBundle` hydrates `friendRequests: { incoming, outgoing }` with public author profiles (`sanitizePublicAuthor`, showing `<UserIdentityBadges />`!).
   - `ProfilePage.tsx` Friends card updates CTA to **`Send Request`** and renders:
     - **Incoming Requests (`incoming.length`)** with `<Accept>` & `<Decline>` buttons,
     - **Pending Sent (`outgoing.length`)** with `<Cancel>` button,
     - **Friends (`friends.length`)** with `<Remove>` confirm modal.
   - `Sidebar.tsx` shows an accessible count badge on the `Profile` nav item whenever `friendRequests.incoming.length > 0`.

---

## 12. Part 10 — Clearer, Simpler Prizm AI Replies (`src/utils/prizmIntelligence.ts`)

### 12.1 Root Cause
- When a user asks a simple direct question like `"What is #FFFFFF in RGB"` or `"What is White in RGB"` (`src/utils/prizmIntelligence.ts:753-774`):
  1. `answerStudioAssistantMessage` (`line 770`) always outputs **all 6 color spaces** (`HEX · RGB · HSL · HWB · CMYK · OKLCH`) even when the prompt asks for only one format (`"in RGB"`, `"to OKLCH"`, `"in HSL"`).
  2. `line 771` sets `swatches: [targetHex, ...cleanPalette.slice(0, 4)]` (appending 4 unrelated `DEFAULT_STUDIO_PALETTE` colors like `#0B0F19`, `#181F2E`, `#8B75C9`, `#65BFA5`), which in `PrizmAiPage.tsx:893` (`m.swatches.length >= 2`) also surfaces `"Load in Palette Maker ->"` / `"Save Palette"` for a single-color question.
  3. `extractHexes(prompt)` only parses `#HEX` literals, ignoring plain color names (`"White"`, `"Black"`, `"Coral"`, `"Sky Blue"`, etc.).

### 12.2 Design Fix (`src/utils/prizmIntelligence.ts`)
1. **Named + Functional Color Extraction (`extractPromptColors(prompt)`):**
   - Support `#HEX` literals (`#FFF`, `#FFFFFF`), explicit CSS `rgb(...)` / `hsl(...)`, and common/catalog color names (e.g. CSS basic colors like `white` -> `#FFFFFF`, `black` -> `#000000`, `red`, `green`, `blue`, `yellow`, `orange`, `purple`, `pink`, `cyan`, `gray`/`grey`, plus exact case-insensitive matches against `COLOR_CATALOG` when not just a generic UI word like `"background"` / `"dark"` / `"light"` mode).
   - Example: `"What is White in RGB"` resolves target `#FFFFFF` (without requiring `#FFFFFF`).
2. **Requested-Format-Only Conversions:**
   - Parse explicit target spaces mentioned in the prompt (`hex`, `rgb`, `hsl`, `hwb`, `cmyk`, `oklch`).
   - If specific space(s) are requested (and `"all formats"` / `"everything"` is NOT requested): answer directly and concisely in 1 plain line:
     - e.g. **`"#FFFFFF in RGB is rgb(255, 255, 255)."`** (or for two requested spaces, list only those two!).
   - If the user says only `"convert #8B75C9"` with no specific target format or explicitly asks for `"all formats"`: present a clean compact summary of formats cleanly formatted without clutter.
3. **Only Relevant Swatches (Zero Unrelated Colors):**
   - Single-color conversion (`adjustedHex === targetHex`): `swatches: [targetHex]` (1 swatch only — hides unnecessary `"Load in Palette Maker"` / `"Save Palette"` bar on `PrizmAiPage.tsx:893` and shows zero random colors!).
   - Warm/cool shifted conversion (`adjustedHex !== targetHex`): `swatches: [targetHex, adjustedHex]` (only original + shifted color, zero trailing `cleanPalette` padding).
4. **Clearer, Simpler Replies Elsewhere:**
   - **Pigment match (`mode: 'pigment'`):** Direct concise reply naming the matched pigment & hex, returning `[targetHex]` (exact match) or `[targetHex, primaryMatch.hex]` instead of flooding 4 neighbor decimals unless `"alternatives"` / `"similar"` is requested.
   - **Contrast (`mode: 'contrast'`):** Plain English summary focusing on the queried pair/background (e.g., `"Contrast"` + exact ratio + AA/AAA pass/fail + recommended text color), without dumping irrelevant surfaces if the user asked about a specific pair (`white` / `dark` / second hex).
   - **General fallback (`mode: 'assistant'`):** Keep general guidance short, plain-spoken, and limited to `[targetHex]` unless the user asks for harmonies/palettes/moods!

---

## 13. Testing, Repo Invariants & Verification Plan

1. **Structural / Migration Checks (`tests/verify_repo.py`):**
   - Update route count assertion from `20` -> `19` (`src/App.tsx` switch cases).
   - Validate `migrations/0004_developer_portal.sql` on both fresh `0001_init.sql` + `0003` + `0004` AND incremental V1 -> V2 -> V3 -> V4 upgrade paths (covering `developer_purchases`, `developer_ide_drafts`, `friend_requests`, `admin_users.custom_badge` / `custom_badge_label`, and `ensureDeveloperSchema` idempotency!).
   - Verify no banned primitives (`alert`, `confirm`, `prompt`, `<select>`, `<input type="color">`, `<input type="range">`) in any new `.tsx` / `.css` / `.ts` files including Developer Portal, `UserIdentityBadges`, `MaggieRoseBadge`, `ProfilePage`, and `AuthPromptModal`.
   - Add static import isolation check verifying `src/worker/portalCatalog.ts` is NEVER imported by any frontend component/page (`src/pages/**`, `src/components/**`, `src/context/**`).
2. **Backend & Unit Tests (`tests/suites/developerPortal.test.ts` + `tests/suites/workerApi.test.ts` + `tests/suites/siteControlsUi.test.ts`):**
   - Verify `RouteId` / `siteStateHelpers` removes `'theory'` cleanly and maps legacy `'theory'` alias -> `'home'`.
   - Verify **Overview `Total Accounts` (`tierCounts.{free, plus, pro, owner, admin, moderator}`)**, `/api/admin/users`, `/api/admin/overview` `recentUsers`, `/api/admin/users/:id`, `/api/admin/team`, and `/api/feed` announcements return accurate resolved tiers (`Owner` for `@ghostrider279`, `Admin Unlimited` + `isAdmin: true` for `@genai`, `Moderator · Pro` + `adminRole: 'moderator'` for moderators, and `customBadge: 'maggie_rose'` for Owner-assigned custom rose badges).
   - Verify `getTierEntitlements` gives **Owner & Admins Free Unlimited (`Infinity`)**, **Moderators Free Pro (`200` colors, `50` palettes, `3000` credits, `allowProExports: true`, `allowDeveloperPortal: true`, `unlimited: false`)**, and Free/Plus standard limits.
   - Verify **Mutual Friend Requests** lifecycle (update mock D1 + 3 existing tests in `workerApi.test.ts` plus new accept/decline/cancel/duplicate/reverse-request/mutual-unfriend assertions).
   - Verify Free & Plus users receive catalog metadata WITHOUT paid file contents (`GET /api/portal/catalog`) and get `403 PORTAL_PURCHASE_REQUIRED` on `GET /api/portal/assets/:itemId`.
   - Verify unauthenticated guests (`!currentUser`) get `401 AUTH_REQUIRED` on `GET /api/portal/draft`, `PUT /api/portal/draft`, `GET /api/portal/assets/:itemId`, `POST /api/portal/checkout`, and `POST /api/portal/verify-session`.
   - Verify automatic IDE draft persistence (`GET`/`PUT /api/portal/draft` + payload size enforcement) AND `cookieConsent.ts` `declineCookies()` preserving `prizm_portal_ide_draft_*` while still clearing optional guest `prizm_*` keys (`tests/suites/cookieConsent.test.ts`).
   - Verify Pro users (`pro_monthly`, `pro_yearly`, `pro_lifetime`), Owner (`@ghostrider279`), active Admins, and active Moderators unlock `GET /api/portal/assets/:itemId` with `200` and get `409 ALREADY_UNLOCKED` on checkout.
   - Verify Free/Plus one-time purchase ($5–$10 sandbox + Stripe webhook `checkout.session.completed` + duplicate checkout guard) permanently unlocks that specific `itemId` without unlocking unpurchased items.
   - Verify BOTH `POST /api/billing/checkout` AND `POST /api/portal/checkout` reject `sandbox: true` bypass when `STRIPE_SECRET_KEY` is configured (`workerApi.test.ts` updated accordingly).
   - Verify Prizm AI (`tests/suites/prizmIntelligence.test.ts`) answers `"What is #FFFFFF in RGB"` and `"What is White in RGB?"` with concise RGB-only text and a single `[#FFFFFF]` swatch (zero unrelated workspace colors), while retaining warm/cool multi-swatch conversions and existing Pro/WCAG/OKLCH/Delta-E/CVD tests.
   - Verify `npm run build` (`vite build`) output assets contain ZERO paid source strings from `portalCatalog.ts`!
3. **Live Browser Verification (Chrome / `vite preview` / `wrangler dev`):**
   - Verify `/` loads main Prizm studio in Dark Mode with zero Color Theory nav link, renamed `Administrator Tools`, updated Pro feature list `"Unlocks all Developer Tools"` link (`href="/developer-portal" target="_blank"`), Overview `Total Accounts` (`Admin: 1 · Owner: 1 · Free: 0`), fixed `@genai` (`AdminShieldBadge` + `Admin Unlimited`) & `@ghostrider279` (`OwnerGemBadge` + `Owner`), Green Moderator shield (`"Moderator"` tooltip) + Pro access, and Maggie's Pink Rose badge (`"Maggie"` tooltip) when assigned in Team Management.
   - Verify switching accounts / signing out resets `activeColor` (`#8B75C9`) and site accent (`purple`) unless explicitly customized on the incoming account; verify `AuthPromptModal` and Profile Email Verification / 6-digit code modals open cleanly with blank placeholder-only textboxes; verify Friend Request `Send Request` -> `Accept` / `Decline` flow across two accounts.
   - Verify clicking **`Developer Tools`** or sidebar **`Developer Portal`** opens `/developer-portal` cleanly in a new browser tab with Light Mode default (even when signed into a Dark Mode account!), prismatic colors, smooth animations, account-required gate for signed-out guests, working free HTML/CSS/JS + Stylesheet IDE (`iframe sandbox="allow-scripts"`) with automatic cookie-independent draft autosave for signed-in accounts, and paid/Pro gating!
