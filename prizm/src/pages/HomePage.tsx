import type { CSSProperties } from 'react';
import {
  ArrowRight,
  Bookmark,
  Bot,
  Compass,
  Contrast,
  Layers,
  Palette,
  Sliders,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { RippleBannerCanvas } from '../components/ui/RippleBannerCanvas.tsx';
import { ScreenshotGallery } from '../components/home/ScreenshotGallery.tsx';
import { isRouteMarkedComingSoon } from '../utils/siteStateHelpers.ts';

const COLOR_SYSTEMS = ['HEX', 'RGB', 'HSL', 'HSV', 'HWB', 'CMYK', 'OKLCH', 'WCAG'];

const FEATURE_CARDS: {
  /** Navigation id passed to navigate(); may be a sidebar alias like 'ai' or 'gradient-generator'. */
  id: string;
  title: string;
  description: string;
  icon: typeof Compass;
  accent: string;
  glow: string;
}[] = [
  {
    id: 'explorer',
    title: 'Color Explorer',
    description: 'Inspect 7 color spaces, sliders, harmonies, shades, and Machado CVD simulation.',
    icon: Compass,
    accent: '#8B75C9',
    glow: 'rgba(139, 117, 201, 0.25)',
  },
  {
    id: 'palette-maker',
    title: 'Palette Maker',
    description: 'Craft 2–5 swatch systems with live UI visualization and pair-wise grading.',
    icon: Sliders,
    accent: '#65BFA5',
    glow: 'rgba(101, 191, 165, 0.25)',
  },
  {
    id: 'quick-create',
    title: 'Quick Create',
    description: 'Pick a base hue and flip responsive 3D swatches across 6 harmony geometries.',
    icon: Wand2,
    accent: '#E58B72',
    glow: 'rgba(229, 139, 114, 0.25)',
  },
  {
    id: 'catalog',
    title: 'Color Catalog',
    description: 'Explore Over 900 colors with history, psychology, contrast metrics, and CVD view.',
    icon: Sparkles,
    accent: '#E0AF68',
    glow: 'rgba(224, 175, 104, 0.25)',
  },
  {
    id: 'contrast',
    title: 'Contrast Checker',
    description: 'Measure WCAG AA/AAA ratios with live specimens and one-click compliant fixing.',
    icon: Contrast,
    accent: '#75A9D6',
    glow: 'rgba(117, 169, 214, 0.25)',
  },
  {
    id: 'gradient-generator',
    title: 'Gradient Generator',
    description: 'Build multi-stop linear or radial gradients with presets, CSS output, and PNG export.',
    icon: Palette,
    accent: '#8B75C9',
    glow: 'rgba(139, 117, 201, 0.25)',
  },
  {
    id: 'ai',
    title: 'Prizm AI',
    description: 'Zero-key deterministic harmony recommender, mood synthesizer, and Studio Assistant.',
    icon: Bot,
    accent: '#65BFA5',
    glow: 'rgba(101, 191, 165, 0.25)',
  },
  {
    id: 'feed',
    title: 'Community Feed',
    description: 'Browse shared palettes cleanly in guest mode or sign in to publish and collect.',
    icon: Users,
    accent: '#E58B72',
    glow: 'rgba(229, 139, 114, 0.25)',
  },
];

// Product Hunt "Featured" badge link (same tracking link as the official embed on the launch page).
const PRODUCT_HUNT_URL =
  'https://www.producthunt.com/products/prizm-6?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-prizm-7';

export function HomePage() {
  const { navigate, siteStatus } = usePrizm();

  return (
    <div className="prizm-page-enter space-y-10 pb-12">
      {/* Perspective Ripple Hero Banner (No Mini-Explorer Embed) */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 sm:px-10 sm:py-16 shadow-xl prizm-ui-noselect">
        <RippleBannerCanvas />

        <div className="relative z-10 max-w-3xl prizm-ui-noselect">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--panel)]/90 border border-[var(--border)] text-xs font-medium text-[var(--accent)] mb-6 prizm-ui-noselect">
            <Layers size={13} />
            <span>Interactive Color Science &amp; Design Workspace</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-[var(--text)] prizm-ui-noselect">
            Every color,
            <br />
            <span className="bg-gradient-to-r from-[#8B75C9] via-[#E58B72] to-[#E0AF68] bg-clip-text text-transparent">
              fully unfolded.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed prizm-ui-noselect">
            Inspect mathematical color models, validate WCAG legibility and color-vision accessibility,
            build multi-stop gradients, and publish palettes — all immediately usable in your browser.
          </p>

          {/* Two Pill CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5 prizm-ui-noselect">
            <button
              type="button"
              onClick={() => navigate('explorer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer prizm-ui-noselect"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <span>Explore Colors</span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => navigate('palette-maker')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border border-[var(--border)] bg-[var(--background)]/80 text-[var(--text)] hover:border-[var(--accent)] hover:bg-[var(--panel)] transition-colors cursor-pointer prizm-ui-noselect"
            >
              <Bookmark size={15} />
              <span>Create a Palette</span>
            </button>

            {/* Product Hunt badge: same pill size as the two buttons beside it, in --accent-gold
                (gold button + black text/border in dark mode, white button + gold text/border in light). */}
            <a
              href={PRODUCT_HUNT_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Prizm is featured on Product Hunt (opens in a new tab)"
              className="prizm-ph-badge inline-flex items-center gap-2 px-6 py-[11px] rounded-full text-sm font-semibold border-2 shadow-lg transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent-gold)] prizm-ui-noselect"
            >
              <svg width="18" height="18" viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
                <circle cx="20" cy="20" r="20" fill="currentColor" />
                <path
                  d="M22.667 20H17v-6h5.667a3 3 0 0 1 0 6m0-10H13v20h4v-6h5.667a7 7 0 1 0 0-14"
                  fill="var(--ph-badge-bg)"
                />
              </svg>
              <span>Featured on Product Hunt</span>
            </a>
          </div>

          {/* COLOR SYSTEMS Strip */}
          <div className="mt-10 pt-6 border-t border-[var(--border)]/80 flex flex-wrap items-center gap-2.5 prizm-ui-noselect">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)] mr-2 prizm-ui-noselect">
              COLOR SYSTEMS
            </span>
            {COLOR_SYSTEMS.map((sys) => (
              <span
                key={sys}
                className="px-2.5 py-1 rounded-lg bg-[var(--background)]/85 border border-[var(--border)] font-mono text-[11px] font-semibold text-[var(--text-secondary)] prizm-ui-noselect"
              >
                {sys}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 8 Icon-Matched Feature Cards */}
      <section aria-labelledby="prizm-features-heading">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 id="prizm-features-heading" className="text-xl font-bold text-[var(--text)]">
              Workspace Modules
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              Jump directly into any instrument — sign-in is only required when saving or sharing.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            const isComingSoon = isRouteMarkedComingSoon(card.id, siteStatus);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => navigate(card.id)}
                style={
                  {
                    '--card-accent': card.accent,
                    '--card-accent-glow': card.glow,
                  } as CSSProperties
                }
                className="prizm-feature-card group text-left p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between min-h-[178px] cursor-pointer prizm-ui-noselect"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${card.accent}20`,
                        color: card.accent,
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    {isComingSoon ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/35 shrink-0">
                        Coming Soon
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text)]">{card.title}</h3>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[var(--border)]/60 flex items-center justify-between text-[11px] font-bold tracking-wider uppercase text-[var(--text-secondary)] prizm-card-open prizm-ui-noselect">
                  <span>OPEN</span>
                  <ArrowRight
                    size={14}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Screenshot gallery ("Inside Prizm") */}
      <ScreenshotGallery />
    </div>
  );
}
