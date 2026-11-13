# Deploying Prizm to Cloudflare Workers + D1 (Zero Local Terminal Required)

Prizm uses **React + JavaScript + Vite + Tailwind CSS v4** on the frontend and **Cloudflare Workers + Cloudflare D1** on the backend—with **no Cloudflare R2 bucket required** (so you do not need to put a credit card on file to stay on the Cloudflare Free Plan).

## Step 1: Create Your Free D1 Database in the Cloudflare Dashboard
1. Log into the **Cloudflare Dashboard** and go to **Storage & Databases -> D1 SQL Database**.
2. Click **Create**, enter database name `prizm-db`, and create it.
3. Open `prizm-db` and copy its **Database ID**.
4. Open [wrangler.jsonc](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/wrangler.jsonc) and replace `REPLACE_WITH_YOUR_CLOUDFLARE_D1_DATABASE_ID` with your actual `database_id`.
   - *(If you already created a Worker named `prizm` in Cloudflare, you can also change `"name": "prizm-color-studio"` in `wrangler.jsonc` to `"name": "prizm"` so it deploys to that exact Worker.)*
5. In the **D1 Console** tab inside `prizm-db`, copy and paste the entire SQL script from [migrations/0001_init.sql](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/migrations/0001_init.sql) and click **Execute**. This creates all 8 empty tables (`users`, `sessions`, `saved_colors`, `saved_palettes`, `friends`, `posts`, `post_likes`, `post_saves`).

## Step 2: Upload to GitHub & Connect Cloudflare Workers Builds
1. Create a GitHub repository and upload or push the contents of this `prizm` folder (make sure [wrangler.jsonc](file:///C:/Users/Ghost/.gemini/antigravity/scratch/prizm/wrangler.jsonc) already has your `database_id`).
2. In the **Cloudflare Dashboard**, go to **Workers & Pages -> Create -> Import a repository** (under **Workers**, not Pages) — or connect your GitHub repo inside your existing Worker's **Settings -> Builds**.
3. Configure:
   - **Production branch:** `main`
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. Click **Save and Deploy**. Cloudflare builds Vite + React + Tailwind and deploys your Worker script (`src/worker/index.js`) + static assets together.

## Step 3: Set `SESSION_SECRET` & Confirm D1 Binding (After First Deploy)
*(Note: Cloudflare locks "Runtime variables and secrets" on a brand-new Worker until after your first code deploy pushes `src/worker/index.js`.)*
1. Once your first deploy finishes, open your Worker's **Settings -> Variables and Secrets** and add a secret named `SESSION_SECRET` set to any long random passphrase so login cookies stay valid across deployments.
2. Under **Settings -> Bindings**, confirm **D1 Database** binding `DB` is connected to `prizm-db` (loaded automatically from `wrangler.jsonc`).

## Step 4: What Works Even Before Connecting D1
- Every color math tool, Color Explorer, Mixer, Harmony, Pairing, Theory, 560+ Catalog, Quick Create, Palette Maker, Gradient Generator (including `1600×900` PNG export), Contrast Checker, Design Preview, CSS Generator, Settings, Keyboard Controls, and Prizm AI runs cleanly immediately.
- Once `DB` is bound and initialized with `migrations/0001_init.sql`, real user accounts, saved colors/palettes, friends (`@username`), profile avatars (`256×256` + AI SVG), and the multi-user Community Feed go live across all devices!
