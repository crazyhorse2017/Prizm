import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  BookOpen,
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
import { downloadZipFile } from '../../utils/zipWriter.ts';
import type { LoadedPortalAsset } from './DeveloperPortalIde.tsx';
import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_LIVE_ITEM_IDS,
  MARKETPLACE_PRODUCTS,
  MARKETPLACE_STATUS_LABELS,
} from '../../data/marketplaceCatalog.ts';
import type { MarketplaceProduct } from '../../data/marketplaceCatalog.ts';
import type {
  PortalAllowance,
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
  /** Reports how many items the catalog has once it loads (for nav counts). */
  onItemsCountChange?: (count: number) => void;
  showToast: (message: string, type?: string) => void;
}

type CategoryFilter = 'all' | PortalCategory | 'earlier';
type Availability = 'available' | 'everything';
type SortOrder = 'catalog' | 'name';

/** A card on the page: a bundle you can unlock today, or a catalog product that is not out yet. */
type CatalogRow =
  | { kind: 'live'; item: PortalCatalogItemSummary; product?: MarketplaceProduct }
  | { kind: 'planned'; product: MarketplaceProduct };

const CATEGORY_FILTERS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  ...MARKETPLACE_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
  { id: 'earlier', label: 'Earlier releases' },
];

const CATEGORY_LABELS = Object.fromEntries(
  MARKETPLACE_CATEGORIES.map((c) => [c.id, c.singular])
) as Record<PortalCategory, string>;

function rowName(row: CatalogRow): string {
  return row.product?.name ?? (row.kind === 'live' ? row.item.title : '');
}

function rowMatches(row: CatalogRow, q: string): boolean {
  if (!q) return true;
  const parts: string[] = [];
  if (row.product) parts.push(row.product.name, row.product.description);
  if (row.kind === 'live') {
    const { item } = row;
    parts.push(item.title, item.tagline, item.description, item.badge, ...item.techStack, ...item.tags);
  }
  return parts.join(' ').toLowerCase().includes(q);
}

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
  onItemsCountChange,
  showToast,
}: DeveloperPortalCatalogProps) {
  const onItemsCountRef = useRef(onItemsCountChange);
  onItemsCountRef.current = onItemsCountChange;
  const [items, setItems] = useState<PortalCatalogItemSummary[]>([]);
  const [hasProAccess, setHasProAccess] = useState<boolean>(false);
  const [effectivePlanLabel, setEffectivePlanLabel] = useState<string>('Free');
  const [unlockedCount, setUnlockedCount] = useState<number>(0);
  const [allowance, setAllowance] = useState<PortalAllowance | null>(null);
  const [claimItem, setClaimItem] = useState<PortalCatalogItemSummary | null>(null);
  const [projectName, setProjectName] = useState<string>('');
  const [claiming, setClaiming] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [availability, setAvailability] = useState<Availability>('available');
  const [sortOrder, setSortOrder] = useState<SortOrder>('catalog');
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
      onItemsCountRef.current?.(nextItems.length);
      setHasProAccess(Boolean(res.data.hasProAccess || res.data.entitlements?.hasProAccess));
      setEffectivePlanLabel(res.data.effectivePlanLabel || 'Free');
      setAllowance(res.data.allowance || null);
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
    if (!claimItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !claiming) setClaimItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [claimItem, claiming]);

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

  // The 120 catalog products (joined to their live bundle when one exists) plus earlier bundles.
  const { catalogRows, earlierRows } = useMemo(() => {
    const liveById = new Map(items.map((item) => [item.id, item]));
    const catalog: CatalogRow[] = MARKETPLACE_PRODUCTS.map((product) => {
      const item = product.liveItemId ? liveById.get(product.liveItemId) : undefined;
      return item ? { kind: 'live', item, product } : { kind: 'planned', product };
    });
    const earlier: CatalogRow[] = items
      .filter((item) => !MARKETPLACE_LIVE_ITEM_IDS.has(item.id))
      .map((item) => ({ kind: 'live', item }));
    return { catalogRows: catalog, earlierRows: earlier };
  }, [items]);

  const rowsFor = useCallback(
    (filter: CategoryFilter): CatalogRow[] => {
      const rows =
        filter === 'all'
          ? [...catalogRows, ...earlierRows]
          : filter === 'earlier'
            ? earlierRows
            : catalogRows.filter((row) => row.product?.category === filter);
      return availability === 'available' ? rows.filter((row) => row.kind === 'live') : rows;
    },
    [catalogRows, earlierRows, availability]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows = rowsFor(category).filter((row) => rowMatches(row, q));
    return sortOrder === 'name' ? [...rows].sort((a, b) => rowName(a).localeCompare(rowName(b))) : rows;
  }, [rowsFor, category, searchQuery, sortOrder]);

  // In "All", group cards under category headings so 120+ products stay scannable.
  const groupedRows = useMemo(() => {
    if (category !== 'all') return [{ id: category, label: '', rows: filteredRows }];
    const groups = MARKETPLACE_CATEGORIES.map((c) => ({
      id: c.id as CategoryFilter,
      label: c.label,
      rows: filteredRows.filter((row) => row.product?.category === c.id),
    }));
    groups.push({ id: 'earlier', label: 'Earlier releases', rows: filteredRows.filter((row) => !row.product) });
    return groups.filter((g) => g.rows.length > 0);
  }, [category, filteredRows]);

  const handleFetchSourceAndAct = async (
    item: PortalCatalogItemSummary,
    action: 'ide' | 'inspect'
  ) => {
    setBusyItemId(item.id);
    try {
      const res = await apiClient.getPortalItemSource(item.id, action === 'ide' ? 'ide' : 'view');
      if (!mountedRef.current) return;
      if (!res.ok || !res.data?.files || !res.data?.item) {
        if (res.code === 'CLAIM_REQUIRED') {
          openClaim(item);
          return;
        }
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

  const openClaim = (item: PortalCatalogItemSummary) => {
    setProjectName('');
    setClaimItem(item);
  };

  const handleClaim = async () => {
    if (!claimItem || claiming) return;
    const name = projectName.trim();
    if (!name) {
      showToast('Name the project you will use it in.', 'error');
      return;
    }
    setClaiming(true);
    try {
      const res = await apiClient.claimPortalItem(claimItem.id, name);
      if (!mountedRef.current) return;
      if (!res.ok) {
        showToast(res.error?.message || 'Could not add this item.', 'error');
        return;
      }
      showToast(`Added "${claimItem.title}" to your library`, 'success');
      setClaimItem(null);
      await fetchCatalog();
    } catch {
      if (mountedRef.current) showToast('Network error adding this item.', 'error');
    } finally {
      if (mountedRef.current) setClaiming(false);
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

  // The product download: <id>.zip holding <id>/README.md, <id>/preview.html and <id>/source/<original paths>.
  const handleDownloadBundle = (item: PortalCatalogItemSource) => {
    const entries = [
      ...(item.bundleReadme ? [{ name: `${item.id}/README.md`, content: item.bundleReadme }] : []),
      ...(item.previewHtml ? [{ name: `${item.id}/preview.html`, content: item.previewHtml }] : []),
      ...Object.entries(item.files).map(([name, content]) => ({ name: `${item.id}/source/${name}`, content })),
    ];
    downloadZipFile(`${item.id}.zip`, entries);
    void apiClient.logPortalActivity(item.id, 'download');
    showToast(`Downloaded ${item.id}.zip`, 'success');
  };

  const inspectedFilesMap = inspectedItem?.files || {};
  const inspectedFileKeys = Object.keys(inspectedFilesMap);
  const currentInspectedFile = inspectedFileKeys.includes(inspectedFile)
    ? inspectedFile
    : inspectedFileKeys[0] || '';
  const currentInspectedCode = currentInspectedFile ? inspectedFilesMap[currentInspectedFile] || '' : '';

  return (
    <section className="space-y-5">
      {/* Marketplace header: title, access, filters and search in one block */}
      <div className="portal-hero-shimmer rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm">
        <div className="px-5 sm:px-6 pt-5 pb-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--portal-ink)]">
              Developer marketplace
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[var(--portal-muted)] leading-relaxed">
              {MARKETPLACE_PRODUCTS.length} products across eight categories, from components and CLIs to design
              systems and assets. Products not out yet are listed under Everything. Items marked
              {' '}<span className="font-medium text-[var(--portal-ink)]">Runs in IDE</span>{' '}open in the Sandbox;
              everything downloads as plain source you own.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!loading && items.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-medium text-[var(--portal-ink)] tabular-nums">
                <Unlock size={13} className="text-[var(--portal-emerald)]" />
                {unlockedCount} of {items.length} unlocked
                <span className="text-[var(--portal-muted)] font-medium">· {effectivePlanLabel}</span>
              </span>
            )}
            {allowance && (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-medium text-[var(--portal-ink)] tabular-nums">
                {allowance.remaining} of {allowance.limit} Pro items left
                {allowance.nextFreeAt && (
                  <span className="text-[var(--portal-muted)]">
                    , next on {new Date(allowance.nextFreeAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                )}
              </span>
            )}
            {!hasProAccess && (
              <button
                type="button"
                onClick={onOpenProUpgrade}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer shadow-sm min-h-10"
              >
                <Crown size={14} />
                <span>5 items a month with Pro, $10/mo</span>
              </button>
            )}
          </div>
        </div>

      <div className="px-5 sm:px-6 py-3 border-t border-[var(--portal-border)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter catalog by category">
          {CATEGORY_FILTERS.map((f) => {
            const active = category === f.id;
            const count = rowsFor(f.id).length;
            if (f.id === 'earlier' && earlierRows.length === 0) return null;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategory(f.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                  active
                    ? 'bg-[var(--portal-ink)] text-[var(--color-field-ink)]'
                    : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-[var(--portal-border)]'
                }`}>
                <span>{f.label}</span>
                {items.length > 0 && (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-[var(--portal-surface)]/20 text-[var(--color-field-ink)]' : 'bg-[var(--portal-surface)] text-[var(--portal-muted)]'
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

      <div className="px-5 sm:px-6 py-3 border-t border-[var(--portal-border)] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        {(
          [
            {
              label: 'Show',
              value: availability,
              set: (v: string) => setAvailability(v as Availability),
              options: [
                { id: 'available', label: 'Available now' },
                { id: 'everything', label: 'Everything' },
              ],
            },
            {
              label: 'Sort',
              value: sortOrder,
              set: (v: string) => setSortOrder(v as SortOrder),
              options: [
                { id: 'catalog', label: 'Catalog order' },
                { id: 'name', label: 'Name A–Z' },
              ],
            },
          ]
        ).map((group) => (
          <div key={group.label} className="flex items-center gap-2" role="group" aria-label={group.label}>
            <span className="text-[var(--portal-muted)]">{group.label}</span>
            {group.options.map((opt) => {
              const active = group.value === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => group.set(opt.id)}
                  className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer min-h-10 border ${
                    active
                      ? 'bg-[var(--portal-ink)] text-[var(--color-field-ink)] border-transparent'
                      : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border-[var(--portal-border)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ))}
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
        <div className="rounded-2xl border border-[var(--portal-border)] bg-rose-50 p-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-[var(--danger)]">{loadError}</div>
          <button
            type="button"
            onClick={fetchCatalog}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-medium text-[var(--danger)] hover:bg-[var(--portal-surface-muted)] cursor-pointer min-h-10"
          >
            <RefreshCw size={13} />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-8 text-center space-y-2">
          <Package size={24} className="mx-auto text-[var(--portal-muted)]" />
          <div className="text-sm font-bold text-[var(--portal-ink)]">Nothing matches</div>
          <p className="text-xs text-[var(--portal-muted)]">
            {availability === 'available'
              ? 'Nothing here is out yet. Switch Show to Everything to see what is planned.'
              : 'Try a shorter search or switch back to All.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedRows.map((group) => (
        <section key={group.id} aria-label={group.label || undefined} className="space-y-3">
          {group.label && (
            <h2 className="text-sm font-bold text-[var(--portal-ink)]">
              {group.label}{' '}
              <span className="font-medium text-[var(--portal-muted)] tabular-nums">{group.rows.length}</span>
            </h2>
          )}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {group.rows.map((row, idx) => {
            if (row.kind === 'planned') {
              const { product } = row;
              return (
                <article
                  key={product.id}
                  className="rounded-2xl border border-dashed border-[var(--portal-border)] bg-[var(--portal-surface)] p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--portal-muted)]">
                    <span>{CATEGORY_LABELS[product.category]}</span>
                    <span className="px-2 py-0.5 rounded-md border border-[var(--portal-border)] bg-[var(--portal-surface-muted)]">
                      {MARKETPLACE_STATUS_LABELS[product.status]}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold text-[var(--portal-ink)] leading-snug">{product.name}</h3>
                    <p className="mt-1 text-xs text-[var(--portal-muted)] leading-relaxed">{product.description}</p>
                  </div>
                  <p className="mt-auto text-xs text-[var(--portal-muted)]">Not available yet. No price set.</p>
                </article>
              );
            }
            const { item, product } = row;
            const isBusy = busyItemId === item.id;
            const formattedPrice = formatDollarsFromCents(item.priceCents);
            const staggerStyle = { '--portal-stagger': Math.min(idx, 12) } as CSSProperties;

            const runLabel = item.runnableInIde
              ? 'Runs in IDE'
              : item.category === 'cli'
                ? 'Node CLI, run locally'
                : 'Library, use in your build';
            const swatches = (item.previewColors || []).slice(0, 5);

            return (
              <article
                key={item.id}
                style={staggerStyle}
                className="portal-card-hover portal-stagger-in rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] flex flex-col overflow-hidden shadow-xs"
              >
                {/* The item's own palette, shown as a swatch row (content, not a decorative stripe) */}
                <div className="flex h-12" aria-hidden="true">
                  {swatches.map((hex, cIdx) => (
                    <span key={`${item.id}-color-${cIdx}`} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>

                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--portal-muted)]">
                    <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                      {item.category === 'cli' ? (
                        <Terminal size={12} className="text-[var(--portal-accent)]" />
                      ) : (
                        <Code2 size={12} className="text-[var(--portal-accent)]" />
                      )}
                      {CATEGORY_LABELS[product?.category ?? item.category]}
                    </span>
                    {item.version && <span className="font-mono normal-case">v{item.version}</span>}
                  </div>

                  <div>
                    <h3 className="text-[15px] font-bold text-[var(--portal-ink)] leading-snug">{product?.name ?? item.title}</h3>
                    <p
                      className="mt-1 text-xs text-[var(--portal-muted)] leading-relaxed line-clamp-3"
                      title={product?.description ?? item.description}
                    >
                      {product ? product.description : `${item.tagline} ${item.description}`}
                    </p>
                    {product?.gaps && (
                      <p className="mt-1.5 text-xs text-[var(--portal-ink)]">
                        <span className="font-medium">Not in yet:</span> {product.gaps}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 text-xs font-medium">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                        item.runnableInIde
                          ? 'bg-[var(--portal-surface-muted)] text-sky-800 border-[var(--portal-border)]'
                          : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] border-[var(--portal-border)]'
                      }`}
                    >
                      {item.runnableInIde ? <Play size={10} /> : <Download size={10} />}
                      {runLabel}
                    </span>
                    {item.hasDocs && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] border-[var(--portal-border)]">
                        <BookOpen size={10} />
                        README
                      </span>
                    )}
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] border-[var(--portal-border)]"
                      title={item.fileList.join(', ')}
                    >
                      <FileCode2 size={10} />
                      {item.fileList.length} files
                    </span>
                    {item.techStack.slice(0, 2).map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-md border bg-[var(--portal-surface)] text-[var(--portal-muted)] border-[var(--portal-border)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Price / access + actions */}
                <div className="px-5 py-3.5 border-t border-[var(--portal-border)] bg-[var(--portal-surface-muted)]/60 flex items-center justify-between gap-3">
                  {item.unlocked ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--portal-emerald)]">
                        <Check size={12} />
                        In your library
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleFetchSourceAndAct(item, 'inspect')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] hover:border-[var(--portal-accent)] text-xs font-medium text-[var(--portal-ink)] transition-colors cursor-pointer disabled:opacity-50 min-h-10"
                        >
                          <FileCode2 size={13} />
                          <span>Source</span>
                        </button>
                        {item.runnableInIde && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleFetchSourceAndAct(item, 'ide')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 min-h-10"
                          >
                            <Play size={13} />
                            <span>{isBusy ? 'Opening...' : 'Open in IDE'}</span>
                          </button>
                        )}
                      </div>
                    </>
                  ) : item.claimable && allowance && allowance.remaining > 0 ? (
                    <>
                      <div className="leading-tight">
                        <div className="text-sm font-bold text-[var(--portal-ink)]">Included with Pro</div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handlePurchaseItem(item)}
                          className="text-xs font-medium text-[var(--portal-accent)] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          or buy it for {formattedPrice}
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openClaim(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 min-h-10"
                      >
                        <Unlock size={12} />
                        <span>Add to library</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="leading-tight">
                        <div className="text-sm font-bold text-[var(--portal-ink)] tabular-nums">{formattedPrice}</div>
                        {item.claimable ? (
                          <span className="text-xs font-medium text-[var(--portal-muted)]">Your Pro items are used up for now</span>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenProUpgrade}
                            className="text-xs font-medium text-[var(--portal-accent)] hover:underline cursor-pointer"
                          >
                            one-time, or 5 a month with Pro
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePurchaseItem(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--portal-ink)] text-[var(--color-field-ink)] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 min-h-10"
                      >
                        <Lock size={12} />
                        <span>{isBusy ? 'Starting checkout...' : 'Unlock'}</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        </section>
          ))}
        </div>
      )}

      {/* Add-to-library dialog (Pro allowance) */}
      {claimItem && allowance && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-claim-title"
          onClick={() => !claiming && setClaimItem(null)}
          className="fixed inset-0 z-[76] flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-xs"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              void handleClaim();
            }}
            className="portal-modal-enter w-full max-w-md rounded-3xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1.5">
              <h3 id="portal-claim-title" className="text-base sm:text-lg font-bold text-[var(--portal-ink)]">
                Add {claimItem.title} to your library?
              </h3>
              <p className="text-sm text-[var(--portal-muted)] leading-relaxed">
                This uses 1 of your {allowance.remaining} remaining Pro items. It stays yours if Pro ends, and opening
                it again is free.
              </p>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[var(--portal-ink)]">Project you will use it in</span>
              <input
                type="text"
                autoComplete="off"
                autoFocus
                maxLength={80}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Client site for Acme"
                className="w-full px-3 py-2 rounded-xl bg-[var(--portal-bg)] border border-[var(--portal-border)] text-sm text-[var(--portal-ink)] placeholder:text-[var(--portal-muted)] focus:border-[var(--portal-accent)] focus:outline-none"
              />
              <span className="block text-xs text-[var(--portal-muted)]">
                It goes on the licence stamped into the files.
              </span>
            </label>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={claiming}
                onClick={() => setClaimItem(null)}
                className="px-3.5 py-2 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-ink)] cursor-pointer disabled:opacity-50 min-h-10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={claiming || !projectName.trim()}
                className="px-3.5 py-2 rounded-lg bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-medium hover:opacity-95 cursor-pointer disabled:opacity-50 min-h-10"
              >
                {claiming ? 'Adding...' : 'Add to library'}
              </button>
            </div>
          </form>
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
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--portal-surface)] border border-[var(--portal-border)] text-[var(--portal-accent)]">
                    {inspectedItem.badge}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--portal-surface-muted)] text-[var(--success)] border border-[var(--portal-border)]">
                    Unlocked source
                  </span>
                </div>
                <h3
                  id="portal-inspector-title"
                  className="text-base sm:text-lg font-bold text-[var(--portal-ink)] truncate"
                >
                  {inspectedItem.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {inspectedItem.runnableInIde && (
                  <button
                    type="button"
                    onClick={() => {
                      void apiClient.logPortalActivity(inspectedItem.id, 'ide');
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-bold hover:opacity-95 cursor-pointer min-h-10"
                  >
                    <Play size={13} />
                    <span>Load in IDE</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDownloadBundle(inspectedItem)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--portal-ink)] text-[var(--color-field-ink)] text-xs font-bold hover:opacity-90 cursor-pointer min-h-10"
                >
                  <FolderArchive size={13} />
                  <span>Download .zip</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectedItem(null)}
                  aria-label="Close source inspector"
                  className="p-1.5 rounded-xl text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-surface)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Install Command Bar (if CLI / npm package) */}
            {inspectedItem.installCommand && (
              <div className="px-5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface)] flex flex-wrap items-center justify-between gap-2">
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface-muted)] text-xs font-medium text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer shrink-0 min-h-10"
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer min-h-10 ${
                        active
                          ? 'bg-[var(--portal-surface)] text-[var(--portal-accent)] border border-[var(--portal-border)] shadow-xs'
                          : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent'
                      }`}>
                      {fileKey}
                    </button>
                  );
                })}
              </div>

              {currentInspectedFile && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void apiClient.logPortalActivity(inspectedItem.id, 'copy');
                      void handleCopyValue(`file-${currentInspectedFile}`, currentInspectedCode, currentInspectedFile);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer min-h-10"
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
                      void apiClient.logPortalActivity(inspectedItem.id, 'download');
                      showToast(`Downloaded ${baseFilename}`, 'success');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer min-h-10"
                  >
                    <Download size={12} />
                    <span>Download file</span>
                  </button>
                </div>
              )}
            </div>

            {/* Selectable Code Viewer */}
            <div className="flex-1 overflow-auto bg-[var(--portal-surface)] p-4 sm:p-5">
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
