import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Compass, Copy, Search, Tag } from 'lucide-react';
import { CATALOG_FAMILIES, COLOR_CATALOG } from '../data/colorCatalog';
import { usePrizm } from '../context/PrizmContext';
import type { CatalogColorEntry, ColorblindnessType } from '../types/prizm';
import {
  classifyColorOklch,
  filterCatalogEntries,
  getCatalogAttributeFilters,
  mergeCatalogWithSaved,
} from '../utils/colorClassification';
import {
  getAllColorFormats,
  getContrastRatio,
  getRecommendedTextColor,
  getWcagRating,
  simulateColorblindness,
} from '../utils/colorMath';

const PAGE_SIZE = 48;

export const ColorCatalogPage: React.FC = () => {
  const { copyText, saveColor, savedColors, openInExplorer } = usePrizm();

  const [query, setQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState<string>('All');
  const [attributeFilter, setAttributeFilter] = useState<string>('All');
  const [page, setPage] = useState(1);

  const catalogEntries = useMemo(
    () => mergeCatalogWithSaved(COLOR_CATALOG, savedColors),
    [savedColors]
  );

  const attributeFilters = useMemo(
    () => getCatalogAttributeFilters(catalogEntries),
    [catalogEntries]
  );

  const [selected, setSelected] = useState<CatalogColorEntry>(() => catalogEntries[0] ?? COLOR_CATALOG[0]);
  const [cvdMode, setCvdMode] = useState<ColorblindnessType>('deuteranopia');

  const filtered = useMemo(() => {
    return filterCatalogEntries(catalogEntries, {
      query,
      family: familyFilter,
      attribute: attributeFilter,
    });
  }, [catalogEntries, query, familyFilter, attributeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeEntry = catalogEntries.find((e) => e.hex === selected.hex) ?? selected;
  const selectedFormats = getAllColorFormats(activeEntry.hex);
  const selectedClassification = classifyColorOklch(activeEntry.hex);
  const selectedTags = activeEntry.tags && activeEntry.tags.length > 0 ? activeEntry.tags : selectedClassification.tags;
  const contrastWhite = getContrastRatio(activeEntry.hex, '#FFFFFF');
  const contrastBlack = getContrastRatio(activeEntry.hex, '#000000');
  const ratingWhite = getWcagRating(contrastWhite);
  const ratingBlack = getWcagRating(contrastBlack);
  const cvdHex = simulateColorblindness(activeEntry.hex, cvdMode);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">Color Catalog</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Explore {catalogEntries.length} named &amp; saved colors with OKLCH attribute classification, pigment history &amp; contrast
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, HEX, family, or OKLCH tag (e.g. Vibrant)..."
            aria-label="Search color catalog"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none text-sm text-[var(--text)]"
          />
        </div>
      </div>

      {/* Family & OKLCH Perceptual Filter Tabs */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {CATALOG_FAMILIES.map((fam) => {
            const active = familyFilter === fam;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => {
                  setFamilyFilter(fam);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--accent-contrast)]'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
                style={active ? { backgroundColor: 'var(--accent)' } : undefined}
              >
                {fam}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-label="OKLCH Perceptual Attribute Filters">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mr-1">
            <Tag size={11} />
            <span>OKLCH Tags:</span>
          </span>
          {attributeFilters.map((attr) => {
            const active = attributeFilter === attr;
            return (
              <button
                key={attr}
                type="button"
                onClick={() => {
                  setAttributeFilter(attr);
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--accent-contrast)]'
                    : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
                style={active ? { backgroundColor: 'var(--accent)' } : undefined}
              >
                {attr === 'Saved' ? `Saved (${savedColors.length})` : attr}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Catalog Grid */}
        <div className="xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
            <span>
              Showing {visible.length} of {filtered.length} matching colors
            </span>
            <span>
              Page {safePage} of {totalPages}
            </span>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-10 text-center space-y-2">
              <div className="text-sm font-semibold text-[var(--text)]">No matching colors found</div>
              <p className="text-xs text-[var(--text-secondary)]">
                Try clearing your search query or switching to the All family filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {visible.map((entry) => {
                const isSelected = activeEntry.hex === entry.hex;
                const entryTags = entry.tags ?? [];
                return (
                  <button
                    key={entry.hex}
                    type="button"
                    onClick={() => setSelected(entry)}
                    className={`rounded-xl bg-[var(--surface)] border text-left overflow-hidden transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'border-[var(--border)] hover:border-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="h-16 relative" style={{ backgroundColor: entry.hex }}>
                      {entry.isSaved && (
                        <span
                          className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                        >
                          Saved
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 space-y-1">
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        {entry.name}
                      </div>
                      <div className="flex items-center justify-between gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
                        <span>{entry.hex}</span>
                        <span className="text-[10px] truncate">{entryTags.slice(0, 2).join(' · ')}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Selected Color Inspector */}
        <aside className="xl:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5 xl:sticky xl:top-6">
          <div
            className="h-36 rounded-xl border border-[var(--border)] p-5 flex flex-col justify-end"
            style={{
              backgroundColor: activeEntry.hex,
              color: getRecommendedTextColor(activeEntry.hex),
            }}
          >
            <div className="text-xs opacity-85">
              {activeEntry.family} Family{activeEntry.isSaved ? ' · Saved Color' : ''}
            </div>
            <div className="font-display text-2xl font-bold">{activeEntry.name}</div>
            <div className="font-mono text-xs opacity-90">{activeEntry.hex}</div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(activeEntry.hex, 'HEX')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
            >
              <Copy size={13} />
              <span>Copy HEX</span>
            </button>
            <button
              type="button"
              onClick={() => saveColor(activeEntry.hex, activeEntry.name)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
            >
              <BookmarkPlus size={13} />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => openInExplorer(activeEntry.hex)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Compass size={13} />
              <span>Open in Explorer</span>
            </button>
          </div>

          {/* OKLCH Perceptual Classification */}
          <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text)]">OKLCH Classification</span>
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                {selectedFormats.formatted.oklch}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5" data-testid="catalog-selected-tags">
              {selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setAttributeFilter(tag);
                    setPage(1);
                  }}
                  className="px-2 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 text-xs leading-relaxed">
            <div>
              <div className="font-semibold text-[var(--text)]">Description</div>
              <p className="text-[var(--text-secondary)] mt-0.5">{activeEntry.description}</p>
            </div>
            <div>
              <div className="font-semibold text-[var(--text)]">History</div>
              <p className="text-[var(--text-secondary)] mt-0.5">{activeEntry.history}</p>
            </div>
            <div>
              <div className="font-semibold text-[var(--text)]">Psychology &amp; Meaning</div>
              <p className="text-[var(--text-secondary)] mt-0.5">
                {activeEntry.psychology} Common associations: {activeEntry.meaning}.
              </p>
            </div>
            <div>
              <div className="font-semibold text-[var(--text)]">Applications</div>
              <div className="text-[var(--text-secondary)] mt-0.5">
                {activeEntry.applications.join(' · ')}
              </div>
            </div>
          </div>

          {/* Accessibility & CVD */}
          <div className="pt-4 border-t border-[var(--border)] space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Vs White</div>
                <div className="font-mono font-bold text-[var(--text)] tabular-nums mt-0.5">
                  {contrastWhite}:1 ({ratingWhite.label})
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[var(--text-secondary)]">Vs Black</div>
                <div className="font-mono font-bold text-[var(--text)] tabular-nums mt-0.5">
                  {contrastBlack}:1 ({ratingBlack.label})
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Colorblindness Simulation</span>
                <span className="font-mono text-[var(--text)]">{selectedFormats.formatted.rgb}</span>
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
                className="h-11 rounded-xl border border-[var(--border)] px-3 flex items-center justify-between font-mono text-xs"
                style={{ backgroundColor: cvdHex, color: getRecommendedTextColor(cvdHex) }}
              >
                <span className="capitalize">{cvdMode}</span>
                <span>{cvdHex}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
