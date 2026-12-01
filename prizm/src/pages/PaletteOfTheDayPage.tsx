import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Compass,
  Copy,
  History,
  Layout,
  Palette,
  RotateCcw,
  Share2,
  Shuffle,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { COLOR_CATALOG } from '../data/colorCatalog.ts';
import type { ColorEntry } from '../types/prizm.ts';
import {
  getAllColorFormats,
  normalizeHex,
  recommendedTextColor,
} from '../utils/colorMath.ts';
import {
  generateUniquePaletteTitle,
  pickUniformRandomPalette,
} from '../utils/dailyColor.ts';
import { apiClient } from '../utils/apiClient.ts';
import { usePrizm } from '../context/PrizmContext.tsx';

export interface DailyPaletteArchiveItem {
  id: string;
  title: string;
  colors: { hex: string; name: string; family?: string }[];
  createdAt: string;
  isManualOverride?: boolean;
  resetCount?: number;
}

/**
 * Draws a harmonically cohesive 5-color palette without replacement:
 * Slot 1 picks from N unique catalog colors, Slot 2 from N-1, Slot 3 from N-2,
 * Slot 4 from N-3, and Slot 5 from N-4 — guaranteeing 5 distinct HEX codes.
 */
export function drawRandomFiveColorPalette(excludeHexes: Iterable<string> = []): ColorEntry[] {
  return pickUniformRandomPalette(COLOR_CATALOG, 5, undefined, excludeHexes);
}

function hydrateCatalogEntries(
  slots: { hex: string; name?: string; family?: string }[]
): ColorEntry[] {
  return slots.map((slot) => {
    const norm = normalizeHex(slot.hex) || slot.hex.toUpperCase();
    const match = COLOR_CATALOG.find(
      (c) => (normalizeHex(c.hex) || c.hex.toUpperCase()) === norm
    );
    if (match) {
      return {
        ...match,
        hex: norm,
        name: slot.name || match.name,
      };
    }
    return {
      name: slot.name || `Custom ${norm}`,
      hex: norm,
      family: (slot.family as ColorEntry['family']) || 'Purple',
      tags: ['daily-palette'],
    };
  });
}

export function PaletteOfTheDayPage() {
  const {
    setActiveColor,
    setActivePalette,
    navigate,
    saveColorToAccount,
    savePaletteToAccount,
    showToast,
  } = usePrizm();

  const seenTitlesRef = useRef<Set<string>>(new Set());

  const initialDraw = useMemo(() => {
    const entries = drawRandomFiveColorPalette();
    const title = generateUniquePaletteTitle(entries, seenTitlesRef.current);
    seenTitlesRef.current.add(title.toLowerCase());
    return { entries, title };
  }, []);

  const [paletteEntries, setPaletteEntries] = useState<ColorEntry[]>(initialDraw.entries);
  const [paletteTitle, setPaletteTitle] = useState<string>(initialDraw.title);
  const [officialPick, setOfficialPick] = useState<DailyPaletteArchiveItem | null>(null);
  const [historyList, setHistoryList] = useState<DailyPaletteArchiveItem[]>([]);
  const [isCustomRoll, setIsCustomRoll] = useState<boolean>(false);
  const [drawCount, setDrawCount] = useState<number>(1);
  const [copiedKey, setCopiedKey] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getDailyPalette()
      .then((res) => {
        if (cancelled || !res.ok || !res.data?.today) return;
        const today: DailyPaletteArchiveItem = res.data.today;
        const history: DailyPaletteArchiveItem[] = Array.isArray(res.data.history)
          ? res.data.history
          : [today];

        for (const item of history) {
          if (item?.title) {
            seenTitlesRef.current.add(item.title.toLowerCase());
          }
        }
        if (today.title) {
          seenTitlesRef.current.add(today.title.toLowerCase());
        }

        setOfficialPick(today);
        setHistoryList(history);
        if (Array.isArray(today.colors) && today.colors.length === 5) {
          setPaletteEntries(hydrateCatalogEntries(today.colors));
          setPaletteTitle(
            today.title || generateUniquePaletteTitle(today.colors, seenTitlesRef.current)
          );
          setIsCustomRoll(false);
        }
      })
      .catch(() => {
        // Keep local harmonic draw when offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const hexColors = useMemo(
    () => paletteEntries.map((entry) => entry.hex),
    [paletteEntries]
  );

  const handleReroll = useCallback(() => {
    const nextEntries = drawRandomFiveColorPalette(paletteEntries.map((e) => e.hex));
    const nextTitle = generateUniquePaletteTitle(nextEntries, seenTitlesRef.current);
    seenTitlesRef.current.add(nextTitle.toLowerCase());
    setPaletteEntries(nextEntries);
    setPaletteTitle(nextTitle);
    setIsCustomRoll(true);
    setDrawCount((c) => c + 1);
  }, [paletteEntries]);

  const handleRestoreOfficial = useCallback(() => {
    if (!officialPick) return;
    setPaletteEntries(hydrateCatalogEntries(officialPick.colors));
    setPaletteTitle(officialPick.title);
    setIsCustomRoll(false);
  }, [officialPick]);

  const handleSelectArchivePalette = useCallback((item: DailyPaletteArchiveItem) => {
    setPaletteEntries(hydrateCatalogEntries(item.colors));
    setPaletteTitle(item.title);
    setIsCustomRoll(officialPick ? item.id !== officialPick.id : false);
  }, [officialPick]);

  const copyValue = useCallback(
    (value: string, label: string, key: string) => {
      navigator.clipboard?.writeText(value);
      setCopiedKey(key);
      showToast(`Copied ${label}`);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev));
      }, 1400);
    },
    [showToast]
  );

  const handleLoadInPaletteMaker = useCallback(() => {
    setActivePalette(hexColors);
    showToast(`Loaded "${paletteTitle}" into Palette Maker`);
    navigate('palette-maker');
  }, [hexColors, navigate, paletteTitle, setActivePalette, showToast]);

  const handleOpenInDesignPreview = useCallback(() => {
    setActivePalette(hexColors);
    showToast(`Loaded "${paletteTitle}" into Design Preview`);
    navigate('design-preview');
  }, [hexColors, navigate, paletteTitle, setActivePalette, showToast]);

  const handleShareToFeed = useCallback(() => {
    setActivePalette(hexColors);
    navigate('feed');
  }, [hexColors, navigate, setActivePalette]);

  const handleSavePalette = useCallback(() => {
    savePaletteToAccount(hexColors, paletteTitle || `Random 5-Color Draw #${drawCount}`);
  }, [drawCount, hexColors, paletteTitle, savePaletteToAccount]);

  const handleCopyCssVariables = useCallback(() => {
    const lines = [
      `/* ${paletteTitle} */`,
      ':root {',
      ...paletteEntries.map(
        (entry, idx) =>
          `  --palette-${idx + 1}: ${entry.hex}; /* ${entry.name} */`
      ),
      '}',
    ].join('\n');
    copyValue(lines, 'CSS variables', 'css-vars');
  }, [copyValue, paletteEntries, paletteTitle]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] text-xs font-medium mb-2">
            <Sparkles size={13} />
            <span>7,046,099,994,318 combinations, Harmonically Cohesive, Zero Duplicates</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text)]">
              {paletteTitle}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]">
              {isCustomRoll ? `Custom Roll #${drawCount}` : 'Featured Palette of the Day'}
            </span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Five colors drawn each day from the {COLOR_CATALOG.length} named colors in the Prizm catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReroll}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shadow-md min-h-10"
          >
            <Shuffle size={14} />
            Randomize 5 Colors
          </button>
          {isCustomRoll && officialPick && (
            <button
              type="button"
              onClick={handleRestoreOfficial}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer min-h-10"
            >
              <RotateCcw size={14} />
              Featured pick
            </button>
          )}
          <button
            type="button"
            onClick={handleSavePalette}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer min-h-10"
          >
            <Bookmark size={14} />
            Save palette
          </button>
          <button
            type="button"
            onClick={handleLoadInPaletteMaker}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer min-h-10"
          >
            <Sliders size={14} />
            Palette Maker
          </button>
          <button
            type="button"
            onClick={handleOpenInDesignPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer min-h-10"
          >
            <Layout size={14} />
            Design Preview
          </button>
          <button
            type="button"
            onClick={handleShareToFeed}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer min-h-10"
          >
            <Share2 size={14} />
            Post palette
          </button>
        </div>
      </div>

      {/* 5-Color Hero Strip */}
      <div className="rounded-3xl overflow-hidden border border-[var(--border)] shadow-xl bg-[var(--surface)]">
        <div className="grid grid-cols-1 sm:grid-cols-5 min-h-[260px] sm:min-h-[320px]">
          {paletteEntries.map((entry, idx) => {
            const fg = recommendedTextColor(entry.hex);
            const copyId = `strip-${idx}`;
            return (
              <div
                key={`${entry.hex}-${idx}`}
                className="relative flex flex-col justify-between p-5 transition-all group"
                style={{ backgroundColor: entry.hex, color: fg }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md"
                    style={{
                      backgroundColor:
                        fg === '#FFFFFF' ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.35)',
                    }}
                  >
                    #{idx + 1}, {entry.family || 'Catalog'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyValue(entry.hex, entry.hex, copyId)}
                    className="min-w-10 min-h-10 inline-flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      backgroundColor:
                        fg === '#FFFFFF' ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.35)',
                    }}
                    title={`Copy ${entry.hex}`}
                  >
                    {copiedKey === copyId ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>

                <div className="mt-12">
                  <div className="text-lg font-bold tracking-tight leading-snug">
                    {entry.name}
                  </div>
                  <div className="text-sm font-mono font-medium mt-0.5">
                    {entry.hex}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3.5 bg-[var(--surface)] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Palette size={14} className="text-[var(--accent)]" />
            <span className="font-medium text-[var(--text)]">{paletteTitle}</span>
            <span>· 5 unique catalog slots (dark to light harmonic progression)</span>
          </div>
          <button
            type="button"
            onClick={handleCopyCssVariables}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-mono font-medium text-[var(--text)] cursor-pointer min-h-10"
          >
            {copiedKey === 'css-vars' ? <Check size={13} /> : <Copy size={13} />}
            Copy CSS Variables
          </button>
        </div>
      </div>

      {/* Detailed 5-Color Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {paletteEntries.map((entry, idx) => {
          const formats = getAllColorFormats(entry.hex).strings;
          const rgbStr = formats.rgb;
          const hslStr = formats.hsl;
          const oklchStr = formats.oklch;
          const fg = recommendedTextColor(entry.hex);

          return (
            <div
              key={`detail-${entry.hex}-${idx}`}
              className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div
                  className="h-24 p-3.5 flex items-end justify-between"
                  style={{ backgroundColor: entry.hex, color: fg }}
                >
                  <div>
                    <div className="text-xs font-bold leading-tight">{entry.name}</div>
                    <div className="text-xs font-mono">{entry.hex}</div>
                  </div>
                  <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-black/55 text-white">
                    {entry.family || 'Color'}
                  </span>
                </div>

                <div className="p-3.5 space-y-2 text-xs">
                  {[
                    { label: 'HEX', val: entry.hex },
                    { label: 'RGB', val: rgbStr },
                    { label: 'HSL', val: hslStr },
                    { label: 'OKLCH', val: oklchStr },
                  ].map((fmt) => {
                    const fmtKey = `${entry.hex}-${fmt.label}`;
                    return (
                      <button
                        key={fmt.label}
                        type="button"
                        onClick={() => copyValue(fmt.val, `${entry.name} ${fmt.label}`, fmtKey)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer min-h-10"
                      >
                        <span className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                          {fmt.label}
                        </span>
                        <span className="font-mono text-xs text-[var(--text)] truncate">
                          {fmt.val}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 pt-0 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(entry.hex);
                    navigate('explorer');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                >
                  <Compass size={12} />
                  Explore
                </button>
                <button
                  type="button"
                  onClick={() => saveColorToAccount(entry.hex, entry.name)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                  title={`Save ${entry.name}`}
                >
                  <Bookmark size={12} />
                  Save
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Palette of the Day Archive */}
      {historyList.length > 0 && (
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History size={15} className="text-[var(--accent)]" />
              <h2 className="text-sm font-bold text-[var(--text)]">
                Recent palettes of the day
              </h2>
            </div>
            <span className="text-xs text-[var(--text-secondary)]">
              Click any palette to load its 5 colors
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {historyList.slice(0, 9).map((item) => {
              const isSelected =
                item.title === paletteTitle &&
                item.colors.every((c, i) => paletteEntries[i]?.hex === c.hex);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectArchivePalette(item)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/30'
                      : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)]/60'
                  }`}
                >
                  <div className="flex h-8 rounded-lg overflow-hidden border border-black/10 mb-2">
                    {item.colors.map((c, idx) => (
                      <div
                        key={`${item.id}-${c.hex}-${idx}`}
                        className="flex-1 h-full"
                        style={{ backgroundColor: c.hex }}
                        title={`${c.name} (${c.hex})`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text)] truncate">
                      {item.title}
                    </span>
                    <span className="text-xs font-mono text-[var(--text-secondary)] shrink-0">
                      {String(item.createdAt || '').slice(0, 10)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
export default PaletteOfTheDayPage;
