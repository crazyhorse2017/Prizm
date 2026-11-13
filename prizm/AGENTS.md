# Prizm Repository Agent Guidelines

## Windows Host Security & Environment Rules
- **Do not** run MSI/admin installers or UAC-elevated package managers on this Windows machine (system admin policy blocks UAC elevation).
- **Do not** create `.venv` folders or install unverified/unsigned third-party local binaries (Windows Smart App Control blocks unsigned local shims with `os error 4551`).
- **Node.js / TypeScript / Vite / Wrangler compilation** runs remotely via **GitHub + Cloudflare Workers Builds** (`npm run typecheck`, `npm run build` / `npx wrangler deploy`).
- **Local verification** uses only signed CPython 3.12 (`uv run --no-project --python 3.12`) for SQLite D1 schema/query verification and static TypeScript/TSX ES-module auditing (`tests/verify_repo.py`), plus headless Chrome/Edge ES-module V8 tests (`tests/run_js_tests.py`, which strips erasable TypeScript on the fly via `tests/ts_strip.py`).

## Product & Privacy Rules
- **Zero External API Keys:** Never introduce `@google/genai`, OpenAI keys, Firebase keys, or Cloudflare R2 dependencies (keep Cloudflare free-tier card-free via D1 only).
- **Guest Tools vs. Account-Gated Persistence:** Every interactive color tool, generator, Prizm AI tool, and feed viewer works immediately while signed out. Saving colors/palettes, liking/saving/publishing Community Feed posts, managing Friends (`@username`), and editing Profile/avatars require an account in D1.
- **Empty Initial State:** Never seed fake users, dummy followers, or pre-populated Community Feed posts.

## Prizm V2 Architecture & Tiers
- **Plan Tiers & Entitlements:** Prizm supports four plan tiers (`free`, `premium_monthly`, `premium_lifetime`, and `owner`). Free accounts are limited to 3 palettes, 7 colors, 300 daily AI credits, 3 daily free mood syntheses, and CSS/PNG exports. Pro tiers (`premium_monthly` at $5/mo [$4 first month], `premium_lifetime` at $40 one-time) unlock 15 palettes, 50 colors, 1,000 daily AI credits, unlimited moods, in-app sandbox vault, and SCSS/Tailwind/JSON/bundle exports. The `owner` tier provides permanent unlimited quotas via `OWNER_USERNAME` / `OWNER_EMAIL`.
- **Cookie Consent & Privacy Compliance:** Zero non-essential cookies/localStorage without explicit consent. When declined, all guest state persistence is suspended and existing storage keys are purged. Essential session cookies remain active for authentication.
- **Testing Discipline:** Run local verification via `uv run --no-project --python 3.12 python tests/verify_repo.py` and `uv run --no-project --python 3.12 python tests/run_js_tests.py all`.
