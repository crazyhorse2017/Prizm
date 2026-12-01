import { Suspense, lazy, useState } from 'react';
import { ArrowRight, ChevronDown, Maximize2 } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import {
  PRIZM_SCREENSHOTS,
  SCREENSHOT_HEIGHT,
  SCREENSHOT_WIDTH,
  screenshotUrl,
} from '../../data/screenshots.ts';

// The fullscreen viewer only downloads when someone opens a screenshot.
const ImageViewer = lazy(() =>
  import('../media/ImageViewer.tsx').then((m) => ({ default: m.ImageViewer }))
);

const INITIAL_COUNT = 6;

/**
 * "Inside Prizm" screenshot gallery for the home page. Images load lazily (they are below the
 * fold) and reserve their 16:9 space up front so nothing shifts while they load.
 */
export function ScreenshotGallery() {
  const { navigate } = usePrizm();
  const [showAll, setShowAll] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const visible = showAll ? PRIZM_SCREENSHOTS : PRIZM_SCREENSHOTS.slice(0, INITIAL_COUNT);
  const allUrls = PRIZM_SCREENSHOTS.map((s) => screenshotUrl(s.file));

  return (
    <section aria-labelledby="prizm-gallery-heading">
      <div className="mb-5">
        <h2 id="prizm-gallery-heading" className="text-xl font-bold text-[var(--text)]">
          Inside Prizm
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          A look at the tools in action. Click any screenshot to view it full size.
        </p>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map((shot, i) => (
          <li key={shot.file}>
            <figure className="group rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <button
                type="button"
                onClick={() => setViewerIndex(i)}
                aria-label={`View ${shot.title} screenshot full size`}
                className="relative block w-full aspect-video overflow-hidden bg-[var(--background)] cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
              >
                <img
                  src={screenshotUrl(shot.file)}
                  alt={shot.alt}
                  width={SCREENSHOT_WIDTH}
                  height={SCREENSHOT_HEIGHT}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <span className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                  <Maximize2 size={14} aria-hidden="true" />
                </span>
              </button>
              <figcaption className="px-4 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text)]">{shot.title}</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">{shot.caption}</div>
                </div>
                {shot.route && shot.route !== 'home' ? (
                  <button
                    type="button"
                    onClick={() => navigate(shot.route as string)}
                    aria-label={`Open ${shot.title}`}
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--accent)] hover:underline cursor-pointer focus:outline-none focus-visible:underline prizm-ui-noselect"
                  >
                    Open <ArrowRight size={12} aria-hidden="true" />
                  </button>
                ) : null}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>

      {PRIZM_SCREENSHOTS.length > INITIAL_COUNT ? (
        <div className="flex justify-center mt-5">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect min-h-10"
          >
            {showAll ? 'Show fewer' : `Show all ${PRIZM_SCREENSHOTS.length} screenshots`}
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`transition-transform motion-reduce:transition-none ${showAll ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      ) : null}

      {viewerIndex !== null ? (
        <Suspense fallback={null}>
          <ImageViewer
            images={allUrls}
            startIndex={viewerIndex}
            title="Inside Prizm"
            onClose={() => setViewerIndex(null)}
          />
        </Suspense>
      ) : null}
    </section>
  );
}
