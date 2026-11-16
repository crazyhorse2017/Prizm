# Prizm Real Email Verification (Brevo HTTP API) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace simulated 6-digit email verification with real Brevo HTTP API email delivery (plus Resend compatibility, inline email entry/update, SHA-256 OTP hashing, 10-minute expiry, 5-attempt lockout, and 60s resend cooldown) while hiding the SMS/Phone button for future work.

**Architecture:** `POST /api/auth/request-code` and `POST /api/auth/verify-code` in `src/worker/router.ts` manage hashed 6-digit OTPs in `users.pending_code` with expiration, attempt counters, and cooldown metadata stored in `users.preferences_json._verification` (stripped from public `preferences` alongside `_billing`). When `BREVO_API_KEY` (or `RESEND_API_KEY`) is configured, the Worker dispatches a styled HTML email via `fetch()` and omits `simulatedCode` from the response; `ProfilePage.tsx` provides an inline email input/confirmation flow and hides the Phone verification button.

**Tech Stack:** TypeScript (`.ts` / `.tsx`), React 19, Cloudflare Workers + D1 SQLite, Web Crypto API (`crypto.subtle` SHA-256), Brevo Transactional Email REST API (`https://api.brevo.com/v3/smtp/email`).

**Spec:** `docs/superpowers/specs/2026-11-13-prizm-email-verification-design.md`

## Global Constraints

- Zero external npm dependencies added; use native `fetch()` and `crypto.subtle`.
- Zero D1 schema migrations required; store hashed OTP in `users.pending_code` and metadata in `users.preferences_json._verification`.
- Strip `_verification` from `sanitizeUserRow` and `PUT /api/preferences` responses so internal OTP metadata is never exposed to clients.
- Never return `simulatedCode` when `BREVO_API_KEY` or `RESEND_API_KEY` is configured (unless `{ sandbox: true }` is explicitly requested in test/dev mode).
- Preserve backward compatibility with existing tests (`tests/run_js_tests.py all` and `tests/verify_repo.py`).

## Review Focus

1. **Missing or invalid email in live mode:** Requesting a verification code when `currentUser.email` is empty and no `email` is provided in the body returns `400` (`Enter a valid email address to receive your verification code.`), and malformed emails (`not-an-email`) return `400`.
2. **Email uniqueness collision:** Supplying an `email` in `POST /api/auth/request-code` that belongs to another user (`LOWER(email) = ? AND id != ?`) returns `409` (`An account with that email already exists.`).
3. **Resend cooldown & brute-force lockout:** Requesting a live email code twice within 60 seconds returns `429` (`Please wait before requesting another verification code.`), and 5 wrong guesses on `POST /api/auth/verify-code` lock out the code (`429`) and clear `pending_code`.
4. **Expired OTP rejection:** Submitting the correct 6-digit code after 10 minutes (`> 600s` via `__PRIZM_TEST_NOW_ISO`) returns `400` (`Verification code has expired. Please request a new one.`).
5. **Brevo sender parsing & API failure handling:** `EMAIL_FROM` formatted either as `"Prizm Labs <sender@gmail.com>"` or `"sender@gmail.com"` parses cleanly into `{ name, email }` for Brevo's JSON payload, and a non-2xx upstream response from Brevo returns `502` without exposing raw secret headers.

---

### Task 1: Worker Live Email OTP Dispatch, Hashing, Expiry, Lockout & API Client

**Files:**
- Modify: `src/types/prizm.ts:298-310`
- Modify: `src/utils/apiClient.ts:74-78`
- Modify: `src/worker/router.ts:190-210`, `src/worker/router.ts:1045-1056`, `src/worker/router.ts:1330-1362`
- Test: `tests/suites/workerApi.test.ts`

**Interfaces:**
- Consumes: `sha256Hex` from `src/worker/auth.ts`
- Produces:
  - `Env.BREVO_API_KEY?: string`, `Env.RESEND_API_KEY?: string`, `Env.EMAIL_FROM?: string` in `src/types/prizm.ts`
  - `apiClient.requestVerificationCode(channel: string = 'email', options?: { email?: string; sandbox?: boolean })` in `src/utils/apiClient.ts`
  - `POST /api/auth/request-code` and `POST /api/auth/verify-code` in `src/worker/router.ts`

- [ ] **Step 1: Write the failing test in `tests/suites/workerApi.test.ts`**
  Add a new test block testing:
  1. Live Brevo email dispatch (`BREVO_API_KEY: 'xkeysib-test-123'`, `EMAIL_FROM: 'Prizm Studio <verify@example.com>'`) with `{ channel: 'email', email: 'buyer@example.com' }`:
     - Updates `users.email` to `'buyer@example.com'`, sends `POST https://api.brevo.com/v3/smtp/email` with header `api-key: xkeysib-test-123`, sender `{ name: 'Prizm Studio', email: 'verify@example.com' }`, and 6-digit code in `htmlContent`/`textContent`.
     - Response returns `{ ok: true, channel: 'email', delivery: 'email', email: 'buyer@example.com' }` and `simulatedCode === undefined`.
     - `users.pending_code` in D1 is a 64-char SHA-256 hex digest (not the raw 6-digit code), and `GET /api/auth/me` does not leak `_verification` in `user.preferences`.
  2. Immediate second live request within 60 seconds returns `429` cooldown error.
  3. Advancing `__PRIZM_TEST_NOW_ISO` by 11 minutes causes `POST /api/auth/verify-code` with the extracted 6-digit code to fail with `400` (expired).
  4. Requesting a fresh code (after advancing time > 60s) and submitting 5 wrong codes returns `429` on the 5th attempt and invalidates `pending_code`.
  5. Requesting a fresh code and submitting the extracted 6-digit code from the Brevo payload succeeds (`200`, `verifiedEmail: true`).
  6. Email uniqueness check (`409` when trying to use another user's email) and missing/invalid email check (`400` in live mode).

- [ ] **Step 2: Run the test to verify it fails (RED)**
  Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi`
  Expected: FAIL because `POST /api/auth/request-code` currently returns `simulatedCode` without calling Brevo or hashing/expiring codes.

- [ ] **Step 3: Implement `Env` types, `apiClient.requestVerificationCode`, and Worker OTP routes**
  - In `src/types/prizm.ts`: Add `BREVO_API_KEY?: string;`, `RESEND_API_KEY?: string;`, `EMAIL_FROM?: string;` to `Env`.
  - In `src/utils/apiClient.ts`: Update `requestVerificationCode: (channel: string = 'email', options: { email?: string; sandbox?: boolean } = {}) => requestJson('/api/auth/request-code', { method: 'POST', body: JSON.stringify({ channel, ...options }) })`.
  - In `src/worker/router.ts`:
    - Strip `_verification` alongside `_billing` in `sanitizeUserRow` and `PUT /api/preferences`.
    - Implement `parseSenderEmail(rawFrom?: string): { name: string; email: string }` and `sendVerificationEmail(toEmail: string, username: string, code: string, env: Env): Promise<{ ok: boolean; provider: 'brevo' | 'resend'; error?: string }>`.
    - Upgrade `POST /api/auth/request-code` and `POST /api/auth/verify-code` per spec.

- [ ] **Step 4: Run the test suite to verify it passes (GREEN)**
  Run: `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" workerApi`
  Expected: PASS (`12/12` in `workerApi`).

---

### Task 2: ProfilePage Real Email Verification Modal, Hide Phone Button & Deployment Guide

**Files:**
- Modify: `src/pages/ProfilePage.tsx:160-205`, `src/pages/ProfilePage.tsx:315-340`, `src/pages/ProfilePage.tsx:799-855`
- Modify: `DEPLOY.md`

**Interfaces:**
- Consumes: `apiClient.requestVerificationCode('email', { email })` and `apiClient.verifyCode(code)` from Task 1.
- Produces: Updated `ProfilePage.tsx` email verification modal + `DEPLOY.md` Brevo & Stripe production checklist.

- [ ] **Step 1: Update `src/pages/ProfilePage.tsx` and `DEPLOY.md`**
  - In `src/pages/ProfilePage.tsx`:
    - Remove the `Verify Phone` button in the Profile header actions (keep the `Phone Verified` badge display if `user.verifiedPhone` is already true).
    - Update `Verify Email` button so clicking it opens the Email Verification modal:
      - Pre-fills `verifyEmailInput` with `user.email || ''`.
      - Lets the user enter/edit their email address and click **Send Verification Code** (or automatically sends if they click **Send Code** / **Resend Code**).
      - Once a code is dispatched, displays `"We sent a 6-digit code to {email}"`, shows the 6-digit code input + **Confirm Verification Code** button + **Resend Code** button, and only renders the `Sandbox Dev Code` box if `verifyModal.simulatedCode` is present (local offline/sandbox mode).
      - Updates `user.email` in session state when `refreshSession()` runs after requesting/confirming.
  - In `DEPLOY.md`:
    - Add a concise **Brevo Free Email Verification Setup (No Custom Domain Required)** section with exact steps to get `BREVO_API_KEY` and set `EMAIL_FROM` via `wrangler secret put`.

- [ ] **Step 2: Run full repository and test verification**
  Run:
  - `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\verify_repo.py"`
  - `uv run --no-project --python 3.12 python "C:\Users\Ghost\.gemini\antigravity\scratch\prizm\tests\run_js_tests.py" all`
  Expected: PASS (`61/61` tests passing and `verify_repo.py` exit code `0`).
