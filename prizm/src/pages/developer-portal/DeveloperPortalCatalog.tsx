import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Check,
  Code2,
  Copy,
  Crown,
  Download,
  FileCode2,
  FolderArchive,
  Lock,
  Package,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Terminal,
  Unlock,
  X,
} from 'lucide-react';
import { apiClient } from '../../utils/apiClient.ts';
import { copyTextToClipboard, downloadTextFile } from '../../utils/exportHelpers.ts';
import type { LoadedPortalAsset } from './DeveloperPortalIde.tsx';
import type {
  PortalCatalogItemSource,
  PortalCatalogItemSummary,
  PortalCategory,
  UserProfile,
} from '../../types/prizm.ts';

export interface DeveloperPortalCatalogProps {
  user: UserProfile;
  refreshTrigger?: number;
  onLoadInIde: (asset: LoadedPortalAsset) => void;
  onOpenProUpgrade: () => void;
  showToast: (message: string, type?: string) => void;
}

type CategoryFilter = 'all' | PortalCategory;

const CATEGORY_FILTERS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'component', label: 'Components' },
  { id: 'template', label: 'Templates' },
  { id: 'snippet', label: 'Snippets' },
  { id: 'cli', label: 'CLI Tools' },
];

const CATEGORY_LABELS: Record<PortalCategory, string> = {
  component: 'Component',
  template: 'Template',
  snippet: 'Snippet',
  cli: 'CLI Tool',
};

function formatDollarsFromCents(cents: number): string {
  return `$${(Number(cents || 0) / 100).toFixed(2)}`;
}

function getMimeForFilename(filename: string): string {
  if (filename.endsWith('.html')) return 'text/html;charset=utf-8';
  if (filename.endsWith('.css') || filename.endsWith('.scss')) return 'text/css;charset=utf-8';
  if (filename.endsWith('.js') || filename.endsWith('.mjs') || filename.endsWith('.ts') || filename.endsWith('.tsx')) {
    return 'application/javascript;charset=utf-8';
  }
  if (filename.endsWith('.json')) return 'application/json;charset=utf-8';
  return 'text/plain;charset=utf-8';
}

export function DeveloperPortalCatalog({
  user,
  refreshTrigger = 0,
  onLoadInIde,
  onOpenProUpgrade,
  showToast,
}: DeveloperPortalCatalogProps) {
  const [items, setItems] = useState<PortalCatalogItemSummary[]>([]);
  const [hasProAccess, setHasProAccess] = useState<boolean>(false);
  const [effectivePlanLabel, setEffectivePlanLabel] = useState<string>('Free');
  const [unlockedCount, setUnlockedCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const [inspectedItem, setInspectedItem] = useState<PortalCatalogItemSource | null>(null);
  const [inspectedFile, setInspectedFile] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchSeqRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      fetchSeqRef.current += 1;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const fetchCatalog = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiClient.getPortalCatalog();
      if (!mountedRef.current || seq !== fetchSeqRef.current) return;
      if (!res.ok || !res.data) {
        setLoadError(res.error?.message || 'Could not load Developer Marketplace catalog.');
        return;
      }
      const nextItems = Array.isArray(res.data.items) ? res.data.items : [];
      setItems(nextItems);
      setHasProAccess(Boolean(res.data.hasProAccess || res.data.entitlements?.hasProAccess));
      setEffectivePlanLabel(res.data.effectivePlanLabel || 'Free');
      setUnlockedCount(
        typeof res.data.entitlements?.unlockedCount === 'number'
          ? res.data.entitlements.unlockedCount
          : nextItems.filter((item) => item.unlocked).length
      );
    } catch {
      if (!mountedRef.current || seq !== fetchSeqRef.current) return;
      setLoadError('Network error loading Developer Marketplace catalog.');
    } finally {
      if (mountedRef.current && seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog, user.id, user.planTier, refreshTrigger]);

  useEffect(() => {
    if (!inspectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setInspectedItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedItem]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'all' && item.category !== category) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.title,
        item.tagline,
        item.description,
        item.badge,
        ...item.techStack,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, category, searchQuery]);

  const handleFetchSourceAndAct = async (
    item: PortalCatalogItemSummary,
    action: 'ide' | 'inspect'
  ) => {
    setBusyItemId(item.id);
    try {
      const res = await apiClient.getPortalItemSource(item.id);
      if (!mountedRef.current) return;
      if (!res.ok || !res.data?.files || !res.data?.item) {
        if (res.code === 'ENTITLEMENT_REQUIRED') {
          await fetchCatalog();
          if (!mountedRef.current) return;
        }
        showToast(res.error?.message || 'Could not retrieve item source bundle.', 'error');
        return;
      }

      if (action === 'ide' && item.runnableInIde) {
        onLoadInIde({
          itemId: item.id,
          title: item.title,
          files: res.data.files,
          badge: item.badge,
          runnableInIde: true,
        });
        showToast(`Loaded "${item.title}" into Sandbox IDE`, 'success');
        return;
      }

      const fileKeys = Object.keys(res.data.files);
      setInspectedItem(res.data.item);
      setInspectedFile(fileKeys[0] || '');
    } catch {
      if (mountedRef.current) {
        showToast('Network error retrieving source files.', 'error');
      }
    } finally {
      if (mountedRef.current) {
        setBusyItemId(null);
      }
    }
  };

  const handlePurchaseItem = async (item: PortalCatalogItemSummary) => {
    setBusyItemId(item.id);
    try {
      const res = await apiClient.createPortalCheckout(item.id);
      if (!mountedRef.current) return;
      if (!res.ok || !res.data) {
        if (res.code === 'ALREADY_UNLOCKED') {
          await fetchCatalog();
          if (!mountedRef.current) return;
          showToast(`"${item.title}" is already unlocked on your account.`, 'info');
        } else {
          showToast(res.error?.message || 'Could not start item checkout.', 'error');
        }
        return;
      }

      if (res.data.mode === 'stripe_redirect' && res.data.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }

      await fetchCatalog();
      if (!mountedRef.current) return;
      showToast(`Unlocked "${item.title}"! Source files are ready.`, 'success');
    } catch {
      if (mountedRef.current) {
        showToast('Unexpected error starting checkout.', 'error');
      }
    } finally {
      if (mountedRef.current) {
        setBusyItemId(null);
      }
    }
  };

  const handleCopyValue = async (keyId: string, text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (!mountedRef.current) return;
    if (ok) {
      setCopiedKey(keyId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        if (mountedRef.current) {
          setCopiedKey((curr) => (curr === keyId ? null : curr));
        }
      }, 1500);
      showToast(`Copied ${label}`, 'success');
    }
  };

  const handleDownloadBundle = (item: PortalCatalogItemSource) => {
    const bundlePayload = JSON.stringify(
      {
        id: item.id,
        title: item.title,
        category: item.category,
        badge: item.badge,
        installCommand: item.installCommand || null,
        files: item.files,
      },
      null,
      2
    );
    downloadTextFile(`${item.id}-bundle.json`, bundlePayload, 'application/json;charset=utf-8');
    showToast(`Downloaded ${item.id}-bundle.json`, 'success');
  };

  const inspectedFilesMap = inspectedItem?.files || {};
  const inspectedFileKeys = Object.keys(inspectedFilesMap);
  const currentInspectedFile = inspectedFileKeys.includes(inspectedFile)
    ? inspectedFile
    : inspectedFileKeys[0] || '';
  const currentInspectedCode = currentInspectedFile ? inspectedFilesMap[currentInspectedFile] || '' : '';

  return (
    <section className="space-y-5">
      {/* Daylight Marketplace Hero Banner */}
      <div className="portal-hero-shimmer rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white border border-[var(--portal-border)] text-[11px] font-bold text-[var(--portal-accent)]">
              <Sparkles size={12} />
              <span>Prizm Developer Marketplace · {items.length || 14} Curated Tools</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--portal-ink)]">
              Production Components, Templates, CSS Engines &amp; CLIs
            </h2>
            <p className="text-xs sm:text-sm text-[var(--portal-muted)] leading-relaxed">
              Unlock tools individually for a one-time payment ($5–$10) or unlock all 14 tools instantly with Prizm Pro. Runnable widgets load straight into the Live Sandbox IDE.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-white border border-[var(--portal-border)] text-left">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--portal-muted)]">
                Access Level ({effectivePlanLabel})
              </div>
              <div className="text-sm font-extrabold text-[var(--portal-ink)] tabular-nums">
                {unlockedCount} / {items.length || 14} Unlocked
              </div>
            </div>

            {!hasProAccess && (
              <button
                type="button"
                onClick={onOpenProUpgrade}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--portal-accent)] text-white text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer shadow-sm"
              >
                <Crown size={14} />
                <span>Upgrade to Prizm Pro ($10/mo) — Unlock All 14</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Pills & Search Bar */}
      <div className="rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-3.5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter catalog by category">
          {CATEGORY_FILTERS.map((f) => {
            const active = category === f.id;
            const count =
              f.id === 'all' ? items.length : items.filter((item) => item.category === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategory(f.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--portal-ink)] text-white'
                    : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-[var(--portal-border)]'
                }`}
              >
                <span>{f.label}</span>
                {items.length > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[var(--portal-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--portal-muted)] pointer-events-none"
          />
          <input
            type="search"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools, CSS tokens, CLIs..."
            aria-label="Search Developer Marketplace"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--portal-bg)] border border-[var(--portal-border)] text-xs sm:text-sm text-[var(--portal-ink)] placeholder:text-[var(--portal-muted)] focus:border-[var(--portal-accent)] focus:outline-none"
          />
        </div>
      </div>

      {/* Loading / Error / Grid States */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-5 animate-pulse space-y-3"
            >
              <div className="h-4 w-28 rounded bg-[var(--portal-surface-muted)]" />
              <div className="h-6 w-3/4 rounded bg-[var(--portal-surface-muted)]" />
              <div className="h-16 w-full rounded bg-[var(--portal-surface-muted)]" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-rose-900">{loadError}</div>
          <button
            type="button"
            onClick={fetchCatalog}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-8 text-center space-y-2">
          <Package size={24} className="mx-auto text-[var(--portal-muted)]" />
          <div className="text-sm font-bold text-[var(--portal-ink)]">No matching developer tools</div>
          <p className="text-xs text-[var(--portal-muted)]">
            Try clearing your search query or switching back to All categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item, idx) => {
            const isBusy = busyItemId === item.id;
            const formattedPrice = formatDollarsFromCents(item.priceCents);
            const staggerStyle = { '--portal-stagger': Math.min(idx, 12) } as CSSProperties;

            return (
              <article
                key={item.id}
                style={staggerStyle}
                className="portal-card-hover portal-stagger-in rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-3">
                  {/* Swatch Ribbon + Unlock Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--portal-surface-muted)] text-[var(--portal-ink)] border border-[var(--portal-border)]">
                        {item.category === 'cli' ? (
                          <Terminal size={11} className="text-[var(--portal-accent)]" />
                        ) : (
                          <Code2 size={11} className="text-[var(--portal-accent)]" />
                        )}
                        <span>{CATEGORY_LABELS[item.category]}</span>
                      </span>
                      {item.runnableInIde && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                          IDE Runnable
                        </span>
                      )}
                    </div>

                    {item.unlocked ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                          hasProAccess
                            ? 'bg-violet-50 text-violet-800 border-violet-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <Unlock size={11} />
                        <span>{hasProAccess ? 'Included with Pro' : 'Unlocked'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0 tabular-nums">
                        <Lock size={11} />
                        <span>{formattedPrice}</span>
                      </span>
                    )}
                  </div>

                  {/* Preview Color Strip */}
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {(item.previewColors || []).slice(0, 5).map((hex, cIdx) => (
                      <span
                        key={`${item.id}-color-${cIdx}`}
                        className="h-2 flex-1 rounded-full border border-slate-900/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[var(--portal-ink)] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-[var(--portal-accent)] mt-0.5">
                      {item.tagline}
                    </p>
                  </div>

                  <p className="text-xs text-[var(--portal-muted)] leading-relaxed">
                    {item.description}
                  </p>

                  {/* Tech Stack & File Manifest Metadata */}
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap gap-1.5">
                      {item.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] border border-[var(--portal-border)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--portal-muted)]">
                      <FileCode2 size={12} className="shrink-0" />
                      <span>{item.fileList.length} files:</span>
                      <span className="truncate">{item.fileList.join(', ')}</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-[var(--portal-border)] space-y-2">
                  {item.unlocked ? (
                    <div className="flex flex-wrap gap-2">
                      {item.runnableInIde && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleFetchSourceAndAct(item, 'ide')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--portal-accent)] text-white text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                        >
                          <Play size={13} />
                          <span>{isBusy ? 'Loading...' : 'Load in IDE'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleFetchSourceAndAct(item, 'inspect')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-surface-muted)] hover:border-[var(--portal-accent)] text-xs font-bold text-[var(--portal-ink)] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <FileCode2 size={13} />
                        <span>{isBusy ? 'Loading...' : 'Inspect & Download Files'}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePurchaseItem(item)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--portal-ink)] text-white text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                      >
                        <Lock size={13} />
                        <span>
                          {isBusy ? 'Starting Checkout...' : `Unlock for ${formattedPrice}`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={onOpenProUpgrade}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-violet-300 bg-violet-50 hover:bg-violet-100 text-[11px] font-bold text-violet-900 transition-colors cursor-pointer"
                      >
                        <Crown size={12} />
                        <span>Upgrade to Prizm Pro ($10/mo) — Unlocks all 14 Developer Tools</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Multi-File Source Inspector Modal */}
      {inspectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-inspector-title"
          onClick={() => setInspectedItem(null)}
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="portal-modal-enter w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[var(--portal-border)] text-[var(--portal-accent)]">
                    {inspectedItem.badge}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Unlocked Source
                  </span>
                </div>
                <h3
                  id="portal-inspector-title"
                  className="text-base sm:text-lg font-extrabold text-[var(--portal-ink)] truncate"
                >
                  {inspectedItem.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {inspectedItem.runnableInIde && (
                  <button
                    type="button"
                    onClick={() => {
                      onLoadInIde({
                        itemId: inspectedItem.id,
                        title: inspectedItem.title,
                        files: inspectedItem.files,
                        badge: inspectedItem.badge,
                        runnableInIde: true,
                      });
                      setInspectedItem(null);
                      showToast(`Loaded "${inspectedItem.title}" into Sandbox IDE`, 'success');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--portal-accent)] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                  >
                    <Play size={13} />
                    <span>Load in IDE</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDownloadBundle(inspectedItem)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--portal-ink)] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
                >
                  <FolderArchive size={13} />
                  <span>Download All Bundle</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectedItem(null)}
                  aria-label="Close source inspector"
                  className="p-1.5 rounded-xl text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Install Command Bar (if CLI / npm package) */}
            {inspectedItem.installCommand && (
              <div className="px-5 py-2.5 border-b border-[var(--portal-border)] bg-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Terminal size={13} className="text-[var(--portal-accent)] shrink-0" />
                  <code className="prizm-portal-code text-xs text-[var(--portal-ink)] truncate">
                    {inspectedItem.installCommand}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyValue('install-cmd', inspectedItem.installCommand || '', 'CLI command')
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface-muted)] text-[11px] font-semibold text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer shrink-0"
                >
                  {copiedKey === 'install-cmd' ? (
                    <Check size={12} className="text-[var(--portal-emerald)]" />
                  ) : (
                    <Copy size={12} />
                  )}
                  <span>{copiedKey === 'install-cmd' ? 'Copied' : 'Copy Command'}</span>
                </button>
              </div>
            )}

            {/* File Tabs + Single File Actions */}
            <div className="px-5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-bg)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Bundle files">
                {inspectedFileKeys.map((fileKey) => {
                  const active = fileKey === currentInspectedFile;
                  return (
                    <button
                      key={fileKey}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setInspectedFile(fileKey)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--portal-surface)] text-[var(--portal-accent)] border border-[var(--portal-border)] shadow-xs'
                          : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent'
                      }`}
                    >
                      {fileKey}
                    </button>
                  );
                })}
              </div>

              {currentInspectedFile && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyValue(
                        `file-${currentInspectedFile}`,
                        currentInspectedCode,
                        currentInspectedFile
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-white text-[11px] font-semibold text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer"
                  >
                    {copiedKey === `file-${currentInspectedFile}` ? (
                      <Check size={12} className="text-[var(--portal-emerald)]" />
                    ) : (
                      <Copy size={12} />
                    )}
                    <span>{copiedKey === `file-${currentInspectedFile}` ? 'Copied' : 'Copy File'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const baseFilename = currentInspectedFile.split('/').pop() || currentInspectedFile;
                      downloadTextFile(
                        baseFilename,
                        currentInspectedCode,
                        getMimeForFilename(baseFilename)
                      );
                      showToast(`Downloaded ${baseFilename}`, 'success');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-white text-[11px] font-semibold text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Download File</span>
                  </button>
                </div>
              )}
            </div>

            {/* Selectable Code Viewer */}
            <div className="flex-1 overflow-auto bg-[#FDFEFF] p-4 sm:p-5">
              <pre className="prizm-portal-code text-xs leading-relaxed text-[var(--portal-ink)] whitespace-pre overflow-x-auto">
                <code>{currentInspectedCode}</code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
