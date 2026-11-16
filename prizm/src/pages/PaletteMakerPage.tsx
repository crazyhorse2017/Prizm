import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Code2,
  Copy,
  Plus,
  Send,
  Share2,
  Shuffle,
  Sliders,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import {
  assignPaletteRoles,
  generateQuickCreatePalette,
  gradePalette,
  hslToRgb,
  recommendedTextColor,
  rgbToHex,
} from '../utils/colorMath.ts';
import { apiClient } from '../utils/apiClient.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import type { HarmonyType } from '../types/prizm.ts';

export function PaletteMakerPage() {
  const {
    activePalette,
    setActivePalette,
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

  const updateSwatch = (idx: number, hex: string) => {
    setActivePalette(activePalette.map((c, i) => (i === idx ? hex : c)));
  };

  const moveSwatch = (idx: number, dir: number) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= activePalette.length) return;
    const copy = [...activePalette];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setActivePalette(copy);
  };

  const addSwatch = () => {
    if (activePalette.length >= 5) {
      showToast('Palettes hold up to 5 colors.');
      return;
    }
    setActivePalette([...activePalette, activeColor || '#E0AF68']);
  };

  const removeSwatch = (idx: number) => {
    if (activePalette.length <= 2) {
      showToast('Keep at least 2 swatches in a palette.');
      return;
    }
    setActivePalette(activePalette.filter((_, i) => i !== idx));
  };

  const randomizePalette = () => {
    const baseHue = Math.floor(Math.random() * 360);
    const baseHex = rgbToHex(hslToRgb({ h: baseHue, s: 68, l: 55 }));
    const modes: HarmonyType[] = ['analogous', 'complementary', 'triadic', 'split-complementary', 'tetradic'];
    const picked = modes[Math.floor(Math.random() * modes.length)];
    const generated = generateQuickCreatePalette(baseHex, picked);
    setActivePalette(generated);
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
            Arrange 2–5 swatches, evaluate real-time accessibility grades, and preview semantic UI hierarchy.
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
        {activePalette.length < 5 && (
          <button
            type="button"
            onClick={addSwatch}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer"
          >
            <Plus size={14} /> Add Swatch ({activePalette.length}/5)
          </button>
        )}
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
            <button
              type="button"
              onClick={() => openColorPicker(hex, (chosen) => updateSwatch(idx, chosen))}
              className="h-32 p-4 flex flex-col justify-between text-left cursor-pointer"
              style={{ backgroundColor: hex, color: recommendedTextColor(hex) }}
              title="Click to edit swatch"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                Color {idx + 1}
              </span>
              <span className="font-mono text-base font-bold">{hex}</span>
            </button>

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
                {activePalette.length > 2 && (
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

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">Peak Contrast</div>
              <div className="text-sm font-mono font-bold text-[var(--text)] mt-0.5">
                {grade.bestContrast}:1
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div className="text-[11px] text-[var(--text-secondary)]">AA Pairs</div>
              <div className="text-sm font-mono font-bold text-[var(--text)] mt-0.5">
                {grade.aaCount}/{grade.totalPairs}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)]">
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
