import { useLayoutEffect, useRef } from 'react';
import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { PLAN_CATALOG } from '../utils/plans.ts';
import type { PlanDefinition } from '../utils/plans.ts';
import PrismLight from '../components/PrismLight.tsx';
import { contentList, fillTokens } from '../utils/content.ts';
import home from '../../content/pages/home.json';

/*
 * Home page, Hallmark "Grid" theme (styles in src/styles/home.css, tokens in src/styles/tokens.css).
 * Rebuilt 2026-12-12 for the product split: the PrismLight hero (owner-built, kept as is; it renders
 * the page's only <h1>), then the light it splits, one band per product: Prizm Color, Design Studio,
 * Developer Portal. Then the one account they share, the plans on the ultramarine, and the red close.
 * No tool buttons here: each tool is linked from its product's home page and menu.
 */

const HERO = `${import.meta.env.BASE_URL}prizm-hero`;

/** A Pages CMS image path ("/product-art/x.webp") served from public/. */
const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;

// Links and the band each product takes from the light are fixed here; the words and pictures are in
// content/pages/home.json, edited in Pages CMS.
const PRODUCTS: ReadonlyArray<{ key: keyof typeof home.products; href: string; band: string }> = [
  { key: 'color', href: '/color', band: 'var(--color-spectrum-1)' },
  { key: 'design', href: '/design', band: 'var(--color-spectrum-4)' },
  { key: 'developer', href: '/dev', band: 'var(--color-spectrum-5)' },
];

// The cheapest single plan stands for all three; the pricing page compares them.
const PLANS: ReadonlyArray<{ name: string; plan: PlanDefinition; from?: boolean }> = [
  { name: home.plans.free_name, plan: PLAN_CATALOG.free },
  { name: home.plans.single_name, plan: PLAN_CATALOG.color_monthly, from: true },
  { name: home.plans.full_name, plan: PLAN_CATALOG.all_monthly },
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
      {PRODUCTS.map(({ key, href, band }, i) => {
        const p = home.products[key];
        return (
        <section
          key={href}
          className={`hm-product${i % 2 ? ' hm-product--flip' : ''}`}
          style={{ ['--hm-band' as string]: band }}
          aria-labelledby={`hm-product-${i}`}
        >
          <div className="hm-container hm-cols">
            <div className="hm-product__text">
              <h2 id={`hm-product-${i}`}>{p.name}</h2>
              <p className="hm-product__job">{p.job}</p>
              <p className="hm-product__tools">{contentList(p.tools).join(', ')}</p>
              <a className="hm-btn hm-btn--primary" href={href}>
                {fillTokens(p.button, { name: p.name })}
              </a>
            </div>
            <figure className="hm-shot hm-product__shot">
              <div className="hm-shot__frame">
                <img src={asset(p.image)} alt={p.alt} width={1344} height={756} loading="lazy" decoding="async" />
              </div>
            </figure>
          </div>
        </section>
        );
      })}

      {/* 3. One account across all three. */}
      <section className="hm-account" aria-labelledby="hm-account-title">
        <div className="hm-container hm-cols">
          <h2 id="hm-account-title">{home.account.title}</h2>
          <div className="hm-account__body">
            <p>{home.account.body}</p>
            <div className="hm-actions">
              {user ? (
                <a className="hm-link" href={STUDIO_PAGE_TO_PATH.saved} onClick={go('saved')}>
                  {home.account.signed_in_link}
                </a>
              ) : (
                <button type="button" className="hm-link" onClick={() => requireAuth(home.account.sign_up_prompt)}>
                  {home.account.signed_out_link}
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
              <h2 id="hm-plans-title">{home.plans.title}</h2>
              <a className="hm-link" href={STUDIO_PAGE_TO_PATH.pricing} onClick={go('pricing')}>
                {home.plans.compare_link}
              </a>
            </div>
            <ul className="hm-plans__list">
              {PLANS.map(({ name, plan, from }) => (
                <li key={name}>
                  <h3>{name}</h3>
                  <p className="hm-plans__price">
                    {from ? <span>{home.plans.from}</span> : null}
                    {monthly(plan.priceCents)}
                    {plan.priceCents ? <span>{home.plans.per_month}</span> : null}
                  </p>
                  <p>
                    {fillTokens(home.plans.limits, {
                      palettes: plan.maxSavedPalettes,
                      credits: plan.dailyAiCredits.toLocaleString('en-US'),
                    })}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. The close: the red field. */}
        <section className="hm-close" aria-labelledby="hm-close-title">
          <div className="hm-container hm-cols">
            <h2 id="hm-close-title">{home.close.title}</h2>
            <div className="hm-actions">
              <a className="hm-btn hm-btn--primary" href="/color">
                {home.close.button}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
