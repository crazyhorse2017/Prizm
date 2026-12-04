/**
 * Screenshots shown in the "Inside Prizm" gallery on the home page (files in public/screenshots).
 * `alt` text is what Google Images and screen readers read, so keep it descriptive.
 * To add one: drop the image in public/screenshots as .webp (smaller than PNG), add an entry here, and add it to
 * public/sitemap.xml (image list under the home page).
 */
export interface ScreenshotEntry {
  file: string;
  title: string;
  caption: string;
  alt: string;
  /** Studio page the screenshot shows (for the "Open" link), if any. */
  route?: string;
}

export const SCREENSHOT_WIDTH = 1920;
export const SCREENSHOT_HEIGHT = 1080;

export const PRIZM_SCREENSHOTS: readonly ScreenshotEntry[] = [
  {
    file: 'homepage-1.webp',
    title: 'Prizm Homepage',
    caption: 'Every color, fully unfolded.',
    alt: 'Prizm homepage hero with the "Every color, fully unfolded" headline and Myrtle Green color-of-the-day panel.',
    route: 'home',
  },
  {
    file: 'palette-maker-1.webp',
    title: 'Palette Maker',
    caption: 'Build palettes with live accessibility grading.',
    alt: 'Prizm Palette Maker with preset palettes, accessibility grade, contrast results, and a live design preview.',
    route: 'palette-maker',
  },
  {
    file: 'gradient-generator-1.webp',
    title: 'Gradient Generator',
    caption: 'Perceptual OKLCH gradients with CSS export.',
    alt: 'Prizm Gradient Generator showing a pink, coral, and orange linear gradient with shape controls and presets.',
    route: 'gradient-generator',
  },
  {
    file: 'color-harmony-1.webp',
    title: 'Color Harmony',
    caption: 'Build harmonies around any base color.',
    alt: 'Prizm Color Harmony with a chromatic wheel, monochromatic swatches, and an advanced HEX, RGB, or HSL input.',
    route: 'harmony',
  },
  {
    file: 'contrast-checker-1.webp',
    title: 'Contrast Checker',
    caption: 'Measure WCAG contrast and find accessible fixes.',
    alt: 'Prizm contrast checker showing a low-contrast color pair, 1.59 to 1 ratio, and failed WCAG AA and AAA results.',
    route: 'contrast',
  },
  {
    file: 'css-generator-1.webp',
    title: 'Code Exports',
    caption: 'Export palettes as CSS, SCSS, Tailwind, and design tokens.',
    alt: 'Prizm code exports showing CSS custom properties, SCSS variables, Tailwind theme values, and W3C design tokens.',
    route: 'css-generator',
  },
  {
    file: 'tools-overview-1.webp',
    title: 'Tools Overview',
    caption: 'Sixteen tools organized into four workflows.',
    alt: 'Prizm tools overview listing make, check, explore, and daily and shared color tools.',
  },
  {
    file: 'footer-1.webp',
    title: 'Prizm Footer',
    caption: 'Explore the studio, community, and developer resources.',
    alt: 'Prizm Studios footer with create, explore, community, and studio navigation columns.',
  },
];

export function screenshotUrl(file: string): string {
  return `/screenshots/${file}`;
}
