import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookmarkPlus,
  Code2,
  Contrast,
  Layers,
  LayoutTemplate,
  Monitor,
  Palette,
  Paintbrush,
  Pipette,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { PrizmPage, TrendingPalette } from '../types/prizm';
import { getRecommendedTextColor } from '../utils/colorMath';
import { RippleBannerCanvas } from '../components/ui/RippleBannerCanvas';

const COLOR_SYSTEMS = [
  { code: 'HEX', label: 'notation', color: '#8B75C9' },
  { code: 'RGB', label: 'additive light', color: '#75A9D6' },
  { code: 'HSL', label: 'intuitive control', color: '#65BFA5' },
  { code: 'HWB', label: 'whiteness', color: '#E0AF68' },
  { code: 'CMYK', label: 'print ink', color: '#38BDF8' },
  { code: 'OKLCH', label: 'perceptual', color: '#E58B72' },
];

interface StudioCard {
  id: PrizmPage;
  title: string;
  desc: string;
  icon: React.ReactNode;
  iconColor: string;
  iconBg: string;
}

const STUDIO_CARDS: StudioCard[] = [
  {
    id: 'explorer',
    title: 'Color Explorer',
    desc: 'One color, every value. Adjust in HSL, RGB or HWB and read the math behind it.',
    icon: <Pipette size={18} />,
    iconColor: '#8B75C9',
    iconBg: 'rgba(139, 117, 201, 0.14)',
  },
  {
    id: 'harmony',
    title: 'Color Harmony',
    desc: 'Complementary, analogous, triadic and more — generated from the color wheel.',
    icon: <Palette size={18} />,
    iconColor: '#75A9D6',
    iconBg: 'rgba(117, 169, 214, 0.14)',
  },
  {
    id: 'pairing',
    title: 'Color Pairing',
    desc: 'Compare two colors for contrast, harmony relationship and colorblind safety.',
    icon: <Layers size={18} />,
    iconColor: '#65BFA5',
    iconBg: 'rgba(101, 191, 165, 0.14)',
  },
  {
    id: 'theory',
    title: 'Color Theory',
    desc: 'How RGB, HEX and HSL really work, with the arithmetic shown step by step.',
    icon: <BookOpen size={18} />,
    iconColor: '#E0AF68',
    iconBg: 'rgba(224, 175, 104, 0.14)',
  },
  {
    id: 'quick-create',
    title: 'Quick Create',
    desc: 'Pick a color and a harmony, get a five-color palette you can flip and save.',
    icon: <Sparkles size={18} />,
    iconColor: '#E58B72',
    iconBg: 'rgba(229, 139, 114, 0.14)',
  },
  {
    id: 'contrast',
    title: 'Contrast Checker',
    desc: 'Test any foreground against any background and see the WCAG verdict live.',
    icon: <Contrast size={18} />,
    iconColor: '#8B75C9',
    iconBg: 'rgba(139, 117, 201, 0.14)',
  },
  {
    id: 'design-preview',
    title: 'Design Preview',
    desc: 'Apply a palette to a real interface and judge it in context, not in isolation.',
    icon: <Monitor size={18} />,
    iconColor: '#75A9D6',
    iconBg: 'rgba(117, 169, 214, 0.14)',
  },
  {
    id: 'css-generator',
    title: 'CSS Generator',
    desc: 'Turn a palette into clean custom properties and copy them straight out.',
    icon: <Code2 size={18} />,
    iconColor: '#65BFA5',
    iconBg: 'rgba(101, 191, 165, 0.14)',
  },
];

export const HomePage: React.FC = () => {
  const { setActivePage, openPaletteInPage, savePalette, copyText } = usePrizm();

  const [communityFilter, setCommunityFilter] = useState<'All' | 'Dribbble' | 'Behance'>('All');
  const [trendingPalettes, setTrendingPalettes] = useState<TrendingPalette[]>([]);
  const [trendingSource, setTrendingSource] = useState<string>('gemini');
  const [loadingTrends, setLoadingTrends] = useState<boolean>(true);

  const loadTrending = useCallback(async (community: 'All' | 'Dribbble' | 'Behance', refresh = false) => {
    setLoadingTrends(true);
    try {
      const qs = new URLSearchParams();
      if (community !== 'All') qs.set('community', community);
      if (refresh) qs.set('refresh', '1');
      const res = await fetch(`/api/trending-palettes?${qs.toString()}`);
      const data = await res.json();
      if (Array.isArray(data.palettes)) {
        setTrendingPalettes(data.palettes);
        setTrendingSource(String(data.source || 'curated'));
      }
    } catch {
      // Keep previous palettes if network fails transiently
    } finally {
      setLoadingTrends(false);
    }
  }, []);

  useEffect(() => {
    loadTrending(communityFilter, false);
  }, [communityFilter, loadTrending]);

  return (
    <div className="space-y-10">
      {/* Large Atmospheric Ripple Hero Banner */}
      <section
        data-testid="home-hero-banner"
        className="relative overflow-hidden -mx-5 -mt-5 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8 min-h-[540px] flex flex-col justify-between px-6 sm:px-10 lg:px-14 pt-16 pb-7 border-b border-[var(--border)]"
      >
        <RippleBannerCanvas />

        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-3xl mx-auto py-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#121826]/85 border border-white/12 text-[11px] font-medium tracking-[0.18em] uppercase text-[#CBD5E1] mb-7">
            <Sparkles size={13} className="text-[#E0AF68]" />
            <span>Interactive Color Workspace</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight leading-[1.05] text-[#F8FAFC]">
            <span className="block">Every color,</span>
            <span className="block mt-1">
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, #8B75C9 0%, #75A9D6 28%, #65BFA5 56%, #E0AF68 78%, #E58B72 100%)',
                }}
              >
                fully unfolded
              </span>
              <span className="text-[#F8FAFC]">.</span>
            </span>
          </h1>

          <p className="mt-6 text-sm sm:text-base leading-relaxed text-[#CBD5E1]/90 max-w-xl">
            Prizm turns a single color into every value, relationship and contrast check you need —
            HEX, RGB, HSL, HWB, CMYK and OKLCH, explored, explained and adjusted.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setActivePage('explorer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E0AF68] hover:brightness-105 text-[#0B0F19] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Open the Explorer</span>
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => setActivePage('palette-maker')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#181F2E]/90 border border-white/15 hover:border-white/35 text-[#F8FAFC] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Generate a palette</span>
            </button>
          </div>
        </div>

        {/* Bottom Color Systems Strip */}
        <div className="relative z-10 max-w-6xl w-full mx-auto pt-5 border-t border-white/12 flex flex-wrap items-center justify-between gap-4">
          <span className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#94A3B8]">
            Color Systems
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {COLOR_SYSTEMS.map((sys) => (
              <div key={sys.code} className="inline-flex items-center gap-2 text-xs">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: sys.color }}
                />
                <span className="font-mono font-semibold text-[#F8FAFC]">{sys.code}</span>
                <span className="text-[#94A3B8]">{sys.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eight Tool Cards Grid */}
      <section className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {STUDIO_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setActivePage(card.id)}
              style={{ '--card-accent': card.iconColor } as React.CSSProperties}
              className="group text-left rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--card-accent)] hover:bg-[color-mix(in_srgb,var(--card-accent)_6%,var(--surface))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--card-accent)] p-6 transition-colors cursor-pointer flex flex-col justify-between min-h-[210px]"
            >
              <div className="space-y-4">
                <div
                  className="w-10 h-10 rounded-xl border border-[var(--border)] group-hover:border-[var(--card-accent)] transition-colors flex items-center justify-center"
                  style={{ backgroundColor: card.iconBg, color: card.iconColor }}
                >
                  {card.icon}
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-base font-semibold text-[var(--text)]">
                    {card.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {card.desc}
                  </p>
                </div>
              </div>

              <div className="pt-5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-widest uppercase transition-colors text-[var(--text-secondary)] group-hover:text-[var(--card-accent)]">
                <span>Open</span>
                <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Gemini Trending Palettes Section */}
      <section
        data-testid="trending-palettes-section"
        className="max-w-7xl mx-auto pb-4 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] mb-1">
              <Sparkles size={13} />
              <span>{trendingSource === 'gemini' ? 'Gemini Design Intelligence' : 'Community Color Intelligence'}</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--text)]">
              Trending Palettes
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Curated color movements inspired by Dribbble and Behance design communities
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
              {(['All', 'Dribbble', 'Behance'] as const).map((tab) => {
                const active = communityFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCommunityFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-[var(--accent-contrast)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                    }`}
                    style={active ? { backgroundColor: 'var(--accent)' } : undefined}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => loadTrending(communityFilter, true)}
              disabled={loadingTrends}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={loadingTrends ? 'animate-spin' : ''} />
              <span>{loadingTrends ? 'Fetching...' : 'Refresh Trends'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trendingPalettes.map((pal) => (
            <article
              key={pal.id}
              className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-[var(--text)]">
                      {pal.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] text-[10px] font-mono text-[var(--accent)]">
                      {pal.community}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {pal.description}
                  </p>
                </div>
                <span className="text-[11px] font-medium text-[var(--text-secondary)] shrink-0">
                  {pal.trendTag}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5 h-16">
                {pal.colors.map((hex, idx) => (
                  <button
                    key={`${pal.id}-${hex}-${idx}`}
                    type="button"
                    title={`Copy ${hex}`}
                    onClick={() => copyText(hex, 'HEX')}
                    className="rounded-lg border border-[var(--border)] flex items-end justify-center p-1 font-mono text-[10px] font-semibold cursor-pointer transition-transform hover:scale-[1.02]"
                    style={{ backgroundColor: hex, color: getRecommendedTextColor(hex) }}
                  >
                    <span className="truncate">{hex}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openPaletteInPage(pal.colors, 'palette-maker')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <Paintbrush size={12} />
                  <span>Open in Palette Maker</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPaletteInPage(pal.colors, 'design-preview')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <LayoutTemplate size={12} />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => savePalette(pal.name, pal.colors, `${pal.community} Trend`)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer ml-auto"
                >
                  <BookmarkPlus size={12} />
                  <span>Save</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

