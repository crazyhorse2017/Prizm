# Prizm keyword map

Which page targets which searches. Each page's Google title and description are written from its
row here, in `src/data/seoPages.ts` (applied live by `src/utils/seoMeta.ts`). Update both together.

**How Google actually uses keywords.** Google ignores `<meta name="keywords">`. A page ranks for a
search when its **title, description, headings and visible text** match it, the page is genuinely
useful for it, and other sites link to it. So: one page = one main topic, the main phrase in the
title and the first heading, and real content that answers the search.

**Realistic order of attack.** Short "head" terms (`color picker`, `color palette generator`) are
owned by Google's own widget, Coolors, Adobe Color and Canva. A new site ranks first for **brand**
terms (Prizm Studios), then **long-tail** phrases (`color palette generator with accessibility
grade`, `oklch gradient generator`), then works up. Targets are ordered that way below.

Legend: **Primary** = in the page title. *Secondary* = in the description/headings.
Long-tail = phrases the page content should mention naturally.

---

## 1. Brand (home, about) — rank first, easiest wins

| Page | Primary | Secondary / long-tail |
|---|---|---|
| `/` | **Prizm**, **Prizm Studios** | Prizm Studio, Prizm Studios website, Prizm color tools, Prizm color palette generator, Prizm design tools, Prizm creative tools, Prizm Studios app, Prizm Studios platform |
| `/about` | **About Prizm Studios** | Prizm Studios features, Prizm Studios launch, independent creative platform, creative platform for developers and designers |

## 2. Core tools (home + each tool page)

| Page | Primary | Secondary | Long-tail (content) |
|---|---|---|---|
| `/` | **free color palette generator**, **color tools** | free online color tools, online color studio, all in one color tool, color toolkit, color tools without signup | color website for designers, color website for developers, browser based color tools, no download color tools, free color tools for designers and developers |
| `/palette-maker` | **color palette maker** | color palette creator, custom color palette generator, color palette builder, color palette editor | how to make a color palette, how to create a color palette, how many colors should a website have, color palette generator with hex codes, accessible color palette generator |
| `/quick-create` | **random color palette generator** | color scheme generator, color combination generator, color palette generator from one color | aesthetic color palette generator, generate color palette from scratch, color scheme generator from a single color |
| `/harmony` | **color harmony generator**, **color wheel** | complementary / analogous / triadic / tetradic / split complementary / monochromatic color generator, interactive color wheel, online color wheel | what is color harmony, what is a complementary color scheme, how to find complementary colors, color harmony explained |
| `/pairing` | **colors that go together** | color combination finder, matching colors generator, color matching tool | what colors go together, colors that complement each other, how to combine colors, colors that clash, color compatibility checker |
| `/gradient-generator` | **CSS gradient generator** | linear / radial / conic gradient generator, gradient background generator, multi color gradient generator | how to make a CSS gradient, gradient CSS code, OKLCH gradient generator, smooth color gradients, gradient background maker |
| `/explorer` | **HEX to RGB / HSL / OKLCH converter** | color code converter, color picker with HEX RGB HSL, color format converter | what is the difference between RGB and HSL, how to convert HEX to RGB, OKLCH color picker |
| `/catalog` | **color names** (975 named colors) | color name finder, color codes list, HTML color names | color meaning, color psychology, find color by name |
| `/contrast` | **color contrast checker** | WCAG contrast checker, contrast ratio checker, accessible color checker | WCAG AA AAA, how to create accessible color combinations, color blindness simulator |
| `/eyedropper` | **image color picker** | extract colors from image, color palette from image, image to color palette | get HEX code from image, pick color from screenshot, paste image color picker |
| `/photo-editor` | **free online photo editor** | photo filters online, adjust saturation online | color effects, edit photo colors online |
| `/design-preview` | **website color scheme preview** | test color palette on website, UI color palette preview | website color palette, landing page color scheme, how to choose website colors |
| `/css-generator` | **CSS color variables generator** | design tokens generator, Tailwind color palette generator, SCSS color variables | CSS custom properties color palette, color palette generator with CSS export, how to create color variables in CSS |

## 3. AI, daily inspiration, community

| Page | Primary | Secondary / long-tail |
|---|---|---|
| `/prizm-ai` | **AI color palette generator** | AI color scheme generator, AI color assistant, AI palette from text description, AI website color palette generator, AI color theory assistant |
| `/daily-color` | **color of the day** | daily color inspiration, daily color discovery |
| `/daily-palette` | **palette of the day** | daily color palette, daily color palette generator, color palette inspiration |
| `/feed` | **color palette inspiration** | color palette ideas, aesthetic color combinations, community color palettes, discover color palettes |
| `/developer-portal` | **online CSS playground** | live CSS editor, HTML CSS JavaScript playground, UI component marketplace, CSS snippets, Prizm Developer Portal |

## 4. Needs new content first (don't target yet)

These are good searches, but no current page can honestly answer them. Each needs its own page or
guide before it can rank. Highest value first:

1. **Color-specific palette pages**: `blue / purple / pastel / neon / earthy / sunset / ocean color palette generator`… One page per color/theme (e.g. `/palettes/pastel`) with real example palettes. Big, steady search volume.
2. **How-to guides**: `how to choose colors for a website`, `how to choose brand colors`, `how many colors should a UI have`, `how to make a color palette`. Short articles (an "Updates" style page or `/learn/...`) that link to the matching tool.
3. **Comparison pages**: `Coolors alternative`, `Adobe Color alternative`, `Color Hunt alternative`, `Khroma alternative`, `Realtime Colors alternative`. Only with a fair, factual comparison page; never put other brands' names in Prizm's titles or descriptions otherwise.
4. **Use-case pages**: color palettes for branding / logos / game design / pixel art / dashboards / SaaS.

## 5. Removed from your list (and why)

- **Duplicates**: `UI/UX color palette generator`, `monochromatic color palette generator`, `color palette ideas`, `color inspiration`, `color palette for illustrations` appeared twice.
- **Too vague to win or convert**: `color utilities`, `color workspace`, `color ecosystem`, `next generation color tools`, `design tool ecosystem`, `intelligent color combinations`, `adaptive color palettes`, `modern creative web applications`. Nobody searches these, so they waste title space.
- **Unrelated to what Prizm offers**: `productivity tools for developers`, `useful websites for developers`, `indie maker tools`, `tools for indie hackers`. Broad lists dominated by "top 50 tools" articles. Better earned by getting Prizm *listed in* those articles (backlinks).
- **Off-intent**: `bad color combinations`, `colors that don't go together`. Low value alone; covered by `/pairing` content (`colors that clash`).

## 6. Added (missing from your list, and Prizm already does them)

`color blindness simulator`, `accessible color palette generator`, `WCAG contrast checker`,
`contrast ratio checker`, `OKLCH color picker`, `OKLCH gradient generator`, `color name finder`,
`extract colors from image`, `image to color palette`, `Tailwind color palette generator`,
`design tokens generator`, `AI palette from text description`, `free online photo editor`.

## 7. Outside the code (needed to actually rank)

1. **Google Search Console**: verify `prizmstudios.app`, submit `https://prizmstudios.app/sitemap.xml`, and use *URL Inspection → Request indexing* on the main tool pages.
2. **Bing Webmaster Tools**: import from Search Console (Bing also powers DuckDuckGo and many AI search tools).
3. **Links from other sites**: launch directories (done), design/dev communities, "best color tools" articles and newsletters. Links are the biggest ranking factor a new site lacks.
4. **Watch Search Console → Performance** monthly: it shows which searches already show Prizm. Strengthen pages for phrases where Prizm sits at positions 8–20.
