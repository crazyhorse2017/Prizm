# Prizm Real Email Verification (Brevo HTTP API) — Short Design Doc

**Date:** 2026-11-13  
**Size:** Small change  
**Status:** Pending user approval

## 1. Intent & Why
Replace the simulated 6-digit verification banner in Prizm Profile Studio with real transactional email OTP delivery at **\$0/month** and **without requiring a custom domain**, while deferring SMS/phone verification to future notes.

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Deliver real 6-digit verification emails via **Brevo's HTTP API** (`POST https://api.brevo.com/v3/smtp/email`) using `BREVO_API_KEY` and `EMAIL_FROM` (300 free emails/day, works with any verified personal sender address and no custom domain).
  - Also support `RESEND_API_KEY` (`POST https://api.resend.com/emails`) as an automatic alternative if a custom domain is ever added later.
  - Allow users to enter or update their email address directly inside the **Verify Email** flow (`POST /api/auth/request-code` with `{ channel: 'email', email?: string }`) if they registered without one or want to change it, checking uniqueness (`409` if already used by another account).
  - Store verification state securely: SHA-256 hash the 6-digit code (`pending_code`), enforce a **10-minute expiration**, **max 5 failed attempts**, and a **60-second resend cooldown** stored inside `preferences_json._verification` (stripped from public `preferences` responses just like `_billing`).
  - Never expose `simulatedCode` in API responses when live email delivery (`BREVO_API_KEY` or `RESEND_API_KEY`) is configured; keep sandbox/dev fallback only when no email API key is set (or `{ sandbox: true }` is explicitly passed in tests).
  - Update `ProfilePage.tsx` to remove the "Verify Phone" button from the UI for now (keeping SMS in `task.md` notes for later) and update the verification modal so it prompts for/confirms the target email address, sends the real email, and only renders the dev banner when running in unconfigured local sandbox mode.
- **Non-Goals:**
  - SMS / Phone OTP integration (deferred to future notes per user instruction).
  - Buying or configuring DNS records for a custom domain.
- **Anti-Goals:**
  - Leaking plaintext verification codes in production API responses when `BREVO_API_KEY` is configured.
  - Breaking existing offline/local dev tests when `BREVO_API_KEY` is not set.

## 3. Constraints
- Must run in Cloudflare Workers using standard Web APIs (`fetch`, `crypto.subtle` SHA-256) with zero external npm dependencies.
- Must require **no D1 schema migration** by storing `pending_code` (hashed) in `users.pending_code` and expiration/attempt/cooldown metadata in `users.preferences_json._verification`.
- Must maintain 100% compatibility with existing tests (`tests/run_js_tests.py all` and `tests/verify_repo.py`).

## 4. Approaches Considered
1. **Approach 1 (Selected): Brevo HTTP API + Resend Fallback + Built-in Email Input/Security**
   - Uses Brevo (`https://api.brevo.com/v3/smtp/email`) for domainless \$0/mo delivery (9,000 emails/mo free), hashes codes with 10-minute expiry and 5-attempt lockout, lets users set/update their email in the modal, and hides the Phone button for now.
2. **Approach 2: Gmail REST API via Google OAuth2**
   - Rejected due to complex Google Cloud OAuth2 refresh-token setup and 7-day testing token expiration.
3. **Approach 3: EmailJS REST API**
   - Rejected due to low 200/month cap and paid server-side key requirement.

## 5. Architecture & Implementation Details (Builder Calls)
- **Environment Variables (`Env` in `src/types/prizm.ts`):**
  - `BREVO_API_KEY?: string;`
  - `RESEND_API_KEY?: string;`
  - `EMAIL_FROM?: string;` (e.g. `"Prizm Labs <your-verified-email@gmail.com>"` or `"your-verified-email@gmail.com"`)
- **Backend (`src/worker/router.ts`):**
  - `POST /api/auth/request-code`:
    - Accepts `{ channel?: 'email' | 'phone', email?: string, sandbox?: boolean }`.
    - If `body.email` is provided and differs from `currentUser.email`, validates basic email format (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), checks `SELECT id FROM users WHERE LOWER(email) = ? AND id != ? LIMIT 1` (`409` if taken), and updates `users.email` (resetting `verified_email = 0`).
    - Requires `targetEmail` when `channel === 'email'` and live email provider is active (or if `body.email` was supplied); if the user has no email on file in live mode, returns `400` prompting them to enter their email address.
    - Enforces a **60-second resend cooldown** when a live email was just dispatched (`429 Too Many Requests`).
    - Generates a 6-digit code (`100000`–`999999`), hashes it with `sha256Hex(code + (env.SESSION_SECRET || ''))`, and stores the hash in `users.pending_code` (with backward-compatible verification so both hashed and legacy 6-digit codes work).
    - Records `_verification: { expiresAt, attempts: 0, lastSentAt, targetEmail }` inside `preferences_json` (stripped from `sanitizeUserRow` and `PUT /api/preferences`).
    - When `env.BREVO_API_KEY` (and `body?.sandbox !== true`) is present, sends a styled HTML + plain-text email via `POST https://api.brevo.com/v3/smtp/email` with header `api-key: env.BREVO_API_KEY` and returns `{ ok: true, channel: 'email', delivery: 'email', maskedEmail }` **without** `simulatedCode`.
    - When `env.RESEND_API_KEY` is present (and `BREVO_API_KEY` is not), sends via `POST https://api.resend.com/emails` with `Authorization: Bearer ${env.RESEND_API_KEY}`.
    - When neither key is configured (or `body?.sandbox === true`), returns `{ ok: true, channel, delivery: 'sandbox', simulatedCode }` for local dev and existing tests.
  - `POST /api/auth/verify-code`:
    - Checks `_verification.expiresAt` (rejects with `400` if expired > 10 minutes) and `_verification.attempts` (rejects with `429` after 5 wrong tries, clearing `pending_code`).
    - Compares `sha256Hex(code + (env.SESSION_SECRET || '')) === currentUser.pending_code` (or plaintext fallback).
    - On success, sets `verified_email = 1`, clears `pending_code`, `pending_channel`, and `_verification`.
- **Frontend (`src/pages/ProfilePage.tsx`, `src/utils/apiClient.ts`):**
  - `apiClient.requestVerificationCode(channel, options?: { email?: string; sandbox?: boolean })` passes optional `email`.
  - Hides the `Verify Phone` button in `ProfilePage.tsx` (leaving `verifiedPhone` badge render intact if already verified).
  - Clicking `Verify Email` opens the **Verify Email Modal**:
    - Step 1 (if the user has no email on file, or clicks "Change email"): lets the user type their email address and click **Send 6-Digit Code**.
    - Step 2 (once sent): shows `"We sent a 6-digit verification code to you@example.com"` (or shows the `Sandbox Dev Code` banner only when `delivery === 'sandbox'` / `simulatedCode` is returned), a 6-digit code input, a **Resend Code** button with 60s countdown, and a **Confirm Verification Code** button.
- **Deployment Guide (`DEPLOY.md`):**
  - Clear step-by-step instructions for creating a free Brevo account, verifying a sender email (no domain needed), and setting `BREVO_API_KEY` and `EMAIL_FROM` alongside the Stripe secrets.
