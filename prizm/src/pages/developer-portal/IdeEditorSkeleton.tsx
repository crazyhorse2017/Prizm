/**
 * Loading states for the Developer Portal IDE. They reserve the exact footprint of the real
 * editor (so nothing shifts when Monaco mounts) and say what is happening instead of showing an
 * empty or broken-looking box. Kept in a tiny module so the portal can show them before the
 * IDE chunk itself has downloaded.
 */

const LINE_WIDTHS = ['82%', '74%', '66%', '48%', '58%', '38%', '70%', '52%'];

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block w-4 h-4 rounded-full border-2 border-[var(--portal-border)] border-t-[var(--portal-accent)] motion-safe:animate-spin"
    />
  );
}

/** Placeholder shown inside the editor pane while the Monaco engine downloads and boots. */
export function EditorLoadingSkeleton({ label = 'Loading syntax engine and editor services' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 flex flex-col bg-[var(--portal-surface)] px-4 py-3"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-[var(--portal-muted)]">Preparing your workspace...</span>
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--portal-surface-muted)] text-[var(--portal-accent)] border border-[var(--portal-border)]">
          Initializing editor
        </span>
      </div>
      <div className="mt-4 flex gap-4">
        <div className="w-6 shrink-0 space-y-[13px] pt-[3px]" aria-hidden="true">
          {LINE_WIDTHS.map((_, i) => (
            <div key={i} className="h-2 w-4 ml-auto rounded bg-[var(--portal-surface-muted)]" />
          ))}
        </div>
        <div className="flex-1 space-y-[13px] pt-[3px]" aria-hidden="true">
          {LINE_WIDTHS.map((w, i) => (
            <div
              key={i}
              className="h-2 rounded bg-[var(--portal-surface-muted)] motion-safe:animate-pulse"
              style={{ width: w, animationDelay: `${i * 90}ms` }}
            />
          ))}
        </div>
      </div>
      <div className="mt-5 inline-flex items-center gap-2 text-xs text-[var(--portal-muted)]">
        <Spinner />
        <span>{label}</span>
      </div>
    </div>
  );
}

/** Full IDE-shaped placeholder shown while the IDE chunk itself is downloading. */
export function IdeWorkspaceSkeleton() {
  return (
    <section className="space-y-4" aria-busy="true" aria-label="Loading the Live Web and CSS IDE">
      <div className="rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-3.5 sm:p-4 shadow-sm flex items-center justify-between gap-3 min-h-[64px]">
        <div className="flex items-center gap-2.5" aria-hidden="true">
          <div className="h-8 w-56 rounded-xl bg-[var(--portal-surface-muted)]" />
          <div className="h-8 w-40 rounded-xl bg-[var(--portal-surface-muted)]" />
        </div>
        <div className="h-8 w-28 rounded-xl bg-[var(--portal-surface-muted)]" aria-hidden="true" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-6 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm flex flex-col overflow-hidden min-h-[540px]">
          <div className="px-3.5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] min-h-[49px] flex items-center gap-2" aria-hidden="true">
            {['index.html', 'styles.css', 'app.js'].map((f) => (
              <span key={f} className="px-3 py-1.5 text-xs font-mono text-[var(--portal-muted)]">
                {f}
              </span>
            ))}
          </div>
          <div className="relative flex-1 min-h-[450px]">
            <EditorLoadingSkeleton label="Loading the IDE" />
          </div>
        </div>
        <div className="xl:col-span-6 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm min-h-[540px] p-3">
          <div className="h-full min-h-[500px] rounded-xl border border-[var(--portal-border)] bg-[var(--portal-surface-muted)]/60" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
