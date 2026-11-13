import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Clock,
  Compass,
  Copy,
  Eye,
  Lock,
  Sparkles,
  SunMedium,
} from 'lucide-react';
import { COLOR_CATALOG } from '../data/colorCatalog';
import { usePrizm } from '../context/PrizmContext';
import type { ColorblindnessType } from '../types/prizm';
import {
  describeColor,
  getAllColorFormats,
  getContrastRatio,
  getRecommendedTextColor,
  getWcagRating,
  simulateColorblindness,
} from '../utils/colorMath';
import {
  COTD_COOLDOWN_DAYS,
  getLocalDayKey,
  resolveColorOfTheDay,
  type ColorOfTheDayResolution,
  type ColorOfTheDayState,
} from '../utils/colorOfTheDay';

const STORAGE_KEY = 'prizm_cotd_state';

function loadCotdState(): ColorOfTheDayState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ColorOfTheDayState) : null;
  } catch {
    return null;
  }
}

export const ColorOfTheDayPage: React.FC = () => {
  const { copyText, saveColor, openInExplorer } = usePrizm();
  const [cvdMode, setCvdMode] = useState<ColorblindnessType>('deuteranopia');
  const [resolution] = useState<ColorOfTheDayResolution>(() => {
    const todayKey = getLocalDayKey();
    const res = resolveColorOfTheDay({
      catalog: COLOR_CATALOG,
      state: loadCotdState(),
      todayKey,
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.state));
    } catch {
      // ignore storage errors
    }
    return res;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resolution.state));
    } catch {
      // ignore
    }
  }, [resolution]);

  const { selected, state, eligibleCount, lockedEntries } = resolution;
  const formats = getAllColorFormats(selected.hex);
  const info = describeColor(selected.hex);
  const textOnSwatch = getRecommendedTextColor(selected.hex);
  const contrastWhite = getContrastRatio(selected.hex, '#FFFFFF');
  const contrastBlack = getContrastRatio(selected.hex, '#000000');
  const ratingWhite = getWcagRating(contrastWhite);
  const ratingBlack = getWcagRating(contrastBlack);
  const cvdHex = simulateColorblindness(selected.hex, cvdMode);

  const technicalRows = [
    { label: 'HEX', value: formats.formatted.hex },
    { label: 'RGB', value: formats.formatted.rgb },
    { label: 'HSL', value: formats.formatted.hsl },
    { label: 'HSV', value: formats.formatted.hsv },
    { label: 'HWB', value: formats.formatted.hwb },
    { label: 'CMYK', value: formats.formatted.cmyk },
    { label: 'OKLCH', value: formats.formatted.oklch },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] mb-1">
            <SunMedium size={14} />
            <span>Daily Catalog Selection · {state.currentDayKey}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">Color of the Day</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Drawn daily from {COLOR_CATALOG.length} catalog colors — selected colors lock for {COTD_COOLDOWN_DAYS} days before returning to the hat
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(selected.hex, 'HEX')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <Copy size={14} />
            <span>Copy HEX</span>
          </button>
          <button
            type="button"
            onClick={() => saveColor(selected.hex, selected.name)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
          >
            <BookmarkPlus size={14} />
            <span>Save Color</span>
          </button>
          <button
            type="button"
            onClick={() => openInExplorer(selected.hex)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Compass size={14} />
            <span>View in Explorer</span>
          </button>
        </div>
      </div>

      {/* Hero Swatch Card */}
      <section
        data-testid="cotd-hero-swatch"
        className="rounded-2xl border border-[var(--border)] p-6 sm:p-8 min-h-[220px] flex flex-col justify-between shadow-lg"
        style={{ backgroundColor: selected.hex, color: textOnSwatch }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/20 text-white text-xs font-medium">
            <Sparkles size={13} />
            <span>{selected.family} Family · {info.temperature}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/20 text-white font-mono text-xs">
            <Lock size={12} />
            <span>Locked for {COTD_COOLDOWN_DAYS} days after today</span>
          </span>
        </div>

        <div className="pt-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {selected.name}
          </h2>
          <div className="font-mono text-sm sm:text-base opacity-90 mt-1">
            {formats.hex} · {formats.formatted.rgb} · {formats.formatted.oklch}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Rich Editorial Info */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">
              Pigment Dossier &amp; Cultural Context
            </h2>

            <div className="space-y-4 text-sm leading-relaxed">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Description
                </h3>
                <p className="text-[var(--text)] mt-1">{selected.description}</p>
              </div>

              <div className="pt-3 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  History &amp; Origins
                </h3>
                <p className="text-[var(--text-secondary)] mt-1">{selected.history}</p>
              </div>

              <div className="pt-3 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Color Psychology
                </h3>
                <p className="text-[var(--text-secondary)] mt-1">{selected.psychology}</p>
              </div>

              <div className="pt-3 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Symbolic Meaning
                </h3>
                <p className="text-[var(--text)] mt-1">{selected.meaning}</p>
              </div>

              <div className="pt-3 border-t border-[var(--border)]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Possible Applications
                </h3>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selected.applications.map((app) => (
                    <span
                      key={app}
                      className="px-3 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)]"
                    >
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 137-Day Hat & Cooldown Pool */}
          <section
            data-testid="cotd-cooldown-pool"
            className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--text)]">
                  137-Day Cooldown Selection Pool
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Each color in the catalog stays locked for {COTD_COOLDOWN_DAYS} days after selection, then re-enters the eligible hat for random drawing without guarantee.
                </p>
              </div>
              <Clock size={18} className="text-[var(--accent)] shrink-0 mt-0.5" />
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">In the Hat (Eligible)</div>
                <div className="font-mono text-lg font-bold text-[var(--text)] tabular-nums mt-0.5">
                  {eligibleCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Locked (Cooldown)</div>
                <div className="font-mono text-lg font-bold text-[var(--accent)] tabular-nums mt-0.5">
                  {lockedEntries.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Timer Length</div>
                <div className="font-mono text-lg font-bold text-[var(--text)] tabular-nums mt-0.5">
                  {COTD_COOLDOWN_DAYS}d
                </div>
              </div>
            </div>

            <div className="space-y-2 max-h-52 overflow-auto pr-1">
              {lockedEntries.map((item) => (
                <div
                  key={item.entry.hex}
                  className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded-md border border-[var(--border)] shrink-0"
                      style={{ backgroundColor: item.entry.hex }}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text)] truncate">{item.entry.name}</div>
                      <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {item.entry.hex} · Picked {item.selectedDayKey}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-semibold text-[var(--text)]">
                      {item.daysRemaining}d left
                    </div>
                    <div className="text-[10px] text-[var(--text-secondary)]">
                      Re-enters hat {item.unlockDayKey}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Technical Values, Accessibility & CVD */}
        <aside className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Technical Color Values
            </h2>
            <div className="divide-y divide-[var(--border)]">
              {technicalRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--text-secondary)] font-medium">{row.label}</span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-[var(--text)] truncate">
                      {row.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(row.value, row.label)}
                      aria-label={`Copy ${row.label}`}
                      className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--text)]">
              Accessibility &amp; Vision Simulation
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Contrast vs White</div>
                <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
                  {contrastWhite}:1 ({ratingWhite.label})
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Contrast vs Black</div>
                <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
                  {contrastBlack}:1 ({ratingBlack.label})
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Eye size={14} className="text-[var(--accent)]" />
                <span>Colorblindness Simulation</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] as ColorblindnessType[]).map(
                  (mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setCvdMode(mode)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer ${
                        cvdMode === mode
                          ? 'text-[var(--accent-contrast)]'
                          : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)]'
                      }`}
                      style={cvdMode === mode ? { backgroundColor: 'var(--accent)' } : undefined}
                    >
                      {mode}
                    </button>
                  )
                )}
              </div>
              <div
                className="h-12 rounded-xl border border-[var(--border)] px-3.5 flex items-center justify-between font-mono text-xs font-semibold"
                style={{ backgroundColor: cvdHex, color: getRecommendedTextColor(cvdHex) }}
              >
                <span className="capitalize">{cvdMode}</span>
                <span>{cvdHex}</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
