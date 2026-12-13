/**
 * Search metadata per Studio page: the title and description Google shows in results.
 *
 * Each page targets its own keyword cluster (see docs/seo/keyword-map.md). Rules, checked in tests:
 *  - title: unique, at most 60 characters, primary keyword first, "Prizm" at the end;
 *  - description: unique, 110–160 characters, written for people (Google may show it as the snippet);
 *  - private/signed-in pages are noindex (they're also blocked in public/robots.txt).
 * Google ignores <meta name="keywords">, so keywords live in these titles/descriptions and on the pages.
 */

export interface SeoPage {
  title: string;
  description: string;
  /** Path used for the canonical URL. */
  path: string;
  /** false = ask search engines not to index (private or account pages). */
  index: boolean;
}

export const SITE_ORIGIN = 'https://prizmstudios.app';

export const SEO_PAGES: Record<string, SeoPage> = {
  home: {
    title: 'Prizm — Free Color Palette Generator & Color Tools',
    description:
      'Prizm is a free online color studio: generate color palettes and CSS gradients, explore color harmony, check WCAG contrast, and pick colors from images.',
    path: '/',
    index: true,
  },
  explorer: {
    title: 'Color Explorer: HEX, RGB, HSL & OKLCH Converter — Prizm',
    description:
      'Inspect any color in HEX, RGB, HSL, HSV, CMYK and OKLCH, see its meaning, shades and matching colors, and copy color codes in one click. Free, no signup.',
    path: '/color/explorer',
    index: true,
  },
  harmony: {
    title: 'Color Harmony Generator & Interactive Color Wheel — Prizm',
    description:
      'Find complementary, analogous, triadic, split-complementary, tetradic and monochromatic colors on an interactive color wheel. Free color harmony tool.',
    path: '/color/harmony',
    index: true,
  },
  'color-home': {
    title: 'Prizm Color — Free Palette Generator & Color Tools',
    description:
      'Prizm Color: make palettes from one color, explore tints and shades, check color harmony and pairings, pick colors from photos and browse 975 named colors.',
    path: '/color',
    index: true,
  },
  'design-home': {
    title: 'Design Studio — Palette Grader, Contrast & Previews | Prizm',
    description:
      'Prizm Design Studio: grade a palette for UI, brand or charts, check WCAG contrast, preview colors on a real interface, and make gradients and photo edits.',
    path: '/design',
    index: true,
  },
  'palette-grader': {
    title: 'Palette Grader: Score Your Color Palette — Prizm',
    description:
      'Grade a color palette out of 100 across ten categories: WCAG text contrast, color blindness, tonal range, harmony and more, with the fixes that raise it most.',
    path: '/design/palette-grader',
    index: true,
  },
  'palette-export': {
    title: 'Export a Palette to ASE, Procreate, Sketch — Prizm',
    description:
      'Export a color palette as Adobe Swatch Exchange, Photoshop .aco, Procreate or Sketch swatches, an SVG or PDF sheet, or as CSS, Sass, Tailwind and tokens.',
    path: '/design/export',
    index: true,
  },
  pairing: {
    title: 'Color Combination Finder: Colors That Go Together — Prizm',
    description:
      'Find colors that go together. Test color pairs on live headlines, body text and UI samples with WCAG contrast scores before you use them in a design.',
    path: '/color/pairing',
    index: true,
  },
  catalog: {
    title: 'Color Names Catalog: 975 Named Colors with HEX Codes — Prizm',
    description:
      'Browse 975 named colors by family with HEX, RGB and HSL codes, color meaning and psychology, and similar shades. Search by name or code for free.',
    path: '/color/catalog',
    index: true,
  },
  'daily-color': {
    title: 'Color of the Day: Daily Color Inspiration — Prizm',
    description:
      'A new color every day with its codes, meaning, matching palettes and design ideas. Daily color inspiration for designers, developers and artists.',
    path: '/color/daily-color',
    index: true,
  },
  'daily-palette': {
    title: 'Palette of the Day: Daily Color Palette Inspiration — Prizm',
    description:
      'A fresh color palette every day with HEX codes and previews, ready to copy or open in the Palette Maker. Daily color palette inspiration for your designs.',
    path: '/color/daily-palette',
    index: true,
  },
  'quick-create': {
    title: 'Random Color Palette Generator: Instant Palettes — Prizm',
    description:
      'Generate beautiful random color palettes in one click from any base color or harmony rule. Flip swatches, copy HEX codes and save your favorites.',
    path: '/color/quick-create',
    index: true,
  },
  'palette-maker': {
    title: 'Color Palette Maker with Accessibility Grade — Prizm',
    description:
      'Build a custom color palette of 2–10 colors, name each swatch, start from curated presets, and get an instant accessibility grade. Free palette maker.',
    path: '/color/palette-maker',
    index: true,
  },
  'gradient-generator': {
    title: 'CSS Gradient Generator: Linear, Radial & Conic — Prizm',
    description:
      'Create smooth multi-color CSS gradients: linear, radial and conic, in OKLCH, Lab or sRGB. Copy the CSS code or export a PNG background. Free and online.',
    path: '/design/gradient-generator',
    index: true,
  },
  eyedropper: {
    title: 'Image Color Picker: Extract Colors from Images — Prizm',
    description:
      'Pick exact colors from any image with a pixel loupe and extract its dominant color palette. Upload, paste or drop an image, or load one from a link.',
    path: '/color/eyedropper',
    index: true,
  },
  'photo-editor': {
    title: 'Free Online Photo Editor: Filters & Color Effects — Prizm',
    description:
      'Adjust exposure, contrast, saturation and hue, apply filters and color effects, and export a PNG, all in your browser. A free online photo editor.',
    path: '/design/photo-editor',
    index: true,
  },
  'photo-editor-pro': {
    title: 'Photo Editor Pro: Curves, Color Grading & LUTs — Prizm',
    description:
      'A full photo editor in your browser: tone curves, a color mixer, color grading, looks and .cube LUTs, crop and straighten, a histogram and full-size export.',
    path: '/design/photo-editor-pro',
    index: true,
  },
  contrast: {
    title: 'Color Contrast Checker: WCAG AA & AAA — Prizm',
    description:
      'Check text and background color contrast against WCAG 2.2 AA and AAA, preview it live, preview color blindness, and get accessible color fixes. Free tool.',
    path: '/design/contrast',
    index: true,
  },
  'design-preview': {
    title: 'Website Color Scheme Preview: Test Palettes on a UI — Prizm',
    description:
      'Preview your color palette on a live website mockup: map colors to background, surface, buttons and text, try presets, and share your webpage palette.',
    path: '/design/preview',
    index: true,
  },
  'css-generator': {
    title: 'CSS Color Variables & Design Tokens Generator — Prizm',
    description:
      'Turn a color palette into CSS custom properties, SCSS variables, Tailwind theme colors and design tokens JSON. Copy the code or download a bundle.',
    path: '/dev/css-generator',
    index: true,
  },
  feed: {
    title: 'Color Palette Community & Inspiration Feed — Prizm',
    description:
      'Discover color palettes, gradients, webpage themes and code snippets shared by designers and developers in the Prizm community. Like, save and reuse them.',
    path: '/feed',
    // Hidden 2026-12-12 (data kept).
    index: false,
  },
  ai: {
    title: 'Prizm AI: AI Color Palette Generator & Color Assistant',
    description:
      'Describe a mood, brand or idea and Prizm AI suggests color palettes, explains color theory, and helps you choose website and UI colors. Try it free.',
    path: '/prizm-ai',
    // Prizm AI is the floating chat now; /prizm-ai redirects to it.
    index: false,
  },
  updates: {
    title: 'Updates & Changelog — Prizm',
    description:
      'What’s new in Prizm: release notes, new color tools, design features, and improvements to the Prizm color studio and Developer Portal.',
    path: '/updates',
    index: true,
  },
  about: {
    title: 'About Prizm Studios — Independent Color & Design Platform',
    description:
      'Prizm Studios is an independently developed creative and development platform bringing color tools, developer resources and a community into one place.',
    path: '/about',
    index: true,
  },
  privacy: {
    title: 'Privacy Policy — Prizm',
    description:
      'How Prizm Studios collects, uses and protects your information, which services help run the site, and how to control cookies and your data.',
    path: '/privacy',
    index: true,
  },
  terms: {
    title: 'Terms of Service — Prizm',
    description:
      'The rules for using Prizm Studios: accounts, acceptable use, your content, paid plans, Developer Portal licenses, and Prizm AI.',
    path: '/terms',
    index: true,
  },
  pricing: {
    title: 'Pricing: Color, Design, Developer, Full — Prizm',
    description:
      'Prizm’s color tools are free. Compare Color, Design, Developer and Full: limits, AI credits, export formats, marketplace items and refunds.',
    path: '/pricing',
    index: true,
  },
  faq: {
    title: 'Questions and Answers — Prizm',
    description:
      'Answers about Prizm accounts, plans and cancelling, Developer Marketplace purchases, privacy, Prizm AI and getting help.',
    path: '/faq',
    index: true,
  },
  credits: {
    title: 'Credits: Open-Source Code, Fonts and Services — Prizm',
    description:
      'The open-source libraries, fonts and services Prizm Studios is built with, their licenses, and the documentation and Claude skills it was learned from.',
    path: '/credits',
    index: true,
  },
  // Shown for URLs that don't exist (not a route; see NOT_FOUND_PAGE in PrizmContext).
  'not-found': {
    title: 'Page Not Found — Prizm',
    description: 'This page doesn’t exist on Prizm.',
    path: '/404',
    index: false,
  },
  // Account and private pages: not for search results.
  messages: { title: 'Messages — Prizm', description: 'Your private messages on Prizm.', path: '/messages', index: false },
  saved: { title: 'Saved Palettes — Prizm', description: 'Your saved colors and palettes on Prizm.', path: '/saved', index: false },
  profile: { title: 'Profile — Prizm', description: 'Your Prizm profile.', path: '/profile', index: false },
  settings: { title: 'Settings — Prizm', description: 'Your Prizm settings.', path: '/settings', index: false },
  developer: {
    title: 'Administrator Tools — Prizm',
    description: 'Prizm administration.',
    path: '/administrator-tools',
    index: false,
  },
};

export function seoForPage(pageId: string): SeoPage {
  return SEO_PAGES[pageId] || SEO_PAGES.home;
}
