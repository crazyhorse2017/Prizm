import { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Pipette, XCircle } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  adjustContrastColor,
  contrastRatio,
  normalizeHex,
  recommendedTextColor,
} from '../utils/colorMath.ts';

export function ContrastCheckerPage() {
  const { activeColor, openColorPicker } = usePrizm();

  // Color Pairing's "Check in Design Studio" sends its pair as ?fg=&bg=.
  const [start] = useState(() => {
    const q = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    return { fg: normalizeHex(q.get('fg')) || '#0F172A', bg: normalizeHex(q.get('bg')) || activeColor || '#181F2E' };
  });
  const [fg, setFg] = useState(start.fg);
  const [bg, setBg] = useState(start.bg);
  const [fgDraft, setFgDraft] = useState(start.fg);
  const [bgDraft, setBgDraft] = useState(start.bg);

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
    // The new text color shows in the field and the sample, so no toast (Hallmark 16).
    updateFg(fixed);
  };

  const checks = [
    { label: 'Body text', level: 'AA', min: 4.5, pass: ratio >= 4.5 },
    { label: 'Body text', level: 'AAA', min: 7.0, pass: ratio >= 7.0 },
    { label: 'Large text and UI parts', level: 'AA', min: 3.0, pass: ratio >= 3.0 },
    { label: 'Large text', level: 'AAA', min: 4.5, pass: ratio >= 4.5 },
  ];

  // Marks on the 1:1 to 21:1 scale, placed where each threshold sits.
  const marks = [
    { at: 3, label: '3:1' },
    { at: 4.5, label: '4.5:1' },
    { at: 7, label: '7:1' },
  ];
  const toPct = (r: number) => ((r - 1) / 20) * 100;

  const colorField = (
    id: string,
    label: string,
    value: string,
    draft: string,
    setDraft: (v: string) => void,
    commit: (v: string) => void,
    pickLabel: string
  ) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => openColorPicker(value, (hex: string) => commit(hex))}
          aria-label={pickLabel}
          className="w-11 h-11 border border-[var(--border)] shrink-0 flex items-center justify-center cursor-pointer"
          style={{ backgroundColor: value, color: recommendedTextColor(value) }}
        >
          <Pipette size={16} />
        </button>
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            const norm = normalizeHex(e.target.value);
            if (norm) commit(norm);
          }}
          spellCheck={false}
          autoComplete="off"
          className="w-full h-11 px-3 bg-[var(--surface)] border border-[var(--border)] font-mono text-base text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
        />
      </div>
    </div>
  );

  return (
    <div className="prizm-page-enter pb-12 max-w-6xl space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-[var(--text-section)] font-bold text-[var(--text)]">Contrast Checker</h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            Check text against its background with the WCAG 2.2 ratios, and fix a color that fails.
          </p>
        </div>
        <button
          type="button"
          onClick={swap}
          className="inline-flex items-center gap-2 h-10 px-4 border border-[var(--border)] bg-transparent hover:bg-[var(--panel)] text-sm font-medium text-[var(--text)] cursor-pointer"
        >
          <ArrowLeftRight size={16} /> Swap colors
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* The colors, the ratio and the fixes */}
        <section aria-label="Colors and ratio" className="lg:col-span-5 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
            {colorField('contrast-fg', 'Text color', fg, fgDraft, setFgDraft, updateFg, 'Pick text color')}
            {colorField('contrast-bg', 'Background', bg, bgDraft, setBgDraft, updateBg, 'Pick background color')}
          </div>

          <div aria-live="polite">
            <p className="text-sm font-medium text-[var(--text-secondary)]">Contrast ratio</p>
            <p className="mt-1 font-[family-name:var(--font-display)] font-bold text-[var(--text)] text-6xl sm:text-7xl leading-none tracking-tight tabular-nums">
              {ratio.toFixed(2)}:1
            </p>
            <div className="relative mt-5 h-2 bg-[var(--panel)]" aria-hidden="true">
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${pct}%`,
                  backgroundColor: ratio >= 4.5 ? 'var(--success)' : ratio >= 3 ? 'var(--warning)' : 'var(--danger)',
                }}
              />
              {marks.map((m) => (
                <span key={m.at} className="absolute -top-1 bottom-[-4px] w-px bg-[var(--text)]" style={{ left: `${toPct(m.at)}%` }} />
              ))}
            </div>
            <div className="relative mt-2 h-4 text-xs text-[var(--text-secondary)]" aria-hidden="true">
              {marks.map((m) => (
                <span key={m.at} className="absolute -translate-x-1/2" style={{ left: `${toPct(m.at)}%` }}>
                  {m.label}
                </span>
              ))}
            </div>
          </div>

          {ratio < 7.0 ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {ratio < 4.5 ? (
                <button
                  type="button"
                  onClick={() => fixContrast(4.5)}
                  className="h-11 px-5 text-sm font-medium cursor-pointer bg-[var(--text)] text-[var(--background)] hover:opacity-90"
                >
                  Fix to AA (4.5:1)
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => fixContrast(7.0)}
                className="h-11 text-sm font-medium text-[var(--text)] underline underline-offset-4 decoration-1 hover:text-[var(--color-mark)] cursor-pointer"
              >
                Fix to AAA (7:1)
              </button>
            </div>
          ) : null}
        </section>

        {/* The sample, in the two colors */}
        <section
          aria-label="Sample in your colors"
          className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-8 min-h-[360px] outline outline-1 -outline-offset-1 outline-[var(--border)]"
          style={{ backgroundColor: bg, color: fg }}
        >
          <div className="space-y-4">
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">A headline at 36px</h2>
            <p className="text-base leading-relaxed max-w-prose">
              Body text at 16px. WCAG asks for at least 4.5:1 here, or 7:1 to meet AAA. Thin, small or long
              passages are where low contrast hurts most.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span className="px-4 h-10 inline-flex items-center border border-current text-sm font-medium">Button outline</span>
            <span className="text-2xl font-bold">Large text, 24px</span>
          </div>
        </section>
      </div>

      {/* What the ratio passes */}
      <section aria-labelledby="contrast-results-title">
        <h2 id="contrast-results-title" className="text-xl font-bold text-[var(--text)] mb-3">
          What this pair passes
        </h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--text-secondary)]">
              <th scope="col" className="py-2 pr-4 font-medium">Use</th>
              <th scope="col" className="py-2 pr-4 font-medium">Level</th>
              <th scope="col" className="py-2 pr-4 font-medium">Needs</th>
              <th scope="col" className="py-2 font-medium">Result</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={`${c.label}-${c.level}`} className="border-t border-[var(--border)]">
                <th scope="row" className="py-3 pr-4 text-left font-medium text-[var(--text)]">
                  {c.label}
                </th>
                <td className="py-3 pr-4 text-[var(--text)]">{c.level}</td>
                <td className="py-3 pr-4 font-mono text-[var(--text-secondary)]">{c.min}:1</td>
                <td className="py-3">
                  {c.pass ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--success)]">
                      <CheckCircle2 size={16} /> Pass
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--danger)]">
                      <XCircle size={16} /> Fail
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}