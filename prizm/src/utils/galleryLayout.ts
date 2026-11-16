/**
 * Pure layout rules for the compact image gallery (unit-tested).
 */
export interface GalleryTile {
  /** Index into the full image list. */
  index: number;
  /** Columns spanned in a 2-column grid. */
  span: 1 | 2;
  /** Extra images hidden behind this tile ("+N"), 0 if none. */
  overflow: number;
}

export interface GalleryLayout {
  kind: 'none' | 'single' | 'pair' | 'triple' | 'quad' | 'overflow';
  tiles: GalleryTile[];
}

export function getGalleryLayout(count: number): GalleryLayout {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n === 0) return { kind: 'none', tiles: [] };
  if (n === 1) return { kind: 'single', tiles: [{ index: 0, span: 2, overflow: 0 }] };
  if (n === 2) {
    return {
      kind: 'pair',
      tiles: [
        { index: 0, span: 1, overflow: 0 },
        { index: 1, span: 1, overflow: 0 },
      ],
    };
  }
  if (n === 3) {
    return {
      kind: 'triple',
      tiles: [
        { index: 0, span: 2, overflow: 0 },
        { index: 1, span: 1, overflow: 0 },
        { index: 2, span: 1, overflow: 0 },
      ],
    };
  }
  const tiles: GalleryTile[] = [0, 1, 2, 3].map((index) => ({ index, span: 1, overflow: 0 }));
  if (n > 4) tiles[3] = { index: 3, span: 1, overflow: n - 4 };
  return { kind: n === 4 ? 'quad' : 'overflow', tiles };
}

/** Wrap an index into [0, count) — the viewer cycles through a gallery consistently. */
export function wrapIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}
