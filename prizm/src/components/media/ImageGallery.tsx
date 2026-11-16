import { getGalleryLayout } from '../../utils/galleryLayout.ts';

/**
 * Compact multi-image gallery (DMs + posts):
 *  1 image  -> full width
 *  2 images -> side by side
 *  3 images -> one wide image on top, two below
 *  4 images -> 2x2 grid
 *  5+       -> 2x2 grid with a "+N" overlay on the 4th tile
 * Images are cropped with object-cover (originals untouched); clicking any tile opens the
 * fullscreen viewer at that image.
 */
export function ImageGallery({
  images,
  onOpen,
  altPrefix = 'Image',
  maxHeightClass = 'max-h-80',
  tileAspectClass = 'aspect-square',
  wideTileAspectClass = 'aspect-[2/1]',
  className = '',
}: {
  images: string[];
  onOpen: (index: number) => void;
  altPrefix?: string;
  /** Height cap for a single image (1-image layout). */
  maxHeightClass?: string;
  /** Aspect ratio of regular tiles (2/3/4+ layouts). */
  tileAspectClass?: string;
  /** Aspect ratio of the full-width top tile in the 3-image layout. */
  wideTileAspectClass?: string;
  className?: string;
}) {
  const layout = getGalleryLayout(images.length);
  if (layout.tiles.length === 0) return null;

  if (layout.kind === 'single') {
    return (
      <button
        type="button"
        onClick={() => onOpen(0)}
        aria-label={`Open ${altPrefix.toLowerCase()} 1 of 1`}
        className={`block w-full overflow-hidden rounded-xl border border-[var(--border)] bg-black/10 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${className}`}
      >
        <img
          src={images[0]}
          alt={`${altPrefix} 1`}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={`w-full h-auto ${maxHeightClass} object-cover`}
        />
      </button>
    );
  }

  return (
    <div
      className={`grid grid-cols-2 gap-1 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--border)] ${className}`}
      role="group"
      aria-label={`${images.length} images`}
    >
      {layout.tiles.map((tile) => (
        <button
          key={tile.index}
          type="button"
          onClick={() => onOpen(tile.index)}
          aria-label={
            tile.overflow > 0
              ? `Open image ${tile.index + 1} of ${images.length} (${tile.overflow} more)`
              : `Open ${altPrefix.toLowerCase()} ${tile.index + 1} of ${images.length}`
          }
          className={`relative block overflow-hidden bg-black/10 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] ${
            tile.span === 2 ? `col-span-2 ${wideTileAspectClass}` : tileAspectClass
          }`}
        >
          <img
            src={images[tile.index]}
            alt={`${altPrefix} ${tile.index + 1}`}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
          />
          {tile.overflow > 0 ? (
            <span className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold tracking-tight prizm-ui-noselect">
              +{tile.overflow}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
