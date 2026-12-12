# Prizm site audit, 11 Dec 2026

Charles skills (unslop, design principles, design laws, design tips, UX animation, colour analysis) applied to the live site
(prizmstudios.app) at 1280 × 800, plus a source sweep. The fixes stay inside the Hallmark Grid system (`tokens.css`,
`home.css`). Nothing here has been changed yet.

## What already works

- The Grid tokens hold: one paper/ink family, one accent, Radio Canada Big over Radio Canada, square corners.
- The tool pages lead with the tool. Contrast Checker, Palette Maker and Explorer open on real content, with no hero.
- Prizm AI's empty state asks one question and offers the field ("What are you working on?").
- Copy is mostly plain. The source has no "Submit", "Oops" or "seamless". It has one "unlock the marketplace" (Pricing).

## Findings, worst first

| Severity | Where | What | Fix |
| --- | --- | --- | --- |
| kept | Home hero | The chrome "PRIZM STUDIOS" wordmark lit by the prism beam. | No change: the owner built it on purpose as the site's signature moment (decided 11 Dec 2026). |
| friction | Pricing | Rotated red "Save X%" stickers sit across the Plus and Pro prices and touch the figures at 1280. | Drop the stickers. Put "Save 25%" as plain text in the yearly toggle or under the price. |
| friction | Developer portal sign-in | Eyebrow pill "Account Required • Free & Pro Access": title case and a bullet joiner. A run-on lead names "Daylight Sandbox IDE". Three icon cards repeat the lead. | One headline, one sentence, Sign in and Create account. Cut the pill and the three cards. |
| polish | Palette of the Day | Two eyebrow pills ("…combinations, Harmonically Cohesive, Zero Duplicates" and "Featured Palette of the Day"). Each swatch also carries a "#1, Yellow" pill. | Cut both eyebrows. Swatches keep name and hex, and lose the number pill. Labels go to sentence case ("Randomize 5 colors"). |
| polish | Explorer, Color of the Day | Family pills ("Purple Family, Close to Pink") and title-case chips above the hero values. | Plain muted text under the value. |
| polish | Site-wide CSS | `transition-all` / `transition: all` appears 23 times in 9 files (Developer Portal page 6, Settings 6, index.css 3…). | Name the properties: colour, background-color, transform, opacity. |
| polish | Site-wide CSS | `uppercase` and wide-tracking classes appear in about 10 files (Profile 11, Catalog 8, About illustrations 7…). They are neutralised globally, so they are dead code that fights the system. | Delete them. |
| polish | Site-wide | `rounded-full` pills: Settings 12, Color of the Day 8, Prizm AI 7, Topbar 7, IDE 6, cookie banner 5. Avatars are excluded; they stay `rounded-[20%]`. | Square chips (`rounded-sm`) or plain text, by role. One shape per role. |
| polish | Bullet-joined meta | `·` / `•` joiners in Design Preview, comments, the catalog card and Prizm AI. | Comma or line break. |

## Proposed order

1. **Shell and shared components** (Topbar, footer, cookie banner, ConfirmModal, toasts). Every page inherits these.
2. **Hero and marketing pages:** Home hero wordmark, Pricing stickers, About, FAQ.
3. **Tool pages:** chips, pills and labels on Explorer, Palette of the Day, Color of the Day, Settings and Profile.
4. **Developer portal:** the sign-in gate first, then the catalog and the IDE chrome.
5. **CSS sweep:** `transition-all`, dead `uppercase` and tracking, and pills, file by file.
6. **Checks, then one review:** verify_repo, JS tests and typecheck, plus a render of every route at 1280 and 390.

Each step is one commit that can be reviewed on its own. User content (feed posts, the owner's launch post) is left as written.
