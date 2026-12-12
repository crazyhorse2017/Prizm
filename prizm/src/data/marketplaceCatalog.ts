import type { PortalCategory } from '../types/prizm.ts';

/**
 * The canonical Prizm Marketplace: exactly 120 products, 15 per category, with the
 * names and descriptions the owner supplied on 2026-12-10. Public metadata only;
 * paid source files stay server-side in src/worker/portalCatalog.ts.
 * See MARKETPLACE_CATALOG.md for the status of each product.
 */

export type MarketplaceStatus =
  | 'cataloged'
  | 'designed'
  | 'in-development'
  | 'implemented'
  | 'tested'
  | 'published';

export interface MarketplaceProduct {
  id: string;
  name: string;
  category: PortalCategory;
  description: string;
  status: MarketplaceStatus;
  /** Id of the existing portal bundle that ships this product, when there is one. */
  liveItemId?: string;
  /** What the live bundle does not cover yet, compared with the description. */
  gaps?: string;
}

export const MARKETPLACE_CATEGORIES: ReadonlyArray<{ id: PortalCategory; label: string; singular: string }> = [
  { id: 'component', label: 'Components', singular: 'Component' },
  { id: 'template', label: 'Templates', singular: 'Template' },
  { id: 'snippet', label: 'Snippets', singular: 'Snippet' },
  { id: 'cli', label: 'CLI Tools', singular: 'CLI Tool' },
  { id: 'library', label: 'Libraries', singular: 'Library' },
  { id: 'design-system', label: 'Design Systems', singular: 'Design System' },
  { id: 'extension', label: 'Extensions', singular: 'Extension' },
  { id: 'asset', label: 'Assets', singular: 'Asset' },
];

export const MARKETPLACE_STATUS_LABELS: Record<MarketplaceStatus, string> = {
  cataloged: 'Planned',
  designed: 'Designed',
  'in-development': 'In development',
  implemented: 'Built, not yet tested',
  tested: 'Tested, not yet released',
  published: 'Available',
};

/** [name, description] */
type Entry = readonly [string, string];

const SOURCE: Record<PortalCategory, readonly Entry[]> = {
  component: [
    ['Advanced Color Picker', 'Interactive color picker supporting HEX, RGB, HSL, HSV, LAB, LCH, OKLab, and OKLCH. Includes alpha controls, hue sliders, saturation controls, and live color previews.'],
    ['Typography Scale Generator', 'Configurable typography system with modular scale ratios, responsive font sizing, and automatic CSS clamp() generation.'],
    ['Spacing & Sizing System', 'Reusable spacing, sizing, padding, margin, and radius controls with customizable design-token output.'],
    ['Notification & Toast System', 'Accessible notification component supporting success, warning, error, and informational messages with stacking, animations, and dismissal.'],
    ['Advanced Data Table', 'Interactive data table with sorting, filtering, pagination, column visibility, row selection, and responsive layouts.'],
    ['Modal & Dialog System', 'Customizable modal components with keyboard navigation, focus management, backdrop controls, animations, and nested dialogs.'],
    ['Dropdown & Command Menu', 'Keyboard-accessible dropdown menus and command interfaces with search, nested options, shortcuts, and customizable actions.'],
    ['Skeleton & Loading Components', 'Collection of loading indicators, skeleton screens, progress bars, and animated placeholders for different interface elements.'],
    ['Responsive Navigation System', 'Configurable navigation bars, sidebars, mobile menus, breadcrumbs, and expandable navigation groups.'],
    ['Multi-Step Form Wizard', 'Form component supporting multiple steps, field validation, conditional questions, progress tracking, and submission handling.'],
    ['Tooltip & Popover System', 'Lightweight contextual overlays with positioning, hover and click triggers, animations, and accessibility support.'],
    ['Interactive Chart Components', 'Reusable line, bar, area, scatter, and pie charts with tooltips, legends, responsive scaling, and customizable colors.'],
    ['Drag-and-Drop File Uploader', 'File upload interface with drag-and-drop support, previews, validation, progress indicators, and configurable file restrictions.'],
    ['Color-Coded Calendar & Date Picker', 'Interactive calendar component supporting date ranges, custom events, disabled dates, and semantic color indicators.'],
    ['Interactive SVG Icon System', 'Customizable icon component with adjustable stroke width, dimensions, colors, animation states, and SVG export support.'],
  ],
  template: [
    ['SaaS Dashboard Starter', 'Responsive dashboard featuring navigation, analytics cards, charts, activity feeds, and configurable design tokens.'],
    ['Developer Portfolio Website', 'Personal portfolio template with project galleries, skills, experience, contact sections, and responsive layouts.'],
    ['E-Commerce Storefront', 'Complete storefront interface with product listings, filtering, product details, shopping cart, and checkout layouts.'],
    ['Technical Documentation Portal', 'Searchable documentation website with categorized navigation, code examples, version switching, and customizable themes.'],
    ['Startup Landing Page', 'Conversion-focused landing page with hero sections, feature grids, pricing tables, testimonials, and calls to action.'],
    ['Admin Panel Starter', 'Administrative dashboard with user management, data tables, analytics, settings pages, and reusable interface components.'],
    ['Personal Blog & Publishing Platform', 'Modern blog template with article layouts, categories, tags, search, author profiles, and reading progress indicators.'],
    ['Agency Website Starter', 'Professional agency website featuring service descriptions, portfolio galleries, case studies, testimonials, and inquiry forms.'],
    ['Project Management Dashboard', 'Task and project management interface with Kanban boards, timelines, project details, and team activity.'],
    ['Authentication & User Portal', 'Complete authentication interface with login, registration, password recovery, account settings, and profile management.'],
    ['Creative Studio Portfolio', 'Visual portfolio template for designers and creative professionals with image galleries, project showcases, and presentation layouts.'],
    ['React + Vite Application Starter', 'Structured React and TypeScript project with routing, reusable components, state management, and development configuration.'],
    ['Next.js Full-Stack Starter', 'Next.js application foundation with reusable layouts, API integration, authentication scaffolding, and optimized page rendering.'],
    ['Tailwind CSS Design Starter', 'Configurable frontend starter with Tailwind CSS, semantic design tokens, responsive layouts, and reusable UI patterns.'],
    ['Analytics & Reporting Portal', 'Data visualization template featuring interactive charts, reporting tables, date filters, export controls, and configurable dashboards.'],
  ],
  snippet: [
    ['Universal Color Conversion Functions', 'Lightweight utilities for converting between HEX, RGB, HSL, HSV, LAB, LCH, OKLab, and OKLCH color spaces.'],
    ['Color Difference Calculator', 'Implements CIE76, CIE94, and CIEDE2000 color difference calculations for perceptual color comparison.'],
    ['Palette Generation Algorithm', 'Generates complementary, analogous, triadic, tetradic, and custom color palettes from a single seed color.'],
    ['WCAG Contrast Calculation Utility', 'Calculates relative luminance and contrast ratios, evaluates WCAG AA/AAA compliance, and identifies accessible foreground combinations.'],
    ['CSS Token Parser', 'Extracts CSS custom properties, groups semantic tokens, and converts them into structured JavaScript or JSON objects.'],
    ['Theme Management Utility', 'Handles light, dark, system, and custom themes with persistent preferences and flash-free initialization.'],
    ['Responsive Breakpoint Manager', 'Provides centralized breakpoint definitions, viewport detection, and responsive state utilities.'],
    ['SVG Optimization Utility', 'Cleans SVG markup, removes unnecessary metadata, simplifies attributes, and prepares assets for production use.'],
    ['Clipboard Management Utility', 'Provides cross-browser clipboard operations for text, HTML, images, and formatted code with fallback support.'],
    ['Image Metadata Extractor', 'Retrieves image dimensions, MIME types, file sizes, EXIF metadata where available, and other image properties.'],
    ['Debounce & Throttle Toolkit', 'Reusable timing utilities for controlling high-frequency events such as search inputs, scrolling, resizing, and pointer movement.'],
    ['Local Storage State Manager', 'Provides structured local storage access with JSON serialization, expiration, validation, and change synchronization.'],
    ['Bézier Curve Utility', 'Provides cubic Bézier calculations, easing functions, curve evaluation, and interpolation for animations and vector interfaces.'],
    ['CSS Animation Presets', 'Collection of reusable transitions, keyframes, hover effects, entrance animations, and reduced-motion-aware animation utilities.'],
    ['Design Token JSON Transformer', 'Converts structured design tokens into CSS variables, SCSS maps, JavaScript objects, and W3C DTCG-compatible JSON.'],
  ],
  cli: [
    ['Prizm Init CLI', 'Generates ready-to-use application starters with configurable frameworks, languages, styling systems, and project structures.'],
    ['Token Sync CLI', 'Converts W3C DTCG design-token files into CSS, SCSS, Tailwind, and other supported formats.'],
    ['Contrast Gatekeeper CLI', 'Audits foreground and background color combinations and fails local builds or CI workflows when accessibility thresholds are violated.'],
    ['Theme Generator CLI', 'Generates complete light, dark, and custom themes from a base palette with configurable semantic color roles.'],
    ['SVG Optimizer CLI', 'Batch-processes SVG files, removes redundant metadata, optimizes markup, and reduces file sizes.'],
    ['Palette Extractor CLI', 'Extracts dominant colors from local images and generates corresponding palette files in HEX, RGB, and OKLCH formats.'],
    ['Design Token Validator CLI', 'Validates token files against naming conventions, data types, required properties, and supported design-token specifications.'],
    ['CSS Analyzer CLI', 'Scans stylesheets for unused declarations, duplicate rules, oversized selectors, and potential maintainability problems.'],
    ['Design Token Diff CLI', 'Compares two design-token files and reports added, removed, and modified tokens with optional machine-readable output.'],
    ['Prizm Export CLI', 'Converts .prizm project files into standalone CSS, SCSS, JSON, SVG, and other supported export formats.'],
    ['Dependency Audit CLI', 'Inspects project dependencies, identifies outdated packages, detects known vulnerabilities through supported audit sources, and generates reports.'],
    ['Image Batch Converter CLI', 'Converts images between supported formats, resizes dimensions, optimizes output, and processes entire directories.'],
    ['CSS Prefix & Compatibility CLI', 'Processes stylesheets for configured browser compatibility targets and generates appropriately transformed CSS.'],
    ['Component Generator CLI', 'Creates reusable frontend components with configurable naming conventions, file structures, stylesheets, and framework targets.'],
    ['Accessibility Audit CLI', 'Scans supported HTML and frontend project files for accessibility issues involving contrast, semantic markup, labels, and ARIA usage.'],
  ],
  library: [
    ['Prizm Color SDK', 'Comprehensive color manipulation library supporting conversions, color harmonies, interpolation, palettes, and perceptual color calculations.'],
    ['Prizm Palette Engine', 'Generates, analyzes, grades, and manipulates color palettes using configurable harmony rules and accessibility criteria.'],
    ['Prizm Design Tokens SDK', 'Reads, writes, validates, and transforms structured design tokens across CSS, SCSS, JSON, and supported framework formats.'],
    ['Prizm Accessibility Toolkit', 'Provides contrast calculations, WCAG compliance checks, color vision deficiency simulations, and accessibility evaluation utilities.'],
    ['Prizm Theme Engine', 'Manages semantic themes, custom color schemes, light and dark modes, and dynamic theme switching across applications.'],
    ['Prizm Gradient Engine', 'Creates linear, radial, conic, and mesh gradients with configurable stops, interpolation methods, and CSS export.'],
    ['Prizm Image Processing SDK', 'Provides browser-compatible image resizing, cropping, color extraction, format conversion, and basic image transformations.'],
    ['Prizm SVG Toolkit', 'Provides SVG parsing, manipulation, element creation, path utilities, transformations, and serialization.'],
    ['Prizm Typography Engine', 'Generates modular type scales, fluid typography, font pairings, responsive text sizing, and CSS typography tokens.'],
    ['Prizm UI Utilities', 'Shared frontend utilities for component state, DOM interactions, event handling, accessibility, and common interface behaviors.'],
    ['Prizm React Toolkit', 'Collection of reusable React hooks and components for themes, color management, design tokens, and interface state.'],
    ['Prizm Vue Toolkit', 'Vue composables and components for color manipulation, palette management, theme switching, and design-token integration.'],
    ['Prizm Animation Library', 'Lightweight animation utilities for transitions, easing, interpolation, motion effects, and interactive interface behavior.'],
    ['Prizm CSS Utilities', 'Reusable CSS functions, custom properties, layout helpers, responsive utilities, and styling primitives.'],
    ['Prizm File SDK', 'Reads, validates, creates, and exports Prizm project files, including project metadata, assets, workspace configurations, and version information.'],
  ],
  'design-system': [
    ['Prizm Daylight Design System', 'Light-first design system featuring clean surfaces, semantic colors, accessible contrast, typography scales, and reusable interface components.'],
    ['Prizm Graphite Design System', 'Dark interface system with layered surfaces, muted borders, high-contrast typography, and customizable accent colors.'],
    ['Prizm Midnight Design System', 'Deep dark theme designed for developer tools, IDEs, dashboards, and applications requiring reduced visual brightness.'],
    ['Prizm Aurora Design System', 'Colorful interface system featuring gradient accents, vibrant semantic colors, translucent surfaces, and expressive visual elements.'],
    ['Prizm Minimal Design System', 'Restrained interface framework built around typography, whitespace, subtle borders, and minimal decorative styling.'],
    ['Prizm Enterprise Design System', 'Structured design system for professional applications with comprehensive components, consistent spacing, data visualization, and accessibility guidelines.'],
    ['Prizm SaaS Design System', 'Ready-to-use design language for SaaS applications with dashboards, pricing layouts, account interfaces, and reusable navigation patterns.'],
    ['Prizm Dashboard Design System', 'Specialized system for analytics and administrative interfaces with data tables, charts, status indicators, and information hierarchy.'],
    ['Prizm Accessible Design System', 'Accessibility-focused design system with WCAG-conscious palettes, keyboard navigation, semantic components, and reduced-motion support.'],
    ['Prizm Material Design Adaptation', 'Customizable design-token implementation inspired by material-style surfaces, elevation, motion, and component conventions.'],
    ['Prizm Glass Design System', 'Translucent interface styling with layered backgrounds, controlled blur, subtle borders, and adaptable color treatments.'],
    ['Prizm Brutalist Design System', 'Bold interface language featuring strong typography, high-contrast palettes, hard edges, prominent borders, and unconventional layouts.'],
    ['Prizm Neumorphic Design System', 'Soft-depth visual system with carefully controlled highlights, shadows, surfaces, and accessible interaction states.'],
    ['Prizm Editorial Design System', 'Typography-focused system for publishing platforms, portfolios, documentation, and content-heavy websites.'],
    ['Prizm Creative Studio Design System', 'Flexible visual framework for creative applications with customizable workspaces, tool panels, canvas layouts, and design controls.'],
  ],
  extension: [
    ['Prizm Color Inspector', 'Browser extension that identifies colors on webpages, displays color values in multiple formats, and allows users to save extracted colors.'],
    ['Prizm Palette Capture', 'Captures colors from selected webpage elements and automatically organizes them into reusable palettes.'],
    ['Prizm Contrast Checker', 'Inspects webpage foreground and background combinations and highlights potential WCAG contrast violations.'],
    ['Prizm CSS Token Inspector', 'Displays CSS custom properties, semantic tokens, and computed styles for selected webpage elements.'],
    ['Prizm Theme Previewer', 'Applies custom color themes to supported webpages and previews design-token changes without manually editing stylesheets.'],
    ['Prizm Gradient Inspector', 'Identifies CSS gradients on webpages and displays their stops, angles, and generated CSS.'],
    ['Prizm Font Inspector', 'Detects typography properties, font families, weights, sizes, and line heights used by webpage elements.'],
    ['Prizm Spacing Inspector', 'Visualizes margins, padding, gaps, dimensions, and layout spacing for selected DOM elements.'],
    ['Prizm Component Inspector', 'Inspects webpage elements and displays their HTML structure, CSS properties, and reusable component information.'],
    ['Prizm SVG Downloader', 'Detects SVG graphics on webpages and allows users to inspect, download, and export supported SVG assets.'],
    ['Prizm Image Palette Extractor', "Extracts color palettes from images displayed on webpages and saves them to the user's Prizm library."],
    ['Prizm Design Token Exporter', 'Collects selected CSS variables from webpages and exports them as JSON, CSS, SCSS, or DTCG-compatible tokens.'],
    ['Prizm Developer Tools Integration', 'Adds Prizm utilities to browser developer tools for inspecting colors, typography, spacing, and design tokens.'],
    ['Prizm Screenshot Analyzer', 'Captures webpage screenshots and extracts dominant colors, visual patterns, and basic design information.'],
    ['Prizm Workspace Connector', 'Connects supported browser development workflows to the Prizm desktop application for opening inspected resources and transferring assets.'],
  ],
  asset: [
    ['Prizm Icon Collection', 'Extensive collection of customizable SVG icons covering interface controls, navigation, development tools, file types, and common application actions.'],
    ['Minimal Interface Icon Pack', 'Consistent outline icon collection designed for dashboards, websites, applications, and developer interfaces.'],
    ['Gradient Background Collection', 'Ready-to-use linear, radial, mesh, and conic gradient backgrounds with CSS and image exports.'],
    ['Abstract SVG Shape Collection', 'Customizable geometric and organic SVG shapes suitable for backgrounds, illustrations, decorative sections, and interface elements.'],
    ['Website Background Pattern Pack', 'Repeating SVG and CSS patterns including grids, dots, waves, lines, and geometric arrangements.'],
    ['Modern UI Illustration Pack', 'Editable vector illustrations for onboarding screens, empty states, feature sections, and product presentations.'],
    ['Device Mockup Collection', 'Browser windows, desktop monitors, laptops, tablets, and mobile-device frames for presenting interface designs.'],
    ['Dashboard Chart Asset Pack', 'Reusable chart illustrations, graph backgrounds, data visualization elements, and presentation-ready graphics.'],
    ['Typography Pairing Collection', 'Curated font combinations with sample layouts, hierarchy demonstrations, and typography recommendations.'],
    ['Color Palette Collection', 'Curated collections of complementary, monochromatic, analogous, and experimental palettes with exportable color values.'],
    ['UI Texture & Noise Pack', 'Subtle grain, paper, noise, and texture overlays for adding depth to digital interfaces and backgrounds.'],
    ['Web Design Section Collection', 'Reusable hero sections, feature layouts, pricing sections, testimonials, footers, and other website composition assets.'],
    ['Animated SVG Collection', 'Lightweight animated SVG elements including loaders, decorative illustrations, icons, and interactive visual effects.'],
    ['3D Interface Illustration Pack', 'Rendered and editable 3D-style objects, abstract shapes, devices, and decorative assets for digital products.'],
    ['Prizm Brand Asset Collection', 'Official Prizm logos, icons, wordmarks, brand colors, typography references, and approved promotional graphics.'],
  ],
};

/** Existing portal bundles that ship a catalog product, keyed by product id. */
const LIVE_BUNDLES: Record<string, { liveItemId: string; gaps?: string }> = {
  'svg-optimization-utility': { liveItemId: 'svg-optimization-utility' },
  'image-metadata-extractor': { liveItemId: 'image-metadata-extractor' },
  'css-animation-presets': { liveItemId: 'css-animation-presets' },
  'prizm-init-cli': { liveItemId: 'prizm-init-cli' },
  'theme-generator-cli': { liveItemId: 'theme-generator-cli' },
  'svg-optimizer-cli': { liveItemId: 'svg-optimizer-cli' },
  'palette-extractor-cli': { liveItemId: 'palette-extractor-cli' },
  'design-token-validator-cli': { liveItemId: 'design-token-validator-cli' },
  'css-analyzer-cli': { liveItemId: 'css-analyzer-cli' },
  'design-token-diff-cli': { liveItemId: 'design-token-diff-cli' },
  'prizm-export-cli': { liveItemId: 'prizm-export-cli' },
  'dependency-audit-cli': { liveItemId: 'dependency-audit-cli' },
  'image-batch-converter-cli': { liveItemId: 'image-batch-converter-cli' },
  'css-prefix-compatibility-cli': { liveItemId: 'css-prefix-compatibility-cli' },
  'component-generator-cli': { liveItemId: 'component-generator-cli' },
  'accessibility-audit-cli': { liveItemId: 'accessibility-audit-cli' },
  'advanced-color-picker': { liveItemId: 'advanced-color-picker' },
  'typography-scale-generator': { liveItemId: 'typography-scale-generator' },
  'spacing-sizing-system': { liveItemId: 'spacing-sizing-system' },
  'notification-toast-system': { liveItemId: 'notification-toast-system' },
  'advanced-data-table': { liveItemId: 'advanced-data-table' },
  'modal-dialog-system': { liveItemId: 'modal-dialog-system' },
  'dropdown-command-menu': { liveItemId: 'dropdown-command-menu' },
  'skeleton-loading-components': { liveItemId: 'skeleton-loading-components' },
  'responsive-navigation-system': { liveItemId: 'responsive-navigation-system' },
  'multi-step-form-wizard': { liveItemId: 'multi-step-form-wizard' },
  'tooltip-popover-system': { liveItemId: 'tooltip-popover-system' },
  'interactive-chart-components': { liveItemId: 'interactive-chart-components' },
  'drag-and-drop-file-uploader': { liveItemId: 'drag-and-drop-file-uploader' },
  'color-coded-calendar-date-picker': { liveItemId: 'color-coded-calendar-date-picker' },
  'interactive-svg-icon-system': { liveItemId: 'interactive-svg-icon-system' },
  'universal-color-conversion-functions': { liveItemId: 'universal-color-conversion-functions' },
  'color-difference-calculator': { liveItemId: 'color-difference-calculator' },
  'palette-generation-algorithm': { liveItemId: 'palette-generation-algorithm' },
  'wcag-contrast-calculation-utility': { liveItemId: 'wcag-contrast-calculation-utility' },
  'css-token-parser': { liveItemId: 'css-token-parser' },
  'responsive-breakpoint-manager': { liveItemId: 'responsive-breakpoint-manager' },
  'clipboard-management-utility': { liveItemId: 'clipboard-management-utility' },
  'debounce-throttle-toolkit': { liveItemId: 'debounce-throttle-toolkit' },
  'local-storage-state-manager': { liveItemId: 'local-storage-state-manager' },
  'bezier-curve-utility': { liveItemId: 'bezier-curve-utility' },
  'token-sync-cli': { liveItemId: 'prizm-token-sync-cli' },
  'contrast-gatekeeper-cli': { liveItemId: 'prizm-a11y-audit-cli' },
  'design-token-json-transformer': {
    liveItemId: 'prizm-w3c-token-exporter',
    gaps: 'JavaScript object output.',
  },
  'theme-management-utility': {
    liveItemId: 'prizm-theme-toggle',
    gaps: 'Custom themes (light, dark and system work today).',
  },
  // Templates (batch 4)
  'saas-dashboard-starter': { liveItemId: 'saas-dashboard-starter' },
  'developer-portfolio-website': { liveItemId: 'developer-portfolio-website' },
  'e-commerce-storefront': { liveItemId: 'e-commerce-storefront' },
  'technical-documentation-portal': { liveItemId: 'technical-documentation-portal' },
  'startup-landing-page': { liveItemId: 'startup-landing-page' },
  'admin-panel-starter': { liveItemId: 'admin-panel-starter' },
  'personal-blog-publishing-platform': { liveItemId: 'personal-blog-publishing-platform' },
  'agency-website-starter': { liveItemId: 'agency-website-starter' },
  'project-management-dashboard': { liveItemId: 'project-management-dashboard' },
  'authentication-user-portal': { liveItemId: 'authentication-user-portal' },
  'creative-studio-portfolio': { liveItemId: 'creative-studio-portfolio' },
  'react-vite-application-starter': { liveItemId: 'react-vite-application-starter' },
  'next-js-full-stack-starter': { liveItemId: 'next-js-full-stack-starter' },
  'tailwind-css-design-starter': { liveItemId: 'tailwind-css-design-starter' },
  'analytics-reporting-portal': { liveItemId: 'analytics-reporting-portal' },
};

// shortcut: ids are derived from names, so renaming a product changes its id; freeze literal ids before any rename.
export function marketplaceSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const MARKETPLACE_PRODUCTS: readonly MarketplaceProduct[] = MARKETPLACE_CATEGORIES.flatMap(({ id: category }) =>
  SOURCE[category].map(([name, description]): MarketplaceProduct => {
    const id = marketplaceSlug(name);
    const live = LIVE_BUNDLES[id];
    return live
      ? { id, name, category, description, status: 'published', ...live }
      : { id, name, category, description, status: 'cataloged' };
  })
);

/** Portal bundle ids that ship one of the 120 products. Other bundles are earlier releases. */
export const MARKETPLACE_LIVE_ITEM_IDS: ReadonlySet<string> = new Set(
  MARKETPLACE_PRODUCTS.flatMap((p) => (p.liveItemId ? [p.liveItemId] : []))
);
