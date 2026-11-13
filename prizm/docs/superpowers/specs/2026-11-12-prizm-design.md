> [!NOTE]
> **V2 Specification Update:** This original V1 design document is extended and superseded in relevant sections by [Prizm V2 Design Document](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/docs/superpowers/specs/2026-11-13-prizm-v2-design.md), which specifies the 19-route architecture, subscription tiers (`free`, `premium_monthly`, `premium_lifetime`, `owner`), in-app sandbox vault, Color of the Day, Image Eyedropper, and cookie consent system.

# Prizm — Complete Application Design Document

**Date:** 2026-11-12
**Target Workspace:** `C:\Users\Ghost\.gemini\antigravity\scratch\prizm`
**Status:** Approved & In Progress (Cloudflare Workers + D1 + React JS + Vite 6 + Tailwind CSS v4)

---

## 1. Intent & Why

Prizm is a unified, interactive color exploration, education, accessibility, and palette-engineering studio. Instead of treating color tools as isolated single-purpose calculators, Prizm connects every step of working with color: picking or entering a color, understanding its mathematical representation across seven color spaces, adjusting it precisely, checking contrast and colorblindness accessibility, exploring harmonies and perceptual neighbors, mixing colors, synthesizing palettes (with zero external API keys), previewing palettes in realistic UI layouts, generating production CSS and PNG gradients, and saving work to a real local user account.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Unified Application Shell:** Persistent left sidebar navigation on desktop, responsive slide-over drawer on smaller viewports, shared CSS custom property theme system (Dark default + Light mode + 5 selectable accent presets), and consistent custom interactive primitives.
- **Exact Color Mathematics:** Real algorithmic conversions (`HEX <-> RGB <-> HSL <-> HSV <-> HWB <-> CMYK approx <-> OKLCH`), Machado–Oliveira–Fernandes linear sRGB colorblindness matrices (`Normal`, `Deuteranopia`, `Protanopia`, `Tritanopia`, `Achromatopsia`), WCAG 2.1 relative luminance and `1:1`–`21:1` contrast ratios, angular harmony wheel geometry, and OKLab perceptual similarity distance (`560+` unique named color catalog).
- **Zero External API Keys / Zero Paid SaaS Dependencies (for core app):** No `@google/genai`, no Gemini API key, and no external SaaS API keys required for Prizm AI or core workflows. Prizm AI runs via a deterministic semantic + perceptual color-intelligence engine (server-backed if a backend option is chosen, or identical client-side engine in static mode). *(Note: if a third-party hosted database/BaaS is selected later for multi-user sync, only that host's workspace/database connection would apply.)*
- **Guest-Usable Tools, Account-Scoped Persistence, Authentic Empty Start:**
  - Every exploration, math, theory, catalog, contrast, gradient, design preview, CSS generator, and Prizm AI tool works **immediately without signing in**.
  - **Saving** colors/palettes and all **Profile** features (bio, avatar, posts, friends) require creating/signing into a local account beforehand. Saved colors and saved palettes are scoped per account; no pre-seeded fake users, fake friends, or dummy posts exist out of the box.
- **Custom UI Discipline:** Zero native `alert()`, `confirm()`, `prompt()`, native `<select>`, native `<input type="color">`, or unstyled `<input type="range">` controls. All dialogs, pickers, sliders, dropdowns, and toast notifications are custom Prizm components with keyboard support and ARIA semantics.
- **Exact Visual Fidelity to Homepage References:** Self-contained specification in Section 4.3 capturing the exact plum-to-slate-to-teal perspective ripple hero banner, spectrum gradient headline, pill CTAs, `COLOR SYSTEMS` strip, and 8 feature cards with icon-matched hover highlights.

### Non-Goals
- No real SMS/email OTP delivery or third-party OAuth token exchange (verification steps remain simulated locally). Cross-user/cross-device persistence (shared Community Feed posts, accounts, friends, likes, saves across different devices) depends on the final backend/database choice in Section 3; pure static `localStorage` mode only persists per browser/device.
- No pre-populated fake community users, fake followers, or dummy showcase posts.

### Anti-Goals
- Generic SaaS template styling or pure `#000000` background.
- Disconnected pages that lose `activeColor` on navigation or silently overwrite an active `Palette Maker` palette when tweaking Explorer sliders.
- Broken IDs, silent no-op buttons, hardcoded lookup conversions instead of math, or CSS `filter` hacks for colorblindness simulation.

---

## 3. Architectural Approach, Host Constraints & Stack Decision Record

> **Approved Stack Decision:** Full-stack **React 19 (JavaScript) + Vite 6 + Tailwind CSS v4 + Cloudflare Workers + Cloudflare D1** (`@cloudflare/vite-plugin`), deployed remotely via **GitHub + Cloudflare Workers Builds** with zero credit-card-gated R2 buckets and zero external AI API keys.

### 3.1 Finalized Production Architecture

- **Frontend (`React 19 + JavaScript + Vite 6 + Tailwind CSS v4`):** Modular React SPA (`.jsx`/`.js`) using semantic CSS variables for Dark/Light theme and Accent presets, bundled by Vite and served through Cloudflare Workers Static Assets (`assets.not_found_handling: "single-page-application"`).
- **Backend (`Cloudflare Workers`, `src/worker/index.js` + `src/worker/router.js`):** Edge fetch handler routed via `run_worker_first: ["/api/*"]`, implementing:
  - Session-authenticated REST endpoints (`/api/auth/*`, `/api/profile`, `/api/friends`, `/api/saved/*`, `/api/posts/*`) using Web Crypto `PBKDF2` password hashing and `HMAC-SHA256` signed HTTP-only cookies.
  - Zero-API-key **Prizm AI** endpoints (`/api/ai-colors`, `/api/chat`) sharing pure perceptual/semantic color intelligence with offline client fallback.
- **Database (`Cloudflare D1`, binding `DB`, `migrations/0001_init.sql`):** Relational SQLite schema (`users`, `sessions`, `saved_colors`, `saved_palettes`, `friends`, `posts`, `post_likes`, `post_saves`), initialized **completely empty** (`0` fake users/followers/posts).
- **Avatar Media Storage (Card-Free D1 Approach):** Uploaded profile images are resized & compressed client-side (`256×256` WebP/JPEG via `<canvas>`) and prompt-generated SVG avatars store cleanly as text/data URIs in `users.avatar_data_url` inside D1—avoiding Cloudflare R2 so the entire app stays on Cloudflare's credit-card-free Workers + D1 free plan.

### 3.2 Host OS & Build Verification Constraints (Windows PC)

1. **System Administrator Blocks UAC / Privileged Installers:** `winget install --id OpenJS.NodeJS.LTS` failed (`exit code 1602`); `node`, `npm`, `npx`, and `git` are not installed locally.
2. **Windows Smart App Control Blocks Unsigned Local Binaries (`os error 4551`):** `.venv\Scripts\python.exe` created by `uv sync` was blocked by Windows Security and deleted (`#1` policy: never create `.venv` or download/run unsigned third-party native executables locally).
3. **Cloudflare Remote Build Workflow + Local Verification Plan:**
   - **Production Compilation (`Vite + React + Tailwind + Wrangler`):** Executed remotely inside **Cloudflare Workers Builds** when pushing to GitHub/GitLab (`npm run build` / `npx wrangler deploy`).
   - **Local Verification Without Node.js:**
     - All `migrations/0001_init.sql` tables & SQL queries verified against real SQLite (`sqlite3` via signed CPython 3.12.14 `--no-project`).
     - All pure JavaScript modules (`colorMath.js`, `colorCatalog.js`, `keyboardShortcuts.js`, `rippleMath.js`, `prizmIntelligence.js`, `avatarGenerator.js`, `worker/router.js` + `worker/auth.js`) executed via headless Chrome V8 (`<script type="module">`) using `Web Crypto` and an in-memory/SQLite D1 adapter.
     - Static repository & JSX import/export integrity verifier checking every ES module path, symbol export, JSON schema, and JSX syntax balance across desktop/mobile stylesheets before deployment.
     - *(Transparent limitation: Live Vite compilation and rendered React UI preview in a browser will run once pushed to GitHub + Cloudflare Workers Builds, since `node`/`vite` are absent on this host.)*

---

## 4. Visual System, Layout & Homepage Visual Spec

### 4.1 Theme Tokens (`src/index.css`)
- **Dark Theme (default, `html.dark`):**
  - `--background: #0B0F19`
  - `--surface: #121826`
  - `--panel: #181F2E`
  - `--border: #283244`
  - `--text: #E5E7EB`
  - `--text-secondary: #94A3B8`
- **Light Theme (`html:not(.dark)`):**
  - `--background: #F4F6FA`
  - `--surface: #FFFFFF`
  - `--panel: #EBEEF5`
  - `--border: #D5DCE8`
  - `--text: #0F172A`
  - `--text-secondary: #475569`
- **Status & Accent Tokens:**
  - `--success: #22C55E`, `--warning: #F59E0B`, `--danger: #EF4444`
  - Default `--accent: #E0AF68` (warm gold); Settings lets users switch between the 5 preset accents: `purple` (`#8B75C9`), `coral` (`#E58B72`), `green` (`#65BFA5`), `blue` (`#75A9D6`), and `gold` (`#D6A85F`), updating active nav states, buttons, slider fills, focus rings, and selection highlights globally.

### 4.2 Navigation Structure (`src/components/Sidebar.tsx`)
Persistent left sidebar (`248px` on desktop, responsive slide-over drawer on mobile `<1024px`) with custom `PrizmLogo` (multi-faceted SVG prism using React `useId()` so multiple logo instances never collide on `<linearGradient>` IDs):
- **Workspace:** `Home`, `Color Explorer`, `Color Harmony`, `Color Pairing`
- **Learn:** `Color Theory`, `Color Catalog`
- **Tools:** `Quick Create`, `Palette Maker`, `Gradient Generator`, `Contrast Checker`, `Design Preview`, `CSS Generator`
- **Personal & AI:** `Community Feed`, `Saved Palettes`, `Prizm AI`, `Profile`, `Settings`
- **Footer Pill:** `Active Color` live swatch + uppercase HEX code (opens `ColorPickerModal`) and signed-in user status badge (or quick Sign In trigger).

### 4.3 Homepage Exact Visual Specification (`HomePage.tsx` & `RippleBannerCanvas.tsx`)
- **No Mini-Color-Explorer Embed:** The homepage consists solely of the top hero ripple banner and the 8-card feature launchpad grid below it.
- **Top Hero Banner (`min-height: 460px`, rounded container):**
  - **Dark-mode atmospheric backdrop (from user screenshot):** Rich deep plum/burgundy left (`#3F2334` → `#2A1C2D`) blending through midnight slate (`#131A29`) to deep ocean teal right (`#1A3B42` → `#224040`).
  - **Light-mode atmospheric backdrop *(Our Call)*:** Theme-adaptive soft prismatic mist gradient (`#EDE9F8` → `#F4F7FB` → `#E3F2F0`) with dark `#0F172A` headline typography and crisp muted slate-violet ripple lines (`rgba(71, 85, 105, 0.20)`) so Light/Dark theme switching updates the banner cleanly per Section 51.
  - **Live Perspective Ripple Canvas (`RippleBannerCanvas`):** `<canvas>` layer drawing evenly expanding, perspective-foreshortened elliptical ripple rings radiating outward from a soft horizon glow slightly above vertical center (`yRatio ~ 0.42`, horizontal-to-vertical ellipse compression ~`3.2:1`), fading smoothly at the edges, responding subtly to cursor hover drift and click-triggered ripple pulses, and freezing gently when `prefers-reduced-motion: reduce` is enabled.
  - **Hero Copy & Controls (centered stack):**
    1. Top pill badge: `✨ INTERACTIVE COLOR WORKSPACE` (uppercase tracked label inside a translucent glass pill with gold sparkle icon).
    2. Two-line bold display headline: Line 1 `Every color,` in primary text (`#F8FAFC` dark / `#0F172A` light); Line 2 `fully unfolded` (bottom 2 words) in a horizontal 5-stop optical spectrum gradient (`#9B82DB` → `#75A9D6` → `#65BFA5` → `#E0AF68` → `#E58B72` in dark mode; deeper high-contrast equivalents in light mode) followed immediately by a plain text period `.`.
    3. Subtitle: `Prizm turns a single color into every value, relationship and contrast check you need — HEX, RGB, HSL, HWB, CMYK and OKLCH, explored, explained and adjusted.`
    4. Two centered `rounded-full` CTA buttons: `Open the Explorer →` (warm gold `#E0AF68` primary pill with `#0B0F19` text) and `Generate a palette` (translucent surface pill with subtle border).
    5. Bottom `COLOR SYSTEMS` strip inside the banner above a subtle divider line: `COLOR SYSTEMS` label left; 6 color-coded dot items right (`HEX notation` `#8B75C9`, `RGB additive light` `#75A9D6`, `HSL intuitive control` `#65BFA5`, `HWB whiteness` `#E0AF68`, `CMYK print ink` `#5CA7C9`, `OKLCH perceptual` `#E58B72`).
- **8 Feature Cards Grid (`4×2` desktop, `2×4` tablet, `1×8` mobile):**
  1. `Color Explorer` — Purple (`#8B75C9`), eyedropper icon — *"One color, every value. Adjust in HSL, RGB or HWB and read the math behind it."*
  2. `Color Harmony` — Blue (`#75A9D6`), palette icon — *"Complementary, analogous, triadic and more — generated from the color wheel."*
  3. `Color Pairing` — Green (`#65BFA5`), layers icon — *"Compare two colors for contrast, harmony relationship and colorblind safety."*
  4. `Color Theory` — Gold (`#D6A85F`), book icon — *"How RGB, HEX and HSL really work, with the arithmetic shown step by step."*
  5. `Quick Create` — Coral (`#E58B72`), sparkles icon — *"Pick a color and a harmony, get a five-color palette you can flip and save."*
  6. `Contrast Checker` — Purple (`#8B75C9`), contrast icon — *"Test any foreground against any background and see the WCAG verdict live."*
  7. `Design Preview` — Blue (`#75A9D6`), monitor icon — *"Apply a palette to a real interface and judge it in context, not in isolation."*
  8. `CSS Generator` — Green (`#65BFA5`), code `</>` icon — *"Turn a palette into clean custom properties and copy them straight out."*
  - **Icon-Matched Hover Highlight:** Each card stores its own `accentColor`. On hover/focus-visible, the card border transitions to that card's `accentColor`, applies a soft `~7%` opacity radial/border glow in that same `accentColor`, and illuminates the card's `OPEN →` footer text in that exact `accentColor`.

---

## 5. Shared State, Sync Rules & Account-Scoped Storage (`src/context/PrizmContext.tsx`)

### 5.1 State Synchronization & Cardinality *(Our Calls)*
- **`activeColor` & `activePalette` Decoupling:** Adjusting `activeColor` (via Explorer sliders, `Quick Colors`, or global shortcuts `R`, `[`/`]`, `-`/`=`) updates Explorer's live conversions, harmonies, tints/shades, and CVD preview **without** silently overwriting `activePalette` in `Palette Maker`.
- **Explicit Palette Sync:** `activePalette` holds **2 to 5 hex colors** (default 5 colors) and updates on explicit user actions: editing in `Palette Maker`, clicking `Apply to Active Palette` in Explorer Harmonies, applying a palette from `Quick Create` or `Prizm AI`, or opening a saved palette into `Palette Maker` / `Design Preview` / `CSS Generator`.
- **Loading from `Saved Palettes` into Explorer:** Sets `activeColor` to the palette's primary (or clicked) swatch and optionally applies the palette to `activePalette`.
- **Semantic Role Mapping (`Design Preview` & `Palette Maker` Visualizer):** Maps any `2–5` color palette onto UI roles (`Background`, `Surface`, `Primary`, `Accent`, `Text`) via deterministic luminance/contrast ranking (deriving missing slots safely if `<5` colors), with one-click manual role swapping/reordering.

### 5.2 Account Gate & Local Storage Layout *(User Decisions + Our Calls)*
- **Global (No Sign-In Required):** `activeColor`, `activePalette`, and `settings` (`theme`, `accent`) persist under `prizm_v1_guest_state` so every workspace tool works immediately on first load.
- **Account-Required Saving & Social Data:**
  - `prizm_v1_accounts`: map/array of local `UserAccount` records (`id`, `username`, `displayName`, `email`, `phone`, `passwordHash` via Web Crypto SHA-256 + per-user salt, `authProvider`, `verifiedEmail`, `verifiedPhone`, `bio`, `avatarDataUrl`, `socials`, `friends: string[]`, `createdAt`) — **initialized completely empty (`[]`)**.
  - `prizm_v1_session`: current signed-in `userId | null`.
  - `prizm_v1_posts`: array of community feed posts (`id`, `authorId`, `kind: 'palette' | 'color' | 'note'`, `title`, `caption`, `colors: string[]`, `tags: string[]`, `likedBy: string[]`, `savedBy: string[]`, `createdAt`) — **initialized completely empty (`[]`)**.
  - `prizm_v1_user_data_<userId>`: per-account `savedColors` and `savedPalettes` — **initialized completely empty for every new account**.
  - **Auth Gate Behavior *(Our Call)*:** All `Save Color`, `Save Harmony Palette`, `Save Palette`, `Like`, `Save Post`, and `Create Post` buttons remain visible across pages; if clicked while signed out, Prizm opens a custom `AuthPromptModal` explaining that saving, liking, or posting requires a local account and offering direct buttons to Sign In / Create Account inline or jump to `Profile` without losing the active color or palette. Viewing the `Community Feed` and opening shared colors/palettes in Explorer, Palette Maker, or Design Preview works freely while signed out.
  - **Friend Lookup Behavior *(Our Call)*:** Adding a friend by `@username` checks real accounts in `prizm_v1_accounts`; if no matching real account exists on the device, shows clear custom inline validation (`No account "@handle" exists yet — create another local account or double-check the username`) rather than creating dummy profiles.
  - **Simulated Verification & Local Providers *(Our Call)*:** Triggering Email or SMS verification opens a custom Prizm verification modal showing a generated 6-digit code in an on-screen `"Simulated Local Inbox / SMS Preview"` card so verification works offline with zero external email/SMS APIs. Local `Google / Apple / Microsoft (Local Account)` sign-in buttons create or open a real user-named local account (no fake pre-seeded profiles).

---

## 6. Core Modules, Custom UI Primitives & Pages

### 6.1 Pure Domain Engines (`src/utils/`, `src/data/`)
1. **`src/utils/colorMath.ts`**: Full `HEX <-> RGB <-> HSL <-> HSV <-> HWB <-> CMYK <-> OKLCH` conversions, `oklabDistance`, `relativeLuminance`, `contrastRatio` (`1:1`–`21:1`), `wcagLevel`, `recommendedTextColor`, Machado–Oliveira–Fernandes linear sRGB CVD matrices (`normal`, `deuteranopia`, `protanopia`, `tritanopia`, `achromatopsia`), `generateHarmony` (6 modes), `generateQuickCreatePalette` (5 colors), `generateTintsAndShades`, `findSimilarColors`, `mixColorsWeighted` (linear RGB weighted mixing), `buildGradientCss`, gradient geometry helpers, and rule-based `describeColor`.
2. **`src/data/colorCatalog.ts`**: `560+` unique HEX-deduplicated named colors with family, description, brief history/context, psychology/meaning, and design applications.
3. **`src/utils/keyboardShortcuts.ts`**: Full `KEYBOARD_SHORTCUTS` registry + `isEditableTarget` + `resolveKeyboardShortcut` (`1–9` nav, `,` Settings, `?` Keyboard Controls, `C` copy HEX, `S` save color, `P` picker, `M` mixer, `R` random color, `T` Dark/Light theme, `[`/`]` hue ±5°, `-`/`=` lightness ±4%, `Esc` close modal/menu, `←`/`→` slider fine step).
4. **`src/utils/rippleMath.ts`**: `computePerspectiveRippleRings` generating bounded elliptical ring geometry, perspective compression, and radial alpha falloff.
5. **`src/utils/gradientExport.ts`**: `1600×900` canvas renderer matching CSS linear/radial geometry and triggering `prizm-gradient.png` download.
6. **`src/utils/prizmIntelligence.ts`** (zero-API-key local intelligence engine shared by `server.ts` `/api/ai-colors` & `/api/chat` and client fallback):
   - **Base-Color Suggestions:** Complementary, Analogous, and Triadic palettes with perceptual balance and WCAG contrast guidance.
   - **Mood & Theme Synthesizer:** Tokenizes mood/era/theme prompts (`Calm`, `Energetic`, `Retro`, `Botanical`, `Editorial Luxury`, `Nordic Mist`, or arbitrary user text) into hue anchors, chroma/lightness curves, and semantic 5-color palettes with usage descriptions.
   - **Context-Aware Studio Assistant:** Multi-turn conversational responder inspecting `activeColor`, `activePalette`, and prior turns to compute exact WCAG ratios, recommend accessible pairings, generate 3-step CSS gradients, convert color spaces, and explain color theory math.
7. **`src/utils/avatarGenerator.ts`**: Prompt-seeded deterministic SVG geometric/prismatic avatar generator using active/prompt-derived palette colors (plus `FileReader` image upload support on `ProfilePage`).

### 6.2 Custom UI Primitives (`src/components/ui/`)
- `PrizmLogo.tsx`, `CustomSlider.tsx`, `CustomSelect.tsx`, `ToastContainer.tsx`, `ConfirmModal.tsx`, `AuthPromptModal.tsx`
- `ColorPickerModal.tsx`: 2D Saturation/Value picker pad, Hue rainbow slider, live preview, validated `#RRGGBB` input, unified single-container `rgb(R, G, B)` input control (all three channels inside one cohesive outer border), Apply / Cancel / Close.
- `ColorMixerModal.tsx`: Full-screen Color Mixer (`Left`: 10 Quick Colors + Custom Color picker + active colors with live percentage `CustomSlider`s & remove; `Right`: large result swatch, copyable HEX/RGB/HSL, live blend gradient strip).
- `RippleBannerCanvas.tsx`: Responsive high-DPI `<canvas>` ripple backdrop.

### 6.3 Pages (`src/pages/`)
1. `HomePage.tsx`: Top ripple hero banner + 8 feature cards with icon-matched hover highlights.
2. `ColorExplorerPage.tsx`: Main clickable swatch, 6 copyable format cards, tabbed `HSL`/`RGB`/`HWB` sliders, 6 Harmony modes + Save Harmony Palette, Tints & Shades + OKLab Similar Colors, Machado–Oliveira–Fernandes Colorblindness Simulation, Accessibility Analysis, 7 Technical Conversions, Explorer Sidebar (`Current Color Summary`, `Color Information`, 10 `Quick Colors`, `Blend in Color Mixer`).
3. `ColorHarmonyPage.tsx`: Interactive SVG color wheel, 6 harmony modes, Advanced Input Generator (`HEX`/`RGB`/`HSL`), copy/apply/save actions.
4. `ColorPairingPage.tsx`: Multi-color pairing evaluator (harmony angle, OKLab perceptual distance, pairwise WCAG contrast, CVD distinguishability).
5. `ColorTheoryPage.tsx`: Interactive education on RGB (`0–255`, `2^8=256`, `256^3=16,777,216`, `rgb(255,0,0)`, `rgb(0,255,0)`, `rgb(0,0,255)`, `rgb(255,0,255)`, gamut limits) + **"Launch RGB in Color Mixer"** preloading `#FF0000`, `#00FF00`, `#0000FF`; HEX (`0–9`, `A–F`, `#FF00FF`, `#16A8D9` = `rgb(22, 168, 217)`); HSL vs OKLCH; CMYK subtractive printing; RGB vs RYB; wheel math; WCAG math.
6. `ColorCatalogPage.tsx`: Searchable/filterable `560+` named colors with rule-based descriptions, history, psychology, applications, white/black WCAG contrast, and live CVD simulation.
7. `QuickCreatePage.tsx`: Starting color + harmony mode generating 5 swatches with smooth vertical 3D flip animation revealing `Copy HEX` and `Save Color`, plus Save Palette and Advanced Mode (`HEX`/`RGB`/`HSL`).
8. `PaletteMakerPage.tsx`: Up to 5 editable/reorderable swatches, Design Visualizer mini-webpage preview, Palette Grader (`1:1`–`21:1` readability & CVD safety), Save Palette.
9. `GradientGeneratorPage.tsx`: Linear & Radial (`circle`/`ellipse`, center X/Y), angle controls, 2–8 color stops with picker & offset sliders, reverse/distribute, **Presets Panel** (`Sunset`, `Ocean`, `Forest`, `Prism Refraction`, `Aurora Halo`, `Twilight Rose`, `Citrus Glow`, `Midnight Slate`), live preview, CSS export, and **Export to PNG** (`1600×900`).
10. `ContrastCheckerPage.tsx`: Foreground/background custom pickers, swap, `1:1`–`21:1` gauge, AA/AAA normal & large verdicts, live UI text specimens, auto-adjust contrast helper.
11. `DesignPreviewPage.tsx`: Full realistic UI mockup driven by active/saved palette with role assignment & swapping.
12. `CssGeneratorPage.tsx`: `:root` CSS custom properties (semantic or numbered), SCSS, Tailwind snippet, copy & `.css` download.
13. `FeedPage.tsx`: Empty-start Community Feed where guests and signed-in users can view and filter shared palettes, custom colors, and posts (`All`, `Palettes`, `Colors`, `Friends`, search by title/tag/author/@handle), inspect swatches, and load any post into Color Explorer, Palette Maker, or Design Preview; signed-in users can publish new posts (attaching active color, custom color via `ColorPickerModal`, active/saved palette, or up to 5 custom swatches), Like/Unlike posts, Save posted colors/palettes to their account, and delete their own posts via `ConfirmModal` (clicking Post/Like/Save while signed out triggers `AuthPromptModal`).
14. `SavedPalettesPage.tsx`: Account-scoped Saved Colors & Saved Palettes (open in Explorer/Palette Maker/Design Preview/CSS Generator, rename, create new palette, copy HEX, export `.css` & `.txt`, delete via `ConfirmModal`, or share directly to the Community Feed).
15. `PrizmAiPage.tsx`: Zero-API-key AI Color Suggestions (`Complementary`, `Analogous`, `Triadic`), Mood & Theme Palette Synthesizer (`Calm`, `Energetic`, `Retro`, `Botanical`, `Editorial Luxury`, `Nordic Mist`, or custom prompt), and Context-Aware Studio Assistant with multi-turn memory.
16. `ProfilePage.tsx`: Empty-start local account Sign Up / Sign In (Username/Email/Phone + simulated 6-digit email/SMS verification modal + local provider shortcuts), editable bio & social links (`Instagram`, `Dribbble`, `Twitter/X`, `Website`), friend connections by real local `@username`, user's own showcase posts tab (linked with Community Feed), and avatar upload or prompt-driven SVG generator.
17. `SettingsPage.tsx`: Dark/Light mode, 5 Accent Presets (`Purple`, `Coral`, `Green`, `Blue`, `Gold`), Clear Saved Colors / Clear Saved Palettes / Reset Settings (guarded by `ConfirmModal`), and complete **Keyboard Controls** directory.

---

## 7. What Is Left to the Builder

- Exact spacing/Tailwind layout classes, SVG illustrations, and helper module breakdown inside components while upholding every design token, behavior, and custom-component rule above.
- Exact `560+` unique color records in `src/data/colorCatalog.ts`.
