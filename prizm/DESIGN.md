# Design: Prizm Studios

The locked system for the Hallmark redesign (started 2026-12-01). Every page and every future design pass reads this first, and pages share it. Change it on purpose; the file is the rule. Only the idea of Prizm was fixed by the owner; this replaced the earlier purple, rounded, Inter look.

## System
- Genre: modern-minimal (app screens), editorial (public pages)
- Shape of the first page: the PrismLight hero (`src/components/PrismLight.tsx`, images in `public/prizm-hero/`), supplied by the owner on 2026-12-10 and replacing the poster hero; public pages as long documents; tools as app screens
- Owner-approved exception: the hero keeps its own dark galaxy palette, literal colours and motion (intro sweep, cursor flashlight, click burst, all with reduced-motion fallbacks). The motion and token rules below apply to everything else; don't restyle the hero to match them
- Theme: Grid (Hallmark catalog), picked by hand (Node unavailable for the dealer)
- Axes: light paper 97.5 / grotesk-sans display / cool accent 266 · posture: full-palette (field, mark, ink)
- Modes: light and dark from one token set; dark is the default mode and is re-derived, never inverted

## Tokens
`src/styles/tokens.css` is the source of truth; `src/index.css` maps the app's older names (`--background`, `--surface`, `--panel`, `--border`, `--text`, `--text-secondary`) onto it.
```css
:root {
  --color-paper: oklch(97.5% 0.005 90);  --color-paper-2: oklch(94.2% 0.006 90);  --color-paper-3: oklch(90.5% 0.008 90);
  --color-ink: oklch(19% 0.022 266);  --color-ink-2: oklch(31% 0.02 266);  --color-muted: oklch(47% 0.016 266);  --color-rule: oklch(87.5% 0.008 90);
  --color-field: oklch(44% 0.2 266);  --color-mark: oklch(57% 0.215 29);  --color-focus: oklch(46% 0.2 266);
  --font-display: "Radio Canada Big";  --font-body: "Radio Canada";  --font-code: "JetBrains Mono";
  --radius-card: 0;  --rule-hair: 1px;  --shadow-card: none;
}
```
Field (ultramarine) floods a sheet; Mark (Swiss red) marks the one chosen thing and at most one red field a page; Ink carries type and the primary control. Red never sits on the ultramarine, and two fields never touch. The user's accent preset (Orchid Purple by default) still drives focus and selection states inside the tools.

## Type
- Display: Radio Canada Big 700, sentence case, tracking no tighter than -0.04em, line-height 0.92 at poster size, 1.0 to 1.1 below it.
- Body: Radio Canada 400 at 16 to 17px, line-height 1.5 to 1.65, measure 65ch. Labels are the body face a step smaller, sentence case, untracked: no uppercase labels, no letter-spaced captions, nothing under 12px.
- Mono only for code and colour codes. Updating numbers use tabular figures.

## Surfaces
- Square corners and no drop shadows anywhere (Tailwind's radius and shadow scales are zeroed). Avatars keep their `rounded-[20%]` square.
- Depth is scale and colour. One containment layer: a card never holds a bordered box; inner groups are borderless wells on `--color-paper-2`.
- Sections part by space, a hairline or a change of paper, never a decorative rule.

## Controls
- Primary: a square ink block with paper text, 44 to 52px tall, one per screen.
- Secondary: underlined text, or a quiet text button that fills `--color-paper-2` on hover.
- Hit areas 40px minimum. Focus: a 2px `--color-focus` outline, instant.

## Motion
- Character: still. State changes only (colour, opacity, a 1px press), `--dur-short` on `--ease-out`. No scroll reveals, no parallax, no animated width or height; everything ends at once under reduced motion.

## Copy
- The product's own nouns, sentence case, no em or en dashes, no "not X but Y" contrasts, no buzzwords. Rules: the `hallmark`, `humanizer` and `copywriting` skills.

## Exports
`tokens.css` in this project. Tailwind, DTCG or shadcn blocks can be added here on request.
