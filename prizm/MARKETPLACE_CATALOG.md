# Marketplace catalog

_Generated from `src/data/marketplaceCatalog.ts` by `node tools/gen-marketplace-doc.mjs`. Edit the data file, not this one._

The canonical catalog is the 120-product list the owner supplied on 2026-12-10: eight categories, 15 products each. Names and descriptions are copied word for word. 60 of the 120 ship today through an existing portal bundle; the rest are listed in the Marketplace as **Planned** with no price and no buy button.

## Status meanings

| Status | Shown as | Meaning |
|---|---|---|
| cataloged | Planned | In the catalog only. No files exist. |
| designed | Designed | Spec and API written, no working code. |
| in-development | In development | Code started, not usable yet. |
| implemented | Built, not yet tested | Works, but not covered by tests. |
| tested | Tested, not yet released | Tested, not on sale yet. |
| published | Available | Downloadable from the portal today. "Gaps" lists what the bundle still lacks compared with the description. |

Pricing: existing bundles keep their current one-off prices and are included with Pro. Planned products have no price until the owner approves one.

## Components (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Advanced Color Picker | `advanced-color-picker` | Available | `advanced-color-picker` |  | Interactive color picker supporting HEX, RGB, HSL, HSV, LAB, LCH, OKLab, and OKLCH. Includes alpha controls, hue sliders, saturation controls, and live color previews. |
| 2 | Typography Scale Generator | `typography-scale-generator` | Available | `typography-scale-generator` |  | Configurable typography system with modular scale ratios, responsive font sizing, and automatic CSS clamp() generation. |
| 3 | Spacing & Sizing System | `spacing-sizing-system` | Available | `spacing-sizing-system` |  | Reusable spacing, sizing, padding, margin, and radius controls with customizable design-token output. |
| 4 | Notification & Toast System | `notification-toast-system` | Available | `notification-toast-system` |  | Accessible notification component supporting success, warning, error, and informational messages with stacking, animations, and dismissal. |
| 5 | Advanced Data Table | `advanced-data-table` | Available | `advanced-data-table` |  | Interactive data table with sorting, filtering, pagination, column visibility, row selection, and responsive layouts. |
| 6 | Modal & Dialog System | `modal-dialog-system` | Available | `modal-dialog-system` |  | Customizable modal components with keyboard navigation, focus management, backdrop controls, animations, and nested dialogs. |
| 7 | Dropdown & Command Menu | `dropdown-command-menu` | Available | `dropdown-command-menu` |  | Keyboard-accessible dropdown menus and command interfaces with search, nested options, shortcuts, and customizable actions. |
| 8 | Skeleton & Loading Components | `skeleton-loading-components` | Available | `skeleton-loading-components` |  | Collection of loading indicators, skeleton screens, progress bars, and animated placeholders for different interface elements. |
| 9 | Responsive Navigation System | `responsive-navigation-system` | Available | `responsive-navigation-system` |  | Configurable navigation bars, sidebars, mobile menus, breadcrumbs, and expandable navigation groups. |
| 10 | Multi-Step Form Wizard | `multi-step-form-wizard` | Available | `multi-step-form-wizard` |  | Form component supporting multiple steps, field validation, conditional questions, progress tracking, and submission handling. |
| 11 | Tooltip & Popover System | `tooltip-popover-system` | Available | `tooltip-popover-system` |  | Lightweight contextual overlays with positioning, hover and click triggers, animations, and accessibility support. |
| 12 | Interactive Chart Components | `interactive-chart-components` | Available | `interactive-chart-components` |  | Reusable line, bar, area, scatter, and pie charts with tooltips, legends, responsive scaling, and customizable colors. |
| 13 | Drag-and-Drop File Uploader | `drag-and-drop-file-uploader` | Available | `drag-and-drop-file-uploader` |  | File upload interface with drag-and-drop support, previews, validation, progress indicators, and configurable file restrictions. |
| 14 | Color-Coded Calendar & Date Picker | `color-coded-calendar-date-picker` | Available | `color-coded-calendar-date-picker` |  | Interactive calendar component supporting date ranges, custom events, disabled dates, and semantic color indicators. |
| 15 | Interactive SVG Icon System | `interactive-svg-icon-system` | Available | `interactive-svg-icon-system` |  | Customizable icon component with adjustable stroke width, dimensions, colors, animation states, and SVG export support. |

## Templates (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | SaaS Dashboard Starter | `saas-dashboard-starter` | Available | `saas-dashboard-starter` |  | Responsive dashboard featuring navigation, analytics cards, charts, activity feeds, and configurable design tokens. |
| 2 | Developer Portfolio Website | `developer-portfolio-website` | Available | `developer-portfolio-website` |  | Personal portfolio template with project galleries, skills, experience, contact sections, and responsive layouts. |
| 3 | E-Commerce Storefront | `e-commerce-storefront` | Available | `e-commerce-storefront` |  | Complete storefront interface with product listings, filtering, product details, shopping cart, and checkout layouts. |
| 4 | Technical Documentation Portal | `technical-documentation-portal` | Available | `technical-documentation-portal` |  | Searchable documentation website with categorized navigation, code examples, version switching, and customizable themes. |
| 5 | Startup Landing Page | `startup-landing-page` | Available | `startup-landing-page` |  | Conversion-focused landing page with hero sections, feature grids, pricing tables, testimonials, and calls to action. |
| 6 | Admin Panel Starter | `admin-panel-starter` | Available | `admin-panel-starter` |  | Administrative dashboard with user management, data tables, analytics, settings pages, and reusable interface components. |
| 7 | Personal Blog & Publishing Platform | `personal-blog-publishing-platform` | Available | `personal-blog-publishing-platform` |  | Modern blog template with article layouts, categories, tags, search, author profiles, and reading progress indicators. |
| 8 | Agency Website Starter | `agency-website-starter` | Available | `agency-website-starter` |  | Professional agency website featuring service descriptions, portfolio galleries, case studies, testimonials, and inquiry forms. |
| 9 | Project Management Dashboard | `project-management-dashboard` | Available | `project-management-dashboard` |  | Task and project management interface with Kanban boards, timelines, project details, and team activity. |
| 10 | Authentication & User Portal | `authentication-user-portal` | Available | `authentication-user-portal` |  | Complete authentication interface with login, registration, password recovery, account settings, and profile management. |
| 11 | Creative Studio Portfolio | `creative-studio-portfolio` | Available | `creative-studio-portfolio` |  | Visual portfolio template for designers and creative professionals with image galleries, project showcases, and presentation layouts. |
| 12 | React + Vite Application Starter | `react-vite-application-starter` | Available | `react-vite-application-starter` |  | Structured React and TypeScript project with routing, reusable components, state management, and development configuration. |
| 13 | Next.js Full-Stack Starter | `next-js-full-stack-starter` | Available | `next-js-full-stack-starter` |  | Next.js application foundation with reusable layouts, API integration, authentication scaffolding, and optimized page rendering. |
| 14 | Tailwind CSS Design Starter | `tailwind-css-design-starter` | Available | `tailwind-css-design-starter` |  | Configurable frontend starter with Tailwind CSS, semantic design tokens, responsive layouts, and reusable UI patterns. |
| 15 | Analytics & Reporting Portal | `analytics-reporting-portal` | Available | `analytics-reporting-portal` |  | Data visualization template featuring interactive charts, reporting tables, date filters, export controls, and configurable dashboards. |

## Snippets (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Universal Color Conversion Functions | `universal-color-conversion-functions` | Available | `universal-color-conversion-functions` |  | Lightweight utilities for converting between HEX, RGB, HSL, HSV, LAB, LCH, OKLab, and OKLCH color spaces. |
| 2 | Color Difference Calculator | `color-difference-calculator` | Available | `color-difference-calculator` |  | Implements CIE76, CIE94, and CIEDE2000 color difference calculations for perceptual color comparison. |
| 3 | Palette Generation Algorithm | `palette-generation-algorithm` | Available | `palette-generation-algorithm` |  | Generates complementary, analogous, triadic, tetradic, and custom color palettes from a single seed color. |
| 4 | WCAG Contrast Calculation Utility | `wcag-contrast-calculation-utility` | Available | `wcag-contrast-calculation-utility` |  | Calculates relative luminance and contrast ratios, evaluates WCAG AA/AAA compliance, and identifies accessible foreground combinations. |
| 5 | CSS Token Parser | `css-token-parser` | Available | `css-token-parser` |  | Extracts CSS custom properties, groups semantic tokens, and converts them into structured JavaScript or JSON objects. |
| 6 | Theme Management Utility | `theme-management-utility` | Available | `prizm-theme-toggle` | Custom themes (light, dark and system work today). | Handles light, dark, system, and custom themes with persistent preferences and flash-free initialization. |
| 7 | Responsive Breakpoint Manager | `responsive-breakpoint-manager` | Available | `responsive-breakpoint-manager` |  | Provides centralized breakpoint definitions, viewport detection, and responsive state utilities. |
| 8 | SVG Optimization Utility | `svg-optimization-utility` | Available | `svg-optimization-utility` |  | Cleans SVG markup, removes unnecessary metadata, simplifies attributes, and prepares assets for production use. |
| 9 | Clipboard Management Utility | `clipboard-management-utility` | Available | `clipboard-management-utility` |  | Provides cross-browser clipboard operations for text, HTML, images, and formatted code with fallback support. |
| 10 | Image Metadata Extractor | `image-metadata-extractor` | Available | `image-metadata-extractor` |  | Retrieves image dimensions, MIME types, file sizes, EXIF metadata where available, and other image properties. |
| 11 | Debounce & Throttle Toolkit | `debounce-throttle-toolkit` | Available | `debounce-throttle-toolkit` |  | Reusable timing utilities for controlling high-frequency events such as search inputs, scrolling, resizing, and pointer movement. |
| 12 | Local Storage State Manager | `local-storage-state-manager` | Available | `local-storage-state-manager` |  | Provides structured local storage access with JSON serialization, expiration, validation, and change synchronization. |
| 13 | Bézier Curve Utility | `bezier-curve-utility` | Available | `bezier-curve-utility` |  | Provides cubic Bézier calculations, easing functions, curve evaluation, and interpolation for animations and vector interfaces. |
| 14 | CSS Animation Presets | `css-animation-presets` | Available | `css-animation-presets` |  | Collection of reusable transitions, keyframes, hover effects, entrance animations, and reduced-motion-aware animation utilities. |
| 15 | Design Token JSON Transformer | `design-token-json-transformer` | Available | `prizm-w3c-token-exporter` | JavaScript object output. | Converts structured design tokens into CSS variables, SCSS maps, JavaScript objects, and W3C DTCG-compatible JSON. |

## CLI Tools (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Prizm Init CLI | `prizm-init-cli` | Available | `prizm-init-cli` |  | Generates ready-to-use application starters with configurable frameworks, languages, styling systems, and project structures. |
| 2 | Token Sync CLI | `token-sync-cli` | Available | `prizm-token-sync-cli` |  | Converts W3C DTCG design-token files into CSS, SCSS, Tailwind, and other supported formats. |
| 3 | Contrast Gatekeeper CLI | `contrast-gatekeeper-cli` | Available | `prizm-a11y-audit-cli` |  | Audits foreground and background color combinations and fails local builds or CI workflows when accessibility thresholds are violated. |
| 4 | Theme Generator CLI | `theme-generator-cli` | Available | `theme-generator-cli` |  | Generates complete light, dark, and custom themes from a base palette with configurable semantic color roles. |
| 5 | SVG Optimizer CLI | `svg-optimizer-cli` | Available | `svg-optimizer-cli` |  | Batch-processes SVG files, removes redundant metadata, optimizes markup, and reduces file sizes. |
| 6 | Palette Extractor CLI | `palette-extractor-cli` | Available | `palette-extractor-cli` |  | Extracts dominant colors from local images and generates corresponding palette files in HEX, RGB, and OKLCH formats. |
| 7 | Design Token Validator CLI | `design-token-validator-cli` | Available | `design-token-validator-cli` |  | Validates token files against naming conventions, data types, required properties, and supported design-token specifications. |
| 8 | CSS Analyzer CLI | `css-analyzer-cli` | Available | `css-analyzer-cli` |  | Scans stylesheets for unused declarations, duplicate rules, oversized selectors, and potential maintainability problems. |
| 9 | Design Token Diff CLI | `design-token-diff-cli` | Available | `design-token-diff-cli` |  | Compares two design-token files and reports added, removed, and modified tokens with optional machine-readable output. |
| 10 | Prizm Export CLI | `prizm-export-cli` | Available | `prizm-export-cli` |  | Converts .prizm project files into standalone CSS, SCSS, JSON, SVG, and other supported export formats. |
| 11 | Dependency Audit CLI | `dependency-audit-cli` | Available | `dependency-audit-cli` |  | Inspects project dependencies, identifies outdated packages, detects known vulnerabilities through supported audit sources, and generates reports. |
| 12 | Image Batch Converter CLI | `image-batch-converter-cli` | Available | `image-batch-converter-cli` |  | Converts images between supported formats, resizes dimensions, optimizes output, and processes entire directories. |
| 13 | CSS Prefix & Compatibility CLI | `css-prefix-compatibility-cli` | Available | `css-prefix-compatibility-cli` |  | Processes stylesheets for configured browser compatibility targets and generates appropriately transformed CSS. |
| 14 | Component Generator CLI | `component-generator-cli` | Available | `component-generator-cli` |  | Creates reusable frontend components with configurable naming conventions, file structures, stylesheets, and framework targets. |
| 15 | Accessibility Audit CLI | `accessibility-audit-cli` | Available | `accessibility-audit-cli` |  | Scans supported HTML and frontend project files for accessibility issues involving contrast, semantic markup, labels, and ARIA usage. |

## Libraries (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Prizm Color SDK | `prizm-color-sdk` | Planned |  |  | Comprehensive color manipulation library supporting conversions, color harmonies, interpolation, palettes, and perceptual color calculations. |
| 2 | Prizm Palette Engine | `prizm-palette-engine` | Planned |  |  | Generates, analyzes, grades, and manipulates color palettes using configurable harmony rules and accessibility criteria. |
| 3 | Prizm Design Tokens SDK | `prizm-design-tokens-sdk` | Planned |  |  | Reads, writes, validates, and transforms structured design tokens across CSS, SCSS, JSON, and supported framework formats. |
| 4 | Prizm Accessibility Toolkit | `prizm-accessibility-toolkit` | Planned |  |  | Provides contrast calculations, WCAG compliance checks, color vision deficiency simulations, and accessibility evaluation utilities. |
| 5 | Prizm Theme Engine | `prizm-theme-engine` | Planned |  |  | Manages semantic themes, custom color schemes, light and dark modes, and dynamic theme switching across applications. |
| 6 | Prizm Gradient Engine | `prizm-gradient-engine` | Planned |  |  | Creates linear, radial, conic, and mesh gradients with configurable stops, interpolation methods, and CSS export. |
| 7 | Prizm Image Processing SDK | `prizm-image-processing-sdk` | Planned |  |  | Provides browser-compatible image resizing, cropping, color extraction, format conversion, and basic image transformations. |
| 8 | Prizm SVG Toolkit | `prizm-svg-toolkit` | Planned |  |  | Provides SVG parsing, manipulation, element creation, path utilities, transformations, and serialization. |
| 9 | Prizm Typography Engine | `prizm-typography-engine` | Planned |  |  | Generates modular type scales, fluid typography, font pairings, responsive text sizing, and CSS typography tokens. |
| 10 | Prizm UI Utilities | `prizm-ui-utilities` | Planned |  |  | Shared frontend utilities for component state, DOM interactions, event handling, accessibility, and common interface behaviors. |
| 11 | Prizm React Toolkit | `prizm-react-toolkit` | Planned |  |  | Collection of reusable React hooks and components for themes, color management, design tokens, and interface state. |
| 12 | Prizm Vue Toolkit | `prizm-vue-toolkit` | Planned |  |  | Vue composables and components for color manipulation, palette management, theme switching, and design-token integration. |
| 13 | Prizm Animation Library | `prizm-animation-library` | Planned |  |  | Lightweight animation utilities for transitions, easing, interpolation, motion effects, and interactive interface behavior. |
| 14 | Prizm CSS Utilities | `prizm-css-utilities` | Planned |  |  | Reusable CSS functions, custom properties, layout helpers, responsive utilities, and styling primitives. |
| 15 | Prizm File SDK | `prizm-file-sdk` | Planned |  |  | Reads, validates, creates, and exports Prizm project files, including project metadata, assets, workspace configurations, and version information. |

## Design Systems (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Prizm Daylight Design System | `prizm-daylight-design-system` | Planned |  |  | Light-first design system featuring clean surfaces, semantic colors, accessible contrast, typography scales, and reusable interface components. |
| 2 | Prizm Graphite Design System | `prizm-graphite-design-system` | Planned |  |  | Dark interface system with layered surfaces, muted borders, high-contrast typography, and customizable accent colors. |
| 3 | Prizm Midnight Design System | `prizm-midnight-design-system` | Planned |  |  | Deep dark theme designed for developer tools, IDEs, dashboards, and applications requiring reduced visual brightness. |
| 4 | Prizm Aurora Design System | `prizm-aurora-design-system` | Planned |  |  | Colorful interface system featuring gradient accents, vibrant semantic colors, translucent surfaces, and expressive visual elements. |
| 5 | Prizm Minimal Design System | `prizm-minimal-design-system` | Planned |  |  | Restrained interface framework built around typography, whitespace, subtle borders, and minimal decorative styling. |
| 6 | Prizm Enterprise Design System | `prizm-enterprise-design-system` | Planned |  |  | Structured design system for professional applications with comprehensive components, consistent spacing, data visualization, and accessibility guidelines. |
| 7 | Prizm SaaS Design System | `prizm-saas-design-system` | Planned |  |  | Ready-to-use design language for SaaS applications with dashboards, pricing layouts, account interfaces, and reusable navigation patterns. |
| 8 | Prizm Dashboard Design System | `prizm-dashboard-design-system` | Planned |  |  | Specialized system for analytics and administrative interfaces with data tables, charts, status indicators, and information hierarchy. |
| 9 | Prizm Accessible Design System | `prizm-accessible-design-system` | Planned |  |  | Accessibility-focused design system with WCAG-conscious palettes, keyboard navigation, semantic components, and reduced-motion support. |
| 10 | Prizm Material Design Adaptation | `prizm-material-design-adaptation` | Planned |  |  | Customizable design-token implementation inspired by material-style surfaces, elevation, motion, and component conventions. |
| 11 | Prizm Glass Design System | `prizm-glass-design-system` | Planned |  |  | Translucent interface styling with layered backgrounds, controlled blur, subtle borders, and adaptable color treatments. |
| 12 | Prizm Brutalist Design System | `prizm-brutalist-design-system` | Planned |  |  | Bold interface language featuring strong typography, high-contrast palettes, hard edges, prominent borders, and unconventional layouts. |
| 13 | Prizm Neumorphic Design System | `prizm-neumorphic-design-system` | Planned |  |  | Soft-depth visual system with carefully controlled highlights, shadows, surfaces, and accessible interaction states. |
| 14 | Prizm Editorial Design System | `prizm-editorial-design-system` | Planned |  |  | Typography-focused system for publishing platforms, portfolios, documentation, and content-heavy websites. |
| 15 | Prizm Creative Studio Design System | `prizm-creative-studio-design-system` | Planned |  |  | Flexible visual framework for creative applications with customizable workspaces, tool panels, canvas layouts, and design controls. |

## Extensions (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Prizm Color Inspector | `prizm-color-inspector` | Planned |  |  | Browser extension that identifies colors on webpages, displays color values in multiple formats, and allows users to save extracted colors. |
| 2 | Prizm Palette Capture | `prizm-palette-capture` | Planned |  |  | Captures colors from selected webpage elements and automatically organizes them into reusable palettes. |
| 3 | Prizm Contrast Checker | `prizm-contrast-checker` | Planned |  |  | Inspects webpage foreground and background combinations and highlights potential WCAG contrast violations. |
| 4 | Prizm CSS Token Inspector | `prizm-css-token-inspector` | Planned |  |  | Displays CSS custom properties, semantic tokens, and computed styles for selected webpage elements. |
| 5 | Prizm Theme Previewer | `prizm-theme-previewer` | Planned |  |  | Applies custom color themes to supported webpages and previews design-token changes without manually editing stylesheets. |
| 6 | Prizm Gradient Inspector | `prizm-gradient-inspector` | Planned |  |  | Identifies CSS gradients on webpages and displays their stops, angles, and generated CSS. |
| 7 | Prizm Font Inspector | `prizm-font-inspector` | Planned |  |  | Detects typography properties, font families, weights, sizes, and line heights used by webpage elements. |
| 8 | Prizm Spacing Inspector | `prizm-spacing-inspector` | Planned |  |  | Visualizes margins, padding, gaps, dimensions, and layout spacing for selected DOM elements. |
| 9 | Prizm Component Inspector | `prizm-component-inspector` | Planned |  |  | Inspects webpage elements and displays their HTML structure, CSS properties, and reusable component information. |
| 10 | Prizm SVG Downloader | `prizm-svg-downloader` | Planned |  |  | Detects SVG graphics on webpages and allows users to inspect, download, and export supported SVG assets. |
| 11 | Prizm Image Palette Extractor | `prizm-image-palette-extractor` | Planned |  |  | Extracts color palettes from images displayed on webpages and saves them to the user's Prizm library. |
| 12 | Prizm Design Token Exporter | `prizm-design-token-exporter` | Planned |  |  | Collects selected CSS variables from webpages and exports them as JSON, CSS, SCSS, or DTCG-compatible tokens. |
| 13 | Prizm Developer Tools Integration | `prizm-developer-tools-integration` | Planned |  |  | Adds Prizm utilities to browser developer tools for inspecting colors, typography, spacing, and design tokens. |
| 14 | Prizm Screenshot Analyzer | `prizm-screenshot-analyzer` | Planned |  |  | Captures webpage screenshots and extracts dominant colors, visual patterns, and basic design information. |
| 15 | Prizm Workspace Connector | `prizm-workspace-connector` | Planned |  |  | Connects supported browser development workflows to the Prizm desktop application for opening inspected resources and transferring assets. |

## Assets (15)

| # | Product | Id | Status | Bundle | Gaps | Description |
|---|---|---|---|---|---|---|
| 1 | Prizm Icon Collection | `prizm-icon-collection` | Planned |  |  | Extensive collection of customizable SVG icons covering interface controls, navigation, development tools, file types, and common application actions. |
| 2 | Minimal Interface Icon Pack | `minimal-interface-icon-pack` | Planned |  |  | Consistent outline icon collection designed for dashboards, websites, applications, and developer interfaces. |
| 3 | Gradient Background Collection | `gradient-background-collection` | Planned |  |  | Ready-to-use linear, radial, mesh, and conic gradient backgrounds with CSS and image exports. |
| 4 | Abstract SVG Shape Collection | `abstract-svg-shape-collection` | Planned |  |  | Customizable geometric and organic SVG shapes suitable for backgrounds, illustrations, decorative sections, and interface elements. |
| 5 | Website Background Pattern Pack | `website-background-pattern-pack` | Planned |  |  | Repeating SVG and CSS patterns including grids, dots, waves, lines, and geometric arrangements. |
| 6 | Modern UI Illustration Pack | `modern-ui-illustration-pack` | Planned |  |  | Editable vector illustrations for onboarding screens, empty states, feature sections, and product presentations. |
| 7 | Device Mockup Collection | `device-mockup-collection` | Planned |  |  | Browser windows, desktop monitors, laptops, tablets, and mobile-device frames for presenting interface designs. |
| 8 | Dashboard Chart Asset Pack | `dashboard-chart-asset-pack` | Planned |  |  | Reusable chart illustrations, graph backgrounds, data visualization elements, and presentation-ready graphics. |
| 9 | Typography Pairing Collection | `typography-pairing-collection` | Planned |  |  | Curated font combinations with sample layouts, hierarchy demonstrations, and typography recommendations. |
| 10 | Color Palette Collection | `color-palette-collection` | Planned |  |  | Curated collections of complementary, monochromatic, analogous, and experimental palettes with exportable color values. |
| 11 | UI Texture & Noise Pack | `ui-texture-noise-pack` | Planned |  |  | Subtle grain, paper, noise, and texture overlays for adding depth to digital interfaces and backgrounds. |
| 12 | Web Design Section Collection | `web-design-section-collection` | Planned |  |  | Reusable hero sections, feature layouts, pricing sections, testimonials, footers, and other website composition assets. |
| 13 | Animated SVG Collection | `animated-svg-collection` | Planned |  |  | Lightweight animated SVG elements including loaders, decorative illustrations, icons, and interactive visual effects. |
| 14 | 3D Interface Illustration Pack | `3d-interface-illustration-pack` | Planned |  |  | Rendered and editable 3D-style objects, abstract shapes, devices, and decorative assets for digital products. |
| 15 | Prizm Brand Asset Collection | `prizm-brand-asset-collection` | Planned |  |  | Official Prizm logos, icons, wordmarks, brand colors, typography references, and approved promotional graphics. |

## Earlier releases (not part of the 120)

These portal bundles existed before the catalog. They stay on sale under "Earlier releases" so past buyers keep access, and they do not count toward the 120. Each is a candidate starting point for a catalog product:

| Bundle id | Could feed |
|---|---|
| `prizm-swatch-studio` | Advanced Color Picker |
| `prizm-color-wheel-widget` | Advanced Color Picker, Palette Generation Algorithm |
| `prizm-gradient-css-card` | Prizm Gradient Engine |
| `prizm-wcag-contrast-matrix` | WCAG Contrast Calculation Utility, Prizm Accessibility Toolkit |
| `prizm-react-hooks-pack` | Prizm React Toolkit |
| `prizm-css-vars-engine` | Prizm Color SDK |
| `prizm-tailwind-v4-plugin` | Tailwind CSS Design Starter, Token Sync CLI |
| `prizm-cvd-filter-lib` | Prizm Accessibility Toolkit |
| `prizm-badge-system-kit` | Prizm UI Utilities |
| `prizm-image-palette-extractor` | Palette Extractor CLI, Prizm Image Palette Extractor |
