import { useEffect, useId, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { contrastRatio, normalizeHex } from '../utils/colorMath.ts';
import { isRouteMarkedComingSoon } from '../utils/siteStateHelpers.ts';
import { PRIZM_SCREENSHOTS, screenshotUrl } from '../data/screenshots.ts';

/*
 * Home page, Hallmark "Grid" theme (styles in src/styles/home.css, tokens in src/styles/tokens.css).
 * Sheets in order: today's colour as the hero field, the tools as an index, the product screen by
 * screen, a live contrast check on the ultramarine, one statement, and the red close.
 */

/* Approximate sRGB of the two print inks (tokens --color-print-dark / --color-print-light), used
   only to decide which one reads better on today's colour. The colour itself always comes from a token. */
const PRINT_DARK_HEX = '#141A2B';
const PRINT_LIGHT_HEX = '#F6F5F1';

function readsDark(hex: string): boolean {
  return contrastRatio(hex, PRINT_DARK_HEX) >= contrastRatio(hex, PRINT_LIGHT_HEX);
}

const TOOL_GROUPS: { title: string; tools: [string, string][] }[] = [
  {
    title: 'Make',
    tools: [
      ['palette-maker', 'Palette Maker'],
      ['gradient-generator', 'Gradient Generator'],
      ['quick-create', 'Quick Create'],
      ['photo-editor', 'Photo Editor'],
    ],
  },
  {
    title: 'Check',
    tools: [
      ['contrast', 'Contrast Checker'],
      ['pairing', 'Color Pairing'],
      ['design-preview', 'Design Preview'],
      ['css-generator', 'CSS Generator'],
    ],
  },
  {
    title: 'Explore',
    tools: [
      ['explorer', 'Color Explorer'],
      ['catalog', 'Color Catalog'],
      ['harmony', 'Color Harmony'],
      ['eyedropper', 'Image Eyedropper'],
    ],
  },
  {
    title: 'Daily and shared',
    tools: [
      ['daily-color', 'Color of the Day'],
      ['daily-palette', 'Palette of the Day'],
      ['ai', 'Prizm AI'],
      ['feed', 'Community Feed'],
    ],
  },
];

/** Screens shown in the switcher: existing captures of the real product. */
const SCREEN_FILES = [
  'palette-maker-1.webp',
  'gradient-generator-1.webp',
  'color-explorer-1.webp',
  'color-catalog-2.webp',
  'developer-portal-ide.webp',
];
const SCREENS = SCREEN_FILES.map((file) => PRIZM_SCREENSHOTS.find((s) => s.file === file)).filter(
  (s): s is (typeof PRIZM_SCREENSHOTS)[number] => Boolean(s)
);

interface TodayPick {
  hex: string;
  name: string;
}

function useTodayColor(): TodayPick | null {
  const [pick, setPick] = useState<TodayPick | null>(null);
  useEffect(() => {
    let live = true;
    apiClient
      .getDailyColor()
      .then((res: any) => {
        const hex = normalizeHex(res?.data?.today?.hex);
        if (live && res?.ok && hex) setPick({ hex, name: String(res.data.today.name || '') });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return pick;
}

export function HomePage() {
  const { navigate, siteStatus } = usePrizm();
  const today = useTodayColor();

  // Real links (crawlable, middle-click opens a tab), routed in-app on a normal click.
  const go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(page);
  };

  const heroStyle = (
    today
      ? {
          '--hero-field': today.hex,
          '--hero-print': readsDark(today.hex) ? 'var(--color-print-dark)' : 'var(--color-print-light)',
        }
      : {}
  ) as CSSProperties;

  return (
    <div className="hm prizm-page-enter">
      {/* 1. Hero: today's colour printed as the field; the head overprints it. */}
      <section className="hm-hero" aria-labelledby="hm-title" style={heroStyle}>
        <div className="hm-hero__field" aria-hidden="true" />
        <div className="hm-container hm-hero__inner">
          <div className="hm-hero__head">
            <h1 id="hm-title" className="hm-hero__title">
              Every color,
              <br />
              fully unfolded.
            </h1>
            {/* The same head again, clipped to the field and set in the print ink (an overprint). */}
            <div className="hm-hero__title hm-hero__overprint" aria-hidden="true">
              Every color,
              <br />
              fully unfolded.
            </div>
          </div>

          <div className="hm-cols hm-hero__foot">
            <div className="hm-hero__lede">
              <p>A free color studio in your browser, for designers and developers.</p>
              <div className="hm-actions">
                <a className="hm-btn hm-btn--primary" href={STUDIO_PAGE_TO_PATH['palette-maker']} onClick={go('palette-maker')}>
                  Make a palette
                </a>
                <a className="hm-link" href={STUDIO_PAGE_TO_PATH['daily-color']} onClick={go('daily-color')}>
                  See today&rsquo;s color
                </a>
              </div>
            </div>

            {today ? (
              <p className="hm-hero__today" aria-live="polite">
                <span className="hm-label">Color of the day</span>
                <span className="hm-hero__name">{today.name || today.hex}</span>
                <span className="hm-hero__hex">{today.hex}</span>
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* 2. Every tool, as an index. */}
      <section className="hm-tools" aria-labelledby="hm-tools-title">
        <div className="hm-container hm-cols">
          <div className="hm-tools__head">
            <h2 id="hm-tools-title">Sixteen tools in one studio</h2>
          </div>
          <div className="hm-tools__groups">
            {TOOL_GROUPS.map((group) => (
              <nav key={group.title} className="hm-tools__group" aria-label={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.tools.map(([page, label]) => (
                    <li key={page}>
                      <a className="hm-tool" href={STUDIO_PAGE_TO_PATH[page]} onClick={go(page)}>
                        {label}
                        {isRouteMarkedComingSoon(page, siteStatus) ? <span className="hm-tool__soon">Coming soon</span> : null}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </section>

      {/* 3. The product, one screen at a time. */}
      <ScreensSwitcher go={go} />

      {/* 4. A working contrast check on the ultramarine field. */}
      <ContrastField go={go} />

      {/* 5. One statement. */}
      <section className="hm-statement" aria-label="Accounts">
        <div className="hm-container hm-cols">
          <p>Most tools work without an account. You sign in to save palettes and post to the feed.</p>
        </div>
      </section>

      {/* 6. The close: the red field. */}
      <section className="hm-close" aria-labelledby="hm-close-title">
        <div className="hm-container hm-cols">
          <h2 id="hm-close-title">Start with one color</h2>
          <div className="hm-actions">
            <a className="hm-btn hm-btn--primary" href={STUDIO_PAGE_TO_PATH['palette-maker']} onClick={go('palette-maker')}>
              Open the Palette Maker
            </a>
            <a className="hm-link" href="https://www.buymeacoffee.com/PrizmStudios2026" target="_blank" rel="noopener noreferrer">
              Support Prizm on Buy Me a Coffee
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

type Go = (page: string) => (e: MouseEvent<HTMLAnchorElement>) => void;

function ScreensSwitcher({ go }: { go: Go }) {
  const [active, setActive] = useState(0);
  const baseId = useId();
  const shot = SCREENS[active];
  if (!shot) return null;
  const isPortal = shot.file.startsWith('developer-portal');

  return (
    <section className="hm-screens" aria-labelledby="hm-screens-title">
      <div className="hm-container">
        <div className="hm-cols hm-screens__top">
          <h2 id="hm-screens-title">What each tool looks like</h2>
          <div className="hm-tabs" role="tablist" aria-label="Screens">
            {SCREENS.map((s, i) => (
              <button
                key={s.file}
                type="button"
                role="tab"
                id={`${baseId}-tab-${i}`}
                aria-selected={i === active}
                aria-controls={`${baseId}-panel`}
                tabIndex={i === active ? 0 : -1}
                className="hm-tab"
                onClick={() => setActive(i)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                  e.preventDefault();
                  const next = (i + (e.key === 'ArrowRight' ? 1 : SCREENS.length - 1)) % SCREENS.length;
                  setActive(next);
                  document.getElementById(`${baseId}-tab-${next}`)?.focus();
                }}
              >
                {s.title === 'Developer Portal IDE' ? 'Developer Portal' : s.title === 'Color details' ? 'Color Catalog' : s.title}
              </button>
            ))}
          </div>
        </div>

        <figure className="hm-shot" role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${active}`}>
          <div className="hm-shot__frame">
            <img src={screenshotUrl(shot.file)} alt={shot.alt} width={1920} height={1080} loading="lazy" decoding="async" />
          </div>
          <figcaption>
            <span>{shot.caption}</span>
            {isPortal ? (
              <a className="hm-link" href="/developer-portal" target="_blank" rel="noopener noreferrer">
                Open the Developer Portal
              </a>
            ) : shot.route ? (
              <a className="hm-link" href={STUDIO_PAGE_TO_PATH[shot.route] || '/'} onClick={go(shot.route)}>
                Open {shot.route === 'catalog' ? 'the Color Catalog' : `the ${shot.title}`}
              </a>
            ) : null}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function verdictFor(ratio: number): string {
  if (ratio >= 7) return 'Passes AAA for body text.';
  if (ratio >= 4.5) return 'Passes AA for body text, not AAA.';
  if (ratio >= 3) return 'Large text only. Body text needs 4.5:1.';
  return 'Fails for text at any size.';
}

function ContrastField({ go }: { go: Go }) {
  const [fg, setFg] = useState('#F6F5F1');
  const [bg, setBg] = useState('#2B3A8F');
  const fgHex = normalizeHex(fg);
  const bgHex = normalizeHex(bg);
  const ratio = fgHex && bgHex ? contrastRatio(fgHex, bgHex) : null;

  return (
    <section className="hm-check" aria-labelledby="hm-check-title">
      <div className="hm-container hm-cols">
        <div className="hm-check__intro">
          <h2 id="hm-check-title">Will this text read?</h2>
          <p>Type two colors. The WCAG contrast ratio updates as you type.</p>
          <div className="hm-check__inputs">
            <label className="hm-input">
              <span className="hm-label">Text color</span>
              <input
                type="text"
                name="hm-text-color"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={fg}
                onChange={(e) => setFg(e.target.value)}
                aria-invalid={!fgHex}
                aria-describedby="hm-fg-help"
              />
              <span id="hm-fg-help" className="hm-input__help" role={fgHex ? undefined : 'alert'}>{fgHex ? '' : 'Use a HEX code, like #1A2B3C.'}</span>
            </label>
            <label className="hm-input">
              <span className="hm-label">Background</span>
              <input
                type="text"
                name="hm-background-color"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={bg}
                onChange={(e) => setBg(e.target.value)}
                aria-invalid={!bgHex}
                aria-describedby="hm-bg-help"
              />
              <span id="hm-bg-help" className="hm-input__help" role={bgHex ? undefined : 'alert'}>{bgHex ? '' : 'Use a HEX code, like #1A2B3C.'}</span>
            </label>
          </div>
          <div className="hm-actions">
            <a className="hm-link" href={STUDIO_PAGE_TO_PATH.contrast} onClick={go('contrast')}>
              Open the Contrast Checker
            </a>
          </div>
        </div>

        <div className="hm-check__result" aria-live="polite">
          {ratio ? <p className="hm-check__ratio">{`${ratio.toFixed(2)}:1`}</p> : null}
          <p className="hm-check__verdict">{ratio ? verdictFor(ratio) : 'Enter two HEX codes to see the ratio.'}</p>
          {fgHex && bgHex ? (
            <p className="hm-check__sample" style={{ color: fgHex, backgroundColor: bgHex }}>
              Headline in your colors
              <span>Body text at 16px, the size most paragraphs use.</span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
