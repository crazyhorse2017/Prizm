import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';
import { normalizeHex } from '../utils/colorMath.ts';
import { GRADE_PURPOSES, GRADE_ROLES, gradePaletteFull, guessGradeRoles } from '../utils/paletteGrader.ts';
import type { ComplexityLabel, GradeFix, GradePurpose, GradeRole } from '../utils/paletteGrader.ts';

/*
 * /design/palette-grader: the full Palette Grader. Same engine and total as Palette Maker's grade
 * (utils/paletteGrader.ts), with all ten categories, the purpose and editable roles.
 */

const COMPLEXITY_COLOR: Record<ComplexityLabel, string> = {
  Focused: 'var(--color-spectrum-5)',
  Structured: 'var(--color-spectrum-4)',
  'High variety': 'var(--color-spectrum-2)',
  Overloaded: 'var(--color-spectrum-1)',
};

function Swatch({ hex, size = 'w-8 h-8' }: { hex: string; size?: string }) {
  return <span aria-hidden="true" className={`${size} shrink-0 border border-black/15`} style={{ backgroundColor: hex }} />;
}

export function PaletteGraderPage() {
  const { activePalette, setActivePalette, openColorPicker, navigate, showToast } = usePrizm();
  const colors = useMemo(() => activePalette.map((c) => normalizeHex(c)).filter(Boolean) as string[], [activePalette]);
  const [purpose, setPurpose] = useState<GradePurpose>('general');
  // Null while the roles are guessed; a person's edits only hold while the palette keeps its size.
  const [editedRoles, setEditedRoles] = useState<GradeRole[] | null>(null);
  const roles = editedRoles && editedRoles.length === colors.length ? editedRoles : guessGradeRoles(colors, purpose);
  const rolesEdited = Boolean(editedRoles && editedRoles.length === colors.length);
  const grade = useMemo(() => gradePaletteFull(colors, { purpose, roles }), [colors, purpose, roles]);
  const purposeLabel = GRADE_PURPOSES.find((p) => p.id === purpose)?.label ?? 'General';

  const setRole = (idx: number, role: GradeRole) => setEditedRoles(roles.map((r, i) => (i === idx ? role : r)));

  const changeColor = (idx: number, hex: string) => {
    const next = normalizeHex(hex);
    if (next) setActivePalette(colors.map((c, i) => (i === idx ? next : c)));
  };

  const applyFix = (fix: GradeFix) => {
    if (fix.from) {
      setActivePalette(colors.map((c) => (c === fix.from ? fix.to : c)));
      showToast(`Changed ${fix.from} to ${fix.to}`);
    } else {
      setActivePalette([...colors, fix.to]);
      if (rolesEdited) setEditedRoles([...roles, fix.role]);
      showToast(`Added ${fix.to}`);
    }
  };

  const goMaker = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate('palette-maker');
    window.scrollTo({ top: 0 });
  };

  const roleOptions = (current: GradeRole) =>
    GRADE_ROLES.filter((r) => !r.uiOnly || purpose === 'ui' || r.id === current).map((r) => ({ value: r.id, label: r.label }));

  return (
    <div className="space-y-10 pb-12">
      <header>
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">Palette Grader</h1>
        <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">
          Grade your palette for the job you have in mind, with every measurement shown.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <section aria-labelledby="grader-setup" className="lg:col-span-5 space-y-8 min-w-0">
          <h2 id="grader-setup" className="sr-only">Purpose and roles</h2>

          <fieldset>
            <legend className="text-sm font-semibold text-[var(--text)] mb-2">What it's for</legend>
            <div role="radiogroup" aria-label="What the palette is for" className="grid grid-cols-2 border-t border-l border-[var(--border)]">
              {GRADE_PURPOSES.map((p) => {
                const on = p.id === purpose;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPurpose(p.id)}
                    className={`min-h-11 px-3 py-2 text-sm text-left border-r border-b border-[var(--border)] cursor-pointer prizm-ui-noselect focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent)] ${
                      on ? 'bg-[var(--text)] text-[var(--background)] font-semibold' : 'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--panel)]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <div className="flex items-baseline justify-between gap-4 mb-2">
              <h3 className="text-sm font-semibold text-[var(--text)]">Colors and roles</h3>
              {rolesEdited ? (
                <button
                  type="button"
                  onClick={() => setEditedRoles(null)}
                  className="text-sm text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text)] cursor-pointer"
                >
                  Guess the roles again
                </button>
              ) : (
                <span className="text-sm text-[var(--text-secondary)]">Roles guessed</span>
              )}
            </div>
            {colors.length < 2 ? (
              <p className="text-base text-[var(--text-secondary)] border-t border-[var(--border)] pt-3">
                Add at least two colors in{' '}
                <a href={STUDIO_PAGE_TO_PATH['palette-maker']} onClick={goMaker} className="text-[var(--text)] underline underline-offset-4">
                  Palette Maker
                </a>{' '}
                to grade them.
              </p>
            ) : (
              <ul className="border-t border-[var(--border)]">
                {colors.map((hex, i) => (
                  <li key={`${hex}-${i}`} className="flex items-center gap-3 py-2 border-b border-[var(--border)]">
                    <button
                      type="button"
                      onClick={() => openColorPicker(hex, (next: string) => changeColor(i, next))}
                      className="flex items-center gap-3 min-h-11 cursor-pointer group"
                      aria-label={`Change ${hex}`}
                    >
                      <Swatch hex={hex} size="w-10 h-10" />
                      <span className="font-mono text-sm text-[var(--text)] group-hover:underline underline-offset-4">{hex}</span>
                    </button>
                    <CustomSelect
                      className="ml-auto w-40"
                      value={roles[i]}
                      options={roleOptions(roles[i])}
                      onChange={(v) => setRole(i, v as GradeRole)}
                      ariaLabel={`Role for ${hex}`}
                    />
                  </li>
                ))}
              </ul>
            )}
            <p className="text-sm text-[var(--text-secondary)] mt-3">
              Add, remove or reorder colors in{' '}
              <a href={STUDIO_PAGE_TO_PATH['palette-maker']} onClick={goMaker} className="text-[var(--text)] underline underline-offset-4">
                Palette Maker
              </a>
              .
            </p>
          </div>
        </section>

        <section aria-labelledby="grader-result" className="lg:col-span-7 space-y-8 min-w-0" aria-live="polite">
          <div className="border-b border-[var(--border)] pb-5">
            <h2 id="grader-result" className="sr-only">Grade</h2>
            <p className="flex items-baseline gap-3">
              <span className="font-[family-name:var(--font-display)] text-7xl font-bold leading-none text-[var(--text)]">{grade.letter}</span>
              <span className="font-mono text-lg text-[var(--text-secondary)]">{grade.score} / 100</span>
            </p>
            <p className="text-lg text-[var(--text)] mt-3 max-w-xl">{grade.verdict}</p>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              Graded as a {purposeLabel.toLowerCase()} palette with {rolesEdited ? 'your roles' : 'guessed roles'}.
            </p>
            {grade.caps.length > 0 ? (
              <ul className="mt-2 text-sm text-[var(--text-secondary)] space-y-1">
                {grade.caps.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : null}
          </div>

          {grade.wcagFailures.length > 0 ? (
            <div role="alert" className="border-l-4 border-[var(--color-mark)] bg-[var(--surface)] px-4 py-3">
              <h3 className="text-base font-semibold text-[var(--text)]">Fails WCAG AA</h3>
              <ul className="mt-1 space-y-1 text-sm text-[var(--text)]">
                {grade.wcagFailures.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {grade.fixes.length > 0 ? (
            <div>
              <h3 className="text-xl font-semibold text-[var(--text)] mb-3">Biggest fixes</h3>
              <ol className="border-t border-[var(--border)]">
                {grade.fixes.map((fix) => (
                  <li key={`${fix.from}-${fix.to}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 border-b border-[var(--border)]">
                    <span className="flex items-center gap-2">
                      {fix.from ? (
                        <>
                          <Swatch hex={fix.from} />
                          <span aria-hidden="true" className="text-[var(--text-secondary)]">→</span>
                        </>
                      ) : null}
                      <Swatch hex={fix.to} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-[var(--text)]">
                        {fix.from ? (
                          <>
                            Change <span className="font-mono">{fix.from}</span> to <span className="font-mono">{fix.to}</span>
                          </>
                        ) : (
                          <>
                            Add <span className="font-mono">{fix.to}</span>
                          </>
                        )}
                      </span>
                      <span className="block text-sm text-[var(--text-secondary)]">{fix.reason}</span>
                    </span>
                    <span className="font-mono text-sm text-[var(--text)]">+{fix.gain}</span>
                    <button
                      type="button"
                      onClick={() => applyFix(fix)}
                      className="min-h-10 px-4 text-sm font-semibold border border-[var(--text)] text-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--background)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      Apply
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          <div>
            <h3 className="text-xl font-semibold text-[var(--text)] mb-3">Every category</h3>
            <ul className="border-t border-[var(--border)]">
              {grade.categories.map((c, idx) => {
                const share = c.possible ? c.earned / c.possible : 0;
                return (
                  <li key={c.id} className="border-b border-[var(--border)]">
                    <details className="group">
                      <summary className="list-none cursor-pointer py-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 items-baseline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
                        <span className="text-sm text-[var(--text)]">
                          <span className="font-mono text-[var(--text-secondary)] mr-2">{idx + 1}</span>
                          {c.name}
                          {c.id === 'complexity' ? (
                            <span className="ml-3 inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                              <span aria-hidden="true" className="w-2.5 h-2.5" style={{ backgroundColor: COMPLEXITY_COLOR[grade.complexityLabel] }} />
                              {grade.complexityLabel}
                            </span>
                          ) : null}
                        </span>
                        <span className="font-mono text-sm text-[var(--text)]">
                          {c.earned} / {c.possible}
                        </span>
                        <span className="col-span-2 block h-1.5 bg-[var(--panel)]" aria-hidden="true">
                          <span className="block h-full bg-[var(--color-field)]" style={{ width: `${Math.round(share * 100)}%` }} />
                        </span>
                      </summary>
                      {c.notes.length > 0 ? (
                        <ul className="pb-3 space-y-1 text-sm text-[var(--text-secondary)]">
                          {c.notes.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      ) : null}
                    </details>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

