/**
 * Screenshots shown in the "Inside Prizm" gallery on the home page (files in public/screenshots).
 * `alt` text is what Google Images and screen readers read, so keep it descriptive.
 * To add one: drop the PNG in public/screenshots, add an entry here, and add it to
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
    file: 'homepage-1.png',
    title: 'Home',
    caption: 'Every color, fully unfolded.',
    alt: 'Prizm home page with the "Every color, fully unfolded" hero and color system badges for HEX, RGB, HSL, HSV, HWB, CMYK, OKLCH and WCAG.',
    route: 'home',
  },
  {
    file: 'color-explorer-1.png',
    title: 'Color Explorer',
    caption: 'Seven color formats, live sliders, and contrast analysis.',
    alt: 'Prizm Color Explorer inspecting #8B75C9 in HEX, RGB, HSL, HSV, HWB and CMYK with hue, saturation and lightness sliders and WCAG contrast results.',
    route: 'explorer',
  },
  {
    file: 'color-catalog-1.png',
    title: 'Color Catalog',
    caption: 'Search hundreds of named colors by name, HEX, or family.',
    alt: 'Prizm Color Catalog grid of named color swatches such as Prizm Gold, Prizm Orchid, Crimson and Scarlet with hue family filters.',
    route: 'catalog',
  },
  {
    file: 'color-catalog-2.png',
    title: 'Color details',
    caption: 'History, psychology, and WCAG scores for every color.',
    alt: 'Prizm color detail window for Prizm Night #0B0F19 showing color formats, history, psychology, design uses and WCAG contrast scores.',
    route: 'catalog',
  },
  {
    file: 'color-of-the-day-1.png',
    title: 'Color of the Day',
    caption: 'A fresh featured color every day.',
    alt: 'Prizm Color of the Day featuring Crushed Violet #703D94 with formats, contrast ratios, history and design uses.',
    route: 'daily-color',
  },
  {
    file: 'palette-maker-1.png',
    title: 'Palette Maker',
    caption: 'Build palettes with live accessibility grading.',
    alt: 'Prizm Palette Maker with a five-color palette, an accessibility grade, contrast pairs and a live design preview.',
    route: 'palette-maker',
  },
  {
    file: 'gradient-generator-1.png',
    title: 'Gradient Generator',
    caption: 'Perceptual OKLCH gradients with CSS and PNG export.',
    alt: 'Prizm Gradient Generator showing a dark-to-teal linear gradient interpolated in OKLCH with angle presets and gradient presets.',
    route: 'gradient-generator',
  },
  {
    file: 'color-mixer-dual.png',
    title: 'Color Mixer',
    caption: 'Blend colors in linear light, without muddy greys.',
    alt: 'Prizm linear-sRGB Color Mixer blending a blue and a grey with weight sliders into #6E7EA8.',
  },
  {
    file: 'color-mixer-rgb-simulator.png',
    title: 'Color Mixer: RGB',
    caption: 'Mix up to six colors with adjustable weights.',
    alt: 'Prizm Color Mixer blending red, green and blue inputs with individual weights into #BA4FAF.',
  },
  {
    file: 'design-preview-1.png',
    title: 'Design Preview',
    caption: 'See your palette on a real web page layout.',
    alt: 'Prizm Design Preview applying a palette to page background, card surface, brand, accent and text roles on a sample product website.',
    route: 'design-preview',
  },
  {
    file: 'css-generator-1.png',
    title: 'CSS Generator',
    caption: 'Export CSS variables, SCSS, Tailwind, and design tokens.',
    alt: 'Prizm CSS and Token Generator output with CSS custom properties, SCSS variables and W3C design tokens JSON for a palette.',
    route: 'css-generator',
  },
  {
    file: 'developer-portal-ide.png',
    title: 'Developer Portal IDE',
    caption: 'Edit HTML, CSS, and JS with a live sandboxed preview.',
    alt: 'Prizm Developer Portal live web and CSS IDE with an HTML editor and an isolated sandbox preview of a color specimen component.',
  },
  {
    file: 'developer-portal-marketplace.png',
    title: 'Developer Marketplace',
    caption: 'Ready-made color UI components, templates, and tools.',
    alt: 'Prizm Developer Marketplace listing color UI components such as a swatch palette studio, harmony color wheel and gradient CSS builder.',
  },
  {
    file: 'profile-system-1.png',
    title: 'Profile Studio',
    caption: 'Your profile, avatar, plan, and social links.',
    alt: 'Prizm Profile Studio with avatar, bio, social links, subscription plan details and password settings.',
    route: 'profile',
  },
];

export function screenshotUrl(file: string): string {
  return `/screenshots/${file}`;
}
