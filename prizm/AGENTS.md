# Prizm Repository Agent Guidelines

## Windows Host Security & Environment Rules
- **Do not** run MSI/admin installers or UAC-elevated package managers on this Windows machine (system admin policy blocks UAC elevation).
- **Do not** create `.venv` folders or install unverified/unsigned third-party local binaries (Windows Smart App Control blocks unsigned local shims with `os error 4551`).
- **Node.js / Vite / Wrangler compilation** runs remotely via **GitHub + Cloudflare Workers Builds** (`npm run build` / `npx wrangler deploy`).
- **Local verification** uses only signed CPython 3.12 (`uv run --no-project --python 3.12`) for SQLite D1 schema/query verification and static ES-module/JSX auditing, plus headless Chrome/Edge ES-module V8 tests (`tests/run_js_tests.py`).

## Product & Privacy Rules
- **Zero External API Keys:** Never introduce `@google/genai`, OpenAI keys, Firebase keys, or Cloudflare R2 dependencies (keep Cloudflare free-tier card-free via D1 only).
- **Guest Tools vs. Account-Gated Persistence:** Every interactive color tool, generator, Prizm AI tool, and feed viewer works immediately while signed out. Saving colors/palettes, liking/saving/publishing Community Feed posts, managing Friends (`@username`), and editing Profile/avatars require an account in D1.
- **Empty Initial State:** Never seed fake users, dummy followers, or pre-populated Community Feed posts.
