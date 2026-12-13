import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Preset } from '../../utils/photoPro/presets.ts';
import { BUILT_IN_PRESETS, canSavePresets, decodePreset, encodePreset } from '../../utils/photoPro/presets.ts';
import type { ProEdits } from '../../utils/photoPro/edits.ts';
import { DEVELOP_GROUPS, copyGroups, defaultEdits, newId } from '../../utils/photoPro/edits.ts';

/** Presets: Prizm's own, the user's saved ones, and a pasted line to import. */
export function PresetsPanel({
  edits,
  userPresets,
  setUserPresets,
  onApply,
  showToast,
}: {
  edits: ProEdits;
  userPresets: Preset[];
  setUserPresets: (list: Preset[]) => void;
  onApply: (p: Preset) => void;
  showToast: (msg: string, kind?: any) => void;
}) {
  const [name, setName] = useState('');
  const [paste, setPaste] = useState('');
  const btn = 'min-h-8 px-2.5 text-xs border border-[var(--border)] text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
  const field = 'w-full min-h-9 px-2 text-sm bg-[var(--background)] border border-[var(--border)] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]';

  const save = () => {
    const n = name.trim().slice(0, 40);
    if (!n) return;
    setUserPresets([{ id: newId('preset'), name: n, group: 'Mine', edits: copyGroups(defaultEdits(), edits, DEVELOP_GROUPS) }, ...userPresets]);
    setName('');
    showToast(canSavePresets() ? `Saved ${n}` : `Saved ${n} for this visit. Allow preference cookies to keep presets.`, 'success');
  };
  const copyLine = async (p: Preset) => {
    try {
      await navigator.clipboard.writeText(encodePreset(p));
      showToast(`Copied ${p.name}. Paste it into Import on any computer.`, 'success');
    } catch {
      showToast('Could not reach the clipboard.', 'error');
    }
  };
  const importLine = () => {
    const p = decodePreset(paste);
    if (!p) return showToast('That is not a Prizm preset.', 'error');
    setUserPresets([p, ...userPresets]);
    setPaste('');
    showToast(`Imported ${p.name}`, 'success');
  };

  const row = (p: Preset) => (
    <li key={p.id} className="flex items-center">
      <button type="button" onClick={() => onApply(p)} className="flex-1 text-left px-2 py-1.5 text-sm text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer">
        {p.name}
      </button>
      <button type="button" onClick={() => void copyLine(p)} className="px-2 min-h-8 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer" title={`Copy ${p.name} as text to share`}>
        Copy
      </button>
      {!p.builtIn ? (
        <button
          type="button"
          aria-label={`Delete ${p.name}`}
          title={`Delete ${p.name}`}
          onClick={() => setUserPresets(userPresets.filter((x) => x.id !== p.id))}
          className="w-8 h-8 inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
        >
          <Trash2 size={14} />
        </button>
      ) : null}
    </li>
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--text-secondary)]">A preset sets the develop sliders and look. Crop, masks and frame stay as they are.</p>
      <ul aria-label="Prizm presets">{BUILT_IN_PRESETS.map(row)}</ul>
      {userPresets.length ? (
        <>
          <p className="text-xs text-[var(--text-secondary)]">Yours</p>
          <ul aria-label="Your presets">{userPresets.map(row)}</ul>
        </>
      ) : null}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="flex-1">
          <span className="sr-only">Preset name</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Name this look" className={field} />
        </label>
        <button type="submit" disabled={!name.trim()} className={btn}>
          Save preset
        </button>
      </form>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          importLine();
        }}
      >
        <label className="flex-1">
          <span className="sr-only">Pasted preset</span>
          <input value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="prizm-preset:…" className={field} />
        </label>
        <button type="submit" disabled={!paste.trim()} className={btn}>
          Import
        </button>
      </form>
    </div>
  );
}
