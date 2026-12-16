import { useLayoutEffect, useRef } from 'react';
import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { PLAN_CATALOG } from '../utils/plans.ts';
import type { PlanDefinition } from '../utils/plans.ts';
import PrismLight from '../components/PrismLight.tsx';

/*
 * Home page, Hallmark "Grid" theme (styles in src/styles/home.css, tokens in src/styles/tokens.css).
 * Rebuilt 2026-12-12 for the product split: the PrismLight hero (owner-built, kept as is; it renders
 * the page's only <h1>), then the light it splits, one band per product: Prizm Color, Design Studio,
 * Developer Portal. Then the one account they share, the plans on the ultramarine, and the red close.
 * No tool buttons here: each tool is linked from its product's home page and menu.
 */

const HERO = `${import.meta.env.BASE_URL}prizm-hero`;

const ART = `${import.meta.env.BASE_URL}product-art`;

const PRODUCTS: ReadonlyArray<{
  name: string;
  href: string;
  job: string;
  tools: string[];
  art: string;
  alt: string;
  band: string;
}> = [
  {
    name: 'Prizm Color',
    href: '/color',
    job: 'Find colors, build palettes and keep the ones you like.',
    tools: ['Palette Maker', 'Quick Create', 'Image Eyedropper', 'Color Explorer', 'Harmony', 'Pairing', 'Catalog', 'Color of the Day'],
    art: 'prizm-color.webp',
    alt: 'Prizm Color: swatches, tint ramps and contrast readouts laid out on a grid',
    band: 'var(--color-spectrum-1)',
  },
  {
    name: 'Design Studio',
    href: '/design',
    job: 'Put a palette to work: on photos, in gradients, on a real layout, at a readable contrast.',
    tools: ['Photo Editor', 'Gradient Generator', 'Contrast Checker', 'Design Preview'],
    art: 'design-studio.webp',
    alt: 'Design Studio: green and teal layout blocks on a grid, marked with contrast ratios',
    band: 'var(--color-spectrum-4)',
  },
  {
    name: 'Developer Portal',
    href: '/dev',
    job: 'Turn colors into code, and find components and templates ready to drop in.',
    tools: ['CSS Generator', 'Code editor', 'Marketplace'],
    art: 'developer-portal.webp',
    alt: 'Developer Portal: a palette as color blocks beside a CSS variable and token panels',
    band: 'var(--color-spectrum-5)',
  },
];

// The cheapest single plan stands for all three; the pricing page compares them.
const PLANS: ReadonlyArray<{ name: string; plan: PlanDefinition; from?: boolean }> = [
  { name: 'Free', plan: PLAN_CATALOG.free },
  { name: 'Color, Design or Developer', plan: PLAN_CATALOG.color_monthly, from: true },
  { name: 'Full', plan: PLAN_CATALOG.all_monthly },
];

const monthly = (cents: number) => (cents === 0 ? '$0' : `$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`);

export function HomePage() {
  const { navigate, user, requireAuth } = usePrizm();
  const rootRef = useRef<HTMLDivElement>(null);

  // Section fade (home.css): region 1 is the hero, region 2 everything below. Whichever holds the middle
  // of the screen sets data-zone; the observer's root is the viewport's middle line. Set as an attribute,
  // not state, so scrolling never re-renders the page.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const hero = root?.firstElementChild;
    if (!root || !hero) return;
    const setZone = (heroAtMiddle: boolean) => {
      root.dataset.zone = heroAtMiddle ? '1' : '2';
    };
    // Before the first paint, so a reload part-way down starts in the right colour instead of fading in.
    setZone(hero.getBoundingClientRect().bottom > window.innerHeight / 2);
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setZone(entry.isIntersecting), {
      rootMargin: '-50% 0px -50% 0px',
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // Real links (crawlable, middle-click opens a tab), routed in-app on a normal click.
  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
  };

  return (
    <div ref={rootRef} className="hm prizm-page-enter">
      <PrismLight
        prismSrc={`${HERO}/prism-glass-blue.svg`}
        prismLitSrc={`${HERO}/prism-lit.svg`}
        beamSrc={`${HERO}/incoming-beam.svg`}
        splashSrc={`${HERO}/entry-light.svg`}
        fanSrc={`${HERO}/inner-light.webp`}
        rainbowSrc={`${HERO}/spectrum.webp`}
        backdropSrc={`${HERO}/galaxy-depth.webp`}
        sceneSrc={`${HERO}/prizm-studios-depth.webp`}
        neonSrc={`${HERO}/prizm-studios-neon-letters.png`}
        spillWhiteSrc={`${HERO}/spill-white.webp`}
        spillSpectrumSrc={`${HERO}/spill-spectrum.webp`}
      />

      {/* 2. The three products, each a band of the light the hero splits. */}
      {PRODUCTS.map((p, i) => (
        <section
          key={p.href}
          className={`hm-product${i % 2 ? ' hm-product--flip' : ''}`}
          style={{ ['--hm-band' as string]: p.band }}
          aria-labelledby={`hm-product-${i}`}
        >
          <div className="hm-container hm-cols">
            <div className="hm-product__text">
              <h2 id={`hm-product-${i}`}>{p.name}</h2>
              <p className="hm-product__job">{p.job}</p>
              <p className="hm-product__tools">{p.tools.join(', ')}</p>
              <a className="hm-btn hm-btn--primary" href={p.href}>
                Open {p.name}
              </a>
            </div>
            <figure className="hm-shot hm-product__shot">
              <div className="hm-shot__frame">
                <img src={`${ART}/${p.art}`} alt={p.alt} width={1344} height={756} loading="lazy" decoding="async" />
              </div>
            </figure>
          </div>
        </section>
      ))}

      {/* 3. One account across all three. */}
      <section className="hm-account" aria-labelledby="hm-account-title">
        <div className="hm-container hm-cols">
          <h2 id="hm-account-title">One account for all three</h2>
          <div className="hm-account__body">
            <p>
              Palettes and colors you save in Prizm Color open in Design Studio, and the same sign-in works in the Developer
              Portal.
            </p>
            <div className="hm-actions">
              {user ? (
                <a className="hm-link" href={STUDIO_PAGE_TO_PATH.saved} onClick={go('saved')}>
                  Your saved palettes
                </a>
              ) : (
                <button type="button" className="hm-link" onClick={() => requireAuth('Create a free Prizm account to save palettes and colors.')}>
                  Create a free account
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="hm-end-gradient">
        {/* 4. The plans, read from PLAN_CATALOG so they match what Stripe charges. */}
        <section className="hm-plans" aria-labelledby="hm-plans-title">
          <div className="hm-container">
            <div className="hm-plans__head">
              <h2 id="hm-plans-title">Free to start</h2>
              <a className="hm-link" href={STUDIO_PAGE_TO_PATH.pricing} onClick={go('pricing')}>
                Compare plans
              </a>
            </div>
            <ul className="hm-plans__list">
              {PLANS.map(({ name, plan, from }) => (
                <li key={name}>
                  <h3>{name}</h3>
                  <p className="hm-plans__price">
                    {from ? <span>from </span> : null}
                    {monthly(plan.priceCents)}
                    {plan.priceCents ? <span>/mo</span> : null}
                  </p>
                  <p>
                    {plan.maxSavedPalettes} saved palettes, {plan.dailyAiCredits.toLocaleString('en-US')} Prizm AI credits a day
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. The close: the red field. */}
        <section className="hm-close" aria-labelledby="hm-close-title">
          <div className="hm-container hm-cols">
            <h2 id="hm-close-title">Start with one color</h2>
            <div className="hm-actions">
              <a className="hm-btn hm-btn--primary" href="/color">
                Open Prizm Color
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
