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
    ? item.applications.join(' · ')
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
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider prizm-swatch-chip">
                {item.family}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold prizm-swatch-chip">
                {item.temperature} &middot; {item.brightness}
              </span>
              {cvdMode !== 'normal' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold prizm-swatch-chip">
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
              className="p-2 rounded-xl bg-black/20 hover:bg-black/35 transition-colors cursor-pointer shrink-0 prizm-ui-noselect"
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
              <span className="font-mono text-sm font-semibold opacity-95 select-text">
                {item.hex}
              </span>
              {cvdMode !== 'normal' && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md prizm-swatch-chip font-mono text-[11px] select-text">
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
              Color Formats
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
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] prizm-ui-noselect">
                        {row.label}
                      </div>
                      <code className="block font-mono text-xs font-semibold text-[var(--text)] truncate select-text mt-0.5">
                        {row.value}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyFormat(row)}
                      aria-label={`Copy ${row.label} value`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text)] cursor-pointer shrink-0 prizm-ui-noselect"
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
                History &amp; Heritage
              </div>
              <p className="text-[var(--text)] text-xs sm:text-sm leading-relaxed select-text">
                {item.history}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                  Psychology &amp; Mood
                </div>
                <p className="text-[var(--text)] select-text">{item.psychology}</p>
                {item.meaning && (
                  <p className="text-[var(--text-secondary)] mt-1.5 select-text">
                    <span className="font-semibold text-[var(--text)]">Symbolism:</span> {item.meaning}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
                  Design Applications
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
              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[var(--text-secondary)] prizm-ui-noselect">
                  <span className="w-3.5 h-3.5 rounded-sm bg-[#FFFFFF] border border-[var(--border)] shrink-0" />
                  vs #FFFFFF
                </span>
                <span className="font-mono font-bold text-[var(--text)] select-text">
                  {vsWhite.toFixed(2)}:1 ({wcagLevel(vsWhite)})
                </span>
              </div>

              <div className="px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] flex items-center justify-between gap-2">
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
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <Compass size={14} /> Open in Explorer
            </button>

            <button
              type="button"
              onClick={() => {
                const partner = activeColor && activeColor !== item.hex ? activeColor : '#65BFA5';
                onMixColor([item.hex, partner]);
              }}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <Blend size={14} /> Mix Color
            </button>

            <button
              type="button"
              onClick={() => onSaveColor(item.hex, item.name)}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl font-semibold cursor-pointer prizm-ui-noselect"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Bookmark size={14} /> Save Color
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
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">
            Color Catalog (Over 900 colors)
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Search curated pigments by name, HEX, or hue family — click any swatch to inspect formats, history, psychology, WCAG contrast, and CVD appearance.
          </p>
        </div>

        <div className="w-full sm:w-64 prizm-ui-noselect">
          <CustomSelect
            label="Live Color-Vision Filter"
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
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search color name, #HEX, mood, or family..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none select-text"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
          {families.map((fam) => (
            <button
              key={fam}
              type="button"
              onClick={() => handleFamilyChange(fam)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer prizm-ui-noselect ${
                family === fam
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              {fam}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Width Responsive Swatch Grid */}
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {visibleResults.map((item) => {
            const swatchHex = simulateColorblindness(item.hex, cvdMode);
            const active = modalItem?.hex === item.hex;
            return (
              <button
                key={item.hex}
                type="button"
                onClick={() => setModalItem(item)}
                className={`rounded-2xl overflow-hidden border text-left transition-all cursor-pointer bg-[var(--surface)] prizm-ui-noselect ${
                  active
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                    : 'border-[var(--border)] hover:border-[var(--accent)]/70'
                }`}
              >
                <div className="h-16 w-full" style={{ backgroundColor: swatchHex }} />
                <div className="p-2.5 prizm-ui-noselect">
                  <div className="text-xs font-semibold text-[var(--text)] truncate prizm-ui-noselect">
                    {item.name}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--text-secondary)] prizm-ui-noselect">
                    {item.hex}
                  </div>
                </div>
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
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] hover:bg-[var(--panel)] text-sm font-semibold text-[var(--text)] transition-colors cursor-pointer shadow-sm prizm-ui-noselect"
            >
              <span>Load More Colors</span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-mono">
                +{LOAD_MORE_ROWS} rows ({remainingCount} left)
              </span>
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
