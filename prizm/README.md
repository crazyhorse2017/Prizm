<div align="center">

<img src="public/favicon.svg" alt="Prizm Studios logo" width="120" height="120" />

# Prizm Studios

**Every color, fully unfolded.**

A free online color studio for designers and developers: build palettes, make CSS gradients, check WCAG contrast, and pick colors from any image, all in one browser tab.

[Live site](https://prizmstudios.app) · [What's inside](#whats-inside) · [What runs where](#what-runs-where) · [Deployments](DEPLOY.md)

<a href="https://prizmstudios.app"><img src="docs/readme/open-prizm-button.svg" alt="Open Prizm Studios" width="236" height="48" /></a>

<br /><br />

<img alt="Cloudflare Workers + D1" src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?logo=cloudflare&logoColor=white" />
<img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" />
<img alt="TypeScript 5.8" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
<img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white" />
<img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
<img alt="SQLite (D1)" src="https://img.shields.io/badge/SQLite-D1-003B57?logo=sqlite&logoColor=white" />
<img alt="Wrangler 4" src="https://img.shields.io/badge/Wrangler-4-F38020?logo=cloudflare&logoColor=white" />
<br />
<img alt="Stripe Checkout" src="https://img.shields.io/badge/Stripe-Checkout-635BFF?logo=stripe&logoColor=white" />
<img alt="Google Gemini" src="https://img.shields.io/badge/Gemini-Prizm%20AI-8E75B2?logo=googlegemini&logoColor=white" />
<img alt="Cloudflare Turnstile" src="https://img.shields.io/badge/Cloudflare-Turnstile-F38020?logo=cloudflare&logoColor=white" />
<img alt="Python 3.12 tests" src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white" />
<img alt="uv by Astral" src="https://img.shields.io/badge/uv-Astral-261230?logo=uv&logoColor=white" />
<img alt="Lucide icons" src="https://img.shields.io/badge/Lucide-icons-F56565?logo=lucide&logoColor=white" />

</div>

---

## What's inside

- **Palette Maker:** build palettes of 2 to 10 colors, start from presets, and preview them on a live UI. The Palette Grader scores how well they work together.
- **Contrast Checker:** WCAG AA and AAA ratios with one-click fixes.
- **Gradient Generator:** multi-stop linear and radial gradients with CSS and PNG export.
- **Image Eyedropper and Photo Editor:** pull colors from a photo you upload, paste, or link to.
- **Color Explorer and Catalog:** seven color spaces (HEX, RGB, HSL, HSV, HWB, CMYK, OKLCH), color blindness simulation, and 900+ named colors.
- **Prizm AI:** harmony suggestions and palettes from a mood (Google Gemini, with a built-in fallback engine).
- **Community:** a feed for sharing palettes, profiles, and end-to-end encrypted direct messages.
- **Developer Portal** (`/developer-portal`): ready-made UI components with live, sandboxed previews.

## What runs where

| Part | Where it runs | Code |
|---|---|---|
| Studio app (React) | Visitor's browser, served as static assets | `src/pages`, `src/components` |
| API and auth | Cloudflare Worker | `src/worker` |
| Database | Cloudflare D1 (`prizm-db`) | `migrations/` |
| Payments | Stripe Hosted Checkout | `src/worker/router.ts`, `src/worker/portal.ts` |
| Email codes | Brevo | `src/worker/router.ts` |
| Prizm AI | Google Gemini REST API | `src/worker/aiBrain.ts` |
| Sign-up bot check | Cloudflare Turnstile | `src/components/ui/TurnstileWidget.tsx` |

## Checking changes

There is no Node.js on the development machine, so every check runs on Python 3.12 through [uv](https://docs.astral.sh/uv/):

```powershell
uv run --no-project --python 3.12 python tests/verify_repo.py
uv run --no-project --python 3.12 python tests/run_js_tests.py all
uv run --no-project --python 3.12 python tests/typecheck.py
```

Cloudflare Workers Builds installs the real packages and builds the site on every push. See [DEPLOY.md](DEPLOY.md) for secrets and setup, and [CLAUDE.md](CLAUDE.md) for the project's engineering rules.

## Legal

[Privacy Policy](https://prizmstudios.app/privacy) · [Terms of Service](https://prizmstudios.app/terms) · © 2026 Prizm Studios
