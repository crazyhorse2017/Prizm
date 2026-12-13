import type { ProEdits } from './edits.ts';
import { cloneEdits, editsEqual } from './edits.ts';

export interface HistoryEntry {
  edits: ProEdits;
  /** What changed, shown in the History list ("Exposure", "Crop", "Look: Cobalt"). */
  label: string;
  /** Edits with the same key within COALESCE_MS replace each other, so one slider drag is one step. */
  key: string;
  at: number;
}

export interface History {
  entries: HistoryEntry[];
  /** Index of the entry on screen. */
  index: number;
}

export const HISTORY_LIMIT = 200;
export const COALESCE_MS = 800;

export function createHistory(initial: ProEdits, label = 'Opened'): History {
  return { entries: [{ edits: cloneEdits(initial), label, key: 'open', at: 0 }], index: 0 };
}

export function currentEdits(h: History): ProEdits {
  return h.entries[h.index].edits;
}

/** Records a new state. Drops any redo steps, merges a fast run of the same control, and caps the length. */
export function commit(h: History, edits: ProEdits, label: string, key = label, now = Date.now()): History {
  const cur = h.entries[h.index];
  if (editsEqual(cur.edits, edits)) return h;
  const kept = h.entries.slice(0, h.index + 1);
  const entry: HistoryEntry = { edits: cloneEdits(edits), label, key, at: now };
  if (h.index > 0 && cur.key === key && now - cur.at < COALESCE_MS) {
    kept[kept.length - 1] = entry;
  } else {
    kept.push(entry);
  }
  const overflow = Math.max(0, kept.length - HISTORY_LIMIT);
  const entries = overflow ? kept.slice(overflow) : kept;
  return { entries, index: entries.length - 1 };
}

export const canUndo = (h: History) => h.index > 0;
export const canRedo = (h: History) => h.index < h.entries.length - 1;

export function undo(h: History): History {
  return canUndo(h) ? { ...h, index: h.index - 1 } : h;
}

export function redo(h: History): History {
  return canRedo(h) ? { ...h, index: h.index + 1 } : h;
}

/** Jumps to any step in the History list (later steps stay, so it can be redone). */
export function jumpTo(h: History, index: number): History {
  return index >= 0 && index < h.entries.length ? { ...h, index } : h;
}
