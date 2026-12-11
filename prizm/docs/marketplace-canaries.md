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

This table is generated from the item IDs; regenerate it when items are added.
