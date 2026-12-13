import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Check,
  Code2,
  Copy,
  Crown,
  Download,
  Eye,
  FileCode2,
  FolderArchive,
  Lock,
  Package,
  Play,
  RefreshCw,
  Search,
  Terminal,
  Unlock,
  X,
} from 'lucide-react';
import { apiClient } from '../../utils/apiClient.ts';
import { copyTextToClipboard, downloadTextFile } from '../../utils/exportHelpers.ts';
import { downloadZipFile } from '../../utils/zipWriter.ts';
import { MARKETPLACE_MEDIA_ROOT } from '../../utils/marketplaceMedia.ts';
import { withSandboxForms } from '../../utils/sandboxForms.ts';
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
  /** Show only items this account owns (the Library view). */
  libraryOnly?: boolean;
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
  libraryOnly = false,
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

  // Links from the Studio's Products menu: /dev?tab=catalog&category=<id> and &product=<id>.
  const [category, setCategory] = useState<CategoryFilter>(() => {
    const wanted = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('category');
    return MARKETPLACE_CATEGORIES.some((c) => c.id === wanted) ? (wanted as PortalCategory) : 'all';
  });
  const [availability, setAvailability] = useState<Availability>('available');
  const [sortOrder, setSortOrder] = useState<SortOrder>('catalog');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const [inspectedItem, setInspectedItem] = useState<PortalCatalogItemSource | null>(null);
  const [inspectedFile, setInspectedFile] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [detailRow, setDetailRow] = useState<CatalogRow | null>(null);
  const [preview, setPreview] = useState<{ title: string; html: string } | null>(null);
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'tablet' | 'phone'>('desktop');
  const previewCloseRef = useRef<HTMLButtonElement | null>(null);
  const detailCloseRef = useRef<HTMLButtonElement | null>(null);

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

  // Product page: opened from a card; focus goes to its close button and back to the card afterwards
  useEffect(() => {
    if (!detailRow) return;
    const opener = document.activeElement as HTMLElement | null;
    detailCloseRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !claimItem && !inspectedItem && !preview) setDetailRow(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [detailRow, claimItem, inspectedItem, preview]);

  // Template preview, stacked over the product page
  useEffect(() => {
    if (!preview) return;
    const opener = document.activeElement as HTMLElement | null;
    previewCloseRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreview(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [preview]);

  const openPreview = async (item: PortalCatalogItemSummary) => {
    setBusyItemId(item.id);
    const res = await apiClient.getPortalItemPreview(item.id);
    if (!mountedRef.current) return;
    setBusyItemId(null);
    if (!res.ok || !res.data?.html) {
      showToast(res.error?.message || 'The preview could not be loaded. Try again.', 'error');
      return;
    }
    setPreviewWidth('desktop');
    setPreview({ title: item.title, html: withSandboxForms(res.data.html) });
  };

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

  const linkedProductOpened = useRef(false);
  useEffect(() => {
    if (loading || linkedProductOpened.current) return;
    linkedProductOpened.current = true;
    const wanted = new URLSearchParams(window.location.search).get('product');
    const row = wanted ? catalogRows.find((r) => r.product?.id === wanted) : undefined;
    if (row) setDetailRow(row);
  }, [loading, catalogRows]);

  const rowsFor = useCallback(
    (filter: CategoryFilter): CatalogRow[] => {
      const rows =
        filter === 'all'
          ? [...catalogRows, ...earlierRows]
          : filter === 'earlier'
            ? earlierRows
            : catalogRows.filter((row) => row.product?.category === filter);
      if (libraryOnly) return rows.filter((row) => row.kind === 'live' && row.item.unlocked);
      return availability === 'available' ? rows.filter((row) => row.kind === 'live') : rows;
    },
    [catalogRows, earlierRows, availability, libraryOnly]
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
  const handleDownloadBundle = async (item: PortalCatalogItemSource) => {
    const entries: Array<{ name: string; content: string | Uint8Array }> = [
      ...(item.bundleReadme ? [{ name: `${item.id}/README.md`, content: item.bundleReadme }] : []),
      ...(item.previewHtml ? [{ name: `${item.id}/preview.html`, content: item.previewHtml }] : []),
      ...Object.entries(item.files).map(([name, content]) => ({ name: `${item.id}/source/${name}`, content })),
    ];
    // Photos ship inside the .zip; a missing one stops the download rather than shipping a broken template
    try {
      for (const asset of item.assetList || []) {
        const res = await fetch(`${MARKETPLACE_MEDIA_ROOT}/${item.id}/images/${asset.split('images/').pop()}`);
        if (!res.ok) throw new Error(asset);
        entries.push({ name: `${item.id}/source/${asset}`, content: new Uint8Array(await res.arrayBuffer()) });
      }
    } catch {
      showToast('A photo for this template could not be fetched. Check your connection and try again.', 'error');
      return;
    }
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

  // One action per card: the next step for this reader
  const renderCardAction = (item: PortalCatalogItemSummary) => {
    const isBusy = busyItemId === item.id;
    if (item.unlocked) {
      return (
        <>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--portal-emerald)]">
            <Check size={12} aria-hidden="true" />
            In your library
          </span>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleFetchSourceAndAct(item, item.runnableInIde ? 'ide' : 'inspect')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 bg-[var(--portal-accent)] text-[var(--color-field-ink)] hover:opacity-95"
          >
            {item.runnableInIde ? <Play size={13} aria-hidden="true" /> : <FileCode2 size={13} aria-hidden="true" />}
            <span>{isBusy ? 'Opening...' : item.runnableInIde ? 'Open in IDE' : 'Source'}</span>
          </button>
        </>
      );
    }
    if (item.claimable && allowance && allowance.remaining > 0) {
      return (
        <>
          <span className="text-sm font-bold text-[var(--portal-ink)]">Included with Developer</span>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => openClaim(item)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 bg-[var(--portal-accent)] text-[var(--color-field-ink)] hover:opacity-95"
          >
            <Unlock size={12} aria-hidden="true" />
            <span>Add to library</span>
          </button>
        </>
      );
    }
    return (
      <>
        <span className="text-sm font-bold text-[var(--portal-ink)] tabular-nums">{formatDollarsFromCents(item.priceCents)}</span>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handlePurchaseItem(item)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 bg-[var(--portal-ink)] text-[var(--color-field-ink)] hover:opacity-90"
        >
          <Lock size={12} aria-hidden="true" />
          <span>{isBusy ? 'Starting checkout...' : 'Unlock'}</span>
        </button>
      </>
    );
  };

  // Every option, for the product page; each closes the page before acting
  const renderPageActions = (item: PortalCatalogItemSummary) => {
    const isBusy = busyItemId === item.id;
    const act = (fn: () => void) => () => {
      setDetailRow(null);
      fn();
    };
    const previewButton = item.previewable ? (
      <button type="button" disabled={isBusy} onClick={() => void openPreview(item)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 border border-[var(--portal-border)] bg-[var(--portal-surface)] text-[var(--portal-ink)] hover:border-[var(--portal-accent)]">
        <Eye size={13} aria-hidden="true" />
        <span>{isBusy ? 'Loading...' : 'Preview'}</span>
      </button>
    ) : null;
    if (item.unlocked) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          {previewButton}
          <button type="button" disabled={isBusy} onClick={act(() => handleFetchSourceAndAct(item, 'inspect'))} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 border border-[var(--portal-border)] bg-[var(--portal-surface)] text-[var(--portal-ink)] hover:border-[var(--portal-accent)]">
            <FileCode2 size={13} aria-hidden="true" />
            <span>View source</span>
          </button>
          {item.runnableInIde && (
            <button type="button" disabled={isBusy} onClick={act(() => handleFetchSourceAndAct(item, 'ide'))} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 bg-[var(--portal-accent)] text-[var(--color-field-ink)] hover:opacity-95">
              <Play size={13} aria-hidden="true" />
              <span>Open in IDE</span>
            </button>
          )}
        </div>
      );
    }
    const price = formatDollarsFromCents(item.priceCents);
    if (item.claimable && allowance && allowance.remaining > 0) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          {previewButton}
          <button type="button" disabled={isBusy} onClick={act(() => handlePurchaseItem(item))} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 border border-[var(--portal-border)] bg-[var(--portal-surface)] text-[var(--portal-ink)] hover:border-[var(--portal-accent)]">
            Buy for {price}
          </button>
          <button type="button" disabled={isBusy} onClick={act(() => openClaim(item))} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 bg-[var(--portal-accent)] text-[var(--color-field-ink)] hover:opacity-95">
            <Unlock size={12} aria-hidden="true" />
            <span>Add to library with Developer</span>
          </button>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-2">
        {previewButton}
        {item.claimable ? (
          <span className="text-xs text-[var(--portal-muted)]">Your plan's items are used up for now</span>
        ) : (
          <button type="button" onClick={act(onOpenProUpgrade)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 border border-[var(--portal-border)] bg-[var(--portal-surface)] text-[var(--portal-ink)] hover:border-[var(--portal-accent)]">
            <Crown size={12} aria-hidden="true" />
            <span>Get 5 a month with Developer</span>
          </button>
        )}
        <button type="button" disabled={isBusy} onClick={act(() => handlePurchaseItem(item))} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-opacity cursor-pointer disabled:opacity-50 min-h-10 bg-[var(--portal-ink)] text-[var(--color-field-ink)] hover:opacity-90">
          <Lock size={12} aria-hidden="true" />
          <span>{isBusy ? 'Starting checkout...' : `Unlock for ${price}`}</span>
        </button>
      </div>
    );
  };

  return (
    <section className="space-y-5">
      {/* Marketplace header: title, access, filters and search in one block */}
      <div className="portal-hero-shimmer rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm">
        <div className="px-5 sm:px-6 pt-5 pb-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--portal-ink)]">
              {libraryOnly ? 'Your library' : 'Developer marketplace'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[var(--portal-muted)] leading-relaxed">
              {libraryOnly
                ? 'Everything you have unlocked or added with your plan. Open an item to view its source or run it in the IDE.'
                : `${MARKETPLACE_PRODUCTS.length} products across ${MARKETPLACE_CATEGORIES.length} categories. Products not released yet are listed under Everything. Items marked Runs in IDE open in the Sandbox.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!loading && items.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-medium text-[var(--portal-ink)] tabular-nums">
                <Unlock size={13} className="text-[var(--portal-emerald)]" />
                {unlockedCount} of {items.length} unlocked
                <span className="text-[var(--portal-muted)] font-medium">, {effectivePlanLabel}</span>
              </span>
            )}
            {allowance && (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--portal-surface)] border border-[var(--portal-border)] text-xs font-medium text-[var(--portal-ink)] tabular-nums">
                {allowance.remaining} of {allowance.limit} plan items left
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
                <span>5 items a month with Developer, $13.99/mo</span>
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
            ...(libraryOnly ? [] : [{
              label: 'Show',
              value: availability,
              set: (v: string) => setAvailability(v as Availability),
              options: [
                { id: 'available', label: 'Available now' },
                { id: 'everything', label: 'Everything' },
              ],
            }]),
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
          <div className="text-sm font-bold text-[var(--portal-ink)]">{libraryOnly ? 'Nothing here yet' : 'Nothing matches'}</div>
          <p className="text-xs text-[var(--portal-muted)]">
            {libraryOnly
              ? 'Items you unlock or add with your plan show up here.'
              : availability === 'available'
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
            // Cards stay short: category, name, price and one action. Everything else is on the product page.
            const name = row.kind === 'planned' ? row.product.name : row.product?.name ?? row.item.title;
            const categoryId = row.kind === 'planned' ? row.product.category : row.product?.category ?? row.item.category;
            const key = row.kind === 'planned' ? row.product.id : row.item.id;
            return (
              <article
                key={key}
                style={{ '--portal-stagger': Math.min(idx, 12) } as CSSProperties}
                className={`relative rounded-2xl border bg-[var(--portal-surface)] p-5 flex flex-col gap-1.5 min-h-[9.5rem] ${
                  row.kind === 'planned'
                    ? 'border-dashed border-[var(--portal-border)]'
                    : 'portal-card-hover portal-stagger-in border-[var(--portal-border)] shadow-xs'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--portal-muted)]">
                  {categoryId === 'cli' ? <Terminal size={12} aria-hidden="true" /> : <Code2 size={12} aria-hidden="true" />}
                  {CATEGORY_LABELS[categoryId]}
                </span>
                <h3 className="text-[15px] font-bold text-[var(--portal-ink)] leading-snug">
                  {/* The name is the card's link; its overlay makes the whole card clickable */}
                  <button
                    type="button"
                    onClick={() => setDetailRow(row)}
                    className="text-left cursor-pointer outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--portal-accent)]"
                  >
                    {name}
                  </button>
                </h3>
                <div className="relative z-10 mt-auto pt-3 flex items-center justify-between gap-3">
                  {row.kind === 'planned' ? (
                    <span className="text-xs text-[var(--portal-muted)]">{MARKETPLACE_STATUS_LABELS[row.product.status]}, no price yet</span>
                  ) : (
                    renderCardAction(row.item)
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

      {/* Product page: what the item is, what is inside, and how to get it */}
      {detailRow && (() => {
        const item = detailRow.kind === 'live' ? detailRow.item : null;
        const product = detailRow.product;
        const title = product?.name ?? item?.title ?? '';
        const categoryId = product?.category ?? item?.category ?? 'component';
        const runLabel = !item ? '' : item.runnableInIde ? 'Runs in IDE' : item.category === 'cli' ? 'Node command-line tool, run on your machine' : 'Library for your own build';
        return (
          <div
            onClick={() => setDetailRow(null)}
            className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-xs"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="portal-product-title"
              onClick={(e) => e.stopPropagation()}
              className="portal-modal-enter w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-2xl"
            >
              <div className="px-5 sm:px-6 pt-5 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--portal-muted)]">
                    {categoryId === 'cli' ? <Terminal size={12} aria-hidden="true" /> : <Code2 size={12} aria-hidden="true" />}
                    {CATEGORY_LABELS[categoryId]}
                    {item?.version && <span className="font-mono">v{item.version}</span>}
                  </span>
                  <h3 id="portal-product-title" className="text-lg sm:text-xl font-bold text-[var(--portal-ink)] leading-snug">{title}</h3>
                </div>
                <button
                  ref={detailCloseRef}
                  type="button"
                  onClick={() => setDetailRow(null)}
                  aria-label="Close product page"
                  className="p-1.5 rounded-xl text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-surface-muted)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="px-5 sm:px-6 py-4 space-y-4 text-sm">
                {item?.tagline && <p className="text-[var(--portal-ink)] font-medium">{item.tagline}</p>}
                <p className="text-[var(--portal-muted)] leading-relaxed">{product?.description ?? item?.description}</p>
                {product?.gaps && (
                  <p className="text-[var(--portal-ink)]">
                    <span className="font-medium">Not in yet:</span> {product.gaps}
                  </p>
                )}
                {item ? (
                  <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 border-t border-[var(--portal-border)] pt-4">
                    <dt className="text-[var(--portal-muted)]">How it runs</dt>
                    <dd>{runLabel}</dd>
                    <dt className="text-[var(--portal-muted)]">Built with</dt>
                    <dd>{item.techStack.join(', ')}</dd>
                    <dt className="text-[var(--portal-muted)]">Files</dt>
                    <dd className="font-mono text-xs leading-relaxed break-words">{item.fileList.join(', ')}</dd>
                    {item.assetList?.length ? (
                      <>
                        <dt className="text-[var(--portal-muted)]">Photos</dt>
                        <dd>{item.assetList.length} sample photos, included in the download with their credits</dd>
                      </>
                    ) : null}
                    {item.installCommand && (
                      <>
                        <dt className="text-[var(--portal-muted)]">Run with</dt>
                        <dd><code className="prizm-portal-code text-xs break-all">{item.installCommand}</code></dd>
                      </>
                    )}
                  </dl>
                ) : (
                  <p className="text-[var(--portal-muted)] border-t border-[var(--portal-border)] pt-4">
                    {product ? `${MARKETPLACE_STATUS_LABELS[product.status]}. ` : ""}Not available yet, and no price is set.
                  </p>
                )}
              </div>
              {item && (
                <div className="px-5 sm:px-6 py-4 border-t border-[var(--portal-border)] bg-[var(--portal-surface-muted)]/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="leading-tight">
                    {item.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-[var(--portal-emerald)]">
                        <Check size={13} aria-hidden="true" />
                        In your library
                      </span>
                    ) : (
                      <>
                        <div className="text-base font-bold text-[var(--portal-ink)] tabular-nums">{formatDollarsFromCents(item.priceCents)}</div>
                        <div className="text-xs text-[var(--portal-muted)]">One-time, or included with Developer</div>
                      </>
                    )}
                  </div>
                  {renderPageActions(item)}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Template preview: the real page in a sandbox, at three widths */}
      {preview && (
        <div onClick={() => setPreview(null)} className="fixed inset-0 z-[78] flex flex-col bg-slate-900/70 backdrop-blur-xs p-2 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Preview of ${preview.title}`}
            onClick={(e) => e.stopPropagation()}
            className="portal-modal-enter flex-1 min-h-0 flex flex-col rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-2.5 border-b border-[var(--portal-border)] flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--portal-ink)] truncate">Preview: {preview.title}</span>
              <div className="flex items-center gap-1.5">
                <div role="group" aria-label="Preview width" className="flex items-center gap-1">
                  {(['desktop', 'tablet', 'phone'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={previewWidth === w}
                      onClick={() => setPreviewWidth(w)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-10 border ${
                        previewWidth === w
                          ? 'bg-[var(--portal-ink)] text-[var(--color-field-ink)] border-transparent'
                          : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border-[var(--portal-border)]'
                      }`}
                    >
                      {w === 'desktop' ? 'Desktop' : w === 'tablet' ? 'Tablet' : 'Phone'}
                    </button>
                  ))}
                </div>
                <button
                  ref={previewCloseRef}
                  type="button"
                  onClick={() => setPreview(null)}
                  aria-label="Close preview"
                  className="p-1.5 rounded-xl text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-surface-muted)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 bg-[var(--portal-surface-muted)] flex justify-center overflow-auto">
              <iframe
                title={`${preview.title} preview`}
                sandbox="allow-scripts"
                srcDoc={preview.html}
                className="h-full bg-white border-x border-[var(--portal-border)]"
                style={{ width: previewWidth === 'desktop' ? '100%' : previewWidth === 'tablet' ? 768 : 390 }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Add-to-library dialog (Developer plan allowance) */}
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
                This uses 1 of your {allowance.remaining} remaining plan items. It stays yours if your plan ends, and opening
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
                  onClick={() => void handleDownloadBundle(inspectedItem)}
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
