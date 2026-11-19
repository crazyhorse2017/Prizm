import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Code2,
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
import { usePrizm } from '../context/PrizmContext.tsx';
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
import type { HarmonyType } from '../types/prizm.ts';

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

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Palette Maker</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Arrange {PALETTE_MIN_COLORS}–{PALETTE_MAX_COLORS} swatches, name them, evaluate real-time accessibility grades, and preview semantic UI hierarchy.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={randomizePalette}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <Shuffle size={14} /> Shuffle
          </button>
          <button
            type="button"
            onClick={() => navigate('css-generator')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <Code2 size={14} /> Export CSS
          </button>
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in to share palettes with the Prizm community.')) return;
              setShareOpen((o) => !o);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Share2 size={14} /> Share to Feed
          </button>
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Send size={14} /> Send in DM
          </button>
          <button
            type="button"
            onClick={() => savePaletteToAccount(activePalette, paletteName)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Bookmark size={14} /> Save Palette
          </button>
        </div>
      </div>

      {/* Presets */}
      <section aria-labelledby="palette-presets-title" className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 prizm-ui-noselect">
          <h2 id="palette-presets-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Presets
          </h2>
          {undoPalette ? (
            <button
              type="button"
              onClick={undoPreset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
            >
              <Undo2 size={12} /> Undo
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {PALETTE_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={active}
                title={`Best for: ${preset.bestFor}`}
                className={`group text-left rounded-2xl border bg-[var(--surface)] p-3 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect ${
                  active ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--border)] hover:border-[var(--accent)]/60'
                }`}
              >
                <div className="flex h-9 rounded-lg overflow-hidden border border-[var(--border)]">
                  {preset.colors.map((c) => (
                    <span key={c} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text)] truncate">{preset.name}</span>
                  {active ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--accent)]">
                      <Check size={11} /> In use
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] leading-snug line-clamp-2">{preset.vibe}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Palette Name & Optional Share Form */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] shrink-0">
          <Sliders size={14} className="text-[var(--accent)]" /> Palette Title
        </div>
        <input
          type="text"
          value={paletteName}
          onChange={(e) => setPaletteName(e.target.value)}
          maxLength={60}
          className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="button"
          onClick={addSwatch}
          disabled={activePalette.length >= PALETTE_MAX_COLORS}
          title={
            activePalette.length >= PALETTE_MAX_COLORS
              ? `Palettes hold up to ${PALETTE_MAX_COLORS} colors`
              : 'Add a swatch (uses your active color)'
          }
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:border-[var(--border)]"
        >
          <Plus size={14} /> Add Swatch ({activePalette.length}/{PALETTE_MAX_COLORS})
        </button>
      </div>

      {shareOpen && (
        <form
          onSubmit={handlePublishToFeed}
          className="rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={shareCaption}
            onChange={(e) => setShareCaption(e.target.value)}
            placeholder="Write a short note about this palette's vibe or usage..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sharing}
            className="px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            {sharing ? 'Publishing...' : 'Publish Post'}
          </button>
        </form>
      )}

      {/* Editable Swatches Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {activePalette.map((hex, idx) => (
          <div
            key={`${idx}_${hex}`}
            className="rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] flex flex-col"
          >
            <div
              className="relative h-32"
              style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
            >
              {/* Whole swatch opens the color picker; the name field sits above it. */}
              <button
                type="button"
                onClick={() => openColorPicker(hex, (chosen) => updateSwatch(idx, chosen))}
                className="absolute inset-0 cursor-pointer"
                aria-label={`Edit ${nameAt(idx).trim() || `Color ${idx + 1}`} (${hex})`}
                title="Click to edit swatch"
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
                className="absolute left-3 right-3 top-3 z-10 px-1 py-0.5 -mx-1 rounded-md bg-transparent text-[10px] font-bold uppercase tracking-wider text-current opacity-80 placeholder:text-current placeholder:opacity-100 border border-transparent hover:border-current/30 focus:border-current/50 focus:opacity-100 focus:outline-none truncate"
              />
              <span className="absolute left-4 bottom-4 font-mono text-base font-bold pointer-events-none">
                {hex}
              </span>
            </div>

            <div className="p-2 flex items-center justify-between gap-1 bg-[var(--background)]">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSwatch(idx, -1)}
                  aria-label="Move swatch left"
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowLeft size={13} />
                </button>
                <button
                  type="button"
                  disabled={idx === activePalette.length - 1}
                  onClick={() => moveSwatch(idx, 1)}
                  aria-label="Move swatch right"
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowRight size={13} />
                </button>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(hex);
                    showToast(`Copied ${hex}`);
                  }}
                  aria-label="Copy swatch HEX"
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <Copy size={13} />
                </button>
                {activePalette.length > PALETTE_MIN_COLORS && (
                  <button
                    type="button"
                    onClick={() => removeSwatch(idx)}
                    aria-label="Remove swatch"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Split: Palette Grader + Design Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Palette Grader */}
        <section className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
              <CheckCircle2 size={17} className="text-[var(--accent)]" />
              Palette Grader
            </h2>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[var(--accent)]">{grade.grade}</span>
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                ({grade.score}/100)
              </span>
            </div>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{grade.summary}</p>
          <div className="rounded-xl bg-[var(--background)] border border-[var(--border)] px-3.5 py-3 space-y-1.5">
            <div className="text-[11px] font-bold text-[var(--text)]">How the grade works</div>
            <ul className="space-y-1 text-[11px] text-[var(--text-secondary)] leading-relaxed">
              <li>
                <span className="font-semibold text-[var(--text)]">Readability (40 pts):</span> how strong your best
                text pair is. Full points at 7:1 (WCAG AAA).
              </li>
              <li>
                <span className="font-semibold text-[var(--text)]">Coverage (30 pts):</span> how many colors have at
                least one color they&rsquo;re readable on.
              </li>
              <li>
                <span className="font-semibold text-[var(--text)]">Separation (15 pts):</span> no two colors look
                almost identical.
              </li>
              <li>
                <span className="font-semibold text-[var(--text)]">Colorblind safety (15 pts):</span> colors stay
                distinct with red-green or blue-yellow color blindness.
              </li>
            </ul>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed pt-0.5">
              It grades accessibility, not taste: a low grade means &ldquo;hard to read text on,&rdquo; not
              &ldquo;ugly.&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Peak Contrast</div>
              <div className="text-sm font-mono font-bold text-[var(--text)] mt-0.5">
                {grade.bestContrast}:1
              </div>
            </div>
            <div
              className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]"
              title="Colors that have at least one partner they can be read on at 4.5:1 (WCAG AA)"
            >
              <div className="text-[11px] text-[var(--text-secondary)]">Readable Colors</div>
              <div className="text-sm font-mono font-bold text-[var(--text)] mt-0.5">
                {grade.readableCount}/{grade.colorCount}
              </div>
            </div>
            <div
              className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]"
              title="How well colors stay apart under red-green and blue-yellow color blindness"
            >
              <div className="text-[11px] text-[var(--text-secondary)]">CVD Clarity</div>
              <div className="text-sm font-mono font-bold text-[var(--text)] mt-0.5">
                {grade.cvdDistinctScore}%
              </div>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-[var(--text)]">
            {grade.advice.map((tip, i) => (
              <li
                key={i}
                className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] leading-relaxed"
              >
                {tip}
              </li>
            ))}
          </ul>
        </section>

        {/* Design Visualizer (Live Mini-Webpage Preview) */}
        <section className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text)]">Design Visualizer</h2>
            <button
              type="button"
              onClick={() => navigate('design-preview')}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Open Full Design Preview &rarr;
            </button>
          </div>

          <div
            className="rounded-2xl border border-[var(--border)] p-5 space-y-4 transition-colors"
            style={{ backgroundColor: roles.background, color: roles.text }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: roles.primary }} />
                <span>Product Studio</span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="opacity-75">Docs</span>
                <span
                  className="px-2.5 py-1 rounded-full font-semibold"
                  style={{
                    backgroundColor: roles.primary,
                    color: recommendedTextColor(roles.primary),
                  }}
                >
                  Launch
                </span>
              </div>
            </div>

            <div
              className="rounded-xl p-4 space-y-2"
              style={{ backgroundColor: roles.surface }}
            >
              <span
                className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase"
                style={{
                  backgroundColor: roles.accent,
                  color: recommendedTextColor(roles.accent),
                }}
              >
                Live System Preview
              </span>
              <div className="text-lg font-bold leading-snug" style={{ color: roles.text }}>
                Balanced color architecture ready for production UI.
              </div>
              <p className="text-xs opacity-80" style={{ color: roles.text }}>
                Surfaces adapt dynamically to your current swatches using luminance polarity rules.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                  style={{
                    backgroundColor: roles.primary,
                    color: recommendedTextColor(roles.primary),
                  }}
                >
                  Primary CTA
                </span>
                <span
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border"
                  style={{
                    borderColor: roles.accent,
                    color: roles.text,
                  }}
                >
                  Secondary Action
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
