import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  Copy,
  Plus,
  Send,
  Share2,
  Shuffle,
  Sliders,
  Trash2,
  Undo2,
} from 'lucide-react';
import { PALETTE_PRESETS, matchingPresetId } from '../data/palettePresets.ts';
import type { PalettePreset } from '../data/palettePresets.ts';
import { HIDDEN_STUDIO_PAGES, STUDIO_PAGE_TO_PATH, usePrizm } from '../context/PrizmContext.tsx';
import {
  PALETTE_MAX_COLORS,
  PALETTE_MIN_COLORS,
  assignPaletteRoles,
  generateQuickCreatePalette,
  gradePalette,
  hexToRgb,
  hslToRgb,
  recommendedTextColor,
  rgbToHex,
  rgbToHsl,
} from '../utils/colorMath.ts';
import { apiClient } from '../utils/apiClient.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { PaletteExportModal } from '../components/export/PaletteExportModal.tsx';
import type { HarmonyType } from '../types/prizm.ts';
import { PageLink } from '../components/ui/PageLink.tsx';

export function PaletteMakerPage() {
  const {
    activePalette,
    setActivePalette,
    paletteColorNames,
    setPaletteColorNames,
    activeColor,
    openColorPicker,
    savePaletteToAccount,
    requireAuth,
    openDmShare,
    navigate,
    showToast,
  } = usePrizm();

  const [paletteName, setPaletteName] = useState('Studio Palette');
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [shareCaption, setShareCaption] = useState('');
  const [sharing, setSharing] = useState(false);

  const roles = useMemo(() => assignPaletteRoles(activePalette), [activePalette]);
  const grade = useMemo(() => gradePalette(activePalette), [activePalette]);

  // Custom swatch names travel with their swatch; an empty name shows the default "Color N".
  const nameAt = (idx: number) => paletteColorNames[idx] || '';
  const namesFor = (length: number) => Array.from({ length }, (_, i) => nameAt(i));

  const updateSwatch = (idx: number, hex: string) => {
    setActivePalette(activePalette.map((c, i) => (i === idx ? hex : c)));
  };

  const renameSwatch = (idx: number, name: string) => {
    const next = namesFor(activePalette.length);
    next[idx] = name;
    setPaletteColorNames(next);
  };

  const moveSwatch = (idx: number, dir: number) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= activePalette.length) return;
    const copy = [...activePalette];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    const names = namesFor(activePalette.length);
    [names[idx], names[nextIdx]] = [names[nextIdx], names[idx]];
    setActivePalette(copy);
    setPaletteColorNames(names);
  };

  const addSwatch = () => {
    if (activePalette.length >= PALETTE_MAX_COLORS) {
      showToast(`Palettes hold up to ${PALETTE_MAX_COLORS} colors.`);
      return;
    }
    setActivePalette([...activePalette, activeColor || '#E0AF68']);
    setPaletteColorNames([...namesFor(activePalette.length), '']);
  };

  const removeSwatch = (idx: number) => {
    if (activePalette.length <= PALETTE_MIN_COLORS) {
      showToast(`Keep at least ${PALETTE_MIN_COLORS} swatches in a palette.`);
      return;
    }
    setActivePalette(activePalette.filter((_, i) => i !== idx));
    setPaletteColorNames(namesFor(activePalette.length).filter((_, i) => i !== idx));
  };

  // Presets replace the palette (colors, names and title); the previous one can be restored once.
  const [undoPalette, setUndoPalette] = useState<{ colors: string[]; names: string[]; title: string } | null>(null);
  const activePresetId = useMemo(() => matchingPresetId(activePalette), [activePalette]);

  const applyPreset = (preset: PalettePreset) => {
    if (activePresetId === preset.id) return;
    setUndoPalette({ colors: [...activePalette], names: namesFor(activePalette.length), title: paletteName });
    setActivePalette([...preset.colors]);
    setPaletteColorNames([...preset.colorNames]);
    setPaletteName(preset.name);
    showToast(`Loaded the ${preset.name} preset`);
  };

  const undoPreset = () => {
    if (!undoPalette) return;
    setActivePalette(undoPalette.colors);
    setPaletteColorNames(undoPalette.names);
    setPaletteName(undoPalette.title);
    setUndoPalette(null);
  };

  const randomizePalette = () => {
    const baseHue = Math.floor(Math.random() * 360);
    const baseHex = rgbToHex(hslToRgb({ h: baseHue, s: 68, l: 55 }));
    const modes: HarmonyType[] = ['analogous', 'complementary', 'triadic', 'split-complementary', 'tetradic'];
    const picked = modes[Math.floor(Math.random() * modes.length)];
    const generated = generateQuickCreatePalette(baseHex, picked);
    // Keep the user's current palette size: harmony generators return up to 5 colors, so extra
    // slots get lighter/darker variations of the generated colors.
    const target = Math.min(PALETTE_MAX_COLORS, Math.max(PALETTE_MIN_COLORS, activePalette.length));
    const sized = generated.slice(0, target);
    for (let i = sized.length; i < target && generated.length > 0; i++) {
      const base = rgbToHsl(hexToRgb(generated[i % generated.length]));
      const round = Math.floor(i / generated.length);
      const shift = (round % 2 === 1 ? 1 : -1) * (14 + 6 * Math.floor((round - 1) / 2));
      sized.push(rgbToHex(hslToRgb({ ...base, l: Math.min(92, Math.max(8, base.l + shift)) })));
    }
    setActivePalette(sized);
    showToast(`Generated ${picked} palette`);
  };

  const handlePublishToFeed = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!requireAuth('Sign in to publish your palette to the Community Feed.')) return;
    setSharing(true);
    try {
      const res = await apiClient.createPost({
        kind: 'palette',
        title: paletteName.trim() || 'Studio Palette',
        caption: shareCaption.trim(),
        colors: activePalette,
        tags: ['palette', 'prizm'],
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not publish palette.', 'error');
        return;
      }
      showToast('Published palette to Community Feed', 'success');
      setShareOpen(false);
      setShareCaption('');
      navigate('feed');
    } finally {
      setSharing(false);
    }
  };

  const quietBtn =
    'inline-flex items-center gap-1.5 h-10 px-3 text-sm font-medium text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer';
  const toolBtn =
    'w-10 h-10 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer';

  return (
    <div className="prizm-page-enter pb-12 space-y-10">
      <PaletteExportModal
        open={exportOpen}
        colors={activePalette}
        name={paletteName}
        onClose={() => setExportOpen(false)}
        onDone={(m) => showToast(m, 'success')}
      />
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="space-y-2">
          <h1 className="text-[var(--text-section)] font-bold text-[var(--text)]">Palette Maker</h1>
          <p className="text-base text-[var(--text-secondary)] max-w-2xl">
            Build a palette of {PALETTE_MIN_COLORS} to {PALETTE_MAX_COLORS} colors, name each one, and see how readable it is.
          </p>
        </div>
        <button
          type="button"
          onClick={() => savePaletteToAccount(activePalette, paletteName)}
          className="inline-flex items-center gap-2 h-11 px-5 text-sm font-medium cursor-pointer bg-[var(--text)] text-[var(--background)] hover:opacity-90"
        >
          <Bookmark size={16} /> Save palette
        </button>
      </header>

      {/* Title, count and the quieter actions */}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-[var(--border)] pb-4">
        <label className="flex-1 min-w-[16rem]">
          <span className="block text-sm font-medium text-[var(--text-secondary)] mb-1">Palette name</span>
          <input
            type="text"
            value={paletteName}
            onChange={(e) => setPaletteName(e.target.value)}
            maxLength={60}
            className="w-full h-11 px-0 bg-transparent border-0 border-b border-[var(--text-secondary)] text-xl font-[family-name:var(--font-display)] font-bold text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={addSwatch}
            disabled={activePalette.length >= PALETTE_MAX_COLORS}
            title={
              activePalette.length >= PALETTE_MAX_COLORS
                ? `Palettes hold up to ${PALETTE_MAX_COLORS} colors`
                : 'Add a swatch (uses your active color)'
            }
            className={`${quietBtn} disabled:opacity-45 disabled:cursor-not-allowed`}
          >
            <Plus size={16} /> Add color ({activePalette.length}/{PALETTE_MAX_COLORS})
          </button>
          <button type="button" onClick={randomizePalette} className={quietBtn}>
            <Shuffle size={16} /> Shuffle
          </button>
          <button type="button" onClick={() => setExportOpen(true)} className={quietBtn}>
            <Download size={16} /> Export
          </button>
          {!HIDDEN_STUDIO_PAGES.has('feed') ? (
            <button
              type="button"
              onClick={() => {
                if (!requireAuth('Sign in to share palettes with the Prizm community.')) return;
                setShareOpen((o) => !o);
              }}
              aria-expanded={shareOpen}
              className={quietBtn}
            >
              <Share2 size={16} /> Share to feed
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to send palettes in Direct Messages.')) return;
              openDmShare({
                type: 'palette',
                name: paletteName || 'Studio Palette',
                colors: [...activePalette],
              });
            }}
            className={quietBtn}
          >
            <Send size={16} /> Send in DM
          </button>
        </div>
      </div>

      {shareOpen && (
        <form onSubmit={handlePublishToFeed} className="flex flex-col sm:flex-row gap-3 bg-[var(--panel)] p-4">
          <label className="flex-1">
            <span className="sr-only">Note for your post</span>
            <input
              type="text"
              value={shareCaption}
              onChange={(e) => setShareCaption(e.target.value)}
              placeholder="A short note: where you'd use this palette"
              className="w-full h-11 px-3 bg-[var(--surface)] border border-[var(--border)] text-base text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            />
          </label>
          <button
            type="submit"
            disabled={sharing}
            className="h-11 px-5 text-sm font-medium cursor-pointer bg-[var(--text)] text-[var(--background)] disabled:opacity-55 disabled:cursor-not-allowed"
          >
            {sharing ? 'Publishing…' : 'Publish post'}
          </button>
        </form>
      )}

      {/* The palette: one strip, each color a column */}
      <section aria-label="Your palette">
        <div className="flex flex-col sm:flex-row min-h-[18rem] outline outline-1 -outline-offset-1 outline-[var(--border)]">
          {activePalette.map((hex, idx) => (
            <div key={`${idx}_${hex}`} className="relative flex-1 min-w-0 min-h-[9rem]" style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}>
              {/* Whole swatch opens the color picker; the name field sits above it. */}
              <button
                type="button"
                onClick={() => openColorPicker(hex, (chosen) => updateSwatch(idx, chosen))}
                className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current"
                aria-label={`Edit ${nameAt(idx).trim() || `Color ${idx + 1}`} (${hex})`}
                title="Click to edit this color"
              />
              <input
                type="text"
                value={nameAt(idx)}
                onChange={(e) => renameSwatch(idx, e.target.value)}
                placeholder={`Color ${idx + 1}`}
                maxLength={32}
                spellCheck={false}
                autoComplete="off"
                aria-label={`Name for color ${idx + 1}`}
                title="Name this color (e.g. Primary, Background)"
                className="absolute left-3 right-3 top-3 z-10 px-1 py-0.5 -mx-1 bg-transparent text-sm font-medium text-current placeholder:text-current placeholder:opacity-100 border border-transparent hover:border-current/30 focus-visible:outline-2 focus-visible:outline-current truncate"
              />
              <span className="absolute left-3 bottom-3 font-mono text-base font-bold pointer-events-none">{hex}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row">
          {activePalette.map((hex, idx) => (
            <div key={`${idx}_${hex}_tools`} className="flex-1 min-w-0 flex items-center justify-between gap-1 py-1.5">
              <div className="flex items-center">
                <button type="button" disabled={idx === 0} onClick={() => moveSwatch(idx, -1)} aria-label="Move color left" className={toolBtn}>
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={idx === activePalette.length - 1}
                  onClick={() => moveSwatch(idx, 1)}
                  aria-label="Move color right"
                  className={toolBtn}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(hex);
                    showToast(`Copied ${hex}`);
                  }}
                  aria-label={`Copy ${hex}`}
                  className={toolBtn}
                >
                  <Copy size={16} />
                </button>
                {activePalette.length > PALETTE_MIN_COLORS && (
                  <button type="button" onClick={() => removeSwatch(idx)} aria-label="Remove color" className={`${toolBtn} hover:text-[var(--danger)]`}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Presets */}
      <section aria-labelledby="palette-presets-title" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="palette-presets-title" className="text-xl font-bold text-[var(--text)]">
            Start from a preset
          </h2>
          {undoPalette ? (
            <button type="button" onClick={undoPreset} className={quietBtn}>
              <Undo2 size={16} /> Undo
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {PALETTE_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={active}
                title={`Best for: ${preset.bestFor}`}
                className="group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)] prizm-ui-noselect"
              >
                <span className={`flex h-12 outline outline-1 -outline-offset-1 ${active ? 'outline-[var(--text)] outline-2' : 'outline-[var(--border)]'}`}>
                  {preset.colors.map((c) => (
                    <span key={c} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </span>
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-base font-bold text-[var(--text)] truncate group-hover:text-[var(--color-mark)]">{preset.name}</span>
                  {active ? (
                    <span className="inline-flex items-center gap-1 text-sm text-[var(--text-secondary)]">
                      <Check size={14} /> In use
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-sm text-[var(--text-secondary)] leading-snug line-clamp-2">{preset.vibe}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Palette Grader */}
        <section aria-labelledby="palette-grade-title" className="lg:col-span-5 space-y-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-[var(--border)] pb-3">
            <h2 id="palette-grade-title" className="text-xl font-bold text-[var(--text)]">
              Palette grader
            </h2>
            <p className="flex items-baseline gap-2">
              <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[var(--text)]">{grade.grade}</span>
              <span className="text-sm font-mono text-[var(--text-secondary)]">{grade.score}/100</span>
            </p>
          </div>

          <p className="text-base text-[var(--text)] leading-relaxed">{grade.summary}</p>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3">
            {grade.groups.map((g) => (
              <div key={g.name}>
                <dt className="text-sm text-[var(--text-secondary)]">{g.name}</dt>
                <dd className="mt-1 font-mono text-base text-[var(--text)]">
                  {g.earned} / {g.possible}
                </dd>
                <dd aria-hidden="true" className="mt-1 h-1.5 bg-[var(--panel)]">
                  <span className="block h-full bg-[var(--color-field)]" style={{ width: `${Math.round((g.earned / g.possible) * 100)}%` }} />
                </dd>
              </div>
            ))}
          </dl>

          <a
            href={STUDIO_PAGE_TO_PATH['palette-grader']}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigate('palette-grader');
              window.scrollTo({ top: 0 });
            }}
            className="inline-block text-sm font-semibold text-[var(--text)] underline underline-offset-4"
          >
            Full grade in Design Studio
          </a>

          {grade.advice.length > 0 ? (
            <ul className="text-base text-[var(--text)]">
              {grade.advice.map((tip, i) => (
                <li key={i} className="py-3 border-t border-[var(--border)] leading-relaxed">
                  {tip}
                </li>
              ))}
            </ul>
          ) : null}

          <details className="group border-t border-[var(--border)] pt-3 text-sm text-[var(--text-secondary)]">
            <summary className="cursor-pointer font-medium text-[var(--text)] list-none flex items-center justify-between">
              How the grade works
              <span aria-hidden="true" className="text-[var(--text-secondary)] group-open:rotate-45 transition-transform motion-reduce:transition-none">
                +
              </span>
            </summary>
            <ul className="mt-3 space-y-2 leading-relaxed">
              <li>
                <strong className="font-medium text-[var(--text)]">Contrast, 26 points:</strong> text on the background,
                text on the surface and labels on the primary (WCAG 4.5:1), plus 3:1 for controls and icons.
              </li>
              <li>
                <strong className="font-medium text-[var(--text)]">Distinction, 20 points:</strong> no two colors look
                almost identical, including with red-green or blue-yellow color blindness.
              </li>
              <li>
                <strong className="font-medium text-[var(--text)]">Structure, 26 points:</strong> a comfortable number of
                colors, a full range from dark to light, and even steps between shades of one color.
              </li>
              <li>
                <strong className="font-medium text-[var(--text)]">Fit, 28 points:</strong> a color for each job, hues
                that belong together, and text that still reads on a light or dark version.
              </li>
            </ul>
            <p className="mt-3 leading-relaxed">
              Prizm guesses each color&rsquo;s job and grades it as a general palette. The Palette Grader in Design
              Studio shows all ten categories and lets you set the purpose and the roles; the total is the same.
            </p>
          </details>
        </section>

        {/* Design Visualizer: the palette on a small sample page */}
        <section aria-labelledby="palette-visual-title" className="lg:col-span-7 space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-[var(--border)] pb-3">
            <h2 id="palette-visual-title" className="text-xl font-bold text-[var(--text)]">
              On a page
            </h2>
            <PageLink
              page="design-preview"
              className="text-sm font-medium text-[var(--text)] underline underline-offset-4 decoration-1 hover:text-[var(--color-mark)] cursor-pointer"
            >
              Open Design Preview
            </PageLink>
          </div>

          <div className="p-6 space-y-5 outline outline-1 -outline-offset-1 outline-[var(--border)]" style={{ backgroundColor: roles.background, color: roles.text }}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">Example studio</span>
              <span className="flex items-center gap-3 text-sm">
                <span className="opacity-75">Docs</span>
                <span
                  className="px-3 py-1 font-medium"
                  style={{
                    backgroundColor: roles.primary,
                    color: recommendedTextColor(roles.primary),
                  }}
                >
                  Sign up
                </span>
              </span>
            </div>

            <div className="p-5 space-y-3" style={{ backgroundColor: roles.surface }}>
              <span
                className="inline-block px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: roles.accent,
                  color: recommendedTextColor(roles.accent),
                }}
              >
                Accent tag
              </span>
              <div className="text-xl font-bold leading-snug" style={{ color: roles.text }}>
                Your palette on a page
              </div>
              <p className="text-sm opacity-85" style={{ color: roles.text }}>
                The background, this panel, the text and the buttons each take one of your colors.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span
                  className="px-4 py-2 text-sm font-medium"
                  style={{
                    backgroundColor: roles.primary,
                    color: recommendedTextColor(roles.primary),
                  }}
                >
                  Main button
                </span>
                <span className="px-4 py-2 text-sm font-medium border" style={{ borderColor: roles.accent, color: roles.text }}>
                  Second button
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}