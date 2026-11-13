# Prizm Implementation Plan (Finalized Cloudflare Workers + D1 + React JS Stack)

> **APPROVED ARCHITECTURE:** Full-stack **React 19 (JavaScript) + Vite 6 + Tailwind CSS v4 + Cloudflare Workers + Cloudflare D1**, integrated via `@cloudflare/vite-plugin` and deployed remotely via **GitHub + Cloudflare Workers Builds** (card-free D1 storage for resized `256×256` + AI SVG avatars; zero external API keys).

**Goal:** Build the complete 77-section Prizm platform from scratch in `C:\Users\Ghost\.gemini\antigravity\scratch\prizm`, ensuring every tool works immediately signed out, saving/social/profile actions authenticate cleanly via D1 + Web Crypto HTTP-only sessions, accounts/feed start completely empty, and pure logic + SQLite D1 schema + Worker routing pass rigorous local verification without requiring local Node.js installation.

**Spec & Reference Docs:**
- [README.md](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/docs/superpowers/specs/README.md) (77 sections)
- [2026-11-12-prizm-design.md](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/docs/superpowers/specs/2026-11-12-prizm-design.md)

## Global Constraints

- Zero API keys (`@google/genai`, OpenAI, paid SMS/email APIs, Firebase) and zero Cloudflare R2 credit-card dependency.
- Dark theme defaults verbatim (`#0B0F19`, `#121826`, `#181F2E`, `#283244`, `#E5E7EB`, `#94A3B8`, `#22C55E`, `#F59E0B`, `#EF4444`, `#E0AF68`, `#8B75C9`, `#E58B72`, `#65BFA5`, `#75A9D6`, `#D6A85F`) + Light mode + 5 selectable accent presets.
- Zero native dialogs/controls (`alert()`, `confirm()`, `prompt()`, native `<select>`, `<input type="color">`, unstyled `<input type="range">`).
- All color tools work signed out (`localStorage` guest workspace preferences); Saving colors/palettes, Liking/Saving/Publishing/Deleting Feed posts, Profile editing, and `@username` Friends require an account created beforehand.
- Empty initial state (`0` accounts, `0` friends, `0` feed posts, `0` saved items).
- Host safety: never create `.venv` or run unsigned local installers/packages on this Windows machine. Local verification runs via signed CPython 3.12 stdlib (`sqlite3`, static ES-module & JSX AST/export checker) + headless Chrome V8 (`Web Crypto` + `ES modules`).

---

## File Structure

- `package.json`, `vite.config.js`, `wrangler.jsonc`, `.gitignore`, `index.html`, `src/index.css`, `AGENTS.md`, `DEPLOY.md`
- `migrations/0001_init.sql` — Cloudflare D1 relational schema (`users`, `sessions`, `saved_colors`, `saved_palettes`, `friends`, `posts`, `post_likes`, `post_saves`).
- `src/utils/colorMath.js` — Exact conversions (`HEX`, `RGB`, `HSL`, `HSV`, `HWB`, `CMYK`, `OKLCH`, `OKLab`), WCAG 2.1 contrast, Machado–Oliveira–Fernandes CVD matrices, harmonies, Quick Create, tints/shades, weighted linear sRGB mixing, gradient geometry/CSS, rule-based descriptors, role assignment, Palette Grader.
- `src/data/colorCatalog.js` — `560+` HEX-deduplicated named colors + search & OKLab perceptual similarity.
- `src/utils/keyboardShortcuts.js` — Shortcut registry (`1–9`, `,`, `?`, `C`, `S`, `P`, `M`, `R`, `T`, `[`/`]`, `-`/`=`, `Esc`), input suppression guard, key resolver.
- `src/utils/rippleMath.js` — Perspective elliptical ripple ring calculator.
- `src/utils/prizmIntelligence.js` — Zero-API-key harmony suggestions, mood/theme synthesizer, and multi-turn studio assistant engine (shared cleanly between Cloudflare Worker and client fallback).
- `src/utils/exportHelpers.js`, `src/utils/gradientExport.js`, `src/utils/avatarGenerator.js` — `.css`/`.txt` exporters, `1600×900` PNG gradient renderer, prompt-seeded procedural SVG avatar generator, and client-side `256×256` WebP/JPEG `<canvas>` avatar compressor (under ~50 KB for D1 storage).
- `src/worker/auth.js`, `src/worker/router.js`, `src/worker/index.js` — Cloudflare Worker Edge API (`/api/health`, `/api/auth/*`, `/api/profile`, `/api/friends`, `/api/saved/*`, `/api/posts/*`, `/api/ai-colors`, `/api/chat`) + static `env.ASSETS` fallback.
- `src/utils/apiClient.js`, `src/context/PrizmContext.jsx` — Dual-mode API + guest state manager syncing D1 sessions when signed in and keeping guest tools running offline/without login.
- `src/components/ui/*`, `src/components/Sidebar.jsx` — Custom primitives (`PrizmLogo.jsx`, `CustomSlider.jsx`, `CustomSelect.jsx`, `ToastContainer.jsx`, `ConfirmModal.jsx`, `AuthPromptModal.jsx`, `ColorPickerModal.jsx`, `ColorMixerModal.jsx`, `RippleBannerCanvas.jsx`, `KeyboardShortcutsModal.jsx`).
- `src/pages/*` — All 17 interactive pages (`HomePage.jsx`, `ColorExplorerPage.jsx`, `ColorHarmonyPage.jsx`, `ColorPairingPage.jsx`, `ColorTheoryPage.jsx`, `ColorCatalogPage.jsx`, `QuickCreatePage.jsx`, `PaletteMakerPage.jsx`, `GradientGeneratorPage.jsx`, `ContrastCheckerPage.jsx`, `DesignPreviewPage.jsx`, `CssGeneratorPage.jsx`, `FeedPage.jsx`, `SavedPalettesPage.jsx`, `PrizmAiPage.jsx`, `ProfilePage.jsx`, `SettingsPage.jsx`).
- `src/App.jsx`, `src/main.jsx` — Application root & router.
- `tests/` — Chrome V8 ES-module tests (`tests/suites/*.test.js`), SQLite D1 schema & query verifier, and static ES-module + JSX import/export/tag integrity checker (`tests/verify_repo.py`).

---

## Execution Tasks

- **Task 1:** Config, D1 SQL Schema & Styles (`package.json`, `vite.config.js`, `wrangler.jsonc`, `migrations/0001_init.sql`, `index.html`, `src/index.css`, `AGENTS.md`, `DEPLOY.md`) + SQLite schema verification.
- **Task 2:** TDD Pure JS `colorMath.js` & `tests/suites/colorMath.test.js` in Chrome V8.
- **Task 3:** TDD `colorCatalog.js` (`560+` colors) & `tests/suites/colorCatalog.test.js`.
- **Task 4:** TDD `keyboardShortcuts.js`, `rippleMath.js`, `prizmIntelligence.js` & V8 tests.
- **Task 5:** Export helpers, SVG avatar + image compressor, and TDD Cloudflare Worker (`auth.js`, `router.js`, `index.js`) tested end-to-end against Web Crypto + D1 mock in Chrome V8 & real SQLite queries in Python.
- **Task 6:** `apiClient.js`, `PrizmContext.jsx`, all custom UI primitives, and `Sidebar.jsx`.
- **Task 7:** `HomePage.jsx`, `ColorExplorerPage.jsx`, `ColorHarmonyPage.jsx`, `ColorPairingPage.jsx`, `ColorTheoryPage.jsx`, `ColorCatalogPage.jsx`.
- **Task 8:** `QuickCreatePage.jsx`, `PaletteMakerPage.jsx`, `GradientGeneratorPage.jsx`, `ContrastCheckerPage.jsx`, `DesignPreviewPage.jsx`, `CssGeneratorPage.jsx`.
- **Task 9:** `FeedPage.jsx`, `SavedPalettesPage.jsx`, `PrizmAiPage.jsx`, `ProfilePage.jsx`, `SettingsPage.jsx`, `App.jsx`, `main.jsx`.
- **Task 10:** Run full `tests/verify_repo.py` (JSON schemas + SQLite D1 schema + static ES import/export & JSX tag checker) + headless Chrome V8 ES-module test suite (unsandboxed for loopback CDP), confirm zero failures across all runnable checks, and clearly document Cloudflare GitHub deploy steps (`DEPLOY.md`).
