import { useMemo, useState } from 'react';
import { Bookmark, Compass, Eye, Search } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import {
  COLOR_CATALOG,
  getCatalogFamilies,
  searchColorCatalog,
} from '../data/colorCatalog.js';
import { recommendedTextColor, simulateColorblindness } from '../utils/colorMath.js';
import { CustomSelect } from '../components/ui/CustomSelect.jsx';

const CVD_MODES = [
  { value: 'normal', label: 'Normal Vision' },
  { value: 'protanopia', label: 'Protanopia (Red-blind)' },
  { value: 'deuteranopia', label: 'Deuteranopia (Green-blind)' },
  { value: 'tritanopia', label: 'Tritanopia (Blue-blind)' },
  { value: 'achromatopsia', label: 'Achromatopsia (Monochrome)' },
];

export function ColorCatalogPage() {
  const { setActiveColor, navigate, saveColorToAccount } = usePrizm();

  const [query, setQuery] = useState('');
  const [family, setFamily] = useState('All');
  const [cvdMode, setCvdMode] = useState('normal');
  const [selectedHex, setSelectedHex] = useState(COLOR_CATALOG[0]?.hex || '#E0AF68');

  const families = useMemo(() => ['All', ...getCatalogFamilies()], []);
  const results = useMemo(() => searchColorCatalog(query, family), [query, family]);
  const selectedItem = useMemo(
    () => COLOR_CATALOG.find((c) => c.hex === selectedHex) || results[0] || COLOR_CATALOG[0],
    [selectedHex, results]
  );

  const displayHex = useMemo(
    () => (selectedItem ? simulateColorblindness(selectedItem.hex, cvdMode) : '#E0AF68'),
    [selectedItem, cvdMode]
  );

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">
            Color Catalog ({COLOR_CATALOG.length} Shades)
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Search curated pigments by name, HEX, or hue family — inspect history, psychology, contrast, and CVD appearance.
          </p>
        </div>

        <div className="w-full sm:w-64">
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search color name, #HEX, mood, or family..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {families.map((fam) => (
            <button
              key={fam}
              type="button"
              onClick={() => setFamily(fam)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scrollable Grid */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[680px] overflow-y-auto pr-1">
          {results.map((item) => {
            const swatchHex = simulateColorblindness(item.hex, cvdMode);
            const active = selectedItem?.hex === item.hex;
            return (
              <button
                key={item.hex}
                type="button"
                onClick={() => setSelectedHex(item.hex)}
                className={`rounded-2xl overflow-hidden border text-left transition-all cursor-pointer bg-[var(--surface)] ${
                  active
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                    : 'border-[var(--border)] hover:border-[var(--accent)]/70'
                }`}
              >
                <div className="h-16 w-full" style={{ backgroundColor: swatchHex }} />
                <div className="p-2.5">
                  <div className="text-xs font-semibold text-[var(--text)] truncate">{item.name}</div>
                  <div className="text-[11px] font-mono text-[var(--text-secondary)]">{item.hex}</div>
                </div>
              </button>
            );
          })}
          {results.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-[var(--text-secondary)]">
              No catalog entries match "{query}".
            </div>
          )}
        </div>

        {/* Rich Detail Inspector */}
        {selectedItem && (
          <aside className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden sticky top-6 shadow-lg">
            <div
              className="p-6 min-h-[150px] flex flex-col justify-between"
              style={{ backgroundColor: displayHex, color: recommendedTextColor(displayHex) }}
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider opacity-85">
                <span>{selectedItem.family}</span>
                {cvdMode !== 'normal' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/20">
                    <Eye size={12} /> {cvdMode}: {displayHex}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{selectedItem.name}</h2>
                <div className="font-mono text-sm opacity-90">{selectedItem.hex}</div>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed">
              <div>
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Description
                </div>
                <p className="text-[var(--text)]">{selectedItem.description}</p>
              </div>

              <div>
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  History &amp; Heritage
                </div>
                <p className="text-[var(--text)]">{selectedItem.history}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div className="font-bold text-[var(--text-secondary)] mb-1">Psychology</div>
                  <p className="text-[var(--text)]">{selectedItem.psychology}</p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div className="font-bold text-[var(--text-secondary)] mb-1">Meaning</div>
                  <p className="text-[var(--text)]">{selectedItem.meaning}</p>
                </div>
              </div>

              <div>
                <div className="font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Recommended Applications
                </div>
                <p className="text-[var(--text)]">{selectedItem.applications}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] flex justify-between">
                  <span className="text-[var(--text-secondary)]">vs White</span>
                  <span className="font-mono font-bold text-[var(--text)]">
                    {selectedItem.contrastWhite}:1
                  </span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] flex justify-between">
                  <span className="text-[var(--text-secondary)]">vs Black</span>
                  <span className="font-mono font-bold text-[var(--text)]">
                    {selectedItem.contrastBlack}:1
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveColor(selectedItem.hex);
                    navigate('explorer');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] font-semibold text-[var(--text)] cursor-pointer"
                >
                  <Compass size={14} /> Open in Explorer
                </button>
                <button
                  type="button"
                  onClick={() => saveColorToAccount(selectedItem.hex, selectedItem.name)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Bookmark size={14} /> Save Color
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
