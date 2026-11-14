import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Blend,
  Bookmark,
  Check,
  Clock,
  Compass,
  Copy,
  Pipette,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { COLOR_CATALOG } from '../data/colorCatalog.ts';
import type { CatalogColor } from '../data/colorCatalog.ts';
import {
  DAILY_COOLDOWN_DAYS,
  formatUtcCountdown,
  formatUtcResetTime,
  getDeterministicPreviewDailyColor,
} from '../utils/dailyColor.ts';
import {
  contrastRatio,
  describeColor,
  getAllColorFormats,
  normalizeHex,
  recommendedTextColor,
  wcagLevel,
} from '../utils/colorMath.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';

interface DailyPickState {
  pickDate: string;
  hex: string;
  name: string;
  catalog: Partial<CatalogColor> | null;
  resetAt: string | null;
  resetCount: number;
  isManualOverride: boolean;
}

interface DailyHistoryItem {
  pickDate?: string;
  pick_date?: string;
  hex: string;
  name?: string;
}

function getTodayUtcIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildRichCatalogMeta(
  hex: string | undefined,
  name: string | undefined,
  catalogOverride: Partial<CatalogColor> | null = null
) {
  const norm = normalizeHex(hex || '') || '#8B75C9';
  const catalogMatch =
    (catalogOverride && catalogOverride.description ? catalogOverride : null) ||
    COLOR_CATALOG.find((entry) => normalizeHex(entry.hex) === norm) ||
    null;
  const desc = describeColor(norm);
  const applicationsList = Array.isArray(catalogMatch?.applications)
    ? catalogMatch.applications
    : desc.applications;
  const designUse =
    catalogMatch?.designUse ||
    (Array.isArray(applicationsList)
      ? applicationsList.join(' · ')
      : String(applicationsList || 'UI Accents · Brand Surfaces'));

  return {
    name: catalogMatch?.name || name || norm,
    hex: norm,
    family: catalogMatch?.family || desc.family,
    temperature: catalogMatch?.temperature || desc.temperature,
    brightness: catalogMatch?.brightness || desc.brightness,
    description:
      catalogMatch?.description ||
      `${name || norm} (${norm}) is a ${desc.summary.toLowerCase()}`,
    history:
      catalogMatch?.history ||
      'Selected from the Prizm curated pigment and digital spectrum lexicon.',
    psychology:
      catalogMatch?.psychology ||
      'Balances expressive chromatic character with digital interface legibility.',
    meaning: catalogMatch?.meaning || '',
    designUse,
  };
}

export function ColorOfTheDayPage() {
  const {
    activeColor,
    setActiveColor,
    openColorMixer,
    saveColorToAccount,
    navigate,
    showToast,
  } = usePrizm();

  const [loading, setLoading] = useState(true);
  const [isOfflinePreview, setIsOfflinePreview] = useState(false);
  const [todayPick, setTodayPick] = useState<DailyPickState | null>(null);
  const [inspectedPick, setInspectedPick] = useState<DailyPickState | null>(null);
  const [dailyMeta, setDailyMeta] = useState<{
    resetAt: string | null;
    resetCount: number;
    isManualOverride: boolean;
  }>({
    resetAt: null,
    resetCount: 0,
    isManualOverride: false,
  });
  const [utcCountdown, setUtcCountdown] = useState<string>(() => formatUtcCountdown());
  const [recentHistory, setRecentHistory] = useState<DailyHistoryItem[]>([]);
  const [stats, setStats] = useState({
    totalCount: COLOR_CATALOG.length,
    eligibleCount: COLOR_CATALOG.length,
    blockedCount: 0,
    cooldownDays: DAILY_COOLDOWN_DAYS,
  });
  const [copiedKey, setCopiedKey] = useState('');
  const mountedRef = useRef(true);
  const fetchSeqRef = useRef(0);

  const loadDailyColor = useCallback(async () => {
    const reqSeq = ++fetchSeqRef.current;
    setLoading(true);
    const todayUtcIso = getTodayUtcIso();

    try {
      const res = await apiClient.getDailyColor();
      if (!mountedRef.current || reqSeq !== fetchSeqRef.current) return;
      if (res.ok && res.data?.today?.hex) {
        const apiToday = res.data.today;
        const resetAt: string | null = apiToday.resetAt ?? res.data.resetAt ?? null;
        const resetCount = Number(apiToday.resetCount ?? res.data.resetCount ?? 0);
        const isManualOverride = Boolean(
          apiToday.isManualOverride ?? res.data.isManualOverride
        );
        const pick: DailyPickState = {
          pickDate: apiToday.pickDate || apiToday.pick_date || todayUtcIso,
          hex: normalizeHex(apiToday.hex) || '#8B75C9',
          name: apiToday.name || 'Daily Color',
          catalog: apiToday.catalog || null,
          resetAt,
          resetCount,
          isManualOverride,
        };
        setTodayPick(pick);
        setDailyMeta({ resetAt, resetCount, isManualOverride });
        setInspectedPick(null);
        setRecentHistory(Array.isArray(res.data.recentPicks) ? res.data.recentPicks : []);
        setStats({
          totalCount: Number(res.data.stats?.totalCount ?? COLOR_CATALOG.length),
          eligibleCount: Number(res.data.stats?.eligibleCount ?? COLOR_CATALOG.length),
          blockedCount: Number(res.data.stats?.blockedCount ?? 0),
          cooldownDays: Number(res.data.stats?.cooldownDays ?? DAILY_COOLDOWN_DAYS),
        });
        setIsOfflinePreview(Boolean(res.data.offline));
        setLoading(false);
        return;
      }
    } catch {
      // Fallback seamlessly to deterministic offline preview
    }

    if (!mountedRef.current || reqSeq !== fetchSeqRef.current) return;

    const preview = getDeterministicPreviewDailyColor(COLOR_CATALOG, todayUtcIso);
    setTodayPick({
      pickDate: todayUtcIso,
      hex: preview?.hex || '#8B75C9',
      name: preview?.name || 'Prizm Orchid',
      catalog: preview || null,
      resetAt: null,
      resetCount: 0,
      isManualOverride: false,
    });
    setDailyMeta({ resetAt: null, resetCount: 0, isManualOverride: false });
    setInspectedPick(null);
    setRecentHistory([]);
    setStats({
      totalCount: COLOR_CATALOG.length,
      eligibleCount: COLOR_CATALOG.length,
      blockedCount: 0,
      cooldownDays: DAILY_COOLDOWN_DAYS,
    });
    setIsOfflinePreview(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadDailyColor();
    return () => {
      mountedRef.current = false;
    };
  }, [loadDailyColor]);

  useEffect(() => {
    setUtcCountdown(formatUtcCountdown());
    const interval = setInterval(() => {
      setUtcCountdown(formatUtcCountdown());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!copiedKey) return undefined;
    const timer = setTimeout(() => setCopiedKey(''), 1500);
    return () => clearTimeout(timer);
  }, [copiedKey]);

  const displayedPick = inspectedPick || todayPick;
  const isViewingArchive = Boolean(
    inspectedPick && todayPick && inspectedPick.pickDate !== todayPick.pickDate
  );
  const hasResetOrOverride = Boolean(
    !isViewingArchive &&
      (dailyMeta.isManualOverride ||
        Boolean(
          dailyMeta.resetAt &&
            todayPick?.pickDate &&
            String(dailyMeta.resetAt).startsWith(todayPick.pickDate)
        ))
  );
  const resetTimeLabel = formatUtcResetTime(dailyMeta.resetAt);

  const displayHex = normalizeHex(displayedPick?.hex || '') || '#8B75C9';
  const catalogMeta = useMemo(
    () => buildRichCatalogMeta(displayHex, displayedPick?.name, displayedPick?.catalog),
    [displayHex, displayedPick?.name, displayedPick?.catalog]
  );
  const formats = useMemo(() => getAllColorFormats(displayHex), [displayHex]);
  const textOnBanner = useMemo(() => recommendedTextColor(displayHex), [displayHex]);
  const vsWhite = useMemo(() => contrastRatio(displayHex, '#FFFFFF'), [displayHex]);
  const vsSlate = useMemo(() => contrastRatio(displayHex, '#0F172A'), [displayHex]);

  const copyFormatRow = async (key: string, label: string, value: string) => {
    await copyTextToClipboard(value);
    setCopiedKey(key);
    showToast(`Copied ${label}: ${value}`);
  };

  if (loading && !todayPick) {
    return (
      <div className="prizm-page-enter space-y-6 pb-12 max-w-6xl">
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded-lg bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        </div>
        <div className="h-72 rounded-3xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-44 rounded-3xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
          <div className="h-44 rounded-3xl bg-[var(--surface)] border border-[var(--border)] animate-pulse" />
        </div>
      </div>
    );
  }

  const formatRows = [
    { key: 'hex', label: 'HEX', value: formats.strings.hex },
    { key: 'rgb', label: 'RGB', value: formats.strings.rgb },
    { key: 'hsl', label: 'HSL', value: formats.strings.hsl },
    { key: 'oklch', label: 'OKLCH', value: formats.strings.oklch },
  ];

  const cooldownDays = stats.cooldownDays || DAILY_COOLDOWN_DAYS;
  const totalCount = stats.totalCount || COLOR_CATALOG.length;
  const eligibleCount = stats.eligibleCount ?? totalCount;

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-6xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] flex items-center gap-2.5">
            <Sun className="text-[var(--accent)]" size={26} /> Color of the Day
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            One shared daily pigment drawn uniformly in UTC across the full Prizm catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold font-mono bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
            <Clock size={13} className="text-[var(--accent)]" />
            <span>Next UTC draw in {utcCountdown}</span>
          </span>
          {isOfflinePreview && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] prizm-ui-noselect">
              <AlertCircle size={13} className="text-[var(--warning)]" />
              Offline Preview
            </span>
          )}
          {isViewingArchive && todayPick && (
            <button
              type="button"
              onClick={() => setInspectedPick(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)] cursor-pointer prizm-ui-noselect"
            >
              Back to Today ({todayPick.pickDate})
            </button>
          )}
          <button
            type="button"
            onClick={loadDailyColor}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-semibold text-[var(--text)] cursor-pointer disabled:opacity-50 prizm-ui-noselect"
          >
            <RotateCcw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Hero Daily Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-lg">
        <div
          className="p-7 sm:p-9 min-h-[220px] flex flex-col justify-between gap-6"
          style={{ backgroundColor: displayHex, color: textOnBanner }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
              <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-black/20 backdrop-blur-xs">
                {catalogMeta.family} Family
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-black/15 font-mono">
                UTC {displayedPick?.pickDate}
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-black/15">
                {isViewingArchive ? 'Archived Pick' : "Today's Draw"}
              </span>
              {hasResetOrOverride && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/25 backdrop-blur-xs">
                  <Sparkles size={11} />
                  {dailyMeta.isManualOverride
                    ? 'Curated Override'
                    : `Refreshed Pick${dailyMeta.resetCount > 0 ? ` · #${dailyMeta.resetCount}` : ''}${resetTimeLabel ? ` · ${resetTimeLabel}` : ''}`}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold prizm-ui-noselect">
              <span className="px-3 py-1 rounded-full bg-black/20">
                vs #FFFFFF: {vsWhite.toFixed(2)}:1 ({wcagLevel(vsWhite)})
              </span>
              <span className="px-3 py-1 rounded-full bg-black/20">
                vs #0F172A: {vsSlate.toFixed(2)}:1 ({wcagLevel(vsSlate)})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight select-text">
                {catalogMeta.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <code className="text-lg sm:text-xl font-mono font-bold select-text">
                  {displayHex}
                </code>
                <span className="text-xs opacity-90 font-medium prizm-ui-noselect">
                  {catalogMeta.temperature} &middot; {catalogMeta.brightness}
                </span>
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-2xl bg-black/20 backdrop-blur-xs text-xs font-medium prizm-ui-noselect">
              {eligibleCount} / {totalCount} colors eligible &middot; {cooldownDays}-day non-repeat cooldown
            </div>
          </div>
        </div>

        {/* Action Toolbar + Copyable Formats */}
        <div className="p-5 sm:p-6 space-y-5 bg-[var(--surface)]">
          <div className="flex flex-wrap items-center gap-2.5 prizm-ui-noselect">
            <button
              type="button"
              onClick={() => {
                setActiveColor(displayHex);
                navigate('explorer');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <Compass size={14} /> Open in Explorer
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveColor(displayHex);
                showToast(`Active color set to ${displayHex}`, 'success');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <Pipette size={14} /> Set Active Color
            </button>
            <button
              type="button"
              onClick={() =>
                openColorMixer([displayHex, activeColor === displayHex ? '#65BFA5' : activeColor])
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <Blend size={14} /> Mix Color
            </button>
            <button
              type="button"
              onClick={() => saveColorToAccount(displayHex, catalogMeta.name)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer prizm-ui-noselect"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Bookmark size={14} /> Save Color
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {formatRows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                    {row.label}
                  </div>
                  <code className="block font-mono text-xs text-[var(--text)] truncate mt-0.5 select-text">
                    {row.value}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => copyFormatRow(row.key, row.label, row.value)}
                  aria-label={`Copy ${row.label}`}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--panel)] cursor-pointer shrink-0 prizm-ui-noselect"
                >
                  {copiedKey === row.key ? <Check size={14} className="prizm-status-success" /> : <Copy size={14} />}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Random Draw Rule Note + Rich Catalog Copy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center gap-2 prizm-ui-noselect">
            <Sparkles size={17} className="text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--text)]">Pigment Context &amp; Craft</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                Description
              </div>
              <p className="text-xs text-[var(--text)] leading-relaxed select-text">
                {catalogMeta.description}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                History
              </div>
              <p className="text-xs text-[var(--text)] leading-relaxed select-text">
                {catalogMeta.history}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                Psychology &amp; Meaning
              </div>
              <p className="text-xs text-[var(--text)] leading-relaxed select-text">
                {catalogMeta.psychology}
                {catalogMeta.meaning ? ` Key associations: ${catalogMeta.meaning}` : ''}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                Design Use
              </div>
              <p className="text-xs text-[var(--text)] leading-relaxed select-text">
                {catalogMeta.designUse}
              </p>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">
            Fair Random Draw Rule
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed select-text">
            Every unblocked color in the {totalCount}-color catalog holds an equal random probability
            via rejection-sampled Web Crypto randomness. Once picked, a color is blocked until{' '}
            <strong className="text-[var(--text)]">{cooldownDays} days</strong> elapse, then re-enters
            the hat with zero forced or pre-scheduled picks.
          </p>
          <div className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2 text-xs prizm-ui-noselect">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Catalog Pool</span>
              <span className="font-mono font-bold text-[var(--text)]">{totalCount} colors</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Eligible Today</span>
              <span className="font-mono font-bold text-[var(--accent)]">{eligibleCount} colors</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">In {cooldownDays}-Day Cooldown</span>
              <span className="font-mono font-bold text-[var(--text)]">{stats.blockedCount ?? 0} colors</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Recent Daily Archive */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text)] prizm-ui-noselect">
              Recent Daily Archive
            </h2>
            <p className="text-xs text-[var(--text-secondary)] prizm-ui-noselect">
              Click any previous UTC pick to inspect its metrics or apply it as your Active Color.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--text-secondary)] prizm-ui-noselect">
            {recentHistory.length} recorded day{recentHistory.length === 1 ? '' : 's'}
          </span>
        </div>

        {recentHistory.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-center text-xs text-[var(--text-secondary)]">
            {isOfflinePreview
              ? 'Offline deterministic preview active — connect to Cloudflare D1 to browse the shared daily archive.'
              : 'No prior archive entries recorded yet. Each UTC day adds a permanent pick to this strip.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3">
            {recentHistory.map((item) => {
              const norm = normalizeHex(item.hex) || '#8B75C9';
              const itemDate = item.pickDate || item.pick_date || '';
              const itemName = item.name || norm;
              const isSelected = displayedPick?.pickDate === itemDate && displayHex === norm;
              return (
                <article
                  key={`${itemDate}_${norm}`}
                  className={`rounded-2xl overflow-hidden border text-left transition-all bg-[var(--background)] ${
                    isSelected
                      ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                      : 'border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setInspectedPick({
                        pickDate: itemDate,
                        hex: norm,
                        name: itemName,
                        catalog: null,
                        resetAt: null,
                        resetCount: 0,
                        isManualOverride: false,
                      })
                    }
                    aria-label={`Inspect ${itemName} (${norm}) from ${itemDate}`}
                    className="w-full text-left cursor-pointer block prizm-ui-noselect"
                  >
                    <div
                      className="h-16 p-2 flex items-end justify-between"
                      style={{ backgroundColor: norm, color: recommendedTextColor(norm) }}
                    >
                      <span className="text-[10px] font-mono font-bold bg-black/20 px-1.5 py-0.5 rounded">
                        {itemDate}
                      </span>
                    </div>
                    <div className="px-2.5 pt-2.5 pb-1">
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        {itemName}
                      </div>
                    </div>
                  </button>
                  <div className="px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-1">
                    <code className="font-mono text-[10px] text-[var(--text-secondary)] select-text">
                      {norm}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveColor(norm);
                        showToast(`Active color set to ${norm}`);
                      }}
                      aria-label={`Set ${norm} as active color`}
                      className="px-1.5 py-0.5 rounded bg-[var(--panel)] hover:bg-[var(--accent-soft)] text-[10px] font-semibold text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                    >
                      Use
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
