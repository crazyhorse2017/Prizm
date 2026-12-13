# Product split (/color, /design, /dev) and the full Palette Grader

Status: plan, nothing built. Decided with the owner on 2026-12-12 unless marked **open**.

## 1. The split

One domain and one Worker. The products are paths, so login, data and search ranking stay shared.

| Product | Path | Its job |
| --- | --- | --- |
| Prizm (site) | `/` | Landing page and everything that isn't a product: pricing, about, FAQ, credits, privacy, terms, updates |
| Prizm Color | `/color` | Finding, making and collecting colours |
| Prizm Design Studio | `/design` | Using colours in real work: images, layouts, accessibility, grading |
| Developer Portal | `/dev` | Code: the portal, the marketplace, the CSS Generator |

**The sorting rule** is the person's job, not the tool's subject. Someone checking contrast is building an accessible interface, so Contrast Checker belongs in Design. Someone using the eyedropper is collecting colours from a photo, so it belongs in Color.

## 2. Tool map

Page ids in `PrizmContext.tsx` stay the same; only their paths change. Most of the code follows `STUDIO_PAGE_TO_PATH` automatically.

| Page id | Today | New path | Product |
| --- | --- | --- | --- |
| `explorer` | `/explorer` | `/color/explorer` | Color |
| `harmony` | `/harmony` | `/color/harmony` | Color |
| `pairing` | `/pairing` | `/color/pairing` | Color |
| `catalog` | `/catalog` | `/color/catalog` | Color |
| `daily-color` | `/daily-color` | `/color/daily-color` | Color |
| `daily-palette` | `/daily-palette` | `/color/daily-palette` | Color |
| `quick-create` | `/quick-create` | `/color/quick-create` | Color |
| `palette-maker` | `/palette-maker` | `/color/palette-maker` | Color (keeps the quick grade) |
| `gradient-generator` | `/gradient-generator` | `/design/gradient-generator` | Design |
| `eyedropper` | `/eyedropper` | `/color/eyedropper` | Color |
| `photo-editor` | `/photo-editor` | `/design/photo-editor` | Design |
| `contrast` | `/contrast` | `/design/contrast` | Design |
| `design-preview` | `/design-preview` | `/design/preview` | Design |
| `palette-grader` (new) | none | `/design/palette-grader` | Design |
| `css-generator` | `/css-generator` | `/dev/css-generator` | Dev |
| Developer Portal | `/developer-portal` | `/dev` | Dev |

The colour mixer is a dialog inside the Color pages, not a page, so it moves with them.

**Staying at the root** (they belong to the account, not one product): feed, messages, saved palettes, Prizm AI, profile (`/u/:name`), settings, Administrator Tools, plus the site pages in section 1.

## 3. Redirects

Every old address answers with a permanent (301) redirect, so links, bookmarks and search ranking carry over.

- Put them in **`public/_redirects`**. Workers Static Assets reads it the same way it already reads `public/_headers`: no Worker code and no change to `run_worker_first`.
- Every alias points **straight at the final path**, never through another redirect.
- After the deploy, request each old URL once and confirm a 301 to the right place. A wrong redirect costs ranking.

```
/explorer            /color/explorer            301
/color-explorer      /color/explorer            301
/harmony             /color/harmony             301
/color-harmony       /color/harmony             301
/pairing             /color/pairing             301
/color-pairing       /color/pairing             301
/catalog             /color/catalog             301
/color-catalog       /color/catalog             301
/daily-color         /color/daily-color         301
/color-of-the-day    /color/daily-color         301
/cotd                /color/daily-color         301
/daily-palette       /color/daily-palette       301
/palette-of-the-day  /color/daily-palette       301
/quick-create        /color/quick-create        301
/palette-maker       /color/palette-maker       301
/gradient-generator  /design/gradient-generator 301
/gradients           /design/gradient-generator 301
/eyedropper          /color/eyedropper          301
/image-eyedropper    /color/eyedropper          301
/photo-editor        /design/photo-editor       301
/image-editor        /design/photo-editor       301
/editor              /design/photo-editor       301
/contrast            /design/contrast           301
/contrast-checker    /design/contrast           301
/design-preview      /design/preview            301
/css-generator       /dev/css-generator         301
/developer-portal    /dev                       301
```

**Also in the same change:**
- The two path maps in `PrizmContext.tsx` and the portal check (`pathname === '/developer-portal'`).
- Canonicals in `src/data/seoPages.ts`.
- `public/sitemap.xml`.
- The Topbar and footer links, the tool list grouped Make / Check / Explore / Daily and shared (regrouped by product, see section 2), and any link that hard-codes a path.
- `docs/seo/keyword-map.md`.
- `verify_repo.py`'s route count, for the new grader page and any product home pages.
- An Updates entry.

## 4. The Palette Grader: one score, two depths

There is one engine, `src/utils/paletteGrader.ts`, with ten categories. It reuses `contrastRatio`, `oklabDistance`, `simulateColorblindness` (already the Machado 2009 model) and `assignPaletteRoles` from `colorMath.ts`.

- **Palette Maker (/color)** shows the overall score and letter, and the ten categories folded into four groups. It always grades as a **General** palette with the roles guessed automatically.
- **Palette Grader (/design)** shows the same score with all ten categories, the purpose selector and editable roles. The score changes only when the person changes the purpose or a role, and the page says so ("Graded as a general palette").
- `gradePalette` in `colorMath.ts` becomes a thin call into the engine. **One test checks that both views give the same total for the same input.**
- Letters keep today's bands: A from 88, B from 74, C from 58, D from 42, F below.

### Four groups (General weights)

| Group | Categories | Points |
| --- | --- | --- |
| Contrast | 2 Text + 3 Interface | 26 |
| Distinction | 5 Perceptual + 6 Colour vision | 20 |
| Structure | 1 Complexity + 7 Tonal range + 9 Scales | 26 |
| Fit | 4 Roles + 8 Hue and chroma + 10 Themes | 28 |

## 5. The ten categories (revised from the owner's draft)

The changes from the draft are mine and up for review.

1. **Each problem is counted once.** Near-duplicate colours are judged only in category 5.
2. **Contrast is judged on the pairs the roles need,** not the share of all pairs.
3. **Roles are guessed, then editable.**
4. **The purpose changes the weights,** not just the warnings.

| # | Category | Measures | Not here |
| --- | --- | --- | --- |
| 1 | Palette size and complexity | Swatch count and hue-family count against the purpose's comfortable range; colours with no role | Near-duplicates (5) |
| 2 | Text contrast | WCAG ratio for each required text pair: text on background, text on surface, label on primary. AA 4.5:1 normal, 3:1 large; AAA as a bonus | Pairs no role uses |
| 3 | Interface contrast | 3:1 non-text contrast for boundaries the roles imply: primary against background, border or surface against background, focus colour against both | |
| 4 | Functional coverage | Whether each role the purpose needs has a fitting colour (background, surface, text, primary, accent, neutral; status colours only for UI) | |
| 5 | Perceptual distinction | Minimum and average pairwise difference; near-duplicates (OKLab ΔE under 0.02 flagged, under 0.012 a hard fail, as today) | |
| 6 | Colour-vision accessibility | Pairs that stay distinct normally but collapse under protan, deutan or tritan simulation (Machado 2009, full severity; the limits are stated on the page) | |
| 7 | Tonal range and hierarchy | Lightness span and coverage of light, mid and dark tones; clustering at one lightness | |
| 8 | Hue and chroma coherence | Outliers in chroma; whether the hues form a recognisable relation. Diagnostic: a deliberate clash can still score well | |
| 9 | Colour families and scales | Within each hue family: even perceptual lightness steps and a hue drift in one direction | Redundant shades (5) |
| 10 | Theme flexibility | Whether the required text pairs survive with the background swapped to the palette's darkest or lightest colour | |

**Distance metric:** OKLab ΔE, which the site already uses everywhere. Add CIEDE2000 only if OKLab misjudges real palettes in testing.

### Weights by purpose (starting values, tune on real palettes)

| # | General | UI / design system | Brand identity | Data visualisation |
| --- | --- | --- | --- | --- |
| 1 Complexity | 10 | 6 | 14 | 8 |
| 2 Text contrast | 16 | 18 | 12 | 8 |
| 3 Interface contrast | 10 | 12 | 4 | 6 |
| 4 Functional coverage | 12 | 14 | 8 | 4 |
| 5 Perceptual distinction | 10 | 8 | 12 | 22 |
| 6 Colour vision | 10 | 8 | 8 | 22 |
| 7 Tonal range | 8 | 8 | 10 | 10 |
| 8 Hue and chroma | 8 | 6 | 16 | 10 |
| 9 Families and scales | 8 | 10 | 6 | 6 |
| 10 Themes | 8 | 10 | 10 | 4 |

**Comfortable sizes by purpose (category 1):**
- General: 4 to 7 colours.
- UI: 6 to 12. A structured scale is expected there.
- Brand: 2 to 5.
- Data visualisation: 5 to 10 distinct hues.

Above the range is a warning, not an automatic fail.

### Hard rules

- A failed required text pair (category 2) shows a **WCAG failure notice above the score**, whatever the total, and caps the letter at C.
- A colour-vision collapse caps the letter at C, and a hard near-duplicate at D, as today.

### Results layout (Design Studio)

1. The letter, the score out of 100, and a one-sentence verdict.
2. WCAG failures, if any.
3. The three fixes that would raise the score most, each with the colour to change and what to change it to.
4. The ten categories, collapsed, each showing **earned / possible** ("12 / 16"). The bar shows the earned share.

**Fixes from the mockups:**
- "10/100" becomes "10 / 10".
- The bars show the score, not the weight.
- Each complexity label (Focused, Structured, High variety, Overloaded) gets its own colour.
- The "proposed labels" footnote comes off the page.
- Everything is built in the Grid style: square, no pills.

## 6. Open questions for the owner

1. **Product home pages.** Do `/color`, `/design` and `/dev` get a home page listing their tools? I'd recommend a simple tool list for `/color` and `/design`, otherwise those paths have nothing to show. `/dev` is the portal itself.
2. **CSS Generator.** The plan says "the full CSS Generator" goes to `/dev`. Is a simpler one meant to stay in Color, or does the one generator just move? And should it sit inside the portal's light theme, or keep the Studio look at `/dev/css-generator`? I'd recommend inside the portal, so `/dev` feels like one product.
3. **Saved palettes** stay at the root as an account page. Say if they should belong to Prizm Color instead. (Prizm AI is settled: it becomes the floating chat on every page, section 7.)
4. **Build order.** I'd suggest:
   1. The grader engine and its test, which changes no URLs.
   2. The Palette Grader page.
   3. The path move and redirects, in one deploy.

## 7. Community feed hidden, Prizm AI floats (decided 2026-12-12)

**Feed: hidden, not deleted.** Posts, comments and their tables stay, so it can come back later. Turn off every way in:
- The Community menu, the footer, the home tool list and the About page.
- "Share to feed" in Palette Maker and Palette of the Day.
- The post count and recent posts on public profiles.
- The message link that opens a shared post.
- The sitemap and the SEO entry.

`/feed` redirects (302 while hidden, so it can return). Messages moves into "Your account", since a Community menu with one item shouldn't exist.

**Prizm AI becomes a floating chat.**
- A launcher in the bottom-right corner opens a panel: about 400 px wide on desktop, a full-screen sheet on phones.
- It's the only chat. `/prizm-ai` redirects, and the panel has an expand button for long conversations.
- It reads the page it's open on (the active palette, the grade), so questions need no pasting.
- Quiet until clicked: no greeting pop-up, no bounce, no unread dot.
- Hidden in the Developer Portal, whose editor needs the corner.

**Who sits where:**
- **Toasts:** top centre, slightly smaller, just below the top bar, never over it.
- **Cookie banner:** bottom centre, wide and short, clear of both corners. On phones it takes the full width, so the chat launcher waits until the visitor has answered it. The banner shows once.
- **Chat launcher:** bottom right, above the safe-area inset.

**Mascot (decided 2026-12-12): direction A, the prism.** At rest the launcher shows the prism with a short, narrow spectrum. The spectrum **replaces the typing dots**: while Prizm AI is working, it fans out quickly and smoothly (about 200 ms on the ease-out curve `cubic-bezier(0.32, 0.72, 0, 1)`), then breathes gently (a small sine-driven spread, roughly 1.2 s a cycle) until the answer starts, and settles back in about 150 ms. It plays in the launcher and beside the answer being written, never as a separate dots animation. With reduced motion the spectrum stays still and fades its opacity instead. The owner may still draw alternatives.

## 8. Color Pairing (decided 2026-12-12)

**Done 2026-12-12, uncommitted:**
- The page opens with two colours (the active colour and a dark ink), so one pair card.
- "Save pair" becomes "Save colors" past two.
- The saved name lists every colour.

**Partner suggestions, added on top.** Every pair card keeps its contrast, WCAG and colour-blind measurements exactly as they are. Pairing gains:
- Pick a colour and Prizm suggests partners: complementary, analogous, and a dark and a light that read on it.
- One click adds a suggestion as a slot, where it gets the full pair card.
- Each suggestion shows its contrast ratio against the picked colour, so readable partners stand out before they're added.

## 9. Where we stopped (2026-12-12)

- **Owner to decide:** nothing open. Next is build step 1 (restore point, then move the tools), when the owner says go.
- **Uncommitted:** this spec and the Color Pairing two-colour default. Typecheck and verify_repo pass, but the page hasn't been checked in a browser.
- **Next build step once approved:** the grader engine and its test.

## 10. Owner's answers to section 6 (2026-12-12)

1. **Home pages:** `/color`, `/design` and `/dev` each get a home page listing their tools. The main landing page at `/` is **rebuilt completely**, keeping only its general layout and the hero animation.
2. **Generators:** "full" meant the formats (CSS variables, SCSS, Tailwind v4, W3C tokens), which the CSS Generator already exports. Generators go into `/dev`. **Open:** does the Gradient Generator count? See below.
3. **Saved palettes** sync across Prizm Color and Design Studio, and are not shown in the Developer Portal. They're one account's data on one domain, so both products read the same list; each shows its own way in.
4. **Build order** (owner's, with my notes):
   1. **Restore point, then move the tools.** Tag the current commit and copy the project folder (as before the Grid redesign). The tools aren't copied in code: they move by changing their paths, plus the redirects in section 3. The shared shell (top bar, footer, account menu, saved palettes) moves here too, so every later step plugs into it.
   2. **Rebuild the main landing page:** pricing, product displays, credits, settings and accounts. The site-wide changes go in here too: the floating Prizm AI chat, the hidden feed, and the new toast and cookie-banner positions.
   3. **Build `/color`:** home page, plus Color Pairing's partner suggestions.
   4. **Build `/design`:** home page, plus the grader engine, its test and the Palette Grader page.
   5. **Build `/dev`:** home page, with the generators moved into the portal.
   6. **Connect and sync:** cross-links between products (Palette Maker's "Full grade in Design Studio", Pairing's "Check in Design Studio"), saved palettes in both, and the home-page tool lists.
   7. **Final checks and review.**

**Still open:** whether the Gradient Generator moves to `/dev` with the other generators or stays in Color.

### Follow-up answers (2026-12-12)

- **Gradient Generator goes to `/design/gradient-generator`** (tool map and redirects updated). The CSS Generator is the only generator in `/dev`.
- **Every link opens the new path** (`/color/explorer`, never `/explorer`). Most links already go through `getStudioPagePath`, so they follow the path map automatically. Add a `verify_repo.py` check that fails when any source file hard-codes an old path, so none slip through.
- **The landing page has no tool buttons.** Each tool's link lives on its product's home page (`/color`, `/design`, `/dev`) and in that product's menu. The landing page links to the three products.
- **Step 6 means syncing the account and saved palettes and colours across the three products.** Because all three run on one domain, one login and one database, most of this comes from step 1. Step 6 makes sure of it:
  - One sign-in works in Color, Design Studio and the Developer Portal. The portal is a separate page, so check its session too.
  - Saved palettes and saved colours appear in both Color and Design Studio. They're not shown in the portal.
  - The active colour and palette carry over when moving between `/color` and `/design`.
  - Signing out anywhere signs out everywhere.

## 11. Build step 1 done (2026-12-12, uncommitted)

- **Restore point:**
  - Git tag `before-product-split-2026-12-12` (local only, not pushed).
  - Folder copy at `C:\Users\Ghost\.claude\prizm-backup-before-product-split-2026-12-12`.
- **Every tool is on its new path.** The old paths stay as fallback aliases in `STUDIO_PATH_TO_PAGE`. `/dev` is the portal and `/developer-portal` still opens it.
- **Redirects:** `public/_redirects` sends all 27 old addresses straight to their new homes with a 301. Cloudflare confirms Workers read this file natively. Check it on the live site after the push.
- **Stripe checkout** returns to `/dev`, and the server also accepts the old `/developer-portal` return path from pages cached before the move.
- **Every link uses the new paths:** SEO canonicals, the sitemap (new dates), `llms.txt`, the keyword map, `index.html` and the default announcement link.
- **`verify_repo.py` blocks old addresses:** a new check fails when an old address is hard-coded anywhere or a redirect is missing.
- **The portal sets its own canonical** (`/dev`); before, it reported the home page.
- **The top bar is grouped by product:** Color (Make, Explore, Daily picks), Design Studio, Developer (CSS Generator and the Developer Portal), Community, Workspace. Home left the menus, since the logo links home.
- **The footer** has columns Color, Design Studio and Developer, plus the site column, which gained Updates. Prizm AI and the feed left the footer early (step 2 removes them anyway).
- **Not done yet:**
  - The Updates-page entry, written when the move goes live.
  - The product home pages `/color`, `/design` and `/dev`, built in steps 3 to 5. Until then `/color` and `/design` show the 404 page.

## 12. Build step 2 done (2026-12-12, uncommitted)

- **Landing page** (`HomePage.tsx`, `home.css`):
  - The PrismLight hero is unchanged.
  - One section each for Prizm Color, Design Studio and the Developer Portal: a screenshot, what it's for, its tools as plain text, and an "Open" button.
  - "One account for all three".
  - Free, Plus and Pro, taken from `PLAN_CATALOG`.
  - A closing call to action.
- **Prizm AI is a floating chat** (`components/ai/FloatingAiChat.tsx`):
  - Opened by a prism button at the bottom right, with `PrismMark.tsx` as the mascot. Its spectrum fans out while the chat is thinking.
  - The panel can be expanded.
  - `navigate('ai')` opens the chat.
  - `/prizm-ai` and `/ai` redirect to `/?chat=open`.
  - The worker tells the AI which page the person is on (`currentPage`).
- **The feed is hidden, and its data is kept.**
  - `HIDDEN_STUDIO_PAGES` in PrizmContext sends `'feed'` to home.
  - Every "post to feed" entry point is hidden.
  - The Community menu is gone. The avatar menu shows the notification count.
  - `/feed` and `/community` redirect to `/`. Both pages are noindex and out of the sitemap.
- **Toasts** appear at the top center. A 2px countdown bar in the toast's color runs for 1.5 s and closes it; pointing at or focusing the toast pauses it. **The cookie banner** is a wide, short strip at the bottom center.
- **Per-page construction** has its own title, message, ETA and screen-or-banner switch (`pageConstruction*` in site controls). The site-wide Under Construction card keeps its own text. The owner chose to keep both sets.

## 13. Build step 3 done (2026-12-12, pushed as 8c77058)

- **`/color` home page** (`ColorHomePage.tsx`, page id `color-home`):
  - The header shows "Your color", which opens the picker.
  - **Start from your color:** Quick Create, Palette Maker, Color Explorer, Harmony and Pairing. Each tile has a fixed-color drawing of the tool (`components/color/ToolArt.tsx`): paint chips and a magic wand, a painter's palette and brush, a color picker field, a color wheel with a triad, and two interlocked chain links in pale and deep blue. The colors never follow the visitor's active color, so a tool always looks the same.
  - **Start from somewhere else:** Image Eyedropper, Catalog, Color of the Day and Palette of the Day.
  - The Color menu opens with an "All of Prizm Color" link.
- **Color Pairing partner suggestions.** Pick any slot and Prizm suggests:
  - its complement;
  - its two analogous neighbors;
  - the nearest dark and light in its own hue that reach 4.5:1 on it (`findReadablePartner` in colorMath, tested).

  Each suggestion shows "Aa" in that color on the base, with its contrast ratio. One click adds it as a slot. Colors already in a slot are left out, and with four slots the cards are disabled with a note.
- **Fixed:** `/developer-portal` opens the portal again locally (a slip from step 1; live it was covered by the redirect).
- **Not done:** `color-home` isn't in the admin page-lock list.

## 14. Build step 4 done (2026-12-12, pushed as 5c5d083)

- **Engine:** `src/utils/paletteGrader.ts` (`gradePaletteFull`, `guessGradeRoles`, the weights table from section 5). Palette Maker's `gradePalette` in `colorMath.ts` is now a thin call to it with purpose General and guessed roles, so both pages give the same total. The category id `interface` was renamed `controls`, because the test runner's type stripper reads an `interface:` key as a declaration.
- **Tests:** a new `paletteGrader` suite (9 tests). `colorMath` was updated: Coolors ocean and forest now grade C 73, because no label reads on their primary at 4.5:1.
- **`/design/palette-grader`** (`PaletteGraderPage.tsx`): a purpose selector, colors with editable roles (the swatch opens the color picker), "Guess the roles again", the letter, score, verdict and caps, WCAG failures above the fixes, up to 3 fixes with Apply, and the ten categories as expandable rows with bars. Role edits hold until the palette changes size.
- **`/design`** (`DesignHomePage.tsx`): "Check your colors" (Palette Grader, Contrast Checker, Design Preview) and "Make something with them" (Gradient Generator, Photo Editor), with fixed-color drawings in `components/design/DesignToolArt.tsx`. They reuse `Art` and the colors that are now exported from `components/color/ToolArt.tsx`.
- **Palette Maker:** the grade shows the four groups (Contrast, Distinction, Structure, Fit) with bars and links to the full grade. "How the grade works" describes the new groups.
- **Registration:** both pages are in PrizmContext, App, seoPages, the sitemap, the topbar (Design Studio gets an "All of Design Studio" home link and a Palette Grader item) and the admin page-lock list (`color-home` too). Route count is 32, SEO entries 33, lock options 26.

## 15. Build step 5 done (2026-12-12, uncommitted)

- **`/dev` has a home view** (`developer-portal/DevPortalHome.tsx`) listing the CSS Generator, Live IDE, Marketplace and Library, with fixed-color drawings in `components/dev/DevToolArt.tsx`. Signed-out visitors see it too; the three account tools say "Needs an account".
- **The CSS Generator moved into the portal** at `/dev/css-generator`, in the portal's light theme. It's open to everyone, as before. The Studio no longer renders it (route count 31). `navigate('css-generator')` and `navigate('developer-portal')` load the portal as a page.
- **Portal views are addresses:** Home `/dev`, `/dev/css-generator`, `/dev?tab=ide|catalog|library`. A tab strip shows all five to everyone and scrolls on phones; Back and Forward move between views. Each view sets its own title and canonical. Checkout returns land on `?tab=catalog`.
- **Studio links:** the Developer menu gets "All of the Developer Portal" (same tab), replacing the old "Opens in a new tab" entry. The footer's portal link stops opening a new tab.
- **`verify_repo.py`** accepts `navigate()` to the two portal targets.
- **Not checked:** the signed-in views (IDE, Marketplace, Library) locally, because the dev server has no account. Check them on the live site.

## 16. Review feedback before step 6 (2026-12-12, not pushed)

- Landing page: the owner's three images (`public/product-art/*.webp`) replace the screenshots; `/` renders no topbar, so the product links live only in the body.
- Exports: `utils/paletteFormats.ts` adds Less, Stylus, Tailwind v3 config, CSS-in-JS, CSS Modules, Style Dictionary, Tokens Studio, and design files (SVG, PDF, ASE, ACO, Sketch, Procreate). `components/export/PaletteExports.tsx` shows them all, at `/dev/css-generator` (code first) and the new Design Studio page `/design/export` (`palette-export`, design files first). Gating in `plans.ts`: SVG free; the other code formats and design files Plus; Style Dictionary and Tokens Studio Pro, with W3C JSON and the bundle.
- IDE: a third mode, "Any language" (`code`), holds one file in one of 52 languages (`data/ideLanguages.ts`); the Worker allows only those file names and exactly one file. 13 languages Monaco lacks get Monarch tokenizers in `pages/developer-portal/monacoExtraLanguages.ts`. It highlights and edits; it doesn't run code.

## 17. Build step 6 done (2026-12-12, uncommitted)

- **Saved palettes and colours in both products:** `components/saved/SavedShelf.tsx` sits on the `/color` and `/design` home pages. It reads the account's one list, so a palette saved in either product shows in both. Picking one makes it the palette (or colour) every tool uses; "All saved palettes and colors" opens `/saved`. Signed out, it says where saved things will appear and offers sign-in. Not in the portal.
- **The working colour and palette follow you across full page loads** (Studio to `/dev` and back): `utils/workingPalette.ts` keeps them in `sessionStorage` for the open tab, tagged with the owner (`guest` or the account id), so a different account never inherits them. Signing out still resets to the defaults. The privacy page's essential storage line says so.
- **The portal can sign out:** a Sign out button beside the account in its header. It's the same session, so it signs out of Prizm everywhere. The portal already shared sign-in.
- **Cross-links:** Color Pairing has "Check in Design Studio", which opens the Contrast Checker with the pair (`/design/contrast?fg=&bg=`). Palette Maker's link to the full grade was already there from step 4.
- **Tests:** a working-palette test in the `cookieConsent` suite.
- **Not checked locally:** signed-in views (the shelf with real saved items, the portal's Sign out), because the dev server has no account.

## 18. Step 7, final checks (2026-12-12, uncommitted)

- **Live redirects:** all 31 old addresses in `_redirects` answer 301 straight to their new path on prizmstudios.app. Every sitemap URL answers 200.
- **Phone width:** 12 pages (landing, the three product homes, CSS Generator, Palette Export, Palette Grader, Pairing, Contrast, Palette Maker, Pricing, Updates) fit 375px with no sideways overflow. No console errors live on `/color`, `/design/export` and `/dev`.
- **Fixed:** the plan descriptions, the pricing table's export row and the checkout dialog named only the old formats; they now name the new code formats and swatch files by tier. The Updates page has a v6.0 entry for the split (the step 1 to-do).
- **Fixed:** the working palette is also saved once the session is known, so a change made while the page was still loading isn't lost.
- **Still to check by hand, signed in, on the live site:** the saved shelf with real items, the portal's Sign out, the Live IDE's "Any language" mode, and a downloaded .ase/.aco/Procreate/Sketch file opened in its app.

## 19. Export naming, catalog names and product favicons (2026-12-12)

- One saved choice, `settings.exportNaming` ('semantic' role names or 'numbered'), drives every code export: the `/dev` CSS generator and `/design` Palette Export (shared `NamingToggle`), the Saved page's per-palette .css, library CSS and the bundle dialog. Synced through `PUT /api/preferences`.
- Image exports and app palette files label each color with the nearest `COLOR_CATALOG` name (`nearestCatalogName`, exact match first, else OKLab distance). The color is never changed; code exports keep their token names.
- Images (`src/utils/paletteImages.ts`): swatch sheet (names and hex), Instagram post (name and swatches) and story (adds the two best text pairings), and phone (180°) and desktop (90°) wallpapers drawn as an OKLCH gradient through the palette in order.
- Favicons: `/color*` uses `/color-favicon.svg` (palette), `/design*` uses `/design-favicon.svg` (vector polygon), the rest `/favicon.svg`; `/dev` keeps its own.
- Single-color exports (`ColorExportModal`, builders in `paletteImages.ts`), from an Export button on Color Explorer and Color of the day: color card (1080×1350), Instagram story, phone and desktop wallpapers, every value (.txt) and a CSS variable, singly or as one .zip. Free, like every PNG export.
- Export dialogs (`components/export/ExportModal.tsx`, one file per row or all as a .zip) on Palette Maker (PNG, SVG, post, story, both wallpapers, CSS; every other format stays on Palette Export) and Gradient Generator (gradient card, 1600×900 PNG, both wallpapers, CSS), next to the single-color one. Color card has no text pairings; the color story has no color bands.
- File names: every color, palette and gradient file is `<name>-<what it is>.<ext>` (`studio-palette-story.png`, `medium-aquamarine-card.png`, `prizm-nebula-wallpaper-phone.png`), in single downloads, the export .zip and the library bundle. Palette cards show each color's name and HEX only (no RGB).
- Palette Export and the CSS Generator name files the same way: a preset keeps its name (`saltwater-sunset-variables.css`), any other palette is named for its first color (`medium-turquoise-palette-swatches.svg`); the bundle is `<name>.zip`. Updates page: v6.1 entry for the exports and Saltwater Sunset.
