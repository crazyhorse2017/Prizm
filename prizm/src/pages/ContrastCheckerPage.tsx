import { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Contrast, Pipette, Wand2, XCircle } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  adjustContrastColor,
  contrastRatio,
  normalizeHex,
  recommendedTextColor,
} from '../utils/colorMath.ts';

export function ContrastCheckerPage() {
  const { activeColor, openColorPicker, showToast } = usePrizm();

  const [fg, setFg] = useState('#F8FAFC');
  const [bg, setBg] = useState(activeColor || '#181F2E');
  const [fgDraft, setFgDraft] = useState('#F8FAFC');
  const [bgDraft, setBgDraft] = useState(activeColor || '#181F2E');

  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);
  const pct = Math.min(100, Math.round(((ratio - 1) / 20) * 100));

  const updateFg = (hex: string) => {
    const norm = normalizeHex(hex);
    if (norm) {
      setFg(norm);
      setFgDraft(norm);
    }
  };

  const updateBg = (hex: string) => {
    const norm = normalizeHex(hex);
    if (norm) {
      setBg(norm);
      setBgDraft(norm);
    }
  };

  const swap = () => {
    setFg(bg);
    setFgDraft(bg);
    setBg(fg);
    setBgDraft(fg);
  };

  const fixContrast = (targetRatio: number) => {
    const fixed = adjustContrastColor(fg, bg, targetRatio);
    updateFg(fixed);
    showToast(`Adjusted foreground to ${fixed} (>= ${targetRatio}:1)`, 'success');
  };

  const checks = [
    { label: 'AA Normal Text', min: 4.5, pass: ratio >= 4.5 },
    { label: 'AAA Normal Text', min: 7.0, pass: ratio >= 7.0 },
    { label: 'AA Large / UI', min: 3.0, pass: ratio >= 3.0 },
    { label: 'AAA Large Text', min: 4.5, pass: ratio >= 4.5 },
  ];

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">WCAG Contrast Checker</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Verify foreground and background readability across 1:1–21:1 WCAG 2.1 benchmarks with one-click color repair.
          </p>
        </div>

        <button
          type="button"
          onClick={swap}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-semibold text-[var(--text)] cursor-pointer"
        >
          <ArrowLeftRight size={14} /> Swap Colors
        </button>
      </div>

      {/* Inputs + Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Foreground */}
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Foreground (Text)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openColorPicker(fg, updateFg)}
                  aria-label="Pick foreground color"
                  className="w-11 h-11 rounded-xl border border-[var(--border)] shrink-0 flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: fg, color: recommendedTextColor(fg) }}
                >
                  <Pipette size={14} />
                </button>
                <input
                  type="text"
                  value={fgDraft}
                  onChange={(e) => {
                    setFgDraft(e.target.value);
                    const norm = normalizeHex(e.target.value);
                    if (norm) setFg(norm);
                  }}
                  spellCheck={false}
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {/* Background */}
            <div>
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Background (Surface)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openColorPicker(bg, updateBg)}
                  aria-label="Pick background color"
                  className="w-11 h-11 rounded-xl border border-[var(--border)] shrink-0 flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: bg, color: recommendedTextColor(bg) }}
                >
                  <Pipette size={14} />
                </button>
                <input
                  type="text"
                  value={bgDraft}
                  onChange={(e) => {
                    setBgDraft(e.target.value);
                    const norm = normalizeHex(e.target.value);
                    if (norm) setBg(norm);
                  }}
                  spellCheck={false}
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 1:1 to 21:1 Gauge */}
          <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <Contrast size={14} className="text-[var(--accent)]" /> Contrast Ratio
              </span>
              <span className="text-3xl font-mono font-extrabold text-[var(--text)]">
                {ratio.toFixed(2)}:1
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-[var(--panel)] overflow-hidden">
              <div
                className="h-full transition-all duration-200 rounded-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor:
                    ratio >= 7 ? 'var(--success)' : ratio >= 4.5 ? 'var(--accent)' : 'var(--danger)',
                }}
              />
            </div>

            <div className="flex justify-between text-[10px] font-mono text-[var(--text-secondary)]">
              <span>1:1</span>
              <span>3:1 Large</span>
              <span>4.5:1 AA</span>
              <span>7:1 AAA</span>
              <span>21:1</span>
            </div>
          </div>

          {/* One-Click Fixers */}
          {ratio < 7.0 && (
            <div className="flex flex-wrap gap-2">
              {ratio < 4.5 && (
                <button
                  type="button"
                  onClick={() => fixContrast(4.5)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Wand2 size={13} /> Auto-Fix to AA (4.5:1)
                </button>
              )}
              <button
                type="button"
                onClick={() => fixContrast(7.0)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer"
              >
                <Wand2 size={13} /> Auto-Fix to AAA (7.0:1)
              </button>
            </div>
          )}
        </div>

        {/* Live Typography Specimens */}
        <div
          className="lg:col-span-6 rounded-3xl border border-[var(--border)] p-6 sm:p-8 flex flex-col justify-between transition-colors"
          style={{ backgroundColor: bg, color: fg }}
        >
          <div className="space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-widest opacity-80">
              Live Typography Specimen
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              Legibility shapes every interface decision.
            </h2>
            <p className="text-sm leading-relaxed opacity-95">
              Good visual contrast reduces eye fatigue in bright daylight and dimly lit workspaces alike. Regular body copy (14px–16px) requires at least 4.5:1 against its surface.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-current/20 flex flex-wrap items-center gap-3">
            <span className="px-4 py-2 rounded-xl border border-current text-xs font-bold">
              UI Component Border
            </span>
            <span className="text-lg font-bold">18pt Large Heading</span>
          </div>
        </div>
      </div>

      {/* 4 WCAG Verdict Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {checks.map((c) => (
          <div
            key={c.label}
            className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-semibold text-[var(--text)]">{c.label}</div>
              <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                Requires &ge; {c.min}:1
              </div>
            </div>
            {c.pass ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-500/15 text-[var(--success)] text-xs font-bold">
                <CheckCircle2 size={14} /> PASS
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500/15 text-[var(--danger)] text-xs font-bold">
                <XCircle size={14} /> FAIL
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
