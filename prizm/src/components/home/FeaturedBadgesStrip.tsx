import type { ReactNode } from 'react';

/**
 * "Featured on" badges on the home page, in an endlessly scrolling strip.
 *
 * Adding a badge = one entry in FEATURED_BADGES (plus a color class in index.css). Each badge is a
 * Prizm-themed pill: colored pill + dark text in dark mode, white pill + deep color in light mode,
 * with the site's logo cut out of a circle in the text color.
 *
 * Behavior: scrolls continuously; hovering or keyboard-focusing the strip pauses it so badges stay
 * easy to click. With "reduce motion" on, it doesn't move at all and the badges simply wrap.
 */

interface BadgeBase {
  id: string;
  href: string;
  /** Keep exactly what each site's embed snippet asks for (some want the referrer). */
  rel: string;
  ariaLabel: string;
  /** Extra attributes from the site's snippet (e.g. data-* used by their badge tracking). */
  dataAttributes?: Record<string, string>;
}

/** Prizm-themed pill (our styling, the site's logo). */
interface PillBadge extends BadgeBase {
  kind: 'pill';
  /** Small uppercase line, e.g. "Featured on". */
  kicker: string;
  name: string;
  /** Color theme class from index.css (sets --badge-bg / --badge-fg). */
  themeClass: string;
  logo: ReactNode;
}

/** The site's official badge image, shown as-is (original styling). */
interface ImageBadge extends BadgeBase {
  kind: 'image';
  src: string;
  alt: string;
  /** The image's native size from the snippet; it's scaled to the strip height keeping this ratio. */
  width: number;
  height: number;
}

type FeaturedBadge = PillBadge | ImageBadge;

/** All badges share this height in the strip (matches the themed pills). */
const BADGE_HEIGHT_PX = 38;

/** Circle in the text color with the logo cut out in the badge color. */
function LogoCircle({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex items-center justify-center w-5 h-5 rounded-full shrink-0"
      style={{ backgroundColor: 'currentColor' }}
    >
      {children}
    </span>
  );
}

export const FEATURED_BADGES: readonly FeaturedBadge[] = [
  {
    id: 'product-hunt',
    kind: 'pill',
    href: 'https://www.producthunt.com/products/prizm-6?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-prizm-7',
    rel: 'noopener noreferrer',
    kicker: 'Featured on',
    name: 'Product Hunt',
    ariaLabel: 'Prizm is featured on Product Hunt (opens in a new tab)',
    themeClass: 'prizm-ph-badge',
    logo: (
      <svg width="20" height="20" viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
        <circle cx="20" cy="20" r="20" fill="currentColor" />
        <path d="M22.667 20H17v-6h5.667a3 3 0 0 1 0 6m0-10H13v20h4v-6h5.667a7 7 0 1 0 0-14" fill="var(--badge-bg)" />
      </svg>
    ),
  },
  {
    id: 'launch-orbit',
    kind: 'pill',
    href: 'https://launchorbit.co',
    rel: 'noopener noreferrer',
    kicker: 'Featured on',
    name: 'Launch Orbit',
    ariaLabel: 'View Prizm on Launch Orbit (opens in a new tab)',
    themeClass: 'prizm-lo-badge',
    // Launch Orbit's official planet logo, used as a mask (see .prizm-lo-mark).
    logo: (
      <LogoCircle>
        <span className="prizm-lo-mark absolute inset-[3px]" />
      </LogoCircle>
    ),
  },
  {
    id: 'submit-your-startup',
    kind: 'pill',
    href: 'https://submityourstartup.now/s/prizm-studios',
    rel: 'noopener',
    kicker: 'Launched on',
    name: 'Submit Your Startup',
    ariaLabel: 'Prizm Studios launched on Submit Your Startup (opens in a new tab)',
    themeClass: 'prizm-sys-badge',
    // Their "S/" mark, set in a serif like their badge.
    logo: (
      <LogoCircle>
        <span
          className="text-[9.5px] font-bold leading-none tracking-[-0.04em]"
          style={{ color: 'var(--badge-bg)', fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          S/
        </span>
      </LogoCircle>
    ),
  },
  {
    id: 'launchpadly',
    kind: 'pill',
    href: 'https://launchpadly.co/startup/prizm-studios?ref=badge',
    rel: 'noopener noreferrer',
    kicker: 'Listed on',
    name: 'Launchpadly',
    ariaLabel: 'Prizm Studios is listed on Launchpadly (opens in a new tab)',
    themeClass: 'prizm-lp-badge',
    dataAttributes: {
      'data-launchpadly-badge': 'prizm-studios',
      'data-launchpadly-badge-variant': 'listed-on',
    },
    // Launchpadly's mark: an up arrow over a launch pad bar.
    logo: (
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path
          d="M10 4.6v7.2M6.6 8 10 4.6 13.4 8"
          fill="none"
          stroke="var(--badge-bg)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M6 14.6h8" stroke="var(--badge-bg)" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'nxgn-tools',
    kind: 'pill',
    href: 'https://www.nxgntools.com/tools/prizm-studios?utm_source=prizm-studios',
    rel: 'noopener',
    kicker: 'Featured on',
    name: 'NxGn Tools',
    ariaLabel: 'Prizm Studios is featured on NxGn Tools (opens in a new tab)',
    themeClass: 'prizm-nxgn-badge',
    // A forward chevron ("next gen"), in the pill's style.
    logo: (
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path
          d="M6 6.2 9.6 10 6 13.8M10.6 6.2 14.2 10l-3.6 3.8"
          fill="none"
          stroke="var(--badge-bg)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: 'google',
    kind: 'pill',
    href: 'https://www.google.com/search?q=Prizm+Studios',
    rel: 'noopener noreferrer',
    kicker: 'Find us on',
    name: 'Google',
    ariaLabel: 'Find Prizm Studios on Google (opens a Google search in a new tab)',
    themeClass: 'prizm-google-badge',
    // A simple "G" in the pill's style (not Google's trademarked multicolor logo).
    logo: (
      <LogoCircle>
        <span
          className="text-[11px] font-black leading-none"
          style={{ color: 'var(--badge-bg)', fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
          G
        </span>
      </LogoCircle>
    ),
  },
  {
    id: 'frogdr',
    kind: 'pill',
    href: 'https://frogdr.com/prizmstudios.app?utm_source=prizmstudios.app',
    rel: 'noopener noreferrer',
    kicker: 'Monitor DR on',
    name: 'FrogDR',
    ariaLabel: 'Monitor your Domain Rating with FrogDR (opens in a new tab)',
    themeClass: 'prizm-frogdr-badge',
    // A frog face (two eyes and a smile), in the pill's style.
    logo: (
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <circle cx="6.6" cy="7.4" r="2.4" fill="var(--badge-bg)" />
        <circle cx="13.4" cy="7.4" r="2.4" fill="var(--badge-bg)" />
        <circle cx="6.6" cy="7.4" r="1" fill="currentColor" />
        <circle cx="13.4" cy="7.4" r="1" fill="currentColor" />
        <path d="M5.8 12.2q4.2 3.4 8.4 0" fill="none" stroke="var(--badge-bg)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'microsoft-clarity',
    kind: 'pill',
    href: 'https://clarity.microsoft.com',
    rel: 'noopener noreferrer',
    // Clarity is the analytics Prizm uses, not a directory that featured it, hence "Insights by".
    kicker: 'Insights by',
    name: 'Microsoft Clarity',
    ariaLabel: 'Insights by Microsoft Clarity (opens in a new tab)',
    themeClass: 'prizm-clarity-badge',
    // Three rising bars (analytics), in the pill's style rather than Microsoft's logo.
    logo: (
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path d="M6 14v-3M10 14V8M14 14V5.6" stroke="var(--badge-bg)" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'prodo-pulse',
    kind: 'pill',
    href: 'https://useprodo.com/b/?id=1772481a9e&v=pp-3f8fde21a2f9b4a59fb9',
    rel: 'noopener noreferrer',
    kicker: 'Benchmarked on',
    name: 'Prodo Pulse',
    ariaLabel: 'Prizm Studios benchmark score on Prodo Pulse (opens in a new tab)',
    themeClass: 'prizm-prodo-badge',
    // A pulse (heartbeat) line, for "Pulse".
    logo: (
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
        <circle cx="10" cy="10" r="10" fill="currentColor" />
        <path
          d="M3.6 10.4h3l1.5-3.6 2.4 7 1.6-4.4 1 1h3.3"
          fill="none"
          stroke="var(--badge-bg)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

/** How many times the badge list repeats inside one half of the loop, so it fills wide screens. */
const MIN_ITEMS_PER_HALF = 10;

function BadgeLink({ badge, hidden }: { badge: FeaturedBadge; hidden: boolean }) {
  const common = {
    href: badge.href,
    target: '_blank',
    rel: badge.rel,
    'aria-label': hidden ? undefined : badge.ariaLabel,
    'aria-hidden': hidden ? true : undefined,
    tabIndex: hidden ? -1 : undefined,
    draggable: false,
    ...(badge.dataAttributes || {}),
  };

  if (badge.kind === 'image') {
    const width = Math.round((badge.width / badge.height) * BADGE_HEIGHT_PX);
    return (
      <a {...common} className="prizm-image-badge shrink-0">
        <img
          src={badge.src}
          alt={hidden ? '' : badge.alt}
          width={width}
          height={BADGE_HEIGHT_PX}
          loading="lazy"
          decoding="async"
          draggable={false}
          style={{ display: 'block', border: 0, width, height: BADGE_HEIGHT_PX }}
        />
      </a>
    );
  }

  return (
    <a {...common} className={`prizm-feature-badge ${badge.themeClass} shrink-0`}>
      {badge.logo}
      <span className="flex flex-col leading-none">
        <span className="text-[8.5px] font-bold uppercase tracking-[0.14em]">{badge.kicker}</span>
        <span className="mt-[3px] text-[13px] font-bold whitespace-nowrap">{badge.name}</span>
      </span>
    </a>
  );
}

export function FeaturedBadgesStrip() {
  const repeats = Math.max(1, Math.ceil(MIN_ITEMS_PER_HALF / FEATURED_BADGES.length));
  const half = Array.from({ length: repeats }, () => FEATURED_BADGES).flat();
  // ~3.2s per badge keeps the speed the same no matter how many badges there are.
  const durationSeconds = Math.round(half.length * 3.2);

  return (
    <section aria-labelledby="prizm-featured-on-heading" className="prizm-ui-noselect">
      <h2
        id="prizm-featured-on-heading"
        className="mb-3 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)]"
      >
        As featured on
      </h2>

      <div className="prizm-badge-marquee" style={{ ['--marquee-duration' as string]: `${durationSeconds}s` }}>
        <div className="prizm-badge-track">
          {/* Two identical halves; the track slides left by exactly one half, then loops. */}
          {[0, 1].map((copy) => (
            <div key={copy} className="prizm-badge-group" aria-hidden={copy === 1 ? true : undefined}>
              {half.map((badge, i) => (
                <BadgeLink
                  key={`${copy}-${i}-${badge.id}`}
                  badge={badge}
                  // Only the first occurrence of each badge is announced / tabbable.
                  hidden={copy === 1 || i >= FEATURED_BADGES.length}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
