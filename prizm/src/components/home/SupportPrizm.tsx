/**
 * "Support Prizm" section at the bottom of the home page: a single, still Buy Me a Coffee pill.
 * Kept apart from the scrolling "As featured on" strip because it's a way to support us,
 * not a site that featured Prizm. Uses the same pill styling (.prizm-feature-badge in index.css).
 */
export function SupportPrizm() {
  return (
    <section
      aria-labelledby="prizm-support-heading"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-6 text-center"
    >
      <h2
        id="prizm-support-heading"
        className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)] prizm-ui-noselect"
      >
        Support Prizm
      </h2>
      <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-md mx-auto">
        Prizm is free to use. If it helps your work, you can buy us a coffee to keep it growing.
      </p>
      <div className="mt-4 flex justify-center prizm-ui-noselect">
        <a
          href="https://www.buymeacoffee.com/PrizmStudios2026"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Support Prizm Studios on Buy Me a Coffee (opens in a new tab)"
          draggable={false}
          className="prizm-feature-badge prizm-bmc-badge shrink-0"
        >
          {/* A coffee cup with a handle, in the pill's style. */}
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
            <circle cx="10" cy="10" r="10" fill="currentColor" />
            <path d="M5.6 8h7v3.4a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3z" fill="var(--badge-bg)" />
            <path d="M12.6 9h.9a1.5 1.5 0 0 1 0 3h-1" fill="none" stroke="var(--badge-bg)" strokeWidth="1.3" />
            <path d="M7.8 4.6v1.6M10.4 4.6v1.6" stroke="var(--badge-bg)" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <span className="flex flex-col leading-none text-left">
            <span className="text-[8.5px] font-bold uppercase tracking-[0.14em]">Support us on</span>
            <span className="mt-[3px] text-[13px] font-bold whitespace-nowrap">Buy Me a Coffee</span>
          </span>
        </a>
      </div>
    </section>
  );
}
