# Marketplace canary marks

Every copy of a marketplace item carries the item's canary marks (`canaryMarksFor` in
`src/worker/marketplaceAllowance.ts`). They are dressed as ordinary code, so they usually survive when
someone strips the licence comments. To trace a suspicious file, search it for any value below:

- `data-build="…"` on the `<html>` tag
- `--tint-shift: 0.…deg` in the first CSS rule (an unused custom property)
- `"gitHead": "…"` in package.json (40 hex characters; the first 8 are shown)

The account it came from is in the licence ID (`PZL-…`), if that survived; look it up in Administrator Tools.

| Item | ID | HTML | CSS | package.json gitHead |
|---|---|---|---|---|
| Swatch Palette - Prizm | `prizm-swatch-studio` | `data-build="729e57cc"` | `--tint-shift: 0.79788deg` | `dcc99b76…` |
| Color Wheel - Prizm | `prizm-color-wheel-widget` | `data-build="5bdd69a7"` | `--tint-shift: 0.37159deg` | `435f0a35…` |
| Gradient Builder - Prizm | `prizm-gradient-css-card` | `data-build="44e2910a"` | `--tint-shift: 0.98954deg` | `8c7e85e0…` |
| Contrast Matrix - Prizm | `prizm-wcag-contrast-matrix` | `data-build="3988d10c"` | `--tint-shift: 0.67724deg` | `a33dd6b6…` |
| SaaS Landing Page - Prizm | `prizm-saas-landing-template` | `data-build="63c8e2ea"` | `--tint-shift: 0.09674deg` | `1f1bdbc0…` |
| Docs Theme Kit - Prizm | `prizm-docs-portal-template` | `data-build="2f365152"` | `--tint-shift: 0.88914deg` | `22e2a818…` |
| Color Palette Hooks - Prizm | `prizm-react-hooks-pack` | `data-build="9eee0eb3"` | `--tint-shift: 0.01459deg` | `05a32701…` |
| OKLCH CSS Variables - Prizm | `prizm-css-vars-engine` | `data-build="0febbd64"` | `--tint-shift: 0.07684deg` | `1eab2bfe…` |
| Tailwind Theme Generator - Prizm | `prizm-tailwind-v4-plugin` | `data-build="fb2c6c40"` | `--tint-shift: 0.92512deg` | `55deed9a…` |
| Design Token Exporter - Prizm | `prizm-w3c-token-exporter` | `data-build="6e80a5bc"` | `--tint-shift: 0.24796deg` | `a0b17466…` |
| Color Blindness Filters - Prizm | `prizm-cvd-filter-lib` | `data-build="3720aa29"` | `--tint-shift: 0.87593deg` | `4398b69b…` |
| Token Sync CLI - Prizm | `prizm-token-sync-cli` | `data-build="6e8ffd17"` | `--tint-shift: 0.30199deg` | `b01062a5…` |
| Contrast Check CLI - Prizm | `prizm-a11y-audit-cli` | `data-build="fd539762"` | `--tint-shift: 0.13890deg` | `2c194ea8…` |
| Badges and Chips - Prizm | `prizm-badge-system-kit` | `data-build="37579a01"` | `--tint-shift: 0.87937deg` | `58e44703…` |
| Theme Toggle - Prizm | `prizm-theme-toggle` | `data-build="d8af5dcb"` | `--tint-shift: 0.71467deg` | `e49448a9…` |
| Image Palette Extractor - Prizm | `prizm-image-palette-extractor` | `data-build="08e5a28b"` | `--tint-shift: 0.67083deg` | `9119fb69…` |
| Color Conversion - Prizm | `universal-color-conversion-functions` | `data-build="5d64bd7e"` | `--tint-shift: 0.83198deg` | `130c5474…` |
| Color Difference - Prizm | `color-difference-calculator` | `data-build="d2408070"` | `--tint-shift: 0.42544deg` | `c62b96ca…` |
| Palette Generator - Prizm | `palette-generation-algorithm` | `data-build="29d742ec"` | `--tint-shift: 0.73228deg` | `f8d04c96…` |
| WCAG Contrast - Prizm | `wcag-contrast-calculation-utility` | `data-build="9ee60dba"` | `--tint-shift: 0.76922deg` | `19cad510…` |
| CSS Token Parser - Prizm | `css-token-parser` | `data-build="3edab5b5"` | `--tint-shift: 0.20757deg` | `b758b6d7…` |
| Breakpoint Manager - Prizm | `responsive-breakpoint-manager` | `data-build="bfb9f9cc"` | `--tint-shift: 0.36364deg` | `ec530d76…` |
| Clipboard Utility - Prizm | `clipboard-management-utility` | `data-build="73e2f14f"` | `--tint-shift: 0.52751deg` | `e010b1cd…` |
| Debounce and Throttle - Prizm | `debounce-throttle-toolkit` | `data-build="3beed20d"` | `--tint-shift: 0.07085deg` | `439087bf…` |
| Local Storage State - Prizm | `local-storage-state-manager` | `data-build="7bf59411"` | `--tint-shift: 0.91793deg` | `3aabf813…` |
| Bezier Curves - Prizm | `bezier-curve-utility` | `data-build="de24cfc4"` | `--tint-shift: 0.54436deg` | `0c34745e…` |
| SVG Optimizer - Prizm | `svg-optimization-utility` | `data-build="c5c6e43d"` | `--tint-shift: 0.46109deg` | `e94d286f…` |
| Image Metadata - Prizm | `image-metadata-extractor` | `data-build="449d0530"` | `--tint-shift: 0.41168deg` | `4ee1898a…` |
| Animation Presets - Prizm | `css-animation-presets` | `data-build="6fe801b5"` | `--tint-shift: 0.75765deg` | `c404e2d7…` |
| Prizm Init - Prizm | `prizm-init-cli` | `data-build="9a5a1f3e"` | `--tint-shift: 0.97502deg` | `47c6ec34…` |
| Theme Generator - Prizm | `theme-generator-cli` | `data-build="20707d3a"` | `--tint-shift: 0.43002deg` | `13b59090…` |
| SVG Optimizer CLI - Prizm | `svg-optimizer-cli` | `data-build="d3cb535b"` | `--tint-shift: 0.17723deg` | `a0e32139…` |
| Palette Extractor - Prizm | `palette-extractor-cli` | `data-build="d9a72f59"` | `--tint-shift: 0.12505deg` | `12edb6cb…` |
| Token Validator - Prizm | `design-token-validator-cli` | `data-build="e35cb8f2"` | `--tint-shift: 0.04690deg` | `a2a73338…` |
| CSS Analyzer - Prizm | `css-analyzer-cli` | `data-build="14eca65f"` | `--tint-shift: 0.53407deg` | `772615dd…` |
| Token Diff - Prizm | `design-token-diff-cli` | `data-build="2daf3fed"` | `--tint-shift: 0.59885deg` | `7afb599f…` |
| Prizm Export - Prizm | `prizm-export-cli` | `data-build="10bd9c42"` | `--tint-shift: 0.61762deg` | `33464408…` |
| Dependency Audit - Prizm | `dependency-audit-cli` | `data-build="05945fc4"` | `--tint-shift: 0.09924deg` | `8396845e…` |
| Image Converter - Prizm | `image-batch-converter-cli` | `data-build="bf305a52"` | `--tint-shift: 0.17106deg` | `6aba5918…` |
| CSS Compatibility - Prizm | `css-prefix-compatibility-cli` | `data-build="d77e3764"` | `--tint-shift: 0.73156deg` | `bbe335fe…` |
| Component Generator - Prizm | `component-generator-cli` | `data-build="86e950ec"` | `--tint-shift: 0.37548deg` | `dbe40a96…` |
| Accessibility Audit - Prizm | `accessibility-audit-cli` | `data-build="3688e6bd"` | `--tint-shift: 0.41629deg` | `a3112eef…` |
| Color Picker - Prizm | `advanced-color-picker` | `data-build="f26c6ced"` | `--tint-shift: 0.92045deg` | `ae04ce9f…` |
| Type Scale - Prizm | `typography-scale-generator` | `data-build="3d0df232"` | `--tint-shift: 0.24146deg` | `d4202e78…` |
| Spacing System - Prizm | `spacing-sizing-system` | `data-build="a5ffa2c0"` | `--tint-shift: 0.93984deg` | `7b79481a…` |
| Toast Notifications - Prizm | `notification-toast-system` | `data-build="e1294db5"` | `--tint-shift: 0.80469deg` | `ee050ed7…` |
| Data Table - Prizm | `advanced-data-table` | `data-build="19ec6414"` | `--tint-shift: 0.22516deg` | `d60ee9ae…` |
| Dialog System - Prizm | `modal-dialog-system` | `data-build="ad46b03a"` | `--tint-shift: 0.91002deg` | `51de7b90…` |
| Command Menu - Prizm | `dropdown-command-menu` | `data-build="b2e32b33"` | `--tint-shift: 0.32179deg` | `3dc0d781…` |
| Loading States - Prizm | `skeleton-loading-components` | `data-build="4631b851"` | `--tint-shift: 0.63569deg` | `9f1d5653…` |
| Navigation System - Prizm | `responsive-navigation-system` | `data-build="13617687"` | `--tint-shift: 0.54439deg` | `910a1115…` |
| Form Wizard - Prizm | `multi-step-form-wizard` | `data-build="9b0c1019"` | `--tint-shift: 0.59033deg` | `b9e9658b…` |
| Tooltips and Popovers - Prizm | `tooltip-popover-system` | `data-build="87c31433"` | `--tint-shift: 0.08851deg` | `14a16881…` |
| Chart Kit - Prizm | `interactive-chart-components` | `data-build="76405d34"` | `--tint-shift: 0.29652deg` | `2adb224e…` |
| File Uploader - Prizm | `drag-and-drop-file-uploader` | `data-build="63cb37ee"` | `--tint-shift: 0.62510deg` | `7e9ca264…` |
| Calendar Picker - Prizm | `color-coded-calendar-date-picker` | `data-build="f841762a"` | `--tint-shift: 0.39658deg` | `213cc100…` |
| Icon System - Prizm | `interactive-svg-icon-system` | `data-build="076435a3"` | `--tint-shift: 0.07843deg` | `fad6fef1…` |
| SaaS Dashboard - Prizm | `saas-dashboard-starter` | `data-build="ebfa8ec7"` | `--tint-shift: 0.66311deg` | `0de38355…` |
| Developer Portfolio - Prizm | `developer-portfolio-website` | `data-build="b162166f"` | `--tint-shift: 0.95503deg` | `7a89f66d…` |
| Storefront - Prizm | `e-commerce-storefront` | `data-build="3cf150b8"` | `--tint-shift: 0.47800deg` | `dc5be022…` |
| Docs Portal - Prizm | `technical-documentation-portal` | `data-build="c0357bf1"` | `--tint-shift: 0.30609deg` | `7c849d73…` |
| Landing Page - Prizm | `startup-landing-page` | `data-build="889de94d"` | `--tint-shift: 0.50253deg` | `d6f590ff…` |
| Admin Panel - Prizm | `admin-panel-starter` | `data-build="4e6a756a"` | `--tint-shift: 0.99722deg` | `8031f240…` |
| Blog Platform - Prizm | `personal-blog-publishing-platform` | `data-build="9bf196d9"` | `--tint-shift: 0.01273deg` | `07c52a4b…` |
| Agency Website - Prizm | `agency-website-starter` | `data-build="81ed63a5"` | `--tint-shift: 0.18405deg` | `fd15edc7…` |
| Project Board - Prizm | `project-management-dashboard` | `data-build="5f229a3a"` | `--tint-shift: 0.03226deg` | `e6957590…` |
| Account Portal - Prizm | `authentication-user-portal` | `data-build="4a71b5b5"` | `--tint-shift: 0.66069deg` | `6e47b6d7…` |
| Studio Portfolio - Prizm | `creative-studio-portfolio` | `data-build="6a7c3c6f"` | `--tint-shift: 0.26831deg` | `285f8c6d…` |
| Reporting Portal - Prizm | `analytics-reporting-portal` | `data-build="23b12e14"` | `--tint-shift: 0.14228deg` | `3409c3ae…` |
| React Vite Starter - Prizm | `react-vite-application-starter` | `data-build="60977309"` | `--tint-shift: 0.38121deg` | `736ad97b…` |
| Nextjs Starter - Prizm | `next-js-full-stack-starter` | `data-build="51e6019c"` | `--tint-shift: 0.28188deg` | `eb6be246…` |
| Tailwind Starter - Prizm | `tailwind-css-design-starter` | `data-build="8b1e23d1"` | `--tint-shift: 0.08273deg` | `66506dd3…` |

This table is generated from the item IDs; regenerate it when items are added.
