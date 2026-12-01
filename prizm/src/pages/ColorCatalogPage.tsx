import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Blend, Bookmark, Check, Compass, Copy, Eye, Search, X } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  getCatalogFamilies,
  searchColorCatalog,
} from '../data/colorCatalog.ts';
import type { CatalogColor } from '../data/colorCatalog.ts';
import {
  contrastRatio,
  getAllColorFormats,
  recommendedTextColor,
  simulateColorblindness,
  wcagLevel,
} from '../utils/colorMath.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';
import type { CvdMode } from '../types/prizm.ts';

const INITIAL_ROWS = 12;
const LOAD_MORE_ROWS = 15;

const CVD_MODES = [
  { value: 'normal', label: 'Normal Vision' },
  { value: 'protanopia', label: 'Protanopia (Red-blind)' },
  { value: 'deuteranopia', label: 'Deuteranopia (Green-blind)' },
  { value: 'tritanopia', label: 'Tritanopia (Blue-blind)' },
  { value: 'achromatopsia', label: 'Achromatopsia (Monochrome)' },
];

function getResponsiveColumns(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 4;
  if (window.matchMedia('(min-width: 768px)').matches) return 4;
  if (window.matchMedia('(min-width: 640px)').matches) return 3;
  return 2;
}

interface FormatRow {
  key: string;
  label: string;
  value: string;
}

interface ColorDetailModalProps {
  item: CatalogColor | null;
  cvdMode: CvdMode | string;
  activeColor: string;
  onClose: () => void;
  onOpenExplorer: (hex: string) => void;
  onMixColor: (colors: string[]) => void;
  onSaveColor: (hex: string, name: string) => void;
  onCopySuccess?: (label: string, val: string) => void;
}

function ColorDetailModal({
  item,
  cvdMode,
  activeColor,
  onClose,
  onOpenExplorer,
  onMixColor,
  onSaveColor,
  onCopySuccess,
}: ColorDetailModalProps) {
  const {
    authModal,
    pickerState,
    mixerState,
    confirmState,
    checkoutModal,
    shortcutsOpen,
    mobileDrawerOpen,
  } = usePrizm();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const hasHigherOverlay = Boolean(
    confirmState ||
      pickerState ||
      mixerState?.open ||
      authModal?.open ||
      checkoutModal?.open ||
      shortcutsOpen ||
      mobileDrawerOpen
  );

  useEffect(() => {
    setCopiedKey(null);
    closeBtnRef.current?.focus?.();
  }, [item?.hex]);

  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hasHigherOverlay) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [item, hasHigherOverlay, onClose]);

  useEffect(() => {
    if (!copiedKey) return undefined;
    const timer = setTimeout(() => setCopiedKey(null), 1500);
    return () => clearTimeout(timer);
  }, [copiedKey]);

  const formats = useMemo(() => (item ? getAllColorFormats(item.hex) : null), [item]);
  const vsWhite = useMemo(() => (item ? contrastRatio(item.hex, '#FFFFFF') : 1), [item]);
  const vsSlate = useMemo(() => (item ? contrastRatio(item.hex, '#0F172A') : 1), [item]);

  if (!item || !formats) return null;

  const displayHex = simulateColorblindness(item.hex, cvdMode);
  const cvdLabel = CVD_MODES.find((m) => m.value === cvdMode)?.label || cvdMode;
  const applicationsText = Array.isArray(item.applications)
    ? item.applications.join(', ')
    : String(item.applications || '');

  const formatRows: FormatRow[] = [
    { key: 'hex', label: 'HEX', value: formats.strings.hex },
    { key: 'rgb', label: 'RGB', value: formats.strings.rgb },
    { key: 'hsl', label: 'HSL', value: formats.strings.hsl },
    { key: 'oklch', label: 'OKLCH', value: formats.strings.oklch },
  ];

  const handleCopyFormat = async (row: FormatRow) => {
    await copyTextToClipboard(row.value);
    setCopiedKey(row.key);
    onCopySuccess?.(row.label, row.value);
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm prizm-ui-noselect"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prizm-catalog-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl prizm-modal-enter"
        style={{ overscrollBehavior: 'contain' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Swatch Preview Header */}
        <div
          className="relative p-6 min-h-[164px] flex flex-col justify-between"
          style={{ backgroundColor: displayHex, color: recommendedTextColor(displayHex) }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider prizm-swatch-chip">
                {item.family}
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-medium prizm-swatch-chip">
                {item.temperature}, {item.brightness}
              </span>
              {cvdMode !== 'normal' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium prizm-swatch-chip">
                  <Eye size={12} />
                  <span>
                    {cvdLabel}: {displayHex}
                  </span>
                </span>
              )}
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close color details"
              className="p-2 rounded-xl bg-black/20 hover:bg-black/35 transition-colors cursor-pointer shrink-0 prizm-ui-noselect min-w-10 min-h-10 inline-flex items-center justify-center"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-6">
            <h2
              id="prizm-catalog-modal-title"
              className="text-2xl sm:text-3xl font-bold tracking-tight select-text"
            >
              {item.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-medium opacity-95 select-text">
                {item.hex}
              </span>
              {cvdMode !== 'normal' && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md prizm-swatch-chip font-mono text-xs select-text">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: item.hex }}
                  />
                  Original {item.hex}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 text-xs leading-relaxed">
          {/* Copyable HEX / RGB / HSL / OKLCH Rows */}
          <div>
            <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
              Color formats
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {formatRows.map((row) => {
                const copied = copiedKey === row.key;
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                        {row.label}
                      </div>
                      <code className="block font-mono text-xs font-medium text-[var(--text)] truncate select-text mt-0.5">
                        {row.value}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyFormat(row)}
                      aria-label={`Copy ${row.label} value`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 prizm-ui-noselect min-h-10"
                    >
                      {copied ? (
                        <>
                          <Check size={12} className="text-[var(--success)]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Encyclopedia Copy */}
          <div className="space-y-3">
            <div>
              <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                Description
              </div>
              <p className="text-[var(--text)] text-xs sm:text-sm leading-relaxed select-text">
                {item.description}
              </p>
            </div>

            <div>
              <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                History &amp; heritage
              </div>
              <p className="text-[var(--text)] text-xs sm:text-sm leading-relaxed select-text">
                {item.history}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--panel)]">
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                  Psychology &amp; mood
                </div>
                <p className="text-[var(--text)] select-text">{item.psychology}</p>
                {item.meaning && (
                  <p className="text-[var(--text-secondary)] mt-1.5 select-text">
                    <span className="font-medium text-[var(--text)]">Symbolism:</span> {item.meaning}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--panel)]">
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                  Design applications
                </div>
                <p className="text-[var(--text)] select-text">{applicationsText}</p>
              </div>
            </div>
          </div>

          {/* WCAG Contrast vs #FFFFFF and #0F172A */}
          <div>
            <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2 prizm-ui-noselect">
              WCAG 2.1 Contrast Scores
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--panel)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[var(--text-secondary)] prizm-ui-noselect">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#FFFFFF] border border-[var(--border)] shrink-0" />
                  vs #FFFFFF
                </span>
                <span className="font-mono font-bold text-[var(--text)] select-text">
                  {vsWhite.toFixed(2)}:1 ({wcagLevel(vsWhite)})
                </span>
              </div>

              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--panel)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[var(--text-secondary)] prizm-ui-noselect">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#0F172A] border border-white/20 shrink-0" />
                  vs #0F172A
                </span>
                <span className="font-mono font-bold text-[var(--text)] select-text">
                  {vsSlate.toFixed(2)}:1 ({wcagLevel(vsSlate)})
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[var(--border)] prizm-ui-noselect">
            <button
              type="button"
              onClick={() => onOpenExplorer(item.hex)}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
            >
              <Compass size={14} /> Open in Explorer
            </button>

            <button
              type="button"
              onClick={() => {
                const partner = activeColor && activeColor !== item.hex ? activeColor : '#65BFA5';
                onMixColor([item.hex, partner]);
              }}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
            >
              <Blend size={14} /> Mix color
            </button>

            <button
              type="button"
              onClick={() => onSaveColor(item.hex, item.name)}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-medium cursor-pointer prizm-ui-noselect min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <Bookmark size={14} /> Save color
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}

export function ColorCatalogPage() {
  const {
    activeColor,
    setActiveColor,
    openColorMixer,
    navigate,
    saveColorToAccount,
    showToast,
  } = usePrizm();

  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('All');
  const [cvdMode, setCvdMode] = useState<string>('normal');
  const [cols, setCols] = useState<number>(() => getResponsiveColumns());
  const [visibleRows, setVisibleRows] = useState<number>(INITIAL_ROWS);
  const [modalItem, setModalItem] = useState<CatalogColor | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mqMd = window.matchMedia('(min-width: 768px)');
    const mqSm = window.matchMedia('(min-width: 640px)');

    const syncCols = () => {
      setCols(mqMd.matches ? 4 : mqSm.matches ? 3 : 2);
    };
    syncCols();

    mqMd.addEventListener('change', syncCols);
    mqSm.addEventListener('change', syncCols);
    return () => {
      mqMd.removeEventListener('change', syncCols);
      mqSm.removeEventListener('change', syncCols);
    };
  }, []);

  const families = useMemo(() => ['All', ...getCatalogFamilies()], []);
  const results = useMemo(() => searchColorCatalog(query, family), [query, family]);

  const visibleLimit = visibleRows * cols;
  const visibleResults = useMemo(() => results.slice(0, visibleLimit), [results, visibleLimit]);
  const remainingCount = Math.max(0, results.length - visibleResults.length);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setVisibleRows(INITIAL_ROWS);
  };

  const handleFamilyChange = (fam: string) => {
    setFamily(fam);
    setVisibleRows(INITIAL_ROWS);
  };

  return (
    <div className="prizm-page-enter space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)]">Color Catalog</h1>
          <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">Search 975 named colors by name, HEX code or hue family. Open any color for its formats, history and contrast.</p>
        </div>

        <div className="w-full sm:w-64 prizm-ui-noselect">
          <CustomSelect
            label="Preview with color blindness"
            value={cvdMode}
            options={CVD_MODES}
            onChange={setCvdMode}
          />
        </div>
      </div>

      {/* Search & Family Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <label htmlFor="catalog-search" className="sr-only">
            Search colors
          </label>
          <input
            id="catalog-search"
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search by name, HEX, mood or family"
            className="w-full h-11 pl-10 pr-4 bg-[var(--surface)] border border-[var(--border)] text-base text-[var(--text)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)] select-text"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
          {families.map((fam) => (
            <button
              key={fam}
              type="button"
              onClick={() => handleFamilyChange(fam)}
              aria-pressed={family === fam}
              className={`h-11 px-3 text-sm font-medium transition-colors cursor-pointer prizm-ui-noselect ${
                family === fam
                  ? 'bg-[var(--text)] text-[var(--background)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
              }`}
            >
              {fam}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Width Responsive Swatch Grid */}
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-6">
          {visibleResults.map((item) => {
            const swatchHex = simulateColorblindness(item.hex, cvdMode);
            const active = modalItem?.hex === item.hex;
            return (
              <button
                key={item.hex}
                type="button"
                onClick={() => setModalItem(item)}
                className={`group text-left cursor-pointer prizm-ui-noselect focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)] ${
                  active
                    ? '[&>span:first-child]:outline-2 [&>span:first-child]:outline-[var(--text)]'
                    : ''
                }`}
              >
                <span className="block h-28 w-full outline outline-1 -outline-offset-1 outline-[var(--border)]" style={{ backgroundColor: swatchHex }} />
                <span className="block pt-2 prizm-ui-noselect">
                  <span className="block text-sm font-medium text-[var(--text)] truncate group-hover:text-[var(--color-mark)] prizm-ui-noselect">
                    {item.name}
                  </span>
                  <span className="block text-sm font-mono text-[var(--text-secondary)] prizm-ui-noselect">
                    {item.hex}
                  </span>
                </span>
              </button>
            );
          })}

          {results.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-[var(--text-secondary)]">
              No catalog entries match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        {remainingCount > 0 && (
          <div className="flex flex-col items-center gap-2 pt-1 prizm-ui-noselect">
            <button
              type="button"
              onClick={() => setVisibleRows((r) => r + LOAD_MORE_ROWS)}
              className="inline-flex items-center gap-2 h-11 px-5 border border-[var(--border)] hover:bg-[var(--panel)] text-sm font-medium text-[var(--text)] transition-colors cursor-pointer prizm-ui-noselect"
            >
              Show more colors <span className="text-[var(--text-secondary)]">({remainingCount} left)</span>
            </button>
          </div>
        )}
      </div>

      {/* Centered Color Info Modal */}
      <ColorDetailModal
        item={modalItem}
        cvdMode={cvdMode}
        activeColor={activeColor}
        onClose={() => setModalItem(null)}
        onOpenExplorer={(hex) => {
          setActiveColor(hex);
          setModalItem(null);
          navigate('explorer');
        }}
        onMixColor={(colors) => {
          setModalItem(null);
          openColorMixer(colors);
        }}
        onSaveColor={(hex, name) => saveColorToAccount(hex, name)}
        onCopySuccess={(label, val) => showToast(`Copied ${label}: ${val}`)}
      />
    </div>
  );
}
