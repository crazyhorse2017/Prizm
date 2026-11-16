# Deploying Prizm to Cloudflare Workers + D1 (Zero Local Terminal Required)

Prizm uses **React + TypeScript + Vite + Tailwind CSS v4** on the frontend and **Cloudflare Workers + Cloudflare D1** on the backend—with **no Cloudflare R2 bucket required** (so you do not need to put a credit card on file to stay on the Cloudflare Free Plan).

## Step 1: Create Your Free D1 Database in the Cloudflare Dashboard
1. Log into the **Cloudflare Dashboard** and go to **Storage & Databases -> D1 SQL Database**.
2. Click **Create**, enter database name `prizm-db`, and create it.
3. Open `prizm-db` and copy its **Database ID**.
4. Open [wrangler.jsonc](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/wrangler.jsonc) and replace `REPLACE_WITH_YOUR_CLOUDFLARE_D1_DATABASE_ID` with your actual `database_id`.
   - *(Already set to `"name": "prizm-labs"` in `wrangler.jsonc` — if you ever rename your Worker in Cloudflare, update `"name"` to match.)*
5. In the **D1 Console** tab inside `prizm-db`, run the schema migrations in order:
   - Copy and paste the entire SQL script from [migrations/0001_init.sql](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/migrations/0001_init.sql) and click **Execute**. This creates the base tables (`users`, `sessions`, `saved_colors`, `saved_palettes`, `friends`, `posts`, `post_likes`, `post_saves`).
   - Copy and paste the SQL script from [migrations/0002_v2_features.sql](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/migrations/0002_v2_features.sql) and click **Execute** (or run `wrangler d1 migrations apply prizm-db --remote` via CLI). This adds `saved_payment_methods`, `daily_color_history`, `ai_daily_usage`, and updates `users` with `plan_tier`, `preferences_json`, and `premium_expires_at`.

## Step 2: Upload to GitHub & Connect Cloudflare Workers Builds
1. Create a GitHub repository and upload or push the contents of this `prizm` folder (make sure [wrangler.jsonc](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/wrangler.jsonc) already has your `database_id`).
2. In the **Cloudflare Dashboard**, go to **Workers & Pages -> Create -> Import a repository** (under **Workers**, not Pages) — or connect your GitHub repo inside your existing Worker's **Settings -> Builds**.
3. Configure:
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. Click **Save and Deploy**. Cloudflare builds Vite + React + TypeScript + Tailwind and deploys your Worker script (`src/worker/index.ts`) + static assets together.

## Step 3: Set `SESSION_SECRET` & Owner Privileges (After First Deploy)
*(Note: Cloudflare locks "Runtime variables and secrets" on a brand-new Worker until after your first code deploy pushes `src/worker/index.ts`.)*
1. Once your first deploy finishes, open your Worker's **Settings -> Variables and Secrets** and add a secret named `SESSION_SECRET` set to any long random passphrase so login cookies stay valid across deployments.
2. Under **Settings -> Bindings**, confirm **D1 Database** binding `DB` is connected to `prizm-db` (loaded automatically from `wrangler.jsonc`).
3. **Grant Owner Permanent Unlimited Access:**
   - In Worker **Settings -> Variables and Secrets**, add an environment variable:
     - `OWNER_USERNAME` set to your Prizm `@username` (e.g. `ghost`), OR
     - `OWNER_EMAIL` set to your email address (e.g. `owner@prizm.app`).
   - Whenever that user signs in, the server automatically resolves their effective plan tier to `owner`, granting **permanent free unlimited features**:
     - Unlimited saved palettes (`∞`)
     - Unlimited saved colors (`∞`)
     - Unlimited daily AI credits (`∞`)
     - Unlimited mood syntheses (`∞`)
     - All Pro token exports (SCSS, Tailwind v4, W3C JSON, full bundle)
     - Saved payment methods vault access
   - *Alternative 1-line SQL in D1 Console:*
     ```sql
     UPDATE users SET plan_tier = 'owner' WHERE username = 'your_username';
     ```
4. **Enable Live Stripe Checkout (`STRIPE_SECRET_KEY` & `STRIPE_WEBHOOK_SECRET`):**
   - In Worker **Settings -> Variables and Secrets**, add:
     - `STRIPE_SECRET_KEY`: Your live Stripe Secret Key (`sk_live_...` from your Stripe Dashboard -> Developers -> API keys) for account `acct_1UbRt2PLEC1hgHe1` (`Prizm Labs`).
     - `STRIPE_WEBHOOK_SECRET`: *(Optional but recommended)* Your Stripe Webhook signing secret (`whsec_...`) pointing to `https://prizmstudios.app/api/billing/webhook` for events `checkout.session.completed`, `invoice.paid`, and `customer.subscription.deleted`.
   - All 6 live Product/Price IDs (`plus_monthly`, `plus_yearly`, `plus_lifetime`, `pro_monthly`, `pro_yearly`, `pro_lifetime`) and first-month promotional coupons (`PRIZM_PLUS_FIRST_MONTH_20` for 20% off first month, `PRIZM_PRO_FIRST_MONTH_40` for 40% off first month) are pre-wired in [src/utils/plans.ts](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/src/utils/plans.ts).
   - When `STRIPE_SECRET_KEY` is set, clicking **Continue with Plus** or **Continue with Pro** redirects to Stripe Hosted Checkout and automatically activates the buyer's tier + public Gold Crown flex badge upon return (`/?checkout=success&session_id={CHECKOUT_SESSION_ID}`).
5. **Enable Free Real Email Verification via Brevo (`BREVO_API_KEY` & `EMAIL_FROM` — \$0/mo, No Custom Domain Required):**
   - Sign up for a free **Brevo** account (300 emails/day free with no credit card and no custom domain required).
   - Verify your single sender email address in Brevo (**Senders & IPs -> Senders -> Add a sender**, e.g. your Gmail/Outlook address).
   - Generate an SMTP/Transactional API key (`xkeysib-...`) in Brevo (**SMTP & API -> API Keys**).
   - In your Cloudflare Worker **Settings -> Variables and Secrets**, add:
     - `BREVO_API_KEY`: Your `xkeysib-...` API key (added as an encrypted **Secret**).
     - `EMAIL_FROM`: *(Optional)* Your verified Brevo sender. If unset, Prizm sends as `Prizm Studio <noreply@prizmstudios.app>`.
   - **Custom domain (`prizmstudios.app`):** authenticate the domain in Brevo (DKIM + DMARC records in Cloudflare DNS, and a single merged SPF record `v=spf1 include:_spf.mx.cloudflare.net include:spf.brevo.com ~all`). Automated mail is sent from `noreply@`, replies go to `support@`, bug reports to `bugs@` — all forwarded by Cloudflare Email Routing. Addresses live in `src/utils/contactEmails.ts`.
   - Once `BREVO_API_KEY` and `EMAIL_FROM` are set, Prizm sends real styled 6-digit verification codes via HTTP `fetch()`, hashes codes with SHA-256, and enforces a 10-minute expiration, 5-attempt lockout, and 60s resend cooldown.

## Step 4: What Works Even Before Connecting D1
- Every color math tool, Color Explorer, Mixer, Harmony, Pairing, Theory, 700+ Catalog, Color of the Day, Image Eyedropper, Quick Create, Palette Maker, Gradient Generator (including `1600×900` PNG export), Contrast Checker, Design Preview, CSS Generator, Settings, Keyboard Controls, and Prizm AI runs cleanly immediately.
- Once `DB` is bound and initialized with `migrations/0001_init.sql` and `migrations/0002_v2_features.sql`, real user accounts, subscription tiers, saved colors/palettes, friends (`@username`), profile avatars (`256×256` + AI SVG), and the multi-user Community Feed go live across all devices!
