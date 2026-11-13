import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FolderHeart,
  Grid,
  Pipette,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { SavedColorItem } from '../types/prizm';
import {
  buildContrastMatrix,
  getApcaContrast,
  getContrastRatio,
  getRecommendedTextColor,
  getWcagRating,
  hexToHsl,
  hslToHex,
} from '../utils/colorMath';

interface SavedColorDropdownProps {
  label: string;
  currentHex: string;
  savedColors: SavedColorItem[];
  onSelect: (hex: string, name: string) => void;
}

const SavedColorDropdown: React.FC<SavedColorDropdownProps> = ({
  label,
  currentHex,
  savedColors,
  onSelect,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <FolderHeart size={13} className="shrink-0 text-[var(--accent)]" />
          <span className="truncate">Import from Saved Colors ({savedColors.length})</span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={`${label} options`}
          className="absolute left-0 right-0 z-40 mt-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-xl py-1.5 max-h-56 overflow-auto"
        >
          {savedColors.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              No saved colors yet — save a color from Explorer or Quick Create.
            </div>
          ) : (
            savedColors.map((item) => {
              const isSelected = item.hex.toUpperCase() === currentHex.toUpperCase();
              const displayName = item.name ?? item.hex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelect(item.hex, displayName);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--panel)] text-[var(--text)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--panel)] hover:text-[var(--text)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded-md border border-[var(--border)] shrink-0"
                      style={{ backgroundColor: item.hex }}
                    />
                    <span className="truncate text-[var(--text)] font-medium">{displayName}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {item.hex}
                    </span>
                    {isSelected && <Check size={13} className="text-[var(--accent)]" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export const ContrastCheckerPage: React.FC = () => {
  const {
    activeColor,
    activePalette,
    savedColors,
    savedPalettes,
    contrastInitialPair,
    openColorPicker,
    copyText,
    showToast,
  } = usePrizm();

  const [viewMode, setViewMode] = useState<'single' | 'matrix'>('single');
  const [foreground, setForeground] = useState(contrastInitialPair?.fg ?? '#E5E7EB');
  const [background, setBackground] = useState(
    contrastInitialPair?.bg ?? (activeColor === '#FFFFFF' ? '#0B0F19' : activeColor)
  );
  const [matrixColors, setMatrixColors] = useState<string[]>(
    activePalette.length >= 2 ? activePalette.slice(0, 6) : ['#0B0F19', '#8B75C9', '#75A9D6', '#65BFA5', '#E5E7EB']
  );

  useEffect(() => {
    if (contrastInitialPair) {
      setForeground(contrastInitialPair.fg);
      setBackground(contrastInitialPair.bg);
      setViewMode('single');
    }
  }, [contrastInitialPair]);

  const ratio = getContrastRatio(foreground, background);
  const rating = getWcagRating(ratio);
  const apca = getApcaContrast(foreground, background);
  const matrix = buildContrastMatrix(matrixColors);

  const swap = () => {
    setForeground(background);
    setBackground(foreground);
  };

  const autoFixContrast = () => {
    const bgHsl = hexToHsl(background);
    const targetLightness = bgHsl.l > 50 ? 12 : 94;
    const fgHsl = hexToHsl(foreground);
    setForeground(hslToHex({ h: fgHsl.h, s: fgHsl.s, l: targetLightness }));
  };

  const criteria = [
    { label: 'WCAG AA Normal Text (≥ 4.5:1)', pass: rating.aaNormal },
    { label: 'WCAG AA Large Text (≥ 3.0:1)', pass: rating.aaLarge },
    { label: 'WCAG AAA Normal Text (≥ 7.0:1)', pass: rating.aaaNormal },
    { label: 'WCAG AAA Large Text (≥ 4.5:1)', pass: rating.aaaLarge },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text)]">
            Contrast Checker &amp; APCA Matrix
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Measure WCAG 2.1 luminance ratios, APCA (WCAG 3) perceptual contrast (Lc), and full N × N palette matrices
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'single' ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
              }`}
              style={viewMode === 'single' ? { backgroundColor: 'var(--accent)' } : undefined}
            >
              Single Pair
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'matrix' ? 'text-[var(--accent-contrast)]' : 'text-[var(--text-secondary)]'
              }`}
              style={viewMode === 'matrix' ? { backgroundColor: 'var(--accent)' } : undefined}
            >
              <Grid size={13} />
              <span>Palette Matrix ({matrixColors.length}×{matrixColors.length})</span>
            </button>
          </div>

          {viewMode === 'single' && (
            <>
              <button
                type="button"
                onClick={swap}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                <ArrowLeftRight size={14} />
                <span>Swap Colors</span>
              </button>
              {!rating.aaNormal && (
                <button
                  type="button"
                  onClick={autoFixContrast}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Sparkles size={14} />
                  <span>Suggest Accessible Foreground</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {viewMode === 'single' ? (
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
          <div className="md:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Foreground (Text)
                </span>
                <button
                  type="button"
                  onClick={() => openColorPicker(foreground, setForeground, 'Select Foreground Color')}
                  className="w-full p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-lg border border-[var(--border)]"
                      style={{ backgroundColor: foreground }}
                    />
                    <span className="font-mono text-sm font-semibold text-[var(--text)]">
                      {foreground}
                    </span>
                  </span>
                  <Pipette size={14} className="text-[var(--text-secondary)]" />
                </button>
                <SavedColorDropdown
                  label="Import saved color for foreground"
                  currentHex={foreground}
                  savedColors={savedColors}
                  onSelect={(hex, name) => {
                    setForeground(hex);
                    showToast(`Foreground set to ${name} (${hex})`, 'success');
                  }}
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Background
                </span>
                <button
                  type="button"
                  onClick={() => openColorPicker(background, setBackground, 'Select Background Color')}
                  className="w-full p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-lg border border-[var(--border)]"
                      style={{ backgroundColor: background }}
                    />
                    <span className="font-mono text-sm font-semibold text-[var(--text)]">
                      {background}
                    </span>
                  </span>
                  <Pipette size={14} className="text-[var(--text-secondary)]" />
                </button>
                <SavedColorDropdown
                  label="Import saved color for background"
                  currentHex={background}
                  savedColors={savedColors}
                  onSelect={(hex, name) => {
                    setBackground(hex);
                    showToast(`Background set to ${name} (${hex})`, 'success');
                  }}
                />
              </div>
            </div>

            {/* Live Text Preview */}
            <div
              data-testid="contrast-live-preview"
              className="rounded-xl border border-[var(--border)] p-6 space-y-3"
              style={{ backgroundColor: background, color: foreground }}
            >
              <div className="font-display text-2xl font-bold">
                Large Display Heading (24px Bold)
              </div>
              <p className="text-sm leading-relaxed">
                Body readability preview (14px Regular): The quick chromatic prism refracts light
                into crisp, legible typographic contrast across digital interfaces.
              </p>
              <div className="pt-1 flex items-center gap-3 text-xs font-mono">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `${foreground} on ${background} (${ratio}:1 · APCA Lc ${apca.absLc})`,
                      'Contrast pair'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-current/35 cursor-pointer"
                >
                  Sample Button
                </button>
                <span>WCAG {ratio}:1 · APCA Lc {apca.absLc}</span>
              </div>
            </div>
          </div>

          {/* Contrast Score & WCAG + APCA Breakdown */}
          <div className="md:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 flex flex-col justify-between space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">WCAG 2.1 Ratio</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    data-testid="contrast-ratio-value"
                    className="font-mono text-2xl font-bold text-[var(--text)] tabular-nums"
                  >
                    {ratio}:1
                  </span>
                  <span
                    className="text-xs font-semibold"
                    style={{
                      color: rating.aaNormal
                        ? 'var(--success)'
                        : rating.aaLarge
                          ? 'var(--warning)'
                          : 'var(--danger)',
                    }}
                  >
                    {rating.label}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
                <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                  APCA (WCAG 3) · {apca.polarity}
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    data-testid="apca-contrast-value"
                    className="font-mono text-2xl font-bold text-[var(--text)] tabular-nums"
                  >
                    Lc {apca.absLc}
                  </span>
                </div>
                <div
                  className="text-[11px] font-medium mt-0.5 truncate"
                  style={{
                    color:
                      apca.absLc >= 60
                        ? 'var(--success)'
                        : apca.absLc >= 45
                          ? 'var(--warning)'
                          : 'var(--danger)',
                  }}
                >
                  {apca.level}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {criteria.map((c) => (
                <div
                  key={c.label}
                  className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[var(--text)]">{c.label}</span>
                  <span
                    className="inline-flex items-center gap-1 font-semibold shrink-0"
                    style={{ color: c.pass ? 'var(--success)' : 'var(--danger)' }}
                  >
                    {c.pass ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <span>{c.pass ? 'Pass' : 'Fail'}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5" data-testid="contrast-matrix-view">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Full-Palette Contrast Matrix ({matrixColors.length} × {matrixColors.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Rows = Foreground text · Columns = Background surface · Click any cell to inspect in Single Pair mode
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMatrixColors(activePalette.slice(0, 6))}
                className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
              >
                Active Palette
              </button>
              {savedPalettes.slice(0, 3).map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => setMatrixColors(pal.colors.slice(0, 6))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  <span className="flex -space-x-1">
                    {pal.colors.slice(0, 3).map((c, idx) => (
                      <span
                        key={`${c}-${idx}`}
                        className="w-2.5 h-2.5 rounded-full border border-[var(--border)]"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </span>
                  <span className="truncate max-w-28">{pal.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left text-[11px] font-medium text-[var(--text-secondary)]">
                    FG \ BG
                  </th>
                  {matrixColors.map((bgHex, cIdx) => (
                    <th key={`col-${bgHex}-${cIdx}`} className="p-2 text-center min-w-24">
                      <div className="inline-flex flex-col items-center gap-1">
                        <span
                          className="w-7 h-4 rounded border border-[var(--border)]"
                          style={{ backgroundColor: bgHex }}
                        />
                        <span className="font-mono text-[11px] text-[var(--text)]">{bgHex}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row, rIdx) => {
                  const fgHex = matrixColors[rIdx];
                  return (
                    <tr key={`row-${fgHex}-${rIdx}`} className="border-t border-[var(--border)]">
                      <th className="p-2 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span
                            className="w-4 h-4 rounded border border-[var(--border)]"
                            style={{ backgroundColor: fgHex }}
                          />
                          <span className="font-mono text-[11px] text-[var(--text)]">{fgHex}</span>
                        </div>
                      </th>
                      {row.map((cell, cIdx) => {
                        const isSelf = rIdx === cIdx;
                        if (isSelf) {
                          return (
                            <td key={`cell-${rIdx}-${cIdx}`} className="p-1.5 text-center">
                              <div className="h-16 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-center justify-center font-mono text-[11px] text-[var(--text-secondary)]">
                                —
                              </div>
                            </td>
                          );
                        }
                        const badgeColor = cell.wcagRating.aaaNormal
                          ? 'var(--success)'
                          : cell.wcagRating.aaNormal
                            ? '#22C55E'
                            : cell.wcagRating.aaLarge
                              ? 'var(--warning)'
                              : 'var(--danger)';

                        return (
                          <td key={`cell-${rIdx}-${cIdx}`} className="p-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setForeground(cell.fg);
                                setBackground(cell.bg);
                                setViewMode('single');
                              }}
                              className="w-full h-16 rounded-xl border border-[var(--border)] hover:border-[var(--accent)] p-2 flex flex-col items-center justify-center gap-0.5 transition-transform hover:scale-[1.03] cursor-pointer"
                              style={{ backgroundColor: cell.bg, color: cell.fg }}
                              title={`${cell.fg} on ${cell.bg}: WCAG ${cell.wcagRatio}:1 (${cell.wcagRating.label}), APCA Lc ${cell.apca.absLc}`}
                            >
                              <span className="font-mono text-xs font-bold leading-none">
                                Aa · {cell.wcagRatio}:1
                              </span>
                              <span className="font-mono text-[10px] opacity-90">
                                Lc {cell.apca.absLc}
                              </span>
                              <span
                                className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/65"
                                style={{ color: badgeColor }}
                              >
                                {cell.wcagRating.label}
                              </span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center justify-between flex-wrap gap-2">
            <span>
              Tip: Aim for WCAG AA (≥4.5:1) or APCA Lc ≥ 60 for UI text and Lc ≥ 75 for long-form body copy.
            </span>
            <span className="font-mono">
              Pairs passing AA: {matrix.flat().filter((c) => c.fg !== c.bg && c.wcagRating.aaNormal).length} /{' '}
              {Math.max(0, matrixColors.length * (matrixColors.length - 1))}
            </span>
          </div>
        </section>
      )}
    </div>
  );
};
