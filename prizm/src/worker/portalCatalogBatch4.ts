import type { PortalCatalogItemDefinition } from './portalCatalog.ts';

/**
 * Batch 4 of the 120-product catalog (src/data/marketplaceCatalog.ts): all fifteen Templates.
 * Twelve are plain HTML, CSS and JavaScript that run in the portal IDE; three are framework starters
 * (React + Vite, Next.js, Tailwind) that ship a ready-made preview page. Photos live in
 * public/marketplace-media/<id>/images and go into the .zip. Server-only, like portalCatalog.ts.
 * Behaviour is tested in tests/suites/marketplaceTemplates.test.ts.
 */
export const MARKETPLACE_ITEMS_BATCH_4: readonly PortalCatalogItemDefinition[] = [
  {
    id: "saas-dashboard-starter",
    title: "SaaS Dashboard Starter",
    label: "SaaS Dashboard - Prizm",
    category: 'template',
    description: "Responsive dashboard featuring navigation, analytics cards, charts, activity feeds, and configurable design tokens.",
    tagline: "A working product dashboard: navigation, metrics, charts, activity and settings.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 3000,
    priceDisplay: '$30',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS", "SVG charts"],
    tags: ["dashboard", "saas", "charts", "tokens"],
    previewColors: ["#246A47", "#F5F7F6", "#161C19"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ledgerline</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<div class="app">
  <aside class="side">
    <div class="side-head">
      <a class="wordmark" href="#overview">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 3.5h14M2 8h14M2 12.5h14M2 15.5h14" stroke="currentColor" stroke-width="1.5" /></svg>
        Ledgerline
      </a>
      <button class="side-toggle btn" type="button" aria-expanded="false" aria-controls="side-nav">Menu</button>
    </div>
    <nav id="side-nav" class="side-nav" aria-label="Main">
      <a href="#overview" data-page="overview">Overview</a>
      <a href="#customers" data-page="customers">Customers</a>
      <a href="#settings" data-page="settings">Settings</a>
    </nav>
    <p class="side-foot"><strong>Imogen Hale</strong><span>Tallyhouse</span></p>
  </aside>

  <div class="main">
    <header class="topbar">
      <h1 class="page-title">Overview</h1>
      <label class="search">
        <span class="pz-visually-hidden">Search customers</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" stroke-width="1.5" /><path d="m10.5 10.5 3.5 3.5" stroke="currentColor" stroke-width="1.5" /></svg>
        <input type="search" placeholder="Search customers" autocomplete="off" />
      </label>
      <button type="button" class="btn btn-primary new-invoice">New invoice</button>
    </header>

    <main id="content" class="content">
      <!-- Overview: four figures, the revenue line, and the entries that explain it -->
      <section class="page" data-page="overview" aria-label="Overview">
        <div class="period">
          <div class="seg" role="group" aria-label="Period">
            <button type="button" aria-pressed="false" data-range="30">30 days</button>
            <button type="button" aria-pressed="true" data-range="90">90 days</button>
            <button type="button" aria-pressed="false" data-range="365">12 months</button>
          </div>
          <p class="asof">Sample figures to <time datetime="2026-12-01">Dec 1, 2026</time></p>
        </div>
        <dl class="figures"></dl>
        <div class="book">
          <figure class="trend">
            <figcaption>Monthly recurring revenue</figcaption>
            <div class="trend-plot"></div>
            <div class="t-tip" hidden></div>
          </figure>
          <section class="entries" aria-labelledby="entries-title">
            <h2 id="entries-title">What changed</h2>
            <ol class="entry-list"></ol>
            <p class="net"></p>
          </section>
        </div>
      </section>

      <!-- Customers: the top-bar search filters this table -->
      <section class="page" data-page="customers" aria-label="Customers" hidden>
        <div id="customer-table"></div>
      </section>

      <!-- Settings: the design tokens the whole app reads -->
      <section class="page" data-page="settings" aria-label="Settings" hidden>
        <form class="settings" novalidate>
          <h2>Appearance</h2>
          <div class="setting">
            <p class="setting-label" id="accent-label">Accent</p>
            <div class="swatches" role="radiogroup" aria-labelledby="accent-label"></div>
          </div>
          <div class="setting">
            <p class="setting-label" id="theme-label">Theme</p>
            <div class="seg" role="radiogroup" aria-labelledby="theme-label">
              <button type="button" role="radio" data-theme="system" aria-checked="true">System</button>
              <button type="button" role="radio" data-theme="light" aria-checked="false">Light</button>
              <button type="button" role="radio" data-theme="dark" aria-checked="false">Dark</button>
            </div>
          </div>
          <div class="setting">
            <p class="setting-label" id="density-label">Density</p>
            <div class="seg" role="radiogroup" aria-labelledby="density-label">
              <button type="button" role="radio" data-density="comfortable" aria-checked="true">Comfortable</button>
              <button type="button" role="radio" data-density="compact" aria-checked="false">Compact</button>
            </div>
          </div>
          <h2>Workspace</h2>
          <div class="field">
            <label for="ws-name">Workspace name</label>
            <input id="ws-name" name="workspace" value="Tallyhouse" autocomplete="organization" required aria-describedby="ws-name-error" />
            <p class="error" id="ws-name-error" hidden>Add a name for the workspace.</p>
          </div>
          <div class="field">
            <label for="ws-email">Billing email</label>
            <input id="ws-email" name="email" type="email" value="accounts@tallyhouse.example" autocomplete="email" required aria-describedby="ws-email-error" />
            <p class="error" id="ws-email-error" hidden>Use a full address, like accounts@yourcompany.com.</p>
          </div>
          <button type="submit" class="btn btn-primary">Save changes</button>
        </form>
      </section>
    </main>
  </div>
</div>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Ledgerline. Concept: every figure has a date and a reason.
   Graphite surfaces (people look at a dashboard for hours, so the content brings the colour), figures in ink,
   red ink for money that went out, ledger green for the one primary action. The double rule under a total is the
   ledger's own mark, used only under totals. Settings rewrites --pz-accent, the theme and the density at runtime. */
:root {
  --pz-bg: #f5f7f6;
  --pz-side: #eff2f0;
  --pz-surface: #fdfefd;
  --pz-raised: #eaeeec;
  --pz-border: rgb(22 28 25 / 0.1);
  --pz-field: #8a908c;
  --pz-text: #161c19;
  --pz-secondary: #4e5451;
  --pz-muted: #656a67;
  --pz-accent: #246a47;
  --pz-on-accent: #ffffff;
  --pz-focus: #246a47;
  --pz-red: #ac312c;
  --pz-success: #277539;
  --pz-danger: #ac312c;
  --pz-warning: #875800;
  --pz-info: #39659b;
  --pz-radius: 6px;
  --pz-radius-card: 10px;
  --pz-ring: 0 0 0 1px var(--pz-border);
  --pz-shadow: 0 0 0 1px rgb(22 28 25 / 0.06), 0 2px 4px rgb(22 28 25 / 0.06), 0 12px 28px -6px rgb(22 28 25 / 0.16);
  --pz-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pz-font: "Archivo", system-ui, sans-serif;
  --pz-gap: 24px;
  --pz-pad: 24px;
  color-scheme: light;
}
:root[data-theme="dark"] {
  --pz-bg: #121413;
  --pz-side: #0b0e0c;
  --pz-surface: #181a19;
  --pz-raised: #212422;
  --pz-border: rgb(232 236 234 / 0.09);
  --pz-field: #6f7471;
  --pz-text: #e8ecea;
  --pz-secondary: #a1a6a3;
  --pz-muted: #8b8f8c;
  --pz-accent: #87b89b;
  --pz-on-accent: #0b0e0c;
  --pz-focus: #87b89b;
  --pz-red: #e6867b;
  --pz-success: #7ebc87;
  --pz-danger: #e6867b;
  --pz-warning: #dcaf61;
  --pz-info: #89aedd;
  --pz-shadow: 0 0 0 1px rgb(232 236 234 / 0.1), 0 12px 28px -6px rgb(0 0 0 / 0.6);
  color-scheme: dark;
}
:root[data-density="compact"] { --pz-gap: 16px; --pz-pad: 16px; }
.pz-instant, .pz-instant * { transition: none !important; }

body { background: var(--pz-bg); color: var(--pz-text); font: 400 14px/1.5 var(--pz-font); font-variant-numeric: tabular-nums; -webkit-font-smoothing: antialiased; }
h1, h2, p { margin: 0; }
h1, h2 { font-weight: 600; line-height: 1.25; overflow-wrap: break-word; min-width: 0; }
a { color: inherit; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 30; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-bg); }
.skip:focus { top: 12px; }

/* Buttons: one filled button per view, in the accent; the rest stay quiet */
.btn, .pz-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 38px; padding: 0 16px; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); font-weight: 500; cursor: pointer; transition: transform 150ms var(--pz-ease), background-color 150ms ease; }
.btn:active, .pz-btn:active { transform: scale(0.97); }
.pz-btn-small { min-height: 32px; padding: 0 10px; }
.btn-primary { border-color: transparent; background: var(--pz-accent); color: var(--pz-on-accent); }

/* Segmented control: a raised track, the chosen segment lifted onto the card surface */
.seg { display: inline-flex; width: fit-content; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: calc(var(--pz-radius) + 2px); background: var(--pz-raised); }
.seg button { min-height: 32px; padding: 0 14px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-secondary); font-weight: 500; cursor: pointer; }
.seg [aria-pressed="true"], .seg [aria-checked="true"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-ring), 0 1px 2px rgb(22 28 25 / 0.08); }

@media (hover: hover) and (pointer: fine) {
  .btn:hover, .pz-btn:hover { background: var(--pz-raised); }
  .btn-primary:hover { background: color-mix(in oklch, var(--pz-accent) 86%, var(--pz-text)); }
  .seg button:hover { color: var(--pz-text); }
  .side-nav a:not([aria-current]):hover { background: var(--pz-raised); color: var(--pz-text); }
}

/* Shell: sidebar beside the main column; on phones the sidebar becomes a top bar with a menu */
.app { display: grid; grid-template-columns: 232px minmax(0, 1fr); min-height: 100vh; }
.side { position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; gap: 28px; padding: 16px 12px; background: var(--pz-side); border-right: 1px solid var(--pz-border); }
.side-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 36px; padding-left: 10px; }
.wordmark { display: inline-flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 600; text-decoration: none; }
.wordmark svg { color: var(--pz-accent); }
.side-toggle { display: none; }
.side-nav { display: grid; gap: 2px; }
.side-nav a { display: flex; align-items: center; min-height: 34px; padding: 0 10px; border-radius: var(--pz-radius); color: var(--pz-secondary); font-weight: 500; text-decoration: none; }
.side-nav a[aria-current="page"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-ring); }
.side-foot { margin-top: auto; display: grid; padding: 12px 10px 0; border-top: 1px solid var(--pz-border); }
.side-foot strong { font-weight: 500; }
.side-foot span { color: var(--pz-muted); font-size: 12px; }

.main { min-width: 0; }
.topbar { display: flex; align-items: center; gap: 12px; min-height: 64px; padding: 12px 32px; border-bottom: 1px solid var(--pz-border); }
.page-title { margin-right: auto; font-size: 18px; }
.search { position: relative; display: block; }
.search svg { position: absolute; left: 11px; top: 50%; translate: 0 -50%; color: var(--pz-muted); pointer-events: none; }
.search input { width: min(280px, 40vw); min-height: 38px; padding: 0 12px 0 34px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); }
.search input::placeholder { color: var(--pz-muted); }
.content { max-width: 1440px; padding: 28px 32px 56px; }
.page { display: grid; gap: var(--pz-gap); }
.page[hidden] { display: none; }

/* Overview */
.period { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.asof { color: var(--pz-muted); font-size: 12px; }
.figures { display: grid; grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(0, 1fr)); gap: var(--pz-gap); margin: 8px 0 4px; }
.figure { display: grid; align-content: start; gap: 8px; min-width: 0; }
.figure dt { color: var(--pz-secondary); font-weight: 500; }
.figure dd { display: grid; justify-items: start; gap: 12px; margin: 0; }
.value { font-size: 28px; font-weight: 500; line-height: 1.1; letter-spacing: -0.01em; }
.figure-lead .value { font-size: 40px; letter-spacing: -0.015em; }
.note { color: var(--pz-muted); font-size: 12px; }
.neg { color: var(--pz-red); }
/* The ledger's mark: a double rule under a total, and nowhere else */
.total { padding-bottom: 2px; border-bottom: 3px double currentColor; }

.book { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); background: var(--pz-surface); border-radius: var(--pz-radius-card); box-shadow: var(--pz-ring), 0 1px 2px rgb(22 28 25 / 0.04); }
.trend { position: relative; min-width: 0; margin: 0; padding: var(--pz-pad); }
.trend figcaption, .entries h2 { margin-bottom: 16px; font-size: 14px; font-weight: 600; }
.trend-svg { display: block; overflow: visible; }
.t-grid line { stroke: var(--pz-border); }
.t-axis text { fill: var(--pz-muted); font: 12px var(--pz-font); }
.t-line { fill: none; stroke: var(--pz-accent); stroke-width: 2; stroke-linejoin: round; }
.t-end { fill: var(--pz-text); font: 500 12px var(--pz-font); }
.t-cross line { stroke: var(--pz-text); stroke-opacity: 0.3; }
.t-cross circle { fill: var(--pz-accent); stroke: var(--pz-surface); stroke-width: 2; }
.mk rect { fill: var(--pz-surface); stroke: var(--pz-text); stroke-width: 1.25; }
.mk text { fill: var(--pz-text); font: 600 12px var(--pz-font); text-anchor: middle; dominant-baseline: central; }
.mk.neg rect { stroke: var(--pz-red); }
.mk.neg text { fill: var(--pz-red); }
.mk.on rect { fill: var(--pz-text); }
.mk.neg.on rect { fill: var(--pz-red); }
.mk.on text { fill: var(--pz-surface); }
.t-tip { position: absolute; top: 44px; z-index: 2; display: grid; padding: 6px 10px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-bg); font-size: 12px; white-space: nowrap; translate: -50% 0; pointer-events: none; }
.t-tip strong { font-weight: 600; }

.entries { display: flex; flex-direction: column; min-width: 0; padding: var(--pz-pad); border-left: 1px solid var(--pz-border); }
.entry-list { display: grid; margin: 0; padding: 0; list-style: none; }
.entry { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: start; gap: 12px; margin: 0 -8px; padding: 9px 8px; border-radius: var(--pz-radius); }
.entry.on { background: var(--pz-raised); }
.entry .num { display: grid; place-items: center; width: 20px; height: 20px; border: 1.25px solid currentColor; border-radius: 4px; font-size: 12px; font-weight: 600; line-height: 1; }
.entry.is-neg .num, .entry.is-neg .amt { color: var(--pz-red); }
.entry.on .num { background: var(--pz-text); border-color: var(--pz-text); color: var(--pz-surface); }
.entry.is-neg.on .num { background: var(--pz-red); border-color: var(--pz-red); }
.entry time { display: block; color: var(--pz-muted); font-size: 12px; }
.amt { font-weight: 500; text-align: right; white-space: nowrap; }
.entry-plain { grid-template-columns: minmax(0, 1fr) auto; padding-left: 40px; color: var(--pz-secondary); }
.net { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-top: auto; padding-top: 12px; border-top: 1px solid var(--pz-text); font-weight: 600; }

/* Customers: the Prizm data table; the top-bar search replaces the table's own.
   These rules start with .page so they win over the component's own styles, which load after them. */
.page .dt-search { display: none; }
.page .dt-scroll { border-radius: var(--pz-radius-card); }
.page .dt th { background: var(--pz-surface); color: var(--pz-secondary); font-weight: 500; }
.dt-empty .btn { margin-left: 8px; }
.page .dt-sizes button[aria-pressed="true"] { border-color: var(--pz-border); background: var(--pz-raised); color: var(--pz-text); font-weight: 600; }
.pz-btn:disabled { opacity: 0.5; cursor: default; transform: none; }
.status { font-weight: 500; }
.status.trial { color: var(--pz-secondary); }
.status.past-due { color: var(--pz-red); }
.tn-region .tn { border-left-width: 1px; }

/* Settings */
.settings { display: grid; gap: 20px; max-width: 34rem; }
.settings h2 { margin: 28px 0 -12px; font-size: 18px; }
.settings h2:first-child { margin-top: 0; }
.setting, .field { display: grid; gap: 8px; }
.setting-label, .field label { font-weight: 500; }
.swatches { display: flex; gap: 12px; }
.swatches button { position: relative; width: 32px; height: 32px; border: 0; border-radius: var(--pz-radius); box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.14); cursor: pointer; }
.swatches button::before { content: ""; position: absolute; inset: -6px; }
.swatches [aria-checked="true"] { box-shadow: 0 0 0 2px var(--pz-bg), 0 0 0 4px var(--pz-text); }
.swatches button:focus-visible { outline-offset: 6px; }
.field input { min-height: 40px; padding: 0 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); }
.field input[aria-invalid="true"] { border-color: var(--pz-red); }
.error { color: var(--pz-red); font-size: 12px; }
.settings .btn-primary { justify-self: start; }

@media (max-width: 1100px) {
  .book { grid-template-columns: minmax(0, 1fr); }
  .entries { border-left: 0; border-top: 1px solid var(--pz-border); }
}
@media (max-width: 860px) {
  .app { grid-template-columns: minmax(0, 1fr); }
  .side { position: static; height: auto; gap: 8px; padding: 10px 12px; border-right: 0; border-bottom: 1px solid var(--pz-border); }
  .side-toggle { display: inline-flex; min-height: 40px; }
  .side-nav:not([data-open]), .side-foot { display: none; }
  .topbar { flex-wrap: wrap; padding: 12px 16px; }
  .search { order: 3; flex: 1 1 100%; }
  .search input { width: 100%; }
  input { font-size: 16px; }
  .content { padding: 20px 16px 40px; }
  .figures { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 20px; }
  .figure-lead { grid-column: 1 / -1; }
}

/* From the Prizm component "advanced-data-table" */
/* Toolbar, table, pager */
.dt { display: grid; gap: 12px; }
.dt-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dt-search {
  flex: 1 1 14rem;
  padding: 8px 10px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
}
.dt-columns { position: relative; }
.dt-columns-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 10;
  min-width: 12rem;
  padding: 8px;
  display: grid;
  gap: 2px;
  background: var(--pz-surface);
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
}
.dt-columns-menu label { display: flex; gap: 8px; align-items: center; padding: 4px 6px; border-radius: 4px; cursor: pointer; }
.dt-columns-menu label:hover { background: var(--pz-raised); }
.dt-scroll { overflow-x: auto; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); }
.dt table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }
.dt th, .dt td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--pz-border); }
.dt th { font-weight: 600; background: var(--pz-raised); white-space: nowrap; }
.dt tbody tr:last-child td { border-bottom: 0; }
.dt tbody tr[aria-selected="true"] { background: color-mix(in srgb, var(--pz-accent) 12%, transparent); }
.dt td.dt-num, .dt th.dt-num { text-align: right; font-variant-numeric: tabular-nums; }
.dt-sort {
  all: unset;
  cursor: pointer;
  display: inline-flex;
  gap: 4px;
  align-items: center;
  border-radius: 4px;
}
.dt-sort:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.dt-sort svg { opacity: 0.35; }
th[aria-sort] .dt-sort svg { opacity: 1; }
th[aria-sort="descending"] .dt-sort svg { transform: rotate(180deg); }
.dt-check { width: 1%; }
.dt-check input { width: 16px; height: 16px; accent-color: var(--pz-accent); }
.dt-empty { text-align: center; color: var(--pz-muted); padding: 32px 12px; }
.dt-footer { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; font-size: 0.875rem; color: var(--pz-muted); }
.dt-pager { display: flex; gap: 6px; align-items: center; }
.dt-sizes { display: flex; gap: 4px; align-items: center; }
.dt-sizes button[aria-pressed="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-color: var(--pz-accent); }
/* Narrow screens: every row becomes a card with labelled values */
@media (max-width: 640px) {
  .dt thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .dt table, .dt tbody, .dt tr, .dt td { display: block; }
  .dt tr { border-bottom: 1px solid var(--pz-border); padding: 8px 0; }
  .dt td { border: 0; padding: 4px 12px; display: grid; grid-template-columns: 8rem minmax(0, 1fr); gap: 8px; text-align: left; }
  .dt td.dt-num { text-align: left; }
  .dt td::before { content: attr(data-label); color: var(--pz-muted); font-size: 0.8125rem; }
  .dt td.dt-check::before { content: none; }
}
/* From the Prizm component "notification-toast-system" */
/* Stack container: fixed to a corner, newest on top */
.tn-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.tn-region {
  position: fixed;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(24rem, calc(100vw - 32px));
  pointer-events: none;
}
.tn-region[data-position^="top"] { top: 16px; }
.tn-region[data-position^="bottom"] { bottom: 16px; flex-direction: column-reverse; }
.tn-region[data-position$="right"] { right: 16px; }
.tn-region[data-position$="left"] { left: 16px; }
.tn-region[data-position$="center"] { left: 50%; translate: -50% 0; }
.tn {
  pointer-events: auto;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 12px 12px 12px 14px;
  background: var(--pz-surface);
  color: var(--pz-text);
  border: 1px solid var(--pz-border);
  border-left: 4px solid var(--tn-tone);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: tn-in 220ms var(--pz-ease);
}
.tn[data-leaving] { animation: tn-out 180ms ease-in forwards; }
.tn-success { --tn-tone: var(--pz-success); }
.tn-info { --tn-tone: var(--pz-info); }
.tn-warning { --tn-tone: var(--pz-warning); }
.tn-error { --tn-tone: var(--pz-danger); }
.tn-icon { width: 20px; height: 20px; color: var(--tn-tone); margin-top: 1px; }
.tn-title { margin: 0; font-weight: 600; }
.tn-message { margin: 2px 0 0; color: var(--pz-muted); font-size: 0.9375rem; overflow-wrap: anywhere; }
.tn-action { margin-top: 8px; }
.tn-close {
  border: 0;
  background: transparent;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--pz-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.tn-close:hover { background: var(--pz-raised); color: var(--pz-text); }
/* Shrinking bar shows time left; it stops while the toast is hovered or focused */
.tn-timer {
  grid-column: 1 / -1;
  height: 2px;
  background: var(--tn-tone);
  transform-origin: left;
  animation: tn-timer linear forwards;
  opacity: 0.6;
}
.tn[data-paused] .tn-timer { animation-play-state: paused; }
@keyframes tn-in { from { opacity: 0; transform: translateY(-8px) scale(0.98); } }
@keyframes tn-out { to { opacity: 0; transform: translateX(24px); } }
@keyframes tn-timer { to { transform: scaleX(0); } }`,
      "app.js": `// From the Prizm component "advanced-data-table" (its demo removed)
// Advanced Data Table - Prizm
// PrizmDataTable.create(root, { columns, rows, pageSize, selectable, rowId, onSelectionChange })
// PrizmDataTable.query(rows, state, columns) is the pure filter/sort/page step, usable on a server too.
(function () {
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  /** Filters (all visible columns, case-insensitive), sorts and slices one page. */
  function query(rows, state, columns) {
    const needle = (state.filter || '').trim().toLowerCase();
    const searchable = columns.filter((c) => !state.hidden?.includes(c.key));
    let out = needle ? rows.filter((r) => searchable.some((c) => String(c.text ? c.text(r[c.key], r) : r[c.key] ?? '').toLowerCase().includes(needle))) : rows.slice();
    const col = columns.find((c) => c.key === state.sortKey);
    if (col) {
      const dir = state.sortDir === 'desc' ? -1 : 1;
      const cmp = col.compare || ((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a ?? ''), String(b ?? ''))));
      // Stable sort: equal values keep their original order
      out = out.map((r, i) => [r, i]).sort((x, y) => cmp(x[0][col.key], y[0][col.key]) * dir || x[1] - y[1]).map((x) => x[0]);
    }
    const total = out.length;
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    const page = Math.min(Math.max(1, state.page), pages);
    return { rows: out.slice((page - 1) * state.pageSize, page * state.pageSize), total, pages, page, all: out };
  }

  const ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

  function create(root, options) {
    const columns = options.columns;
    const rowId = options.rowId || ((r) => r.id);
    const sizes = options.pageSizes || [5, 10, 25];
    let rows = options.rows || [];
    const state = { filter: '', sortKey: options.sortKey || null, sortDir: options.sortDir || 'asc', page: 1, pageSize: options.pageSize || sizes[1] || 10, hidden: columns.filter((c) => c.hidden).map((c) => c.key) };
    const selected = new Set();
    const uid = \`dt\${Math.random().toString(36).slice(2, 8)}\`;

    root.innerHTML = \`
      <div class="dt">
        <div class="dt-toolbar">
          <label class="pz-visually-hidden" for="\${uid}-q">Filter rows</label>
          <input id="\${uid}-q" class="dt-search" type="search" placeholder="Filter rows" autocomplete="off">
          <div class="dt-columns">
            <button type="button" class="pz-btn" aria-expanded="false" aria-controls="\${uid}-cols">Columns</button>
            <div class="dt-columns-menu" id="\${uid}-cols" hidden></div>
          </div>
        </div>
        <div class="dt-scroll"><table aria-describedby="\${uid}-info"><thead></thead><tbody></tbody></table></div>
        <div class="dt-footer">
          <span id="\${uid}-info" aria-live="polite"></span>
          <div class="dt-sizes" role="group" aria-label="Rows per page">Rows \${sizes.map((n) => \`<button type="button" class="pz-btn pz-btn-small" data-size="\${n}">\${n}</button>\`).join('')}</div>
          <div class="dt-pager">
            <button type="button" class="pz-btn pz-btn-small" data-page="prev">Previous</button>
            <span class="dt-page"></span>
            <button type="button" class="pz-btn pz-btn-small" data-page="next">Next</button>
          </div>
        </div>
      </div>\`;
    const $ = (s) => root.querySelector(s);
    const thead = $('thead');
    const tbody = $('tbody');
    const menuBtn = $('.dt-columns button');
    const menu = $('.dt-columns-menu');

    menu.innerHTML = columns.map((c) => \`<label><input type="checkbox" value="\${escapeHtml(c.key)}"\${c.hidden ? '' : ' checked'}> \${escapeHtml(c.label)}</label>\`).join('');

    function render() {
      const visible = columns.filter((c) => !state.hidden.includes(c.key));
      const result = query(rows, state, columns);
      state.page = result.page;
      const pageIds = result.rows.map(rowId);
      const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
      const someOnPage = pageIds.some((id) => selected.has(id));
      thead.innerHTML = \`<tr>\${options.selectable ? \`<th class="dt-check"><input type="checkbox" aria-label="Select all rows on this page"\${allOnPage ? ' checked' : ''}></th>\` : ''}\${visible
        .map((c) => {
          const sorted = state.sortKey === c.key ? \` aria-sort="\${state.sortDir === 'asc' ? 'ascending' : 'descending'}"\` : '';
          const cls = c.type === 'number' ? ' class="dt-num"' : '';
          const label = escapeHtml(c.label);
          return c.sortable === false ? \`<th scope="col"\${cls}>\${label}</th>\` : \`<th scope="col"\${cls}\${sorted}><button type="button" class="dt-sort" data-key="\${escapeHtml(c.key)}">\${label}\${ARROW}</button></th>\`;
        })
        .join('')}</tr>\`;
      const head = thead.querySelector('.dt-check input');
      if (head) head.indeterminate = someOnPage && !allOnPage;
      tbody.innerHTML = result.rows.length
        ? result.rows
            .map((r) => {
              const id = rowId(r);
              const on = selected.has(id);
              return \`<tr\${options.selectable ? \` aria-selected="\${on}"\` : ''} data-id="\${escapeHtml(id)}">\${options.selectable ? \`<td class="dt-check"><input type="checkbox" aria-label="Select row"\${on ? ' checked' : ''}></td>\` : ''}\${visible
                .map((c) => \`<td data-label="\${escapeHtml(c.label)}"\${c.type === 'number' ? ' class="dt-num"' : ''}>\${c.render ? c.render(r[c.key], r) : escapeHtml(r[c.key])}</td>\`)
                .join('')}</tr>\`;
            })
            .join('')
        : \`<tr><td class="dt-empty" colspan="\${visible.length + (options.selectable ? 1 : 0)}">No rows match "\${escapeHtml(state.filter)}"</td></tr>\`;
      const first = result.total ? (result.page - 1) * state.pageSize + 1 : 0;
      $(\`#\${uid}-info\`).textContent = \`\${first} to \${first + result.rows.length - (result.total ? 1 : 0)} of \${result.total} rows\${selected.size ? \`, \${selected.size} selected\` : ''}\`;
      $('.dt-page').textContent = \`Page \${result.page} of \${result.pages}\`;
      $('[data-page="prev"]').disabled = result.page <= 1;
      $('[data-page="next"]').disabled = result.page >= result.pages;
      for (const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === state.pageSize));
      api.state = { ...state, total: result.total, pages: result.pages };
    }

    const emitSelection = () => options.onSelectionChange?.(rows.filter((r) => selected.has(rowId(r))));

    $(\`#\${uid}-q\`).addEventListener('input', (e) => {
      state.filter = e.target.value;
      state.page = 1;
      render();
    });
    thead.addEventListener('click', (e) => {
      const btn = e.target.closest('.dt-sort');
      if (!btn) return;
      // Click cycles ascending, descending, unsorted
      if (state.sortKey !== btn.dataset.key) [state.sortKey, state.sortDir] = [btn.dataset.key, 'asc'];
      else if (state.sortDir === 'asc') state.sortDir = 'desc';
      else state.sortKey = null;
      render();
      thead.querySelector(\`[data-key="\${CSS.escape(btn.dataset.key)}"]\`)?.focus();
    });
    root.addEventListener('change', (e) => {
      const box = e.target;
      if (box.closest('.dt-columns-menu')) {
        state.hidden = [...menu.querySelectorAll('input:not(:checked)')].map((i) => i.value);
        // At least one column always stays visible
        if (state.hidden.length === columns.length) {
          box.checked = true;
          state.hidden = state.hidden.filter((k) => k !== box.value);
        }
        render();
        return;
      }
      if (!box.matches('.dt-check input')) return;
      const tr = box.closest('tr');
      if (tr.parentElement === thead) {
        for (const r of query(rows, state, columns).rows) box.checked ? selected.add(rowId(r)) : selected.delete(rowId(r));
      } else {
        const id = rows.map(rowId).find((x) => String(x) === tr.dataset.id);
        box.checked ? selected.add(id) : selected.delete(id);
      }
      render();
      emitSelection();
    });
    root.addEventListener('click', (e) => {
      // Only this table's own buttons: closest() alone also finds a data-page on the page around the table
      const pageBtn = e.target.closest('button[data-page]');
      if (pageBtn && root.contains(pageBtn)) {
        state.page += pageBtn.dataset.page === 'next' ? 1 : -1;
        render();
      }
      const sizeBtn = e.target.closest('button[data-size]');
      if (sizeBtn && root.contains(sizeBtn)) {
        state.pageSize = Number(sizeBtn.dataset.size);
        state.page = 1;
        render();
      }
    });
    // Column menu: a disclosure that closes on Escape and outside clicks
    const setMenu = (open) => {
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(menu.hidden));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (!menu.hidden && !e.target.closest('.dt-columns')) setMenu(false);
    });

    const api = {
      state: null,
      setRows(next) {
        rows = next;
        for (const id of [...selected]) if (!rows.some((r) => rowId(r) === id)) selected.delete(id);
        render();
      },
      get selected() { return rows.filter((r) => selected.has(rowId(r))); },
      clearSelection() { selected.clear(); render(); emitSelection(); },
      sort(key, dir = 'asc') { state.sortKey = key; state.sortDir = dir; render(); },
      filter(text) { state.filter = text; state.page = 1; $(\`#\${uid}-q\`).value = text; render(); },
      goTo(page) { state.page = page; render(); },
    };
    render();
    return api;
  }

  window.PrizmDataTable = { create, query };
})();
// From the Prizm component "notification-toast-system" (its demo removed)
// Notification & Toast System - Prizm
// PrizmToast.show({ type, title, message, duration, action }) returns an id; dismiss(id) and clear() remove toasts.
(function () {
  const ICONS = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    warning: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  };
  const options = { position: 'top-right', max: 4, duration: 5000 };
  const toasts = new Map();
  let polite;
  let assertive;
  let region;
  let seq = 0;

  // Two live regions: errors and warnings interrupt, the rest wait their turn
  function ensureRegions() {
    if (region?.isConnected) return;
    region = document.createElement('section');
    region.className = 'tn-region';
    region.setAttribute('aria-label', 'Notifications');
    region.dataset.position = options.position;
    polite = document.createElement('div');
    polite.className = 'pz-visually-hidden';
    polite.setAttribute('role', 'status');
    assertive = document.createElement('div');
    assertive.className = 'pz-visually-hidden';
    assertive.setAttribute('role', 'alert');
    document.body.append(region, polite, assertive);
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function configure(next) {
    Object.assign(options, next);
    if (region) region.dataset.position = options.position;
  }

  function show(input) {
    const t = typeof input === 'string' ? { message: input } : { ...input };
    const type = ICONS[t.type] ? t.type : 'info';
    // Errors stay until dismissed unless a duration is given
    const duration = t.duration ?? (type === 'error' ? 0 : options.duration);
    ensureRegions();
    const id = t.id || \`toast-\${++seq}\`;
    if (toasts.has(id)) dismiss(id, true);
    const el = document.createElement('div');
    el.className = \`tn tn-\${type}\`;
    el.dataset.id = id;
    el.innerHTML = \`
      <svg class="tn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${ICONS[type]}</svg>
      <div>
        \${t.title ? \`<p class="tn-title">\${escapeHtml(t.title)}</p>\` : ''}
        \${t.message ? \`<p class="tn-message">\${escapeHtml(t.message)}</p>\` : ''}
        \${t.action ? \`<button type="button" class="pz-btn pz-btn-small tn-action">\${escapeHtml(t.action.label)}</button>\` : ''}
      </div>
      <button type="button" class="tn-close" aria-label="Dismiss notification">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      \${duration ? \`<div class="tn-timer" style="animation-duration:\${duration}ms"></div>\` : ''}\`;
    const record = { el, remaining: duration, started: 0, timer: 0, onDismiss: t.onDismiss };
    toasts.set(id, record);
    region.prepend(el);
    (type === 'error' || type === 'warning' ? assertive : polite).textContent = [t.title, t.message].filter(Boolean).join('. ');

    el.querySelector('.tn-close').addEventListener('click', () => dismiss(id));
    el.querySelector('.tn-action')?.addEventListener('click', () => {
      t.action.onClick?.();
      dismiss(id);
    });
    // Reading time: the countdown pauses on hover and keyboard focus
    const pause = () => {
      if (!record.timer) return;
      clearTimeout(record.timer);
      record.timer = 0;
      record.remaining -= Date.now() - record.started;
      el.dataset.paused = '';
    };
    const resume = () => {
      if (!duration || record.timer || el.matches(':hover, :focus-within')) return;
      delete el.dataset.paused;
      record.started = Date.now();
      record.timer = setTimeout(() => dismiss(id), Math.max(0, record.remaining));
    };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => setTimeout(resume));
    resume();

    // Over the limit: the oldest one goes
    const ids = [...toasts.keys()];
    if (ids.length > options.max) dismiss(ids[0]);
    return id;
  }

  function dismiss(id, instant) {
    const record = toasts.get(id);
    if (!record) return false;
    toasts.delete(id);
    clearTimeout(record.timer);
    const { el } = record;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce) el.remove();
    else {
      el.dataset.leaving = '';
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400); // in case animations are turned off
    }
    record.onDismiss?.(id);
    return true;
  }

  function clear() {
    for (const id of [...toasts.keys()]) dismiss(id, true);
    region?.querySelectorAll('.tn[data-leaving]').forEach((el) => el.remove()); // ones still animating out
  }

  // Escape closes the newest toast when focus is inside the stack
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && region?.contains(document.activeElement)) {
      const ids = [...toasts.keys()];
      if (ids.length) dismiss(ids[ids.length - 1]);
    }
  });

  window.PrizmToast = {
    show,
    dismiss,
    clear,
    configure,
    success: (title, message, opts) => show({ ...opts, type: 'success', title, message }),
    info: (title, message, opts) => show({ ...opts, type: 'info', title, message }),
    warning: (title, message, opts) => show({ ...opts, type: 'warning', title, message }),
    error: (title, message, opts) => show({ ...opts, type: 'error', title, message }),
    get active() { return [...toasts.keys()]; },
  };
})();

// Ledgerline: hash pages; a revenue line whose jumps are dated entries that add up to the change on the lead figure;
// a customers table fed by the top-bar search; settings that rewrite the design tokens.
const root = document.documentElement;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 86400000;
const AS_OF = Date.UTC(2026, 11, 1); // the sample data ends here; use today's date once the data is yours
const fmtDate = (t, year) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC', ...(year ? { year: 'numeric' } : {}) });
const money = (n) => '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
const signed = (n) => (n < 0 ? '−' : '+') + money(n);
const dateOf = (d) => AS_OF - (365 - d) * DAY; // day 0 is a year before AS_OF, day 365 is AS_OF

// Sample data. Replace it with your API: revenue by day, and the entries that explain its jumps.
const ENTRIES = [
  ['2026-02-03', 'Business plan launched', 2140],
  ['2026-04-15', 'Woodgrove cancelled after their merger', -1490],
  ['2026-06-01', 'Annual prices raised 10%', 1310],
  ['2026-07-22', 'Northwind upgraded to Business', 998],
  ['2026-10-06', 'Fabrikam paused after two declined cards', -499],
  ['2026-10-28', 'Tailspin added 40 seats', 860],
  ['2026-11-18', 'Litware moved down to Team', -350],
  ['2026-11-26', 'Harbour Co upgraded to Business', 700],
].map(([date, text, amount]) => ({ date, text, amount, day: 365 - Math.round((AS_OF - Date.parse(date)) / DAY) }));
const organic = (d) => 21 * d + 160 * Math.sin(d / 11) + 70 * Math.sin(d / 3.7);
const booked = (d) => ENTRIES.reduce((sum, e) => sum + (e.day <= d ? e.amount : 0), 0);
const START = 32600 - organic(365) - booked(365);
const MRR = Array.from({ length: 366 }, (_, d) => Math.round(START + organic(d) + booked(d)));
// Customer counts, churn and trial conversion at the start of each period and now
const PERIODS = {
  30: { subs: [1251, 1284], churn: [2.5, 2.3], trials: [27, 29] },
  90: { subs: [1172, 1284], churn: [2.9, 2.3], trials: [26, 29] },
  365: { subs: [812, 1284], churn: [3.4, 2.3], trials: [21, 29] },
};

let range = 90;
const since = () => fmtDate(dateOf(365 - range), range === 365);

// Figures: each one says how it moved since the start of the period
const figuresEl = document.querySelector('.figures');
function renderFigures() {
  const p = PERIODS[range];
  const change = MRR[365] - MRR[365 - range];
  const joined = p.subs[1] - p.subs[0];
  const fig = (label, value, note, lead) => \`<div class="figure\${lead ? ' figure-lead' : ''}"><dt>\${label}</dt><dd><span class="value">\${value}</span><span class="note">\${note}</span></dd></div>\`;
  figuresEl.innerHTML = fig('Monthly recurring revenue', money(MRR[365]), \`<span class="\${change < 0 ? 'neg' : ''}">\${signed(change)}</span> since \${since()}\`, true)
    + fig('Paying customers', p.subs[1].toLocaleString('en-US'), \`\${joined < 0 ? '−' : '+'}\${Math.abs(joined)} since \${since()}\`)
    + fig('Monthly churn', \`\${p.churn[1]}%\`, \`was \${p.churn[0]}% on \${since()}\`)
    + fig('Trials that paid', \`\${p.trials[1]}%\`, \`was \${p.trials[0]}% on \${since()}\`);
}

// What changed: the period's entries, the growth nobody booked, and a total that matches the lead figure
const entryList = document.querySelector('.entry-list');
const netEl = document.querySelector('.net');
const shownEntries = () => ENTRIES.filter((e) => e.day > 365 - range);
function renderEntries() {
  const shown = shownEntries();
  const change = MRR[365] - MRR[365 - range];
  const rest = change - shown.reduce((sum, e) => sum + e.amount, 0);
  entryList.innerHTML = shown.map((e, i) => \`<li class="entry\${e.amount < 0 ? ' is-neg' : ''}" data-entry="\${i}"><span class="num" aria-hidden="true">\${i + 1}</span><span><time datetime="\${e.date}">\${fmtDate(Date.parse(e.date))}</time>\${esc(e.text)}</span><span class="amt">\${signed(e.amount)}</span></li>\`).join('')
    + \`<li class="entry entry-plain"><span>Growth across other accounts</span><span class="amt\${rest < 0 ? ' neg' : ''}">\${signed(rest)}</span></li>\`;
  netEl.innerHTML = \`<span>Change since \${since()}</span><span class="amt total\${change < 0 ? ' neg' : ''}">\${signed(change)}</span>\`;
}
function highlight(i) {
  for (const el of document.querySelectorAll('.mk, .entry[data-entry]')) el.classList.toggle('on', el.dataset.entry === String(i));
}
entryList.addEventListener('pointerover', (e) => highlight(e.target.closest('[data-entry]')?.dataset.entry ?? -1));
entryList.addEventListener('pointerleave', () => highlight(-1));

// The revenue line, drawn as SVG at the plot's real width; numbered marks sit where an entry moved it
const plot = document.querySelector('.trend-plot');
const tip = document.querySelector('.t-tip');
let geo = null;
function drawTrend() {
  const from = 365 - range;
  const W = Math.max(280, Math.round(plot.clientWidth));
  const H = W < 560 ? 220 : 300;
  const pad = { t: 14, r: 72, b: 28, l: 44 };
  const vals = MRR.slice(from);
  const step = [250, 500, 1000, 2000, 2500, 5000].find((s) => (Math.max(...vals) - Math.min(...vals)) / s <= 4) || 10000;
  const lo = Math.floor(Math.min(...vals) / step) * step;
  const hi = Math.max(lo + step, Math.ceil(Math.max(...vals) / step) * step);
  const x = (d) => pad.l + ((d - from) / range) * (W - pad.l - pad.r);
  const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const ticks = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  const short = (v) => \`$\${v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : v}\`;
  const xticks = [];
  if (range === 30) for (let d = 365; d >= from; d -= W < 560 ? 14 : 7) xticks.push([d, fmtDate(dateOf(d))]);
  else for (let d = from; d <= 365; d++) {
    const t = new Date(dateOf(d));
    if (t.getUTCDate() === 1 && (range === 90 || W >= 560 || t.getUTCMonth() % 3 === 0)) xticks.push([d, t.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })]);
  }
  const shown = shownEntries();
  const path = vals.map((v, i) => \`\${i ? 'L' : 'M'}\${x(from + i).toFixed(1)} \${y(v).toFixed(1)}\`).join('');
  const label = \`Monthly recurring revenue went from \${money(MRR[from])} on \${since()} to \${money(MRR[365])} on \${fmtDate(AS_OF)}.\`;
  plot.innerHTML = \`<svg class="trend-svg" viewBox="0 0 \${W} \${H}" width="\${W}" height="\${H}" role="img" aria-label="\${label}">
    <g class="t-grid">\${ticks.map((v) => \`<line x1="\${pad.l}" x2="\${W - pad.r}" y1="\${y(v)}" y2="\${y(v)}" />\`).join('')}</g>
    <g class="t-axis">\${ticks.map((v) => \`<text x="\${pad.l - 8}" y="\${y(v) + 4}" text-anchor="end">\${short(v)}</text>\`).join('')}\${xticks.map(([d, l]) => \`<text x="\${x(d)}" y="\${H - 6}" text-anchor="middle">\${l}</text>\`).join('')}</g>
    <path class="t-line" d="\${path}" />
    <text class="t-end" x="\${x(365) + 10}" y="\${y(MRR[365]) + 4}">\${money(MRR[365])}</text>
    <g class="t-cross" hidden><line y1="\${pad.t}" y2="\${H - pad.b}" /><circle r="4" /></g>
    \${shown.map((e, i) => \`<g class="mk\${e.amount < 0 ? ' neg' : ''}" data-entry="\${i}" aria-hidden="true" transform="translate(\${x(e.day).toFixed(1)} \${y(MRR[e.day]).toFixed(1)})"><rect x="-10" y="-10" width="20" height="20" rx="4" /><text>\${i + 1}</text></g>\`).join('')}
  </svg>\`;
  geo = { from, W, pad, x, y, shown };
}
// Hovering the plot reads off any day; a mark near the pointer lights up its entry
plot.addEventListener('pointermove', (e) => {
  if (!geo) return;
  const { from, W, pad, x, y, shown } = geo;
  const px = e.clientX - plot.getBoundingClientRect().left;
  const d = Math.max(from, Math.min(365, Math.round(from + ((px - pad.l) / (W - pad.l - pad.r)) * range)));
  const cross = plot.querySelector('.t-cross');
  cross.hidden = false;
  cross.querySelector('line').setAttribute('transform', \`translate(\${x(d)} 0)\`);
  cross.querySelector('circle').setAttribute('transform', \`translate(\${x(d)} \${y(MRR[d])})\`);
  tip.innerHTML = \`<span>\${fmtDate(dateOf(d), true)}</span><strong>\${money(MRR[d])}</strong>\`;
  tip.hidden = false;
  tip.style.left = \`\${Math.min(W - 40, Math.max(64, x(d))) + plot.offsetLeft}px\`;
  const near = shown.findIndex((entry) => Math.abs(x(entry.day) - px) < 14);
  highlight(near);
});
plot.addEventListener('pointerleave', () => {
  plot.querySelector('.t-cross')?.setAttribute('hidden', '');
  tip.hidden = true;
  highlight(-1);
});
let lastWidth = 0;
new ResizeObserver(() => {
  if (Math.round(plot.clientWidth) !== lastWidth) { lastWidth = Math.round(plot.clientWidth); drawTrend(); }
}).observe(plot);

for (const b of document.querySelectorAll('[data-range]')) {
  b.addEventListener('click', () => {
    range = Number(b.dataset.range);
    for (const other of document.querySelectorAll('[data-range]')) other.setAttribute('aria-pressed', String(other === b));
    renderFigures();
    renderEntries();
    drawTrend();
  });
}

// Customers: the Prizm data table, fed by the top-bar search
const PLANS = ['Starter', 'Team', 'Business'];
const STATUSES = ['active', 'active', 'active', 'trial', 'past-due'];
const COMPANIES = ['Northwind', 'Harbour Co', 'Contoso', 'Fabrikam', 'Tailspin', 'Litware', 'Proseware', 'Adatum', 'Woodgrove', 'Fourth Coffee', 'Wingtip', 'Alpine Ski', 'Blue Yonder', 'Coho Winery', 'Lucerne', 'Margie Travel', 'Trey Research', 'Wide World', 'VanArsdel', 'Relecloud', 'Humongous', 'Datum', 'Bellows', 'Graphic Design'];
const customers = COMPANIES.map((name, i) => ({
  id: i + 1,
  name,
  plan: PLANS[i % 3],
  status: STATUSES[(i * 7) % 5],
  mrr: [49, 149, 499][i % 3] * (1 + (i % 4)),
  since: \`202\${4 + (i % 3)}-\${String((i % 12) + 1).padStart(2, '0')}-\${String(((i * 5) % 27) + 1).padStart(2, '0')}\`,
}));
const tableRoot = document.getElementById('customer-table');
const table = PrizmDataTable.create(tableRoot, {
  rows: customers,
  pageSize: 10,
  selectable: true,
  columns: [
    { key: 'name', label: 'Customer' },
    { key: 'plan', label: 'Plan' },
    { key: 'status', label: 'Status', render: (v) => \`<span class="status \${v}">\${v === 'past-due' ? 'Past due' : v[0].toUpperCase() + v.slice(1)}</span>\` },
    { key: 'mrr', label: 'MRR', type: 'number', render: (v) => money(v) },
    { key: 'since', label: 'Customer since', render: (v) => fmtDate(Date.parse(v), true) },
  ],
});
const search = document.querySelector('.search input');
function filterCustomers(q) {
  table.filter(q);
  // An empty result says what was searched and offers the way back
  const empty = tableRoot.querySelector('.dt-empty');
  if (empty) empty.innerHTML = \`No customers match “\${esc(q.trim())}”. <button type="button" class="btn clear-search">Clear search</button>\`;
}
search.addEventListener('input', () => {
  if (location.hash !== '#customers') location.hash = '#customers';
  filterCustomers(search.value);
});
tableRoot.addEventListener('click', (e) => {
  if (!e.target.closest('.clear-search')) return;
  search.value = '';
  filterCustomers('');
  search.focus();
});

// Settings: accent, theme and density are design tokens, saved for next time
const ACCENTS = [['Ledger green', '#246a47', '#87b89b'], ['Ink blue', '#39659b', '#89aedd'], ['Graphite', '#3d4440', '#c3c9c5'], ['Brass', '#7a5a12', '#d2b26a']];
let prefs = { accent: ACCENTS[0][0], theme: 'system', density: 'comfortable' };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem('ledgerline-prefs') || '{}') }; } catch {}
if (!ACCENTS.some(([name]) => name === prefs.accent)) prefs.accent = ACCENTS[0][0];
const swatches = document.querySelector('.swatches');
swatches.innerHTML = ACCENTS.map(([name, light]) => \`<button type="button" role="radio" aria-label="\${name}" data-accent="\${name}" style="background:\${light}"></button>\`).join('');
const prefersDark = matchMedia('(prefers-color-scheme: dark)');
function applyPrefs() {
  // A theme change swaps every colour at once: no colour transitions for that frame
  root.classList.add('pz-instant');
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('pz-instant')));
  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && prefersDark.matches);
  const [, light, darkTone] = ACCENTS.find(([name]) => name === prefs.accent);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.density = prefs.density;
  root.style.setProperty('--pz-accent', dark ? darkTone : light);
  root.style.setProperty('--pz-focus', dark ? darkTone : light);
  for (const b of swatches.children) b.setAttribute('aria-checked', String(b.dataset.accent === prefs.accent));
  for (const b of document.querySelectorAll('[data-theme]')) b.setAttribute('aria-checked', String(b.dataset.theme === prefs.theme));
  for (const b of document.querySelectorAll('[data-density]')) b.setAttribute('aria-checked', String(b.dataset.density === prefs.density));
  try { localStorage.setItem('ledgerline-prefs', JSON.stringify(prefs)); } catch {}
}
prefersDark.addEventListener('change', applyPrefs);
swatches.addEventListener('click', (e) => { const b = e.target.closest('[data-accent]'); if (b) { prefs.accent = b.dataset.accent; applyPrefs(); } });
for (const b of document.querySelectorAll('[data-theme]')) b.addEventListener('click', () => { prefs.theme = b.dataset.theme; applyPrefs(); });
for (const b of document.querySelectorAll('[data-density]')) b.addEventListener('click', () => { prefs.density = b.dataset.density; applyPrefs(); });
// Radio groups move with the arrow keys
for (const group of document.querySelectorAll('[role="radiogroup"]')) {
  group.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const radios = [...group.querySelectorAll('[role="radio"]')];
    const i = radios.indexOf(document.activeElement);
    const next = radios[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + radios.length) % radios.length];
    e.preventDefault();
    next.focus();
    next.click();
  });
}

// The settings form checks on submit, then again on every keystroke once a field has been flagged
const form = document.querySelector('.settings');
const problem = (input) => !input.value.trim() || (input.type === 'email' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(input.value.trim()));
function check(input) {
  const bad = problem(input);
  input.setAttribute('aria-invalid', String(bad));
  document.getElementById(input.getAttribute('aria-describedby')).hidden = !bad;
  return !bad;
}
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const inputs = [...form.querySelectorAll('input[required]')];
  const results = inputs.map(check);
  const first = inputs[results.indexOf(false)];
  if (first) { first.focus(); return; }
  for (const input of inputs) input.value = input.value.trim();
  PrizmToast.success('Settings saved');
});
PrizmToast.configure({ position: 'bottom-right' }); // away from the top bar's buttons
document.querySelector('.new-invoice').addEventListener('click', () => PrizmToast.info('New invoice', 'Wire this button to your invoice form in app.js.'));

// Pages: the hash picks one; the phone menu closes after a choice
const toggle = document.querySelector('.side-toggle');
const nav = document.getElementById('side-nav');
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  nav.toggleAttribute('data-open', open);
});
const TITLES = { overview: 'Overview', customers: 'Customers', settings: 'Settings' };
function route() {
  const page = location.hash.slice(1) in TITLES ? location.hash.slice(1) : 'overview';
  for (const s of document.querySelectorAll('.page')) s.hidden = s.dataset.page !== page;
  for (const a of nav.querySelectorAll('a')) {
    if (a.dataset.page === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  document.querySelector('.page-title').textContent = TITLES[page];
  toggle.setAttribute('aria-expanded', 'false');
  nav.removeAttribute('data-open');
  if (page === 'overview') drawTrend();
}
addEventListener('hashchange', route);
applyPrefs();
renderFigures();
renderEntries();
route();`,
      "README.md": `# Ledgerline, a SaaS dashboard

A dashboard for a subscription business, built on one idea: every figure has a date and a reason. The overview shows monthly recurring revenue as a line, and each jump in it is a numbered entry ("Jun 1, annual prices raised 10%, +$1,310"). The entries, plus the growth nobody booked, add up to the change shown on the lead figure, closed with a ledger's double rule. There is also a customers table and a settings page that changes the design tokens live. Plain HTML, CSS and JavaScript; the table and the toasts are the tested Prizm components, included in \`app.js\`.

## Run it

Open \`index.html\`. The URL hash switches pages (\`#overview\`, \`#customers\`, \`#settings\`).

## Connect your data

Everything on screen comes from the sample data at the top of \`app.js\`:

- \`MRR\`: revenue for each of the last 366 days (day 365 is "today", set by \`AS_OF\`).
- \`ENTRIES\`: the events that moved it, each with a date, a sentence and the amount.
- \`PERIODS\`: customer counts, churn and trial conversion at the start of each period and now.
- \`customers\`: rows for the table.

Load your own numbers in the same shapes, then call \`renderFigures()\`, \`renderEntries()\`, \`drawTrend()\` and \`table.setRows(rows)\`. The "Sample figures to Dec 1, 2026" line above the figures is in \`index.html\`; change or remove it once the data is real.

## Design tokens

Colours, radius, font and spacing are CSS custom properties at the top of \`styles.css\`, with a dark set under \`:root[data-theme="dark"]\`. Surfaces are near-grey on purpose: the figures and the line carry the colour. Red ink (\`--pz-red\`) marks money that went out and nothing else. The double rule (\`.total\`) goes under totals only.

The Settings page changes tokens at runtime: the accent (each has a light and a dark tone in \`ACCENTS\`), light, dark or system theme, and comfortable or compact density, saved in \`localStorage\`. To add a token, define it in \`:root\` (and in the dark block if it changes), then use \`var(--your-token)\`.

## What is built in

- Sidebar that turns into a menu on phones, with the current page marked.
- Revenue line for 30 days, 90 days or 12 months; hover it to read any day, hover an entry to find it on the line.
- Sortable, paged customer table with row selection, filtered by the top-bar search, with a way back from an empty search.
- Settings form that checks on submit, puts the message beside the field and focuses the first problem.
- Radio groups that move with the arrow keys, and toasts.`,
    },
  },
  {
    id: "developer-portfolio-website",
    title: "Developer Portfolio Website",
    label: "Developer Portfolio - Prizm",
    category: 'template',
    description: "Personal portfolio template with project galleries, skills, experience, contact sections, and responsive layouts.",
    tagline: "A one-page portfolio with projects, skills, experience and a contact form.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2000,
    priceDisplay: '$20',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["portfolio", "personal-site", "responsive"],
    previewColors: ["#0D6566", "#F6F7F6", "#141716"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Adaeze Nwosu, backend engineer</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap top-row">
    <a class="brand" href="#home">Adaeze Nwosu</a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav id="site-nav" class="nav" aria-label="Main">
      <a href="#projects">Projects</a>
      <a href="#changelog">Changelog</a>
      <a href="#contact">Contact</a>
      <button class="theme" type="button" aria-label="Switch to dark theme">Dark</button>
    </nav>
  </div>
</header>

<main id="main">
  <section id="home" class="hero wrap">
    <div class="hero-text">
      <h1>I keep payment and tracking systems running.</h1>
      <p class="lede">Backend engineer in Lagos. Go, TypeScript and PostgreSQL, and the on-call rota that comes with them.</p>
      <div class="actions">
        <a class="btn btn-primary" href="#projects">See the work</a>
        <a class="btn" href="#contact">Get in touch</a>
      </div>
    </div>
    <figure class="hero-photo">
      <img src="images/hero.jpg" alt="A phone held over an open notebook and a laptop on a desk" width="1280" height="853" />
    </figure>
  </section>

  <!-- Each project carries data-tags; the filter shows the projects whose tags match -->
  <section id="projects" class="wrap section" aria-labelledby="projects-title">
    <div class="section-head">
      <h2 id="projects-title">Projects</h2>
      <div class="filters" role="group" aria-label="Filter projects">
        <button type="button" class="chip" aria-pressed="true" data-filter="all">All</button>
        <button type="button" class="chip" aria-pressed="false" data-filter="go">Go</button>
        <button type="button" class="chip" aria-pressed="false" data-filter="typescript">TypeScript</button>
        <button type="button" class="chip" aria-pressed="false" data-filter="rust">Rust</button>
      </div>
    </div>
    <p class="filter-status" aria-live="polite"></p>
    <div class="projects">
      <article class="project" data-tags="go typescript">
        <img src="images/project-servers.jpg" alt="Server racks lit by rows of status lights" width="1280" height="853" loading="lazy" />
        <div class="project-body">
          <h3>Fleet Monitor</h3>
          <p>A status board for a few hundred servers: health checks every 30 seconds, alerts routed to whoever is on call, and a weekly uptime report.</p>
          <p class="stack">Go, TypeScript, PostgreSQL</p>
          <p class="links"><a href="#">Read the write-up</a> <a href="#">Source</a></p>
        </div>
      </article>
      <article class="project" data-tags="rust">
        <img src="images/project-audio.jpg" alt="A small audio interface glowing on a dark desk" width="1280" height="853" loading="lazy" />
        <div class="project-body">
          <h3>Tape Loop</h3>
          <p>An audio plugin that adds tape wobble and hiss with three controls. A weekend project that outgrew the weekend.</p>
          <p class="stack">Rust, DSP, VST3</p>
          <p class="links"><a href="#">Read the write-up</a> <a href="#">Source</a></p>
        </div>
      </article>
      <article class="project" data-tags="typescript">
        <img src="images/project-arcade.jpg" alt="An arcade joystick and buttons on a dark cabinet" width="1280" height="1280" loading="lazy" />
        <div class="project-body">
          <h3>Pixel Cabinet</h3>
          <p>A game launcher for home arcade cabinets, driven entirely by joystick, with save states kept in the cloud.</p>
          <p class="stack">TypeScript, Electron, SQLite</p>
          <p class="links"><a href="#">Read the write-up</a> <a href="#">Source</a></p>
        </div>
      </article>
    </div>
  </section>

  <!-- Experience, written the way a project keeps its changelog: newest release first -->
  <section id="changelog" class="wrap section" aria-labelledby="changelog-title">
    <h2 id="changelog-title">Changelog</h2>
    <ol class="releases">
      <li class="release">
        <p class="version"><span>2023</span> to now</p>
        <div>
          <h3>Senior engineer, Northwind Logistics</h3>
          <dl class="changes">
            <dt>Changed</dt><dd>Moved the tracking platform from one server to a fleet of twelve, with no downtime during the move.</dd>
            <dt>Fixed</dt><dd>Page load on the tracking page, from four seconds to under one.</dd>
            <dt>Added</dt><dd>A runbook for every alert, so a new person on call knows what to do at 3 a.m.</dd>
          </dl>
        </div>
      </li>
      <li class="release">
        <p class="version"><span>2020</span> to 2023</p>
        <div>
          <h3>Engineer, Harbour Pay</h3>
          <dl class="changes">
            <dt>Added</dt><dd>The merchant dashboard and the payouts service behind it.</dd>
            <dt>Changed</dt><dd>Ran the on-call rotation for two years and halved the pages it sent.</dd>
          </dl>
        </div>
      </li>
      <li class="release">
        <p class="version"><span>2018</span> to 2020</p>
        <div>
          <h3>Freelance developer</h3>
          <dl class="changes">
            <dt>Added</dt><dd>Websites and small tools for shops and studios around Lagos.</dd>
          </dl>
        </div>
      </li>
    </ol>
    <dl class="skills">
      <div><dt>Languages</dt><dd>Go, TypeScript, Rust, SQL</dd></div>
      <div><dt>Back end</dt><dd>PostgreSQL, queues and workers, REST and gRPC</dd></div>
      <div><dt>Operations</dt><dd>Docker, Terraform, monitoring, on-call</dd></div>
      <div><dt>Front end</dt><dd>React, accessible HTML and CSS</dd></div>
    </dl>
  </section>

  <section id="contact" class="wrap section contact" aria-labelledby="contact-title">
    <div>
      <h2 id="contact-title">Get in touch</h2>
      <p class="contact-lede">Open to senior and lead backend roles, and to a few freelance projects a year.</p>
      <p class="email-row">
        <a href="mailto:hello@example.com">hello@example.com</a>
        <button type="button" class="btn btn-small copy-email" data-email="hello@example.com">Copy</button>
      </p>
      <img class="contact-photo" src="images/desk.jpg" alt="A lime green stapler on a pale grey desk" width="1280" height="960" loading="lazy" />
    </div>
    <form class="form" novalidate>
      <div class="field">
        <label for="c-name">Name</label>
        <input id="c-name" name="name" autocomplete="name" required />
        <p class="error" id="c-name-error" hidden></p>
      </div>
      <div class="field">
        <label for="c-email">Email</label>
        <input id="c-email" name="email" type="email" autocomplete="email" required />
        <p class="error" id="c-email-error" hidden></p>
      </div>
      <div class="field">
        <label for="c-message">Message</label>
        <textarea id="c-message" name="message" rows="5" required></textarea>
        <p class="error" id="c-message-error" hidden></p>
      </div>
      <button class="btn btn-primary" type="submit">Send message</button>
      <p class="form-status" role="status"></p>
    </form>
  </section>
</main>

<footer class="foot wrap">
  <p>© <span class="year">2026</span> Adaeze Nwosu</p>
  <p class="credits">Photos: <a href="https://commons.wikimedia.org/wiki/File:Young_businesswoman_holding_her_smartphone_in_the_home_office.jpg">Shixart1985</a> (CC BY 2.0), <a href="https://commons.wikimedia.org/wiki/File:NOIRLab_HQ_Server_Racks_(6V6A0395-CC).jpg">NOIRLab/NSF/AURA/T. Slovinský</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Home_recording_controller_closeup._(51294794826).jpg">Nenad Stojkovic</a> (CC BY 2.0), <a href="https://commons.wikimedia.org/wiki/File:Arcade_(8409657650).jpg">Faruk Ateş from Vancouver & SF</a> (CC BY 2.0), <a href="https://commons.wikimedia.org/wiki/File:A_green_stapler.jpg">Jiafei Slay Queen</a> (CC0), via Wikimedia Commons.</p>
</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Adaeze Nwosu. Concept: a backend engineer's site, written the way her projects keep their changelogs.
   Experience is a list of releases, newest first, each with what it added, changed and fixed. One teal ink on
   a grey that leans toward it; light by default, dark follows the system or the toggle. Change the tokens to rebrand. */
:root {
  --pz-bg: #f6f7f6;
  --pz-surface: #fcfdfc;
  --pz-text: #141716;
  --pz-muted: #55595b;
  --pz-rule: rgb(20 23 22 / 0.1);
  --pz-field: #848a88;
  --pz-accent: #0d6566;
  --pz-on-accent: #ffffff;
  --pz-error: #a8352e;
  --pz-focus: #0d6566;
  --pz-radius: 6px;
  --pz-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pz-body: "Golos Text", system-ui, sans-serif;
  --pz-mono: ui-monospace, Menlo, Consolas, monospace;
  --pz-wrap: 72rem;
  color-scheme: light;
}
:root[data-theme="dark"] {
  --pz-bg: #141716;
  --pz-surface: #1b1f1e;
  --pz-text: #eef1f0;
  --pz-muted: #a3a9a7;
  --pz-rule: rgb(238 241 240 / 0.1);
  --pz-field: #737c7a;
  --pz-accent: #63b9b6;
  --pz-on-accent: #141716;
  --pz-error: #ef8f86;
  --pz-focus: #63b9b6;
  color-scheme: dark;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 400 17px/1.6 var(--pz-body); -webkit-font-smoothing: antialiased; }
h1, h2, h3, p { margin: 0; }
h1, h2, h3 { font-weight: 600; line-height: 1.15; overflow-wrap: break-word; min-width: 0; }
a { color: inherit; text-underline-offset: 4px; }
.wrap { width: min(100% - 40px, var(--pz-wrap)); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 10; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-bg); }
.skip:focus { top: 12px; }

/* Header: links fold behind a button on phones */
.top { position: sticky; top: 0; z-index: 5; background: var(--pz-bg); border-bottom: 1px solid var(--pz-rule); }
.top-row { display: flex; align-items: center; justify-content: space-between; min-height: 64px; }
.brand { font-weight: 600; text-decoration: none; }
.nav { display: flex; align-items: center; gap: 24px; }
.nav a { color: var(--pz-muted); text-decoration: none; }
.nav a[aria-current="true"] { color: var(--pz-text); text-decoration: underline; text-decoration-color: var(--pz-accent); text-decoration-thickness: 2px; }
.theme, .nav-toggle { min-height: 36px; padding: 0 14px; border: 1px solid var(--pz-rule); border-radius: var(--pz-radius); background: transparent; font: inherit; font-size: 15px; cursor: pointer; }
.nav-toggle { display: none; }
@media (max-width: 720px) {
  .nav-toggle { display: inline-flex; align-items: center; }
  .nav { position: absolute; inset: 64px 0 auto; display: none; flex-direction: column; align-items: flex-start; gap: 16px; padding: 16px 20px 24px; background: var(--pz-bg); border-bottom: 1px solid var(--pz-rule); }
  .nav[data-open] { display: flex; }
}

/* Buttons */
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: transparent; font: inherit; font-weight: 500; text-decoration: none; cursor: pointer; transition: transform 150ms var(--pz-ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
.btn-primary { border-color: transparent; background: var(--pz-accent); color: var(--pz-on-accent); }
.btn-small { min-height: 32px; padding: 0 12px; font-size: 15px; }
.btn:disabled { opacity: 0.6; cursor: progress; transform: none; }
@media (hover: hover) and (pointer: fine) {
  .nav a:hover { color: var(--pz-text); }
  .btn:hover { background: color-mix(in oklch, var(--pz-text) 6%, transparent); }
  .btn-primary:hover { background: color-mix(in oklch, var(--pz-accent) 86%, var(--pz-text)); }
  .theme:hover, .nav-toggle:hover, .chip:hover { background: color-mix(in oklch, var(--pz-text) 6%, transparent); }
}

/* Hero */
.hero { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 56px; align-items: center; padding-block: 64px 56px; }
.hero h1 { max-width: 14ch; font-size: clamp(40px, 5vw, 64px); letter-spacing: -0.022em; text-wrap: balance; }
.lede { max-width: 36ch; margin: 20px 0 32px; color: var(--pz-muted); font-size: 20px; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; }
.hero-photo { margin: 0; }
.hero-photo img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--pz-radius); }

/* Sections */
.section { padding-block: 72px; border-top: 1px solid var(--pz-rule); }
.section h2 { margin-bottom: 32px; font-size: clamp(28px, 3vw, 36px); letter-spacing: -0.01em; }
.section-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 16px; }
.section-head h2 { margin-bottom: 0; }
/* Filter: one segmented control */
.filters { display: inline-flex; gap: 2px; padding: 2px; border-radius: calc(var(--pz-radius) + 2px); background: color-mix(in oklch, var(--pz-text) 7%, transparent); }
.chip { min-height: 34px; padding: 0 14px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-muted); font: inherit; font-size: 15px; font-weight: 500; cursor: pointer; }
.chip[aria-pressed="true"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: 0 0 0 1px var(--pz-rule), 0 1px 2px rgb(20 23 22 / 0.08); }
.filter-status { min-height: 1.6em; margin: 16px 0 8px; color: var(--pz-muted); font-size: 15px; }

.projects { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 32px 24px; }
.project { display: flex; flex-direction: column; gap: 16px; }
.project[hidden] { display: none; }
.project img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; border-radius: var(--pz-radius); }
.project-body { display: flex; flex: 1; flex-direction: column; gap: 8px; }
.project h3 { font-size: 20px; }
.project-body p { color: var(--pz-muted); }
.project-body .stack { color: var(--pz-text); font-size: 15px; }
.links { display: flex; gap: 20px; margin-top: auto; padding-top: 4px; }
.links a { color: var(--pz-accent); font-weight: 500; }

/* Changelog: each job is a release, newest first */
.releases { display: grid; max-width: 52rem; margin: 0; padding: 0; list-style: none; }
.release { display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: 8px 32px; padding-block: 24px; border-top: 1px solid var(--pz-rule); }
.release:first-child { border-top: 0; padding-top: 0; }
.version { color: var(--pz-muted); font-size: 15px; }
.version span { display: block; color: var(--pz-text); font-family: var(--pz-mono); font-size: 20px; font-variant-numeric: tabular-nums; }
.release h3 { margin-bottom: 12px; font-size: 20px; }
.changes { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr); gap: 8px 16px; margin: 0; }
.changes dt { color: var(--pz-accent); font-family: var(--pz-mono); font-size: 15px; line-height: 1.75; }
.changes dd { margin: 0; color: var(--pz-muted); }
.skills { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 24px 32px; margin: 48px 0 0; padding-top: 32px; border-top: 1px solid var(--pz-rule); }
.skills dt { font-weight: 600; }
.skills dd { margin: 4px 0 0; color: var(--pz-muted); }

/* Contact */
.contact { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 56px; }
.contact-lede { color: var(--pz-muted); }
.email-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 16px; font-size: 20px; }
.contact-photo { width: 100%; margin-top: 32px; aspect-ratio: 16 / 10; object-fit: cover; border-radius: var(--pz-radius); }
.form { display: grid; align-content: start; gap: 20px; }
.field { display: grid; gap: 6px; }
.field label { font-weight: 500; }
.field input, .field textarea { width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); color: inherit; font: inherit; }
.field [aria-invalid="true"] { border-color: var(--pz-error); }
.error { color: var(--pz-error); font-size: 15px; }
.form-status { min-height: 1.6em; }
.form .btn-primary { justify-self: start; }

.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding-block: 32px 48px; border-top: 1px solid var(--pz-rule); color: var(--pz-muted); font-size: 14px; }
.credits { max-width: 60ch; }

@media (prefers-reduced-motion: reduce) {
  .btn { transition: none; }
}
@media (max-width: 860px) {
  .hero { grid-template-columns: minmax(0, 1fr); gap: 32px; padding-top: 40px; }
  .hero-photo img { aspect-ratio: 16 / 10; }
  .contact { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .release { grid-template-columns: minmax(0, 1fr); }
  .changes { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .changes dd { margin-bottom: 8px; }
  .field input, .field textarea { font-size: 16px; }
}`,
      "app.js": `// Adaeze Nwosu, a developer portfolio: theme toggle, phone menu, current-section link, project filter, contact form.
const root = document.documentElement;

// Theme: the visitor's choice is remembered; without one, follow the system setting
const themeButton = document.querySelector('.theme');
function applyTheme(theme) {
  root.dataset.theme = theme;
  themeButton.textContent = theme === 'dark' ? 'Light' : 'Dark';
  themeButton.setAttribute('aria-label', \`Switch to \${theme === 'dark' ? 'light' : 'dark'} theme\`);
}
let saved = null;
try { saved = localStorage.getItem('portfolio-theme'); } catch {}
applyTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeButton.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('portfolio-theme', next); } catch {}
});

// Phone menu: a disclosure button; Escape or choosing a link closes it
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.toggleAttribute('data-open', open);
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
});

// The nav link for the section in view is marked current
const links = [...nav.querySelectorAll('a[href^="#"]')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of links) {
        if (link.hash === \`#\${entry.target.id}\`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const link of links) {
    const section = document.querySelector(link.hash);
    if (section) observer.observe(section);
  }
}

// Project filter: one tag at a time, announced for screen readers
const chips = [...document.querySelectorAll('.chip')];
const projects = [...document.querySelectorAll('.project')];
const status = document.querySelector('.filter-status');
function filterProjects(tag) {
  let shown = 0;
  for (const project of projects) {
    const match = tag === 'all' || project.dataset.tags.split(' ').includes(tag);
    project.hidden = !match;
    if (match) shown += 1;
  }
  for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.filter === tag));
  status.textContent = tag === 'all' ? '' : \`\${shown} \${shown === 1 ? 'project' : 'projects'} shown\`;
}
for (const chip of chips) chip.addEventListener('click', () => filterProjects(chip.dataset.filter));

// Copy email
const copy = document.querySelector('.copy-email');
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.email);
    copy.textContent = 'Copied';
  } catch {
    copy.textContent = 'Press Ctrl+C';
  }
  setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
});

// Contact form: checks each field, then hands the data to sendMessage (see README to connect it)
const form = document.querySelector('.form');
const formStatus = document.querySelector('.form-status');
const rules = {
  name: (v) => (v ? '' : 'Enter your name.'),
  email: (v) => (!v ? 'Enter your email address.' : /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v) ? '' : 'Enter an email address like name@example.com.'),
  message: (v) => (v.length >= 10 ? '' : 'Write at least a sentence (10 characters).'),
};
function check(field) {
  const message = rules[field.name](field.value.trim());
  const error = document.getElementById(\`\${field.id}-error\`);
  error.textContent = message;
  error.hidden = !message;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  if (message) field.setAttribute('aria-describedby', error.id);
  else field.removeAttribute('aria-describedby');
  return !message;
}
for (const field of form.elements) {
  if (rules[field.name]) field.addEventListener('blur', () => { if (field.value) check(field); });
}
async function sendMessage(data) {
  // Replace with a real request, e.g. fetch('https://your-endpoint', { method: 'POST', body: data })
  await new Promise((resolve) => setTimeout(resolve, 600));
  return data;
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fields = [...form.elements].filter((el) => rules[el.name]);
  const results = fields.map(check);
  const firstBad = fields[results.indexOf(false)];
  if (firstBad) { firstBad.focus(); return; }
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  formStatus.textContent = 'Sending…';
  try {
    await sendMessage(new FormData(form));
    form.reset();
    formStatus.textContent = 'Thanks. Your message is on its way, and I reply within two working days.';
  } catch {
    formStatus.textContent = 'That did not send. Check your connection and try again.';
  } finally {
    button.disabled = false;
  }
});

for (const el of document.querySelectorAll('.year')) el.textContent = String(new Date().getFullYear());`,
      "README.md": `# A developer portfolio

A one-page portfolio for a backend engineer: hero, filterable projects, experience written as a changelog (each job a release, with what it added, changed and fixed), skills and a contact form. Plain HTML, CSS and JavaScript, no build step.

## Run it

Open \`index.html\` in a browser, or serve the folder with any static host (GitHub Pages, Netlify, Cloudflare Pages).

## Make it yours

- **Text:** every word is in \`index.html\`. Replace the sample name, role, projects and jobs.
- **Colours and fonts:** change the tokens at the top of \`styles.css\` (\`--pz-accent\`, \`--pz-bg\` and so on). The dark theme has its own block below.
- **Projects:** copy an \`<article class="project">\` block. \`data-tags\` lists the filters it appears under, separated by spaces; add a matching filter button with the same \`data-filter\` value.
- **Changelog:** each job is an \`<li class="release">\`. Use \`Added\`, \`Changed\` and \`Fixed\` the way a changelog does, one line each.
- **Contact form:** \`sendMessage\` in \`app.js\` only waits and pretends. Point it at your form service or API (Formspree, Basin, your own endpoint) and keep the checks as they are.

## What is built in

- Light and dark themes, following the system until the visitor picks one (remembered in \`localStorage\`).
- Phone menu with Escape to close, and the current section marked in the menu as you scroll.
- Project filter announced to screen readers; form errors shown next to each field and linked with \`aria-describedby\`.
- Skip link, visible keyboard focus, and reduced motion respected.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/hero.jpg\` | Hero, beside the headline | Portrait 4:5, at least 1200 x 1500 |
| \`images/project-servers.jpg\` | First project card | Landscape 3:2, at least 900 x 600 |
| \`images/project-audio.jpg\` | Second project card | Landscape 3:2, at least 900 x 600 |
| \`images/project-arcade.jpg\` | Third project card | Landscape 3:2, at least 900 x 600 |
| \`images/desk.jpg\` | Contact section, under the email | Landscape 16:10, at least 1200 x 750 |

**To swap a photo:** save yours over the old file with the same name (for example \`images/hero.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/hero.jpg\`: a hand holding a phone over an open notebook and laptop on a home desk. By Shixart1985, CC BY 2.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Young_businesswoman_holding_her_smartphone_in_the_home_office.jpg
- \`images/project-servers.jpg\`: dark server racks glowing with rows of blue, red and green status lights. By NOIRLab/NSF/AURA/T. Slovinský, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:NOIRLab_HQ_Server_Racks_(6V6A0395-CC).jpg
- \`images/project-audio.jpg\`: a small audio interface glowing in the dark on a producer's desk, keyboard beside. By Nenad Stojkovic, CC BY 2.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Home_recording_controller_closeup._(51294794826).jpg
- \`images/project-arcade.jpg\`: a black arcade joystick and red and white buttons on a dark cabinet. By Faruk Ateş from Vancouver & SF, CC BY 2.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Arcade_(8409657650).jpg
- \`images/desk.jpg\`: a lime green stapler on a pale grey desk with a soft shadow. By Jiafei Slay Queen, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:A_green_stapler.jpg
`,
    },
    assets: ["images/hero.jpg", "images/project-servers.jpg", "images/project-audio.jpg", "images/project-arcade.jpg", "images/desk.jpg"],
  },
  {
    id: "e-commerce-storefront",
    title: "E-Commerce Storefront",
    label: "Storefront - Prizm",
    category: 'template',
    description: "Complete storefront interface with product listings, filtering, product details, shopping cart, and checkout layouts.",
    tagline: "A shop with filters, product pages, a cart and a three-step checkout.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 3500,
    priceDisplay: '$35',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["ecommerce", "shop", "cart", "checkout"],
    previewColors: ["#2F3E74", "#F4F3EF", "#1F2024"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Field &amp; Thread</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Petrona:wght@500;600&family=Karla:wght@400;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <div class="wrap bar-row">
    <a class="brand" href="#/">Field &amp; Thread</a>
    <nav class="bar-nav" aria-label="Main">
      <a href="#/">Shop</a>
      <a href="#/category/wear">Wear</a>
      <a href="#/category/home">Home</a>
    </nav>
    <button class="cart-button" type="button" aria-haspopup="dialog">
      Cart <span class="cart-count" aria-hidden="true">0</span><span class="pz-visually-hidden cart-label">, empty</span>
    </button>
  </div>
</header>

<main id="main">
  <!-- Shop: hero, filters and the product grid -->
  <section class="view" data-view="shop">
    <div class="hero">
      <img class="hero-img" src="images/hero.jpg" alt="Leather tools, shears, thread and a buckle laid on a wooden block" width="1280" height="850" />
      <div class="hero-copy wrap">
        <h1>Made to be kept, and mended.</h1>
        <p>Leather, brass and paper goods from small workshops.</p>
        <a class="btn btn-primary" href="#products">Shop the collection</a>
      </div>
    </div>

    <div class="wrap shop" id="products">
      <div class="toolbar">
        <h2 class="shop-title">All goods</h2>
        <label class="search">
          <span class="pz-visually-hidden">Search products</span>
          <input type="search" placeholder="Search products" autocomplete="off" />
        </label>
      </div>
      <div class="filter-row">
        <div class="seg" role="group" aria-label="Category">
          <button type="button" aria-pressed="true" data-cat="all">All</button>
          <button type="button" aria-pressed="false" data-cat="wear">Wear</button>
          <button type="button" aria-pressed="false" data-cat="home">Home</button>
          <button type="button" aria-pressed="false" data-cat="care">Care</button>
          <button type="button" aria-pressed="false" data-cat="camera">Camera</button>
        </div>
        <div class="seg" role="group" aria-label="Price">
          <button type="button" aria-pressed="true" data-price="all">Any price</button>
          <button type="button" aria-pressed="false" data-price="0-50">Under $50</button>
          <button type="button" aria-pressed="false" data-price="50-200">$50 to $200</button>
          <button type="button" aria-pressed="false" data-price="200-">$200 and up</button>
        </div>
        <div class="seg" role="group" aria-label="Sort">
          <button type="button" aria-pressed="true" data-sort="featured">Featured</button>
          <button type="button" aria-pressed="false" data-sort="low">Price low to high</button>
          <button type="button" aria-pressed="false" data-sort="high">Price high to low</button>
        </div>
      </div>
      <p class="result-count" aria-live="polite"></p>
      <ul class="grid" role="list"></ul>
    </div>
  </section>

  <!-- Product page -->
  <section class="view wrap product-view" data-view="product" hidden>
    <p class="crumbs"><a href="#/">Shop</a> <span aria-hidden="true">/</span> <span class="crumb-name"></span></p>
    <div class="product">
      <img class="product-img" alt="" width="1280" height="960" />
      <div class="product-info">
        <h1 class="product-name"></h1>
        <p class="product-price"></p>
        <p class="product-desc"></p>
        <div class="variants" role="group" aria-label="Option"></div>
        <div class="buy-row">
          <div class="qty" role="group" aria-label="Quantity">
            <button type="button" class="qty-less" aria-label="One fewer">−</button>
            <output class="qty-value" aria-live="polite">1</output>
            <button type="button" class="qty-more" aria-label="One more">+</button>
          </div>
          <button type="button" class="btn btn-primary add-to-cart">Add to cart</button>
        </div>
        <ul class="product-notes">
          <li>Free shipping on orders over $150</li>
          <li>Returns within 30 days</li>
        </ul>
      </div>
    </div>
  </section>

  <!-- Checkout: three steps on one page -->
  <section class="view wrap checkout-view" data-view="checkout" hidden>
    <h1>Checkout</h1>
    <ol class="steps" aria-label="Checkout steps">
      <li data-step="1" aria-current="step">Details</li>
      <li data-step="2">Delivery</li>
      <li data-step="3">Review</li>
    </ol>
    <div class="checkout">
      <form class="checkout-form" novalidate>
        <fieldset data-step="1">
          <legend>Your details</legend>
          <div class="field"><label for="co-name">Full name</label><input id="co-name" name="name" autocomplete="name" required /></div>
          <div class="field"><label for="co-email">Email</label><input id="co-email" name="email" type="email" autocomplete="email" required /></div>
          <div class="field"><label for="co-address">Street address</label><input id="co-address" name="address" autocomplete="street-address" required /></div>
          <div class="two">
            <div class="field"><label for="co-city">City</label><input id="co-city" name="city" autocomplete="address-level2" required /></div>
            <div class="field"><label for="co-postcode">Postcode</label><input id="co-postcode" name="postcode" autocomplete="postal-code" required /></div>
          </div>
        </fieldset>
        <fieldset data-step="2" hidden>
          <legend>Delivery</legend>
          <label class="option"><input type="radio" name="delivery" value="standard" checked /> <span><strong>Standard</strong>, 3 to 5 working days</span> <span class="option-price" data-ship="standard"></span></label>
          <label class="option"><input type="radio" name="delivery" value="express" /> <span><strong>Express</strong>, next working day</span> <span class="option-price">$15.00</span></label>
        </fieldset>
        <fieldset data-step="3" hidden>
          <legend>Review and pay</legend>
          <dl class="review"></dl>
          <p class="pay-note">Payment opens on your payment provider's secure page (see README). This template never asks for card numbers itself.</p>
        </fieldset>
        <p class="form-error" role="alert"></p>
        <div class="step-buttons">
          <button type="button" class="btn back" hidden>Back</button>
          <button type="submit" class="btn btn-primary next">Continue</button>
        </div>
      </form>
      <aside class="summary" aria-label="Order summary">
        <h2>Your order</h2>
        <ul class="summary-lines" role="list"></ul>
        <dl class="totals"></dl>
      </aside>
    </div>
  </section>

  <section class="view wrap done-view" data-view="done" hidden>
    <h1>Thank you. Your order is in.</h1>
    <p class="done-text"></p>
    <a class="btn btn-primary" href="#/">Keep shopping</a>
  </section>
</main>

<!-- Cart drawer -->
<dialog class="drawer" aria-labelledby="cart-title">
  <div class="drawer-head">
    <h2 id="cart-title">Your cart</h2>
    <button type="button" class="close" aria-label="Close cart">×</button>
  </div>
  <p class="ship-note"></p>
  <ul class="cart-lines" role="list"></ul>
  <div class="drawer-foot">
    <dl class="totals"></dl>
    <a class="btn btn-primary checkout-link" href="#/checkout">Checkout</a>
  </div>
</dialog>

<footer class="foot">
  <div class="wrap">
    <p>Field &amp; Thread is a sample shop. Every product, price and name here is placeholder content.</p>
    <p class="credits">Photos: <a href="https://commons.wikimedia.org/wiki/File:Leather_working_tools_(DSC08329).jpg">Trougnouf (Benoit Brummer), Les cuirs d'Agathe</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Eyeglasses_(AM_71518-7).jpg">Unknown</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Mens%27_ballroom_shoes,_Eurodance_CZ.jpg">Martin Kozák</a> (Public domain), <a href="https://commons.wikimedia.org/wiki/File:Boots_of_a_man.jpg">W.carter</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Solex_99_30_padlock_with_keys_(DSCF2659).jpg">Trougnouf</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:12in-Vinyl-LP-Record-Angle.jpg">Evan-Amos</a> (Public domain), <a href="https://commons.wikimedia.org/wiki/File:Olympia_Simplex.jpg">Sammlung der Medien und Wissenschaft</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Photographic_lenses_and_tubes_2025.jpg">Carlos Valenzuela Montuy</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Rosemary_Oil_in_a_bottle_and_rosemary_herb.jpg">formulatehealth</a> (CC BY 2.0), via Wikimedia Commons.</p>
  </div>
</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Tokens: change these to rebrand */
:root {
  --pz-bg: #f4f3ef;
  --pz-surface: #fcfcfa;
  --pz-sunk: #e9e8e3;
  --pz-text: #1f2024;
  --pz-muted: #5d5f66;
  --pz-rule: rgb(31 32 36 / 0.12);
  --pz-accent: #2f3e74;
  --pz-on-accent: #ffffff;
  --pz-error: #a5221c;
  --pz-success: #2e6b3f;
  --pz-focus: #2f3e74;
  --pz-scrim: rgb(14 16 24 / 0.45);
  --pz-hero-ink: #fcfcfa;
  --pz-hero-shade: rgb(14 16 24 / 0.55);
  --pz-display: "Petrona", Georgia, serif;
  --pz-body: "Karla", system-ui, sans-serif;
  --pz-wrap: 76rem;
  --pz-shadow: 0 20px 50px rgb(14 16 24 / 0.25);
  /* Names the reused Prizm toast component reads */
  --pz-border: var(--pz-rule);
  --pz-raised: var(--pz-sunk);
  --pz-danger: var(--pz-error);
  --pz-info: #2b5b8a;
  --pz-warning: #8a5a00;
  --pz-radius: 3px;
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
}

body { background: var(--pz-bg); color: var(--pz-text); font: 17px/1.55 var(--pz-body); }
h1, h2, h3 { font-family: var(--pz-display); font-weight: 600; line-height: 1.15; margin: 0; overflow-wrap: break-word; }
a { color: inherit; }
.wrap { width: min(100% - 40px, var(--pz-wrap)); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--pz-text); color: var(--pz-bg); z-index: 20; }
.skip:focus { top: 12px; }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 10px 22px; border: 1px solid var(--pz-text); border-radius: 3px; background: transparent; font-weight: 600; text-decoration: none; cursor: pointer; transition: background-color 150ms ease, color 150ms ease; }
.btn:hover { background: var(--pz-text); color: var(--pz-bg); }
.btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.btn-primary:hover { background: var(--pz-text); border-color: var(--pz-text); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* Top bar */
.bar { position: sticky; top: 0; z-index: 10; background: var(--pz-bg); border-bottom: 1px solid var(--pz-rule); }
.bar-row { display: flex; align-items: center; gap: 32px; min-height: 64px; }
.brand { font: 600 1.35rem var(--pz-display); text-decoration: none; }
.bar-nav { display: flex; gap: 20px; margin-right: auto; }
.bar-nav a { text-decoration: none; color: var(--pz-muted); }
.bar-nav a:hover { color: var(--pz-text); }
.cart-button { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 6px 14px; border: 1px solid var(--pz-rule); border-radius: 3px; background: var(--pz-surface); cursor: pointer; }
.cart-count { min-width: 24px; padding: 0 6px; border-radius: 12px; background: var(--pz-accent); color: var(--pz-on-accent); font-size: 0.85rem; text-align: center; }
@media (max-width: 640px) { .bar-nav { display: none; } .bar-row { justify-content: space-between; } }

/* Hero: photo with the headline on a shaded layer above it */
.hero { position: relative; min-height: 520px; display: grid; }
.hero-img { grid-area: 1 / 1; width: 100%; height: 100%; object-fit: cover; }
.hero-copy { grid-area: 1 / 1; position: relative; z-index: 2; align-self: end; padding-block: 48px; color: var(--pz-hero-ink); }
.hero::after { content: ""; grid-area: 1 / 1; background: linear-gradient(to top, var(--pz-hero-shade), transparent 70%); z-index: 1; }
.hero h1 { font-size: clamp(2.4rem, 5vw, 4rem); max-width: 14ch; }
.hero p { font-size: 1.2rem; margin: 12px 0 24px; }

/* Shop */
.shop { padding-block: 48px 72px; }
.toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
.shop-title { font-size: 2rem; }
.search input { width: min(320px, 80vw); min-height: 42px; padding: 8px 12px; border: 1px solid var(--pz-rule); border-radius: 3px; background: var(--pz-surface); }
.filter-row { display: flex; flex-wrap: wrap; gap: 12px 24px; }
.seg { display: flex; flex-wrap: wrap; gap: 6px; }
.seg button { min-height: 36px; padding: 4px 12px; border: 1px solid var(--pz-rule); border-radius: 3px; background: transparent; cursor: pointer; font-size: 0.9rem; }
.seg button[aria-pressed="true"] { background: var(--pz-text); border-color: var(--pz-text); color: var(--pz-bg); }
.result-count { color: var(--pz-muted); margin: 16px 0; min-height: 1.5em; }
.grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 32px 24px; }
.card a { text-decoration: none; display: grid; gap: 10px; }
.card img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; background: var(--pz-sunk); transition: opacity 200ms ease; }
.card a:hover img { opacity: 0.88; }
.card h3 { font-size: 1.15rem; }
.card .price { color: var(--pz-muted); margin: 0; }
.card .tag { font-size: 0.8rem; color: var(--pz-accent); margin: 0; }
.empty { padding: 48px 0; color: var(--pz-muted); }

/* Product page */
.product-view { padding-block: 32px 72px; }
.crumbs { color: var(--pz-muted); margin: 0 0 24px; }
.product { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 48px; align-items: start; }
.product-img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; background: var(--pz-sunk); }
.product-name { font-size: clamp(2rem, 4vw, 3rem); }
.product-price { font-size: 1.4rem; margin: 8px 0 16px; }
.product-desc { color: var(--pz-muted); max-width: 46ch; }
.variants { display: flex; flex-wrap: wrap; gap: 8px; margin: 24px 0; }
.variants button { min-width: 52px; min-height: 42px; padding: 6px 12px; border: 1px solid var(--pz-rule); border-radius: 3px; background: var(--pz-surface); cursor: pointer; }
.variants button[aria-pressed="true"] { border-color: var(--pz-text); box-shadow: inset 0 0 0 1px var(--pz-text); }
.buy-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.qty { display: inline-flex; align-items: center; border: 1px solid var(--pz-rule); border-radius: 3px; }
.qty button { width: 44px; min-height: 44px; border: 0; background: transparent; cursor: pointer; font-size: 1.2rem; }
.qty output { min-width: 32px; text-align: center; }
.product-notes { color: var(--pz-muted); padding-left: 1.1em; margin-top: 24px; }
@media (max-width: 820px) { .product { grid-template-columns: minmax(0, 1fr); } }

/* Cart drawer: a native dialog pinned to the right edge */
.drawer { margin: 0 0 0 auto; height: 100dvh; max-height: none; width: min(420px, 100vw); padding: 0; border: 0; background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-shadow); }
.drawer[open] { display: flex; flex-direction: column; animation: slide-in 220ms ease-out; }
.drawer::backdrop { background: var(--pz-scrim); }
@keyframes slide-in { from { transform: translateX(40px); opacity: 0; } }
.drawer-head { display: flex; justify-content: space-between; align-items: center; padding: 20px; border-bottom: 1px solid var(--pz-rule); }
.close { width: 44px; height: 44px; border: 0; background: transparent; font-size: 1.6rem; cursor: pointer; }
.ship-note { margin: 0; padding: 12px 20px; background: var(--pz-sunk); font-size: 0.9rem; }
.cart-lines { list-style: none; margin: 0; padding: 0 20px; overflow-y: auto; flex: 1; }
.line { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto; gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--pz-rule); align-items: center; }
.line img { width: 72px; height: 90px; object-fit: cover; }
.line h3 { font: 600 1rem var(--pz-body); }
.line p { margin: 2px 0 0; color: var(--pz-muted); font-size: 0.9rem; }
.line .remove { border: 0; background: none; color: var(--pz-accent); text-decoration: underline; cursor: pointer; padding: 4px 0; }
.line .qty button { width: 34px; min-height: 34px; }
.drawer-foot { padding: 20px; border-top: 1px solid var(--pz-rule); display: grid; gap: 16px; }
.totals { margin: 0; display: grid; grid-template-columns: 1fr auto; gap: 6px; }
.totals dt { color: var(--pz-muted); }
.totals dd { margin: 0; text-align: right; }
.totals .grand { font-weight: 600; color: var(--pz-text); font-size: 1.1rem; }

/* Checkout */
.checkout-view, .done-view { padding-block: 40px 72px; }
.checkout-view h1, .done-view h1 { font-size: 2.4rem; }
.steps { display: flex; gap: 8px; list-style: none; padding: 0; margin: 20px 0 32px; counter-reset: step; }
.steps li { counter-increment: step; padding: 6px 14px; border-radius: 3px; border: 1px solid var(--pz-rule); color: var(--pz-muted); }
.steps li::before { content: counter(step) ". "; }
.steps li[aria-current="step"] { border-color: var(--pz-text); color: var(--pz-text); font-weight: 600; }
.steps li[data-done] { color: var(--pz-success); }
.checkout { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 48px; align-items: start; }
@media (max-width: 860px) { .checkout { grid-template-columns: minmax(0, 1fr); } }
fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: 16px; }
legend { font: 600 1.4rem var(--pz-display); margin-bottom: 8px; }
.field { display: grid; gap: 6px; }
.field label { font-weight: 600; }
.field input { min-height: 44px; padding: 8px 12px; border: 1px solid var(--pz-rule); border-radius: 3px; background: var(--pz-surface); }
.field input[aria-invalid="true"] { border-color: var(--pz-error); }
.field .error { margin: 0; color: var(--pz-error); font-size: 0.9rem; }
.two { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 16px; }
.option { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; padding: 16px; border: 1px solid var(--pz-rule); border-radius: 3px; cursor: pointer; background: var(--pz-surface); }
.option:has(input:checked) { border-color: var(--pz-text); }
.review { display: grid; grid-template-columns: max-content 1fr; gap: 8px 20px; margin: 0; }
.review dt { color: var(--pz-muted); }
.review dd { margin: 0; }
.pay-note { color: var(--pz-muted); font-size: 0.95rem; }
.form-error { color: var(--pz-error); min-height: 1.5em; margin: 12px 0 0; }
.step-buttons { display: flex; gap: 12px; }
.summary { background: var(--pz-surface); border: 1px solid var(--pz-rule); padding: 24px; }
.summary h2 { font-size: 1.4rem; margin-bottom: 12px; }
.summary-lines { list-style: none; margin: 0 0 16px; padding: 0; display: grid; gap: 8px; }
.summary-lines li { display: flex; justify-content: space-between; gap: 12px; }

.foot { border-top: 1px solid var(--pz-rule); padding-block: 32px; color: var(--pz-muted); font-size: 0.875rem; }
.foot p { margin: 0 0 6px; }

/* From the Prizm component "notification-toast-system" */
/* Stack container: fixed to a corner, newest on top */
.tn-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.tn-region {
  position: fixed;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(24rem, calc(100vw - 32px));
  pointer-events: none;
}
.tn-region[data-position^="top"] { top: 16px; }
.tn-region[data-position^="bottom"] { bottom: 16px; flex-direction: column-reverse; }
.tn-region[data-position$="right"] { right: 16px; }
.tn-region[data-position$="left"] { left: 16px; }
.tn-region[data-position$="center"] { left: 50%; translate: -50% 0; }
.tn {
  pointer-events: auto;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 12px 12px 12px 14px;
  background: var(--pz-surface);
  color: var(--pz-text);
  border: 1px solid var(--pz-border);
  border-left: 4px solid var(--tn-tone);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: tn-in 220ms var(--pz-ease);
}
.tn[data-leaving] { animation: tn-out 180ms ease-in forwards; }
.tn-success { --tn-tone: var(--pz-success); }
.tn-info { --tn-tone: var(--pz-info); }
.tn-warning { --tn-tone: var(--pz-warning); }
.tn-error { --tn-tone: var(--pz-danger); }
.tn-icon { width: 20px; height: 20px; color: var(--tn-tone); margin-top: 1px; }
.tn-title { margin: 0; font-weight: 600; }
.tn-message { margin: 2px 0 0; color: var(--pz-muted); font-size: 0.9375rem; overflow-wrap: anywhere; }
.tn-action { margin-top: 8px; }
.tn-close {
  border: 0;
  background: transparent;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--pz-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.tn-close:hover { background: var(--pz-raised); color: var(--pz-text); }
/* Shrinking bar shows time left; it stops while the toast is hovered or focused */
.tn-timer {
  grid-column: 1 / -1;
  height: 2px;
  background: var(--tn-tone);
  transform-origin: left;
  animation: tn-timer linear forwards;
  opacity: 0.6;
}
.tn[data-paused] .tn-timer { animation-play-state: paused; }
@keyframes tn-in { from { opacity: 0; transform: translateY(-8px) scale(0.98); } }
@keyframes tn-out { to { opacity: 0; transform: translateX(24px); } }
@keyframes tn-timer { to { transform: scaleX(0); } }`,
      "app.js": `// From the Prizm component "notification-toast-system" (its demo removed)
// Notification & Toast System - Prizm
// PrizmToast.show({ type, title, message, duration, action }) returns an id; dismiss(id) and clear() remove toasts.
(function () {
  const ICONS = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    warning: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  };
  const options = { position: 'top-right', max: 4, duration: 5000 };
  const toasts = new Map();
  let polite;
  let assertive;
  let region;
  let seq = 0;

  // Two live regions: errors and warnings interrupt, the rest wait their turn
  function ensureRegions() {
    if (region?.isConnected) return;
    region = document.createElement('section');
    region.className = 'tn-region';
    region.setAttribute('aria-label', 'Notifications');
    region.dataset.position = options.position;
    polite = document.createElement('div');
    polite.className = 'pz-visually-hidden';
    polite.setAttribute('role', 'status');
    assertive = document.createElement('div');
    assertive.className = 'pz-visually-hidden';
    assertive.setAttribute('role', 'alert');
    document.body.append(region, polite, assertive);
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function configure(next) {
    Object.assign(options, next);
    if (region) region.dataset.position = options.position;
  }

  function show(input) {
    const t = typeof input === 'string' ? { message: input } : { ...input };
    const type = ICONS[t.type] ? t.type : 'info';
    // Errors stay until dismissed unless a duration is given
    const duration = t.duration ?? (type === 'error' ? 0 : options.duration);
    ensureRegions();
    const id = t.id || \`toast-\${++seq}\`;
    if (toasts.has(id)) dismiss(id, true);
    const el = document.createElement('div');
    el.className = \`tn tn-\${type}\`;
    el.dataset.id = id;
    el.innerHTML = \`
      <svg class="tn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${ICONS[type]}</svg>
      <div>
        \${t.title ? \`<p class="tn-title">\${escapeHtml(t.title)}</p>\` : ''}
        \${t.message ? \`<p class="tn-message">\${escapeHtml(t.message)}</p>\` : ''}
        \${t.action ? \`<button type="button" class="pz-btn pz-btn-small tn-action">\${escapeHtml(t.action.label)}</button>\` : ''}
      </div>
      <button type="button" class="tn-close" aria-label="Dismiss notification">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      \${duration ? \`<div class="tn-timer" style="animation-duration:\${duration}ms"></div>\` : ''}\`;
    const record = { el, remaining: duration, started: 0, timer: 0, onDismiss: t.onDismiss };
    toasts.set(id, record);
    region.prepend(el);
    (type === 'error' || type === 'warning' ? assertive : polite).textContent = [t.title, t.message].filter(Boolean).join('. ');

    el.querySelector('.tn-close').addEventListener('click', () => dismiss(id));
    el.querySelector('.tn-action')?.addEventListener('click', () => {
      t.action.onClick?.();
      dismiss(id);
    });
    // Reading time: the countdown pauses on hover and keyboard focus
    const pause = () => {
      if (!record.timer) return;
      clearTimeout(record.timer);
      record.timer = 0;
      record.remaining -= Date.now() - record.started;
      el.dataset.paused = '';
    };
    const resume = () => {
      if (!duration || record.timer || el.matches(':hover, :focus-within')) return;
      delete el.dataset.paused;
      record.started = Date.now();
      record.timer = setTimeout(() => dismiss(id), Math.max(0, record.remaining));
    };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => setTimeout(resume));
    resume();

    // Over the limit: the oldest one goes
    const ids = [...toasts.keys()];
    if (ids.length > options.max) dismiss(ids[0]);
    return id;
  }

  function dismiss(id, instant) {
    const record = toasts.get(id);
    if (!record) return false;
    toasts.delete(id);
    clearTimeout(record.timer);
    const { el } = record;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce) el.remove();
    else {
      el.dataset.leaving = '';
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400); // in case animations are turned off
    }
    record.onDismiss?.(id);
    return true;
  }

  function clear() {
    for (const id of [...toasts.keys()]) dismiss(id, true);
    region?.querySelectorAll('.tn[data-leaving]').forEach((el) => el.remove()); // ones still animating out
  }

  // Escape closes the newest toast when focus is inside the stack
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && region?.contains(document.activeElement)) {
      const ids = [...toasts.keys()];
      if (ids.length) dismiss(ids[ids.length - 1]);
    }
  });

  window.PrizmToast = {
    show,
    dismiss,
    clear,
    configure,
    success: (title, message, opts) => show({ ...opts, type: 'success', title, message }),
    info: (title, message, opts) => show({ ...opts, type: 'info', title, message }),
    warning: (title, message, opts) => show({ ...opts, type: 'warning', title, message }),
    error: (title, message, opts) => show({ ...opts, type: 'error', title, message }),
    get active() { return [...toasts.keys()]; },
  };
})();

// Field & Thread storefront: hash routes (#/, #/category/x, #/product/x, #/checkout), filters, cart, checkout.
(function () {
  const PRODUCTS = [
    { id: 'round-frames', name: 'Round frames', price: 120, cat: 'wear', img: 'images/glasses.jpg', alt: 'Round gold-rimmed eyeglasses on white', options: ['Gold', 'Silver'], desc: 'Thin metal frames with sprung hinges. Fitted with clear lenses; take them to your optician for a prescription.' },
    { id: 'derby-shoes', name: 'Derby shoes', price: 185, cat: 'wear', img: 'images/shoes.jpg', alt: 'A pair of black leather lace-up shoes on white', options: ['40', '41', '42', '43', '44', '45'], desc: 'Black calf leather on a stitched sole that can be resoled for years.' },
    { id: 'trail-boots', name: 'Trail boots', price: 160, cat: 'wear', img: 'images/boots.jpg', alt: 'Worn hiking boots and jeans on a pale wooden deck', options: ['40', '41', '42', '43', '44', '45'], desc: 'Waxed suede uppers, a grippy sole and laces that stay tied on long walks.' },
    { id: 'brass-padlock', name: 'Brass padlock', price: 38, cat: 'home', img: 'images/padlock.jpg', alt: 'A brass padlock with two keys on a wooden table', options: ['40 mm', '50 mm'], desc: 'Solid brass body with a hardened shackle and two keys.' },
    { id: 'listening-lp', name: 'Listening LP', price: 28, cat: 'home', img: 'images/record.jpg', alt: 'A black vinyl record with a plain yellow centre label', options: [], desc: 'A record for slow mornings, pressed on heavy black vinyl.' },
    { id: 'portable-typewriter', name: 'Portable typewriter', price: 240, cat: 'home', img: 'images/typewriter.jpg', alt: 'A black portable typewriter on a pale grey backdrop', options: [], desc: 'Restored, cleaned and fitted with a fresh ribbon. Comes with its case.' },
    { id: 'prime-lenses', name: 'Prime lens set', price: 420, cat: 'camera', img: 'images/lenses.jpg', alt: 'A row of camera lenses standing on a dark wooden shelf', options: ['M42 mount', 'K mount'], desc: 'Three vintage primes, cleaned and tested, with front and rear caps.' },
    { id: 'leather-oil', name: 'Leather oil', price: 18, cat: 'care', img: 'images/oil.jpg', alt: 'An amber dropper bottle among rosemary sprigs on a wooden table', options: ['50 ml', '100 ml'], desc: 'Feeds and darkens leather a little. Two drops do a pair of shoes.' },
  ];
  const FREE_SHIPPING_FROM = 150;
  const SHIPPING = { standard: 6, express: 15 };
  const money = (n) => \`$\${n.toFixed(2)}\`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = (id) => PRODUCTS.find((p) => p.id === id);

  // Cart: lines of { id, option, qty }, kept in localStorage so a refresh keeps it
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('ft-cart') || '[]').filter((l) => byId(l.id)); } catch {}
  const save = () => { try { localStorage.setItem('ft-cart', JSON.stringify(cart)); } catch {} };
  const subtotal = () => cart.reduce((sum, l) => sum + byId(l.id).price * l.qty, 0);
  const count = () => cart.reduce((sum, l) => sum + l.qty, 0);
  function shipping(method) {
    if (!cart.length) return 0;
    if (method === 'express') return SHIPPING.express;
    return subtotal() >= FREE_SHIPPING_FROM ? 0 : SHIPPING.standard;
  }
  function addToCart(id, option, qty) {
    const line = cart.find((l) => l.id === id && l.option === option);
    if (line) line.qty = Math.min(line.qty + qty, 20);
    else cart.push({ id, option, qty });
    save();
    renderCart();
  }
  function setQty(index, qty) {
    if (qty <= 0) cart.splice(index, 1);
    else cart[index].qty = Math.min(qty, 20);
    save();
    renderCart();
  }

  // Shop grid with category, price band, sort and search
  const filters = { cat: 'all', price: 'all', sort: 'featured', q: '' };
  const grid = document.querySelector('.grid');
  const resultCount = document.querySelector('.result-count');
  function visibleProducts() {
    const [min, max] = filters.price === 'all' ? [0, Infinity] : filters.price.split('-').map((v, i) => (v ? Number(v) : i ? Infinity : 0));
    const q = filters.q.toLowerCase();
    const list = PRODUCTS.filter((p) =>
      (filters.cat === 'all' || p.cat === filters.cat) &&
      p.price >= min && p.price < max &&
      (!q || \`\${p.name} \${p.desc}\`.toLowerCase().includes(q)));
    if (filters.sort === 'low') list.sort((a, b) => a.price - b.price);
    if (filters.sort === 'high') list.sort((a, b) => b.price - a.price);
    return list;
  }
  function renderGrid() {
    const list = visibleProducts();
    grid.innerHTML = list.length
      ? list.map((p) => \`<li class="card"><a href="#/product/\${p.id}"><img src="\${p.img}" alt="\${esc(p.alt)}" loading="lazy" width="480" height="600" /><p class="tag">\${esc(p.cat)}</p><h3>\${esc(p.name)}</h3><p class="price">\${money(p.price)}</p></a></li>\`).join('')
      : '<li class="empty">Nothing matches those filters. Try another price or category.</li>';
    resultCount.textContent = \`\${list.length} \${list.length === 1 ? 'product' : 'products'}\`;
    document.querySelector('.shop-title').textContent = filters.cat === 'all' ? 'All goods' : filters.cat[0].toUpperCase() + filters.cat.slice(1);
    for (const group of ['cat', 'price', 'sort']) {
      for (const b of document.querySelectorAll(\`[data-\${group}]\`)) b.setAttribute('aria-pressed', String(b.dataset[group] === filters[group]));
    }
  }
  for (const group of ['cat', 'price', 'sort']) {
    for (const b of document.querySelectorAll(\`[data-\${group}]\`)) {
      b.addEventListener('click', () => {
        filters[group] = b.dataset[group];
        if (group === 'cat') { location.hash = filters.cat === 'all' ? '#/' : \`#/category/\${filters.cat}\`; return; }
        renderGrid();
      });
    }
  }
  document.querySelector('.search input').addEventListener('input', (e) => { filters.q = e.target.value.trim(); renderGrid(); });

  // Product page
  let current = null;
  let qty = 1;
  let option = '';
  const qtyValue = document.querySelector('.qty-value');
  function renderProduct(p) {
    current = p;
    qty = 1;
    option = p.options[0] || '';
    document.querySelector('.crumb-name').textContent = p.name;
    const img = document.querySelector('.product-img');
    img.src = p.img;
    img.alt = p.alt;
    document.querySelector('.product-name').textContent = p.name;
    document.querySelector('.product-price').textContent = money(p.price);
    document.querySelector('.product-desc').textContent = p.desc;
    const variants = document.querySelector('.variants');
    variants.hidden = !p.options.length;
    variants.innerHTML = p.options.map((o) => \`<button type="button" aria-pressed="\${o === option}" data-option="\${esc(o)}">\${esc(o)}</button>\`).join('');
    qtyValue.textContent = '1';
  }
  document.querySelector('.variants').addEventListener('click', (e) => {
    const b = e.target.closest('[data-option]');
    if (!b) return;
    option = b.dataset.option;
    for (const x of document.querySelectorAll('[data-option]')) x.setAttribute('aria-pressed', String(x === b));
  });
  document.querySelector('.qty-less').addEventListener('click', () => { qty = Math.max(1, qty - 1); qtyValue.textContent = String(qty); });
  document.querySelector('.qty-more').addEventListener('click', () => { qty = Math.min(20, qty + 1); qtyValue.textContent = String(qty); });
  document.querySelector('.add-to-cart').addEventListener('click', () => {
    addToCart(current.id, option, qty);
    PrizmToast.success('Added to cart', \`\${qty} × \${current.name}\${option ? \` (\${option})\` : ''}\`);
  });

  // Cart drawer
  const drawer = document.querySelector('.drawer');
  const cartButton = document.querySelector('.cart-button');
  function totalsHtml(method) {
    const ship = shipping(method);
    return \`<dt>Subtotal</dt><dd>\${money(subtotal())}</dd><dt>Shipping</dt><dd>\${cart.length ? (ship ? money(ship) : 'Free') : '-'}</dd><dt class="grand">Total</dt><dd class="grand">\${money(subtotal() + ship)}</dd>\`;
  }
  function renderCart() {
    const n = count();
    document.querySelector('.cart-count').textContent = String(n);
    document.querySelector('.cart-label').textContent = n ? \`, \${n} \${n === 1 ? 'item' : 'items'}\` : ', empty';
    const lines = document.querySelector('.cart-lines');
    lines.innerHTML = cart.length
      ? cart.map((l, i) => {
        const p = byId(l.id);
        return \`<li class="line"><img src="\${p.img}" alt="" /><div><h3>\${esc(p.name)}</h3><p>\${l.option ? \`\${esc(l.option)}, \` : ''}\${money(p.price)}</p><div class="qty" role="group" aria-label="Quantity of \${esc(p.name)}"><button type="button" data-line="\${i}" data-step="-1" aria-label="One fewer">−</button><output>\${l.qty}</output><button type="button" data-line="\${i}" data-step="1" aria-label="One more">+</button></div></div><button type="button" class="remove" data-remove="\${i}">Remove<span class="pz-visually-hidden"> \${esc(p.name)}</span></button></li>\`;
      }).join('')
      : '<li class="empty">Your cart is empty.</li>';
    const toFree = FREE_SHIPPING_FROM - subtotal();
    document.querySelector('.ship-note').textContent = !cart.length ? 'Free shipping on orders over $150.' : toFree > 0 ? \`Add \${money(toFree)} more for free shipping.\` : 'Your order ships free.';
    document.querySelector('.drawer .totals').innerHTML = totalsHtml('standard');
    const link = document.querySelector('.checkout-link');
    link.toggleAttribute('aria-disabled', !cart.length);
    link.tabIndex = cart.length ? 0 : -1;
    renderSummary();
  }
  document.querySelector('.cart-lines').addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    const remove = e.target.closest('[data-remove]');
    if (step) setQty(Number(step.dataset.line), cart[Number(step.dataset.line)].qty + Number(step.dataset.step));
    if (remove) {
      const p = byId(cart[Number(remove.dataset.remove)].id);
      setQty(Number(remove.dataset.remove), 0);
      PrizmToast.info('Removed', p.name);
      drawer.querySelector('.close').focus();
    }
  });
  cartButton.addEventListener('click', () => drawer.showModal());
  drawer.querySelector('.close').addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', (e) => { if (e.target === drawer) drawer.close(); });
  drawer.addEventListener('close', () => cartButton.focus());
  document.querySelector('.checkout-link').addEventListener('click', (e) => {
    if (!cart.length) { e.preventDefault(); return; }
    drawer.close();
  });

  // Checkout: three fieldsets, each checked before moving on
  const form = document.querySelector('.checkout-form');
  const formError = document.querySelector('.form-error');
  let step = 1;
  function renderSummary() {
    const method = form.elements.delivery ? form.elements.delivery.value : 'standard';
    document.querySelector('.summary-lines').innerHTML = cart.map((l) => \`<li><span>\${l.qty} × \${esc(byId(l.id).name)}</span><span>\${money(byId(l.id).price * l.qty)}</span></li>\`).join('');
    document.querySelector('.summary .totals').innerHTML = totalsHtml(method);
    document.querySelector('[data-ship="standard"]').textContent = shipping('standard') ? money(SHIPPING.standard) : 'Free';
  }
  function showStep(n) {
    step = n;
    for (const fs of form.querySelectorAll('fieldset')) fs.hidden = Number(fs.dataset.step) !== n;
    for (const li of document.querySelectorAll('.steps li')) {
      const s = Number(li.dataset.step);
      if (s === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.toggleAttribute('data-done', s < n);
    }
    form.querySelector('.back').hidden = n === 1;
    form.querySelector('.next').textContent = n === 3 ? 'Place order' : 'Continue';
    formError.textContent = '';
    if (n === 3) {
      const d = Object.fromEntries(new FormData(form));
      const rows = [['Name', d.name], ['Email', d.email], ['Address', \`\${d.address}, \${d.city} \${d.postcode}\`], ['Delivery', d.delivery === 'express' ? 'Express' : 'Standard']];
      form.querySelector('.review').innerHTML = rows.map(([k, v]) => \`<dt>\${k}</dt><dd>\${esc(v)}</dd>\`).join('');
    }
    form.querySelector(\`fieldset[data-step="\${n}"] legend\`).focus?.();
  }
  function validateStep() {
    let firstBad = null;
    for (const input of form.querySelectorAll(\`fieldset[data-step="\${step}"] input[required]\`)) {
      const value = input.value.trim();
      const bad = !value || (input.type === 'email' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value));
      input.setAttribute('aria-invalid', String(bad));
      let error = input.parentElement.querySelector('.error');
      if (bad && !error) { error = document.createElement('p'); error.className = 'error'; error.id = \`\${input.id}-error\`; input.parentElement.append(error); }
      if (error) error.textContent = bad ? (value ? 'Check this email address.' : 'Fill this in.') : '';
      if (bad) input.setAttribute('aria-describedby', \`\${input.id}-error\`); else input.removeAttribute('aria-describedby');
      if (bad && !firstBad) firstBad = input;
    }
    if (firstBad) firstBad.focus();
    return !firstBad;
  }
  form.addEventListener('change', renderSummary);
  form.querySelector('.back').addEventListener('click', () => showStep(step - 1));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!cart.length) { formError.textContent = 'Your cart is empty.'; return; }
    if (!validateStep()) { formError.textContent = 'Some details need fixing.'; return; }
    if (step < 3) { showStep(step + 1); return; }
    // Place the order: send the cart to your server here, then hand over to your payment provider
    const email = form.elements.email.value.trim();
    cart = [];
    save();
    renderCart();
    form.reset();
    showStep(1);
    document.querySelector('.done-text').textContent = \`A confirmation is on its way to \${email}.\`;
    location.hash = '#/done';
  });

  // Router: one view at a time, chosen by the URL hash
  function route() {
    const [, view = '', arg = ''] = (location.hash || '#/').split('/');
    let name = 'shop';
    if (view === 'product' && byId(arg)) { renderProduct(byId(arg)); name = 'product'; }
    else if (view === 'checkout') { name = 'checkout'; renderSummary(); }
    else if (view === 'done') name = 'done';
    else { filters.cat = view === 'category' && ['wear', 'home', 'care', 'camera'].includes(arg) ? arg : view === 'category' ? 'all' : filters.cat; renderGrid(); }
    for (const v of document.querySelectorAll('.view')) v.hidden = v.dataset.view !== name;
    if (name !== 'shop' || view === 'category') window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  renderCart();
  route();
})();`,
      "README.md": `# Storefront

A complete shop front for a small brand: a photo hero, a product grid with category, price, sort and search filters, product pages with options and quantity, a cart drawer, and a three-step checkout. Plain HTML, CSS and JavaScript, no build step and no framework.

## Run it

Open \`index.html\` in a browser. The pages are switched by the URL hash (\`#/\`, \`#/category/wear\`, \`#/product/derby-shoes\`, \`#/checkout\`), so it works on any static host without server routing.

## Make it yours

- **Products:** edit the \`PRODUCTS\` list at the top of \`app.js\`. Each has an \`id\` (used in the URL), \`name\`, \`price\`, \`cat\`, \`img\`, \`alt\`, \`options\` (sizes, colours; leave empty for none) and \`desc\`.
- **Categories:** the filter buttons in \`index.html\` use \`data-cat\`; keep them in step with the \`cat\` values, and add the new name to the list in \`route()\`.
- **Shipping:** \`FREE_SHIPPING_FROM\` and \`SHIPPING\` set the free-shipping threshold and prices.
- **Look:** change the tokens at the top of \`styles.css\`.

## Connect payments

The checkout collects name, email and address, then shows a review. It deliberately never asks for card numbers. At "Place order", send the cart and details to your server and redirect to a hosted payment page (Stripe Checkout, Shopify Buy Button, Lemon Squeezy, Paddle). The comment in the submit handler marks the spot.

## What is built in

- Cart saved in \`localStorage\`, quantity steppers, remove, and a free-shipping progress note.
- The cart is a native \`<dialog>\`, so focus stays inside it and Escape closes it.
- Every checkout field is checked before the next step, with the message next to the field.
- Toasts confirm adding and removing items (from the Prizm Toast component).

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/hero.jpg\` | Shop hero, full width behind the headline | Landscape 16:9, at least 1920 x 1080, subject low in the frame |
| \`images/glasses.jpg\` | Product: Round frames | Portrait 4:5, at least 960 x 1200, plain background |
| \`images/shoes.jpg\` | Product: Derby shoes | Portrait 4:5, at least 960 x 1200, plain background |
| \`images/boots.jpg\` | Product: Trail boots | Portrait 4:5, at least 960 x 1200 |
| \`images/padlock.jpg\` | Product: Brass padlock | Portrait 4:5, at least 960 x 1200 |
| \`images/record.jpg\` | Product: Listening LP | Portrait 4:5, at least 960 x 1200 |
| \`images/typewriter.jpg\` | Product: Portable typewriter | Portrait 4:5, at least 960 x 1200 |
| \`images/lenses.jpg\` | Product: Prime lens set | Portrait 4:5, at least 960 x 1200 |
| \`images/oil.jpg\` | Product: Leather oil | Portrait 4:5, at least 960 x 1200 |

**To swap a photo:** save yours over the old file with the same name (for example \`images/hero.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/hero.jpg\`: leather knife, mallet, shears, awl, buckle and thread spools laid on a wooden block. By Trougnouf (Benoit Brummer), Les cuirs d'Agathe, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Leather_working_tools_(DSC08329).jpg
- \`images/glasses.jpg\`: round gold-rimmed eyeglasses on a white background. By Unknown, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Eyeglasses_(AM_71518-7).jpg
- \`images/shoes.jpg\`: a pair of black leather lace up shoes on white. By Martin Kozák, Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Mens%27_ballroom_shoes,_Eurodance_CZ.jpg
- \`images/boots.jpg\`: worn hiking boots and jeans on a pale wooden deck. By W.carter, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Boots_of_a_man.jpg
- \`images/padlock.jpg\`: a brass padlock with two keys on a wooden table. By Trougnouf, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Solex_99_30_padlock_with_keys_(DSCF2659).jpg
- \`images/record.jpg\`: a black vinyl LP with a plain yellow centre label on white. By Evan-Amos, Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:12in-Vinyl-LP-Record-Angle.jpg
- \`images/typewriter.jpg\`: a black portable typewriter on a pale grey seamless backdrop. By Sammlung der Medien und Wissenschaft, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Olympia_Simplex.jpg
- \`images/lenses.jpg\`: a row of camera lenses standing on a dark wooden shelf. By Carlos Valenzuela Montuy, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Photographic_lenses_and_tubes_2025.jpg
- \`images/oil.jpg\`: an unlabelled amber dropper bottle among rosemary sprigs on a wooden table. By formulatehealth, CC BY 2.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Rosemary_Oil_in_a_bottle_and_rosemary_herb.jpg
`,
    },
    assets: ["images/hero.jpg", "images/glasses.jpg", "images/shoes.jpg", "images/boots.jpg", "images/padlock.jpg", "images/record.jpg", "images/typewriter.jpg", "images/lenses.jpg", "images/oil.jpg"],
  },
  {
    id: "technical-documentation-portal",
    title: "Technical Documentation Portal",
    label: "Docs Portal - Prizm",
    category: 'template',
    description: "Searchable documentation website with categorized navigation, code examples, version switching, and customizable themes.",
    tagline: "Documentation with search, grouped navigation, code tabs, versions and themes.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2500,
    priceDisplay: '$25',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["docs", "search", "code-samples", "versions"],
    previewColors: ["#15181D", "#F7F8F9", "#24733F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Relay docs</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Red+Hat+Text:wght@400;500;600&family=Red+Hat+Mono:wght@400;500&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#doc">Skip to content</a>
<header class="top">
  <a class="brand" href="#/introduction">Relay <span>docs</span></a>
  <button class="search-open" type="button" aria-haspopup="dialog">Search the docs <kbd>/</kbd></button>
  <div class="top-right">
    <div class="versions" role="group" aria-label="Version">
      <button type="button" aria-pressed="true" data-version="2">v2</button>
      <button type="button" aria-pressed="false" data-version="1">v1</button>
    </div>
    <button class="theme" type="button" aria-label="Switch to dark theme">Dark</button>
    <button class="menu" type="button" aria-expanded="false" aria-controls="side">Menu</button>
  </div>
</header>

<div class="layout">
  <!-- The side menu and the page are built by app.js from the DOCS list, so docs are edited there -->
  <nav id="side" class="side" aria-label="Documentation"></nav>
  <main id="doc" class="doc">
    <p class="old-version" role="note" hidden>You are reading the docs for v1. <a href="#" data-version-link="2">Switch to v2</a>, the current version.</p>
    <article class="page"></article>
    <nav class="pager" aria-label="Previous and next page"></nav>
  </main>
  <nav class="toc" aria-label="On this page"></nav>
</div>

<dialog class="search" aria-label="Search the docs">
  <div class="search-box">
    <label class="pz-visually-hidden" for="q">Search</label>
    <input id="q" type="search" placeholder="Search pages and headings" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="results" aria-autocomplete="list" />
    <button type="button" class="search-close">Esc</button>
  </div>
  <ul id="results" class="results" role="listbox" aria-label="Results"></ul>
  <p class="search-hint">Up and down to move, Enter to open.</p>
</dialog>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Relay docs. Concept: every request has an answer. Examples show the call and the response it gets, and status
   codes are coloured by class wherever they appear: 2xx green, 3xx blue, 4xx amber, 5xx red, the same in prose,
   tables and code. Everything else is ink on grey, so the colour always means a status. Light by default; dark
   follows the system or the toggle. Change the tokens to rebrand. */
:root {
  --pz-bg: #f7f8f9;
  --pz-surface: #fdfdfd;
  --pz-sunk: #eceef1;
  --pz-text: #15181d;
  --pz-muted: #50565f;
  --pz-rule: rgb(21 24 29 / 0.1);
  --pz-field: #8a9099;
  --pz-accent: #2b4fa8;
  --pz-code-bg: #15181d;
  --pz-code-text: #e8eaee;
  --pz-code-muted: #9aa1ab;
  --pz-code-key: #9aa1ab;
  --pz-code-str: #cdb6f2;
  /* Status classes, on the page and in code */
  --pz-2xx: #24733f;
  --pz-3xx: #2b5fa8;
  --pz-4xx: #8a5a00;
  --pz-5xx: #b0322a;
  --pz-code-2xx: #7fd19a;
  --pz-code-3xx: #8fb3f0;
  --pz-code-4xx: #e6b45c;
  --pz-code-5xx: #f08a80;
  --pz-note: #f1ece0;
  --pz-focus: #2b4fa8;
  --pz-radius: 6px;
  --pz-shadow: 0 0 0 1px rgb(21 24 29 / 0.06), 0 2px 4px rgb(21 24 29 / 0.06), 0 16px 32px -8px rgb(21 24 29 / 0.24);
  --pz-scrim: rgb(21 24 29 / 0.4);
  --pz-sans: "Red Hat Text", system-ui, sans-serif;
  --pz-mono: "Red Hat Mono", ui-monospace, monospace;
  color-scheme: light;
}
:root[data-theme="dark"] {
  --pz-bg: #111317;
  --pz-surface: #171a1f;
  --pz-sunk: #1f232a;
  --pz-text: #e8eaee;
  --pz-muted: #a3a9b2;
  --pz-rule: rgb(232 234 238 / 0.1);
  --pz-field: #6e7580;
  --pz-accent: #8fb3f0;
  --pz-code-bg: #0b0d10;
  --pz-2xx: #7fd19a;
  --pz-3xx: #8fb3f0;
  --pz-4xx: #e6b45c;
  --pz-5xx: #f08a80;
  --pz-note: #24211a;
  --pz-focus: #8fb3f0;
  color-scheme: dark;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 400 16px/1.65 var(--pz-sans); -webkit-font-smoothing: antialiased; }
h1, h2, h3 { font-weight: 600; line-height: 1.2; overflow-wrap: break-word; min-width: 0; }
a { color: var(--pz-accent); text-underline-offset: 3px; }
code, pre, kbd { font-family: var(--pz-mono); font-size: 0.9em; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 30; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-bg); }
.skip:focus { top: 12px; }

/* Header */
.top { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 20px; height: 60px; padding: 0 20px; background: var(--pz-surface); border-bottom: 1px solid var(--pz-rule); }
.brand { color: var(--pz-text); font-size: 18px; font-weight: 600; text-decoration: none; }
.brand span { color: var(--pz-muted); font-weight: 400; }
.search-open { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-width: 260px; min-height: 38px; padding: 0 8px 0 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); color: var(--pz-muted); font: inherit; cursor: pointer; }
kbd { padding: 0 6px; border-radius: 4px; background: var(--pz-sunk); color: var(--pz-text); font-size: 13px; }
.top-right { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.versions { display: flex; gap: 2px; padding: 2px; border-radius: calc(var(--pz-radius) + 2px); background: var(--pz-sunk); }
.versions button { min-height: 32px; padding: 0 12px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-muted); font: inherit; font-weight: 500; cursor: pointer; }
.versions button[aria-pressed="true"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: 0 0 0 1px var(--pz-rule), 0 1px 2px rgb(21 24 29 / 0.08); }
.theme, .menu { min-height: 36px; padding: 0 12px; border: 1px solid var(--pz-rule); border-radius: var(--pz-radius); background: transparent; color: inherit; font: inherit; cursor: pointer; }
.menu { display: none; }
@media (hover: hover) and (pointer: fine) {
  .search-open:hover { border-color: var(--pz-muted); }
  .theme:hover, .menu:hover, .code-copy:hover { background: var(--pz-sunk); }
  .side a:hover, .toc a:hover { color: var(--pz-text); }
  .anchor:hover { color: var(--pz-text); }
  .pager a:hover { box-shadow: 0 0 0 1px var(--pz-muted); }
  h2:hover .anchor, h3:hover .anchor { opacity: 1; }
}

/* Three columns: navigation, page, contents */
.layout { display: grid; grid-template-columns: 240px minmax(0, 46rem) 200px; gap: 48px; justify-content: center; padding: 0 20px; }
.side { position: sticky; top: 60px; height: calc(100vh - 60px); overflow-y: auto; padding: 24px 0; }
.side details { margin-bottom: 16px; }
.side summary { padding: 4px 0; font-weight: 600; cursor: pointer; }
.side ul { margin: 4px 0 0; padding: 0; list-style: none; }
.side a { display: block; padding: 4px 10px; border-radius: var(--pz-radius); color: var(--pz-muted); text-decoration: none; }
.side a[aria-current="page"] { background: var(--pz-sunk); color: var(--pz-text); font-weight: 500; }
.toc { position: sticky; top: 60px; align-self: start; padding: 32px 0; font-size: 14px; }
.toc p { margin: 0 0 8px; font-weight: 600; }
.toc ul { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
.toc a { color: var(--pz-muted); text-decoration: none; }

/* Page content */
.doc { min-width: 0; padding: 32px 0 80px; }
.page h1 { margin: 0 0 8px; font-size: 36px; letter-spacing: -0.01em; }
.page .lead { margin: 0 0 32px; color: var(--pz-muted); font-size: 18px; }
.page h2 { margin: 48px 0 12px; font-size: 22px; scroll-margin-top: 80px; }
.page h3 { margin: 28px 0 8px; font-size: 18px; scroll-margin-top: 80px; }
.page p, .page li { max-width: 68ch; }
.page :not(pre) > code { padding: 1px 5px; border-radius: 4px; background: var(--pz-sunk); }
.page table { width: 100%; margin: 16px 0; border-collapse: collapse; font-size: 15px; }
.page th, .page td { padding: 8px 10px; border-bottom: 1px solid var(--pz-rule); text-align: left; vertical-align: top; }
.page th { color: var(--pz-muted); font-weight: 500; }
.note { margin: 20px 0; padding: 12px 16px; border-radius: var(--pz-radius); background: var(--pz-note); }
.note strong { font-weight: 600; }
.old-version { margin: 0 0 24px; padding: 10px 16px; border-radius: var(--pz-radius); background: var(--pz-note); }
.anchor { margin-left: 8px; color: var(--pz-muted); text-decoration: none; opacity: 0; transition: opacity 120ms ease; }
.anchor:focus-visible { opacity: 1; }

/* Status codes, coloured by class everywhere */
.st { font-family: var(--pz-mono); font-weight: 500; font-variant-numeric: tabular-nums; }
.st-2 { color: var(--pz-2xx); }
.st-3 { color: var(--pz-3xx); }
.st-4 { color: var(--pz-4xx); }
.st-5 { color: var(--pz-5xx); }
.code .st-2, .exchange .st-2 { color: var(--pz-code-2xx); }
.code .st-3, .exchange .st-3 { color: var(--pz-code-3xx); }
.code .st-4, .exchange .st-4 { color: var(--pz-code-4xx); }
.code .st-5, .exchange .st-5 { color: var(--pz-code-5xx); }

/* Code blocks with tabs and a copy button */
.code, .exchange { margin: 16px 0 24px; overflow: hidden; border-radius: var(--pz-radius); background: var(--pz-code-bg); color: var(--pz-code-text); }
.code-bar { display: flex; align-items: center; justify-content: space-between; padding: 0 8px 0 4px; border-bottom: 1px solid rgb(255 255 255 / 0.08); }
.code-tabs { display: flex; }
.code-tabs button { min-height: 38px; padding: 0 12px; border: 0; background: transparent; color: var(--pz-code-muted); font: inherit; font-size: 14px; cursor: pointer; box-shadow: inset 0 -2px transparent; }
.code-tabs button[aria-selected="true"] { color: var(--pz-code-text); box-shadow: inset 0 -2px var(--pz-code-text); }
.code-copy { min-height: 30px; padding: 0 10px; border: 1px solid rgb(255 255 255 / 0.2); border-radius: var(--pz-radius); background: transparent; color: var(--pz-code-text); font: inherit; font-size: 13px; cursor: pointer; }
.code pre, .exchange pre { margin: 0; padding: 16px; overflow-x: auto; line-height: 1.55; }
.tok-k { color: var(--pz-code-key); }
.tok-s { color: var(--pz-code-str); }
/* A request and the response it gets, one above the other */
.exchange-label { display: flex; justify-content: space-between; gap: 12px; padding: 10px 16px 0; color: var(--pz-code-muted); font-size: 13px; }
.exchange pre + .exchange-label { border-top: 1px solid rgb(255 255 255 / 0.08); }
.exchange .status-line { color: var(--pz-code-text); }
.exchange-label + pre { padding-top: 8px; }

/* Previous and next page */
.pager { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; margin-top: 56px; }
.pager a { display: grid; padding: 14px 16px; border-radius: var(--pz-radius); color: var(--pz-text); text-decoration: none; box-shadow: 0 0 0 1px var(--pz-rule); transition: box-shadow 150ms ease; }
.pager small { color: var(--pz-muted); font-size: 14px; }
.pager .next { grid-column: 2; text-align: right; }

/* Search */
.search { width: min(640px, 94vw); margin-top: 10vh; padding: 0; border: 0; border-radius: 10px; background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-shadow); }
.search::backdrop { background: var(--pz-scrim); }
.search-box { display: flex; gap: 8px; padding: 12px; border-bottom: 1px solid var(--pz-rule); }
.search-box input { flex: 1; min-height: 42px; padding: 0 12px; border: 0; background: transparent; color: inherit; font: inherit; font-size: 18px; outline: none; }
.search-close { padding: 0 10px; border: 0; border-radius: var(--pz-radius); background: var(--pz-sunk); color: inherit; font: inherit; font-size: 13px; cursor: pointer; }
.results { max-height: 50vh; margin: 0; padding: 8px; overflow-y: auto; list-style: none; }
.results li { padding: 10px 12px; border-radius: var(--pz-radius); cursor: pointer; }
.results li[aria-selected="true"] { background: var(--pz-sunk); }
.results small { display: block; color: var(--pz-muted); }
.results mark { background: transparent; color: var(--pz-accent); font-weight: 600; }
.search-hint { margin: 0; padding: 8px 20px 12px; color: var(--pz-muted); font-size: 13px; }

@media (prefers-reduced-motion: reduce) {
  .anchor, .pager a { transition: none; }
}
@media (max-width: 1180px) {
  .layout { grid-template-columns: 220px minmax(0, 1fr); }
  .toc { display: none; }
}
@media (max-width: 760px) {
  .top { flex-wrap: wrap; gap: 10px; height: auto; padding: 10px 16px; }
  .search-open { order: 3; flex-basis: 100%; min-width: 0; }
  .search-open kbd { display: none; }
  .menu { display: inline-flex; align-items: center; }
  .layout { grid-template-columns: minmax(0, 1fr); }
  .side { position: static; display: none; height: auto; padding: 16px 0; border-bottom: 1px solid var(--pz-rule); }
  .side[data-open] { display: block; }
  .search-box input { font-size: 16px; }
}`,
      "app.js": `// Relay docs: pages from DOCS, grouped navigation, search dialog, code tabs, version switch and theme.
(function () {
  const root = document.documentElement;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Tiny highlighter for the samples: keywords and strings only
  const status = (n) => \`<span class="st st-\${String(n)[0]}">\${n}</span>\`;
  // In prose, write {404} to colour a status code by its class
  const statuses = (html) => html.replace(/\\{([2-5]\\d\\d)\\}/g, (_, n) => status(n));
  const highlight = (code) => esc(code)
    .replace(/\\b([2-5]\\d\\d)\\b/g, (n) => status(n))
    .replace(/(&#39;[^&]*?&#39;|&quot;[^&]*?&quot;)/g, '<span class="tok-s">$1</span>')
    .replace(/\\b(import|from|const|await|async|export|return|new|try|catch|throw|if|npm|pnpm|yarn|install|add)\\b/g, '<span class="tok-k">$1</span>');

  // Pages. Blocks: ['p', html], ['h2', text], ['h3', text], ['code', { label: code, ... }], ['note', html],
  // ['table', [header row, ...rows]], ['http', { request, status, body }] for a request and its response,
  // ['statuses', [[code, name, what happens], ...]]. A block wrapped as ['v1', block] or ['v2', block] shows in that version only.
  const DOCS = [
    { group: 'Getting started', id: 'introduction', title: 'Introduction', lead: 'Relay is a small HTTP client for browsers and servers with retries, timeouts and typed errors.', blocks: [
      ['h2', 'Why Relay'],
      ['p', 'Relay wraps <code>fetch</code> with the parts every app ends up writing: a base URL, JSON by default, timeouts, retries with backoff, and errors you can tell apart.'],
      ['h2', 'Where it runs'],
      ['p', 'Any modern browser, Node 18 and later, Deno, Bun and Cloudflare Workers.'],
      ['v1', ['note', 'v1 needs a <code>fetch</code> polyfill on Node versions before 18.']],
    ] },
    { group: 'Getting started', id: 'installation', title: 'Installation', lead: 'Add Relay to your project with your package manager.', blocks: [
      ['h2', 'Install the package'],
      ['v2', ['code', { npm: 'npm install relay-http@2', pnpm: 'pnpm add relay-http@2', yarn: 'yarn add relay-http@2' }]],
      ['v1', ['code', { npm: 'npm install relay-http@1', pnpm: 'pnpm add relay-http@1', yarn: 'yarn add relay-http@1' }]],
      ['h2', 'Check it works'],
      ['code', { JavaScript: "import { createClient } from 'relay-http';\\n\\nconst api = createClient({ baseUrl: 'https://api.example.com' });\\nconsole.log(await api.get('/health'));" }],
    ] },
    { group: 'Getting started', id: 'quick-start', title: 'Quick start', lead: 'Make your first request in a minute.', blocks: [
      ['h2', 'Create a client'],
      ['code', { TypeScript: "import { createClient } from 'relay-http';\\n\\nexport const api = createClient({\\n  baseUrl: 'https://api.example.com',\\n  timeout: 8000,\\n});", JavaScript: "import { createClient } from 'relay-http';\\n\\nexport const api = createClient({\\n  baseUrl: 'https://api.example.com',\\n  timeout: 8000,\\n});" }],
      ['h2', 'Send a request'],
      ['code', { TypeScript: "type User = { id: string; name: string };\\n\\nconst user = await api.get<User>('/users/42');", JavaScript: "const user = await api.get('/users/42');" }],
      ['p', 'That sends one request, and <code>user</code> is the parsed body of the answer:'],
      ['http', { request: 'GET /users/42\\nHost: api.example.com\\nAccept: application/json', status: '200 OK', body: '{ "id": "42", "name": "Ada" }' }],
      ['h2', 'Handle errors'],
      ['p', 'Failed requests throw a <code>RelayError</code> with a <code>kind</code>: <code>timeout</code>, <code>network</code> or <code>http</code>. See <a href="#/errors">Errors</a>, and <a href="#/status-codes">Status codes</a> for what each answer does.'],
    ] },
    { group: 'Guides', id: 'configuration', title: 'Configuration', lead: 'Options you can set once on the client, or per request.', blocks: [
      ['h2', 'Client options'],
      ['table', [['Option', 'Default', 'What it does'], ['baseUrl', 'none', 'Prefix for every relative path.'], ['timeout', '10000', 'Milliseconds before a request is abandoned.'], ['retries', '2', 'Extra attempts for network errors and 5xx answers.'], ['headers', '{}', 'Sent with every request.']]],
      ['v2', ['h2', 'Hooks']],
      ['v2', ['p', 'v2 adds <code>onRequest</code> and <code>onResponse</code> hooks, for example to attach a fresh token.']],
      ['v2', ['code', { TypeScript: "const api = createClient({\\n  baseUrl: '/api',\\n  onRequest: async (req) => {\\n    req.headers.set('Authorization', \`Bearer \${await getToken()}\`);\\n  },\\n});" }]],
    ] },
    { group: 'Guides', id: 'errors', title: 'Errors', lead: 'Tell a timeout from a 404 from a dropped connection.', blocks: [
      ['h2', 'The error object'],
      ['table', [['Field', 'Meaning'], ['kind', "'timeout', 'network' or 'http'"], ['status', 'The HTTP status, for http errors'], ['body', 'The parsed response body, when there is one']]],
      ['h2', 'Example'],
      ['p', 'A {404} answer throws an http error with the body the API sent:'],
      ['http', { request: 'GET /users/7', status: '404 Not Found', body: '{ "error": "No user with id 7" }' }],
      ['code', { TypeScript: "try {\\n  await api.get('/users/42');\\n} catch (err) {\\n  if (err.kind === 'http' && err.status === 404) return null;\\n  throw err;\\n}" }],
    ] },
    { group: 'Guides', id: 'retries', title: 'Retries', lead: 'Relay retries safe requests that fail for temporary reasons.', blocks: [
      ['h2', 'What is retried'],
      ['p', 'GET, HEAD, PUT and DELETE requests that hit a network error, a timeout, or a {502}, {503} or {504} answer. A {500} is not retried: the request reached the server, and sending it again may not help.'],
      ['h2', 'Backoff'],
      ['p', 'Waits double each time, starting at 300 ms, with some randomness so many clients do not retry at once.'],
      ['note', 'POST is never retried by default, because it may not be safe to send twice. Pass <code>retries</code> on the request when you know it is.'],
    ] },
    { group: 'API reference', id: 'create-client', title: 'createClient()', lead: 'Makes a client with shared options.', blocks: [
      ['h2', 'Signature'],
      ['code', { TypeScript: 'createClient(options?: ClientOptions): Client' }],
      ['h2', 'Returns'],
      ['p', 'A client with <code>get</code>, <code>post</code>, <code>put</code>, <code>patch</code>, <code>delete</code> and <code>request</code> methods.'],
    ] },
    { group: 'API reference', id: 'request', title: 'client.request()', lead: 'The method every shortcut calls.', blocks: [
      ['h2', 'Signature'],
      ['code', { TypeScript: 'request<T>(method: string, path: string, options?: RequestOptions): Promise<T>' }],
      ['h2', 'Options'],
      ['table', [['Option', 'What it does'], ['body', 'Sent as JSON unless it is FormData or a string.'], ['query', 'An object turned into the query string.'], ['signal', 'An AbortSignal to cancel the request.']]],
    ] },
    { group: 'API reference', id: 'status-codes', title: 'Status codes', lead: 'What Relay does with each kind of answer.', blocks: [
      ['statuses', [
        ['200', 'OK', 'Returns the parsed body.'],
        ['204', 'No Content', 'Returns null.'],
        ['301', 'Moved Permanently', 'Follows it, up to 5 redirects.'],
        ['304', 'Not Modified', 'Returns the cached body when you sent an ETag.'],
        ['400', 'Bad Request', 'Throws an http error with the body the API sent.'],
        ['401', 'Unauthorized', 'Throws. Refresh the token and send the request again.'],
        ['404', 'Not Found', 'Throws an http error. Catch it to return null.'],
        ['429', 'Too Many Requests', 'Waits for the Retry-After header, then retries if retries are left.'],
        ['500', 'Internal Server Error', 'Throws without retrying.'],
        ['502', 'Bad Gateway', 'Retries with backoff.'],
        ['503', 'Service Unavailable', 'Retries with backoff.'],
        ['504', 'Gateway Timeout', 'Retries with backoff.'],
      ]],
      ['p', 'See <a href="#/retries">Retries</a> for the backoff, and <a href="#/errors">Errors</a> for the error object.'],
    ] },
  ];

  let version = '2';
  const byId = (id) => DOCS.find((d) => d.id === id);
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const visibleBlocks = (doc) => doc.blocks.flatMap((b) => (b[0] === 'v1' || b[0] === 'v2' ? (b[0] === \`v\${version}\` ? [b[1]] : []) : [b]));

  // Sidebar: one collapsible group per section
  const side = document.getElementById('side');
  const groups = [...new Set(DOCS.map((d) => d.group))];
  side.innerHTML = groups.map((g) => \`<details open><summary>\${esc(g)}</summary><ul>\${DOCS.filter((d) => d.group === g).map((d) => \`<li><a href="#/\${d.id}" data-id="\${d.id}">\${esc(d.title)}</a></li>\`).join('')}</ul></details>\`).join('');

  let codeCount = 0;
  function renderBlock([kind, value]) {
    if (kind === 'p') return \`<p>\${statuses(value)}</p>\`;
    if (kind === 'note') return \`<div class="note"><strong>Note:</strong> \${statuses(value)}</div>\`;
    if (kind === 'http') return \`<div class="exchange"><p class="exchange-label"><span>Request</span></p><pre><code>\${esc(value.request)}</code></pre><p class="exchange-label"><span>Response</span></p><pre><code><span class="status-line">HTTP/1.1 \${status(value.status.slice(0, 3))}\${esc(value.status.slice(3))}</span>\\n\\n\${highlight(value.body)}</code></pre></div>\`;
    if (kind === 'statuses') return \`<table><thead><tr><th>Status</th><th>Meaning</th><th>What Relay does</th></tr></thead><tbody>\${value.map(([n, name, does]) => \`<tr><td>\${status(n)}</td><td>\${esc(name)}</td><td>\${esc(does)}</td></tr>\`).join('')}</tbody></table>\`;
    if (kind === 'h2' || kind === 'h3') return \`<\${kind} id="\${slug(value)}">\${esc(value)}<a class="anchor" href="#/\${current}/\${slug(value)}" aria-label="Link to \${esc(value)}">#</a></\${kind}>\`;
    if (kind === 'table') return \`<table><thead><tr>\${value[0].map((h) => \`<th>\${esc(h)}</th>\`).join('')}</tr></thead><tbody>\${value.slice(1).map((r) => \`<tr>\${r.map((c, i) => \`<td>\${i === 0 ? \`<code>\${esc(c)}</code>\` : esc(c)}</td>\`).join('')}</tr>\`).join('')}</tbody></table>\`;
    if (kind === 'code') {
      const id = \`code\${codeCount++}\`;
      const labels = Object.keys(value);
      return \`<div class="code" data-code="\${id}"><div class="code-bar"><div class="code-tabs" role="tablist" aria-label="Code language">\${labels.map((l, i) => \`<button type="button" role="tab" id="\${id}-t\${i}" aria-controls="\${id}-p\${i}" aria-selected="\${i === 0}" tabindex="\${i === 0 ? 0 : -1}" data-label="\${esc(l)}">\${esc(l)}</button>\`).join('')}</div><button type="button" class="code-copy">Copy</button></div>\${labels.map((l, i) => \`<pre role="tabpanel" id="\${id}-p\${i}" aria-labelledby="\${id}-t\${i}"\${i ? ' hidden' : ''}><code>\${highlight(value[l])}</code></pre>\`).join('')}</div>\`;
    }
    return '';
  }

  // The visitor's preferred tab (npm or pnpm, TypeScript or JavaScript) is kept across blocks and pages
  let preferred = [];
  try { preferred = JSON.parse(localStorage.getItem('relay-docs-tabs') || '[]'); } catch {}
  function selectTab(block, label) {
    for (const tab of block.querySelectorAll('[role="tab"]')) {
      const on = tab.dataset.label === label;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
    }
  }
  function applyPreferredTabs() {
    for (const block of document.querySelectorAll('.code')) {
      const labels = [...block.querySelectorAll('[role="tab"]')].map((t) => t.dataset.label);
      const pick = preferred.find((p) => labels.includes(p));
      if (pick) selectTab(block, pick);
    }
  }
  const page = document.querySelector('.page');
  page.addEventListener('click', async (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) {
      preferred = [tab.dataset.label, ...preferred.filter((p) => p !== tab.dataset.label)].slice(0, 6);
      try { localStorage.setItem('relay-docs-tabs', JSON.stringify(preferred)); } catch {}
      applyPreferredTabs();
      return;
    }
    const copy = e.target.closest('.code-copy');
    if (copy) {
      const text = copy.closest('.code').querySelector('pre:not([hidden])').textContent;
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy'; }
      setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
    }
  });
  page.addEventListener('keydown', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (!tab || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const tabs = [...tab.parentElement.children];
    const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.click();
    next.focus();
  });

  let current = 'introduction';
  function renderPage(id, section) {
    const doc = byId(id) || DOCS[0];
    current = doc.id;
    codeCount = 0;
    const blocks = visibleBlocks(doc);
    page.innerHTML = \`<h1>\${esc(doc.title)}</h1><p class="lead">\${esc(doc.lead)}</p>\${blocks.map(renderBlock).join('')}\`;
    applyPreferredTabs();
    const heads = blocks.filter((b) => b[0] === 'h2');
    document.querySelector('.toc').innerHTML = heads.length ? \`<p>On this page</p><ul>\${heads.map((h) => \`<li><a href="#/\${doc.id}/\${slug(h[1])}">\${esc(h[1])}</a></li>\`).join('')}</ul>\` : '';
    for (const a of side.querySelectorAll('a')) {
      if (a.dataset.id === doc.id) { a.setAttribute('aria-current', 'page'); a.closest('details').open = true; } else a.removeAttribute('aria-current');
    }
    const i = DOCS.indexOf(doc);
    const prev = DOCS[i - 1];
    const next = DOCS[i + 1];
    document.querySelector('.pager').innerHTML = (prev ? \`<a href="#/\${prev.id}"><small>Previous</small>\${esc(prev.title)}</a>\` : '<span></span>') + (next ? \`<a class="next" href="#/\${next.id}"><small>Next</small>\${esc(next.title)}</a>\` : '');
    document.title = \`\${doc.title} | Relay docs\`;
    const target = section && document.getElementById(section);
    if (target) target.scrollIntoView(); else scrollTo(0, 0);
  }

  // Versions: the choice is kept in the URL's query-free state and in localStorage
  function setVersion(v) {
    version = v;
    for (const b of document.querySelectorAll('[data-version]')) b.setAttribute('aria-pressed', String(b.dataset.version === v));
    document.querySelector('.old-version').hidden = v === '2';
    try { localStorage.setItem('relay-docs-version', v); } catch {}
    renderPage(current);
  }
  for (const b of document.querySelectorAll('[data-version]')) b.addEventListener('click', () => setVersion(b.dataset.version));
  document.querySelector('[data-version-link]').addEventListener('click', (e) => { e.preventDefault(); setVersion('2'); });

  // Theme
  const themeButton = document.querySelector('.theme');
  function applyTheme(t) {
    root.dataset.theme = t;
    themeButton.textContent = t === 'dark' ? 'Light' : 'Dark';
    themeButton.setAttribute('aria-label', \`Switch to \${t === 'dark' ? 'light' : 'dark'} theme\`);
  }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('relay-docs-theme'); } catch {}
  applyTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeButton.addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(t);
    try { localStorage.setItem('relay-docs-theme', t); } catch {}
  });

  // Phone menu
  const menu = document.querySelector('.menu');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    side.toggleAttribute('data-open', open);
  });
  side.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.setAttribute('aria-expanded', 'false'); side.removeAttribute('data-open'); } });

  // Search: pages and headings, ranked by where the words match; "/" or Ctrl+K opens it
  const dialog = document.querySelector('.search');
  const input = document.getElementById('q');
  const results = document.getElementById('results');
  let hits = [];
  let active = 0;
  function index() {
    return DOCS.flatMap((d) => [{ id: d.id, title: d.title, where: d.group, text: \`\${d.title} \${d.lead}\` }]
      .concat(d.blocks.filter((b) => b[0] === 'h2' || (b[0] === 'v2' && b[1][0] === 'h2')).map((b) => { const t = b[0] === 'h2' ? b[1] : b[1][1]; return { id: d.id, section: slug(t), title: t, where: d.title, text: t }; })));
  }
  function search(q) {
    const words = q.toLowerCase().split(/\\s+/).filter(Boolean);
    if (!words.length) return [];
    return index()
      .map((e) => ({ e, score: words.every((w) => e.text.toLowerCase().includes(w)) ? (e.title.toLowerCase().startsWith(words[0]) ? 3 : e.title.toLowerCase().includes(words[0]) ? 2 : 1) : 0 }))
      .filter((r) => r.score).sort((a, b) => b.score - a.score).slice(0, 8).map((r) => r.e);
  }
  const mark = (text, q) => {
    const w = q.trim().split(/\\s+/)[0];
    const i = w ? text.toLowerCase().indexOf(w.toLowerCase()) : -1;
    return i < 0 ? esc(text) : \`\${esc(text.slice(0, i))}<mark>\${esc(text.slice(i, i + w.length))}</mark>\${esc(text.slice(i + w.length))}\`;
  };
  function renderResults() {
    hits = search(input.value);
    active = 0;
    results.innerHTML = hits.length
      ? hits.map((h, i) => \`<li role="option" id="hit\${i}" aria-selected="\${i === 0}" data-i="\${i}">\${mark(h.title, input.value)}<small>\${esc(h.where)}</small></li>\`).join('')
      : input.value.trim() ? '<li>No matches. Try a shorter word.</li>' : '';
    input.setAttribute('aria-activedescendant', hits.length ? 'hit0' : '');
  }
  function openHit(h) {
    dialog.close();
    location.hash = \`#/\${h.id}\${h.section ? \`/\${h.section}\` : ''}\`;
  }
  function openSearch() {
    input.value = '';
    renderResults();
    dialog.showModal();
    input.focus();
  }
  document.querySelector('.search-open').addEventListener('click', openSearch);
  document.querySelector('.search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  input.addEventListener('input', renderResults);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hits.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      for (const li of results.children) li.setAttribute('aria-selected', String(li.dataset.i === String(active)));
      input.setAttribute('aria-activedescendant', \`hit\${active}\`);
      document.getElementById(\`hit\${active}\`).scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && hits[active]) {
      e.preventDefault();
      openHit(hits[active]);
    }
  });
  results.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) openHit(hits[Number(li.dataset.i)]); });
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest('input, textarea, [contenteditable="true"]');
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      if (!dialog.open) openSearch();
    }
  });

  function route() {
    const [, id = 'introduction', section = ''] = (location.hash || '#/introduction').split('/');
    renderPage(byId(id) ? id : 'introduction', section);
  }
  addEventListener('hashchange', route);
  let savedVersion = '2';
  try { savedVersion = localStorage.getItem('relay-docs-version') || '2'; } catch {}
  version = savedVersion === '1' ? '1' : '2';
  for (const b of document.querySelectorAll('[data-version]')) b.setAttribute('aria-pressed', String(b.dataset.version === version));
  document.querySelector('.old-version').hidden = version === '2';
  route();
})();`,
      "README.md": `# Relay docs, a documentation portal

A documentation site for a library or API, built on one idea: every request has an answer. Examples show the call and the response it gets, and status codes are coloured by class wherever they appear (2xx green, 3xx blue, 4xx amber, 5xx red), so the colour on a page always means a status. Grouped, collapsible navigation, pages with code samples in tabs, copy buttons, an "On this page" list, a search dialog, a version switch and light and dark themes. Plain HTML, CSS and JavaScript, no build step. The sample docs describe "Relay", an imaginary HTTP client.

## Run it

Open \`index.html\`. Each page has its own address (\`#/installation\`, \`#/errors/the-error-object\`), so links into the docs work.

## Write your docs

All pages live in \`DOCS\` at the top of \`app.js\`. A page has a \`group\` (its sidebar section), an \`id\` (its address), a \`title\`, a \`lead\` and a list of \`blocks\`:

- \`['p', 'Text, with <code>inline code</code> and links allowed']\`
- \`['h2', 'Section']\` and \`['h3', 'Subsection']\` (h2s appear in "On this page" and in search)
- \`['code', { npm: '...', pnpm: '...' }]\`: one tab per key; readers' tab choice is remembered across pages
- \`['note', 'A highlighted aside']\`
- \`['table', [['Header', ...], ['row', ...]]]\`
- \`['http', { request: 'GET /users/42', status: '200 OK', body: '{ ... }' }]\`: a request and the response it gets
- \`['statuses', [['404', 'Not Found', 'What happens'], ...]]\`: a status table, codes coloured by class

In text, write \`{404}\` to colour a status code by its class; inside code samples, status codes are coloured on their own. The four class colours are \`--pz-2xx\` to \`--pz-5xx\` in \`styles.css\` (with \`--pz-code-2xx\` to \`--pz-code-5xx\` for the dark code panels).

Wrap a block as \`['v1', block]\` or \`['v2', block]\` to show it in that version only. To add a version, add a button with \`data-version\` and use the same tag in your blocks.

To keep docs in Markdown files instead, convert them to this block list at build time or load a JSON file before \`route()\` runs.

## What is built in

- Search opens with \`/\` or Ctrl+K (Cmd+K on Mac), moves with the arrow keys and opens with Enter.
- Code tabs follow the WAI-ARIA tabs pattern; arrow keys switch them.
- Headings have their own links, and the current page is marked in the sidebar.
- The version and theme choices are remembered.`,
    },
  },
  {
    id: "startup-landing-page",
    title: "Startup Landing Page",
    label: "Landing Page - Prizm",
    category: 'template',
    description: "Conversion-focused landing page with hero sections, feature grids, pricing tables, testimonials, and calls to action.",
    tagline: "A product landing page with a working demo, features, pricing and a signup.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2000,
    priceDisplay: '$20',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["landing-page", "pricing", "signup"],
    previewColors: ["#14213D", "#FCA311", "#F5F5F0"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Overlap, meeting times across time zones</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500;600;700&family=Figtree:wght@400;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav wrap">
  <a class="brand" href="#">Overlap</a>
  <nav aria-label="Main">
    <a href="#features">Features</a>
    <a href="#pricing">Pricing</a>
    <a href="#faq">FAQ</a>
  </nav>
  <a class="btn btn-small" href="#signup">Start free</a>
</header>

<main id="main">
  <section class="hero wrap">
    <div class="hero-copy">
      <h1>Find a meeting time across every time zone.</h1>
      <p class="lede">Add your team's cities and see the hours everyone is awake.</p>
      <form class="signup inline-signup" novalidate>
        <label class="pz-visually-hidden" for="hero-email">Work email</label>
        <input id="hero-email" name="email" type="email" placeholder="you@company.com" autocomplete="email" />
        <button class="btn btn-primary" type="submit">Start free</button>
        <p class="signup-msg" role="status"></p>
      </form>
    </div>

    <!-- The product itself: a working overlap finder -->
    <div class="demo" aria-label="Try it: overlapping working hours">
      <div class="demo-head">
        <p class="demo-title">Working hours, 9 to 6 local</p>
        <div class="zones" role="group" aria-label="Cities"></div>
      </div>
      <div class="rows"></div>
      <p class="overlap-text" aria-live="polite"></p>
    </div>
  </section>

  <section id="features" class="features wrap" aria-labelledby="features-title">
    <h2 id="features-title">Everything a scattered team needs</h2>
    <div class="feature-grid">
      <article><h3>Live overlap</h3><p>The shared window updates as you add cities, daylight saving included.</p></article>
      <article><h3>One link to book</h3><p>Send a link that only offers times inside everyone's day.</p></article>
      <article><h3>Calendar sync</h3><p>Connects to Google and Outlook calendars, so busy time stays busy.</p></article>
      <article><h3>Fair rotation</h3><p>Recurring meetings rotate so the same person is not always up late.</p></article>
    </div>
  </section>

  <section class="how wrap" aria-labelledby="how-title">
    <h2 id="how-title">How teams use it</h2>
    <div class="how-grid">
      <figure>
        <img src="images/studio.jpg" alt="An attic studio with an arched window and a sunlit floor" width="1280" height="720" loading="lazy" />
        <figcaption><strong>Small studios</strong> plan reviews with clients two continents away.</figcaption>
      </figure>
      <figure>
        <img src="images/office.jpg" alt="A bright room with bare timber walls and small high windows" width="1280" height="960" loading="lazy" />
        <figcaption><strong>Remote teams</strong> keep one standup that works for everyone.</figcaption>
      </figure>
    </div>
  </section>

  <section id="pricing" class="pricing wrap" aria-labelledby="pricing-title">
    <div class="pricing-head">
      <h2 id="pricing-title">Simple pricing</h2>
      <div class="billing" role="group" aria-label="Billing period">
        <button type="button" aria-pressed="true" data-billing="monthly">Monthly</button>
        <button type="button" aria-pressed="false" data-billing="yearly">Yearly, 2 months free</button>
      </div>
    </div>
    <div class="plans">
      <article class="plan">
        <h3>Free</h3>
        <p class="price"><span data-monthly="0" data-yearly="0">$0</span></p>
        <ul><li>Up to 4 cities</li><li>One booking link</li><li>Community help</li></ul>
        <a class="btn" href="#signup">Start free</a>
      </article>
      <article class="plan featured">
        <h3>Team</h3>
        <p class="price"><span data-monthly="8" data-yearly="80">$8</span><span class="per"> per person a month</span></p>
        <ul><li>Unlimited cities</li><li>Calendar sync</li><li>Fair rotation</li><li>Email help</li></ul>
        <a class="btn btn-primary" href="#signup">Try Team free</a>
      </article>
      <article class="plan">
        <h3>Company</h3>
        <p class="price"><span data-monthly="14" data-yearly="140">$14</span><span class="per"> per person a month</span></p>
        <ul><li>Everything in Team</li><li>Single sign-on</li><li>Admin controls</li><li>Priority help</li></ul>
        <a class="btn" href="#signup">Contact sales</a>
      </article>
    </div>
  </section>

  <section class="quotes wrap" aria-labelledby="quotes-title">
    <h2 id="quotes-title">What customers say</h2>
    <div class="quote-grid">
      <blockquote class="quote-slot">
        <p>Add a real quote from a customer here: one or two sentences about the result they got.</p>
        <footer>Customer name, role at company</footer>
      </blockquote>
      <blockquote class="quote-slot">
        <p>A second quote works best from a different kind of customer, such as a larger team.</p>
        <footer>Customer name, role at company</footer>
      </blockquote>
    </div>
  </section>

  <section id="faq" class="faq wrap" aria-labelledby="faq-title">
    <h2 id="faq-title">Questions</h2>
    <details><summary>Does it handle daylight saving?</summary><p>Yes. Times use each city's own rules, so the overlap moves when clocks change.</p></details>
    <details><summary>Do my teammates need accounts?</summary><p>No. People you invite can see and book times from the link.</p></details>
    <details><summary>Can I cancel any time?</summary><p>Yes. Paid plans stop at the end of the period, and you keep the free plan.</p></details>
  </section>

  <section id="signup" class="cta wrap" aria-labelledby="cta-title">
    <h2 id="cta-title">Start finding times today</h2>
    <p>Free for small teams. No card needed.</p>
    <form class="signup" novalidate>
      <label class="pz-visually-hidden" for="cta-email">Work email</label>
      <input id="cta-email" name="email" type="email" placeholder="you@company.com" autocomplete="email" />
      <button class="btn btn-primary" type="submit">Create my account</button>
      <p class="signup-msg" role="status"></p>
    </form>
  </section>
</main>

<footer class="foot wrap">
  <p>© <span class="year">2026</span> Overlap. Sample product for this template.</p>
  <p class="credits">Photos: <a href="https://commons.wikimedia.org/wiki/File:Interior_of_Camille_Pissarro_s_studio_at_%C3%89ragny-sur-Epte_-_2026.jpg">AlexDS05</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Brettsperrholzkonstruktion.jpg">RoterRolf</a> (CC0), via Wikimedia Commons.</p>
</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Tokens: change these to rebrand */
:root {
  --pz-bg: #f5f5f0;
  --pz-surface: #ffffff;
  --pz-ink: #14213d;
  --pz-muted: #4d566b;
  --pz-rule: #d9dbd2;
  --pz-accent: #fca311;
  --pz-on-accent: #14213d;
  --pz-band: #14213d;
  --pz-on-band: #f5f5f0;
  --pz-hour: #e4e6de;
  --pz-awake: #9fb4d9;
  --pz-shared: #fca311;
  --pz-error: #b4232f;
  --pz-focus: #14213d;
  --pz-display: "Familjen Grotesk", system-ui, sans-serif;
  --pz-body: "Figtree", system-ui, sans-serif;
  --pz-wrap: 74rem;
}

body { background: var(--pz-bg); color: var(--pz-ink); font: 17px/1.6 var(--pz-body); }
h1, h2, h3 { font-family: var(--pz-display); line-height: 1.08; margin: 0; overflow-wrap: break-word; min-width: 0; }
a { color: inherit; }
.wrap { width: min(100% - 40px, var(--pz-wrap)); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--pz-ink); color: var(--pz-bg); z-index: 20; }
.skip:focus { top: 12px; }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 10px 22px; border-radius: 10px; border: 1.5px solid var(--pz-ink); background: transparent; font-weight: 600; text-decoration: none; cursor: pointer; transition: transform 120ms ease, background-color 120ms ease; }
.btn:hover { background: var(--pz-surface); }
.btn:active { transform: translateY(1px); }
.btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.btn-primary:hover { background: var(--pz-accent); filter: brightness(1.05); }
.btn-small { min-height: 40px; padding: 6px 16px; }

.nav { display: flex; align-items: center; gap: 32px; min-height: 72px; }
.brand { font: 800 1.4rem var(--pz-display); text-decoration: none; }
.nav nav { display: flex; gap: 24px; margin-right: auto; }
.nav nav a { text-decoration: none; color: var(--pz-muted); }
.nav nav a:hover { color: var(--pz-ink); }
@media (max-width: 640px) { .nav nav { display: none; } .nav { justify-content: space-between; } }

/* Hero: words on the left, the working product on the right */
.hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 56px; align-items: center; padding-block: 48px 80px; }
.hero h1 { font-size: clamp(2.6rem, 5.2vw, 4.4rem); font-weight: 700; letter-spacing: -0.025em; }
.lede { font-size: 1.25rem; color: var(--pz-muted); margin: 20px 0 28px; max-width: 32ch; }
@media (max-width: 920px) { .hero { grid-template-columns: minmax(0, 1fr); } }

.signup { display: flex; flex-wrap: wrap; gap: 10px; max-width: 30rem; }
.signup input { flex: 1 1 220px; min-height: 48px; padding: 8px 14px; border: 1.5px solid var(--pz-rule); border-radius: 10px; background: var(--pz-surface); }
.signup input[aria-invalid="true"] { border-color: var(--pz-error); }
.signup-msg { flex-basis: 100%; margin: 0; min-height: 1.5em; font-size: 0.95rem; }
.signup-msg.bad { color: var(--pz-error); }

.demo { background: var(--pz-surface); border: 1px solid var(--pz-rule); border-radius: 16px; padding: 24px; box-shadow: 0 24px 60px rgb(20 33 61 / 0.12); }
.demo-head { display: grid; gap: 12px; margin-bottom: 16px; }
.demo-title { margin: 0; font-weight: 600; }
.zones { display: flex; flex-wrap: wrap; gap: 6px; }
.zones button { min-height: 34px; padding: 4px 12px; border-radius: 6px; border: 1px solid var(--pz-rule); background: transparent; cursor: pointer; font-size: 0.9rem; }
.zones button[aria-pressed="true"] { background: var(--pz-ink); color: var(--pz-bg); border-color: var(--pz-ink); }
.rows { display: grid; gap: 8px; }
.row { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 10px; align-items: center; font-size: 0.85rem; }
.hours { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: 2px; height: 28px; }
.hours span { background: var(--pz-hour); border-radius: 3px; }
.hours span.awake { background: var(--pz-awake); }
.hours span.shared { background: var(--pz-shared); }
.axis { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 10px; font-size: 0.75rem; color: var(--pz-muted); margin-top: 4px; }
.axis div { display: flex; justify-content: space-between; }
.overlap-text { margin: 16px 0 0; font-weight: 600; min-height: 1.6em; }

.features, .how, .pricing, .quotes, .faq { padding-block: 72px; border-top: 1px solid var(--pz-rule); }
section h2 { font-size: clamp(2rem, 3.6vw, 3rem); font-weight: 600; margin-bottom: 32px; letter-spacing: -0.02em; }
.feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 32px; }
.feature-grid h3 { font-size: 1.3rem; margin-bottom: 8px; }
.feature-grid p { margin: 0; color: var(--pz-muted); }

.how-grid { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 24px; }
.how-grid figure { margin: 0; }
.how-grid img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 14px; }
.how-grid figcaption { margin-top: 12px; color: var(--pz-muted); }
.how-grid strong { color: var(--pz-ink); }
@media (max-width: 760px) { .how-grid { grid-template-columns: minmax(0, 1fr); } }

.pricing-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 16px; }
.billing { display: flex; gap: 4px; padding: 4px; border: 1px solid var(--pz-rule); border-radius: 12px; background: var(--pz-surface); }
.billing button { min-height: 38px; padding: 4px 14px; border: 0; border-radius: 9px; background: transparent; cursor: pointer; }
.billing button[aria-pressed="true"] { background: var(--pz-ink); color: var(--pz-bg); }
.plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 20px; margin-top: 8px; }
.plan { display: flex; flex-direction: column; gap: 14px; padding: 28px; background: var(--pz-surface); border: 1px solid var(--pz-rule); border-radius: 16px; }
.plan.featured { border: 2px solid var(--pz-ink); }
.plan h3 { font-size: 1.4rem; }
.price { margin: 0; font: 800 2.6rem var(--pz-display); }
.per { font: 400 0.95rem var(--pz-body); color: var(--pz-muted); }
.plan ul { margin: 0 0 8px; padding-left: 1.1em; color: var(--pz-muted); flex: 1; }

.quote-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 20px; }
.quote-slot { margin: 0; padding: 28px; border: 1.5px dashed var(--pz-rule); border-radius: 16px; }
.quote-slot p { margin: 0 0 16px; font-size: 1.15rem; }
.quote-slot footer { color: var(--pz-muted); }

.faq details { border-bottom: 1px solid var(--pz-rule); padding: 18px 0; max-width: 48rem; }
.faq summary { cursor: pointer; font-weight: 600; font-size: 1.1rem; }
.faq details p { margin: 10px 0 0; color: var(--pz-muted); }

.cta { margin-block: 24px 72px; padding: 56px; border-radius: 24px; background: var(--pz-band); color: var(--pz-on-band); }
.cta h2 { margin-bottom: 8px; }
.cta p { margin: 0 0 24px; }
.cta input { border-color: transparent; color: var(--pz-ink); }
@media (max-width: 640px) { .cta { padding: 32px 24px; } }

.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding-block: 24px 48px; color: var(--pz-muted); font-size: 0.875rem; }
.foot p { margin: 0; }`,
      "app.js": `// Overlap landing page: the working overlap demo, billing switch and signup checks.
(function () {
  // Cities and their UTC offsets for today, worked out by the browser so daylight saving is right
  const CITIES = [
    ['San Francisco', 'America/Los_Angeles'],
    ['New York', 'America/New_York'],
    ['London', 'Europe/London'],
    ['Berlin', 'Europe/Berlin'],
    ['Lagos', 'Africa/Lagos'],
    ['Bangalore', 'Asia/Kolkata'],
    ['Singapore', 'Asia/Singapore'],
    ['Sydney', 'Australia/Sydney'],
  ];
  const START = 9;
  const END = 18;
  function offsetHours(timeZone, date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(date);
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
    return Math.round((asUtc - date.getTime()) / 900000) / 4;
  }
  /** UTC hours (0-23) when a city is between START and END local time. */
  function awakeUtcHours(offset) {
    const hours = new Set();
    for (let local = START; local < END; local++) hours.add((((local - offset) % 24) + 24) % 24 | 0);
    return hours;
  }

  let selected = ['New York', 'London', 'Lagos'];
  const zonesEl = document.querySelector('.zones');
  const rowsEl = document.querySelector('.rows');
  const text = document.querySelector('.overlap-text');
  zonesEl.innerHTML = CITIES.map(([name]) => \`<button type="button" aria-pressed="false" data-city="\${name}">\${name}</button>\`).join('');

  function render() {
    for (const b of zonesEl.children) b.setAttribute('aria-pressed', String(selected.includes(b.dataset.city)));
    const rows = CITIES.filter(([name]) => selected.includes(name)).map(([name, tz]) => ({ name, offset: offsetHours(tz) }));
    const sets = rows.map((r) => awakeUtcHours(r.offset));
    const shared = [...Array(24).keys()].filter((h) => sets.length > 0 && sets.every((s) => s.has(h)));
    rowsEl.innerHTML = rows.map((r, i) => \`<div class="row"><span>\${r.name}</span><div class="hours" aria-hidden="true">\${[...Array(24).keys()].map((h) => \`<span class="\${shared.includes(h) ? 'shared' : sets[i].has(h) ? 'awake' : ''}"></span>\`).join('')}</div></div>\`).join('')
      + '<div class="axis" aria-hidden="true"><span>UTC</span><div><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div>';
    if (rows.length < 2) text.textContent = 'Pick at least two cities.';
    else if (!shared.length) text.textContent = 'No shared hours. Someone has to start early or stay late.';
    else {
      const first = rows[0];
      const local = (h) => \`\${String((((h + first.offset) % 24) + 24) % 24 | 0).padStart(2, '0')}:00\`;
      text.textContent = \`\${shared.length} shared \${shared.length === 1 ? 'hour' : 'hours'}: \${local(shared[0])} to \${local(shared[shared.length - 1] + 1)} in \${first.name}.\`;
    }
  }
  zonesEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-city]');
    if (!b) return;
    const city = b.dataset.city;
    selected = selected.includes(city) ? selected.filter((c) => c !== city) : [...selected, city];
    render();
  });
  render();

  // Monthly or yearly prices
  for (const b of document.querySelectorAll('[data-billing]')) {
    b.addEventListener('click', () => {
      const period = b.dataset.billing;
      for (const x of document.querySelectorAll('[data-billing]')) x.setAttribute('aria-pressed', String(x === b));
      for (const price of document.querySelectorAll('[data-monthly]')) {
        price.textContent = \`$\${price.dataset[period]}\`;
        const per = price.nextElementSibling;
        if (per) per.textContent = period === 'yearly' ? ' per person a year' : ' per person a month';
      }
    });
  }

  // Signup forms: check the email, then hand it to createAccount (see README to connect it)
  async function createAccount(email) {
    // Replace with your signup request, e.g. fetch('/api/signup', { method: 'POST', body: JSON.stringify({ email }) })
    await new Promise((resolve) => setTimeout(resolve, 500));
    return email;
  }
  for (const form of document.querySelectorAll('.signup')) {
    const input = form.querySelector('input');
    const msg = form.querySelector('.signup-msg');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      const ok = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
      input.setAttribute('aria-invalid', String(!ok));
      msg.classList.toggle('bad', !ok);
      if (!ok) {
        msg.textContent = email ? 'That email address does not look right.' : 'Enter your work email.';
        input.focus();
        return;
      }
      msg.textContent = 'Creating your account...';
      await createAccount(email);
      msg.textContent = \`Check \${email} for a link to finish signing up.\`;
      form.reset();
    });
  }

  for (const el of document.querySelectorAll('.year')) el.textContent = String(new Date().getFullYear());
})();`,
      "README.md": `# Landing Page

A product landing page built around a working demo: the hero shows the product doing its job, followed by features, a photo section, pricing with a monthly and yearly switch, slots for customer quotes, an FAQ and a signup. Plain HTML, CSS and JavaScript.

## Run it

Open \`index.html\`.

## Make it yours

- **Words:** all copy is in \`index.html\`. The sample product is "Overlap", a time-zone planner; replace its name, claims and prices with your own.
- **The demo:** the hero's overlap finder is real (it uses the browser's time-zone data). Swap it for your own product: a screenshot, a short video, or a small working version of the thing you sell. A working demo persuades better than a drawing of one.
- **Prices:** each price has \`data-monthly\` and \`data-yearly\` values; the switch shows one or the other.
- **Customer quotes:** the two dashed slots are placeholders on purpose. Fill them with real quotes from real customers, with their permission, or delete the section until you have some. Do not ship invented quotes.
- **Signup:** \`createAccount\` in \`app.js\` only waits. Point it at your signup endpoint or email tool (Mailchimp, ConvertKit, your own API).
- **Look:** the tokens at the top of \`styles.css\` set every colour and font.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/studio.jpg\` | "How teams use it", left photo | Landscape 4:3, at least 1280 x 960 |
| \`images/office.jpg\` | "How teams use it", right photo | Landscape 4:3, at least 1280 x 960 |

**To swap a photo:** save yours over the old file with the same name (for example \`images/studio.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/studio.jpg\`: empty attic studio with an arched window, timber beam and sunlit floor. By AlexDS05, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Interior_of_Camille_Pissarro_s_studio_at_%C3%89ragny-sur-Epte_-_2026.jpg
- \`images/office.jpg\`: a bright interior of bare cross laminated timber walls with small high windows. By RoterRolf, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Brettsperrholzkonstruktion.jpg
`,
    },
    assets: ["images/studio.jpg", "images/office.jpg"],
  },
  {
    id: "admin-panel-starter",
    title: "Admin Panel Starter",
    label: "Admin Panel - Prizm",
    category: 'template',
    description: "Administrative dashboard with user management, data tables, analytics, settings pages, and reusable interface components.",
    tagline: "Users, roles, a filterable data table, analytics and settings pages.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 3000,
    priceDisplay: '$30',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["admin", "users", "data-table", "settings"],
    previewColors: ["#84591A", "#F8F6F4", "#1E1A16"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Northgate</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<div class="shell">
  <aside class="rail" aria-label="Admin">
    <a class="brand" href="#users">
      <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><path d="M3 1.5h10l2 2v15H1v-15z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" /><circle cx="8" cy="5.5" r="1.75" fill="none" stroke="currentColor" stroke-width="1.5" /></svg>
      <span class="brand-name">Northgate</span>
    </a>
    <nav>
      <a href="#users" data-page="users">Users</a>
      <a href="#roles" data-page="roles">Roles</a>
      <a href="#analytics" data-page="analytics">Analytics</a>
      <a href="#audit" data-page="audit">Audit log</a>
      <a href="#settings" data-page="settings">Settings</a>
    </nav>
    <p class="who">Signed in as <strong>Marta Lindqvist</strong>, owner</p>
  </aside>

  <main id="content" class="main">
    <!-- Users: everyone who can get in, and who let them in -->
    <section class="page" data-page="users" aria-labelledby="users-title">
      <header class="page-head">
        <div>
          <h1 id="users-title">Users</h1>
          <p class="sub"><span class="user-count"></span></p>
        </div>
        <button class="btn btn-primary" type="button" data-open="invite">Invite people</button>
      </header>
      <div class="seg" role="group" aria-label="Show">
        <button type="button" aria-pressed="true" data-role="all">Everyone</button>
        <button type="button" aria-pressed="false" data-role="Admin">Admins</button>
        <button type="button" aria-pressed="false" data-role="Editor">Editors</button>
        <button type="button" aria-pressed="false" data-role="Viewer">Viewers</button>
        <button type="button" aria-pressed="false" data-role="suspended">Suspended</button>
      </div>
      <div class="bulk" hidden>
        <p><span class="bulk-count"></span> selected</p>
        <button class="btn" type="button" data-bulk="Editor">Make editor</button>
        <button class="btn" type="button" data-bulk="Viewer">Make viewer</button>
        <button class="btn" type="button" data-bulk="restore">Restore access</button>
        <button class="btn btn-danger" type="button" data-bulk="suspend">Suspend</button>
      </div>
      <div id="user-table"></div>
    </section>

    <!-- Roles -->
    <section class="page" data-page="roles" aria-labelledby="roles-title" hidden>
      <header class="page-head">
        <div>
          <h1 id="roles-title">Roles</h1>
          <p class="sub">What each role can do. The owner can always do everything.</p>
        </div>
        <button class="btn btn-primary" type="button" data-save-roles>Save changes</button>
      </header>
      <div class="matrix-wrap">
        <table class="matrix">
          <caption class="pz-visually-hidden">Permissions by role</caption>
          <thead><tr><th scope="col">Permission</th><th scope="col"><span class="tag">Admin</span></th><th scope="col"><span class="tag">Editor</span></th><th scope="col"><span class="tag">Viewer</span></th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
    </section>

    <!-- Analytics -->
    <section class="page" data-page="analytics" aria-labelledby="analytics-title" hidden>
      <header class="page-head">
        <div>
          <h1 id="analytics-title">Analytics</h1>
          <p class="sub">Sample data. Replace it with your own numbers.</p>
        </div>
      </header>
      <dl class="figures"></dl>
      <div class="split">
        <div class="panel"><div id="signins-chart"></div></div>
        <div class="panel">
          <h2>People by role</h2>
          <ul class="role-bars"></ul>
        </div>
      </div>
    </section>

    <!-- Audit log: the front desk's register -->
    <section class="page" data-page="audit" aria-labelledby="audit-title" hidden>
      <header class="page-head">
        <div>
          <h1 id="audit-title">Audit log</h1>
          <p class="sub">Who changed what, newest first.</p>
        </div>
      </header>
      <div class="register"></div>
    </section>

    <!-- Settings -->
    <section class="page" data-page="settings" aria-labelledby="settings-title" hidden>
      <header class="page-head">
        <div>
          <h1 id="settings-title">Settings</h1>
          <p class="sub">Rules for everyone in the workspace.</p>
        </div>
      </header>
      <form class="panel settings" novalidate>
        <div class="field">
          <label for="org-name">Workspace name</label>
          <input id="org-name" name="org" value="Northgate" required maxlength="60" autocomplete="organization" aria-describedby="org-name-msg" />
          <p class="field-msg" id="org-name-msg"></p>
        </div>
        <div class="field">
          <label for="domain">Allowed email domain</label>
          <input id="domain" name="domain" value="northgate.example" aria-describedby="domain-help domain-msg" />
          <p class="help" id="domain-help">Only addresses at this domain can be invited. Leave it empty to allow any.</p>
          <p class="field-msg" id="domain-msg"></p>
        </div>
        <div class="switch-row">
          <div>
            <p class="switch-label" id="mfa-label">Require two-step sign-in</p>
            <p class="help">Everyone sets up an authenticator app at their next sign-in.</p>
          </div>
          <button type="button" class="switch" role="switch" aria-checked="true" aria-labelledby="mfa-label" data-setting="mfa"></button>
        </div>
        <div class="switch-row">
          <div>
            <p class="switch-label" id="export-label">Allow data export</p>
            <p class="help">Admins can download user lists as CSV.</p>
          </div>
          <button type="button" class="switch" role="switch" aria-checked="false" aria-labelledby="export-label" data-setting="export"></button>
        </div>
        <div><button class="btn btn-primary" type="submit">Save settings</button></div>
      </form>
    </section>
  </main>
</div>

<!-- Invite people -->
<dialog class="dialog" data-dialog="invite" aria-labelledby="invite-title">
  <form method="dialog" class="dialog-body" novalidate>
    <h2 id="invite-title">Invite people</h2>
    <div class="field">
      <label for="invite-emails">Email addresses</label>
      <textarea id="invite-emails" rows="3" placeholder="leah@northgate.example, tomas@northgate.example" aria-describedby="invite-help invite-msg"></textarea>
      <p class="help" id="invite-help">Separate addresses with commas or new lines.</p>
      <p class="field-msg" id="invite-msg"></p>
    </div>
    <fieldset class="roles-pick">
      <legend>Role</legend>
      <label><input type="radio" name="invite-role" value="Admin" /> <span class="tag">Admin</span></label>
      <label><input type="radio" name="invite-role" value="Editor" checked /> <span class="tag">Editor</span></label>
      <label><input type="radio" name="invite-role" value="Viewer" /> <span class="tag">Viewer</span></label>
    </fieldset>
    <div class="dialog-actions">
      <button class="btn" type="button" data-close>Cancel</button>
      <button class="btn btn-primary" type="submit" value="send">Send invites</button>
    </div>
  </form>
</dialog>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Northgate. Concept: who can get in, and who let them.
   A front desk's key register: warm graphite surfaces, brass for the one action, roles as key tags,
   and an audit log set like the register's pages. Change the tokens to rebrand. */
:root {
  --pz-bg: #f8f6f4;
  --pz-rail: #f3f1ee;
  --pz-surface: #fefdfc;
  --pz-raised: #efece9;
  --pz-border: rgb(30 26 22 / 0.1);
  --pz-field: #95918d;
  --pz-text: #1e1a16;
  --pz-secondary: #56524d;
  --pz-muted: #6c6864;
  --pz-accent: #84591a;
  --pz-on-accent: #ffffff;
  --pz-focus: #84591a;
  --pz-success: #2b7440;
  --pz-danger: #a8372e;
  --pz-warning: #84591a;
  --pz-info: #386695;
  --pz-radius: 6px;
  --pz-radius-card: 10px;
  --pz-ring: 0 0 0 1px var(--pz-border);
  --pz-shadow: 0 2px 2px rgb(30 26 22 / 0.05), 0 4px 4px rgb(30 26 22 / 0.05), 0 8px 8px rgb(30 26 22 / 0.05), 0 16px 16px rgb(30 26 22 / 0.05), 0 32px 32px rgb(30 26 22 / 0.05);
  --pz-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pz-font: "Barlow", system-ui, sans-serif;
  --pz-scrim: rgb(30 26 22 / 0.45);
  color-scheme: light;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 400 15px/1.5 var(--pz-font); font-variant-numeric: tabular-nums; -webkit-font-smoothing: antialiased; }
h1, h2, p { margin: 0; }
h1, h2 { font-weight: 600; line-height: 1.2; overflow-wrap: break-word; min-width: 0; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 30; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-surface); }
.skip:focus { top: 12px; }

/* Buttons: brass for the page's one main action, red only for taking access away */
.btn, .pz-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 18px; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); font-weight: 500; cursor: pointer; transition: transform 150ms var(--pz-ease), background-color 150ms ease; }
.btn:active, .pz-btn:active { transform: scale(0.97); }
.pz-btn-small { min-height: 32px; padding: 0 10px; }
.btn:disabled, .pz-btn:disabled { opacity: 0.5; cursor: default; transform: none; }
.btn-primary { border-color: transparent; background: var(--pz-accent); color: var(--pz-on-accent); }
.btn-danger { border-color: transparent; background: var(--pz-danger); color: #ffffff; }
.seg { display: inline-flex; flex-wrap: wrap; width: fit-content; gap: 2px; padding: 2px; border-radius: calc(var(--pz-radius) + 2px); background: var(--pz-raised); }
.seg button { min-height: 34px; padding: 0 14px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-secondary); font-weight: 500; cursor: pointer; }
.seg [aria-pressed="true"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-ring), 0 1px 2px rgb(30 26 22 / 0.08); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover, .pz-btn:hover { background: var(--pz-raised); }
  .btn-primary:hover { background: color-mix(in oklch, var(--pz-accent) 86%, var(--pz-text)); }
  .btn-danger:hover { background: color-mix(in oklch, var(--pz-danger) 86%, var(--pz-text)); }
  .seg button:hover { color: var(--pz-text); }
  .rail nav a:not([aria-current]):hover { background: var(--pz-raised); color: var(--pz-text); }
}

/* Key tag: a role, cut like the tag on a front-desk key, pointed end and a hole you can see through.
   The product's one mark, used wherever a role shows and nowhere else. */
.tag { --tag-fill: var(--pz-raised); display: inline-flex; width: fit-content; align-items: center; min-height: 22px; padding: 0 9px 0 18px; border-radius: 0 4px 4px 0; background: radial-gradient(circle at 10px 50%, transparent 2.25px, var(--tag-fill) 2.75px); clip-path: polygon(7px 0, 100% 0, 100% 100%, 7px 100%, 0 50%); color: var(--pz-secondary); font-size: 13px; font-weight: 500; line-height: 1; white-space: nowrap; }
.tag.owner { --tag-fill: var(--pz-text); color: var(--pz-surface); }

/* Shell */
.shell { display: grid; grid-template-columns: 224px minmax(0, 1fr); min-height: 100vh; }
.rail { position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; gap: 28px; padding: 18px 12px; background: var(--pz-rail); border-right: 1px solid var(--pz-border); }
.brand { display: inline-flex; align-items: center; gap: 10px; padding: 0 10px; color: var(--pz-text); text-decoration: none; }
.brand svg { color: var(--pz-accent); }
.brand-name { font-size: 18px; font-weight: 600; }
.rail nav { display: grid; gap: 2px; }
.rail nav a { display: flex; align-items: center; min-height: 36px; padding: 0 10px; border-radius: var(--pz-radius); color: var(--pz-secondary); font-weight: 500; text-decoration: none; }
.rail nav a[aria-current="page"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-ring); }
.who { margin-top: auto; padding: 12px 10px 0; border-top: 1px solid var(--pz-border); color: var(--pz-muted); font-size: 13px; }
.who strong { color: var(--pz-text); font-weight: 500; }

.main { min-width: 0; max-width: 1280px; padding: 32px clamp(16px, 3vw, 40px) 64px; }
.page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
.page[hidden] { display: none; }
.page-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; }
.page-head h1 { font-size: 28px; letter-spacing: -0.01em; }
.sub { margin-top: 6px; color: var(--pz-secondary); }
.bulk { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 8px 8px 16px; border-radius: var(--pz-radius-card); background: var(--pz-surface); box-shadow: var(--pz-shadow); }
.bulk p { margin-right: auto; font-weight: 600; }
.bulk .btn-danger { margin-left: 16px; }
.panel { padding: 24px; background: var(--pz-surface); border-radius: var(--pz-radius-card); box-shadow: var(--pz-ring); }
.panel h2 { margin-bottom: 16px; font-size: 15px; }

/* Users table (the Prizm data table). Rules start with .page so they win over the component's styles, which load later. */
.page .dt-scroll { border-radius: var(--pz-radius-card); }
.page .dt th { background: var(--pz-surface); color: var(--pz-secondary); font-weight: 500; }
.page .dt-sizes button[aria-pressed="true"] { border-color: var(--pz-border); background: var(--pz-raised); color: var(--pz-text); font-weight: 600; }
.page .dt-search { min-height: 40px; border-color: var(--pz-field); }
.page .dt-empty { color: var(--pz-secondary); }
.page .dt-empty .btn { margin-left: 8px; }
.person small, .granted small { display: block; color: var(--pz-muted); font-size: 13px; }
.granted { color: var(--pz-secondary); }
.state-suspended { color: var(--pz-danger); font-weight: 500; }
.tn-region .tn { border-left-width: 1px; }

/* Roles matrix */
.matrix-wrap { overflow-x: auto; background: var(--pz-surface); border-radius: var(--pz-radius-card); box-shadow: var(--pz-ring); }
.matrix { width: 100%; border-collapse: collapse; }
.matrix th, .matrix td { padding: 14px 16px; border-bottom: 1px solid var(--pz-border); text-align: center; }
.matrix th:first-child, .matrix td:first-child { text-align: left; }
.matrix thead th { font-weight: 500; }
.matrix tbody tr:last-child > * { border-bottom: 0; }
.matrix tbody th { font-weight: 500; }
.matrix small { display: block; color: var(--pz-muted); font-size: 13px; font-weight: 400; }
.matrix input { width: 18px; height: 18px; accent-color: var(--pz-accent); cursor: pointer; }

/* Analytics */
.figures { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; margin: 4px 0 8px; }
.figures div { display: grid; gap: 8px; }
.figures dt { color: var(--pz-secondary); font-weight: 500; }
.figures dd { margin: 0; font-size: 28px; font-weight: 500; line-height: 1.1; }
.split { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 20px; }
.page .ch { padding: 0; border: 0; background: transparent; }
.page .ch figcaption { margin-bottom: 16px; font-size: 15px; }
.page .ch-legend { display: none; }
.role-bars { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
.role-bars li { display: grid; grid-template-columns: 72px minmax(0, 1fr) 2.5ch; align-items: center; gap: 12px; }
.role-bars .bar { height: 8px; border-radius: 2px; background: var(--pz-secondary); }
.role-bars .n { text-align: right; font-weight: 500; }

/* Audit log: one day per page of the register, each line says who did it */
.register { display: grid; gap: 28px; }
.register h2 { margin-bottom: 8px; color: var(--pz-secondary); font-size: 15px; font-weight: 500; }
.register ol { margin: 0; padding: 0 20px; list-style: none; background: var(--pz-surface); border-radius: var(--pz-radius-card); box-shadow: var(--pz-ring); }
.register li { display: grid; grid-template-columns: 4.5em minmax(0, 1fr); gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--pz-border); }
.register li:last-child { border-bottom: 0; }
.register time { color: var(--pz-muted); }
.register strong { font-weight: 600; }

/* Settings */
.settings { display: grid; gap: 20px; max-width: 40rem; }
.field { display: grid; gap: 8px; }
.field label, .roles-pick legend, .switch-label { font-weight: 500; }
.field input, .field textarea { min-height: 40px; padding: 8px 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); }
.field [aria-invalid="true"] { border-color: var(--pz-danger); }
.help { color: var(--pz-muted); font-size: 13px; }
.field-msg { color: var(--pz-danger); font-size: 13px; }
.field-msg:empty { display: none; }
.switch-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding-top: 20px; border-top: 1px solid var(--pz-border); }
.switch { position: relative; flex: none; width: 44px; height: 26px; border: 0; border-radius: 13px; background: var(--pz-field); cursor: pointer; transition: background-color 150ms ease; }
.switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 10px; background: var(--pz-surface); box-shadow: 0 1px 2px rgb(30 26 22 / 0.25); transition: transform 200ms var(--pz-ease); }
.switch[aria-checked="true"] { background: var(--pz-accent); }
.switch[aria-checked="true"]::after { transform: translateX(18px); }

/* Invite dialog: grows from the middle, the backdrop fades with it */
.dialog { width: min(480px, calc(100vw - 32px)); padding: 0; border: 0; border-radius: 14px; background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-ring), var(--pz-shadow); }
.dialog[open] { animation: dialog-in 240ms var(--pz-ease); }
.dialog::backdrop { background: var(--pz-scrim); animation: fade-in 240ms var(--pz-ease); }
@keyframes dialog-in { from { opacity: 0; scale: 0.97; } }
@keyframes fade-in { from { opacity: 0; } }
.dialog-body { display: grid; gap: 20px; padding: 24px; }
.dialog-body h2 { font-size: 18px; }
.roles-pick { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; padding: 0; border: 0; }
.roles-pick legend { margin-bottom: 8px; }
.roles-pick label { display: flex; align-items: center; gap: 8px; min-height: 32px; cursor: pointer; }
.roles-pick input { accent-color: var(--pz-accent); }
.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }

@media (max-width: 960px) {
  .split { grid-template-columns: minmax(0, 1fr); }
  .figures { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 820px) {
  .shell { grid-template-columns: minmax(0, 1fr); }
  .rail { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 12px; border-right: 0; border-bottom: 1px solid var(--pz-border); }
  .rail nav { display: flex; flex-wrap: wrap; }
  .who { display: none; }
  input, textarea { font-size: 16px; }
  /* Five segments don't fit a phone: scroll them, with the last one cut off so it shows there is more */
  .seg { flex-wrap: nowrap; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
  .seg button { flex: none; padding: 0 12px; }
}

/* From the Prizm component "advanced-data-table" */
/* Toolbar, table, pager */
.dt { display: grid; gap: 12px; }
.dt-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dt-search {
  flex: 1 1 14rem;
  padding: 8px 10px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
}
.dt-columns { position: relative; }
.dt-columns-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 10;
  min-width: 12rem;
  padding: 8px;
  display: grid;
  gap: 2px;
  background: var(--pz-surface);
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
}
.dt-columns-menu label { display: flex; gap: 8px; align-items: center; padding: 4px 6px; border-radius: 4px; cursor: pointer; }
.dt-columns-menu label:hover { background: var(--pz-raised); }
.dt-scroll { overflow-x: auto; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); }
.dt table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }
.dt th, .dt td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--pz-border); }
.dt th { font-weight: 600; background: var(--pz-raised); white-space: nowrap; }
.dt tbody tr:last-child td { border-bottom: 0; }
.dt tbody tr[aria-selected="true"] { background: color-mix(in srgb, var(--pz-accent) 12%, transparent); }
.dt td.dt-num, .dt th.dt-num { text-align: right; font-variant-numeric: tabular-nums; }
.dt-sort {
  all: unset;
  cursor: pointer;
  display: inline-flex;
  gap: 4px;
  align-items: center;
  border-radius: 4px;
}
.dt-sort:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.dt-sort svg { opacity: 0.35; }
th[aria-sort] .dt-sort svg { opacity: 1; }
th[aria-sort="descending"] .dt-sort svg { transform: rotate(180deg); }
.dt-check { width: 1%; }
.dt-check input { width: 16px; height: 16px; accent-color: var(--pz-accent); }
.dt-empty { text-align: center; color: var(--pz-muted); padding: 32px 12px; }
.dt-footer { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; font-size: 0.875rem; color: var(--pz-muted); }
.dt-pager { display: flex; gap: 6px; align-items: center; }
.dt-sizes { display: flex; gap: 4px; align-items: center; }
.dt-sizes button[aria-pressed="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-color: var(--pz-accent); }
/* Narrow screens: every row becomes a card with labelled values */
@media (max-width: 640px) {
  .dt thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .dt table, .dt tbody, .dt tr, .dt td { display: block; }
  .dt tr { border-bottom: 1px solid var(--pz-border); padding: 8px 0; }
  .dt td { border: 0; padding: 4px 12px; display: grid; grid-template-columns: 8rem minmax(0, 1fr); gap: 8px; text-align: left; }
  .dt td.dt-num { text-align: left; }
  .dt td::before { content: attr(data-label); color: var(--pz-muted); font-size: 0.8125rem; }
  .dt td.dt-check::before { content: none; }
}
/* From the Prizm component "interactive-chart-components" */
/* Chart frame, axes, legend and tooltip */
.ch-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.ch-tabs [aria-pressed="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-color: var(--pz-accent); }
.ch { position: relative; background: var(--pz-surface); border: 1px solid var(--pz-border); border-radius: var(--pz-radius); padding: 16px; }
.ch figcaption { font-weight: 600; margin-bottom: 8px; }
.ch svg { display: block; width: 100%; overflow: visible; }
.ch-grid line { stroke: var(--pz-border); }
.ch-axis text { fill: var(--pz-muted); font-size: 12px; font-family: var(--pz-font); }
.ch-axis line, .ch-axis path { stroke: var(--pz-border); }
.ch-point, .ch-bar, .ch-slice { cursor: pointer; outline: none; }
.ch-point:focus-visible, .ch-bar:focus-visible, .ch-slice:focus-visible { stroke: var(--pz-text); stroke-width: 3px; }
.ch-line { fill: none; stroke-width: 2.5px; stroke-linejoin: round; stroke-linecap: round; }
.ch-area { opacity: 0.18; }
.ch-slice { stroke: var(--pz-surface); stroke-width: 2px; }
.ch-legend { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; list-style: none; padding: 0; }
.ch-legend button { display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px; border: 1px solid var(--pz-border); border-radius: 999px; background: transparent; cursor: pointer; font-size: 0.8125rem; }
.ch-legend button[aria-pressed="false"] { opacity: 0.45; text-decoration: line-through; }
.ch-legend i { width: 10px; height: 10px; border-radius: 2px; background: var(--c); }
.ch-tip {
  position: absolute;
  pointer-events: none;
  padding: 6px 9px;
  border-radius: 6px;
  background: var(--pz-text);
  color: var(--pz-bg);
  font-size: 0.8125rem;
  white-space: nowrap;
  transform: translate(-50%, calc(-100% - 10px));
}
.ch-tip[hidden] { display: none; }
/* From the Prizm component "notification-toast-system" */
/* Stack container: fixed to a corner, newest on top */
.tn-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.tn-region {
  position: fixed;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(24rem, calc(100vw - 32px));
  pointer-events: none;
}
.tn-region[data-position^="top"] { top: 16px; }
.tn-region[data-position^="bottom"] { bottom: 16px; flex-direction: column-reverse; }
.tn-region[data-position$="right"] { right: 16px; }
.tn-region[data-position$="left"] { left: 16px; }
.tn-region[data-position$="center"] { left: 50%; translate: -50% 0; }
.tn {
  pointer-events: auto;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 12px 12px 12px 14px;
  background: var(--pz-surface);
  color: var(--pz-text);
  border: 1px solid var(--pz-border);
  border-left: 4px solid var(--tn-tone);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: tn-in 220ms var(--pz-ease);
}
.tn[data-leaving] { animation: tn-out 180ms ease-in forwards; }
.tn-success { --tn-tone: var(--pz-success); }
.tn-info { --tn-tone: var(--pz-info); }
.tn-warning { --tn-tone: var(--pz-warning); }
.tn-error { --tn-tone: var(--pz-danger); }
.tn-icon { width: 20px; height: 20px; color: var(--tn-tone); margin-top: 1px; }
.tn-title { margin: 0; font-weight: 600; }
.tn-message { margin: 2px 0 0; color: var(--pz-muted); font-size: 0.9375rem; overflow-wrap: anywhere; }
.tn-action { margin-top: 8px; }
.tn-close {
  border: 0;
  background: transparent;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--pz-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.tn-close:hover { background: var(--pz-raised); color: var(--pz-text); }
/* Shrinking bar shows time left; it stops while the toast is hovered or focused */
.tn-timer {
  grid-column: 1 / -1;
  height: 2px;
  background: var(--tn-tone);
  transform-origin: left;
  animation: tn-timer linear forwards;
  opacity: 0.6;
}
.tn[data-paused] .tn-timer { animation-play-state: paused; }
@keyframes tn-in { from { opacity: 0; transform: translateY(-8px) scale(0.98); } }
@keyframes tn-out { to { opacity: 0; transform: translateX(24px); } }
@keyframes tn-timer { to { transform: scaleX(0); } }`,
      "app.js": `// From the Prizm component "advanced-data-table" (its demo removed)
// Advanced Data Table - Prizm
// PrizmDataTable.create(root, { columns, rows, pageSize, selectable, rowId, onSelectionChange })
// PrizmDataTable.query(rows, state, columns) is the pure filter/sort/page step, usable on a server too.
(function () {
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  /** Filters (all visible columns, case-insensitive), sorts and slices one page. */
  function query(rows, state, columns) {
    const needle = (state.filter || '').trim().toLowerCase();
    const searchable = columns.filter((c) => !state.hidden?.includes(c.key));
    let out = needle ? rows.filter((r) => searchable.some((c) => String(c.text ? c.text(r[c.key], r) : r[c.key] ?? '').toLowerCase().includes(needle))) : rows.slice();
    const col = columns.find((c) => c.key === state.sortKey);
    if (col) {
      const dir = state.sortDir === 'desc' ? -1 : 1;
      const cmp = col.compare || ((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a ?? ''), String(b ?? ''))));
      // Stable sort: equal values keep their original order
      out = out.map((r, i) => [r, i]).sort((x, y) => cmp(x[0][col.key], y[0][col.key]) * dir || x[1] - y[1]).map((x) => x[0]);
    }
    const total = out.length;
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    const page = Math.min(Math.max(1, state.page), pages);
    return { rows: out.slice((page - 1) * state.pageSize, page * state.pageSize), total, pages, page, all: out };
  }

  const ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

  function create(root, options) {
    const columns = options.columns;
    const rowId = options.rowId || ((r) => r.id);
    const sizes = options.pageSizes || [5, 10, 25];
    let rows = options.rows || [];
    const state = { filter: '', sortKey: options.sortKey || null, sortDir: options.sortDir || 'asc', page: 1, pageSize: options.pageSize || sizes[1] || 10, hidden: columns.filter((c) => c.hidden).map((c) => c.key) };
    const selected = new Set();
    const uid = \`dt\${Math.random().toString(36).slice(2, 8)}\`;

    root.innerHTML = \`
      <div class="dt">
        <div class="dt-toolbar">
          <label class="pz-visually-hidden" for="\${uid}-q">Filter rows</label>
          <input id="\${uid}-q" class="dt-search" type="search" placeholder="Filter rows" autocomplete="off">
          <div class="dt-columns">
            <button type="button" class="pz-btn" aria-expanded="false" aria-controls="\${uid}-cols">Columns</button>
            <div class="dt-columns-menu" id="\${uid}-cols" hidden></div>
          </div>
        </div>
        <div class="dt-scroll"><table aria-describedby="\${uid}-info"><thead></thead><tbody></tbody></table></div>
        <div class="dt-footer">
          <span id="\${uid}-info" aria-live="polite"></span>
          <div class="dt-sizes" role="group" aria-label="Rows per page">Rows \${sizes.map((n) => \`<button type="button" class="pz-btn pz-btn-small" data-size="\${n}">\${n}</button>\`).join('')}</div>
          <div class="dt-pager">
            <button type="button" class="pz-btn pz-btn-small" data-page="prev">Previous</button>
            <span class="dt-page"></span>
            <button type="button" class="pz-btn pz-btn-small" data-page="next">Next</button>
          </div>
        </div>
      </div>\`;
    const $ = (s) => root.querySelector(s);
    const thead = $('thead');
    const tbody = $('tbody');
    const menuBtn = $('.dt-columns button');
    const menu = $('.dt-columns-menu');

    menu.innerHTML = columns.map((c) => \`<label><input type="checkbox" value="\${escapeHtml(c.key)}"\${c.hidden ? '' : ' checked'}> \${escapeHtml(c.label)}</label>\`).join('');

    function render() {
      const visible = columns.filter((c) => !state.hidden.includes(c.key));
      const result = query(rows, state, columns);
      state.page = result.page;
      const pageIds = result.rows.map(rowId);
      const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
      const someOnPage = pageIds.some((id) => selected.has(id));
      thead.innerHTML = \`<tr>\${options.selectable ? \`<th class="dt-check"><input type="checkbox" aria-label="Select all rows on this page"\${allOnPage ? ' checked' : ''}></th>\` : ''}\${visible
        .map((c) => {
          const sorted = state.sortKey === c.key ? \` aria-sort="\${state.sortDir === 'asc' ? 'ascending' : 'descending'}"\` : '';
          const cls = c.type === 'number' ? ' class="dt-num"' : '';
          const label = escapeHtml(c.label);
          return c.sortable === false ? \`<th scope="col"\${cls}>\${label}</th>\` : \`<th scope="col"\${cls}\${sorted}><button type="button" class="dt-sort" data-key="\${escapeHtml(c.key)}">\${label}\${ARROW}</button></th>\`;
        })
        .join('')}</tr>\`;
      const head = thead.querySelector('.dt-check input');
      if (head) head.indeterminate = someOnPage && !allOnPage;
      tbody.innerHTML = result.rows.length
        ? result.rows
            .map((r) => {
              const id = rowId(r);
              const on = selected.has(id);
              return \`<tr\${options.selectable ? \` aria-selected="\${on}"\` : ''} data-id="\${escapeHtml(id)}">\${options.selectable ? \`<td class="dt-check"><input type="checkbox" aria-label="Select row"\${on ? ' checked' : ''}></td>\` : ''}\${visible
                .map((c) => \`<td data-label="\${escapeHtml(c.label)}"\${c.type === 'number' ? ' class="dt-num"' : ''}>\${c.render ? c.render(r[c.key], r) : escapeHtml(r[c.key])}</td>\`)
                .join('')}</tr>\`;
            })
            .join('')
        : \`<tr><td class="dt-empty" colspan="\${visible.length + (options.selectable ? 1 : 0)}">No rows match "\${escapeHtml(state.filter)}"</td></tr>\`;
      const first = result.total ? (result.page - 1) * state.pageSize + 1 : 0;
      $(\`#\${uid}-info\`).textContent = \`\${first} to \${first + result.rows.length - (result.total ? 1 : 0)} of \${result.total} rows\${selected.size ? \`, \${selected.size} selected\` : ''}\`;
      $('.dt-page').textContent = \`Page \${result.page} of \${result.pages}\`;
      $('[data-page="prev"]').disabled = result.page <= 1;
      $('[data-page="next"]').disabled = result.page >= result.pages;
      for (const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === state.pageSize));
      api.state = { ...state, total: result.total, pages: result.pages };
    }

    const emitSelection = () => options.onSelectionChange?.(rows.filter((r) => selected.has(rowId(r))));

    $(\`#\${uid}-q\`).addEventListener('input', (e) => {
      state.filter = e.target.value;
      state.page = 1;
      render();
    });
    thead.addEventListener('click', (e) => {
      const btn = e.target.closest('.dt-sort');
      if (!btn) return;
      // Click cycles ascending, descending, unsorted
      if (state.sortKey !== btn.dataset.key) [state.sortKey, state.sortDir] = [btn.dataset.key, 'asc'];
      else if (state.sortDir === 'asc') state.sortDir = 'desc';
      else state.sortKey = null;
      render();
      thead.querySelector(\`[data-key="\${CSS.escape(btn.dataset.key)}"]\`)?.focus();
    });
    root.addEventListener('change', (e) => {
      const box = e.target;
      if (box.closest('.dt-columns-menu')) {
        state.hidden = [...menu.querySelectorAll('input:not(:checked)')].map((i) => i.value);
        // At least one column always stays visible
        if (state.hidden.length === columns.length) {
          box.checked = true;
          state.hidden = state.hidden.filter((k) => k !== box.value);
        }
        render();
        return;
      }
      if (!box.matches('.dt-check input')) return;
      const tr = box.closest('tr');
      if (tr.parentElement === thead) {
        for (const r of query(rows, state, columns).rows) box.checked ? selected.add(rowId(r)) : selected.delete(rowId(r));
      } else {
        const id = rows.map(rowId).find((x) => String(x) === tr.dataset.id);
        box.checked ? selected.add(id) : selected.delete(id);
      }
      render();
      emitSelection();
    });
    root.addEventListener('click', (e) => {
      // Only this table's own buttons: closest() alone also finds a data-page on the page around the table
      const pageBtn = e.target.closest('button[data-page]');
      if (pageBtn && root.contains(pageBtn)) {
        state.page += pageBtn.dataset.page === 'next' ? 1 : -1;
        render();
      }
      const sizeBtn = e.target.closest('button[data-size]');
      if (sizeBtn && root.contains(sizeBtn)) {
        state.pageSize = Number(sizeBtn.dataset.size);
        state.page = 1;
        render();
      }
    });
    // Column menu: a disclosure that closes on Escape and outside clicks
    const setMenu = (open) => {
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(menu.hidden));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (!menu.hidden && !e.target.closest('.dt-columns')) setMenu(false);
    });

    const api = {
      state: null,
      setRows(next) {
        rows = next;
        for (const id of [...selected]) if (!rows.some((r) => rowId(r) === id)) selected.delete(id);
        render();
      },
      get selected() { return rows.filter((r) => selected.has(rowId(r))); },
      clearSelection() { selected.clear(); render(); emitSelection(); },
      sort(key, dir = 'asc') { state.sortKey = key; state.sortDir = dir; render(); },
      filter(text) { state.filter = text; state.page = 1; $(\`#\${uid}-q\`).value = text; render(); },
      goTo(page) { state.page = page; render(); },
    };
    render();
    return api;
  }

  window.PrizmDataTable = { create, query };
})();
// From the Prizm component "interactive-chart-components" (its demo removed)
// Interactive Chart Components - Prizm
// PrizmChart.create(root, { type, data: { labels, series: [{ name, values, color }] }, title, height, format })
// draws line, area, bar, scatter or pie charts as SVG, with tooltips, a legend and a data table for screen readers.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const PALETTE = ['#6e56b8', '#d9542b', '#2a9d8f', '#3b7ddd', '#c98a1b', '#b4407a', '#4a5568'];
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** Round axis ticks: steps of 1, 2, 2.5 or 5 times a power of ten that cover [min, max]. */
  function niceTicks(min, max, count = 5) {
    if (min === max) [min, max] = min === 0 ? [0, 1] : [Math.min(0, min), Math.max(0, max)];
    const raw = (max - min) / Math.max(1, count);
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    const start = Math.floor(min / step) * step;
    const end = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = start; v <= end + step / 2; v += step) ticks.push(Math.round(v / step) * step);
    return ticks.map((t) => Number(t.toPrecision(12)));
  }

  const el = (name, attrs = {}, parent) => {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    parent?.append(node);
    return node;
  };

  function create(root, options) {
    let opts = { height: 280, format: (v) => v.toLocaleString(), ...options };
    const hidden = new Set();
    const uid = \`ch\${Math.random().toString(36).slice(2, 7)}\`;
    root.innerHTML = \`<figure class="ch" aria-labelledby="\${uid}-t"><figcaption id="\${uid}-t"></figcaption><div class="ch-svg"></div><ul class="ch-legend" aria-label="Series"></ul><div class="ch-tip" role="status" hidden></div><table class="pz-visually-hidden"></table></figure>\`;
    const host = root.querySelector('.ch-svg');
    const tip = root.querySelector('.ch-tip');
    const legend = root.querySelector('.ch-legend');
    const color = (s, i) => s.color || (opts.colors || PALETTE)[i % (opts.colors || PALETTE).length];

    function showTip(text, x, y) {
      tip.textContent = text;
      tip.hidden = false;
      // Coordinates are inside the SVG; the tooltip is placed relative to the figure
      tip.style.left = \`\${x + host.offsetLeft}px\`;
      tip.style.top = \`\${y + host.offsetTop}px\`;
    }
    const hideTip = () => (tip.hidden = true);
    // Points are focusable, so keyboard users get the same tooltip as mouse users
    function interactive(node, text, at) {
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'img');
      node.setAttribute('aria-label', text);
      const show = () => {
        const [x, y] = at();
        showTip(text, x, y);
      };
      node.addEventListener('pointerenter', show);
      node.addEventListener('focus', show);
      node.addEventListener('pointerleave', hideTip);
      node.addEventListener('blur', hideTip);
    }

    function draw() {
      const { labels, series } = opts.data;
      const width = Math.max(240, host.clientWidth || 600);
      const height = opts.height;
      host.innerHTML = '';
      hideTip();
      root.querySelector('figcaption').textContent = opts.title || '';
      const svg = el('svg', { viewBox: \`0 0 \${width} \${height}\`, height, 'aria-hidden': 'false', role: 'group', 'aria-label': opts.title || \`\${opts.type} chart\` }, host);
      const offset = 0;
      const visible = series.map((s, i) => ({ ...s, i, color: color(s, i) })).filter((s) => !hidden.has(s.i));

      if (opts.type === 'pie') {
        // Pie: one slice per label, from the first visible series
        const s = visible[0];
        const values = s ? s.values.map((v) => Math.max(0, v)) : [];
        const total = values.reduce((a, b) => a + b, 0) || 1;
        const cx = width / 2;
        const cy = height / 2;
        const r = Math.min(width, height) / 2 - 8;
        let angle = -Math.PI / 2;
        values.forEach((v, i) => {
          const sweep = (v / total) * Math.PI * 2;
          const end = angle + sweep;
          const large = sweep > Math.PI ? 1 : 0;
          const p = (a) => \`\${cx + r * Math.cos(a)} \${cy + r * Math.sin(a)}\`;
          const d = sweep >= Math.PI * 2 - 1e-9 ? \`M \${cx - r} \${cy} a \${r} \${r} 0 1 0 \${2 * r} 0 a \${r} \${r} 0 1 0 \${-2 * r} 0\` : \`M \${cx} \${cy} L \${p(angle)} A \${r} \${r} 0 \${large} 1 \${p(end)} Z\`;
          const slice = el('path', { d, class: 'ch-slice', fill: (opts.colors || PALETTE)[i % (opts.colors || PALETTE).length] }, svg);
          const mid = angle + sweep / 2;
          interactive(slice, \`\${labels[i]}: \${opts.format(v)} (\${Math.round((v / total) * 1000) / 10}%)\`, () => [offset + cx + (r / 2) * Math.cos(mid), offset + cy + (r / 2) * Math.sin(mid)]);
          angle = end;
        });
      } else {
        const pad = { top: 12, right: 12, bottom: 28, left: 48 };
        const all = visible.flatMap((s) => s.values).filter(Number.isFinite);
        const ticks = niceTicks(Math.min(0, ...all), Math.max(0, ...all, 1));
        const lo = ticks[0];
        const hi = ticks[ticks.length - 1];
        const plotW = width - pad.left - pad.right;
        const plotH = height - pad.top - pad.bottom;
        const y = (v) => pad.top + plotH - ((v - lo) / (hi - lo)) * plotH;
        const band = plotW / labels.length;
        const x = (i) => pad.left + band * i + band / 2;
        const grid = el('g', { class: 'ch-grid' }, svg);
        const axis = el('g', { class: 'ch-axis' }, svg);
        for (const t of ticks) {
          el('line', { x1: pad.left, x2: width - pad.right, y1: y(t), y2: y(t) }, grid);
          el('text', { x: pad.left - 8, y: y(t) + 4, 'text-anchor': 'end' }, axis).textContent = opts.format(t);
        }
        // Skip labels when they would overlap
        const every = Math.ceil(labels.length / Math.max(1, Math.floor(plotW / 56)));
        labels.forEach((l, i) => {
          if (i % every === 0) el('text', { x: x(i), y: height - 8, 'text-anchor': 'middle' }, axis).textContent = l;
        });
        if (opts.type === 'bar') {
          const inner = (band * 0.7) / Math.max(1, visible.length);
          visible.forEach((s, k) => s.values.forEach((v, i) => {
            const bx = pad.left + band * i + band * 0.15 + inner * k;
            const top = Math.min(y(v), y(0));
            const bar = el('rect', { class: 'ch-bar', x: bx, y: top, width: Math.max(1, inner - 2), height: Math.abs(y(v) - y(0)), fill: s.color, rx: 2 }, svg);
            interactive(bar, \`\${s.name}, \${labels[i]}: \${opts.format(v)}\`, () => [offset + bx + inner / 2, offset + top]);
          }));
        } else {
          for (const s of visible) {
            const pts = s.values.map((v, i) => [x(i), y(v), v, i]).filter((p) => Number.isFinite(p[2]));
            const path = pts.map((p, i) => \`\${i ? 'L' : 'M'} \${p[0]} \${p[1]}\`).join(' ');
            if (opts.type === 'area' && pts.length) el('path', { class: 'ch-area', fill: s.color, d: \`\${path} L \${pts[pts.length - 1][0]} \${y(Math.max(lo, 0))} L \${pts[0][0]} \${y(Math.max(lo, 0))} Z\` }, svg);
            if (opts.type !== 'scatter') el('path', { class: 'ch-line', stroke: s.color, d: path }, svg);
            for (const [px, py, v, i] of pts) {
              const dot = el('circle', { class: 'ch-point', cx: px, cy: py, r: opts.type === 'scatter' ? 5 : 4, fill: s.color }, svg);
              interactive(dot, \`\${s.name}, \${labels[i]}: \${opts.format(v)}\`, () => [offset + px, offset + py]);
            }
          }
        }
      }

      // Legend: series for most charts, labels for pie (where it is a key, not a toggle)
      legend.innerHTML = opts.type === 'pie'
        ? labels.map((l, i) => \`<li><button type="button" disabled style="--c:\${(opts.colors || PALETTE)[i % (opts.colors || PALETTE).length]}"><i></i>\${escapeHtml(l)}</button></li>\`).join('')
        : series.map((s, i) => \`<li><button type="button" data-i="\${i}" aria-pressed="\${!hidden.has(i)}" style="--c:\${color(s, i)}"><i></i>\${escapeHtml(s.name)}</button></li>\`).join('');
      root.querySelector('table').innerHTML = \`<caption>\${escapeHtml(opts.title || 'Chart data')}</caption><thead><tr><th scope="col">Label</th>\${series.map((s) => \`<th scope="col">\${escapeHtml(s.name)}</th>\`).join('')}</tr></thead><tbody>\${labels
        .map((l, i) => \`<tr><th scope="row">\${escapeHtml(l)}</th>\${series.map((s) => \`<td>\${escapeHtml(opts.format(s.values[i]))}</td>\`).join('')}</tr>\`)
        .join('')}</tbody>\`;
    }

    legend.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-i]');
      if (!btn) return;
      const i = Number(btn.dataset.i);
      // The last visible series cannot be hidden
      if (!hidden.has(i) && hidden.size >= opts.data.series.length - 1) return;
      hidden.has(i) ? hidden.delete(i) : hidden.add(i);
      draw();
      legend.querySelector(\`[data-i="\${i}"]\`)?.focus();
    });
    const ro = new ResizeObserver(() => draw());
    ro.observe(host);
    draw();
    return {
      update(next) {
        opts = { ...opts, ...next };
        draw();
      },
      destroy() {
        ro.disconnect();
        root.innerHTML = '';
      },
      get hiddenSeries() { return [...hidden]; },
    };
  }

  window.PrizmChart = { create, niceTicks, PALETTE };
})();
// From the Prizm component "notification-toast-system" (its demo removed)
// Notification & Toast System - Prizm
// PrizmToast.show({ type, title, message, duration, action }) returns an id; dismiss(id) and clear() remove toasts.
(function () {
  const ICONS = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    warning: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  };
  const options = { position: 'top-right', max: 4, duration: 5000 };
  const toasts = new Map();
  let polite;
  let assertive;
  let region;
  let seq = 0;

  // Two live regions: errors and warnings interrupt, the rest wait their turn
  function ensureRegions() {
    if (region?.isConnected) return;
    region = document.createElement('section');
    region.className = 'tn-region';
    region.setAttribute('aria-label', 'Notifications');
    region.dataset.position = options.position;
    polite = document.createElement('div');
    polite.className = 'pz-visually-hidden';
    polite.setAttribute('role', 'status');
    assertive = document.createElement('div');
    assertive.className = 'pz-visually-hidden';
    assertive.setAttribute('role', 'alert');
    document.body.append(region, polite, assertive);
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function configure(next) {
    Object.assign(options, next);
    if (region) region.dataset.position = options.position;
  }

  function show(input) {
    const t = typeof input === 'string' ? { message: input } : { ...input };
    const type = ICONS[t.type] ? t.type : 'info';
    // Errors stay until dismissed unless a duration is given
    const duration = t.duration ?? (type === 'error' ? 0 : options.duration);
    ensureRegions();
    const id = t.id || \`toast-\${++seq}\`;
    if (toasts.has(id)) dismiss(id, true);
    const el = document.createElement('div');
    el.className = \`tn tn-\${type}\`;
    el.dataset.id = id;
    el.innerHTML = \`
      <svg class="tn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${ICONS[type]}</svg>
      <div>
        \${t.title ? \`<p class="tn-title">\${escapeHtml(t.title)}</p>\` : ''}
        \${t.message ? \`<p class="tn-message">\${escapeHtml(t.message)}</p>\` : ''}
        \${t.action ? \`<button type="button" class="pz-btn pz-btn-small tn-action">\${escapeHtml(t.action.label)}</button>\` : ''}
      </div>
      <button type="button" class="tn-close" aria-label="Dismiss notification">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      \${duration ? \`<div class="tn-timer" style="animation-duration:\${duration}ms"></div>\` : ''}\`;
    const record = { el, remaining: duration, started: 0, timer: 0, onDismiss: t.onDismiss };
    toasts.set(id, record);
    region.prepend(el);
    (type === 'error' || type === 'warning' ? assertive : polite).textContent = [t.title, t.message].filter(Boolean).join('. ');

    el.querySelector('.tn-close').addEventListener('click', () => dismiss(id));
    el.querySelector('.tn-action')?.addEventListener('click', () => {
      t.action.onClick?.();
      dismiss(id);
    });
    // Reading time: the countdown pauses on hover and keyboard focus
    const pause = () => {
      if (!record.timer) return;
      clearTimeout(record.timer);
      record.timer = 0;
      record.remaining -= Date.now() - record.started;
      el.dataset.paused = '';
    };
    const resume = () => {
      if (!duration || record.timer || el.matches(':hover, :focus-within')) return;
      delete el.dataset.paused;
      record.started = Date.now();
      record.timer = setTimeout(() => dismiss(id), Math.max(0, record.remaining));
    };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => setTimeout(resume));
    resume();

    // Over the limit: the oldest one goes
    const ids = [...toasts.keys()];
    if (ids.length > options.max) dismiss(ids[0]);
    return id;
  }

  function dismiss(id, instant) {
    const record = toasts.get(id);
    if (!record) return false;
    toasts.delete(id);
    clearTimeout(record.timer);
    const { el } = record;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce) el.remove();
    else {
      el.dataset.leaving = '';
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400); // in case animations are turned off
    }
    record.onDismiss?.(id);
    return true;
  }

  function clear() {
    for (const id of [...toasts.keys()]) dismiss(id, true);
    region?.querySelectorAll('.tn[data-leaving]').forEach((el) => el.remove()); // ones still animating out
  }

  // Escape closes the newest toast when focus is inside the stack
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && region?.contains(document.activeElement)) {
      const ids = [...toasts.keys()];
      if (ids.length) dismiss(ids[ids.length - 1]);
    }
  });

  window.PrizmToast = {
    show,
    dismiss,
    clear,
    configure,
    success: (title, message, opts) => show({ ...opts, type: 'success', title, message }),
    info: (title, message, opts) => show({ ...opts, type: 'info', title, message }),
    warning: (title, message, opts) => show({ ...opts, type: 'warning', title, message }),
    error: (title, message, opts) => show({ ...opts, type: 'error', title, message }),
    get active() { return [...toasts.keys()]; },
  };
})();

// Northgate admin: who can get in, and who let them. Users with roles and bulk actions, a permissions matrix,
// analytics, an audit log written like a front-desk register, and workspace settings.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const ME = 'Marta Lindqvist'; // the signed-in owner; take this from your session
const fmtDay = (iso) => new Date(\`\${iso}T12:00:00\`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Sample people. Replace with GET /api/users; each row needs id, name, email, role, status, lastSeen,
// and who granted the access and when (invitedBy, invitedOn).
const NAMES = ['Marta Lindqvist', 'Ben Osei', 'Chloe Martin', 'Dev Raman', 'Elif Kaya', 'Femi Adeyemi', 'Grace Liu', 'Hugo Silva', 'Ines Duarte', 'Jonas Berg', 'Kira Novak', 'Luis Ortega', 'Maya Cohen', 'Nils Holm', 'Omar Haddad', 'Priya Nair', 'Quinn Doyle', 'Rosa Ferreira', 'Saoirse Byrne', 'Tara Walsh', 'Uma Rao', 'Victor Lund', 'Wen Zhao', 'Yara Saleh'];
const ROLES = ['Admin', 'Editor', 'Editor', 'Viewer', 'Viewer'];
let users = NAMES.map((name, i) => ({
  id: i + 1,
  name,
  email: \`\${name.split(' ')[0].toLowerCase()}@northgate.example\`,
  role: i === 0 ? 'Owner' : ROLES[i % 5],
  status: i % 11 === 7 ? 'suspended' : 'active',
  lastSeen: i % 6 === 5 ? '' : \`2026-12-\${String(11 - (i % 10)).padStart(2, '0')}\`,
  // Access is granted by the owner or by an admin who joined earlier
  invitedBy: i === 0 ? '' : i < 6 ? NAMES[0] : NAMES[[0, 1, 6, 11][i % 4]],
  invitedOn: i === 0 ? '2024-09-02' : \`202\${i < 12 ? 5 : 6}-\${String((i * 5) % 12 + 1).padStart(2, '0')}-\${String((i * 7) % 27 + 1).padStart(2, '0')}\`,
}));

// Audit log. The sample history is what a register would hold; new entries are written as ME.
const audit = [
  ['2026-12-10T16:20', 'Grace Liu', 'invited Yara Saleh as Viewer'],
  ['2026-12-10T09:05', ME, 'turned on two-step sign-in for everyone'],
  ['2026-12-09T14:48', 'Ben Osei', 'changed Hugo Silva from Editor to Viewer'],
  ['2026-12-09T11:12', ME, 'suspended Hugo Silva'],
  ['2026-12-08T17:30', 'Luis Ortega', 'invited Wen Zhao as Editor'],
].map(([at, by, text]) => ({ at: new Date(at), by, text }));
function log(text) {
  audit.unshift({ at: new Date(), by: ME, text });
  renderAudit();
}

// Pages by hash
function route() {
  const page = (location.hash || '#users').slice(1);
  const known = [...document.querySelectorAll('.page')].some((p) => p.dataset.page === page);
  const current = known ? page : 'users';
  for (const p of document.querySelectorAll('.page')) p.hidden = p.dataset.page !== current;
  for (const a of document.querySelectorAll('.rail nav a')) {
    if (a.dataset.page === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  if (current === 'analytics') renderAnalytics();
}
addEventListener('hashchange', route);

// Users table, filtered by the segmented control
const tag = (role) => \`<span class="tag\${role === 'Owner' ? ' owner' : ''}">\${esc(role)}</span>\`;
let roleFilter = 'all';
const visibleUsers = () => users.filter((u) => roleFilter === 'all' || (roleFilter === 'suspended' ? u.status === 'suspended' : u.role === roleFilter));
const bulk = document.querySelector('.bulk');
const table = PrizmDataTable.create(document.getElementById('user-table'), {
  rows: visibleUsers(),
  pageSize: 10,
  selectable: true,
  rowId: (u) => u.id,
  columns: [
    { key: 'name', label: 'Person', text: (v, u) => \`\${v} \${u.email}\`, render: (v, u) => \`<span class="person">\${esc(v)}<small>\${esc(u.email)}</small></span>\` },
    { key: 'role', label: 'Role', render: (v) => tag(v) },
    { key: 'invitedBy', label: 'Let in by', text: (v) => v, render: (v, u) => (v ? \`<span class="granted">\${esc(v)}<small>\${fmtDay(u.invitedOn)}</small></span>\` : \`<span class="granted">Founded the workspace<small>\${fmtDay(u.invitedOn)}</small></span>\`) },
    { key: 'status', label: 'Status', render: (v) => (v === 'suspended' ? '<span class="state-suspended">Suspended</span>' : 'Active') },
    { key: 'lastSeen', label: 'Last seen', render: (v) => (v ? esc(new Date(\`\${v}T12:00:00\`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) : 'Never') },
  ],
  onSelectionChange: (rows) => {
    bulk.hidden = rows.length === 0;
    document.querySelector('.bulk-count').textContent = String(rows.length);
  },
});
// The table's own search, named for what it finds
const search = document.querySelector('#user-table .dt-search');
search.placeholder = 'Search people';
document.querySelector(\`label[for="\${search.id}"]\`).textContent = 'Search people';

// When nothing shows, say why and offer the way out. The table redraws its body often, so watch for it.
const EMPTY = { suspended: 'No one is suspended.', Admin: 'No admins yet.', Editor: 'No editors yet.', Viewer: 'No viewers yet.', all: 'No one is in this workspace yet.' };
new MutationObserver(() => {
  const cell = document.querySelector('#user-table .dt-empty');
  if (!cell || cell.dataset.done) return;
  cell.dataset.done = '1';
  const q = search.value.trim();
  if (q) cell.innerHTML = \`Nobody matches “\${esc(q)}”. <button type="button" class="btn pz-btn-small" data-empty="search">Clear search</button>\`;
  else if (roleFilter !== 'all') cell.innerHTML = \`\${EMPTY[roleFilter]} <button type="button" class="btn pz-btn-small" data-empty="all">Show everyone</button>\`;
  else cell.innerHTML = \`\${EMPTY.all} <button type="button" class="btn pz-btn-small" data-empty="invite">Invite people</button>\`;
}).observe(document.getElementById('user-table'), { childList: true, subtree: true });
document.getElementById('user-table').addEventListener('click', (e) => {
  const way = e.target.closest('[data-empty]')?.dataset.empty;
  if (way === 'search') { search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); search.focus(); }
  if (way === 'all') document.querySelector('[data-role="all"]').click();
  if (way === 'invite') document.querySelector('[data-open="invite"]').click();
});

function refreshUsers() {
  table.setRows(visibleUsers());
  const active = users.filter((u) => u.status === 'active').length;
  const out = users.length - active;
  document.querySelector('.user-count').textContent = \`\${active} people can get in\${out ? \`, \${out} suspended\` : ''}.\`;
}
for (const chip of document.querySelectorAll('[data-role]')) {
  chip.addEventListener('click', () => {
    roleFilter = chip.dataset.role;
    for (const c of document.querySelectorAll('[data-role]')) c.setAttribute('aria-pressed', String(c === chip));
    table.clearSelection();
    refreshUsers();
  });
}

// Bulk actions. The owner is never changed. Suspending is undoable, so it happens at once and the toast offers Undo.
const people = (list) => \`\${list.length} \${list.length === 1 ? 'person' : 'people'}\`;
const names = (list) => list.map((u) => u.name).join(', ');
for (const b of document.querySelectorAll('[data-bulk]')) {
  b.addEventListener('click', () => {
    const picked = table.selected.filter((u) => u.role !== 'Owner');
    if (!picked.length) { PrizmToast.info('Nothing to change', 'The owner cannot be changed from here.'); return; }
    const action = b.dataset.bulk;
    if (action === 'suspend' || action === 'restore') {
      const to = action === 'suspend' ? 'suspended' : 'active';
      const changed = picked.filter((u) => u.status !== to);
      if (!changed.length) { PrizmToast.info('Nothing to change', \`Everyone selected is already \${to}.\`); return; }
      for (const u of changed) u.status = to;
      log(\`\${action === 'suspend' ? 'suspended' : 'restored access for'} \${names(changed)}\`);
      const undo = () => {
        for (const u of changed) u.status = to === 'suspended' ? 'active' : 'suspended';
        log(\`undid that: \${action === 'suspend' ? 'restored access for' : 'suspended'} \${names(changed)}\`);
        refreshUsers();
      };
      if (action === 'suspend') PrizmToast.warning(\`Suspended \${people(changed)}\`, 'They are signed out and cannot sign in.', { action: { label: 'Undo', onClick: undo }, duration: 8000 });
      else PrizmToast.success(\`Restored \${people(changed)}\`, 'They can sign in again.', { action: { label: 'Undo', onClick: undo }, duration: 8000 });
    } else {
      for (const u of picked) u.role = action;
      log(\`changed \${names(picked)} to \${action}\`);
      PrizmToast.success('Roles updated', \`\${people(picked)} now \${picked.length === 1 ? 'has' : 'have'} the \${action} role.\`);
    }
    table.clearSelection();
    refreshUsers();
  });
}

// Invite dialog: checks each address and the allowed domain
const inviteDialog = document.querySelector('[data-dialog="invite"]');
const inviteBox = document.getElementById('invite-emails');
const inviteMsg = document.getElementById('invite-msg');
document.querySelector('[data-open="invite"]').addEventListener('click', () => {
  inviteBox.value = '';
  inviteMsg.textContent = '';
  inviteBox.removeAttribute('aria-invalid');
  inviteDialog.showModal();
});
inviteDialog.querySelector('[data-close]').addEventListener('click', () => inviteDialog.close());
inviteDialog.querySelector('form').addEventListener('submit', (e) => {
  const emails = inviteBox.value.split(/[\\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const domain = document.getElementById('domain').value.trim().toLowerCase();
  const bad = emails.filter((m) => !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(m) || (domain && !m.endsWith(\`@\${domain}\`)));
  const taken = emails.filter((m) => users.some((u) => u.email === m));
  let problem = '';
  if (!emails.length) problem = 'Add at least one email address.';
  else if (bad.length) problem = domain ? \`Only \${domain} addresses can be invited: \${bad.join(', ')}\` : \`These do not look like email addresses: \${bad.join(', ')}\`;
  else if (taken.length) problem = \`Already in the workspace: \${taken.join(', ')}\`;
  if (problem) {
    e.preventDefault();
    inviteMsg.textContent = problem;
    inviteBox.setAttribute('aria-invalid', 'true');
    inviteBox.focus();
    return;
  }
  const role = inviteDialog.querySelector('[name="invite-role"]:checked').value;
  const today = new Date().toISOString().slice(0, 10);
  let next = Math.max(...users.map((u) => u.id)) + 1;
  for (const email of emails) {
    const name = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\\b\\w/g, (c) => c.toUpperCase());
    users.push({ id: next++, name, email, role, status: 'active', lastSeen: '', invitedBy: ME, invitedOn: today });
  }
  log(\`invited \${emails.join(', ')} as \${role}\`);
  PrizmToast.success(\`Invited \${emails.length === 1 ? emails[0] : \`\${emails.length} people\`}\`, \`\${emails.length === 1 ? 'They join' : 'They join'} as \${role} once they accept.\`);
  refreshUsers();
});

// Roles matrix
const PERMISSIONS = [
  ['View content', 'See every page and file', { Admin: true, Editor: true, Viewer: true }],
  ['Edit content', 'Create, change and delete pages', { Admin: true, Editor: true, Viewer: false }],
  ['Publish', 'Make changes live', { Admin: true, Editor: false, Viewer: false }],
  ['Manage people', 'Invite, suspend and change roles', { Admin: true, Editor: false, Viewer: false }],
  ['Billing', 'See invoices and change the plan', { Admin: false, Editor: false, Viewer: false }],
  ['Export data', 'Download user lists and reports', { Admin: true, Editor: false, Viewer: false }],
];
const tbody = document.querySelector('.matrix tbody');
tbody.innerHTML = PERMISSIONS.map(([name, help, grants], i) => \`<tr><th scope="row">\${esc(name)}<small>\${esc(help)}</small></th>\${['Admin', 'Editor', 'Viewer'].map((r) => \`<td><input type="checkbox" data-perm="\${i}" data-r="\${r}" aria-label="\${esc(name)} for \${r}"\${grants[r] ? ' checked' : ''} /></td>\`).join('')}</tr>\`).join('');
let rolesDirty = false;
tbody.addEventListener('change', () => { rolesDirty = true; });
document.querySelector('[data-save-roles]').addEventListener('click', () => {
  if (!rolesDirty) { PrizmToast.info('No changes to save', 'Tick or untick a box first.'); return; }
  for (const box of tbody.querySelectorAll('input')) PERMISSIONS[box.dataset.perm][2][box.dataset.r] = box.checked;
  rolesDirty = false;
  log('changed what each role can do');
  PrizmToast.success('Permissions saved', 'They apply at each person\\'s next page load.');
});

// Analytics: built when the page is first opened, refreshed after changes
let signinsChart = null;
function renderAnalytics() {
  const active = users.filter((u) => u.status === 'active');
  const seenThisWeek = users.filter((u) => u.lastSeen && u.lastSeen >= '2026-12-05').length;
  document.querySelector('.figures').innerHTML = [
    ['People', users.length],
    ['Can get in', active.length],
    ['Seen this week', seenThisWeek],
    ['Suspended', users.length - active.length],
  ].map(([label, n]) => \`<div><dt>\${label}</dt><dd>\${n}</dd></div>\`).join('');
  const counts = ['Owner', 'Admin', 'Editor', 'Viewer'].map((r) => [r, users.filter((u) => u.role === r).length]);
  const most = Math.max(...counts.map(([, n]) => n));
  document.querySelector('.role-bars').innerHTML = counts.map(([r, n]) => \`<li>\${tag(r)}<span class="bar" style="width:\${(n / most) * 100}%"></span><span class="n">\${n}</span></li>\`).join('');
  const signins = { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], series: [{ name: 'Sign-ins', values: [42, 51, 48, 56, 39, 12, 9] }] };
  if (!signinsChart) signinsChart = PrizmChart.create(document.getElementById('signins-chart'), { type: 'bar', title: 'Sign-ins this week', data: signins, colors: [css('--pz-accent')], height: 240 });
}

// Audit log: grouped by day, each line names who made the change
const dayKey = (d) => d.toDateString();
function renderAudit() {
  const today = new Date();
  const days = [];
  for (const entry of audit) {
    const last = days[days.length - 1];
    if (last && last.key === dayKey(entry.at)) last.items.push(entry);
    else days.push({ key: dayKey(entry.at), date: entry.at, items: [entry] });
  }
  document.querySelector('.register').innerHTML = days.map((day) => \`<section><h2>\${day.key === dayKey(today) ? 'Today' : day.date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h2><ol>\${day.items.map((a) => \`<li><time datetime="\${a.at.toISOString()}">\${a.at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</time><span><strong>\${esc(a.by === ME ? 'You' : a.by)}</strong> \${esc(a.text)}</span></li>\`).join('')}</ol></section>\`).join('');
}

// Settings
for (const sw of document.querySelectorAll('.switch')) {
  sw.addEventListener('click', () => sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true')));
}
const settingsForm = document.querySelector('.settings');
settingsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const org = document.getElementById('org-name');
  const domain = document.getElementById('domain');
  const orgBad = !org.value.trim();
  const domainBad = domain.value.trim() !== '' && !/^[a-z0-9-]+(\\.[a-z0-9-]+)+$/i.test(domain.value.trim());
  org.setAttribute('aria-invalid', String(orgBad));
  domain.setAttribute('aria-invalid', String(domainBad));
  document.getElementById('org-name-msg').textContent = orgBad ? 'Give the workspace a name.' : '';
  document.getElementById('domain-msg').textContent = domainBad ? 'Use a domain like example.com, without the @.' : '';
  if (orgBad) { org.focus(); return; }
  if (domainBad) { domain.focus(); return; }
  document.querySelector('.brand-name').textContent = org.value.trim();
  log('changed the workspace settings');
  PrizmToast.success('Settings saved', 'They apply to everyone now.');
});

PrizmToast.configure({ position: 'bottom-right' });
refreshUsers();
renderAudit();
route();`,
      "README.md": `# Northgate, an admin panel

An admin area built around one question: who can get in, and who let them. The users table shows each person's role as a key tag and who granted their access and when. The audit log reads like a front desk's register, one day at a time, each line naming who made the change. There is also an invite dialog, bulk role changes, suspend and restore with Undo, a permissions matrix, analytics and workspace settings. Plain HTML, CSS and JavaScript; the table, chart and notifications are the Prizm Data Table, Chart and Toast components, included.

## Run it

Open \`index.html\`. The URL hash switches pages: \`#users\`, \`#roles\`, \`#analytics\`, \`#audit\`, \`#settings\`.

## Connect your backend

Everything runs on sample data in \`app.js\` so you can try it. Replace each part with a request to your API:

| In \`app.js\` | Replace with |
|---|---|
| \`users\` (sample list) | \`GET /api/users\`, rows with \`id, name, email, role, status, lastSeen, invitedBy, invitedOn\` |
| \`ME\` | The signed-in person, from your session |
| Bulk actions | \`PATCH /api/users\` with the ids and the new role or status |
| Invite dialog | \`POST /api/invites\` with the emails and role |
| \`PERMISSIONS\` and "Save changes" | \`GET\` and \`PUT /api/roles\` |
| \`audit\` and \`log()\` | Write audit entries on the server and load them here; the browser list is for show |
| Settings form | \`PUT /api/settings\` |

Always check permissions on the server too. Hiding a button in the browser does not stop anyone calling your API.

## Make it yours

- **Look:** tokens at the top of \`styles.css\`. Brass (\`--pz-accent\`) is for the one main action on each page; red is only for taking access away.
- **Roles:** add a role to \`ROLES\`, the segmented control on the Users page and the matrix columns. \`tag(role)\` draws its key tag.
- **Undo instead of "Are you sure?":** suspending and restoring happen at once, and the toast offers Undo for 8 seconds. Keep a confirmation only for actions you truly cannot reverse, like deleting an account, and name the action on its button.`,
    },
  },
  {
    id: "personal-blog-publishing-platform",
    title: "Personal Blog & Publishing Platform",
    label: "Blog Platform - Prizm",
    category: 'template',
    description: "Modern blog template with article layouts, categories, tags, search, author profiles, and reading progress indicators.",
    tagline: "A blog with article pages, tags, search, author pages and reading progress.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2000,
    priceDisplay: '$20',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["blog", "articles", "search", "typography"],
    previewColors: ["#2B2118", "#FBF8F3", "#3D5A3A"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Slow Mornings</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,600&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"><span></span></div>
<header class="masthead wrap">
  <a class="title" href="#/">Slow Mornings</a>
  <nav aria-label="Main">
    <a href="#/">Writing</a>
    <a href="#/tags">Topics</a>
    <a href="#/author">About</a>
  </nav>
  <label class="search">
    <span class="pz-visually-hidden">Search articles</span>
    <input type="search" placeholder="Search" autocomplete="off" />
  </label>
</header>

<main id="main" class="wrap">
  <!-- Article list (home, a tag, or search results) -->
  <section class="view" data-view="list">
    <div class="list-head">
      <h1 class="list-title">Notes on food, walks and slow days</h1>
      <p class="list-sub"></p>
    </div>
    <div class="tag-row" role="group" aria-label="Filter by topic"></div>
    <div class="posts"></div>
  </section>

  <!-- One article -->
  <article class="view article" data-view="post" hidden>
    <header class="article-head">
      <p class="article-meta"></p>
      <h1 class="article-title"></h1>
      <p class="article-dek"></p>
    </header>
    <img class="article-cover" alt="" width="1280" height="853" />
    <div class="article-layout">
      <nav class="toc" aria-label="In this article"></nav>
      <div class="article-body"></div>
    </div>
    <footer class="article-foot">
      <div class="article-tags"></div>
      <nav class="prev-next" aria-label="More articles"></nav>
    </footer>
  </article>

  <!-- All topics -->
  <section class="view" data-view="tags" hidden>
    <h1 class="list-title">Topics</h1>
    <ul class="topic-list" role="list"></ul>
  </section>

  <!-- Author page -->
  <section class="view author" data-view="author" hidden>
    <img src="images/author-desk.jpg" alt="Hands writing in a notebook beside a cup of cocoa" width="1280" height="853" />
    <div>
      <h1>About Rosa</h1>
      <p>Rosa Lindqvist writes about food, long walks and the small rituals that make a day feel unhurried. She lives by the sea and bakes on Sundays.</p>
      <p>This is a sample author. Replace the name, photo and words with your own.</p>
      <h2>Recent writing</h2>
      <ul class="author-posts" role="list"></ul>
    </div>
  </section>
</main>

<footer class="foot wrap">
  <p>© <span class="year">2026</span> Slow Mornings</p>
  <p class="credits">Photos: <a href="https://commons.wikimedia.org/wiki/File:Writing_in_a_notebook_with_a_feather_pen_while_enjoying_coffee_at_a_desk_surrounded_by_flowers.jpg">Shixart1985</a> (CC BY 2.0), <a href="https://commons.wikimedia.org/wiki/File:Cameron_Bharat_Tea_Plantation,_Cameron_Highlands,_Malaysia,_20250829_1535_4120.jpg">Jakub Hałun</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Snostskali_Valley,_Mountain_road,_Khevi,_Georgia.jpg">Vyacheslav Argenberg</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Breakfast_in_%C3%8Ele_d%27Orl%C3%A9ans_072.jpg">Wilfredor</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Almond_croissant_-_Workshop_Coffee_Lab_2025-06-27.jpg">Andy Li</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Bokeh_raindrops_on_a_window_1.jpg">W.carter</a> (CC0), via Wikimedia Commons.</p>
</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Tokens: change these to rebrand */
:root {
  --pz-paper: #fbf8f3;
  --pz-ink: #2b2118;
  --pz-muted: #6e6258;
  --pz-rule: #e3dbcf;
  --pz-field: #958a7e;
  --pz-accent: #3d5a3a;
  --pz-tint: #f2ebe0;
  --pz-focus: #3d5a3a;
  --pz-serif: "Newsreader", Georgia, serif;
  --pz-sans: "Source Sans 3", system-ui, sans-serif;
  --pz-wrap: 70rem;
  --pz-measure: 38rem;
}
@media (prefers-color-scheme: dark) {
  :root { --pz-paper: #1a1612; --pz-ink: #efe7dc; --pz-muted: #b3a798; --pz-rule: #3a322a; --pz-accent: #f0927f; --pz-tint: #251f19; --pz-focus: #f0927f; color-scheme: dark; }
}

body { background: var(--pz-paper); color: var(--pz-ink); font: 18px/1.65 var(--pz-sans); }
h1, h2, h3 { font-family: var(--pz-serif); font-weight: 600; line-height: 1.15; margin: 0; overflow-wrap: break-word; min-width: 0; }
a { color: inherit; }
.wrap { width: min(100% - 40px, var(--pz-wrap)); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--pz-ink); color: var(--pz-paper); z-index: 30; }
.skip:focus { top: 12px; }

/* Reading progress: scaled with transform, so it never triggers layout */
.progress { position: fixed; inset: 0 0 auto; height: 3px; z-index: 20; pointer-events: none; }
.progress span { display: block; height: 100%; background: var(--pz-accent); transform-origin: left; transform: scaleX(0); }

.masthead { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 32px; padding-block: 28px; border-bottom: 1px solid var(--pz-rule); }
.title { font: 600 1.7rem var(--pz-serif); text-decoration: none; margin-right: auto; }
.masthead nav { display: flex; gap: 20px; }
.masthead nav a { text-decoration: none; color: var(--pz-muted); }
.masthead nav a:hover, .masthead nav a[aria-current="page"] { color: var(--pz-ink); }
.search input { min-height: 40px; width: 200px; padding: 6px 12px; border: 1px solid var(--pz-field); border-radius: 4px; background: transparent; }

.view { padding-block: 48px 72px; }
.list-head { max-width: 40rem; margin-bottom: 24px; }
.list-title { font-size: clamp(2.2rem, 4.5vw, 3.4rem); }
.list-sub { color: var(--pz-muted); margin: 8px 0 0; min-height: 1.6em; }
.tag-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 40px; }
.tag-row a, .article-tags a { padding: 2px 0; text-decoration: underline; text-decoration-color: var(--pz-rule); text-underline-offset: 4px; font-size: 0.95rem; color: var(--pz-muted); }
.tag-row a[aria-current="page"] { background: var(--pz-ink); color: var(--pz-paper); border-color: var(--pz-ink); }

/* The newest post leads, larger; the rest sit in a grid */
.posts { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 48px 32px; }
.post-card a { text-decoration: none; display: grid; gap: 12px; }
.post-card img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
.post-card h2 { font-size: 1.5rem; }
.post-card a:hover h2 { text-decoration: underline; text-decoration-color: var(--pz-accent); text-underline-offset: 4px; }
.post-card p { margin: 0; color: var(--pz-muted); }
.post-card .meta { font-size: 0.9rem; }
.post-card.lead { grid-column: 1 / -1; }
.post-card.lead a { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 32px; align-items: center; }
.post-card.lead h2 { font-size: clamp(2rem, 3.5vw, 2.8rem); }
@media (max-width: 760px) { .post-card.lead a { grid-template-columns: minmax(0, 1fr); } }
.empty { color: var(--pz-muted); }

/* Article */
.article-head { max-width: var(--pz-measure); margin: 0 auto 32px; text-align: left; }
.article-meta { color: var(--pz-muted); font-size: 0.95rem; margin: 0 0 12px; }
.article-title { font-size: clamp(2.4rem, 5vw, 3.8rem); }
.article-dek { font: 400 1.35rem/1.45 var(--pz-serif); color: var(--pz-muted); margin: 16px 0 0; }
.article-cover { width: 100%; max-height: 70vh; object-fit: cover; margin-bottom: 48px; }
.article-layout { display: grid; grid-template-columns: 14rem minmax(0, var(--pz-measure)); gap: 48px; justify-content: center; }
.toc { position: sticky; top: 24px; align-self: start; font-size: 0.9rem; }
.toc p { margin: 0 0 8px; font-weight: 600; }
.toc ol { margin: 0; padding-left: 1.1em; display: grid; gap: 6px; color: var(--pz-muted); }
.toc a { text-decoration: none; }
.toc a[aria-current="true"] { color: var(--pz-accent); }
@media (max-width: 960px) { .article-layout { grid-template-columns: minmax(0, 1fr); } .toc { position: static; } }
.article-body { font: 400 1.2rem/1.75 var(--pz-serif); }
.article-body h2 { font-size: 1.6rem; margin: 40px 0 12px; scroll-margin-top: 24px; }
.article-body p { margin: 0 0 1.2em; }
.article-body blockquote { margin: 32px 0; padding-left: 24px; border-left: 3px solid var(--pz-accent); font-size: 1.35rem; color: var(--pz-muted); }
.article-foot { max-width: var(--pz-measure); margin: 48px auto 0; display: grid; gap: 32px; }
.article-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.prev-next { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; border-top: 1px solid var(--pz-rule); padding-top: 24px; }
.prev-next a { text-decoration: none; display: grid; gap: 4px; }
.prev-next small { color: var(--pz-muted); }
.prev-next .next { text-align: right; grid-column: 2; }

.topic-list { list-style: none; padding: 0; margin: 24px 0 0; display: grid; gap: 12px; max-width: 30rem; }
.topic-list a { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--pz-rule); text-decoration: none; font-size: 1.2rem; }
.topic-list span { color: var(--pz-muted); }

.author { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 48px; align-items: start; }
.author img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; }
.author h1 { font-size: 2.8rem; margin-bottom: 16px; }
.author h2 { font-size: 1.4rem; margin: 32px 0 12px; }
.author-posts { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
@media (max-width: 760px) { .author { grid-template-columns: minmax(0, 1fr); } }

.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding-block: 24px 48px; border-top: 1px solid var(--pz-rule); color: var(--pz-muted); font-size: 0.875rem; }
.foot p { margin: 0; }`,
      "app.js": `// Slow Mornings blog: hash routes (#/, #/post/x, #/tag/x, #/tags, #/author, #/search/x), reading time and progress.
(function () {
  // Articles: newest first. "body" is a list of blocks: ["h", "Heading"], ["p", "Text"] or ["q", "Pull quote"].
  const POSTS = [
    { slug: 'tea-hills', title: 'Three days in the tea hills', dek: 'Walking the terraces before the pickers arrive.', date: '2026-11-28', tags: ['travel', 'walking'], cover: 'images/tea-hills.jpg', alt: 'A path winding through terraced tea hills under low cloud', body: [
      ['p', 'The first morning the cloud sat so low on the terraces that the path disappeared ten steps ahead. We walked anyway, because the guesthouse owner said the light would come by eight, and it did.'],
      ['h', 'Getting there'],
      ['p', 'The bus from the valley takes four hours and stops whenever someone waves. Bring water and something to read, and sit on the left for the views on the climb.'],
      ['h', 'Where the paths go'],
      ['p', 'Most paths follow the contour of the hill, so the walking is gentler than it looks. The steep parts are the short stone stairs between terraces, worn smooth in the middle.'],
      ['q', 'By the time the pickers arrived, we had the whole hillside behind us.'],
      ['h', 'What to bring'],
      ['p', 'Good shoes, a light rain jacket and patience for the weather. The cloud comes and goes in minutes.'],
    ] },
    { slug: 'valley-road', title: 'Driving the empty roads', dek: 'A slow route through a green valley, and why I stopped using the motorway.', date: '2026-11-14', tags: ['travel'], cover: 'images/valley-road.jpg', alt: 'An empty road running into a steep green valley under big clouds', body: [
      ['p', 'The motorway would have saved forty minutes. The valley road gave us a river, two bakeries and a farmer moving sheep across the tarmac with no hurry at all.'],
      ['h', 'Planning a slow drive'],
      ['p', 'Pick a road that follows water. Rivers choose the easy way through hills, and villages grew up beside them, so there is always somewhere to stop.'],
      ['h', 'The stops worth making'],
      ['p', 'Stop where the locals stop. A full car park outside a plain bakery at ten in the morning is the best review you will find.'],
    ] },
    { slug: 'breakfast-table', title: 'A breakfast table by the garden', dek: 'Small changes that made mornings the best part of the day.', date: '2026-10-30', tags: ['home', 'food'], cover: 'images/breakfast.jpg', alt: 'A breakfast table set by a tall window looking onto a green garden', body: [
      ['p', 'We moved the table to the window in spring and never moved it back. Eating with a view of the garden changed how long breakfast lasts.'],
      ['h', 'Set it the night before'],
      ['p', 'Cups, plates and the jar of oats go out before bed. In the morning there is nothing to decide, only coffee to make.'],
      ['q', 'Nothing to decide, only coffee to make.'],
      ['h', 'One good thing to eat'],
      ['p', 'Not a spread, just one good thing: yesterday\\'s bread toasted, a ripe pear, yoghurt with honey.'],
    ] },
    { slug: 'almond-croissants', title: 'Almond croissants, properly', dek: 'How to turn yesterday\\'s croissants into the best thing in the bakery.', date: '2026-10-12', tags: ['food', 'baking'], cover: 'images/croissant.jpg', alt: 'An almond croissant dusted with sugar on a plate on a wooden cafe table', body: [
      ['p', 'Almond croissants exist because bakers hate waste. Day-old croissants, soaked in syrup and filled with almond cream, bake into something better than the original.'],
      ['h', 'The syrup'],
      ['p', 'Equal weights of sugar and water, simmered until clear, with a spoon of orange blossom water if you like it.'],
      ['h', 'The almond cream'],
      ['p', 'Butter, sugar, ground almonds and egg in equal weights, beaten smooth. Split the croissants, brush with syrup, fill, top with flaked almonds, bake for fifteen minutes.'],
    ] },
    { slug: 'rainy-nights', title: 'Writing on rainy nights', dek: 'Why the best drafts happen when the weather keeps you in.', date: '2026-09-21', tags: ['writing', 'home'], cover: 'images/rain.jpg', alt: 'Raindrops on a window glowing with warm night lights', body: [
      ['p', 'Rain takes away the guilt of staying in. With nowhere better to be, the blank page looks less like a chore.'],
      ['h', 'A small routine'],
      ['p', 'A lamp, a pot of tea and an hour with the phone in another room. I do not aim for words, only for the hour.'],
      ['q', 'I do not aim for words, only for the hour.'],
    ] },
  ];
  const AUTHOR = 'Rosa Lindqvist';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const words = (p) => p.body.reduce((n, [, text]) => n + text.split(/\\s+/).length, 0);
  const minutes = (p) => Math.max(1, Math.round(words(p) / 220));
  const fmtDate = (iso) => new Date(\`\${iso}T12:00:00\`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const allTags = () => [...new Set(POSTS.flatMap((p) => p.tags))].sort();
  const headingId = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // Lists: home, a tag, or search results
  function renderList(posts, title, sub, activeTag) {
    document.querySelector('.list-title').textContent = title;
    document.querySelector('.list-sub').textContent = sub;
    document.querySelector('.tag-row').innerHTML = [\`<a href="#/"\${activeTag ? '' : ' aria-current="page"'}>All</a>\`]
      .concat(allTags().map((t) => \`<a href="#/tag/\${t}"\${t === activeTag ? ' aria-current="page"' : ''}>\${esc(t)}</a>\`)).join('');
    document.querySelector('.posts').innerHTML = posts.length
      ? posts.map((p, i) => \`<article class="post-card\${i === 0 && !activeTag && title === LIST_TITLE ? ' lead' : ''}"><a href="#/post/\${p.slug}"><img src="\${p.cover}" alt="\${esc(p.alt)}" loading="lazy" width="960" height="640" /><div><p class="meta">\${fmtDate(p.date)}, \${minutes(p)} min read</p><h2>\${esc(p.title)}</h2><p>\${esc(p.dek)}</p></div></a></article>\`).join('')
      : '<p class="empty">No articles match. Try another word.</p>';
  }
  const LIST_TITLE = 'Notes on food, walks and slow days';

  // One article, with a table of contents built from its headings
  function renderPost(post) {
    const i = POSTS.indexOf(post);
    document.querySelector('.article-meta').textContent = \`\${fmtDate(post.date)}, \${minutes(post)} min read, by \${AUTHOR}\`;
    document.querySelector('.article-title').textContent = post.title;
    document.querySelector('.article-dek').textContent = post.dek;
    const cover = document.querySelector('.article-cover');
    cover.src = post.cover;
    cover.alt = post.alt;
    document.querySelector('.article-body').innerHTML = post.body.map(([kind, text]) =>
      kind === 'h' ? \`<h2 id="\${headingId(text)}">\${esc(text)}</h2>\` : kind === 'q' ? \`<blockquote><p>\${esc(text)}</p></blockquote>\` : \`<p>\${esc(text)}</p>\`).join('');
    const heads = post.body.filter(([kind]) => kind === 'h');
    document.querySelector('.toc').innerHTML = heads.length
      ? \`<p>In this article</p><ol>\${heads.map(([, t]) => \`<li><a href="#/post/\${post.slug}/\${headingId(t)}">\${esc(t)}</a></li>\`).join('')}</ol>\` : '';
    document.querySelector('.article-tags').innerHTML = post.tags.map((t) => \`<a href="#/tag/\${t}">\${esc(t)}</a>\`).join('');
    const newer = POSTS[i - 1];
    const older = POSTS[i + 1];
    document.querySelector('.prev-next').innerHTML =
      (older ? \`<a href="#/post/\${older.slug}"><small>Older</small>\${esc(older.title)}</a>\` : '<span></span>') +
      (newer ? \`<a class="next" href="#/post/\${newer.slug}"><small>Newer</small>\${esc(newer.title)}</a>\` : '');
    document.title = \`\${post.title} | Slow Mornings\`;
  }

  // Reading progress and the current heading, both from scroll position
  const bar = document.querySelector('.progress span');
  function onScroll() {
    const article = document.querySelector('.article');
    if (article.hidden) { bar.style.transform = 'scaleX(0)'; return; }
    const body = document.querySelector('.article-body');
    const rect = body.getBoundingClientRect();
    const done = Math.min(1, Math.max(0, (innerHeight - rect.top) / (rect.height + innerHeight * 0.4)));
    bar.style.transform = \`scaleX(\${done})\`;
    let current = null;
    for (const h of body.querySelectorAll('h2')) if (h.getBoundingClientRect().top < 120) current = h.id;
    for (const a of document.querySelectorAll('.toc a')) {
      if (current && a.hash.endsWith(\`/\${current}\`)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', onScroll, { passive: true });

  // Search runs as you type and keeps its words in the URL
  const searchInput = document.querySelector('.search input');
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim();
    // Frames without a web address (such as a preview) refuse history changes; search still works there
    try { history.replaceState(null, '', q ? \`#/search/\${encodeURIComponent(q)}\` : '#/'); } catch {}
    route();
  });

  function show(view) {
    for (const v of document.querySelectorAll('.view')) v.hidden = v.dataset.view !== view;
    for (const a of document.querySelectorAll('.masthead nav a')) {
      const target = a.getAttribute('href');
      const on = (view === 'list' && target === '#/') || (view === 'tags' && target === '#/tags') || (view === 'author' && target === '#/author');
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
  }
  function route() {
    const [, view = '', arg = '', section = ''] = (location.hash || '#/').split('/');
    document.title = 'Slow Mornings';
    if (view === 'post' && POSTS.some((p) => p.slug === arg)) {
      const changed = document.querySelector('.article').dataset.slug !== arg;
      renderPost(POSTS.find((p) => p.slug === arg));
      document.querySelector('.article').dataset.slug = arg;
      show('post');
      const target = section && document.getElementById(section);
      if (target) target.scrollIntoView();
      else if (changed) scrollTo(0, 0);
    } else if (view === 'tag' && allTags().includes(arg)) {
      const list = POSTS.filter((p) => p.tags.includes(arg));
      renderList(list, \`Writing about \${arg}\`, \`\${list.length} \${list.length === 1 ? 'article' : 'articles'}\`, arg);
      show('list');
    } else if (view === 'tags') {
      document.querySelector('.topic-list').innerHTML = allTags().map((t) => \`<li><a href="#/tag/\${t}">\${esc(t)} <span>\${POSTS.filter((p) => p.tags.includes(t)).length}</span></a></li>\`).join('');
      show('tags');
    } else if (view === 'author') {
      document.querySelector('.author-posts').innerHTML = POSTS.slice(0, 3).map((p) => \`<li><a href="#/post/\${p.slug}">\${esc(p.title)}</a></li>\`).join('');
      show('author');
    } else if (view === 'search' && arg) {
      const q = decodeURIComponent(arg).toLowerCase();
      if (searchInput.value.trim().toLowerCase() !== q) searchInput.value = decodeURIComponent(arg);
      const list = POSTS.filter((p) => [p.title, p.dek, ...p.tags, ...p.body.map((b) => b[1])].join(' ').toLowerCase().includes(q));
      renderList(list, \`Search: \${decodeURIComponent(arg)}\`, \`\${list.length} \${list.length === 1 ? 'result' : 'results'}\`, null);
      show('list');
    } else {
      renderList(POSTS, LIST_TITLE, '', null);
      show('list');
    }
    onScroll();
  }
  addEventListener('hashchange', route);
  route();
  for (const el of document.querySelectorAll('.year')) el.textContent = String(new Date().getFullYear());
})();`,
      "README.md": `# Blog Platform

A personal blog: a home page that leads with the newest article, topic pages, live search, an author page, and article pages with a table of contents, reading time and a reading-progress bar. Plain HTML, CSS and JavaScript.

## Run it

Open \`index.html\`. Pages are switched by the URL hash, so it runs on any static host: \`#/\`, \`#/post/<slug>\`, \`#/tag/<topic>\`, \`#/tags\`, \`#/author\`, \`#/search/<words>\`.

## Write your own articles

Articles live in the \`POSTS\` list at the top of \`app.js\`, newest first. Each has a \`slug\` (its URL), \`title\`, \`dek\` (one-line summary), \`date\` (YYYY-MM-DD), \`tags\`, \`cover\` and \`alt\`, and a \`body\` made of blocks:

- \`['p', 'A paragraph.']\`
- \`['h', 'A section heading']\` (also adds an entry to the table of contents)
- \`['q', 'A pull quote.']\`

To write in Markdown or a CMS instead, load your posts into the same shape, for example with \`fetch('posts.json')\`, before calling \`route()\`.

## Make it yours

- **Name and author:** the blog title is in \`index.html\`; the author's name is \`AUTHOR\` in \`app.js\`; the author page text is in \`index.html\`.
- **Look:** tokens at the top of \`styles.css\`. Dark mode follows the reader's system setting.
- **Reading time** assumes 220 words a minute; change it in \`minutes()\`.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/author-desk.jpg\` | Author page | Portrait 4:5, at least 1200 x 1500 |
| \`images/tea-hills.jpg\` | Cover: "Three days in the tea hills" | Landscape 3:2, at least 1600 x 1067 |
| \`images/valley-road.jpg\` | Cover: "Driving the empty roads" | Landscape 3:2, at least 1600 x 1067 |
| \`images/breakfast.jpg\` | Cover: "A breakfast table by the garden" | Landscape 3:2, at least 1600 x 1067 |
| \`images/croissant.jpg\` | Cover: "Almond croissants, properly" | Landscape 3:2, at least 1600 x 1067 |
| \`images/rain.jpg\` | Cover: "Writing on rainy nights" | Landscape 3:2, at least 1600 x 1067 |

**To swap a photo:** save yours over the old file with the same name (for example \`images/author-desk.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/author-desk.jpg\`: hands writing in a notebook with a feather pen beside a cup of cocoa. By Shixart1985, CC BY 2.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Writing_in_a_notebook_with_a_feather_pen_while_enjoying_coffee_at_a_desk_surrounded_by_flowers.jpg
- \`images/tea-hills.jpg\`: path winding through terraced tea plantation hills under cloud. By Jakub Hałun, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Cameron_Bharat_Tea_Plantation,_Cameron_Highlands,_Malaysia,_20250829_1535_4120.jpg
- \`images/valley-road.jpg\`: an empty road running straight into a steep green valley under big clouds. By Vyacheslav Argenberg, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Snostskali_Valley,_Mountain_road,_Khevi,_Georgia.jpg
- \`images/breakfast.jpg\`: breakfast table set by a tall window looking onto a green garden. By Wilfredor, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Breakfast_in_%C3%8Ele_d%27Orl%C3%A9ans_072.jpg
- \`images/croissant.jpg\`: almond croissant dusted with sugar on a plate on a wooden cafe table. By Andy Li, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Almond_croissant_-_Workshop_Coffee_Lab_2025-06-27.jpg
- \`images/rain.jpg\`: out of focus raindrops on a window glowing with warm night lights. By W.carter, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Bokeh_raindrops_on_a_window_1.jpg
`,
    },
    assets: ["images/author-desk.jpg", "images/tea-hills.jpg", "images/valley-road.jpg", "images/breakfast.jpg", "images/croissant.jpg", "images/rain.jpg"],
  },
  {
    id: "agency-website-starter",
    title: "Agency Website Starter",
    label: "Agency Website - Prizm",
    category: 'template',
    description: "Professional agency website featuring service descriptions, portfolio galleries, case studies, testimonials, and inquiry forms.",
    tagline: "An agency site with services, work, case studies and an inquiry form.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2500,
    priceDisplay: '$25',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["agency", "case-studies", "portfolio", "forms"],
    previewColors: ["#121212", "#E4E4E0", "#2B3FA8"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Common Press</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Archivo+Narrow:wght@500;700&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="wrap nav-inner">
    <a class="brand" href="#/">Common Press</a>
    <button class="menu" type="button" aria-expanded="false" aria-controls="nav-links">Menu</button>
    <nav id="nav-links" aria-label="Main">
      <a href="#/services">Services</a>
      <a href="#/work">Work</a>
      <a href="#/studio">Studio</a>
      <a class="nav-cta" href="#/contact">Start a project</a>
    </nav>
  </div>
</header>

<main id="main">
  <!-- Home -->
  <div class="view" data-view="home">
    <section class="hero">
      <img src="images/hero.jpg" alt="A silkscreen frame lifted from a fresh red print in a busy print studio" width="1280" height="853" />
      <div class="hero-copy wrap">
        <h1>Print and identity for small brands.</h1>
        <p>We design it, print it by hand and ship it from our Bristol studio.</p>
        <a class="btn btn-light" href="#/contact">Start a project</a>
      </div>
    </section>

    <section id="services" class="services wrap" aria-labelledby="services-title">
      <h2 id="services-title">What we make</h2>
      <ol class="service-list" role="list">
        <li><h3>Identity</h3><p>Names, marks, type and colour that work on a screen and on paper.</p></li>
        <li><h3>Print</h3><p>Screen-printed posters, packaging and stationery, inked by hand in small runs.</p></li>
        <li><h3>Books and booklets</h3><p>Catalogues, zines and lookbooks, from layout to binding.</p></li>
        <li><h3>Spaces</h3><p>Signs and graphics for shops, galleries and studios.</p></li>
      </ol>
    </section>

    <section class="work wrap" aria-labelledby="work-title">
      <div class="section-head">
        <h2 id="work-title">Selected work</h2>
        <a href="#/work">All projects</a>
      </div>
      <div class="work-grid" data-work-list="4"></div>
    </section>

    <section class="process wrap" aria-labelledby="process-title">
      <h2 id="process-title">How a project runs</h2>
      <ol class="steps" role="list">
        <li><h3>Talk</h3><p>A call about what you need, your timeline and budget. Free, no pitch deck.</p></li>
        <li><h3>Propose</h3><p>A written plan with a fixed price within a week.</p></li>
        <li><h3>Make</h3><p>Two rounds of design, then proofs on the real paper before anything is printed.</p></li>
        <li><h3>Deliver</h3><p>Printed pieces shipped, plus every file you need to reprint elsewhere.</p></li>
      </ol>
    </section>
  </div>

  <!-- All work -->
  <section class="view wrap page" data-view="work" aria-labelledby="all-work-title" hidden>
    <h1 id="all-work-title">Work</h1>
    <div class="tags" role="group" aria-label="Filter by service"></div>
    <div class="work-grid" data-work-list="all"></div>
  </section>

  <!-- One case study -->
  <article class="view case" data-view="case" hidden>
    <header class="case-head wrap">
      <p class="case-client"></p>
      <h1 class="case-title"></h1>
    </header>
    <img class="case-photo" alt="" width="1280" height="853" />
    <div class="case-body wrap">
      <dl class="case-facts"></dl>
      <div class="case-text"></div>
    </div>
    <nav class="case-next wrap" aria-label="Next project"></nav>
  </article>

  <!-- Studio -->
  <section class="view wrap page studio" data-view="studio" aria-labelledby="studio-title" hidden>
    <div>
      <h1 id="studio-title">The studio</h1>
      <p>Common Press is a design and print studio of four people in an old workshop. We started printing posters for friends' bands and kept going.</p>
      <p>Everything we print runs through our own presses, so we can test inks and papers before you commit.</p>
      <p>This is sample copy. Replace it with your own story.</p>
    </div>
    <img src="images/gallery.jpg" alt="A gallery space with brick walls, hanging glass lamps and chairs on a rug" width="1280" height="853" loading="lazy" />
  </section>

  <!-- Contact -->
  <section class="view wrap page contact" data-view="contact" aria-labelledby="contact-title" hidden>
    <div class="contact-intro">
      <h1 id="contact-title">Start a project</h1>
      <p>Tell us a little about it. We reply within two working days.</p>
      <p>Or email <a href="mailto:hello@commonpress.example">hello@commonpress.example</a></p>
    </div>
    <form class="inquiry" novalidate>
      <div class="field">
        <label for="f-name">Your name</label>
        <input id="f-name" name="name" autocomplete="name" required aria-describedby="f-name-msg" />
        <p class="msg" id="f-name-msg"></p>
      </div>
      <div class="field">
        <label for="f-email">Email</label>
        <input id="f-email" name="email" type="email" autocomplete="email" required aria-describedby="f-email-msg" />
        <p class="msg" id="f-email-msg"></p>
      </div>
      <fieldset class="field choices">
        <legend>What do you need?</legend>
        <label><input type="checkbox" name="need" value="Identity" /> Identity</label>
        <label><input type="checkbox" name="need" value="Print" /> Print</label>
        <label><input type="checkbox" name="need" value="Books" /> Books and booklets</label>
        <label><input type="checkbox" name="need" value="Spaces" /> Spaces</label>
      </fieldset>
      <fieldset class="field choices">
        <legend>Budget</legend>
        <label><input type="radio" name="budget" value="under-5k" /> Under £5k</label>
        <label><input type="radio" name="budget" value="5-15k" checked /> £5k to £15k</label>
        <label><input type="radio" name="budget" value="15k-plus" /> Over £15k</label>
        <label><input type="radio" name="budget" value="unsure" /> Not sure yet</label>
      </fieldset>
      <div class="field">
        <label for="f-brief">About the project</label>
        <textarea id="f-brief" name="brief" rows="5" required aria-describedby="f-brief-msg"></textarea>
        <p class="msg" id="f-brief-msg"></p>
      </div>
      <button class="btn" type="submit">Send inquiry</button>
      <p class="form-status" role="status"></p>
    </form>
  </section>
</main>

<footer class="foot">
  <div class="wrap foot-inner">
    <p class="foot-brand">Common Press</p>
    <p>Unit 4, Old Wharf, Bristol<br /><a href="mailto:hello@commonpress.example">hello@commonpress.example</a></p>
    <p class="credits">Photos: <a href="https://commons.wikimedia.org/wiki/File:OSCAL_2017_silkscreen_printed_materials_29.jpg">Manolis Angelakis</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Screen_printing_demonstration_at_TEDxUTM.jpg">Ahmad Ali Karim</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Everyday_joy_zine_making.jpg">Fhwatson</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Ceramics_studio,_Epworth_Studios,_Liskeard,_Cornwall_-_September_2026_(2).jpg">Mutney</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Chris_OMoore_painting_at_easel_2023.jpg">Comoore</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Pinacoteca_de_S%C3%A3o_Paulo_6.jpg">Wilfredor</a> (CC0), via Wikimedia Commons.</p>
  </div>
</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Tokens: change these to rebrand */
:root {
  --pz-paper: #e4e4e0;
  --pz-ink: #121212;
  --pz-muted: #4f5156;
  --pz-rule: rgb(18 18 18 / 0.16);
  --pz-accent: #2b3fa8;
  --pz-on-dark: #f3f3f0;
  --pz-error: #a1260c;
  --pz-focus: #2b3fa8;
  --pz-display: "Archivo Narrow", "Arial Narrow", sans-serif;
  --pz-body: "Archivo", system-ui, sans-serif;
  --pz-wrap: 76rem;
}

body { background: var(--pz-paper); color: var(--pz-ink); font: 17px/1.6 var(--pz-body); }
h1, h2, h3 { font-family: var(--pz-display); font-weight: 700; line-height: 1.02; margin: 0; overflow-wrap: break-word; min-width: 0; }
a { color: inherit; }
.wrap { width: min(100% - 40px, var(--pz-wrap)); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--pz-ink); color: var(--pz-paper); z-index: 30; }
.skip:focus { top: 12px; }
.btn { display: inline-flex; align-items: center; min-height: 48px; padding: 10px 24px; border: 2px solid var(--pz-ink); background: var(--pz-ink); color: var(--pz-paper); font-weight: 600; text-decoration: none; cursor: pointer; transition: background-color 120ms ease, color 120ms ease; }
.btn:hover { background: var(--pz-accent); border-color: var(--pz-accent); }
.btn:active { transform: translateY(1px); }
.btn-light { background: var(--pz-on-dark); color: var(--pz-ink); border-color: var(--pz-on-dark); }

/* Nav */
.nav { position: sticky; top: 0; z-index: 10; background: var(--pz-paper); border-bottom: 1px solid var(--pz-rule); }
.nav-inner { display: flex; align-items: center; gap: 24px; min-height: 64px; }
.brand { font: 700 1.4rem var(--pz-display); text-decoration: none; margin-right: auto; }
.nav nav { display: flex; align-items: center; gap: 28px; }
.nav nav a { text-decoration: none; }
.nav nav a:hover, .nav nav a[aria-current="page"] { text-decoration: underline; text-underline-offset: 5px; }
.nav-cta { padding: 8px 16px; background: var(--pz-ink); color: var(--pz-paper); }
.nav-cta:hover { background: var(--pz-accent); text-decoration: none; }
.menu { display: none; min-height: 40px; padding: 4px 14px; border: 1.5px solid var(--pz-ink); background: transparent; cursor: pointer; }
@media (max-width: 720px) {
  .menu { display: block; }
  .nav nav { position: absolute; inset: 64px 0 auto; flex-direction: column; align-items: flex-start; padding: 20px; background: var(--pz-paper); border-bottom: 1px solid var(--pz-rule); display: none; }
  .nav nav[data-open] { display: flex; }
}

/* Hero: the photograph is the page */
.hero { position: relative; min-height: calc(100vh - 64px); display: grid; align-items: end; color: var(--pz-on-dark); }
.hero img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgb(18 18 18 / 0.75), rgb(18 18 18 / 0) 60%); }
.hero-copy { position: relative; z-index: 1; padding-block: 64px; }
.hero h1 { font-size: clamp(3rem, 8vw, 7rem); max-width: 12ch; }
.hero p { font-size: 1.2rem; margin: 16px 0 28px; max-width: 36ch; }

section h2 { font-size: clamp(2.4rem, 5vw, 4rem); }
.services, .work, .process { padding-block: 96px; }
.services { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 48px; }
.service-list { list-style: none; margin: 0; padding: 0; counter-reset: s; }
.service-list li { display: grid; grid-template-columns: 3rem minmax(0, 12rem) minmax(0, 1fr); gap: 16px; padding: 20px 0; border-top: 1px solid var(--pz-rule); counter-increment: s; }
.service-list li::before { content: counter(s, decimal-leading-zero); color: var(--pz-muted); font-family: var(--pz-display); }
.service-list h3 { font-size: 1.6rem; }
.service-list p { margin: 0; color: var(--pz-muted); }
@media (max-width: 860px) { .services { grid-template-columns: minmax(0, 1fr); } .service-list li { grid-template-columns: 3rem minmax(0, 1fr); } .service-list p { grid-column: 2; } }

.section-head { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 32px; }
.work-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 28px; }
.work-card a { display: grid; gap: 12px; text-decoration: none; }
.work-card .frame { overflow: hidden; }
.work-card img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; transition: transform 400ms ease; }
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { .work-card a:hover img { transform: scale(1.03); } }
.work-card h3 { font-size: 1.8rem; }
.work-card p { margin: 0; color: var(--pz-muted); }
@media (max-width: 720px) { .work-grid { grid-template-columns: minmax(0, 1fr); } }

.process { border-top: 1px solid var(--pz-rule); }
.steps { list-style: none; margin: 40px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 32px; }
.steps h3 { font-size: 1.6rem; margin-bottom: 8px; color: var(--pz-accent); }
.steps p { margin: 0; }

.page { padding-block: 64px 96px; }
.page h1 { font-size: clamp(3rem, 7vw, 5.5rem); margin-bottom: 24px; }
.tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 32px; }
.tags button { min-height: 38px; padding: 4px 14px; border: 1.5px solid var(--pz-ink); background: transparent; cursor: pointer; }
.tags button[aria-pressed="true"] { background: var(--pz-ink); color: var(--pz-paper); }

.case-head { padding-block: 64px 32px; }
.case-client { margin: 0 0 8px; color: var(--pz-muted); }
.case-title { font-size: clamp(2.8rem, 7vw, 6rem); max-width: 16ch; }
.case-photo { width: 100%; max-height: 80vh; object-fit: cover; }
.case-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 48px; padding-block: 56px; }
.case-facts { margin: 0; display: grid; gap: 16px; align-content: start; }
.case-facts dt { color: var(--pz-muted); font-size: 0.9rem; }
.case-facts dd { margin: 0; font-weight: 600; }
.case-text h2 { font-size: 1.8rem; margin: 0 0 10px; }
.case-text p { margin: 0 0 28px; max-width: 60ch; font-size: 1.1rem; }
.case-next { padding-block: 32px 96px; border-top: 1px solid var(--pz-rule); }
.case-next a { display: inline-grid; text-decoration: none; }
.case-next small { color: var(--pz-muted); }
.case-next strong { font: 700 2.2rem var(--pz-display); }
@media (max-width: 760px) { .case-body { grid-template-columns: minmax(0, 1fr); } }

.studio { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 48px; align-items: start; }
.studio p { font-size: 1.15rem; max-width: 46ch; }
.studio img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
@media (max-width: 860px) { .studio { grid-template-columns: minmax(0, 1fr); } }

.contact { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 56px; }
.contact-intro p { font-size: 1.15rem; }
.inquiry { display: grid; gap: 20px; }
.field { display: grid; gap: 6px; margin: 0; padding: 0; border: 0; }
.field label, .field legend { font-weight: 600; }
.field input:not([type="checkbox"]):not([type="radio"]), .field textarea { min-height: 48px; padding: 10px 12px; border: 1.5px solid var(--pz-rule); background: var(--pz-on-dark); }
.field [aria-invalid="true"] { border-color: var(--pz-error); }
.choices { display: flex; flex-wrap: wrap; gap: 10px 20px; }
.choices legend { margin-bottom: 8px; }
.choices label { display: flex; align-items: center; gap: 8px; font-weight: 400; cursor: pointer; }
.choices input { width: 18px; height: 18px; accent-color: var(--pz-ink); }
.msg { margin: 0; color: var(--pz-error); font-size: 0.95rem; }
.msg:empty { display: none; }
.form-status { margin: 0; min-height: 1.6em; }
@media (max-width: 860px) { .contact { grid-template-columns: minmax(0, 1fr); } }

.foot { background: var(--pz-ink); color: var(--pz-on-dark); }
.foot-inner { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; padding-block: 56px; }
.foot-brand { font: 700 2.4rem var(--pz-display); margin: 0; }
.foot .credits { grid-column: 1 / -1; font-size: 0.85rem; opacity: 0.75; }
@media (max-width: 720px) { .foot-inner { grid-template-columns: minmax(0, 1fr); } }`,
      "app.js": `// Common Press: hash routes (#/, #/services, #/work, #/work/<slug>, #/studio, #/contact), work filter, inquiry form.
(function () {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Case studies. Sample clients: replace with your own projects (and only claim results you can show).
  const WORK = [
    { slug: 'river-bend-posters', client: 'River Bend Festival', title: 'Posters printed one colour at a time', service: 'Print', year: '2026', photo: 'images/print.jpg', alt: 'Hands pulling a wooden squeegee across a red-inked silkscreen frame', summary: 'A run of festival posters in two inks on recycled stock.',
      brief: 'The festival wanted posters that people would keep after the weekend, made locally and on paper that could be recycled.',
      did: 'We drew the type by hand, split the design into two inks and printed the run on our own press, testing three papers first.',
      result: 'Posters went up across the city a month before the festival, and the leftovers sold at the merch stand.' },
    { slug: 'alpine-lookbook', client: 'Alpine Outfitters', title: 'A lookbook you can hold', service: 'Books', year: '2026', photo: 'images/booklet.jpg', alt: 'An open handmade booklet with a mountain photo spread lying on patterned papers', summary: 'A hand-bound lookbook for a small outdoor clothing brand.',
      brief: 'A seasonal lookbook for stockists that felt as sturdy as the clothes.',
      did: 'Layout, photo selection, a patterned cover paper and a stitched binding done in the studio.',
      result: 'Stockists received the lookbook with their first order of the season.' },
    { slug: 'clay-works-identity', client: 'Clay Works', title: 'An identity for a ceramics studio', service: 'Identity', year: '2025', photo: 'images/ceramics.jpg', alt: 'A ceramics studio table with white and grey stoneware vases', summary: 'Name, mark and packaging for a stoneware studio.',
      brief: 'A new name and look for a ceramics studio moving from markets to its own shop.',
      did: 'A word mark cut from clay, a grey palette taken from the glazes and printed boxes that protect each piece in the post.',
      result: 'The studio opened its online shop with the new identity and packaging.' },
    { slug: 'north-light-gallery', client: 'North Light Gallery', title: 'Signs for a gallery in an old mill', service: 'Spaces', year: '2025', photo: 'images/painter.jpg', alt: 'A painter at a tall easel working on a canvas in a pale studio', summary: 'Wayfinding and exhibition graphics for a new gallery.',
      brief: 'Signs that could guide visitors through three floors without competing with the art.',
      did: 'One typeface, painted signs on the brick and reusable exhibition labels printed in-house.',
      result: 'The gallery reuses the label system for every new show.' },
  ];

  // Work cards; data-work-list="4" shows the first four, "all" shows the filtered list
  let filter = 'All';
  const card = (w) => \`<article class="work-card"><a href="#/work/\${w.slug}"><div class="frame"><img src="\${w.photo}" alt="\${esc(w.alt)}" width="1280" height="960" loading="lazy" /></div><h3>\${esc(w.title)}</h3><p>\${esc(w.client)}, \${esc(w.service.toLowerCase())}</p></a></article>\`;
  function renderWork() {
    for (const list of document.querySelectorAll('[data-work-list]')) {
      const items = list.dataset.workList === 'all' ? WORK.filter((w) => filter === 'All' || w.service === filter) : WORK.slice(0, Number(list.dataset.workList));
      list.innerHTML = items.map(card).join('');
    }
  }
  const tags = document.querySelector('.tags');
  tags.innerHTML = ['All', ...new Set(WORK.map((w) => w.service))].map((t) => \`<button type="button" aria-pressed="\${t === filter}" data-tag="\${t}">\${t}</button>\`).join('');
  tags.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tag]');
    if (!b) return;
    filter = b.dataset.tag;
    for (const x of tags.children) x.setAttribute('aria-pressed', String(x === b));
    renderWork();
  });

  function renderCase(w) {
    document.querySelector('.case-client').textContent = \`\${w.client}, \${w.year}\`;
    document.querySelector('.case-title').textContent = w.title;
    const photo = document.querySelector('.case-photo');
    photo.src = w.photo;
    photo.alt = w.alt;
    document.querySelector('.case-facts').innerHTML = \`<div><dt>Client</dt><dd>\${esc(w.client)}</dd></div><div><dt>Service</dt><dd>\${esc(w.service)}</dd></div><div><dt>Year</dt><dd>\${esc(w.year)}</dd></div>\`;
    document.querySelector('.case-text').innerHTML = \`<h2>The brief</h2><p>\${esc(w.brief)}</p><h2>What we did</h2><p>\${esc(w.did)}</p><h2>What happened</h2><p>\${esc(w.result)}</p>\`;
    const next = WORK[(WORK.indexOf(w) + 1) % WORK.length];
    document.querySelector('.case-next').innerHTML = \`<a href="#/work/\${next.slug}"><small>Next project</small><strong>\${esc(next.title)}</strong></a>\`;
    document.title = \`\${w.title} | Common Press\`;
  }

  // Routes
  const nav = document.getElementById('nav-links');
  const menu = document.querySelector('.menu');
  function show(view) {
    for (const v of document.querySelectorAll('.view')) v.hidden = v.dataset.view !== view;
  }
  function route() {
    const [, page = '', slug = ''] = (location.hash || '#/').split('/');
    document.title = 'Common Press';
    nav.removeAttribute('data-open');
    menu.setAttribute('aria-expanded', 'false');
    if (page === 'work' && slug && WORK.some((w) => w.slug === slug)) { renderCase(WORK.find((w) => w.slug === slug)); show('case'); scrollTo(0, 0); }
    else if (page === 'work') { show('work'); scrollTo(0, 0); }
    else if (page === 'studio' || page === 'contact') { show(page); scrollTo(0, 0); }
    else {
      show('home');
      if (page === 'services') document.getElementById('services').scrollIntoView();
      else scrollTo(0, 0);
    }
    for (const a of nav.querySelectorAll('a')) {
      if (a.getAttribute('href') === \`#/\${page}\`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
  });
  addEventListener('hashchange', route);

  // Inquiry form: checks the required fields, then sends (see README to connect it)
  async function sendInquiry(data) {
    // Replace with your form endpoint, e.g. fetch('https://formspree.io/f/<id>', { method: 'POST', body: data })
    await new Promise((resolve) => setTimeout(resolve, 600));
    return data;
  }
  const form = document.querySelector('.inquiry');
  const status = form.querySelector('.form-status');
  const rules = [
    ['f-name', (v) => (v ? '' : 'Tell us your name.')],
    ['f-email', (v) => (!v ? 'We need an email to reply to.' : /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v) ? '' : 'That email address does not look right.')],
    ['f-brief', (v) => (v.length >= 20 ? '' : 'A sentence or two about the project helps us reply properly.')],
  ];
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let first = null;
    for (const [id, check] of rules) {
      const input = document.getElementById(id);
      const problem = check(input.value.trim());
      input.setAttribute('aria-invalid', String(Boolean(problem)));
      document.getElementById(\`\${id}-msg\`).textContent = problem;
      if (problem && !first) first = input;
    }
    if (first) { first.focus(); status.textContent = ''; return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = 'Sending...';
    try {
      await sendInquiry(new FormData(form));
      form.reset();
      status.textContent = 'Thanks. We will reply within two working days.';
    } catch {
      status.textContent = 'That did not send. Please try again, or email us.';
    } finally {
      button.disabled = false;
    }
  });

  renderWork();
  route();
})();`,
      "README.md": `# Agency Website

A site for a design studio or agency: a full-photo hero, services, selected work, a process section, case-study pages, a studio page and an inquiry form with service and budget choices. Plain HTML, CSS and JavaScript.

## Run it

Open \`index.html\`. Pages are switched by the URL hash, so it runs on any static host: \`#/\`, \`#/work\`, \`#/work/<slug>\`, \`#/studio\`, \`#/contact\`.

## Make it yours

- **Case studies:** the \`WORK\` list at the top of \`app.js\`. Each has a \`slug\` (its address), \`client\`, \`title\`, \`service\`, \`year\`, a \`photo\` and \`alt\`, and three short texts: \`brief\`, \`did\` and \`result\`. Only claim results your client agrees to.
- **Services and process:** written in \`index.html\`. The work filter builds itself from each project's \`service\`.
- **Inquiry form:** \`sendInquiry\` in \`app.js\` only waits. Point it at your form service (Formspree, Basin, your own endpoint). The budget ranges are radio buttons in \`index.html\`.
- **Look:** tokens at the top of \`styles.css\`. Archivo Narrow sets the headings; change \`--pz-display\` to swap it.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/hero.jpg\` | Home page hero, full screen behind the headline | Landscape, at least 1920 x 1280; keep the subject away from the bottom-left text |
| \`images/print.jpg\` | Case study: "Posters printed one colour at a time" | Landscape 4:3, at least 1600 x 1200 |
| \`images/booklet.jpg\` | Case study: "A lookbook you can hold" | Landscape 4:3, at least 1600 x 1200 |
| \`images/ceramics.jpg\` | Case study: "An identity for a ceramics studio" | Landscape 4:3, at least 1600 x 1200 |
| \`images/painter.jpg\` | Case study: "Signs for a gallery in an old mill" | Landscape 4:3, at least 1600 x 1200 |
| \`images/gallery.jpg\` | Studio page | Landscape 4:3, at least 1600 x 1200 |

**To swap a photo:** save yours over the old file with the same name (for example \`images/hero.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/hero.jpg\`: a silkscreen frame lifted from a fresh red print on a hinged press in a busy studio. By Manolis Angelakis, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:OSCAL_2017_silkscreen_printed_materials_29.jpg
- \`images/print.jpg\`: hands pulling a wooden squeegee across a red-inked silkscreen frame. By Ahmad Ali Karim, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Screen_printing_demonstration_at_TEDxUTM.jpg
- \`images/booklet.jpg\`: an open handmade booklet with a mountain photo spread lying on patterned papers. By Fhwatson, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Everyday_joy_zine_making.jpg
- \`images/ceramics.jpg\`: ceramics studio table with white and grey stoneware vases. By Mutney, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Ceramics_studio,_Epworth_Studios,_Liskeard,_Cornwall_-_September_2026_(2).jpg
- \`images/painter.jpg\`: painter at a tall easel working on a canvas in a pale studio, black and white. By Comoore, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Chris_OMoore_painting_at_easel_2023.jpg
- \`images/gallery.jpg\`: gallery with brick walls, hanging glass lamps and rocking chairs on a rug. By Wilfredor, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Pinacoteca_de_S%C3%A3o_Paulo_6.jpg
`,
    },
    assets: ["images/hero.jpg", "images/print.jpg", "images/booklet.jpg", "images/ceramics.jpg", "images/painter.jpg", "images/gallery.jpg"],
  },
  {
    id: "project-management-dashboard",
    title: "Project Management Dashboard",
    label: "Project Board - Prizm",
    category: 'template',
    description: "Task and project management interface with Kanban boards, timelines, project details, and team activity.",
    tagline: "Kanban boards with drag and drop, a timeline, project details and activity.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 3000,
    priceDisplay: '$30',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["kanban", "projects", "timeline", "drag-and-drop"],
    previewColors: ["#16191F", "#F5F6F7", "#B0420F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Website relaunch | Leeway</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#board">Skip to the board</a>
<header class="top">
  <p class="brand">Leeway</p>
  <h1 class="project-name">Website relaunch</h1>
  <div class="views seg" role="group" aria-label="View">
    <button type="button" aria-pressed="true" data-view-btn="board">Board</button>
    <button type="button" aria-pressed="false" data-view-btn="timeline">Timeline</button>
  </div>
  <div class="top-actions">
    <label class="find">
      <span class="pz-visually-hidden">Filter tasks</span>
      <input type="search" placeholder="Filter tasks" autocomplete="off" />
    </label>
    <button class="btn btn-primary" type="button" data-new>New task</button>
  </div>
</header>

<div class="layout">
  <main>
    <!-- The countdown: days to launch, and whether the open work fits before it -->
    <section class="countdown" aria-label="Launch">
      <p class="days"><span class="days-n"></span> <span class="days-label"></span></p>
      <p class="leeway" aria-live="polite"></p>
    </section>
    <section id="board" class="board" data-view="board" aria-label="Board">
      <p class="hint" id="drag-hint">Drag a card to move it. With a keyboard, focus a card, press Space to pick it up, use the arrow keys, then Space again to drop it.</p>
      <p class="no-match" hidden></p>
      <div class="columns"></div>
    </section>
    <section class="timeline" data-view="timeline" aria-label="Timeline" hidden>
      <div class="tl-scroll"><div class="tl"></div></div>
    </section>
  </main>
  <aside class="side" aria-labelledby="activity-title">
    <h2 id="activity-title">Activity</h2>
    <ol class="activity" role="list"></ol>
    <h2>Done by area</h2>
    <div class="progress-list"></div>
  </aside>
</div>

<p class="pz-visually-hidden" aria-live="assertive" id="announce"></p>

<!-- Task details -->
<dialog class="dialog" aria-labelledby="task-title">
  <form method="dialog" class="task-form" novalidate>
    <div class="field">
      <label for="task-title">Task</label>
      <input id="task-title" name="title" required maxlength="120" aria-describedby="task-title-msg" />
      <p class="msg" id="task-title-msg"></p>
    </div>
    <fieldset class="field">
      <legend>Status</legend>
      <div class="seg" data-seg="status"></div>
    </fieldset>
    <fieldset class="field">
      <legend>Owner</legend>
      <div class="seg" data-seg="owner"></div>
    </fieldset>
    <div class="row">
      <div class="field">
        <label for="task-start">Start</label>
        <input id="task-start" name="start" type="date" />
      </div>
      <div class="field">
        <label for="task-due">Due</label>
        <input id="task-due" name="due" type="date" aria-describedby="task-due-msg" />
        <p class="msg" id="task-due-msg"></p>
      </div>
    </div>
    <div class="field">
      <label for="task-notes">Notes</label>
      <textarea id="task-notes" name="notes" rows="3"></textarea>
    </div>
    <div class="dialog-actions">
      <button class="btn btn-quiet" type="button" data-delete>Delete task</button>
      <span class="spacer"></span>
      <button class="btn" type="button" data-cancel>Cancel</button>
      <button class="btn btn-primary" type="submit" value="save">Save task</button>
    </div>
  </form>
</dialog>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Leeway. Concept: will we make the date? The header counts the days to launch and says how much room the open work
   leaves. Cards are graphite on paper, and the only colour on the board is time: a due date warms from grey to amber
   to rust as it gets close, and turns red once it has passed. Change the tokens to rebrand. */
:root {
  --pz-bg: #f5f6f7;
  --pz-surface: #fdfdfe;
  --pz-column: #eceef0;
  --pz-raised: #e4e7ea;
  --pz-border: rgb(22 25 31 / 0.1);
  --pz-field: #8e939a;
  --pz-text: #16191f;
  --pz-secondary: #4c525a;
  --pz-muted: #626870;
  --pz-accent: #16191f;
  --pz-on-accent: #ffffff;
  --pz-focus: #16191f;
  /* Time: how close a due date is */
  --pz-soon: #8a5600;
  --pz-near: #b0420f;
  --pz-late: #a3302b;
  --pz-success: #2c6e45;
  --pz-danger: #a3302b;
  --pz-warning: #8a5600;
  --pz-info: #3b5f8a;
  --pz-radius: 6px;
  --pz-radius-card: 8px;
  --pz-shadow: 0 0 0 1px rgb(22 25 31 / 0.06), 0 2px 4px rgb(22 25 31 / 0.06), 0 12px 28px -6px rgb(22 25 31 / 0.16);
  --pz-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pz-font: "Hanken Grotesk", system-ui, sans-serif;
  --pz-scrim: rgb(22 25 31 / 0.4);
  color-scheme: light;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 400 14px/1.5 var(--pz-font); -webkit-font-smoothing: antialiased; }
h1, h2, h3, p { margin: 0; }
h1, h2, h3 { font-weight: 600; line-height: 1.25; overflow-wrap: break-word; min-width: 0; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 30; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-surface); }
.skip:focus { top: 12px; }

/* Header */
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; padding: 12px clamp(16px, 3vw, 32px); background: var(--pz-surface); border-bottom: 1px solid var(--pz-border); }
.brand { color: var(--pz-muted); font-weight: 500; }
.project-name { font-size: 16px; }
.top-actions { display: flex; gap: 8px; margin-left: auto; }
.find input { width: 200px; min-height: 36px; padding: 0 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); }
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 16px; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); font-weight: 500; cursor: pointer; transition: transform 150ms var(--pz-ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
.btn-primary { border-color: transparent; background: var(--pz-accent); color: var(--pz-on-accent); }
.btn-quiet { border-color: transparent; background: transparent; color: var(--pz-danger); }
.seg { display: inline-flex; width: fit-content; gap: 2px; padding: 2px; border-radius: calc(var(--pz-radius) + 2px); background: var(--pz-column); }
.seg button { min-height: 32px; padding: 0 14px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-secondary); font-weight: 500; cursor: pointer; }
.seg [aria-pressed="true"], .seg [aria-checked="true"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: 0 0 0 1px var(--pz-border), 0 1px 2px rgb(22 25 31 / 0.08); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--pz-column); }
  .btn-primary:hover { background: color-mix(in oklch, var(--pz-accent) 84%, var(--pz-surface)); }
  .btn-quiet:hover { background: color-mix(in oklch, var(--pz-danger) 8%, transparent); }
  .seg button:hover { color: var(--pz-text); }
  .card:hover { box-shadow: 0 0 0 1px var(--pz-border), 0 2px 6px rgb(22 25 31 / 0.08); }
}

.layout { display: grid; grid-template-columns: minmax(0, 1fr) 280px; min-height: calc(100vh - 61px); }
main { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 20px; padding: 28px clamp(16px, 3vw, 32px) 48px; }

/* Countdown: the one big number on the page */
.countdown { display: grid; gap: 8px; }
.days { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
.days-n { font-size: 48px; font-weight: 600; line-height: 1; letter-spacing: -0.022em; font-variant-numeric: tabular-nums; }
.days-label { color: var(--pz-secondary); font-size: 16px; }
.leeway { color: var(--pz-secondary); font-size: 16px; }
.leeway strong { color: var(--pz-text); font-weight: 500; }
.leeway.short strong { color: var(--pz-late); }
.hint { color: var(--pz-muted); }
.no-match { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
.no-match[hidden] { display: none; }

/* Board */
.columns { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(220px, 1fr); gap: 12px; overflow-x: auto; padding-bottom: 8px; margin-top: 12px; }
.column { display: flex; flex-direction: column; min-height: 320px; padding: 8px; border-radius: var(--pz-radius-card); background: var(--pz-column); }
.column-head { display: flex; justify-content: space-between; align-items: baseline; padding: 6px 6px 12px; }
.column-head h2 { font-size: 14px; }
.column-head span { color: var(--pz-muted); font-variant-numeric: tabular-nums; }
.cards { display: grid; align-content: start; gap: 8px; flex: 1; min-height: 40px; margin: 0; padding: 0; list-style: none; }
.column[data-over] { box-shadow: inset 0 0 0 2px var(--pz-text); }
.column-empty { padding: 12px 6px; color: var(--pz-muted); }
.column-empty .btn { margin-top: 8px; }
.card { position: relative; display: grid; gap: 4px; padding: 12px; border-radius: var(--pz-radius); background: var(--pz-surface); box-shadow: 0 0 0 1px var(--pz-border); cursor: grab; touch-action: none; user-select: none; transition: box-shadow 150ms ease; }
.card[aria-grabbed="true"] { box-shadow: 0 0 0 2px var(--pz-text); }
.card.dragging { position: fixed; z-index: 50; pointer-events: none; cursor: grabbing; box-shadow: var(--pz-shadow); }
.placeholder { border-radius: var(--pz-radius); background: var(--pz-raised); }
.card-area { color: var(--pz-muted); font-size: 13px; }
.card h3 { font-size: 14px; font-weight: 500; line-height: 1.35; }
.card-foot { display: flex; justify-content: space-between; gap: 8px; margin-top: 6px; font-size: 13px; color: var(--pz-muted); }
.due { font-weight: 500; }
.due-soon { color: var(--pz-soon); }
.due-near { color: var(--pz-near); }
.due-late { color: var(--pz-late); }
.due-done, .due-far { color: var(--pz-muted); font-weight: 400; }

/* Timeline: one row per task, bars by date, with today and launch drawn across every row */
.tl-scroll { overflow-x: auto; border-radius: var(--pz-radius-card); background: var(--pz-surface); box-shadow: 0 0 0 1px var(--pz-border); }
.tl { --day: 24px; --name: 220px; position: relative; min-width: max-content; }
.tl-head, .tl-row { display: grid; grid-template-columns: var(--name) auto; }
.tl-head { position: sticky; top: 0; z-index: 2; background: var(--pz-surface); border-bottom: 1px solid var(--pz-border); }
.tl-days { display: grid; grid-auto-flow: column; grid-auto-columns: var(--day); color: var(--pz-muted); font-size: 13px; text-align: center; font-variant-numeric: tabular-nums; }
.tl-days span { padding: 28px 0 8px; }
.tl-name { position: sticky; left: 0; z-index: 1; padding: 10px 14px; overflow: hidden; background: var(--pz-surface); border-right: 1px solid var(--pz-border); text-overflow: ellipsis; white-space: nowrap; }
.tl-head .tl-name { padding-top: 28px; color: var(--pz-muted); }
.tl-row { border-bottom: 1px solid var(--pz-border); }
.tl-row:last-child { border-bottom: 0; }
.tl-track { position: relative; }
.tl-bar { position: absolute; top: 9px; height: 24px; padding: 0 8px; overflow: hidden; border: 0; border-radius: 4px; background: var(--pz-text); color: var(--pz-surface); font-size: 13px; text-align: left; white-space: nowrap; cursor: pointer; }
.tl-bar.done { background: var(--pz-raised); color: var(--pz-secondary); }
.tl-bar.late { background: var(--pz-late); }
.tl-line { position: absolute; top: 0; bottom: 0; z-index: 3; width: 0; border-left: 1px solid var(--pz-text); pointer-events: none; }
.tl-line span { position: absolute; top: 6px; left: 4px; color: var(--pz-text); font-size: 13px; font-weight: 500; white-space: nowrap; }
.tl-line.today { border-left-style: dashed; border-color: var(--pz-near); }
.tl-line.today span { color: var(--pz-near); }

/* Side panel */
.side { display: grid; align-content: start; gap: 12px; padding: 28px 20px; border-left: 1px solid var(--pz-border); background: var(--pz-surface); }
.side h2 { font-size: 14px; }
.side h2 + * { margin-bottom: 28px; }
.activity { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
.activity time { display: block; color: var(--pz-muted); font-size: 13px; }
.progress-list { display: grid; gap: 12px; }
.bar-row { display: grid; gap: 6px; }
.bar-row div { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; }
.bar-row div span:last-child { color: var(--pz-muted); }
.meter { height: 6px; overflow: hidden; border-radius: 2px; background: var(--pz-column); }
.meter span { display: block; height: 100%; background: var(--pz-text); transform-origin: left; transition: transform 300ms var(--pz-ease); }

/* Task dialog */
.dialog { width: min(560px, 94vw); padding: 0; border: 0; border-radius: 10px; background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-shadow); }
.dialog::backdrop { background: var(--pz-scrim); }
.task-form { display: grid; gap: 16px; padding: 24px; }
.row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
.field { display: grid; gap: 6px; min-width: 0; margin: 0; padding: 0; border: 0; }
.field label, .field legend { font-weight: 500; }
.field legend { margin-bottom: 6px; padding: 0; }
.field input, .field textarea { min-height: 40px; padding: 8px 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); font: inherit; }
.field [aria-invalid="true"] { border-color: var(--pz-danger); }
.dialog .seg { flex-wrap: wrap; }
.msg { color: var(--pz-danger); }
.msg:empty { display: none; }
.dialog-actions { display: flex; gap: 8px; }
.spacer { flex: 1; }
.tn-region .tn { border-left-width: 1px; }

@media (prefers-reduced-motion: reduce) {
  .btn, .meter span { transition: none; }
}
@media (max-width: 1000px) {
  .layout { grid-template-columns: minmax(0, 1fr); }
  .side { border-left: 0; border-top: 1px solid var(--pz-border); }
}
@media (max-width: 560px) {
  .top-actions { width: 100%; margin-left: 0; }
  .find { flex: 1; }
  .find input { width: 100%; font-size: 16px; }
  .days-n { font-size: 40px; }
  .row { grid-template-columns: minmax(0, 1fr); }
  .field input, .field textarea { font-size: 16px; }
}

/* From the Prizm component "notification-toast-system" */
/* Stack container: fixed to a corner, newest on top */
.tn-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.tn-region {
  position: fixed;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(24rem, calc(100vw - 32px));
  pointer-events: none;
}
.tn-region[data-position^="top"] { top: 16px; }
.tn-region[data-position^="bottom"] { bottom: 16px; flex-direction: column-reverse; }
.tn-region[data-position$="right"] { right: 16px; }
.tn-region[data-position$="left"] { left: 16px; }
.tn-region[data-position$="center"] { left: 50%; translate: -50% 0; }
.tn {
  pointer-events: auto;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 12px 12px 12px 14px;
  background: var(--pz-surface);
  color: var(--pz-text);
  border: 1px solid var(--pz-border);
  border-left: 4px solid var(--tn-tone);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: tn-in 220ms var(--pz-ease);
}
.tn[data-leaving] { animation: tn-out 180ms ease-in forwards; }
.tn-success { --tn-tone: var(--pz-success); }
.tn-info { --tn-tone: var(--pz-info); }
.tn-warning { --tn-tone: var(--pz-warning); }
.tn-error { --tn-tone: var(--pz-danger); }
.tn-icon { width: 20px; height: 20px; color: var(--tn-tone); margin-top: 1px; }
.tn-title { margin: 0; font-weight: 600; }
.tn-message { margin: 2px 0 0; color: var(--pz-muted); font-size: 0.9375rem; overflow-wrap: anywhere; }
.tn-action { margin-top: 8px; }
.tn-close {
  border: 0;
  background: transparent;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--pz-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.tn-close:hover { background: var(--pz-raised); color: var(--pz-text); }
/* Shrinking bar shows time left; it stops while the toast is hovered or focused */
.tn-timer {
  grid-column: 1 / -1;
  height: 2px;
  background: var(--tn-tone);
  transform-origin: left;
  animation: tn-timer linear forwards;
  opacity: 0.6;
}
.tn[data-paused] .tn-timer { animation-play-state: paused; }
@keyframes tn-in { from { opacity: 0; transform: translateY(-8px) scale(0.98); } }
@keyframes tn-out { to { opacity: 0; transform: translateX(24px); } }
@keyframes tn-timer { to { transform: scaleX(0); } }`,
      "app.js": `// From the Prizm component "notification-toast-system" (its demo removed)
// Notification & Toast System - Prizm
// PrizmToast.show({ type, title, message, duration, action }) returns an id; dismiss(id) and clear() remove toasts.
(function () {
  const ICONS = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    warning: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  };
  const options = { position: 'top-right', max: 4, duration: 5000 };
  const toasts = new Map();
  let polite;
  let assertive;
  let region;
  let seq = 0;

  // Two live regions: errors and warnings interrupt, the rest wait their turn
  function ensureRegions() {
    if (region?.isConnected) return;
    region = document.createElement('section');
    region.className = 'tn-region';
    region.setAttribute('aria-label', 'Notifications');
    region.dataset.position = options.position;
    polite = document.createElement('div');
    polite.className = 'pz-visually-hidden';
    polite.setAttribute('role', 'status');
    assertive = document.createElement('div');
    assertive.className = 'pz-visually-hidden';
    assertive.setAttribute('role', 'alert');
    document.body.append(region, polite, assertive);
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function configure(next) {
    Object.assign(options, next);
    if (region) region.dataset.position = options.position;
  }

  function show(input) {
    const t = typeof input === 'string' ? { message: input } : { ...input };
    const type = ICONS[t.type] ? t.type : 'info';
    // Errors stay until dismissed unless a duration is given
    const duration = t.duration ?? (type === 'error' ? 0 : options.duration);
    ensureRegions();
    const id = t.id || \`toast-\${++seq}\`;
    if (toasts.has(id)) dismiss(id, true);
    const el = document.createElement('div');
    el.className = \`tn tn-\${type}\`;
    el.dataset.id = id;
    el.innerHTML = \`
      <svg class="tn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${ICONS[type]}</svg>
      <div>
        \${t.title ? \`<p class="tn-title">\${escapeHtml(t.title)}</p>\` : ''}
        \${t.message ? \`<p class="tn-message">\${escapeHtml(t.message)}</p>\` : ''}
        \${t.action ? \`<button type="button" class="pz-btn pz-btn-small tn-action">\${escapeHtml(t.action.label)}</button>\` : ''}
      </div>
      <button type="button" class="tn-close" aria-label="Dismiss notification">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      \${duration ? \`<div class="tn-timer" style="animation-duration:\${duration}ms"></div>\` : ''}\`;
    const record = { el, remaining: duration, started: 0, timer: 0, onDismiss: t.onDismiss };
    toasts.set(id, record);
    region.prepend(el);
    (type === 'error' || type === 'warning' ? assertive : polite).textContent = [t.title, t.message].filter(Boolean).join('. ');

    el.querySelector('.tn-close').addEventListener('click', () => dismiss(id));
    el.querySelector('.tn-action')?.addEventListener('click', () => {
      t.action.onClick?.();
      dismiss(id);
    });
    // Reading time: the countdown pauses on hover and keyboard focus
    const pause = () => {
      if (!record.timer) return;
      clearTimeout(record.timer);
      record.timer = 0;
      record.remaining -= Date.now() - record.started;
      el.dataset.paused = '';
    };
    const resume = () => {
      if (!duration || record.timer || el.matches(':hover, :focus-within')) return;
      delete el.dataset.paused;
      record.started = Date.now();
      record.timer = setTimeout(() => dismiss(id), Math.max(0, record.remaining));
    };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => setTimeout(resume));
    resume();

    // Over the limit: the oldest one goes
    const ids = [...toasts.keys()];
    if (ids.length > options.max) dismiss(ids[0]);
    return id;
  }

  function dismiss(id, instant) {
    const record = toasts.get(id);
    if (!record) return false;
    toasts.delete(id);
    clearTimeout(record.timer);
    const { el } = record;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce) el.remove();
    else {
      el.dataset.leaving = '';
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400); // in case animations are turned off
    }
    record.onDismiss?.(id);
    return true;
  }

  function clear() {
    for (const id of [...toasts.keys()]) dismiss(id, true);
    region?.querySelectorAll('.tn[data-leaving]').forEach((el) => el.remove()); // ones still animating out
  }

  // Escape closes the newest toast when focus is inside the stack
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && region?.contains(document.activeElement)) {
      const ids = [...toasts.keys()];
      if (ids.length) dismiss(ids[ids.length - 1]);
    }
  });

  window.PrizmToast = {
    show,
    dismiss,
    clear,
    configure,
    success: (title, message, opts) => show({ ...opts, type: 'success', title, message }),
    info: (title, message, opts) => show({ ...opts, type: 'info', title, message }),
    warning: (title, message, opts) => show({ ...opts, type: 'warning', title, message }),
    error: (title, message, opts) => show({ ...opts, type: 'error', title, message }),
    get active() { return [...toasts.keys()]; },
  };
})();

// Leeway. Concept: will we make the date? A board and a timeline of the same tasks, counted against a launch date.
// Pointer and keyboard drag, a task dialog, activity and progress by area. Saved in the browser.
(function () {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATUSES = [['todo', 'To do'], ['doing', 'In progress'], ['review', 'In review'], ['done', 'Done']];
  const PEOPLE = [['NH', 'Noor Haddad'], ['JL', 'Jonas Lind'], ['PS', 'Priya Shah'], ['TW', 'Tomás Weber']];
  const label = (id) => STATUSES.find((s) => s[0] === id)[1];
  const first = (id) => (PEOPLE.find((p) => p[0] === id)?.[1] || id).split(' ')[0];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const iso = (d) => d.toISOString().slice(0, 10);
  const noon = (s) => new Date(\`\${s}T12:00:00\`);
  const addDays = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((noon(b) - noon(a)) / 86400000);
  const today = addDays(0);
  const fmtShort = (d) => noon(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const fmtLong = (d) => noon(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  // Sample tasks, dated around today so the countdown and timeline always have something to show.
  // The launch date is days from today too; set LAUNCH to a fixed date ('2027-03-01') for a real project.
  const LAUNCH = addDays(18);
  const SAMPLE = [
    ['Audit the current pages', 'design', 'done', 'PS', -12, -8],
    ['Write the new sitemap', 'content', 'done', 'NH', -9, -6],
    ['Homepage wireframes', 'design', 'review', 'PS', -6, -1],
    ['Pick the type and colours', 'design', 'doing', 'TW', -3, 1],
    ['Set up the CMS', 'build', 'doing', 'JL', -2, 4],
    ['Rewrite product pages', 'content', 'todo', 'NH', 1, 8],
    ['Build page templates', 'build', 'todo', 'JL', 3, 12],
    ['Redirects from old URLs', 'build', 'todo', 'JL', 9, 13],
    ['Launch checklist', 'launch', 'todo', 'TW', 11, 15],
  ];
  let state = { tasks: SAMPLE.map(([title, tag, status, owner, s, d], i) => ({ id: i + 1, title, tag, status, owner, start: addDays(s), due: addDays(d), notes: '' })), activity: [] };
  try {
    const saved = JSON.parse(localStorage.getItem('pz-project-board') || 'null');
    if (saved && Array.isArray(saved.tasks)) state = { activity: [], ...saved };
  } catch {}
  const save = () => { try { localStorage.setItem('pz-project-board', JSON.stringify(state)); } catch {} };
  function logActivity(text) {
    state.activity.unshift({ text, at: Date.now() });
    state.activity = state.activity.slice(0, 20);
  }
  const announce = (text) => { document.getElementById('announce').textContent = text; };

  // How close a due date is, in words, and the tone that colours it
  function due(t) {
    if (!t.due) return { text: 'No date', tone: 'far' };
    if (t.status === 'done') return { text: fmtShort(t.due), tone: 'done' };
    const n = daysBetween(today, t.due);
    if (n < 0) return { text: \`\${-n} \${n === -1 ? 'day' : 'days'} late\`, tone: 'late' };
    if (n === 0) return { text: 'Due today', tone: 'near' };
    if (n === 1) return { text: 'Due tomorrow', tone: 'near' };
    if (n <= 6) return { text: \`Due \${noon(t.due).toLocaleDateString(undefined, { weekday: 'long' })}\`, tone: n <= 2 ? 'near' : 'soon' };
    return { text: \`Due \${fmtShort(t.due)}\`, tone: 'far' };
  }

  // The countdown: days to launch, and how much room the last open task leaves before it
  function renderCountdown() {
    const left = daysBetween(today, LAUNCH);
    const open = state.tasks.filter((t) => t.status !== 'done');
    const after = open.filter((t) => t.due && t.due > LAUNCH);
    const lastDue = open.reduce((a, t) => (t.due && t.due > a ? t.due : a), '');
    document.querySelector('.days-n').textContent = String(Math.abs(left));
    document.querySelector('.days-label').textContent = left > 0 ? \`\${left === 1 ? 'day' : 'days'} to launch, \${fmtLong(LAUNCH)}\` : left === 0 ? 'days to go. Launch is today.' : \`\${left === -1 ? 'day' : 'days'} since launch\`;
    const el = document.querySelector('.leeway');
    el.classList.toggle('short', after.length > 0);
    if (!open.length) el.innerHTML = '<strong>Every task is done.</strong>';
    else if (after.length) el.innerHTML = \`<strong>\${after.length === 1 ? \`“\${esc(after[0].title)}” is\` : \`\${after.length} tasks are\`} due after launch.</strong> Move the date or the work.\`;
    else if (!lastDue) el.innerHTML = \`\${open.length} open, none with a due date yet.\`;
    else {
      const room = daysBetween(lastDue, LAUNCH);
      el.innerHTML = \`\${open.length} \${open.length === 1 ? 'task' : 'tasks'} open. The last is due <strong>\${room === 0 ? 'on launch day' : \`\${room} \${room === 1 ? 'day' : 'days'} before launch\`}</strong>.\`;
    }
  }

  // Board
  let filter = '';
  const columnsEl = document.querySelector('.columns');
  const matches = (t) => !filter || t.title.toLowerCase().includes(filter);
  function cardHtml(t) {
    const d = due(t);
    return \`<li class="card" tabindex="0" data-id="\${t.id}" aria-describedby="drag-hint" aria-label="\${esc(t.title)}, \${label(t.status)}, \${d.text}">
      <p class="card-area">\${esc(cap(t.tag))}</p>
      <h3>\${esc(t.title)}</h3>
      <p class="card-foot"><span class="due due-\${d.tone}">\${d.text}</span><span>\${esc(first(t.owner))}</span></p>
    </li>\`;
  }
  function renderBoard() {
    const shown = state.tasks.filter(matches);
    const none = document.querySelector('.no-match');
    none.hidden = !filter || shown.length > 0;
    if (!none.hidden) none.innerHTML = \`No task matches “\${esc(filter)}”. <button class="btn" type="button" data-clear>Clear filter</button>\`;
    columnsEl.innerHTML = STATUSES.map(([id, name]) => {
      const list = shown.filter((t) => t.status === id);
      const empty = !list.length && !filter && id === 'todo' ? '<div class="column-empty">Nothing waiting.<br><button class="btn" type="button" data-new>Add a task</button></div>' : '';
      return \`<section class="column" data-status="\${id}" aria-labelledby="col-\${id}"><div class="column-head"><h2 id="col-\${id}">\${name}</h2><span>\${list.length}</span></div><ul class="cards" role="list">\${list.map(cardHtml).join('')}</ul>\${empty}</section>\`;
    }).join('');
  }
  document.querySelector('.board').addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) { const box = document.querySelector('.find input'); box.value = ''; filter = ''; renderAll(); box.focus(); }
  });
  // Moves a task to a status and position, then saves and redraws everything
  function moveTask(id, status, index) {
    const task = state.tasks.find((t) => t.id === id);
    const from = task.status;
    state.tasks = state.tasks.filter((t) => t !== task);
    task.status = status;
    const inStatus = state.tasks.filter((t) => t.status === status);
    const before = inStatus[index];
    state.tasks.splice(before ? state.tasks.indexOf(before) : state.tasks.length, 0, task);
    if (from !== status) logActivity(\`\${first(task.owner)} moved “\${task.title}” to \${label(status)}\`);
    save();
    renderAll();
  }

  // Pointer drag: works with mouse, pen and touch
  let drag = null;
  columnsEl.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.card');
    if (!card || e.button !== 0) return;
    drag = { card, id: Number(card.dataset.id), x: e.clientX, y: e.clientY, started: false };
    card.setPointerCapture(e.pointerId);
  });
  columnsEl.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      const r = drag.card.getBoundingClientRect();
      drag.started = true;
      drag.dx = drag.x - r.left;
      drag.dy = drag.y - r.top;
      drag.ph = document.createElement('li');
      drag.ph.className = 'placeholder';
      drag.ph.style.height = \`\${r.height}px\`;
      drag.card.after(drag.ph);
      drag.card.style.width = \`\${r.width}px\`;
      drag.card.classList.add('dragging');
    }
    drag.card.style.transform = \`translate(\${e.clientX - drag.dx}px, \${e.clientY - drag.dy}px)\`;
    drag.card.style.left = '0';
    drag.card.style.top = '0';
    const col = document.elementFromPoint(e.clientX, e.clientY)?.closest('.column');
    for (const c of columnsEl.querySelectorAll('.column')) c.toggleAttribute('data-over', c === col);
    if (!col) return;
    const list = col.querySelector('.cards');
    const after = [...list.querySelectorAll('.card:not(.dragging)')].find((c) => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    list.insertBefore(drag.ph, after || null);
  });
  function endDrag(e, cancelled) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.started) {
      if (!cancelled) openTask(state.tasks.find((t) => t.id === d.id));
      return;
    }
    const list = d.ph.parentElement;
    const status = list.closest('.column').dataset.status;
    const index = [...list.children].filter((c) => c !== d.card).indexOf(d.ph);
    if (cancelled) renderAll(); else moveTask(d.id, status, index);
    columnsEl.querySelector(\`[data-id="\${d.id}"]\`)?.focus();
  }
  columnsEl.addEventListener('pointerup', (e) => endDrag(e, false));
  columnsEl.addEventListener('pointercancel', (e) => endDrag(e, true));

  // Keyboard drag: Space picks up and drops, arrows move, Escape puts it back. Enter opens the task.
  let held = null;
  columnsEl.addEventListener('keydown', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const id = Number(card.dataset.id);
    const task = state.tasks.find((t) => t.id === id);
    if (e.key === 'Enter' && !held) { openTask(task); return; }
    if (e.key === ' ') {
      e.preventDefault();
      if (held === null) {
        held = { id, status: task.status, index: state.tasks.filter((t) => t.status === task.status).indexOf(task) };
        card.setAttribute('aria-grabbed', 'true');
        announce(\`Picked up \${task.title}. Use the arrow keys to move it, Space to drop, Escape to cancel.\`);
      } else {
        held = null;
        card.setAttribute('aria-grabbed', 'false');
        announce(\`Dropped \${task.title} in \${label(task.status)}.\`);
      }
      return;
    }
    if (e.key === 'Escape' && held) {
      const back = held;
      held = null;
      moveTask(back.id, back.status, back.index);
      columnsEl.querySelector(\`[data-id="\${back.id}"]\`)?.focus();
      announce(\`Move cancelled. \${task.title} is back in \${label(back.status)}.\`);
      return;
    }
    if (!held || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const col = STATUSES.findIndex((s) => s[0] === task.status);
    const siblings = state.tasks.filter((t) => t.status === task.status);
    let status = task.status;
    let index = siblings.indexOf(task);
    if (e.key === 'ArrowLeft' && col > 0) { status = STATUSES[col - 1][0]; index = 0; }
    if (e.key === 'ArrowRight' && col < STATUSES.length - 1) { status = STATUSES[col + 1][0]; index = 0; }
    if (e.key === 'ArrowUp') index = Math.max(0, index - 1);
    if (e.key === 'ArrowDown') index = Math.min(siblings.length - 1, index + 1);
    moveTask(id, status, index);
    const moved = columnsEl.querySelector(\`[data-id="\${id}"]\`);
    moved.setAttribute('aria-grabbed', 'true');
    moved.focus();
    announce(\`\${task.title}, \${label(status)}, position \${index + 1}.\`);
  });

  // Timeline: a day grid from the earliest start to the launch, with today and launch drawn across it
  function renderTimeline() {
    const dated = state.tasks.filter((t) => t.start && t.due && matches(t));
    const tl = document.querySelector('.tl');
    if (!dated.length) {
      tl.innerHTML = \`<p class="column-empty">\${filter ? 'No dated task matches the filter.' : 'No task has dates yet.'}</p>\`;
      return;
    }
    const firstDay = noon(dated.reduce((a, t) => (t.start < a ? t.start : a), today));
    firstDay.setDate(firstDay.getDate() - 1);
    const lastDay = [LAUNCH, ...dated.map((t) => t.due)].reduce((a, b) => (b > a ? b : a));
    const days = daysBetween(iso(firstDay), lastDay) + 2;
    const dayList = Array.from({ length: days }, (_, i) => { const d = new Date(firstDay); d.setDate(d.getDate() + i); return iso(d); });
    const col = (date) => daysBetween(iso(firstDay), date);
    const line = (date, cls, text) => \`<div class="tl-line \${cls}" style="left:calc(var(--name) + var(--day) * \${col(date)} + var(--day) / 2)"><span>\${text}</span></div>\`;
    tl.innerHTML = \`<div class="tl-head"><div class="tl-name">Task</div><div class="tl-days">\${dayList.map((d) => \`<span>\${Number(d.slice(8))}</span>\`).join('')}</div></div>\`
      + dated.map((t) => {
        const late = t.status !== 'done' && t.due < today;
        return \`<div class="tl-row"><div class="tl-name" title="\${esc(t.title)}">\${esc(t.title)}</div><div class="tl-track" style="width:calc(var(--day) * \${days})"><button type="button" class="tl-bar \${t.status === 'done' ? 'done' : late ? 'late' : ''}" data-open="\${t.id}" aria-label="\${esc(t.title)}, \${esc(first(t.owner))}, \${fmtShort(t.start)} to \${fmtShort(t.due)}" style="left:calc(var(--day) * \${col(t.start)});width:calc(var(--day) * \${col(t.due) - col(t.start) + 1})">\${esc(first(t.owner))}</button></div></div>\`;
      }).join('')
      + line(today, 'today', 'Today') + line(LAUNCH, 'launch', 'Launch');
  }
  document.querySelector('.tl').addEventListener('click', (e) => {
    const bar = e.target.closest('[data-open]');
    if (bar) openTask(state.tasks.find((t) => t.id === Number(bar.dataset.open)));
  });

  // Side panel: recent activity and how much of each area is done
  function renderSide() {
    const ago = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'Just now' : m < 60 ? \`\${m} min ago\` : m < 1440 ? \`\${Math.round(m / 60)} h ago\` : \`\${Math.round(m / 1440)} d ago\`; };
    document.querySelector('.activity').innerHTML = state.activity.length
      ? state.activity.slice(0, 8).map((a) => \`<li>\${esc(a.text)}<time>\${ago(a.at)}</time></li>\`).join('')
      : '<li>Moves, edits and new tasks show up here.</li>';
    const tags = [...new Set(state.tasks.map((t) => t.tag))];
    document.querySelector('.progress-list').innerHTML = tags.map((tag) => {
      const all = state.tasks.filter((t) => t.tag === tag);
      const done = all.filter((t) => t.status === 'done').length;
      return \`<div class="bar-row"><div><span>\${esc(cap(tag))}</span><span>\${done} of \${all.length}</span></div><div class="meter" role="img" aria-label="\${done} of \${all.length} done"><span style="transform:scaleX(\${all.length ? done / all.length : 0})"></span></div></div>\`;
    }).join('');
  }
  function renderAll() {
    renderCountdown();
    renderBoard();
    renderTimeline();
    renderSide();
  }

  // Task dialog: add or edit
  const dialog = document.querySelector('.dialog');
  const form = dialog.querySelector('form');
  let editing = null;
  let choice = {};
  function seg(name, options) {
    const el = dialog.querySelector(\`[data-seg="\${name}"]\`);
    el.setAttribute('role', 'radiogroup');
    el.innerHTML = options.map(([v, text]) => \`<button type="button" role="radio" aria-checked="\${choice[name] === v}" tabindex="\${choice[name] === v ? 0 : -1}" data-v="\${v}">\${esc(text)}</button>\`).join('');
  }
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('[role="radio"]');
    if (!b) return;
    const group = b.parentElement;
    choice[group.dataset.seg] = b.dataset.v;
    for (const x of group.children) { x.setAttribute('aria-checked', String(x === b)); x.tabIndex = x === b ? 0 : -1; }
  });
  dialog.addEventListener('keydown', (e) => {
    const b = e.target.closest('[role="radio"]');
    if (!b || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const all = [...b.parentElement.children];
    const next = all[(all.indexOf(b) + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    next.click();
    next.focus();
  });
  function openTask(task) {
    editing = task || null;
    const t = task || { title: '', status: 'todo', owner: PEOPLE[0][0], start: today, due: addDays(7), notes: '' };
    choice = { status: t.status, owner: t.owner };
    form.title.value = t.title;
    form.start.value = t.start || '';
    form.due.value = t.due || '';
    form.notes.value = t.notes || '';
    seg('status', STATUSES);
    seg('owner', PEOPLE.map(([id, name]) => [id, name.split(' ')[0]]));
    for (const id of ['task-title', 'task-due']) { document.getElementById(id).removeAttribute('aria-invalid'); document.getElementById(\`\${id}-msg\`).textContent = ''; }
    dialog.querySelector('[data-delete]').hidden = !task;
    dialog.querySelector('[type="submit"]').textContent = task ? 'Save task' : 'Add task';
    dialog.showModal();
    form.title.focus();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-new]')) openTask(null); });
  dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
  // Delete straight away, with Undo, instead of asking first
  dialog.querySelector('[data-delete]').addEventListener('click', () => {
    const t = editing;
    const at = state.tasks.indexOf(t);
    state.tasks.splice(at, 1);
    save();
    dialog.close();
    renderAll();
    PrizmToast.info('Task deleted', t.title, {
      duration: 8000,
      action: { label: 'Undo', onClick: () => { state.tasks.splice(at, 0, t); save(); renderAll(); } },
    });
  });
  form.addEventListener('submit', (e) => {
    const title = form.title.value.trim();
    const badTitle = !title;
    const badDates = form.start.value && form.due.value && form.due.value < form.start.value;
    form.title.setAttribute('aria-invalid', String(badTitle));
    form.due.setAttribute('aria-invalid', String(Boolean(badDates)));
    document.getElementById('task-title-msg').textContent = badTitle ? 'Give the task a name.' : '';
    document.getElementById('task-due-msg').textContent = badDates ? 'The due date is before the start.' : '';
    if (badTitle || badDates) { e.preventDefault(); (badTitle ? form.title : form.due).focus(); return; }
    const values = { title, status: choice.status, owner: choice.owner, start: form.start.value, due: form.due.value, notes: form.notes.value.trim() };
    if (editing) {
      const moved = editing.status !== values.status;
      Object.assign(editing, values);
      logActivity(moved ? \`\${first(values.owner)} moved “\${title}” to \${label(values.status)}\` : \`Edited “\${title}”\`);
    } else {
      state.tasks.push({ id: Math.max(0, ...state.tasks.map((t) => t.id)) + 1, tag: 'build', ...values });
      logActivity(\`Added “\${title}”\`);
      PrizmToast.success('Task added', title);
    }
    save();
    renderAll();
  });

  // Views and filter
  for (const b of document.querySelectorAll('[data-view-btn]')) {
    b.addEventListener('click', () => {
      for (const x of document.querySelectorAll('[data-view-btn]')) x.setAttribute('aria-pressed', String(x === b));
      for (const v of document.querySelectorAll('[data-view]')) v.hidden = v.dataset.view !== b.dataset.viewBtn;
    });
  }
  document.querySelector('.find input').addEventListener('input', (e) => {
    filter = e.target.value.trim().toLowerCase();
    renderBoard();
    renderTimeline();
  });

  document.title = 'Website relaunch | Leeway';
  PrizmToast.configure({ position: 'bottom-right' });
  renderAll();
})();`,
      "README.md": `# Leeway, a project board

Will we make the date? Leeway counts the days to launch and says how much room the open work leaves: the last open task is due so many days before launch, or a task is due after it and the date needs to move. Below that is a kanban board and a timeline of the same tasks, with today and launch drawn across it. The only colour on the board is time: a due date turns amber within the week, rust within two days, and red once it has passed. Plain HTML, CSS and JavaScript; changes are saved in the browser, so the board keeps its state between visits.

## Run it

Open \`index.html\`. To start again with the sample tasks, clear the site's storage (or run \`localStorage.removeItem('pz-project-board')\` in the console).

## How dragging works

- **Mouse, pen and touch:** drag a card between columns or up and down. A plain click opens the task.
- **Keyboard:** focus a card, press Space to pick it up, move it with the arrow keys (left and right change column, up and down change position), Space to drop it, Escape to put it back. Enter opens the task. Each move is read out to screen readers.
- **Deleting** happens at once, with Undo in the notification for 8 seconds.

## Make it yours

- **Launch date:** \`LAUNCH\` in \`app.js\`. The sample sets it 18 days from today; give it a fixed date such as \`'2027-03-01'\`.
- **Columns:** \`STATUSES\`, as \`[id, 'Name']\` pairs.
- **People:** \`PEOPLE\`, as \`[id, 'Full name']\`. Cards show the first name.
- **Areas:** each task has a \`tag\` (design, build, content, launch), shown above its title and counted in Done by area.
- **When dates warm:** \`due()\` in \`app.js\` decides the words and the tone; the tones are \`--pz-soon\`, \`--pz-near\` and \`--pz-late\` in \`styles.css\`.
- **Sample tasks:** \`SAMPLE\`; dates are days from today, so the countdown and the timeline always show something.

## Connect your backend

Swap \`save()\` and the initial \`localStorage\` read for your API: load tasks with \`GET /api/tasks\`, and call \`PATCH /api/tasks/<id>\` inside \`moveTask\` and the dialog's save. Keep the redraw after each change.`,
    },
  },
  {
    id: "authentication-user-portal",
    title: "Authentication & User Portal",
    label: "Account Portal - Prizm",
    category: 'template',
    description: "Complete authentication interface with login, registration, password recovery, account settings, and profile management.",
    tagline: "Sign in, sign up, password reset, account settings and a profile editor.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2500,
    priceDisplay: '$25',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["auth", "login", "account", "forms"],
    previewColors: ["#1D3F8A", "#FBFCFD", "#D9534A"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fieldnote</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,600&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

<!-- Signed out: sign in, sign up, reset -->
<div class="auth" data-area="auth">
  <aside class="auth-photo">
    <img src="images/escalators.jpg" alt="" width="1280" height="721" />
    <p class="auth-brand">Fieldnote</p>
  </aside>
  <main id="main" class="auth-main"><div class="page">
    <!-- Sign in -->
    <section class="panel" data-view="sign-in" aria-labelledby="in-title">
      <h1 id="in-title">Sign in</h1>
      <p class="lead">New here? <a href="#/sign-up">Create an account</a></p>
      <form class="form" data-form="sign-in" novalidate>
        <div class="field">
          <label for="in-email">Email</label>
          <input id="in-email" name="email" type="email" autocomplete="username" required />
        </div>
        <div class="field">
          <div class="label-row"><label for="in-password">Password</label><a href="#/reset">Forgot it?</a></div>
          <div class="pw"><input id="in-password" name="password" type="password" autocomplete="current-password" required /><button type="button" class="reveal" aria-pressed="false" aria-controls="in-password">Show</button></div>
        </div>
        <p class="form-msg" role="alert"></p>
        <button class="btn btn-primary" type="submit" data-busy="Signing in…">Sign in</button>
      </form>
      <p class="demo-note">Demo account: <code>demo@fieldnote.example</code> with password <code>correct horse battery</code>.</p>
    </section>

    <!-- Sign up -->
    <section class="panel" data-view="sign-up" aria-labelledby="up-title" hidden>
      <h1 id="up-title">Create your account</h1>
      <p class="lead">Already have one? <a href="#/sign-in">Sign in</a></p>
      <form class="form" data-form="sign-up" novalidate>
        <div class="field">
          <label for="up-name">Name</label>
          <input id="up-name" name="name" autocomplete="name" required aria-describedby="up-name-msg" />
          <p class="msg" id="up-name-msg"></p>
        </div>
        <div class="field">
          <label for="up-email">Email</label>
          <input id="up-email" name="email" type="email" autocomplete="email" required aria-describedby="up-email-msg" />
          <p class="msg" id="up-email-msg"></p>
        </div>
        <div class="field">
          <label for="up-password">Password</label>
          <div class="pw"><input id="up-password" name="password" type="password" autocomplete="new-password" required aria-describedby="up-strength up-password-msg" /><button type="button" class="reveal" aria-pressed="false" aria-controls="up-password">Show</button></div>
          <div class="strength" id="up-strength" aria-live="polite"><span class="meter"><span></span></span><span class="strength-text">At least 10 characters.</span></div>
          <p class="msg" id="up-password-msg"></p>
        </div>
        <label class="check"><input type="checkbox" name="terms" aria-describedby="up-terms-msg" /> I agree to the <a href="#/sign-up">terms</a></label>
        <p class="msg" id="up-terms-msg"></p>
        <button class="btn btn-primary" type="submit" data-busy="Creating your account…">Create account</button>
      </form>
    </section>

    <!-- Reset: email, then code, then new password -->
    <section class="panel" data-view="reset" aria-labelledby="reset-title" hidden>
      <h1 id="reset-title">Reset your password</h1>
      <p class="lead reset-lead">We'll email you a 6-digit code.</p>
      <form class="form" data-form="reset-email" novalidate>
        <div class="field">
          <label for="reset-email">Email</label>
          <input id="reset-email" name="email" type="email" autocomplete="email" required aria-describedby="reset-email-msg" />
          <p class="msg" id="reset-email-msg"></p>
        </div>
        <button class="btn btn-primary" type="submit" data-busy="Sending…">Send code</button>
      </form>
      <form class="form" data-form="reset-code" novalidate hidden>
        <fieldset class="field">
          <legend>Code</legend>
          <div class="code-boxes">
            <input inputmode="numeric" maxlength="1" aria-label="Digit 1" autocomplete="one-time-code" />
            <input inputmode="numeric" maxlength="1" aria-label="Digit 2" />
            <input inputmode="numeric" maxlength="1" aria-label="Digit 3" />
            <input inputmode="numeric" maxlength="1" aria-label="Digit 4" />
            <input inputmode="numeric" maxlength="1" aria-label="Digit 5" />
            <input inputmode="numeric" maxlength="1" aria-label="Digit 6" />
          </div>
        </fieldset>
        <div class="field">
          <label for="reset-new">New password</label>
          <div class="pw"><input id="reset-new" name="password" type="password" autocomplete="new-password" required /><button type="button" class="reveal" aria-pressed="false" aria-controls="reset-new">Show</button></div>
        </div>
        <p class="form-msg" role="alert"></p>
        <button class="btn btn-primary" type="submit">Set new password</button>
      </form>
      <p class="back"><a href="#/sign-in">Back to sign in</a></p>
    </section>
  </div></main>
</div>

<!-- Signed in: account -->
<div class="account" data-area="account" hidden>
  <header class="acct-top">
    <p class="acct-brand">Fieldnote</p>
    <nav aria-label="Account">
      <a href="#/account/profile">Profile</a>
      <a href="#/account/security">Security</a>
    </nav>
    <button class="btn" type="button" data-sign-out>Sign out</button>
  </header>
  <main class="acct-main">
    <section class="panel page" data-view="profile" aria-labelledby="profile-title">
      <h1 id="profile-title">Profile</h1>
      <form class="form" data-form="profile" novalidate>
        <div class="cover-row">
          <span class="cover" aria-hidden="true"></span>
          <div>
            <p class="cover-label" id="cover-label">Notebook cover</p>
            <div class="swatches" role="radiogroup" aria-labelledby="cover-label"></div>
          </div>
        </div>
        <div class="field">
          <label for="p-name">Name</label>
          <input id="p-name" name="name" autocomplete="name" required aria-describedby="p-name-msg" />
          <p class="msg" id="p-name-msg"></p>
        </div>
        <div class="field">
          <label for="p-email">Email</label>
          <input id="p-email" name="email" type="email" autocomplete="email" required aria-describedby="p-email-msg" />
          <p class="msg" id="p-email-msg"></p>
        </div>
        <div class="field">
          <label for="p-bio">About you</label>
          <textarea id="p-bio" name="bio" rows="3" maxlength="160" aria-describedby="p-bio-count"></textarea>
          <p class="help" id="p-bio-count"></p>
        </div>
        <p class="form-msg ok" role="status"></p>
        <button class="btn btn-primary" type="submit">Save profile</button>
      </form>
    </section>

    <section class="panel page" data-view="security" aria-labelledby="security-title" hidden>
      <h1 id="security-title">Security</h1>
      <form class="form" data-form="password" novalidate>
        <h2>Change password</h2>
        <div class="field">
          <label for="s-current">Current password</label>
          <input id="s-current" name="current" type="password" autocomplete="current-password" />
        </div>
        <div class="field">
          <label for="s-new">New password</label>
          <input id="s-new" name="next" type="password" autocomplete="new-password" />
        </div>
        <p class="form-msg" role="alert"></p>
        <button class="btn btn-primary" type="submit">Change password</button>
      </form>
      <div class="sessions">
        <h2>Where you're signed in</h2>
        <ul role="list"></ul>
        <button class="btn" type="button" data-sign-out-others>Sign out everywhere else</button>
      </div>
    </section>
  </main>
</div>

<footer class="credits-foot">Photos: <a href="https://commons.wikimedia.org/wiki/File:Escalators_at_Auber_RER_station_in_Paris,_recently_renovated,_with_clean_and_modern_underground_architecture.jpg">Wilfredor</a> (CC0), via Wikimedia Commons.</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Fieldnote. Concept: a notebook you carry. Signed out, the form is a notebook page laid over the photo: fields are
   written on blue rule lines, the page has its red margin line, and the button is ballpoint ink. Signed in, your
   notebook has a cover colour instead of an avatar. Change the tokens to rebrand. */
:root {
  --pz-bg: #eef1f4;
  --pz-surface: #fbfcfd;
  --pz-raised: #e6eaef;
  --pz-border: rgb(26 29 36 / 0.1);
  --pz-rule: #6f8db5;
  --pz-margin: #d9534a;
  --pz-text: #1a1d24;
  --pz-secondary: #4b505a;
  --pz-muted: #5f6570;
  --pz-accent: #1d3f8a;
  --pz-on-accent: #ffffff;
  --pz-focus: #1d3f8a;
  --pz-error: #b3372e;
  --pz-good: #2d6a45;
  --pz-fair: #8a5a00;
  --pz-weak: #b3372e;
  --pz-radius: 6px;
  --pz-shadow: 0 0 0 1px rgb(26 29 36 / 0.06), 0 2px 4px rgb(26 29 36 / 0.08), 0 24px 48px -12px rgb(26 29 36 / 0.32);
  --pz-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pz-font: "Source Sans 3", system-ui, sans-serif;
  --pz-serif: "Source Serif 4", Georgia, serif;
  /* Notebook covers */
  --pz-cover-1: #1f3a5f;
  --pz-cover-2: #6e2a2a;
  --pz-cover-3: #2e5440;
  --pz-cover-4: #a26b12;
  --pz-cover-5: #3d4148;
  color-scheme: light;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 400 16px/1.5 var(--pz-font); -webkit-font-smoothing: antialiased; }
h1, h2, p { margin: 0; }
h1, h2 { font-family: var(--pz-serif); font-weight: 600; line-height: 1.15; overflow-wrap: break-word; min-width: 0; }
a { color: var(--pz-accent); text-underline-offset: 3px; }
code { font: inherit; font-weight: 600; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 30; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-surface); }
.skip:focus { top: 12px; }

/* Signed out: the photo fills the screen and the notebook page sits on it */
.auth { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); align-items: center; min-height: 100vh; padding: 40px clamp(16px, 6vw, 96px); }
.auth-photo { position: absolute; inset: 0; overflow: hidden; background: var(--pz-text); }
.auth-photo img { width: 100%; height: 100%; object-fit: cover; }
.auth-brand { position: absolute; right: clamp(16px, 4vw, 48px); bottom: 24px; color: #fff; font-family: var(--pz-serif); font-size: 24px; font-weight: 600; text-shadow: 0 1px 12px rgb(0 0 0 / 0.45); }
.auth-main { position: relative; width: min(100%, 30rem); }
.page { position: relative; padding: 40px 40px 36px 64px; border-radius: 3px 8px 8px 3px; background: var(--pz-surface); box-shadow: var(--pz-shadow); }
/* The red margin line */
.page::before { content: ""; position: absolute; top: 0; bottom: 0; left: 44px; border-left: 1.5px solid var(--pz-margin); opacity: 0.7; }

.panel { display: grid; gap: 8px; }
.panel h1 { font-size: 32px; letter-spacing: -0.01em; }
.lead { margin-bottom: 20px; color: var(--pz-secondary); }
.form { display: grid; gap: 20px; }
.form h2 { font-size: 20px; }
.field { display: grid; gap: 2px; min-width: 0; margin: 0; padding: 0; border: 0; }
.field label, .field legend { color: var(--pz-secondary); font-size: 14px; }
.field legend { padding: 0; }
.label-row { display: flex; justify-content: space-between; gap: 12px; font-size: 14px; }
/* Fields are written on the line */
.field input, .field textarea { width: 100%; min-height: 40px; padding: 6px 2px; border: 0; border-bottom: 1px solid var(--pz-rule); border-radius: 0; background: transparent; font: inherit; font-size: 18px; }
.field textarea { min-height: 96px; resize: vertical; background: repeating-linear-gradient(transparent 0 31px, color-mix(in oklch, var(--pz-rule) 45%, transparent) 31px 32px); line-height: 32px; }
.field input:focus-visible, .field textarea:focus-visible { outline: none; border-bottom: 2px solid var(--pz-accent); margin-bottom: -1px; }
.field [aria-invalid="true"] { border-bottom-color: var(--pz-error); }
.pw { position: relative; }
.pw input { padding-right: 64px; }
.reveal { position: absolute; right: 0; bottom: 4px; min-height: 32px; padding: 0 8px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-accent); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
.msg, .form-msg { color: var(--pz-error); font-size: 14px; }
.msg:empty, .form-msg:empty { display: none; }
.form-msg.ok { color: var(--pz-good); }
.help { color: var(--pz-muted); font-size: 14px; }
.check { display: flex; align-items: center; gap: 10px; }
.check input { width: 18px; height: 18px; accent-color: var(--pz-accent); }

.strength { display: flex; align-items: center; gap: 10px; margin-top: 6px; color: var(--pz-muted); font-size: 14px; }
.meter { flex: 0 0 96px; height: 4px; overflow: hidden; border-radius: 2px; background: var(--pz-raised); }
.meter span { display: block; width: 100%; height: 100%; background: var(--pz-weak); transform: scaleX(0); transform-origin: left; transition: transform 200ms var(--pz-ease), background-color 200ms ease; }

.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); font: inherit; font-weight: 600; cursor: pointer; transition: transform 150ms var(--pz-ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
.btn:disabled { opacity: 0.6; cursor: progress; transform: none; }
.btn-primary { justify-self: start; border-color: transparent; background: var(--pz-accent); color: var(--pz-on-accent); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--pz-raised); }
  .btn-primary:hover { background: color-mix(in oklch, var(--pz-accent) 86%, black); }
  .reveal:hover { background: var(--pz-raised); }
}

.demo-note { margin-top: 28px; color: var(--pz-muted); font-size: 14px; }
.back { margin-top: 20px; }
.code-boxes { display: grid; grid-template-columns: repeat(6, minmax(0, 2.6rem)); gap: 10px; }
.code-boxes input { padding: 6px 0; text-align: center; font-size: 24px; font-variant-numeric: tabular-nums; }

/* Signed in */
.acct-top { display: flex; align-items: center; gap: 28px; padding: 0 clamp(16px, 4vw, 48px); background: var(--pz-surface); border-bottom: 1px solid var(--pz-border); }
.acct-brand { margin-right: auto; font-family: var(--pz-serif); font-size: 20px; font-weight: 600; }
.acct-top nav { display: flex; gap: 4px; }
.acct-top nav a { display: flex; align-items: center; min-height: 56px; padding: 0 10px; color: var(--pz-secondary); text-decoration: none; box-shadow: inset 0 -2px transparent; }
.acct-top nav a[aria-current="page"] { color: var(--pz-text); font-weight: 600; box-shadow: inset 0 -2px var(--pz-text); }
.acct-main { display: grid; justify-items: center; padding: 48px 20px 80px; }
.acct-main .page { width: min(100%, 38rem); }
.acct-main h1 { margin-bottom: 20px; }
.cover-row { display: flex; align-items: center; gap: 20px; }
/* Your notebook: a cover in your colour, with its spine and elastic band */
.cover { flex: none; width: 52px; height: 68px; border-radius: 2px 6px 6px 2px; background:
  linear-gradient(90deg, rgb(0 0 0 / 0.22) 0 6px, transparent 6px 74%, rgb(0 0 0 / 0.3) 74% 80%, transparent 80%),
  var(--cover, var(--pz-cover-1)); box-shadow: 0 1px 2px rgb(26 29 36 / 0.2), 0 6px 14px -4px rgb(26 29 36 / 0.3); }
.cover-label { margin-bottom: 8px; color: var(--pz-secondary); font-size: 14px; }
.swatches { display: flex; gap: 8px; }
.swatches button { position: relative; width: 28px; height: 28px; border: 0; border-radius: 4px; cursor: pointer; }
.swatches button::after { content: ""; position: absolute; inset: -8px; }
.swatches button[aria-checked="true"] { box-shadow: 0 0 0 2px var(--pz-surface), 0 0 0 4px var(--pz-text); }
.sessions { display: grid; justify-items: start; gap: 12px; margin-top: 40px; }
.sessions ul { display: grid; width: 100%; margin: 0; padding: 0; list-style: none; }
.sessions li { display: flex; justify-content: space-between; gap: 12px; padding: 12px 2px; border-bottom: 1px solid color-mix(in oklch, var(--pz-rule) 45%, transparent); }
.sessions small { color: var(--pz-muted); font-size: 14px; }
.this-device { color: var(--pz-good); font-size: 14px; font-weight: 600; }

.credits-foot { padding: 12px 20px; color: var(--pz-muted); font-size: 13px; }
.auth ~ .credits-foot { background: var(--pz-bg); }

@media (prefers-reduced-motion: reduce) {
  .btn, .meter span { transition: none; }
}
@media (max-width: 560px) {
  .auth { align-items: end; padding: 160px 12px 12px; }
  .page { padding: 28px 20px 28px 40px; }
  .page::before { left: 26px; }
  .auth-brand { top: 20px; bottom: auto; left: 20px; right: auto; }
  .acct-top { gap: 12px; }
  .acct-top nav a { padding: 0 6px; }
}`,
      "app.js": `// Fieldnote account portal: sign in, sign up, reset with a code, profile and security pages.
// FAKE_SERVER stands in for your backend so every screen works; see README before using any of it for real.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const validEmail = (v) => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v);

  // shortcut: accounts live in this page's memory and reset on reload; replace FAKE_SERVER with calls to your API.
  const FAKE_SERVER = (() => {
    const users = [{ name: 'Ines Morales', email: 'demo@fieldnote.example', password: 'correct horse battery', bio: '', colour: 1 }];
    let resetCode = null;
    return {
      async signIn(email, password) {
        await wait(400);
        const u = users.find((x) => x.email === email.toLowerCase());
        if (!u || u.password !== password) throw new Error('That email and password do not match.');
        return { ...u };
      },
      async signUp(name, email, password) {
        await wait(400);
        if (users.some((x) => x.email === email.toLowerCase())) throw new Error('email|There is already an account with this email. Sign in instead.');
        const u = { name, email: email.toLowerCase(), password, bio: '', colour: 1 };
        users.push(u);
        return { ...u };
      },
      async sendReset(email) {
        await wait(400);
        resetCode = String(Math.floor(100000 + Math.random() * 900000));
        console.info(\`[demo] The reset code for \${email} is \${resetCode}\`);
        return resetCode;
      },
      async finishReset(email, code, password) {
        await wait(400);
        if (code !== resetCode) throw new Error('That code is not right. Check the email and try again.');
        const u = users.find((x) => x.email === email.toLowerCase());
        if (u) u.password = password;
        resetCode = null;
      },
      async saveProfile(oldEmail, changes) {
        await wait(300);
        const u = users.find((x) => x.email === oldEmail);
        if (changes.email !== oldEmail && users.some((x) => x.email === changes.email)) throw new Error('email|Another account already uses this email.');
        Object.assign(u, changes);
        return { ...u };
      },
      async changePassword(email, current, next) {
        await wait(300);
        const u = users.find((x) => x.email === email);
        if (u.password !== current) throw new Error('Your current password is not right.');
        u.password = next;
      },
    };
  })();

  let me = null;
  let resetEmail = '';

  // Password strength: length matters most; a few common passwords are refused outright
  const COMMON = ['password', '123456', '12345678', 'qwerty', 'letmein', 'iloveyou', 'admin', 'welcome', 'monkey', 'dragon'];
  function strength(pw) {
    if (!pw) return { score: 0, text: 'At least 10 characters.' };
    if (COMMON.some((c) => pw.toLowerCase().includes(c))) return { score: 1, text: 'Too common. Pick something else.' };
    if (pw.length < 10) return { score: 1, text: \`\${10 - pw.length} more \${10 - pw.length === 1 ? 'character' : 'characters'}.\` };
    const kinds = [/[a-z]/, /[A-Z]/, /\\d/, /[^a-zA-Z\\d]/].filter((r) => r.test(pw)).length;
    if (pw.length >= 16 || (pw.length >= 12 && kinds >= 3)) return { score: 3, text: 'Strong.' };
    return { score: 2, text: 'Good. Longer is stronger.' };
  }
  const passwordProblem = (pw) => (strength(pw).score < 2 ? strength(pw).text : '');

  // Show and hide password buttons
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.reveal');
    if (!b) return;
    const input = document.getElementById(b.getAttribute('aria-controls'));
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.textContent = show ? 'Hide' : 'Show';
    b.setAttribute('aria-pressed', String(show));
  });

  // Field messages
  function setMsg(id, text) {
    const input = document.getElementById(id);
    input?.setAttribute('aria-invalid', String(Boolean(text)));
    const msg = document.getElementById(\`\${id}-msg\`);
    if (msg) msg.textContent = text;
    return text;
  }
  async function busy(form, fn) {
    const button = form.querySelector('button[type="submit"]');
    const label = button.textContent;
    button.disabled = true;
    button.textContent = button.dataset.busy || 'Saving…';
    try { await fn(); } finally { button.disabled = false; button.textContent = label; }
  }

  // Sign in
  const inForm = $('[data-form="sign-in"]');
  inForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = inForm.querySelector('.form-msg');
    const email = inForm.email.value.trim();
    const pw = inForm.password.value;
    if (!email || !pw) { msg.textContent = 'Enter your email and password.'; (email ? inForm.password : inForm.email).focus(); return; }
    busy(inForm, async () => {
      try {
        me = await FAKE_SERVER.signIn(email, pw);
        msg.textContent = '';
        inForm.reset();
        $('#in-title').textContent = 'Sign in';
        location.hash = '#/account/profile';
      } catch (err) {
        msg.textContent = err.message;
        inForm.password.select();
      }
    });
  });

  // Sign up
  const upForm = $('[data-form="sign-up"]');
  const meterBar = $('#up-strength .meter span');
  const COLORS = ['var(--pz-weak)', 'var(--pz-weak)', 'var(--pz-fair)', 'var(--pz-good)'];
  upForm.password.addEventListener('input', () => {
    const s = strength(upForm.password.value);
    meterBar.style.transform = \`scaleX(\${s.score / 3})\`;
    meterBar.style.backgroundColor = COLORS[s.score];
    $('#up-strength .strength-text').textContent = s.text;
  });
  upForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = upForm.name.value.trim();
    const email = upForm.email.value.trim();
    const problems = [
      setMsg('up-name', name ? '' : 'Tell us your name.'),
      setMsg('up-email', !email ? 'Enter your email.' : validEmail(email) ? '' : 'That email address does not look right.'),
      setMsg('up-password', passwordProblem(upForm.password.value)),
    ];
    $('#up-terms-msg').textContent = upForm.terms.checked ? '' : 'Agree to the terms to create an account.';
    const firstBad = ['up-name', 'up-email', 'up-password'][problems.findIndex(Boolean)];
    if (firstBad) { document.getElementById(firstBad).focus(); return; }
    if (!upForm.terms.checked) { upForm.terms.focus(); return; }
    busy(upForm, async () => {
      try {
        me = await FAKE_SERVER.signUp(name, email, upForm.password.value);
        upForm.reset();
        location.hash = '#/account/profile';
      } catch (err) {
        const [field, text] = err.message.includes('|') ? err.message.split('|') : ['', err.message];
        if (field === 'email') { setMsg('up-email', text); upForm.email.focus(); }
      }
    });
  });

  // Reset: step 1 sends a code, step 2 checks it and sets the new password
  const resetEmailForm = $('[data-form="reset-email"]');
  const resetCodeForm = $('[data-form="reset-code"]');
  const boxes = [...resetCodeForm.querySelectorAll('.code-boxes input')];
  resetEmailForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = resetEmailForm.email.value.trim();
    if (setMsg('reset-email', validEmail(email) ? '' : 'Enter the email you signed up with.')) { resetEmailForm.email.focus(); return; }
    busy(resetEmailForm, async () => {
      await FAKE_SERVER.sendReset(email);
      resetEmail = email;
      resetEmailForm.hidden = true;
      resetCodeForm.hidden = false;
      // The same message whether or not an account exists, so the form cannot be used to find out who has one
      $('.reset-lead').textContent = \`If \${email} has an account, a code is on its way. (In this demo, the code is in the browser console.)\`;
      boxes[0].focus();
    });
  });
  // Code boxes: typing moves forward, Backspace moves back, pasting fills all six
  resetCodeForm.addEventListener('input', (e) => {
    const i = boxes.indexOf(e.target);
    if (i < 0) return;
    e.target.value = e.target.value.replace(/\\D/g, '').slice(-1);
    if (e.target.value && boxes[i + 1]) boxes[i + 1].focus();
  });
  resetCodeForm.addEventListener('keydown', (e) => {
    const i = boxes.indexOf(e.target);
    if (i > 0 && e.key === 'Backspace' && !e.target.value) boxes[i - 1].focus();
  });
  resetCodeForm.addEventListener('paste', (e) => {
    const digits = (e.clipboardData?.getData('text') || '').replace(/\\D/g, '').slice(0, 6);
    if (!digits || boxes.indexOf(e.target) < 0) return;
    e.preventDefault();
    digits.split('').forEach((d, i) => { boxes[i].value = d; });
    boxes[Math.min(digits.length, 5)].focus();
  });
  resetCodeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = resetCodeForm.querySelector('.form-msg');
    const code = boxes.map((b) => b.value).join('');
    if (code.length < 6) { msg.textContent = 'Enter all 6 digits.'; boxes[code.length].focus(); return; }
    const problem = passwordProblem(resetCodeForm.password.value);
    if (problem) { msg.textContent = \`New password: \${problem}\`; resetCodeForm.password.focus(); return; }
    busy(resetCodeForm, async () => {
      try {
        await FAKE_SERVER.finishReset(resetEmail, code, resetCodeForm.password.value);
        msg.textContent = '';
        location.hash = '#/sign-in';
        $('#in-email').value = resetEmail;
        $('[data-form="sign-in"] .form-msg').textContent = '';
        $('#in-title').textContent = 'Password changed. Sign in';
      } catch (err) {
        msg.textContent = err.message;
      }
    });
  });

  // Profile
  const COVERS = ['Navy', 'Oxblood', 'Forest', 'Ochre', 'Graphite'];
  const AVATARS = COVERS.map((_, i) => i + 1);
  const profileForm = $('[data-form="profile"]');
  const swatches = $('.swatches');
  swatches.innerHTML = AVATARS.map((n) => \`<button type="button" role="radio" aria-label="\${COVERS[n - 1]}" data-c="\${n}" style="background:var(--pz-cover-\${n})"></button>\`).join('');
  function paintAvatar(colour) {
    $('.cover').style.setProperty('--cover', \`var(--pz-cover-\${colour})\`);
    for (const b of swatches.children) { const on = Number(b.dataset.c) === colour; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; }
  }
  let pickedColour = 1;
  swatches.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { pickedColour = Number(b.dataset.c); paintAvatar(pickedColour); } });
  swatches.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    pickedColour = ((pickedColour - 1 + (e.key === 'ArrowRight' ? 1 : -1) + AVATARS.length) % AVATARS.length) + 1;
    paintAvatar(pickedColour);
    swatches.querySelector(\`[data-c="\${pickedColour}"]\`).focus();
  });
  const bioCount = () => { $('#p-bio-count').textContent = \`\${160 - profileForm.bio.value.length} characters left\`; };
  profileForm.bio.addEventListener('input', bioCount);
  function fillProfile() {
    profileForm.name.value = me.name;
    profileForm.email.value = me.email;
    profileForm.bio.value = me.bio;
    pickedColour = me.colour;
    paintAvatar(pickedColour);
    bioCount();
    profileForm.querySelector('.form-msg').textContent = '';
  }
  profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = profileForm.name.value.trim();
    const email = profileForm.email.value.trim().toLowerCase();
    const bad = [setMsg('p-name', name ? '' : 'Your name cannot be empty.'), setMsg('p-email', validEmail(email) ? '' : 'That email address does not look right.')];
    if (bad[0]) { profileForm.name.focus(); return; }
    if (bad[1]) { profileForm.email.focus(); return; }
    busy(profileForm, async () => {
      try {
        me = await FAKE_SERVER.saveProfile(me.email, { name, email, bio: profileForm.bio.value.trim(), colour: pickedColour });
        profileForm.querySelector('.form-msg').textContent = 'Saved.';
      } catch (err) {
        setMsg('p-email', err.message.split('|').pop());
        profileForm.email.focus();
      }
    });
  });

  // Security
  const pwForm = $('[data-form="password"]');
  pwForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = pwForm.querySelector('.form-msg');
    msg.classList.remove('ok');
    if (!pwForm.current.value) { msg.textContent = 'Enter your current password.'; pwForm.current.focus(); return; }
    const problem = passwordProblem(pwForm.next.value);
    if (problem) { msg.textContent = \`New password: \${problem}\`; pwForm.next.focus(); return; }
    busy(pwForm, async () => {
      try {
        await FAKE_SERVER.changePassword(me.email, pwForm.current.value, pwForm.next.value);
        pwForm.reset();
        msg.classList.add('ok');
        msg.textContent = 'Password changed. Other devices have been signed out.';
        sessions = sessions.filter((s) => s.current);
        renderSessions();
      } catch (err) {
        msg.textContent = err.message;
        pwForm.current.select();
      }
    });
  });
  let sessions = [
    { device: 'This browser', where: 'Signed in just now', current: true },
    { device: 'Phone, Safari', where: 'Lisbon, 2 days ago', current: false },
    { device: 'Laptop, Firefox', where: 'Porto, last week', current: false },
  ];
  function renderSessions() {
    $('.sessions ul').innerHTML = sessions.map((s) => \`<li><span>\${esc(s.device)}<br /><small>\${esc(s.where)}</small></span>\${s.current ? '<span class="this-device">This device</span>' : ''}</li>\`).join('');
    $('[data-sign-out-others]').hidden = sessions.length < 2;
  }
  $('[data-sign-out-others]').addEventListener('click', () => { sessions = sessions.filter((s) => s.current); renderSessions(); });

  $('[data-sign-out]').addEventListener('click', () => { me = null; location.hash = '#/sign-in'; });

  // Routes: signed-out pages, and account pages that need a session
  function route() {
    let [, area = 'sign-in', page = 'profile'] = (location.hash || '#/sign-in').split('/');
    if (area === 'account' && !me) { location.replace('#/sign-in'); return; }
    if (area !== 'account' && me) area = 'account';
    const signedIn = area === 'account';
    $('[data-area="auth"]').hidden = signedIn;
    $('[data-area="account"]').hidden = !signedIn;
    const view = signedIn ? (page === 'security' ? 'security' : 'profile') : ['sign-up', 'reset'].includes(area) ? area : 'sign-in';
    for (const v of document.querySelectorAll('[data-view]')) v.hidden = v.dataset.view !== view;
    for (const a of document.querySelectorAll('.acct-top nav a')) {
      if (a.getAttribute('href') === \`#/account/\${view}\`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    if (view === 'reset') { resetEmailForm.hidden = false; resetCodeForm.hidden = true; resetCodeForm.reset(); $('.reset-lead').textContent = "We'll email you a 6-digit code."; }
    if (view === 'profile' && me) fillProfile();
    if (view === 'security') renderSessions();
    document.title = { 'sign-in': 'Sign in', 'sign-up': 'Create account', reset: 'Reset password', profile: 'Profile', security: 'Security' }[view] + ' | Fieldnote';
  }
  addEventListener('hashchange', route);
  route();
})();`,
      "README.md": `# Fieldnote, an account portal

Sign in, sign up, password reset by emailed code, a profile editor and a security page, built as one small app. Signed out, the form is a notebook page laid over a photo: fields are written on blue rule lines beside a red margin. Signed in, your notebook gets a cover colour instead of an avatar. Plain HTML, CSS and JavaScript. Every screen works in the browser so you can see the whole flow; the "server" is a stand-in you replace.

## Run it

Open \`index.html\` and sign in with \`demo@fieldnote.example\` and \`correct horse battery\`, or create an account. For the reset flow, the demo prints the 6-digit code in the browser console.

## Before you use it for real

\`FAKE_SERVER\` in \`app.js\` keeps accounts in the page's memory and compares plain passwords. That is only so the demo runs without a backend. **Do not ship it.** Replace each method with a request to your server, which must:

- Hash passwords with a slow password hash (Argon2id, scrypt or bcrypt) and never store or log the plain password.
- Rate-limit sign-in and reset attempts, and lock or slow down after repeated failures.
- Send reset codes by email, make them single-use, and expire them within about 15 minutes.
- Use an HTTP-only, Secure, SameSite cookie for the session, never \`localStorage\`.
- Answer the reset request the same way whether or not the email has an account (the page already does).

Or use a hosted auth service (Auth0, Clerk, Supabase Auth, Cloudflare Access) and keep these screens as its UI.

## What is built in

- Show and hide password buttons, correct \`autocomplete\` values so password managers fill and save properly.
- A strength meter that counts length first and refuses common passwords.
- Six code boxes that move focus as you type and accept a pasted code.
- Errors next to the field they belong to, focus moved to the first problem.
- Account pages that send you to sign in when there is no session.

## Make it yours

Tokens at the top of \`styles.css\`: \`--pz-rule\` is the line under each field, \`--pz-margin\` the red margin, \`--pz-accent\` the ink. The photo is \`images/escalators.jpg\`. The five notebook covers are \`--pz-cover-1\` to \`--pz-cover-5\`, named in \`COVERS\` in \`app.js\`.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/escalators.jpg\` | Sign-in, sign-up and reset pages, behind the notebook page | Landscape, at least 2000 pixels wide; the page covers the left side, so keep the subject right of centre and the bottom right corner (the brand name) calm |

**To swap a photo:** save yours over the old file with the same name (for example \`images/escalators.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/escalators.jpg\`: twin escalators rising under a pale vaulted ceiling in a clean underground station. By Wilfredor, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Escalators_at_Auber_RER_station_in_Paris,_recently_renovated,_with_clean_and_modern_underground_architecture.jpg
`,
    },
    assets: ["images/escalators.jpg"],
  },
  {
    id: "creative-studio-portfolio",
    title: "Creative Studio Portfolio",
    label: "Studio Portfolio - Prizm",
    category: 'template',
    description: "Visual portfolio template for designers and creative professionals with image galleries, project showcases, and presentation layouts.",
    tagline: "A photo-led portfolio with a filterable gallery, lightbox and project pages.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 2000,
    priceDisplay: '$20',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS"],
    tags: ["portfolio", "gallery", "lightbox", "photography"],
    previewColors: ["#0A0A0A", "#EDEAE4", "#8A8A8A"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mara Vell, photographs</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Young+Serif&family=Albert+Sans:wght@400;500&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top wrap">
  <a class="name" href="#/">Mara Vell</a>
  <nav aria-label="Main">
    <a href="#/">Work</a>
    <a href="#/series">Series</a>
    <a href="#/about">About</a>
  </nav>
</header>

<main id="main">
  <!-- Gallery -->
  <section class="view wrap" data-view="gallery" aria-labelledby="gallery-title">
    <div class="intro">
      <h1 id="gallery-title">Landscape and architecture photographs.</h1>
      <div class="filters" role="group" aria-label="Show"></div>
    </div>
    <ul class="grid" role="list"></ul>
  </section>

  <!-- Series list -->
  <section class="view wrap" data-view="series" aria-labelledby="series-title" hidden>
    <h1 id="series-title" class="page-title">Series</h1>
    <div class="series-list"></div>
  </section>

  <!-- One series -->
  <article class="view wrap" data-view="one-series" hidden>
    <header class="series-head">
      <p class="series-meta"></p>
      <h1 class="page-title series-name"></h1>
      <p class="series-text"></p>
    </header>
    <ul class="grid series-grid" role="list"></ul>
    <nav class="series-next" aria-label="Next series"></nav>
  </article>

  <!-- About -->
  <section class="view wrap about" data-view="about" aria-labelledby="about-title" hidden>
    <h1 id="about-title" class="page-title">About</h1>
    <div class="about-text">
      <p>Mara Vell photographs lakes at the end of the day, tiled rooms and light falling down stairwells.</p>
      <p>She works on commission for architects and publishers, and sells a small number of prints each year.</p>
      <p>This is a sample photographer. Replace the name, words and photographs with your own.</p>
      <h2>Commissions and prints</h2>
      <p><a href="mailto:studio@maravell.example">studio@maravell.example</a></p>
    </div>
  </section>
</main>

<!-- Lightbox -->
<dialog class="lightbox" aria-label="Photograph">
  <figure>
    <img alt="" />
    <figcaption><span class="lb-title"></span> <span class="lb-count"></span></figcaption>
  </figure>
  <button class="lb-btn lb-prev" type="button" aria-label="Previous photograph">Prev</button>
  <button class="lb-btn lb-next" type="button" aria-label="Next photograph">Next</button>
  <button class="lb-btn lb-close" type="button" aria-label="Close">Close</button>
</dialog>

<footer class="foot wrap">
  <p>© <span class="year">2026</span> Mara Vell</p>
  <p class="credits">Photos: <a href="https://commons.wikimedia.org/wiki/File:Olkhon_Island,_Capes,_cliffs_at_sunset,_Lake_Baikal,_Russia.jpg">Vyacheslav Argenberg</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Mountain_lake,_Mylgval_mountain_cirque_before_sunset,_Caucasus_Mountains.jpg">Vyacheslav Argenberg</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Vallee-brouillard.jpg">Thomas Bresson</a> (CC BY 3.0), <a href="https://commons.wikimedia.org/wiki/File:Utah_Dunes_Landscape_-_West_Desert_District.jpg">Bureau of Land Management - Utah/Bob Wick</a> (Public domain), <a href="https://commons.wikimedia.org/wiki/File:Travessa_Couto_Fernandes_60_Centro_S%C3%A3o_Lu%C3%ADs_2025-6016_(pcorr,_crop).jpg">Prburley</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Roof_hafez_tomb.jpg">Pentocelo</a> (CC BY 3.0), <a href="https://commons.wikimedia.org/wiki/File:Pinacoteca_de_Sao_Paulo.jpg">Wilfredor</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Visitors_of_Louvre_and_Nike_of_Samothrace.jpg">Wilfredor</a> (CC0), via Wikimedia Commons.</p>
</footer>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Tokens: change these to rebrand */
:root {
  --pz-bg: #0a0a0a;
  --pz-text: #edeae4;
  --pz-muted: #9a978f;
  --pz-rule: #2a2927;
  --pz-scrim: rgb(5 5 5 / 0.96);
  --pz-focus: #edeae4;
  --pz-serif: "Young Serif", Georgia, serif;
  --pz-sans: "Albert Sans", system-ui, sans-serif;
  --pz-wrap: 90rem;
  color-scheme: dark;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 16px/1.6 var(--pz-sans); }
h1, h2 { font-family: var(--pz-serif); font-weight: 400; line-height: 1.1; margin: 0; overflow-wrap: break-word; min-width: 0; }
a { color: inherit; }
.wrap { width: min(100% - 40px, var(--pz-wrap)); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--pz-text); color: var(--pz-bg); z-index: 30; }
.skip:focus { top: 12px; }

.top { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; padding-block: 28px; }
.name { font: 600 1.6rem var(--pz-serif); text-decoration: none; }
.top nav { display: flex; gap: 28px; }
.top nav a { text-decoration: none; color: var(--pz-muted); }
.top nav a:hover, .top nav a[aria-current="page"] { color: var(--pz-text); }

.intro { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 24px; padding-block: 32px 40px; }
.intro h1 { font-size: clamp(2.2rem, 4.5vw, 3.8rem); max-width: 18ch; }
.filters { display: flex; flex-wrap: wrap; gap: 4px; }
.filters button { min-height: 38px; padding: 4px 14px; border: 0; background: transparent; color: var(--pz-muted); cursor: pointer; }
.filters button:hover { color: var(--pz-text); }
.filters button[aria-pressed="true"] { color: var(--pz-text); text-decoration: underline; text-underline-offset: 6px; }

/* Masonry with CSS columns: photos keep their own shape */
.grid { list-style: none; margin: 0; padding: 0; columns: 3 320px; column-gap: 16px; }
.grid li { break-inside: avoid; margin-bottom: 16px; }
.grid button { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: zoom-in; }
.grid img { width: 100%; transition: opacity 200ms ease; }
.grid button:hover img { opacity: 0.85; }
.grid .cap { display: block; margin-top: 8px; color: var(--pz-muted); font-size: 0.9rem; text-align: left; }

.page-title { font-size: clamp(2.6rem, 6vw, 5rem); padding-block: 32px 40px; }
.series-list { display: grid; gap: 64px; padding-bottom: 64px; }
.series-card a { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 32px; align-items: end; text-decoration: none; }
.series-card img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
.series-card h2 { font-size: clamp(2rem, 3.5vw, 3rem); margin-bottom: 8px; }
.series-card p { margin: 0; color: var(--pz-muted); }
.series-card a:hover h2 { text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 1px; }
@media (max-width: 760px) { .series-card a { grid-template-columns: minmax(0, 1fr); } }

.series-head { padding-block: 32px 40px; max-width: 44rem; }
.series-head .page-title { padding: 8px 0 16px; }
.series-meta { margin: 0; color: var(--pz-muted); }
.series-text { margin: 0; font-size: 1.15rem; }
.series-next { padding-block: 48px 64px; border-top: 1px solid var(--pz-rule); margin-top: 32px; }
.series-next a { text-decoration: none; display: inline-grid; }
.series-next small { color: var(--pz-muted); }
.series-next strong { font: 500 2.2rem var(--pz-serif); }

.about { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 48px; padding-bottom: 96px; }
.about-text p { font-size: 1.2rem; max-width: 46ch; margin: 0 0 1em; }
.about-text h2 { font-size: 1.8rem; margin: 40px 0 8px; }
@media (max-width: 760px) { .about { grid-template-columns: minmax(0, 1fr); } }

/* Lightbox: a full-screen dialog */
.lightbox { width: 100vw; max-width: 100%; height: 100vh; max-height: 100%; margin: 0; padding: 0; border: 0; background: var(--pz-scrim); color: var(--pz-text); }
.lightbox::backdrop { background: var(--pz-scrim); }
.lightbox figure { margin: 0; height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; place-items: center; padding: 56px 72px 20px; }
.lightbox img { max-width: 100%; max-height: 100%; object-fit: contain; }
.lightbox figcaption { padding-top: 12px; color: var(--pz-muted); }
.lb-title { color: var(--pz-text); }
.lb-btn { position: absolute; min-height: 44px; min-width: 44px; padding: 8px 14px; border: 1px solid var(--pz-rule); background: var(--pz-bg); color: var(--pz-text); cursor: pointer; }
.lb-btn:hover { border-color: var(--pz-muted); }
.lb-prev { left: 12px; top: 50%; transform: translateY(-50%); }
.lb-next { right: 12px; top: 50%; transform: translateY(-50%); }
.lb-close { right: 12px; top: 12px; }
@media (max-width: 640px) { .lightbox figure { padding: 64px 12px 72px; } .lb-prev, .lb-next { top: auto; bottom: 12px; transform: none; } }

.foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding-block: 32px 48px; border-top: 1px solid var(--pz-rule); color: var(--pz-muted); font-size: 0.85rem; }
.foot p { margin: 0; }`,
      "app.js": `// Mara Vell portfolio: filtered masonry gallery, lightbox with keys and swipes, series pages. Hash routes.
(function () {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Photographs: width and height are the file's pixels, so the layout does not jump while they load
  const PHOTOS = [
    { src: 'images/cliffs.jpg', w: 1280, h: 851, title: 'Limestone at sunset', kind: 'Landscape', series: 'still-water', alt: 'Golden limestone cliffs glowing at sunset over a calm lake' },
    { src: 'images/tiles.jpg', w: 1280, h: 1279, title: 'Azulejo, Lisbon', kind: 'Pattern', series: 'blue-rooms', alt: 'Blue and white tiles with a repeating floral pattern' },
    { src: 'images/lake.jpg', w: 1280, h: 851, title: 'The cirque', kind: 'Landscape', series: 'still-water', alt: 'A dark lake in a green rocky bowl with evening light on the peaks' },
    { src: 'images/staircase.jpg', w: 1280, h: 1299, title: 'The great stair', kind: 'Architecture', series: 'museum-light', alt: 'A grand museum staircase with a winged statue at the top' },
    { src: 'images/fog.jpg', w: 1280, h: 836, title: 'Valley fog', kind: 'Landscape', series: 'still-water', alt: 'A sea of fog filling a valley below dark hills at sunset' },
    { src: 'images/ceiling.jpg', w: 1280, h: 960, title: 'Zellige ceiling', kind: 'Pattern', series: 'blue-rooms', alt: 'A ceiling of blue and gold tiles radiating in a star' },
    { src: 'images/corridor.jpg', w: 1280, h: 869, title: 'Gallery corridor', kind: 'Architecture', series: 'museum-light', alt: 'A long gallery corridor with a seated statue in a shaft of sunlight, black and white' },
    { src: 'images/dunes.jpg', w: 1280, h: 841, title: 'Dunes at dusk', kind: 'Landscape', series: 'still-water', alt: 'Pale sand dunes below pink-lit desert mountains at dusk' },
  ];
  const SERIES = [
    { slug: 'still-water', name: 'Still water', years: '2023 to 2026', text: 'Lakes, fog and sand at the end of the day, when the wind drops.' },
    { slug: 'blue-rooms', name: 'Blue rooms', years: '2025', text: 'Tiled walls and ceilings in Lisbon and Fez, photographed flat on.' },
    { slug: 'museum-light', name: 'Museum light', years: '2024', text: 'How daylight moves through galleries before the doors open.' },
  ];

  const item = (p, i, set) => \`<li><button type="button" data-i="\${i}" data-set="\${set}"><img src="\${p.src}" alt="\${esc(p.alt)}" width="\${p.w}" height="\${p.h}" loading="\${i < 3 ? 'eager' : 'lazy'}" /><span class="cap">\${esc(p.title)}</span></button></li>\`;

  // Gallery and filter
  let kind = 'All';
  let current = PHOTOS;
  const filters = document.querySelector('.filters');
  filters.innerHTML = ['All', ...new Set(PHOTOS.map((p) => p.kind))].map((k) => \`<button type="button" aria-pressed="\${k === kind}" data-kind="\${k}">\${k}</button>\`).join('');
  filters.addEventListener('click', (e) => {
    const b = e.target.closest('[data-kind]');
    if (!b) return;
    kind = b.dataset.kind;
    for (const x of filters.children) x.setAttribute('aria-pressed', String(x === b));
    renderGallery();
  });
  const sets = { gallery: [], series: [] };
  function renderGallery() {
    sets.gallery = PHOTOS.filter((p) => kind === 'All' || p.kind === kind);
    document.querySelector('[data-view="gallery"] .grid').innerHTML = sets.gallery.map((p, i) => item(p, i, 'gallery')).join('');
  }

  // Lightbox: arrow keys, swipes and buttons move through the set that was clicked
  const box = document.querySelector('.lightbox');
  const boxImg = box.querySelector('img');
  let index = 0;
  let opener = null;
  function showPhoto(i) {
    index = (i + current.length) % current.length;
    const p = current[index];
    boxImg.src = p.src;
    boxImg.alt = p.alt;
    box.querySelector('.lb-title').textContent = p.title;
    box.querySelector('.lb-count').textContent = \`\${index + 1} of \${current.length}\`;
    const next = new Image();
    next.src = current[(index + 1) % current.length].src;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.grid [data-i]');
    if (!b) return;
    current = sets[b.dataset.set];
    opener = b;
    showPhoto(Number(b.dataset.i));
    box.showModal();
  });
  box.querySelector('.lb-prev').addEventListener('click', () => showPhoto(index - 1));
  box.querySelector('.lb-next').addEventListener('click', () => showPhoto(index + 1));
  box.querySelector('.lb-close').addEventListener('click', () => box.close());
  box.addEventListener('close', () => opener?.focus());
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showPhoto(index - 1);
    if (e.key === 'ArrowRight') showPhoto(index + 1);
  });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.tagName === 'FIGURE') box.close(); });
  let touchX = null;
  box.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showPhoto(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  // Series
  const cover = (slug) => PHOTOS.find((p) => p.series === slug);
  document.querySelector('.series-list').innerHTML = SERIES.map((s) => {
    const c = cover(s.slug);
    return \`<article class="series-card"><a href="#/series/\${s.slug}"><img src="\${c.src}" alt="\${esc(c.alt)}" width="\${c.w}" height="\${c.h}" loading="lazy" /><div><h2>\${esc(s.name)}</h2><p>\${esc(s.years)}, \${PHOTOS.filter((p) => p.series === s.slug).length} photographs</p></div></a></article>\`;
  }).join('');
  function renderSeries(s) {
    sets.series = PHOTOS.filter((p) => p.series === s.slug);
    document.querySelector('.series-meta').textContent = s.years;
    document.querySelector('.series-name').textContent = s.name;
    document.querySelector('.series-text').textContent = s.text;
    document.querySelector('.series-grid').innerHTML = sets.series.map((p, i) => item(p, i, 'series')).join('');
    const next = SERIES[(SERIES.indexOf(s) + 1) % SERIES.length];
    document.querySelector('.series-next').innerHTML = \`<a href="#/series/\${next.slug}"><small>Next series</small><strong>\${esc(next.name)}</strong></a>\`;
    document.title = \`\${s.name} | Mara Vell\`;
  }

  function route() {
    const [, page = '', slug = ''] = (location.hash || '#/').split('/');
    let view = 'gallery';
    document.title = 'Mara Vell, photographs';
    if (page === 'series' && SERIES.some((s) => s.slug === slug)) { renderSeries(SERIES.find((s) => s.slug === slug)); view = 'one-series'; }
    else if (page === 'series') view = 'series';
    else if (page === 'about') view = 'about';
    for (const v of document.querySelectorAll('.view')) v.hidden = v.dataset.view !== view;
    const navTarget = view === 'gallery' ? '#/' : view === 'about' ? '#/about' : '#/series';
    for (const a of document.querySelectorAll('.top nav a')) {
      if (a.getAttribute('href') === navTarget) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    if (box.open) box.close();
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  renderGallery();
  route();
  for (const el of document.querySelectorAll('.year')) el.textContent = String(new Date().getFullYear());
})();`,
      "README.md": `# Studio Portfolio

A portfolio for a photographer or visual studio: a masonry gallery with filters, a full-screen lightbox (arrow keys, swipes, buttons), series pages and an about page. Dark, so the photographs carry the page. Plain HTML, CSS and JavaScript.

## Run it

Open \`index.html\`. Pages are switched by the URL hash: \`#/\`, \`#/series\`, \`#/series/<slug>\`, \`#/about\`.

## Add your work

- **Photographs:** the \`PHOTOS\` list in \`app.js\`. Each needs \`src\`, its pixel size (\`w\`, \`h\`, so the layout does not jump while loading), a \`title\`, a \`kind\` (the filters build themselves from these), a \`series\` and an \`alt\` that says what is in the picture.
- **Series:** the \`SERIES\` list. A series' cover is its first photograph in \`PHOTOS\`.
- **Order:** the gallery shows \`PHOTOS\` in list order, flowing down each column.
- **Sizes:** export photos at about 2000 pixels on the long side for the lightbox. For a fast gallery, add smaller copies and a \`srcset\`.

## Make it yours

- Name and about text are in \`index.html\`.
- Colours and faces are the tokens at the top of \`styles.css\`. For a light gallery, swap \`--pz-bg\` and \`--pz-text\` and set \`color-scheme: light\`.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/cliffs.jpg\` | Gallery and the "Still water" series cover | Any shape; at least 2000 pixels on the long side |
| \`images/lake.jpg\` | Gallery, "Still water" series | Any shape; at least 2000 pixels on the long side |
| \`images/fog.jpg\` | Gallery, "Still water" series | Any shape; at least 2000 pixels on the long side |
| \`images/dunes.jpg\` | Gallery, "Still water" series | Any shape; at least 2000 pixels on the long side |
| \`images/tiles.jpg\` | Gallery and the "Blue rooms" series cover | Any shape; at least 2000 pixels on the long side |
| \`images/ceiling.jpg\` | Gallery, "Blue rooms" series | Any shape; at least 2000 pixels on the long side |
| \`images/corridor.jpg\` | Gallery, "Museum light" series | Any shape; at least 2000 pixels on the long side |
| \`images/staircase.jpg\` | Gallery and the "Museum light" series cover | Any shape; at least 2000 pixels on the long side |

**To swap a photo:** save yours over the old file with the same name (for example \`images/cliffs.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/cliffs.jpg\`: golden limestone cliffs glowing at sunset over a calm wide lake. By Vyacheslav Argenberg, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Olkhon_Island,_Capes,_cliffs_at_sunset,_Lake_Baikal,_Russia.jpg
- \`images/lake.jpg\`: dark cirque lake in a green rocky bowl with evening light on the peaks. By Vyacheslav Argenberg, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Mountain_lake,_Mylgval_mountain_cirque_before_sunset,_Caucasus_Mountains.jpg
- \`images/fog.jpg\`: sea of fog filling a valley below dark hills at sunset. By Thomas Bresson, CC BY 3.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Vallee-brouillard.jpg
- \`images/dunes.jpg\`: pale sand dunes below pink lit desert mountains at dusk. By Bureau of Land Management - Utah/Bob Wick, Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Utah_Dunes_Landscape_-_West_Desert_District.jpg
- \`images/tiles.jpg\`: blue and white azulejo tiles with a repeating floral pattern, flat on. By Prburley, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Travessa_Couto_Fernandes_60_Centro_S%C3%A3o_Lu%C3%ADs_2025-6016_(pcorr,_crop).jpg
- \`images/ceiling.jpg\`: a ceiling of blue and gold zellige tiles radiating in a geometric star. By Pentocelo, CC BY 3.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Roof_hafez_tomb.jpg
- \`images/corridor.jpg\`: black and white gallery corridor with a seated statue in a shaft of sun. By Wilfredor, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Pinacoteca_de_Sao_Paulo.jpg
- \`images/staircase.jpg\`: grand museum staircase with a winged statue and visitors, portrait. By Wilfredor, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Visitors_of_Louvre_and_Nike_of_Samothrace.jpg
`,
    },
    assets: ["images/cliffs.jpg", "images/lake.jpg", "images/fog.jpg", "images/dunes.jpg", "images/tiles.jpg", "images/ceiling.jpg", "images/corridor.jpg", "images/staircase.jpg"],
  },
  {
    id: "analytics-reporting-portal",
    title: "Analytics & Reporting Portal",
    label: "Reporting Portal - Prizm",
    category: 'template',
    description: "Data visualization template featuring interactive charts, reporting tables, date filters, export controls, and configurable dashboards.",
    tagline: "Reports with date ranges, comparisons, charts, tables and CSV export.",
    badge: "Template · HTML/CSS/JS",
    priceCents: 3000,
    priceDisplay: '$30',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ["HTML5", "CSS", "Vanilla JS", "SVG charts"],
    tags: ["analytics", "reports", "charts", "csv"],
    previewColors: ["#07618F", "#F4F7F9", "#121C23"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tidemark</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet" />
</head>
<body>
<a class="skip" href="#report">Skip to the report</a>
<header class="top">
  <a class="brand" href="#/traffic">
    <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7c2.5 0 2.5-5 5-5s2.5 10 5 10 2.5-10 5-10 2.5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
    Tidemark
  </a>
  <nav class="report-tabs" aria-label="Reports">
    <a href="#/traffic">Traffic</a>
    <a href="#/channels">Channels</a>
    <a href="#/pages">Pages</a>
  </nav>
</header>

<main id="report" class="main">
  <div class="controls">
    <div class="title-block">
      <h1 class="report-title">Traffic</h1>
      <p class="range-text" aria-live="polite"></p>
    </div>
    <div class="seg" role="group" aria-label="Date range">
      <button type="button" data-days="7">7 days</button>
      <button type="button" data-days="28">28 days</button>
      <button type="button" data-days="90">90 days</button>
      <button type="button" data-days="custom">Custom</button>
    </div>
    <div class="compare-wrap">
      <span class="seg-label" id="compare-label">Compare with</span>
      <div class="seg" role="group" aria-labelledby="compare-label">
        <button type="button" data-compare="previous">Previous period</button>
        <button type="button" data-compare="year">Last year</button>
        <button type="button" data-compare="none">Nothing</button>
      </div>
    </div>
    <button class="btn export" type="button">Download CSV</button>
  </div>
  <div class="custom" hidden>
    <div class="field"><label for="from">From</label><input id="from" type="date" name="from" /></div>
    <div class="field"><label for="to">To</label><input id="to" type="date" name="to" /></div>
    <button class="btn btn-primary" type="button" data-apply>Show these dates</button>
    <p class="custom-msg" role="alert"></p>
  </div>

  <!-- Figures, the tide chart and its table, and the breakdown are drawn by app.js for the chosen range -->
  <dl class="figures" aria-label="Totals"></dl>

  <section class="tide" aria-labelledby="tide-title">
    <div class="tide-head">
      <h2 id="tide-title" class="tide-title"></h2>
      <p class="tide-sub"></p>
    </div>
    <div class="tide-frame">
      <div class="tide-plot"></div>
      <div class="tide-tip" hidden></div>
    </div>
    <div class="tide-table"></div>
  </section>

  <div class="split">
    <section class="panel" aria-labelledby="bars-title">
      <h2 id="bars-title"></h2>
      <ul class="bars"></ul>
    </section>
    <section class="panel" aria-labelledby="table-title">
      <h2 id="table-title"></h2>
      <div id="side-table"></div>
    </section>
  </div>
  <p class="sample-note">Sample data. Connect your own in <code>app.js</code>.</p>
</main>
</body>
</html>`,
      "styles.css": `*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
[hidden] { display: none !important; }
body { margin: 0; }
img { display: block; max-width: 100%; height: auto; }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Tidemark. Concept: traffic read like a tide table: when it runs high, when it runs low, and against the last tide.
   Chart-paper greys with one sea-blue ink. The previous period is the faint tide behind the line, and each week's
   high and low are written on the water in italic, the way soundings sit on a nautical chart. Change the tokens to rebrand. */
:root {
  --pz-bg: #f4f7f9;
  --pz-surface: #fcfefe;
  --pz-raised: #e9eef0;
  --pz-border: rgb(18 28 35 / 0.1);
  --pz-field: #8d9398;
  --pz-text: #121c23;
  --pz-secondary: #4d5459;
  --pz-muted: #646a6e;
  --pz-accent: #07618f;
  --pz-on-accent: #ffffff;
  --pz-focus: #07618f;
  --pz-water: #508db7;
  --pz-tide: #daebf7;
  --pz-tide-edge: #a4c2d8;
  --pz-success: #236e44;
  --pz-danger: #a43c33;
  --pz-warning: #845a0f;
  --pz-info: #07618f;
  --pz-radius: 6px;
  --pz-radius-card: 10px;
  --pz-ring: 0 0 0 1px var(--pz-border);
  --pz-shadow: 0 0 0 1px rgb(18 28 35 / 0.06), 0 2px 4px rgb(18 28 35 / 0.06), 0 12px 28px -6px rgb(18 28 35 / 0.16);
  --pz-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pz-font: "Schibsted Grotesk", system-ui, sans-serif;
  --pz-mono: ui-monospace, Menlo, Consolas, monospace;
  color-scheme: light;
}

body { background: var(--pz-bg); color: var(--pz-text); font: 400 14px/1.5 var(--pz-font); -webkit-font-smoothing: antialiased; }
h1, h2, p { margin: 0; }
h1, h2 { font-weight: 600; line-height: 1.2; overflow-wrap: break-word; min-width: 0; }
code { font-family: var(--pz-mono); font-size: 0.9em; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 30; padding: 8px 14px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-surface); }
.skip:focus { top: 12px; }

/* Header: the brand and the three reports */
.top { display: flex; flex-wrap: wrap; align-items: stretch; gap: 0 32px; padding: 0 clamp(16px, 3vw, 40px); background: var(--pz-surface); border-bottom: 1px solid var(--pz-border); }
.brand { display: inline-flex; align-items: center; gap: 10px; min-height: 56px; color: var(--pz-text); font-size: 18px; font-weight: 600; text-decoration: none; }
.brand svg { color: var(--pz-accent); }
.report-tabs { display: flex; }
.report-tabs a { display: flex; align-items: center; min-height: 44px; padding: 0 12px; color: var(--pz-secondary); font-weight: 500; text-decoration: none; box-shadow: inset 0 -2px 0 transparent; }
.report-tabs a[aria-current="page"] { color: var(--pz-text); box-shadow: inset 0 -2px 0 var(--pz-text); }

/* Controls */
.main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; width: min(100% - 32px, 80rem); margin: 0 auto; padding: 32px 0 64px; }
.controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px 20px; }
.title-block { margin-right: auto; }
.report-title { font-size: 28px; letter-spacing: -0.01em; }
.range-text { margin-top: 6px; color: var(--pz-secondary); }
.btn, .pz-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 18px; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); font-weight: 500; cursor: pointer; transition: transform 150ms var(--pz-ease), background-color 150ms ease; }
.btn:active, .pz-btn:active { transform: scale(0.97); }
.pz-btn-small { min-height: 32px; padding: 0 10px; }
.pz-btn:disabled { opacity: 0.5; cursor: default; transform: none; }
.btn-primary { border-color: transparent; background: var(--pz-accent); color: var(--pz-on-accent); }
.seg { display: inline-flex; flex-wrap: nowrap; width: fit-content; max-width: 100%; overflow-x: auto; gap: 2px; padding: 2px; border-radius: calc(var(--pz-radius) + 2px); background: var(--pz-raised); scrollbar-width: none; }
.seg button { flex: none; min-height: 34px; padding: 0 14px; border: 0; border-radius: var(--pz-radius); background: transparent; color: var(--pz-secondary); font-weight: 500; cursor: pointer; }
.seg [aria-pressed="true"] { background: var(--pz-surface); color: var(--pz-text); box-shadow: var(--pz-ring), 0 1px 2px rgb(18 28 35 / 0.08); }
.compare-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; }
.seg-label { flex: none; color: var(--pz-secondary); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover, .pz-btn:hover { background: var(--pz-raised); }
  .btn-primary:hover { background: color-mix(in oklch, var(--pz-accent) 86%, var(--pz-text)); }
  .seg button:hover, .report-tabs a:hover { color: var(--pz-text); }
}
.custom { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 16px; padding: 16px 20px; border-radius: var(--pz-radius-card); background: var(--pz-surface); box-shadow: var(--pz-ring); }
.custom[hidden] { display: none; }
.field { display: grid; gap: 6px; }
.field label { font-weight: 500; }
.field input { min-height: 40px; padding: 0 12px; border: 1px solid var(--pz-field); border-radius: var(--pz-radius); background: var(--pz-surface); }
.custom-msg { flex-basis: 100%; color: var(--pz-danger); }
.custom-msg:empty { display: none; }

/* Figures */
.figures { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; margin: 8px 0 0; }
.figures div { display: grid; gap: 8px; align-content: start; }
.figures dt { color: var(--pz-secondary); font-weight: 500; }
.figures dd { margin: 0; }
.figures .value { font-size: 28px; font-weight: 500; line-height: 1.1; letter-spacing: -0.01em; }
.figures .note { color: var(--pz-muted); }
.up { color: var(--pz-success); }
.down { color: var(--pz-danger); }
.flat { color: var(--pz-muted); }

/* The tide: this period's line over the earlier period's water, highs and lows written on it */
.tide { padding: 24px 24px 12px; border-radius: var(--pz-radius-card); background: var(--pz-surface); box-shadow: var(--pz-ring); }
.tide-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 16px; margin-bottom: 8px; }
.tide-title, .panel h2 { font-size: 18px; }
.tide-sub { color: var(--pz-muted); }
.tide-frame { position: relative; }
.tide-plot { touch-action: pan-y; }
.tide-plot svg { display: block; overflow: visible; }
.t-grid { stroke: var(--pz-border); }
.t-axis { fill: var(--pz-muted); font-size: 12px; }
.t-then { fill: var(--pz-tide); }
.t-then-edge { fill: none; stroke: var(--pz-tide-edge); stroke-width: 1.25; }
.t-now { fill: none; stroke: var(--pz-accent); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.t-band { fill: var(--pz-raised); opacity: 0; }
.t-band.on { opacity: 0.8; }
.mk line { stroke: var(--pz-text); stroke-width: 1.5; }
.mk text { fill: var(--pz-secondary); font-size: 12px; font-style: italic; text-anchor: middle; paint-order: stroke; stroke: var(--pz-surface); stroke-width: 3px; stroke-linejoin: round; }
.mk.on text { fill: var(--pz-text); font-weight: 600; }
.mk.on line { stroke-width: 2.5; }
.t-cross { stroke: var(--pz-text); stroke-opacity: 0.25; }
.t-dot { fill: var(--pz-surface); stroke: var(--pz-accent); stroke-width: 2; }
.tide-tip { position: absolute; z-index: 2; padding: 8px 12px; border-radius: var(--pz-radius); background: var(--pz-text); color: var(--pz-surface); font-size: 13px; line-height: 1.45; white-space: nowrap; pointer-events: none; }
.tide-tip .then { color: color-mix(in oklch, var(--pz-surface) 72%, var(--pz-text)); }

/* Highs and lows: a tide table. Wide enough, its columns sit exactly under their week of the chart. */
.tide-table { overflow-x: auto; }
/* Tabular figures only where numbers stack in columns: this face widens its commas in tabular mode */
.tide-table, .t-axis, .mk text, .b-val, .panel .dt { font-variant-numeric: tabular-nums; }
.tide-table table { min-width: 100%; border-collapse: collapse; }
.tide-table.aligned table { min-width: 0; table-layout: fixed; }
.tide-table th, .tide-table td { padding: 8px; border-top: 1px solid var(--pz-border); text-align: left; white-space: nowrap; }
.tide-table:not(.aligned) th, .tide-table:not(.aligned) td { min-width: 96px; }
.tide-table thead th { border-top: 0; color: var(--pz-muted); font-size: 12px; font-weight: 400; }
.tide-table thead td { border-top: 0; }
.tide-table tbody th { color: var(--pz-secondary); font-weight: 500; }
.tide-table .d { margin-right: 6px; color: var(--pz-muted); font-size: 12px; }
.tide-table .on { background: var(--pz-raised); }

/* Breakdown and table */
.split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 24px; align-items: start; }
.panel { padding: 24px; border-radius: var(--pz-radius-card); background: var(--pz-surface); box-shadow: var(--pz-ring); }
.panel h2 { margin-bottom: 16px; }
.bars { display: grid; gap: 12px; margin: 0; padding: 0; list-style: none; }
.bars li { display: grid; grid-template-columns: minmax(0, 11rem) minmax(0, 1fr) 6ch; align-items: center; gap: 12px; }
.b-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.b-fill { display: block; height: 8px; border-radius: 2px; background: var(--pz-water); }
.b-val { text-align: right; font-weight: 500; }
/* The Prizm data table: rules start with .panel so they win over its own styles, which load later */
.panel .dt-toolbar { display: none; }
.panel .one-page .dt-footer { display: none; }
.panel .dt-scroll { border-radius: var(--pz-radius); }
.panel .dt th { background: var(--pz-surface); color: var(--pz-secondary); font-weight: 500; }
.tn-region .tn { border-left-width: 1px; }
.sample-note { color: var(--pz-muted); }

@media (max-width: 960px) {
  .split { grid-template-columns: minmax(0, 1fr); }
  .figures { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 560px) {
  .tide { padding: 20px 16px 8px; }
  .compare-wrap { flex-wrap: wrap; }
  input { font-size: 16px; }
}

/* From the Prizm component "advanced-data-table" */
/* Toolbar, table, pager */
.dt { display: grid; gap: 12px; }
.dt-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dt-search {
  flex: 1 1 14rem;
  padding: 8px 10px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
}
.dt-columns { position: relative; }
.dt-columns-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 10;
  min-width: 12rem;
  padding: 8px;
  display: grid;
  gap: 2px;
  background: var(--pz-surface);
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
}
.dt-columns-menu label { display: flex; gap: 8px; align-items: center; padding: 4px 6px; border-radius: 4px; cursor: pointer; }
.dt-columns-menu label:hover { background: var(--pz-raised); }
.dt-scroll { overflow-x: auto; border: 1px solid var(--pz-border); border-radius: var(--pz-radius); background: var(--pz-surface); }
.dt table { width: 100%; border-collapse: collapse; font-size: 0.9375rem; }
.dt th, .dt td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--pz-border); }
.dt th { font-weight: 600; background: var(--pz-raised); white-space: nowrap; }
.dt tbody tr:last-child td { border-bottom: 0; }
.dt tbody tr[aria-selected="true"] { background: color-mix(in srgb, var(--pz-accent) 12%, transparent); }
.dt td.dt-num, .dt th.dt-num { text-align: right; font-variant-numeric: tabular-nums; }
.dt-sort {
  all: unset;
  cursor: pointer;
  display: inline-flex;
  gap: 4px;
  align-items: center;
  border-radius: 4px;
}
.dt-sort:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.dt-sort svg { opacity: 0.35; }
th[aria-sort] .dt-sort svg { opacity: 1; }
th[aria-sort="descending"] .dt-sort svg { transform: rotate(180deg); }
.dt-check { width: 1%; }
.dt-check input { width: 16px; height: 16px; accent-color: var(--pz-accent); }
.dt-empty { text-align: center; color: var(--pz-muted); padding: 32px 12px; }
.dt-footer { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; font-size: 0.875rem; color: var(--pz-muted); }
.dt-pager { display: flex; gap: 6px; align-items: center; }
.dt-sizes { display: flex; gap: 4px; align-items: center; }
.dt-sizes button[aria-pressed="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-color: var(--pz-accent); }
/* Narrow screens: every row becomes a card with labelled values */
@media (max-width: 640px) {
  .dt thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .dt table, .dt tbody, .dt tr, .dt td { display: block; }
  .dt tr { border-bottom: 1px solid var(--pz-border); padding: 8px 0; }
  .dt td { border: 0; padding: 4px 12px; display: grid; grid-template-columns: 8rem minmax(0, 1fr); gap: 8px; text-align: left; }
  .dt td.dt-num { text-align: left; }
  .dt td::before { content: attr(data-label); color: var(--pz-muted); font-size: 0.8125rem; }
  .dt td.dt-check::before { content: none; }
}
/* From the Prizm component "notification-toast-system" */
/* Stack container: fixed to a corner, newest on top */
.tn-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.tn-region {
  position: fixed;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(24rem, calc(100vw - 32px));
  pointer-events: none;
}
.tn-region[data-position^="top"] { top: 16px; }
.tn-region[data-position^="bottom"] { bottom: 16px; flex-direction: column-reverse; }
.tn-region[data-position$="right"] { right: 16px; }
.tn-region[data-position$="left"] { left: 16px; }
.tn-region[data-position$="center"] { left: 50%; translate: -50% 0; }
.tn {
  pointer-events: auto;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 12px 12px 12px 14px;
  background: var(--pz-surface);
  color: var(--pz-text);
  border: 1px solid var(--pz-border);
  border-left: 4px solid var(--tn-tone);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: tn-in 220ms var(--pz-ease);
}
.tn[data-leaving] { animation: tn-out 180ms ease-in forwards; }
.tn-success { --tn-tone: var(--pz-success); }
.tn-info { --tn-tone: var(--pz-info); }
.tn-warning { --tn-tone: var(--pz-warning); }
.tn-error { --tn-tone: var(--pz-danger); }
.tn-icon { width: 20px; height: 20px; color: var(--tn-tone); margin-top: 1px; }
.tn-title { margin: 0; font-weight: 600; }
.tn-message { margin: 2px 0 0; color: var(--pz-muted); font-size: 0.9375rem; overflow-wrap: anywhere; }
.tn-action { margin-top: 8px; }
.tn-close {
  border: 0;
  background: transparent;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--pz-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
}
.tn-close:hover { background: var(--pz-raised); color: var(--pz-text); }
/* Shrinking bar shows time left; it stops while the toast is hovered or focused */
.tn-timer {
  grid-column: 1 / -1;
  height: 2px;
  background: var(--tn-tone);
  transform-origin: left;
  animation: tn-timer linear forwards;
  opacity: 0.6;
}
.tn[data-paused] .tn-timer { animation-play-state: paused; }
@keyframes tn-in { from { opacity: 0; transform: translateY(-8px) scale(0.98); } }
@keyframes tn-out { to { opacity: 0; transform: translateX(24px); } }
@keyframes tn-timer { to { transform: scaleX(0); } }`,
      "app.js": `// From the Prizm component "advanced-data-table" (its demo removed)
// Advanced Data Table - Prizm
// PrizmDataTable.create(root, { columns, rows, pageSize, selectable, rowId, onSelectionChange })
// PrizmDataTable.query(rows, state, columns) is the pure filter/sort/page step, usable on a server too.
(function () {
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  /** Filters (all visible columns, case-insensitive), sorts and slices one page. */
  function query(rows, state, columns) {
    const needle = (state.filter || '').trim().toLowerCase();
    const searchable = columns.filter((c) => !state.hidden?.includes(c.key));
    let out = needle ? rows.filter((r) => searchable.some((c) => String(c.text ? c.text(r[c.key], r) : r[c.key] ?? '').toLowerCase().includes(needle))) : rows.slice();
    const col = columns.find((c) => c.key === state.sortKey);
    if (col) {
      const dir = state.sortDir === 'desc' ? -1 : 1;
      const cmp = col.compare || ((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a ?? ''), String(b ?? ''))));
      // Stable sort: equal values keep their original order
      out = out.map((r, i) => [r, i]).sort((x, y) => cmp(x[0][col.key], y[0][col.key]) * dir || x[1] - y[1]).map((x) => x[0]);
    }
    const total = out.length;
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    const page = Math.min(Math.max(1, state.page), pages);
    return { rows: out.slice((page - 1) * state.pageSize, page * state.pageSize), total, pages, page, all: out };
  }

  const ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

  function create(root, options) {
    const columns = options.columns;
    const rowId = options.rowId || ((r) => r.id);
    const sizes = options.pageSizes || [5, 10, 25];
    let rows = options.rows || [];
    const state = { filter: '', sortKey: options.sortKey || null, sortDir: options.sortDir || 'asc', page: 1, pageSize: options.pageSize || sizes[1] || 10, hidden: columns.filter((c) => c.hidden).map((c) => c.key) };
    const selected = new Set();
    const uid = \`dt\${Math.random().toString(36).slice(2, 8)}\`;

    root.innerHTML = \`
      <div class="dt">
        <div class="dt-toolbar">
          <label class="pz-visually-hidden" for="\${uid}-q">Filter rows</label>
          <input id="\${uid}-q" class="dt-search" type="search" placeholder="Filter rows" autocomplete="off">
          <div class="dt-columns">
            <button type="button" class="pz-btn" aria-expanded="false" aria-controls="\${uid}-cols">Columns</button>
            <div class="dt-columns-menu" id="\${uid}-cols" hidden></div>
          </div>
        </div>
        <div class="dt-scroll"><table aria-describedby="\${uid}-info"><thead></thead><tbody></tbody></table></div>
        <div class="dt-footer">
          <span id="\${uid}-info" aria-live="polite"></span>
          <div class="dt-sizes" role="group" aria-label="Rows per page">Rows \${sizes.map((n) => \`<button type="button" class="pz-btn pz-btn-small" data-size="\${n}">\${n}</button>\`).join('')}</div>
          <div class="dt-pager">
            <button type="button" class="pz-btn pz-btn-small" data-page="prev">Previous</button>
            <span class="dt-page"></span>
            <button type="button" class="pz-btn pz-btn-small" data-page="next">Next</button>
          </div>
        </div>
      </div>\`;
    const $ = (s) => root.querySelector(s);
    const thead = $('thead');
    const tbody = $('tbody');
    const menuBtn = $('.dt-columns button');
    const menu = $('.dt-columns-menu');

    menu.innerHTML = columns.map((c) => \`<label><input type="checkbox" value="\${escapeHtml(c.key)}"\${c.hidden ? '' : ' checked'}> \${escapeHtml(c.label)}</label>\`).join('');

    function render() {
      const visible = columns.filter((c) => !state.hidden.includes(c.key));
      const result = query(rows, state, columns);
      state.page = result.page;
      const pageIds = result.rows.map(rowId);
      const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
      const someOnPage = pageIds.some((id) => selected.has(id));
      thead.innerHTML = \`<tr>\${options.selectable ? \`<th class="dt-check"><input type="checkbox" aria-label="Select all rows on this page"\${allOnPage ? ' checked' : ''}></th>\` : ''}\${visible
        .map((c) => {
          const sorted = state.sortKey === c.key ? \` aria-sort="\${state.sortDir === 'asc' ? 'ascending' : 'descending'}"\` : '';
          const cls = c.type === 'number' ? ' class="dt-num"' : '';
          const label = escapeHtml(c.label);
          return c.sortable === false ? \`<th scope="col"\${cls}>\${label}</th>\` : \`<th scope="col"\${cls}\${sorted}><button type="button" class="dt-sort" data-key="\${escapeHtml(c.key)}">\${label}\${ARROW}</button></th>\`;
        })
        .join('')}</tr>\`;
      const head = thead.querySelector('.dt-check input');
      if (head) head.indeterminate = someOnPage && !allOnPage;
      tbody.innerHTML = result.rows.length
        ? result.rows
            .map((r) => {
              const id = rowId(r);
              const on = selected.has(id);
              return \`<tr\${options.selectable ? \` aria-selected="\${on}"\` : ''} data-id="\${escapeHtml(id)}">\${options.selectable ? \`<td class="dt-check"><input type="checkbox" aria-label="Select row"\${on ? ' checked' : ''}></td>\` : ''}\${visible
                .map((c) => \`<td data-label="\${escapeHtml(c.label)}"\${c.type === 'number' ? ' class="dt-num"' : ''}>\${c.render ? c.render(r[c.key], r) : escapeHtml(r[c.key])}</td>\`)
                .join('')}</tr>\`;
            })
            .join('')
        : \`<tr><td class="dt-empty" colspan="\${visible.length + (options.selectable ? 1 : 0)}">No rows match "\${escapeHtml(state.filter)}"</td></tr>\`;
      const first = result.total ? (result.page - 1) * state.pageSize + 1 : 0;
      $(\`#\${uid}-info\`).textContent = \`\${first} to \${first + result.rows.length - (result.total ? 1 : 0)} of \${result.total} rows\${selected.size ? \`, \${selected.size} selected\` : ''}\`;
      $('.dt-page').textContent = \`Page \${result.page} of \${result.pages}\`;
      $('[data-page="prev"]').disabled = result.page <= 1;
      $('[data-page="next"]').disabled = result.page >= result.pages;
      for (const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === state.pageSize));
      api.state = { ...state, total: result.total, pages: result.pages };
    }

    const emitSelection = () => options.onSelectionChange?.(rows.filter((r) => selected.has(rowId(r))));

    $(\`#\${uid}-q\`).addEventListener('input', (e) => {
      state.filter = e.target.value;
      state.page = 1;
      render();
    });
    thead.addEventListener('click', (e) => {
      const btn = e.target.closest('.dt-sort');
      if (!btn) return;
      // Click cycles ascending, descending, unsorted
      if (state.sortKey !== btn.dataset.key) [state.sortKey, state.sortDir] = [btn.dataset.key, 'asc'];
      else if (state.sortDir === 'asc') state.sortDir = 'desc';
      else state.sortKey = null;
      render();
      thead.querySelector(\`[data-key="\${CSS.escape(btn.dataset.key)}"]\`)?.focus();
    });
    root.addEventListener('change', (e) => {
      const box = e.target;
      if (box.closest('.dt-columns-menu')) {
        state.hidden = [...menu.querySelectorAll('input:not(:checked)')].map((i) => i.value);
        // At least one column always stays visible
        if (state.hidden.length === columns.length) {
          box.checked = true;
          state.hidden = state.hidden.filter((k) => k !== box.value);
        }
        render();
        return;
      }
      if (!box.matches('.dt-check input')) return;
      const tr = box.closest('tr');
      if (tr.parentElement === thead) {
        for (const r of query(rows, state, columns).rows) box.checked ? selected.add(rowId(r)) : selected.delete(rowId(r));
      } else {
        const id = rows.map(rowId).find((x) => String(x) === tr.dataset.id);
        box.checked ? selected.add(id) : selected.delete(id);
      }
      render();
      emitSelection();
    });
    root.addEventListener('click', (e) => {
      // Only this table's own buttons: closest() alone also finds a data-page on the page around the table
      const pageBtn = e.target.closest('button[data-page]');
      if (pageBtn && root.contains(pageBtn)) {
        state.page += pageBtn.dataset.page === 'next' ? 1 : -1;
        render();
      }
      const sizeBtn = e.target.closest('button[data-size]');
      if (sizeBtn && root.contains(sizeBtn)) {
        state.pageSize = Number(sizeBtn.dataset.size);
        state.page = 1;
        render();
      }
    });
    // Column menu: a disclosure that closes on Escape and outside clicks
    const setMenu = (open) => {
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', () => setMenu(menu.hidden));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (!menu.hidden && !e.target.closest('.dt-columns')) setMenu(false);
    });

    const api = {
      state: null,
      setRows(next) {
        rows = next;
        for (const id of [...selected]) if (!rows.some((r) => rowId(r) === id)) selected.delete(id);
        render();
      },
      get selected() { return rows.filter((r) => selected.has(rowId(r))); },
      clearSelection() { selected.clear(); render(); emitSelection(); },
      sort(key, dir = 'asc') { state.sortKey = key; state.sortDir = dir; render(); },
      filter(text) { state.filter = text; state.page = 1; $(\`#\${uid}-q\`).value = text; render(); },
      goTo(page) { state.page = page; render(); },
    };
    render();
    return api;
  }

  window.PrizmDataTable = { create, query };
})();
// From the Prizm component "notification-toast-system" (its demo removed)
// Notification & Toast System - Prizm
// PrizmToast.show({ type, title, message, duration, action }) returns an id; dismiss(id) and clear() remove toasts.
(function () {
  const ICONS = {
    success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    warning: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  };
  const options = { position: 'top-right', max: 4, duration: 5000 };
  const toasts = new Map();
  let polite;
  let assertive;
  let region;
  let seq = 0;

  // Two live regions: errors and warnings interrupt, the rest wait their turn
  function ensureRegions() {
    if (region?.isConnected) return;
    region = document.createElement('section');
    region.className = 'tn-region';
    region.setAttribute('aria-label', 'Notifications');
    region.dataset.position = options.position;
    polite = document.createElement('div');
    polite.className = 'pz-visually-hidden';
    polite.setAttribute('role', 'status');
    assertive = document.createElement('div');
    assertive.className = 'pz-visually-hidden';
    assertive.setAttribute('role', 'alert');
    document.body.append(region, polite, assertive);
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function configure(next) {
    Object.assign(options, next);
    if (region) region.dataset.position = options.position;
  }

  function show(input) {
    const t = typeof input === 'string' ? { message: input } : { ...input };
    const type = ICONS[t.type] ? t.type : 'info';
    // Errors stay until dismissed unless a duration is given
    const duration = t.duration ?? (type === 'error' ? 0 : options.duration);
    ensureRegions();
    const id = t.id || \`toast-\${++seq}\`;
    if (toasts.has(id)) dismiss(id, true);
    const el = document.createElement('div');
    el.className = \`tn tn-\${type}\`;
    el.dataset.id = id;
    el.innerHTML = \`
      <svg class="tn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${ICONS[type]}</svg>
      <div>
        \${t.title ? \`<p class="tn-title">\${escapeHtml(t.title)}</p>\` : ''}
        \${t.message ? \`<p class="tn-message">\${escapeHtml(t.message)}</p>\` : ''}
        \${t.action ? \`<button type="button" class="pz-btn pz-btn-small tn-action">\${escapeHtml(t.action.label)}</button>\` : ''}
      </div>
      <button type="button" class="tn-close" aria-label="Dismiss notification">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      \${duration ? \`<div class="tn-timer" style="animation-duration:\${duration}ms"></div>\` : ''}\`;
    const record = { el, remaining: duration, started: 0, timer: 0, onDismiss: t.onDismiss };
    toasts.set(id, record);
    region.prepend(el);
    (type === 'error' || type === 'warning' ? assertive : polite).textContent = [t.title, t.message].filter(Boolean).join('. ');

    el.querySelector('.tn-close').addEventListener('click', () => dismiss(id));
    el.querySelector('.tn-action')?.addEventListener('click', () => {
      t.action.onClick?.();
      dismiss(id);
    });
    // Reading time: the countdown pauses on hover and keyboard focus
    const pause = () => {
      if (!record.timer) return;
      clearTimeout(record.timer);
      record.timer = 0;
      record.remaining -= Date.now() - record.started;
      el.dataset.paused = '';
    };
    const resume = () => {
      if (!duration || record.timer || el.matches(':hover, :focus-within')) return;
      delete el.dataset.paused;
      record.started = Date.now();
      record.timer = setTimeout(() => dismiss(id), Math.max(0, record.remaining));
    };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', () => setTimeout(resume));
    resume();

    // Over the limit: the oldest one goes
    const ids = [...toasts.keys()];
    if (ids.length > options.max) dismiss(ids[0]);
    return id;
  }

  function dismiss(id, instant) {
    const record = toasts.get(id);
    if (!record) return false;
    toasts.delete(id);
    clearTimeout(record.timer);
    const { el } = record;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce) el.remove();
    else {
      el.dataset.leaving = '';
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400); // in case animations are turned off
    }
    record.onDismiss?.(id);
    return true;
  }

  function clear() {
    for (const id of [...toasts.keys()]) dismiss(id, true);
    region?.querySelectorAll('.tn[data-leaving]').forEach((el) => el.remove()); // ones still animating out
  }

  // Escape closes the newest toast when focus is inside the stack
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && region?.contains(document.activeElement)) {
      const ids = [...toasts.keys()];
      if (ids.length) dismiss(ids[ids.length - 1]);
    }
  });

  window.PrizmToast = {
    show,
    dismiss,
    clear,
    configure,
    success: (title, message, opts) => show({ ...opts, type: 'success', title, message }),
    info: (title, message, opts) => show({ ...opts, type: 'info', title, message }),
    warning: (title, message, opts) => show({ ...opts, type: 'warning', title, message }),
    error: (title, message, opts) => show({ ...opts, type: 'error', title, message }),
    get active() { return [...toasts.keys()]; },
  };
})();

// Tidemark reports. Concept: traffic read like a tide table, when it runs high, when it runs low, against the last tide.
// Three reports over a date range, compared with an earlier period: figures, a tide chart with each week's high and low,
// a table of them set under the chart, a channel or page breakdown, and CSV export.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAY = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);
const noon = (s) => new Date(\`\${s}T12:00:00Z\`);
const fmt = (t, opts) => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
const fmtDate = (t) => fmt(t, { month: 'short', day: 'numeric', year: 'numeric' });
const num = (n) => Math.round(n).toLocaleString('en-US');
const pct = (n) => \`\${(n * 100).toFixed(1)}%\`;
const signed = (n) => (Math.abs(n) < 0.05 ? '0.0' : \`\${n > 0 ? '+' : '−'}\${Math.abs(n).toFixed(1)}\`);
const tone = (n) => (Math.abs(n) < 0.05 ? 'flat' : n > 0 ? 'up' : 'down'); // n in the units shown
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const f = (v) => Math.round(v * 10) / 10;

// Sample source: a repeatable number for every day and channel, with quiet weekends and slow growth.
// Replace getDay with a lookup into your own data (one row per day per channel).
const CHANNELS = ['Search', 'Direct', 'Social', 'Email', 'Referral'];
const PAGES = ['/', '/pricing', '/features', '/blog/launch-notes', '/docs/getting-started', '/about', '/blog/pricing-changes', '/careers', '/contact', '/docs/api'];
function noise(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
const EPOCH = Date.UTC(2024, 0, 1);
function getDay(date, channel) {
  const n = Math.round((date - EPOCH) / DAY);
  const ci = CHANNELS.indexOf(channel);
  const weekday = new Date(date).getUTCDay();
  const base = [520, 260, 180, 90, 70][ci] * (1 + n / 900);
  const weekly = weekday === 0 || weekday === 6 ? 0.62 : 1;
  const visits = base * weekly * (0.85 + noise(n * 7 + ci) * 0.3);
  const rate = [0.031, 0.044, 0.018, 0.062, 0.035][ci] * (0.8 + noise(n * 13 + ci) * 0.4);
  return { visits, signups: visits * rate };
}

// State, kept in the URL so a report can be shared: #/<report>?days=28&compare=previous or ?from=&to=
const REPORTS = { traffic: 'Traffic', channels: 'Channels', pages: 'Pages' };
let report = 'traffic';
let range = { days: 28 };
let compare = 'previous';
const today = new Date();
const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 12);

function period() {
  if (range.from) return { start: noon(range.from).getTime(), end: noon(range.to).getTime() };
  return { start: todayUtc - (range.days - 1) * DAY, end: todayUtc };
}
function earlier(p) {
  const len = Math.round((p.end - p.start) / DAY) + 1;
  // Last year means 52 weeks back, so weekdays line up
  if (compare === 'year') return { start: p.start - 364 * DAY, end: p.end - 364 * DAY };
  if (compare === 'previous') return { start: p.start - len * DAY, end: p.start - DAY };
  return null;
}
function days(p) {
  const out = [];
  for (let t = p.start; t <= p.end; t += DAY) out.push(t);
  return out;
}
function totals(p, channels = CHANNELS) {
  let visits = 0;
  let signups = 0;
  for (const t of days(p)) for (const c of channels) { const d = getDay(t, c); visits += d.visits; signups += d.signups; }
  return { visits, signups, rate: visits ? signups / visits : 0 };
}
// Long ranges are grouped by week so the chart stays readable
function series(p, pick) {
  const list = days(p);
  const step = list.length > 60 ? 7 : 1;
  const points = [];
  for (let i = 0; i < list.length; i += step) {
    const chunk = list.slice(i, i + step);
    points.push({ t: chunk[0], v: Math.round(chunk.reduce((sum, t) => sum + CHANNELS.reduce((s, c) => s + pick(getDay(t, c)), 0), 0)) });
  }
  return { points, step };
}
// Highs and lows: one pair per week of daily figures, or per four weeks once the chart counts weeks.
// A short last stretch (under half a window) joins the one before, so every column has a real high and low.
function tides(points, step) {
  const size = step === 1 ? 7 : 4;
  const windows = [];
  // Daily weeks run Monday to Sunday, so a weekend's quiet stays inside one week
  for (let i = 0; i < points.length; i++) {
    const fresh = step === 1 ? new Date(points[i].t).getUTCDay() === 1 : i % size === 0;
    if (!windows.length || fresh) windows.push({ start: i, end: i }); else windows[windows.length - 1].end = i;
  }
  const short = (w) => w.end - w.start + 1 < Math.ceil(size / 2);
  if (windows.length > 1 && short(windows[0])) windows[1].start = windows.shift().start;
  if (windows.length > 1 && short(windows[windows.length - 1])) windows[windows.length - 2].end = windows.pop().end;
  return windows.map((w) => {
    let hi = w.start;
    let lo = w.start;
    for (let i = w.start; i <= w.end; i++) {
      if (points[i].v > points[hi].v) hi = i;
      if (points[i].v < points[lo].v) lo = i;
    }
    return { ...w, hi, lo };
  });
}

// A smooth line through the points that never overshoots them (monotone cubic), so a high on the chart is the real high
function smooth(pts) {
  const n = pts.length;
  if (n === 1) return \`M\${pts[0][0]},\${pts[0][1]}h0.01\`;
  if (n === 2) return \`M\${pts[0][0]},\${pts[0][1]}L\${pts[1][0]},\${pts[1][1]}\`;
  const m = [];
  for (let i = 0; i < n - 1; i++) m.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    if (a * a + b * b > 9) { const k = 3 / Math.hypot(a, b); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = \`M\${pts[0][0]},\${pts[0][1]}\`;
  for (let i = 0; i < n - 1; i++) {
    const h = (pts[i + 1][0] - pts[i][0]) / 3;
    d += \`C\${f(pts[i][0] + h)},\${f(pts[i][1] + t[i] * h)} \${f(pts[i + 1][0] - h)},\${f(pts[i + 1][1] - t[i + 1] * h)} \${pts[i + 1][0]},\${pts[i + 1][1]}\`;
  }
  return d;
}

// The tide chart. Each point sits in the middle of its own slot, so the table's columns can line up under the weeks.
const plot = document.querySelector('.tide-plot');
const tip = document.querySelector('.tide-tip');
const tideTable = document.querySelector('.tide-table');
const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000];
let view = null; // what the chart shows
let geo = null; // where it was drawn, for the pointer
function drawTide() {
  const W = plot.clientWidth;
  if (!view || !W) return;
  const { now, then, step } = view;
  const n = now.length;
  const H = W < 560 ? 220 : 280;
  const L = 48;
  const R = 8;
  const T = 28;
  const slot = (W - L - R) / n;
  const marks = tides(now, step);
  const aligned = marks.length > 1 && Math.min(...marks.map((m) => (m.end - m.start + 1) * slot)) >= 88;
  const B = aligned ? 8 : 28; // aligned, the table's dates are the axis
  const top = Math.max(...now.map((p) => p.v), ...(then || []).map((p) => p.v), 1);
  const yStep = STEPS.find((s) => top / s <= 4) || STEPS[STEPS.length - 1];
  const yMax = Math.ceil((top * 1.08) / yStep) * yStep;
  const x = (i) => f(L + (i + 0.5) * slot);
  const y = (v) => f(T + (1 - v / yMax) * (H - T - B));
  const short = (v) => (v >= 10000 ? \`\${v / 1000}k\` : num(v));
  const placed = [];
  let svg = marks.map((m, j) => \`<rect class="t-band" data-w="\${j}" x="\${f(L + m.start * slot)}" y="\${T}" width="\${f((m.end - m.start + 1) * slot)}" height="\${H - T - B}"/>\`).join('');
  for (let v = 0; v <= yMax; v += yStep) svg += \`<line class="t-grid" x1="\${L}" x2="\${W - R}" y1="\${y(v)}" y2="\${y(v)}"/><text class="t-axis" x="\${L - 8}" y="\${y(v) + 4}" text-anchor="end">\${short(v)}</text>\`;
  if (then && then.length) {
    const pts = then.map((p, i) => [x(i), y(p.v)]);
    const edge = smooth(pts);
    svg += \`<path class="t-then" d="\${edge}L\${pts[pts.length - 1][0]},\${y(0)}L\${pts[0][0]},\${y(0)}Z"/><path class="t-then-edge" d="\${edge}"/>\`;
  }
  svg += \`<path class="t-now" d="\${smooth(now.map((p, i) => [x(i), y(p.v)]))}"/>\`;
  // Water marks: a short line just off the crest or trough, and the figure beyond it
  const mark = (i, kind, j) => {
    const px = x(i);
    const py = y(now[i].v);
    const ty = kind === 'hi' ? py - 5 : py + 5;
    const lx = Math.min(Math.max(px, L + 18), W - R - 18);
    return \`<g class="mk" data-w="\${j}"><line x1="\${px - 6}" x2="\${px + 6}" y1="\${ty}" y2="\${ty}"/><text x="\${lx}" y="\${kind === 'hi' ? ty - 6 : ty + 15}">\${num(now[i].v)}</text></g>\`;
  };
  marks.forEach((m, j) => { svg += mark(m.hi, 'hi', j) + (m.lo !== m.hi ? mark(m.lo, 'lo', j) : ''); });
  // Two figures that would touch: the later one moves a line further from the water
  svg = svg.replace(/<text x="([\\d.]+)" y="([\\d.]+)">/g, (all, tx, ty) => {
    const near = placed.find((p) => Math.abs(p.x - tx) < 44 && Math.abs(p.y - ty) < 14);
    const ny = near ? (Number(ty) > near.y ? near.y + 14 : near.y - 14) : Number(ty);
    placed.push({ x: Number(tx), y: ny });
    return \`<text x="\${tx}" y="\${f(ny)}">\`;
  });
  if (!aligned) {
    let every = n <= 7 ? 1 : step === 1 ? 7 : 4;
    while (every * slot < 64) every *= 2;
    for (let i = 0; i < n; i += every) svg += \`<text class="t-axis" x="\${x(i)}" y="\${H - 8}" text-anchor="middle">\${n <= 7 ? fmt(now[i].t, { weekday: 'short' }) : fmt(now[i].t, { month: 'short', day: 'numeric' })}</text>\`;
  }
  plot.innerHTML = \`<svg width="\${W}" height="\${H}" viewBox="0 0 \${W} \${H}" role="img" aria-label="\${esc(view.summary)}">\${svg}<line class="t-cross" y1="\${T}" y2="\${H - B}" visibility="hidden"/><circle class="t-dot" r="4" visibility="hidden"/></svg>\`;
  geo = { L, W, H, slot, x, y, n, marks };
  renderTideTable(L, slot, marks, aligned);
}

function renderTideTable(L, slot, marks, aligned) {
  const { now, step } = view;
  const when = (i) => (step === 1 ? fmt(now[i].t, { weekday: 'short' }) : fmt(now[i].t, { month: 'short', day: 'numeric' }));
  const cell = (i, j) => \`<td data-w="\${j}"><span class="d">\${when(i)}</span>\${num(now[i].v)}</td>\`;
  const cols = aligned ? \`<colgroup><col style="width:\${L}px">\${marks.map((m) => \`<col style="width:\${f((m.end - m.start + 1) * slot)}px">\`).join('')}</colgroup>\` : '';
  tideTable.classList.toggle('aligned', aligned);
  tideTable.innerHTML = \`<table\${aligned ? \` style="width:\${f(L + now.length * slot)}px"\` : ''}>
    <caption class="pz-visually-hidden">\${step === 1 ? 'Highest and lowest day of each week' : 'Highest and lowest week of each four weeks'}</caption>\${cols}
    <thead><tr><td></td>\${marks.map((m, j) => \`<th scope="col" data-w="\${j}">\${fmt(now[m.start].t, { month: 'short', day: 'numeric' })}</th>\`).join('')}</tr></thead>
    <tbody>
      <tr><th scope="row">High</th>\${marks.map((m, j) => cell(m.hi, j)).join('')}</tr>
      <tr><th scope="row">Low</th>\${marks.map((m, j) => (m.lo !== m.hi ? cell(m.lo, j) : \`<td data-w="\${j}"><span class="d">Same</span></td>\`)).join('')}</tr>
    </tbody></table>\`;
}

// A week in the table and its stretch of the chart light up together
function highlight(j) {
  for (const el of document.querySelectorAll('.tide [data-w]')) el.classList.toggle('on', j !== null && el.dataset.w === String(j));
}
tideTable.addEventListener('pointerover', (e) => {
  const c = e.target.closest('[data-w]');
  highlight(c ? Number(c.dataset.w) : null);
});
tideTable.addEventListener('pointerleave', () => highlight(null));

function hideTip() {
  tip.hidden = true;
  for (const el of plot.querySelectorAll('.t-cross, .t-dot')) el.setAttribute('visibility', 'hidden');
  highlight(null);
}
plot.addEventListener('pointermove', (e) => {
  if (!geo) return;
  const px = e.clientX - plot.getBoundingClientRect().left;
  if (px < geo.L) { hideTip(); return; }
  const i = Math.max(0, Math.min(geo.n - 1, Math.floor((px - geo.L) / geo.slot)));
  const cx = geo.x(i);
  const cy = geo.y(view.now[i].v);
  const cross = plot.querySelector('.t-cross');
  const dot = plot.querySelector('.t-dot');
  cross.setAttribute('x1', cx);
  cross.setAttribute('x2', cx);
  dot.setAttribute('cx', cx);
  dot.setAttribute('cy', cy);
  cross.setAttribute('visibility', 'visible');
  dot.setAttribute('visibility', 'visible');
  highlight(geo.marks.findIndex((m) => i >= m.start && i <= m.end));
  const p = view.now[i];
  const q = view.then?.[i];
  const date = (t) => (view.step === 1 ? fmt(t, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : \`Week of \${fmtDate(t)}\`);
  tip.innerHTML = \`<strong>\${num(p.v)}</strong> \${view.unit}<br>\${date(p.t)}\${q ? \`<br><span class="then">\${num(q.v)} \${view.step === 1 ? 'on' : 'the week of'} \${fmt(q.t, { month: 'short', day: 'numeric', year: 'numeric' })}</span>\` : ''}\`;
  tip.hidden = false;
  const tw = tip.offsetWidth;
  tip.style.left = \`\${cx + 14 + tw > geo.W ? cx - 14 - tw : cx + 14}px\`;
  tip.style.top = \`\${Math.max(0, Math.min(cy - 24, geo.H - tip.offsetHeight))}px\`;
});
plot.addEventListener('pointerleave', hideTip);
let lastWidth = 0;
new ResizeObserver(() => {
  if (plot.clientWidth !== lastWidth) { lastWidth = plot.clientWidth; drawTide(); }
}).observe(plot);

// Breakdown bars, longest first
function bars(title, items, format) {
  document.getElementById('bars-title').textContent = title;
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const most = Math.max(sorted[0]?.value || 0, 1);
  document.querySelector('.bars').innerHTML = sorted.map((i) => \`<li><span class="b-name" title="\${esc(i.name)}">\${esc(i.name)}</span><span><span class="b-fill" style="width:\${(i.value / most) * 100}%"></span></span><span class="b-val">\${format(i.value)}</span></li>\`).join('');
}

// The table component takes its columns at creation, so a report with different columns gets a fresh table
let tableKey = '';
let currentTable = null;
function tableColumns(title, columns, rows) {
  document.getElementById('table-title').textContent = title;
  const holder = document.getElementById('side-table');
  const key = columns.map((c) => c.key).join();
  if (key !== tableKey) {
    tableKey = key;
    holder.innerHTML = '';
    currentTable = PrizmDataTable.create(holder, { rows, columns, pageSize: 10, pageSizes: [10, 25], sortKey: 'visits', sortDir: 'desc' });
  } else currentTable.setRows(rows);
  holder.classList.toggle('one-page', rows.length <= 10); // no pager for rows that fit
}

let csvRows = [];
function render() {
  const p = period();
  const e = earlier(p);
  const now = totals(p);
  const then = e ? totals(e) : null;
  document.querySelector('.report-title').textContent = REPORTS[report];
  document.title = \`\${REPORTS[report]} | Tidemark\`;
  document.querySelector('.range-text').textContent = \`\${fmtDate(p.start)} to \${fmtDate(p.end)}\${e ? \`, against \${fmtDate(e.start)} to \${fmtDate(e.end)}\` : ''}\`;

  // Figures: each says what it was in the earlier period. Rates change in points, not percent.
  const daily = days(p).map((t) => ({ t, v: CHANNELS.reduce((s, c) => s + getDay(t, c).visits, 0) }));
  const busiest = daily.reduce((a, b) => (b.v > a.v ? b : a));
  const rel = (a, b) => \`<span class="\${tone(((a - b) / b) * 100)}">\${signed(((a - b) / b) * 100)}%</span> from \${num(b)}\`;
  const points = (a, b) => \`<span class="\${tone((a - b) * 100)}">\${signed((a - b) * 100)} pts</span> from \${pct(b)}\`;
  document.querySelector('.figures').innerHTML = [
    ['Visits', num(now.visits), then ? rel(now.visits, then.visits) : ''],
    ['Sign-ups', num(now.signups), then ? rel(now.signups, then.signups) : ''],
    ['Conversion', pct(now.rate), then ? points(now.rate, then.rate) : ''],
    ['Busiest day', num(busiest.v), \`visits on \${fmt(busiest.t, { weekday: 'short', month: 'short', day: 'numeric' })}\`],
  ].map(([label, value, note]) => \`<div><dt>\${label}</dt><dd class="value">\${value}</dd>\${note ? \`<dd class="note">\${note}</dd>\` : ''}</div>\`).join('');

  // The tide: Traffic follows sign-ups, the other reports follow visits
  const pick = report === 'traffic' ? (d) => d.signups : (d) => d.visits;
  const unit = report === 'traffic' ? 'sign-ups' : 'visits';
  const s = series(p, pick);
  const hi = s.points.reduce((a, b) => (b.v > a.v ? b : a));
  const lo = s.points.reduce((a, b) => (b.v < a.v ? b : a));
  const by = s.step === 1 ? 'by day' : 'by week';
  view = { now: s.points, then: e ? series(e, pick).points.slice(0, s.points.length) : null, step: s.step, unit, summary: \`\${cap(unit)} \${by}, \${fmtDate(p.start)} to \${fmtDate(p.end)}. Highest \${num(hi.v)}, lowest \${num(lo.v)}.\` };
  document.querySelector('.tide-title').textContent = \`\${cap(unit)} \${by}\`;
  document.querySelector('.tide-sub').textContent = e ? \`Shaded: \${compare === 'year' ? 'the same days last year' : 'the previous period'}\` : '';
  drawTide();

  // Breakdown and table follow the report
  const change = (v) => (v === null ? '<span class="d">n/a</span>' : \`<span class="\${tone(v * 100)}">\${signed(v * 100)}%</span>\`);
  if (report === 'pages') {
    // Pages get a fixed share of visits each, so their numbers follow the range
    const shares = PAGES.map((_, i) => 0.3 / (i + 1) + noise(i + 99) * 0.02);
    const sum = shares.reduce((a, b) => a + b, 0);
    const rows = PAGES.map((path, i) => ({ name: path, visits: Math.round((now.visits * shares[i]) / sum), signups: Math.round((now.signups * shares[i] * (i === 1 ? 2.2 : 1)) / sum) }));
    rows.forEach((r) => { r.rate = r.visits ? r.signups / r.visits : 0; });
    bars('Top pages by visits', rows.slice(0, 6).map((r) => ({ name: r.name, value: r.visits })), num);
    tableColumns('Every page', [{ key: 'name', label: 'Page' }, { key: 'visits', label: 'Visits', type: 'number', render: num }, { key: 'signups', label: 'Sign-ups', type: 'number', render: num }, { key: 'rate', label: 'Conversion', type: 'number', render: pct }], rows);
    csvRows = [['Page', 'Visits', 'Sign-ups', 'Conversion'], ...rows.map((r) => [r.name, r.visits, r.signups, r.rate.toFixed(4)])];
  } else {
    const rows = CHANNELS.map((c) => {
      const a = totals(p, [c]);
      const b = e ? totals(e, [c]) : null;
      return { name: c, visits: Math.round(a.visits), signups: Math.round(a.signups), rate: a.rate, change: b ? (a.visits - b.visits) / b.visits : null };
    });
    if (report === 'channels') bars('Visits by channel', rows.map((r) => ({ name: r.name, value: r.visits })), num);
    else bars('Sign-ups by channel', rows.map((r) => ({ name: r.name, value: r.signups })), num);
    tableColumns('By channel', [{ key: 'name', label: 'Channel' }, { key: 'visits', label: 'Visits', type: 'number', render: num }, { key: 'signups', label: 'Sign-ups', type: 'number', render: num }, { key: 'rate', label: 'Conversion', type: 'number', render: pct }, { key: 'change', label: 'Visits change', type: 'number', render: change }], rows);
    csvRows = [['Channel', 'Visits', 'Sign-ups', 'Conversion', 'Visits change'], ...rows.map((r) => [r.name, r.visits, r.signups, r.rate.toFixed(4), r.change === null ? '' : r.change.toFixed(4)])];
  }
}

// CSV export: quotes every cell that needs it, adds a byte-order mark so spreadsheet apps read UTF-8
PrizmToast.configure({ position: 'bottom-right' });
document.querySelector('.export').addEventListener('click', () => {
  const cell = (v) => { const s = String(v); return /[",\\n]/.test(s) ? \`"\${s.replace(/"/g, '""')}"\` : s; };
  const text = csvRows.map((r) => r.map(cell).join(',')).join('\\r\\n');
  const p = period();
  const name = \`tidemark-\${report}-\${iso(new Date(p.start))}-to-\${iso(new Date(p.end))}.csv\`;
  const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  PrizmToast.success('CSV downloaded', name);
});

// Controls
const custom = document.querySelector('.custom');
function paintControls() {
  for (const b of document.querySelectorAll('[data-days]')) b.setAttribute('aria-pressed', String(range.from ? b.dataset.days === 'custom' : Number(b.dataset.days) === range.days));
  for (const b of document.querySelectorAll('[data-compare]')) b.setAttribute('aria-pressed', String(b.dataset.compare === compare));
  for (const a of document.querySelectorAll('.report-tabs a')) {
    if (a.getAttribute('href') === \`#/\${report}\`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  custom.hidden = !range.from && !custom.dataset.open;
}
function writeUrl() {
  const q = range.from ? \`from=\${range.from}&to=\${range.to}\` : \`days=\${range.days}\`;
  // Frames without a web address (such as a preview) refuse history changes; the hash still works there
  try { history.replaceState(null, '', \`#/\${report}?\${q}&compare=\${compare}\`); } catch {}
}
for (const b of document.querySelectorAll('[data-days]')) {
  b.addEventListener('click', () => {
    if (b.dataset.days === 'custom') {
      custom.dataset.open = '1';
      const p = period();
      custom.querySelector('[name="from"]').value = iso(new Date(p.start));
      custom.querySelector('[name="to"]').value = iso(new Date(p.end));
      paintControls();
      custom.hidden = false;
      custom.querySelector('[name="from"]').focus();
      return;
    }
    delete custom.dataset.open;
    range = { days: Number(b.dataset.days) };
    writeUrl();
    paintControls();
    render();
  });
}
document.querySelector('[data-apply]').addEventListener('click', () => {
  const from = custom.querySelector('[name="from"]').value;
  const to = custom.querySelector('[name="to"]').value;
  const msg = custom.querySelector('.custom-msg');
  const problem = !from || !to ? 'Pick both dates.' : from > to ? 'The start date is after the end date.' : to > iso(new Date(todayUtc)) ? 'The end date is in the future.' : (noon(to) - noon(from)) / DAY > 730 ? 'Pick at most two years.' : '';
  msg.textContent = problem;
  if (problem) return;
  range = { from, to };
  writeUrl();
  paintControls();
  render();
});
for (const b of document.querySelectorAll('[data-compare]')) {
  b.addEventListener('click', () => { compare = b.dataset.compare; writeUrl(); paintControls(); render(); });
}

function route() {
  const [path, query = ''] = (location.hash || '#/traffic').slice(2).split('?');
  report = REPORTS[path] ? path : 'traffic';
  const q = new URLSearchParams(query);
  const day = /^\\d{4}-\\d\\d-\\d\\d$/;
  if (day.test(q.get('from') || '') && day.test(q.get('to') || '') && q.get('from') <= q.get('to')) range = { from: q.get('from'), to: q.get('to') };
  else if (['7', '28', '90'].includes(q.get('days') || '')) range = { days: Number(q.get('days')) };
  if (['previous', 'year', 'none'].includes(q.get('compare') || '')) compare = q.get('compare');
  paintControls();
  render();
}
addEventListener('hashchange', route);
route();`,
      "README.md": `# Tidemark, a reporting portal

Traffic read like a tide table: when it runs high, when it runs low, and how it compares with the last tide. Three reports (Traffic, Channels, Pages) over a date range, compared with the previous period or the same days last year. The main chart draws this period as a line over the earlier period's shaded water and writes each week's high and low on it. Under the chart, a tide table lists those highs and lows, and when there is room its columns sit exactly under their week. Below that are a breakdown, a sortable table and CSV export. Plain HTML, CSS and JavaScript; the table and notifications are the Prizm Data Table and Toast components, included.

## Run it

Open \`index.html\`. The report, range and comparison live in the address (\`#/channels?days=90&compare=year\`), so a report can be bookmarked or shared.

## Connect your data

The figures come from \`getDay(date, channel)\` in \`app.js\`, which makes up repeatable sample numbers. Replace it with a lookup into your own data: load one row per day per channel (\`{ date, channel, visits, signups }\`) from your API or a JSON file before the first \`route()\`, and have \`getDay\` return the matching row. Everything else (figures, comparisons, the tide chart, highs and lows, the table, the CSV) works from that.

For large ranges, have your server return the totals instead of every day.

## How it reads

- Ranges of 7, 28 or 90 days, or custom dates (checked: in order, not in the future, at most two years).
- Last year means 52 weeks back, so weekdays line up.
- Ranges over 60 days are charted by week. Highs and lows are then one pair per four weeks.
- Conversion changes are shown in percentage points, not percent of a percent.
- Point at the chart for a day's figure and the earlier period's figure; point at a week in the table to light up its stretch of the chart.

## Make it yours

Tokens are at the top of \`styles.css\`: \`--pz-accent\` is the line, \`--pz-tide\` and \`--pz-tide-edge\` the earlier water, \`--pz-water\` the breakdown bars. Channels and pages are the \`CHANNELS\` and \`PAGES\` lists. \`tides()\` decides how highs and lows are grouped.`,
    },
  },
  {
    id: "react-vite-application-starter",
    title: "React + Vite Application Starter",
    label: "React Vite Starter - Prizm",
    category: 'template',
    description: "Structured React and TypeScript project with routing, reusable components, state management, and development configuration.",
    tagline: "A React and TypeScript app with routing, components, state and Vite config.",
    badge: "Template · Project starter",
    priceCents: 2500,
    priceDisplay: '$25',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["React 19", "TypeScript", "Vite"],
    tags: ["react", "vite", "typescript", "starter"],
    previewColors: ["#0B6E8A", "#F6F7F9", "#20232A"],
    installCommand: "npm install && npm run dev",
    files: {
      ".gitignore": `node_modules
dist
*.local
`,
      "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="A small task app built with React, TypeScript and Vite." />
    <title>Groundwork</title>
  </head>
  <body>
    <!-- React renders the app here (src/main.tsx); Vite serves public/ at the site root -->
    <div id="root"></div>
    <noscript>This app needs JavaScript.</noscript>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
      "package.json": `{
  "name": "react-vite-starter",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "@vitejs/plugin-react": "^4.4.0",
    "typescript": "^5.8.0",
    "vite": "^6.3.0"
  }
}
`,
      "README.md": `# React + Vite Starter

A small, real React app to build on: React 19 and TypeScript on Vite 6, a History-API router, app state in a reducer shared through context and saved to \`localStorage\`, accessible form components, light and dark themes, and three working pages (Home, Tasks, Settings) plus a not-found page.

## Start

\`\`\`bash
npm install
npm run dev
\`\`\`

Then open the address Vite prints (usually http://localhost:5173). \`npm run build\` type-checks and writes a production build to \`dist/\`; \`npm run preview\` serves that build.

## What is where

| File | What it does |
|---|---|
| \`src/main.tsx\` | Mounts the app into \`#root\` |
| \`src/App.tsx\` | The list of pages (\`ROUTES\`) and the providers |
| \`src/router.tsx\` | \`RouterProvider\`, \`useRoute()\` and \`<Link to="...">\` |
| \`src/store.tsx\` | State, actions and the reducer; saved to \`localStorage\` |
| \`src/components/\` | \`Layout\` (header, nav, footer), \`Button\`, \`Field\` |
| \`src/pages/\` | One file per page |
| \`src/styles.css\` | Design tokens at the top, then the styles |
| \`public/\` | Files served as they are, such as \`public/images/hero.jpg\` at \`/images/hero.jpg\` |

## Common changes

- **Add a page:** create \`src/pages/AboutPage.tsx\`, add \`'/about': { title: 'About', Page: AboutPage }\` to \`ROUTES\` in \`App.tsx\`, and a \`<Link to="/about">\` in \`Layout.tsx\`.
- **Add state:** add a field to \`State\`, an action to \`Action\` and a \`case\` to \`reducer\` in \`store.tsx\`; read it anywhere with \`useStore()\`.
- **Rebrand:** change the tokens at the top of \`styles.css\`.
- **Hosting:** any static host. Because the router uses real paths, set the host to serve \`index.html\` for unknown paths (Netlify \`_redirects\`, Vercel rewrites, Cloudflare Pages does it by default).

## When to outgrow it

The router covers flat pages. For nested layouts, data loaders or code splitting, move to React Router or TanStack Router; the pages stay the same.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`public/images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`public/images/hero.jpg\` | Home page, beside the headline | Landscape 4:3, at least 1600 x 1200 |

**To swap a photo:** save yours over the old file with the same name (for example \`public/images/hero.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`public/images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "src/App.tsx": `import { useEffect } from 'react';
import type { ComponentType } from 'react';
import { RouterProvider, useRoute } from './router.tsx';
import { StoreProvider } from './store.tsx';
import { Layout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { TasksPage } from './pages/TasksPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

// Add a page: make it in src/pages, add its path here and a link in components/Layout.tsx.
const ROUTES: Record<string, { title: string; Page: ComponentType }> = {
  '/': { title: 'Home', Page: HomePage },
  '/tasks': { title: 'Tasks', Page: TasksPage },
  '/settings': { title: 'Settings', Page: SettingsPage },
};

function CurrentPage() {
  const { path } = useRoute();
  const route = ROUTES[path];
  useEffect(() => {
    document.title = \`\${route ? route.title : 'Not found'} | Groundwork\`;
  }, [route]);
  const Page = route ? route.Page : NotFoundPage;
  return <Page />;
}

export function App() {
  return (
    <RouterProvider>
      <StoreProvider>
        <Layout>
          <CurrentPage />
        </Layout>
      </StoreProvider>
    </RouterProvider>
  );
}
`,
      "src/components/Button.tsx": `import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' };

export function Button({ variant = 'secondary', className = '', type = 'button', ...rest }: Props) {
  return <button type={type} className={\`btn btn-\${variant} \${className}\`.trim()} {...rest} />;
}
`,
      "src/components/Field.tsx": `import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string };

/** A labelled input with its hint and error wired up for screen readers. */
export function Field({ label, error, hint, ...input }: Props) {
  const id = useId();
  const describedBy = [hint && \`\${id}-hint\`, error && \`\${id}-error\`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
      {hint && <p className="hint" id={\`\${id}-hint\`}>{hint}</p>}
      {error && <p className="error" id={\`\${id}-error\`}>{error}</p>}
    </div>
  );
}
`,
      "src/components/Layout.tsx": `import type { ReactNode } from 'react';
import { Link } from '../router.tsx';
import { PHOTO_CREDITS } from '../photoCredits.ts';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand">Groundwork</Link>
          <nav aria-label="Main">
            <Link to="/">Home</Link>
            <Link to="/tasks">Tasks</Link>
            <Link to="/settings">Settings</Link>
          </nav>
        </div>
      </header>
      <main id="main" className="container">{children}</main>
      <footer className="site-footer">
        <div className="container">
          <p>Built with React, TypeScript and Vite.</p>
          {PHOTO_CREDITS.length > 0 && (
            <p className="credits">
              Photo:{' '}
              {PHOTO_CREDITS.map((c, i) => (
                <span key={c.page}>
                  {i > 0 && ', '}
                  <a href={c.page}>{c.author}</a> ({c.license})
                </span>
              ))}
              , via Wikimedia Commons.
            </p>
          )}
        </div>
      </footer>
    </>
  );
}
`,
      "src/main.tsx": `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('index.html needs a <div id="root">');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
      "src/pages/HomePage.tsx": `import { Link } from '../router.tsx';
import { useStore } from '../store.tsx';

export function HomePage() {
  const { state } = useStore();
  const open = state.tasks.filter((t) => !t.done).length;
  return (
    <>
      <section className="hero">
        <div>
          <h1>{state.name ? \`\${state.name}, you have \` : 'You have '}{open === 0 ? 'nothing left to do.' : \`\${open} open \${open === 1 ? 'task' : 'tasks'}.\`}</h1>
          <p className="lead">{state.tasks.length - open} done so far. This page, the task list and the settings are a working React 19, TypeScript and Vite app: routing, shared state and a few components, ready to become yours.</p>
          <div className="actions">
            <Link to="/tasks" className="btn btn-primary">Open tasks</Link>
          </div>
        </div>
        <img src="/images/hero.jpg" alt="A bright room with bare timber walls and small high windows" width={1280} height={960} />
      </section>
    </>
  );
}
`,
      "src/pages/NotFoundPage.tsx": `import { Link } from '../router.tsx';

export function NotFoundPage() {
  return (
    <section className="page">
      <h1>Page not found</h1>
      <p>That address does not match a page in this app.</p>
      <Link to="/" className="btn btn-primary">Go home</Link>
    </section>
  );
}
`,
      "src/pages/SettingsPage.tsx": `import { useStore } from '../store.tsx';
import type { Theme } from '../store.tsx';
import { Field } from '../components/Field.tsx';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Match my device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function SettingsPage() {
  const { state, dispatch } = useStore();
  return (
    <section className="page narrow">
      <h1>Settings</h1>
      <Field label="Your name" value={state.name} maxLength={40} autoComplete="given-name" hint="Shown on the home page. Saved in this browser." onChange={(e) => dispatch({ type: 'settings/name', name: e.target.value })} />
      <fieldset className="choices">
        <legend>Theme</legend>
        {THEMES.map((t) => (
          <label key={t.value}>
            <input type="radio" name="theme" value={t.value} checked={state.theme === t.value} onChange={() => dispatch({ type: 'settings/theme', theme: t.value })} />
            {t.label}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
`,
      "src/pages/TasksPage.tsx": `import { useState } from 'react';
import type { FormEvent } from 'react';
import { useStore } from '../store.tsx';
import { Button } from '../components/Button.tsx';
import { Field } from '../components/Field.tsx';

type Filter = 'all' | 'open' | 'done';

export function TasksPage() {
  const { state, dispatch } = useStore();
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const shown = state.tasks.filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done));
  const doneCount = state.tasks.filter((t) => t.done).length;

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return setError('Write what needs doing.');
    if (clean.length > 120) return setError('Keep it under 120 characters.');
    dispatch({ type: 'task/add', title: clean });
    setTitle('');
    setError('');
  }

  return (
    <section className="page">
      <h1>Tasks</h1>
      <form className="add-form" onSubmit={add} noValidate>
        <Field label="New task" value={title} onChange={(e) => setTitle(e.target.value)} error={error} placeholder="Something to do" autoComplete="off" />
        <Button type="submit" variant="primary">Add</Button>
      </form>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Show">
          {(['all', 'open', 'done'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'open' ? 'Open' : 'Done'}
            </button>
          ))}
        </div>
        {doneCount > 0 && <Button onClick={() => dispatch({ type: 'task/clearDone' })}>Clear {doneCount} done</Button>}
      </div>

      {shown.length === 0 ? (
        <p className="empty">{filter === 'done' ? 'Nothing finished yet.' : 'Nothing here. Add a task above.'}</p>
      ) : (
        <ul className="task-list">
          {shown.map((t) => (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <label>
                <input type="checkbox" checked={t.done} onChange={() => dispatch({ type: 'task/toggle', id: t.id })} />
                <span>{t.title}</span>
              </label>
              <Button variant="danger" aria-label={\`Delete \${t.title}\`} onClick={() => dispatch({ type: 'task/remove', id: t.id })}>Delete</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
`,
      "src/router.tsx": `import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';

// A small router on the History API: enough for a handful of pages without a dependency.
// For nested routes, loaders or code splitting, swap in React Router or TanStack Router.

type RouterValue = { path: string; navigate: (to: string) => void };
const RouterContext = createContext<RouterValue | null>(null);

// Frames without a web address (such as about:srcdoc previews) start on the home page
const currentPath = () => (window.location.protocol.startsWith('http') ? window.location.pathname : '/') || '/';

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    try {
      window.history.pushState(null, '', to);
    } catch {
      // Sandboxed frames cannot change the address; the page still changes.
    }
    setPath(to);
    window.scrollTo(0, 0);
  }, []);

  const value = useMemo(() => ({ path, navigate }), [path, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRoute(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error('useRoute must be used inside <RouterProvider>');
  return value;
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

/** A normal link that changes page without reloading. Ctrl-click and middle-click still open a new tab. */
export function Link({ to, onClick, ...rest }: LinkProps) {
  const { path, navigate } = useRoute();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} aria-current={path === to ? 'page' : undefined} {...rest} />;
}
`,
      "src/store.tsx": `import { createContext, useContext, useEffect, useReducer } from 'react';
import type { Dispatch, ReactNode } from 'react';

// App state in one reducer, shared through context and saved to localStorage.

export type Task = { id: string; title: string; done: boolean; createdAt: number };
export type Theme = 'system' | 'light' | 'dark';
export type State = { name: string; theme: Theme; tasks: Task[] };

export type Action =
  | { type: 'task/add'; title: string }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/remove'; id: string }
  | { type: 'task/clearDone' }
  | { type: 'settings/name'; name: string }
  | { type: 'settings/theme'; theme: Theme };

const STORAGE_KEY = 'groundwork-state';

const initialState: State = {
  name: '',
  theme: 'system',
  tasks: [
    { id: 'welcome-1', title: 'Read the README', done: true, createdAt: 1 },
    { id: 'welcome-2', title: 'Change the colours in src/styles.css', done: false, createdAt: 2 },
    { id: 'welcome-3', title: 'Add your first page', done: false, createdAt: 3 },
  ],
};

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'task/add':
      return { ...state, tasks: [...state.tasks, { id: crypto.randomUUID(), title: action.title, done: false, createdAt: Date.now() }] };
    case 'task/toggle':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) };
    case 'task/remove':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case 'task/clearDone':
      return { ...state, tasks: state.tasks.filter((t) => !t.done) };
    case 'settings/name':
      return { ...state, name: action.name };
    case 'settings/theme':
      return { ...state, theme: action.theme };
  }
}

function load(): State {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...initialState, ...(JSON.parse(saved) as Partial<State>) } : initialState;
  } catch {
    return initialState;
  }
}

const StoreContext = createContext<{ state: State; dispatch: Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode or a sandbox: keep working without saving.
    }
  }, [state]);

  // The theme is a data attribute on <html>; styles.css does the rest
  useEffect(() => {
    if (state.theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside <StoreProvider>');
  return value;
}
`,
      "src/styles.css": `/* Design tokens: change these first. Light by default, dark from the device or the Settings page. */
:root {
  --bg: #f6f7f9;
  --surface: #ffffff;
  --text: #20232a;
  --muted: #59606e;
  --border: rgb(32 35 42 / 0.12);
  --field: #878d98;
  --accent: #0b6e8a;
  --on-accent: #ffffff;
  --danger: #b42318;
  --focus: #0b6e8a;
  --radius: 8px;
  --ease: cubic-bezier(0.32, 0.72, 0, 1);
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --bg: #16181d; --surface: #20232a; --text: #eceef2; --muted: #a3aab8; --border: rgb(236 238 242 / 0.12); --field: #6c7381; --accent: #7cc8de; --on-accent: #16181d; --danger: #ff8a80; --focus: #7cc8de; color-scheme: dark; }
}
:root[data-theme="dark"] { --bg: #16181d; --surface: #20232a; --text: #eceef2; --muted: #a3aab8; --border: rgb(236 238 242 / 0.12); --field: #6c7381; --accent: #7cc8de; --on-accent: #16181d; --danger: #ff8a80; --focus: #7cc8de; color-scheme: dark; }

*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 var(--font); }
img { display: block; max-width: 100%; height: auto; }
button, input { font: inherit; color: inherit; }
a { color: var(--accent); }
h1 { font-size: clamp(2rem, 4vw, 3rem); font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; margin: 0 0 16px; overflow-wrap: break-word; text-wrap: balance; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; } }

.container { width: min(100% - 40px, 64rem); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--text); color: var(--bg); }
.skip:focus { top: 12px; }

.site-header { border-bottom: 1px solid var(--border); background: var(--surface); }
.header-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; }
.brand { font-weight: 600; font-size: 1.15rem; color: var(--text); text-decoration: none; }
.site-header nav { display: flex; gap: 20px; }
.site-header nav a { color: var(--muted); text-decoration: none; }
.site-header nav a[aria-current="page"] { color: var(--text); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 8px; }
main { padding-block: 48px 80px; }
.site-footer { border-top: 1px solid var(--border); color: var(--muted); font-size: 0.875rem; }
.site-footer p { margin: 16px 0; }

.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); font-weight: 500; text-decoration: none; color: var(--text); cursor: pointer; transition: transform 150ms var(--ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: color-mix(in oklch, var(--text) 6%, var(--surface)); }
  .btn-primary:hover { background: color-mix(in oklch, var(--accent) 88%, var(--text)); }
  .btn-danger:hover { background: color-mix(in oklch, var(--danger) 8%, transparent); }
}
.btn-primary { background: var(--accent); border-color: transparent; color: var(--on-accent); }
.btn-danger { border-color: transparent; background: transparent; color: var(--danger); }

.hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: center; }
.hero img { border-radius: var(--radius); aspect-ratio: 4 / 3; object-fit: cover; }
.lead { font-size: 1.2rem; color: var(--muted); margin: 0 0 24px; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; }
@media (max-width: 760px) { .hero { grid-template-columns: minmax(0, 1fr); } }

.page.narrow { max-width: 32rem; }
.field { display: grid; gap: 6px; margin-bottom: 20px; flex: 1; }
.field label { font-weight: 500; }
.field input { min-height: 44px; padding: 8px 12px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); }
.field input[aria-invalid="true"] { border-color: var(--danger); }
.hint { margin: 0; color: var(--muted); font-size: 0.9rem; }
.error { margin: 0; color: var(--danger); font-size: 0.9rem; }
.add-form { display: flex; gap: 12px; align-items: flex-start; }
.add-form .btn { margin-top: 30px; }
.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
.segmented { display: flex; gap: 2px; padding: 2px; border-radius: calc(var(--radius) + 2px); background: color-mix(in oklch, var(--text) 7%, transparent); }
.segmented button { min-height: 34px; padding: 0 14px; border: 0; border-radius: var(--radius); background: transparent; color: var(--muted); font-weight: 500; cursor: pointer; }
.segmented button[aria-pressed="true"] { background: var(--surface); color: var(--text); box-shadow: 0 0 0 1px var(--border), 0 1px 2px rgb(0 0 0 / 0.08); }
.task-list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
.task-list li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 8px 8px 16px; border-bottom: 1px solid var(--border); }
.task-list li:last-child { border-bottom: 0; }
.task-list label { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.task-list input { width: 18px; height: 18px; accent-color: var(--accent); }
.task-list li.done span { color: var(--muted); text-decoration: line-through; }
.empty { color: var(--muted); }
.choices { border: 0; padding: 0; margin: 0; display: grid; gap: 10px; }
.choices legend { font-weight: 500; margin-bottom: 8px; }
.choices label { display: flex; gap: 10px; align-items: center; cursor: pointer; }
.choices input { accent-color: var(--accent); }
`,
      "src/vite-env.d.ts": `/// <reference types="vite/client" />
`,
      "tsconfig.json": `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "skipLibCheck": true,
    "types": ["vite/client"]
  },
  "include": ["src", "vite.config.ts"]
}
`,
      "vite.config.ts": `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
});
`,
      "src/photoCredits.ts": `// Photo credits for the sample photos (some are CC BY, which needs a visible credit). Remove a line once you replace that photo.
export const PHOTO_CREDITS: { author: string; license: string; page: string }[] = [
  {
    "author": "RoterRolf",
    "license": "CC0",
    "page": "https://commons.wikimedia.org/wiki/File:Brettsperrholzkonstruktion.jpg"
  }
];
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`public/images/hero.jpg\`: a bright interior of bare cross laminated timber walls with small high windows. By RoterRolf, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Brettsperrholzkonstruktion.jpg
`,
    },
    assets: ["public/images/hero.jpg"],
    preview: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Groundwork</title>
  <style>
/* Design tokens: change these first. Light by default, dark from the device or the Settings page. */
:root {
  --bg: #f6f7f9;
  --surface: #ffffff;
  --text: #20232a;
  --muted: #59606e;
  --border: rgb(32 35 42 / 0.12);
  --field: #878d98;
  --accent: #0b6e8a;
  --on-accent: #ffffff;
  --danger: #b42318;
  --focus: #0b6e8a;
  --radius: 8px;
  --ease: cubic-bezier(0.32, 0.72, 0, 1);
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --bg: #16181d; --surface: #20232a; --text: #eceef2; --muted: #a3aab8; --border: rgb(236 238 242 / 0.12); --field: #6c7381; --accent: #7cc8de; --on-accent: #16181d; --danger: #ff8a80; --focus: #7cc8de; color-scheme: dark; }
}
:root[data-theme="dark"] { --bg: #16181d; --surface: #20232a; --text: #eceef2; --muted: #a3aab8; --border: rgb(236 238 242 / 0.12); --field: #6c7381; --accent: #7cc8de; --on-accent: #16181d; --danger: #ff8a80; --focus: #7cc8de; color-scheme: dark; }

*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 var(--font); }
img { display: block; max-width: 100%; height: auto; }
button, input { font: inherit; color: inherit; }
a { color: var(--accent); }
h1 { font-size: clamp(2rem, 4vw, 3rem); font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; margin: 0 0 16px; overflow-wrap: break-word; text-wrap: balance; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; } }

.container { width: min(100% - 40px, 64rem); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--text); color: var(--bg); }
.skip:focus { top: 12px; }

.site-header { border-bottom: 1px solid var(--border); background: var(--surface); }
.header-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; }
.brand { font-weight: 600; font-size: 1.15rem; color: var(--text); text-decoration: none; }
.site-header nav { display: flex; gap: 20px; }
.site-header nav a { color: var(--muted); text-decoration: none; }
.site-header nav a[aria-current="page"] { color: var(--text); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 8px; }
main { padding-block: 48px 80px; }
.site-footer { border-top: 1px solid var(--border); color: var(--muted); font-size: 0.875rem; }
.site-footer p { margin: 16px 0; }

.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); font-weight: 500; text-decoration: none; color: var(--text); cursor: pointer; transition: transform 150ms var(--ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: color-mix(in oklch, var(--text) 6%, var(--surface)); }
  .btn-primary:hover { background: color-mix(in oklch, var(--accent) 88%, var(--text)); }
  .btn-danger:hover { background: color-mix(in oklch, var(--danger) 8%, transparent); }
}
.btn-primary { background: var(--accent); border-color: transparent; color: var(--on-accent); }
.btn-danger { border-color: transparent; background: transparent; color: var(--danger); }

.hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: center; }
.hero img { border-radius: var(--radius); aspect-ratio: 4 / 3; object-fit: cover; }
.lead { font-size: 1.2rem; color: var(--muted); margin: 0 0 24px; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; }
@media (max-width: 760px) { .hero { grid-template-columns: minmax(0, 1fr); } }

.page.narrow { max-width: 32rem; }
.field { display: grid; gap: 6px; margin-bottom: 20px; flex: 1; }
.field label { font-weight: 500; }
.field input { min-height: 44px; padding: 8px 12px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); }
.field input[aria-invalid="true"] { border-color: var(--danger); }
.hint { margin: 0; color: var(--muted); font-size: 0.9rem; }
.error { margin: 0; color: var(--danger); font-size: 0.9rem; }
.add-form { display: flex; gap: 12px; align-items: flex-start; }
.add-form .btn { margin-top: 30px; }
.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
.segmented { display: flex; gap: 2px; padding: 2px; border-radius: calc(var(--radius) + 2px); background: color-mix(in oklch, var(--text) 7%, transparent); }
.segmented button { min-height: 34px; padding: 0 14px; border: 0; border-radius: var(--radius); background: transparent; color: var(--muted); font-weight: 500; cursor: pointer; }
.segmented button[aria-pressed="true"] { background: var(--surface); color: var(--text); box-shadow: 0 0 0 1px var(--border), 0 1px 2px rgb(0 0 0 / 0.08); }
.task-list { list-style: none; margin: 0; padding: 0; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); }
.task-list li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 8px 8px 16px; border-bottom: 1px solid var(--border); }
.task-list li:last-child { border-bottom: 0; }
.task-list label { display: flex; align-items: center; gap: 12px; cursor: pointer; }
.task-list input { width: 18px; height: 18px; accent-color: var(--accent); }
.task-list li.done span { color: var(--muted); text-decoration: line-through; }
.empty { color: var(--muted); }
.choices { border: 0; padding: 0; margin: 0; display: grid; gap: 10px; }
.choices legend { font-weight: 500; margin-bottom: 8px; }
.choices label { display: flex; gap: 10px; align-items: center; cursor: pointer; }
.choices input { accent-color: var(--accent); }

  </style>
</head>
<body>
  <div id="root"></div>
  <script type="module">
import * as __R from 'https://cdn.jsdelivr.net/npm/react@19.3.1/+esm';
import * as __J from 'https://cdn.jsdelivr.net/npm/react@19.3.1/jsx-runtime/+esm';
import * as __D from 'https://cdn.jsdelivr.net/npm/react-dom@19.3.1/client/+esm';
const __ext = (m) => ({ ...m, default: m.default ?? m, __esModule: true });
const EXTERNALS = { react: __ext(__R), 'react/jsx-runtime': __ext(__J), 'react-dom/client': __ext(__D) };
const MODULES = {
"src/App.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.App = App;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const router_tsx_1 = require("./router.tsx");
const store_tsx_1 = require("./store.tsx");
const Layout_tsx_1 = require("./components/Layout.tsx");
const HomePage_tsx_1 = require("./pages/HomePage.tsx");
const TasksPage_tsx_1 = require("./pages/TasksPage.tsx");
const SettingsPage_tsx_1 = require("./pages/SettingsPage.tsx");
const NotFoundPage_tsx_1 = require("./pages/NotFoundPage.tsx");
// Add a page: make it in src/pages, add its path here and a link in components/Layout.tsx.
const ROUTES = {
    '/': { title: 'Home', Page: HomePage_tsx_1.HomePage },
    '/tasks': { title: 'Tasks', Page: TasksPage_tsx_1.TasksPage },
    '/settings': { title: 'Settings', Page: SettingsPage_tsx_1.SettingsPage },
};
function CurrentPage() {
    const { path } = (0, router_tsx_1.useRoute)();
    const route = ROUTES[path];
    (0, react_1.useEffect)(() => {
        document.title = \`\${route ? route.title : 'Not found'} | Groundwork\`;
    }, [route]);
    const Page = route ? route.Page : NotFoundPage_tsx_1.NotFoundPage;
    return (0, jsx_runtime_1.jsx)(Page, {});
}
function App() {
    return ((0, jsx_runtime_1.jsx)(router_tsx_1.RouterProvider, { children: (0, jsx_runtime_1.jsx)(store_tsx_1.StoreProvider, { children: (0, jsx_runtime_1.jsx)(Layout_tsx_1.Layout, { children: (0, jsx_runtime_1.jsx)(CurrentPage, {}) }) }) }));
}

},
"src/components/Button.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Button = Button;
const jsx_runtime_1 = require("react/jsx-runtime");
function Button({ variant = 'secondary', className = '', type = 'button', ...rest }) {
    return (0, jsx_runtime_1.jsx)("button", { type: type, className: \`btn btn-\${variant} \${className}\`.trim(), ...rest });
}

},
"src/components/Field.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Field = Field;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
/** A labelled input with its hint and error wired up for screen readers. */
function Field({ label, error, hint, ...input }) {
    const id = (0, react_1.useId)();
    const describedBy = [hint && \`\${id}-hint\`, error && \`\${id}-error\`].filter(Boolean).join(' ') || undefined;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "field", children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: id, children: label }), (0, jsx_runtime_1.jsx)("input", { id: id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, ...input }), hint && (0, jsx_runtime_1.jsx)("p", { className: "hint", id: \`\${id}-hint\`, children: hint }), error && (0, jsx_runtime_1.jsx)("p", { className: "error", id: \`\${id}-error\`, children: error })] }));
}

},
"src/components/Layout.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Layout = Layout;
const jsx_runtime_1 = require("react/jsx-runtime");
const router_tsx_1 = require("../router.tsx");
const photoCredits_ts_1 = require("../photoCredits.ts");
function Layout({ children }) {
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("a", { className: "skip", href: "#main", children: "Skip to content" }), (0, jsx_runtime_1.jsx)("header", { className: "site-header", children: (0, jsx_runtime_1.jsxs)("div", { className: "container header-inner", children: [(0, jsx_runtime_1.jsx)(router_tsx_1.Link, { to: "/", className: "brand", children: "Groundwork" }), (0, jsx_runtime_1.jsxs)("nav", { "aria-label": "Main", children: [(0, jsx_runtime_1.jsx)(router_tsx_1.Link, { to: "/", children: "Home" }), (0, jsx_runtime_1.jsx)(router_tsx_1.Link, { to: "/tasks", children: "Tasks" }), (0, jsx_runtime_1.jsx)(router_tsx_1.Link, { to: "/settings", children: "Settings" })] })] }) }), (0, jsx_runtime_1.jsx)("main", { id: "main", className: "container", children: children }), (0, jsx_runtime_1.jsx)("footer", { className: "site-footer", children: (0, jsx_runtime_1.jsxs)("div", { className: "container", children: [(0, jsx_runtime_1.jsx)("p", { children: "Built with React, TypeScript and Vite." }), photoCredits_ts_1.PHOTO_CREDITS.length > 0 && ((0, jsx_runtime_1.jsxs)("p", { className: "credits", children: ["Photo:", ' ', photoCredits_ts_1.PHOTO_CREDITS.map((c, i) => ((0, jsx_runtime_1.jsxs)("span", { children: [i > 0 && ', ', (0, jsx_runtime_1.jsx)("a", { href: c.page, children: c.author }), " (", c.license, ")"] }, c.page))), ", via Wikimedia Commons."] }))] }) })] }));
}

},
"src/main.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const client_1 = require("react-dom/client");
const App_tsx_1 = require("./App.tsx");
require("./styles.css");
const root = document.getElementById('root');
if (!root)
    throw new Error('index.html needs a <div id="root">');
(0, client_1.createRoot)(root).render((0, jsx_runtime_1.jsx)(react_1.StrictMode, { children: (0, jsx_runtime_1.jsx)(App_tsx_1.App, {}) }));

},
"src/pages/HomePage.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HomePage = HomePage;
const jsx_runtime_1 = require("react/jsx-runtime");
const router_tsx_1 = require("../router.tsx");
const store_tsx_1 = require("../store.tsx");
function HomePage() {
    const { state } = (0, store_tsx_1.useStore)();
    const open = state.tasks.filter((t) => !t.done).length;
    return ((0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: (0, jsx_runtime_1.jsxs)("section", { className: "hero", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("h1", { children: [state.name ? \`\${state.name}, you have \` : 'You have ', open === 0 ? 'nothing left to do.' : \`\${open} open \${open === 1 ? 'task' : 'tasks'}.\`] }), (0, jsx_runtime_1.jsxs)("p", { className: "lead", children: [state.tasks.length - open, " done so far. This page, the task list and the settings are a working React 19, TypeScript and Vite app: routing, shared state and a few components, ready to become yours."] }), (0, jsx_runtime_1.jsx)("div", { className: "actions", children: (0, jsx_runtime_1.jsx)(router_tsx_1.Link, { to: "/tasks", className: "btn btn-primary", children: "Open tasks" }) })] }), (0, jsx_runtime_1.jsx)("img", { src: "images/hero.jpg", alt: "A bright room with bare timber walls and small high windows", width: 1280, height: 960 })] }) }));
}

},
"src/pages/NotFoundPage.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotFoundPage = NotFoundPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const router_tsx_1 = require("../router.tsx");
function NotFoundPage() {
    return ((0, jsx_runtime_1.jsxs)("section", { className: "page", children: [(0, jsx_runtime_1.jsx)("h1", { children: "Page not found" }), (0, jsx_runtime_1.jsx)("p", { children: "That address does not match a page in this app." }), (0, jsx_runtime_1.jsx)(router_tsx_1.Link, { to: "/", className: "btn btn-primary", children: "Go home" })] }));
}

},
"src/pages/SettingsPage.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingsPage = SettingsPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const store_tsx_1 = require("../store.tsx");
const Field_tsx_1 = require("../components/Field.tsx");
const THEMES = [
    { value: 'system', label: 'Match my device' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
];
function SettingsPage() {
    const { state, dispatch } = (0, store_tsx_1.useStore)();
    return ((0, jsx_runtime_1.jsxs)("section", { className: "page narrow", children: [(0, jsx_runtime_1.jsx)("h1", { children: "Settings" }), (0, jsx_runtime_1.jsx)(Field_tsx_1.Field, { label: "Your name", value: state.name, maxLength: 40, autoComplete: "given-name", hint: "Shown on the home page. Saved in this browser.", onChange: (e) => dispatch({ type: 'settings/name', name: e.target.value }) }), (0, jsx_runtime_1.jsxs)("fieldset", { className: "choices", children: [(0, jsx_runtime_1.jsx)("legend", { children: "Theme" }), THEMES.map((t) => ((0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "radio", name: "theme", value: t.value, checked: state.theme === t.value, onChange: () => dispatch({ type: 'settings/theme', theme: t.value }) }), t.label] }, t.value)))] })] }));
}

},
"src/pages/TasksPage.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TasksPage = TasksPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const store_tsx_1 = require("../store.tsx");
const Button_tsx_1 = require("../components/Button.tsx");
const Field_tsx_1 = require("../components/Field.tsx");
function TasksPage() {
    const { state, dispatch } = (0, store_tsx_1.useStore)();
    const [title, setTitle] = (0, react_1.useState)('');
    const [error, setError] = (0, react_1.useState)('');
    const [filter, setFilter] = (0, react_1.useState)('all');
    const shown = state.tasks.filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done));
    const doneCount = state.tasks.filter((t) => t.done).length;
    function add(e) {
        e.preventDefault();
        const clean = title.trim();
        if (!clean)
            return setError('Write what needs doing.');
        if (clean.length > 120)
            return setError('Keep it under 120 characters.');
        dispatch({ type: 'task/add', title: clean });
        setTitle('');
        setError('');
    }
    return ((0, jsx_runtime_1.jsxs)("section", { className: "page", children: [(0, jsx_runtime_1.jsx)("h1", { children: "Tasks" }), (0, jsx_runtime_1.jsxs)("form", { className: "add-form", onSubmit: add, noValidate: true, children: [(0, jsx_runtime_1.jsx)(Field_tsx_1.Field, { label: "New task", value: title, onChange: (e) => setTitle(e.target.value), error: error, placeholder: "Something to do", autoComplete: "off" }), (0, jsx_runtime_1.jsx)(Button_tsx_1.Button, { type: "submit", variant: "primary", children: "Add" })] }), (0, jsx_runtime_1.jsxs)("div", { className: "toolbar", children: [(0, jsx_runtime_1.jsx)("div", { className: "segmented", role: "group", "aria-label": "Show", children: ['all', 'open', 'done'].map((f) => ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": filter === f, onClick: () => setFilter(f), children: f === 'all' ? 'All' : f === 'open' ? 'Open' : 'Done' }, f))) }), doneCount > 0 && (0, jsx_runtime_1.jsxs)(Button_tsx_1.Button, { onClick: () => dispatch({ type: 'task/clearDone' }), children: ["Clear ", doneCount, " done"] })] }), shown.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "empty", children: filter === 'done' ? 'Nothing finished yet.' : 'Nothing here. Add a task above.' })) : ((0, jsx_runtime_1.jsx)("ul", { className: "task-list", children: shown.map((t) => ((0, jsx_runtime_1.jsxs)("li", { className: t.done ? 'done' : '', children: [(0, jsx_runtime_1.jsxs)("label", { children: [(0, jsx_runtime_1.jsx)("input", { type: "checkbox", checked: t.done, onChange: () => dispatch({ type: 'task/toggle', id: t.id }) }), (0, jsx_runtime_1.jsx)("span", { children: t.title })] }), (0, jsx_runtime_1.jsx)(Button_tsx_1.Button, { variant: "danger", "aria-label": \`Delete \${t.title}\`, onClick: () => dispatch({ type: 'task/remove', id: t.id }), children: "Delete" })] }, t.id))) }))] }));
}

},
"src/router.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RouterProvider = RouterProvider;
exports.useRoute = useRoute;
exports.Link = Link;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const RouterContext = (0, react_1.createContext)(null);
// Frames without a web address (such as about:srcdoc previews) start on the home page
const currentPath = () => (window.location.protocol.startsWith('http') ? window.location.pathname : '/') || '/';
function RouterProvider({ children }) {
    const [path, setPath] = (0, react_1.useState)(currentPath);
    (0, react_1.useEffect)(() => {
        const onPop = () => setPath(currentPath());
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);
    const navigate = (0, react_1.useCallback)((to) => {
        try {
            window.history.pushState(null, '', to);
        }
        catch {
            // Sandboxed frames cannot change the address; the page still changes.
        }
        setPath(to);
        window.scrollTo(0, 0);
    }, []);
    const value = (0, react_1.useMemo)(() => ({ path, navigate }), [path, navigate]);
    return (0, jsx_runtime_1.jsx)(RouterContext.Provider, { value: value, children: children });
}
function useRoute() {
    const value = (0, react_1.useContext)(RouterContext);
    if (!value)
        throw new Error('useRoute must be used inside <RouterProvider>');
    return value;
}
/** A normal link that changes page without reloading. Ctrl-click and middle-click still open a new tab. */
function Link({ to, onClick, ...rest }) {
    const { path, navigate } = useRoute();
    const handle = (e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
            return;
        e.preventDefault();
        navigate(to);
    };
    return (0, jsx_runtime_1.jsx)("a", { href: to, onClick: handle, "aria-current": path === to ? 'page' : undefined, ...rest });
}

},
"src/store.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reducer = reducer;
exports.StoreProvider = StoreProvider;
exports.useStore = useStore;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const STORAGE_KEY = 'groundwork-state';
const initialState = {
    name: '',
    theme: 'system',
    tasks: [
        { id: 'welcome-1', title: 'Read the README', done: true, createdAt: 1 },
        { id: 'welcome-2', title: 'Change the colours in src/styles.css', done: false, createdAt: 2 },
        { id: 'welcome-3', title: 'Add your first page', done: false, createdAt: 3 },
    ],
};
function reducer(state, action) {
    switch (action.type) {
        case 'task/add':
            return { ...state, tasks: [...state.tasks, { id: crypto.randomUUID(), title: action.title, done: false, createdAt: Date.now() }] };
        case 'task/toggle':
            return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) };
        case 'task/remove':
            return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
        case 'task/clearDone':
            return { ...state, tasks: state.tasks.filter((t) => !t.done) };
        case 'settings/name':
            return { ...state, name: action.name };
        case 'settings/theme':
            return { ...state, theme: action.theme };
    }
}
function load() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? { ...initialState, ...JSON.parse(saved) } : initialState;
    }
    catch {
        return initialState;
    }
}
const StoreContext = (0, react_1.createContext)(null);
function StoreProvider({ children }) {
    const [state, dispatch] = (0, react_1.useReducer)(reducer, undefined, load);
    (0, react_1.useEffect)(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        }
        catch {
            // Private mode or a sandbox: keep working without saving.
        }
    }, [state]);
    // The theme is a data attribute on <html>; styles.css does the rest
    (0, react_1.useEffect)(() => {
        if (state.theme === 'system')
            delete document.documentElement.dataset.theme;
        else
            document.documentElement.dataset.theme = state.theme;
    }, [state.theme]);
    return (0, jsx_runtime_1.jsx)(StoreContext.Provider, { value: { state, dispatch }, children: children });
}
function useStore() {
    const value = (0, react_1.useContext)(StoreContext);
    if (!value)
        throw new Error('useStore must be used inside <StoreProvider>');
    return value;
}

},
"src/photoCredits.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PHOTO_CREDITS = void 0;
// Photo credits for the sample photos (some are CC BY, which needs a visible credit). Remove a line once you replace that photo.
exports.PHOTO_CREDITS = [
    {
        "author": "RoterRolf",
        "license": "CC0",
        "page": "https://commons.wikimedia.org/wiki/File:Brettsperrholzkonstruktion.jpg"
    }
];

}
};

const __resolve = (from, spec) => {
  if (spec in EXTERNALS) return spec;
  let base;
  if (spec.startsWith('@/')) base = spec.slice(2);
  else if (spec.startsWith('.')) {
    const parts = from.split('/').slice(0, -1);
    for (const p of spec.split('/')) { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }
    base = parts.join('/');
  } else throw new Error('The preview cannot load "' + spec + '"');
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) if ((base + ext) in MODULES || (base + ext).endsWith('.css')) return base + ext;
  throw new Error('Not found: ' + spec + ' from ' + from);
};
const __cache = {};
const __require = (id) => {
  if (id in EXTERNALS) return EXTERNALS[id];
  if (id.endsWith('.css')) return {};
  if (__cache[id]) return __cache[id].exports;
  const module = { exports: {} };
  __cache[id] = module;
  MODULES[id].call(null, (spec) => __require(__resolve(id, spec)), module, module.exports);
  if (typeof AFTER_LOAD === 'function') AFTER_LOAD(id, module);
  return module.exports;
};
__require('src/main.tsx');
  </script>
</body>
</html>`,
  },
  {
    id: "next-js-full-stack-starter",
    title: "Next.js Full-Stack Starter",
    label: "Nextjs Starter - Prizm",
    category: 'template',
    description: "Next.js application foundation with reusable layouts, API integration, authentication scaffolding, and optimized page rendering.",
    tagline: "A Next.js app with layouts, API routes, sign-in scaffolding and pages.",
    badge: "Template · Project starter",
    priceCents: 3000,
    priceDisplay: '$30',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Next.js 15", "React 19", "TypeScript"],
    tags: ["nextjs", "react", "api-routes", "auth"],
    previewColors: ["#2F5D46", "#F6F5F2", "#1C1B19"],
    installCommand: "npm install && npm run dev",
    files: {
      ".env.example": `# Copy to .env.local and set a long random value (for example: openssl rand -base64 32).
# It signs the session cookie. Never commit the real one.
AUTH_SECRET=
`,
      ".gitignore": `node_modules
.next
out
.env*.local
next-env.d.ts
*.tsbuildinfo
`,
      "app/api/auth/sign-in/route.ts": `import { NextResponse } from 'next/server';
import { checkPassword } from '@/lib/users';
import { SESSION_COOKIE, SESSION_DAYS, signSession } from '@/lib/token';

// POST /api/auth/sign-in  { email, password }
export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send JSON with an email and a password.' }, { status: 400 });
  }
  const email = typeof body.email === 'string' ? body.email : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });

  const user = await checkPassword(email, password);
  if (!user) return NextResponse.json({ error: 'That email and password do not match.' }, { status: 401 });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await signSession({ userId: user.id, name: user.name }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
  return response;
}
`,
      "app/api/auth/sign-out/route.ts": `import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/token';

// POST /api/auth/sign-out
export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
`,
      "app/api/books/route.ts": `import { NextResponse } from 'next/server';
import { listBooks } from '@/lib/books';

// GET /api/books?q=austen
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q') ?? '';
  const books = listBooks(q.slice(0, 100)).map(({ id, title, author, available }) => ({ id, title, author, available }));
  return NextResponse.json({ books });
}
`,
      "app/books/page.tsx": `import type { Metadata } from 'next';
import Link from 'next/link';
import { listBooks } from '@/lib/books';
import { BookSearch } from '@/components/BookSearch';

export const metadata: Metadata = { title: 'Collection' };

export default function BooksPage() {
  const books = listBooks();
  return (
    <section>
      <h1>The collection</h1>
      <p className="lead">This list is rendered on the server. The search box below asks the <code>/api/books</code> route as you type.</p>
      <BookSearch />
      <ul className="book-list">
        {books.map((b) => (
          <li key={b.id}>
            <Link href={\`/books/\${b.id}\`}>{b.title}</Link>
            <span>{b.author}, {b.year}</span>
            <span className={b.available ? 'tag on' : 'tag'}>{b.available ? 'On the shelf' : 'On loan'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
`,
      "app/books/[id]/page.tsx": `import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBook } from '@/lib/books';

// Next.js 15 passes route params as a promise
export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = getBook(id);
  if (!book) notFound();
  return (
    <article className="book">
      <p><Link href="/books">Back to the collection</Link></p>
      <h1>{book.title}</h1>
      <p className="lead">{book.author}, {book.year}</p>
      <p>{book.summary}</p>
      <dl>
        <div><dt>Shelf</dt><dd>{book.shelf}</dd></div>
        <div><dt>Status</dt><dd>{book.available ? 'On the shelf' : 'On loan'}</dd></div>
      </dl>
    </article>
  );
}
`,
      "app/dashboard/page.tsx": `import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { loansFor } from '@/lib/books';

export const metadata: Metadata = { title: 'My loans' };

export default async function DashboardPage() {
  // middleware.ts already sends signed-out visitors away; this check keeps the page safe on its own
  const session = await getSession();
  if (!session) redirect('/sign-in?next=/dashboard');
  const loans = loansFor(session.userId);
  return (
    <section>
      <h1>Hello, {session.name}</h1>
      <p className="lead">{loans.length ? \`You have \${loans.length} \${loans.length === 1 ? 'book' : 'books'} on loan.\` : 'You have nothing on loan.'}</p>
      <ul className="book-list">
        {loans.map((b) => (
          <li key={b.id}>
            <Link href={\`/books/\${b.id}\`}>{b.title}</Link>
            <span>{b.author}</span>
            <span className="tag">Due back in 14 days</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
`,
      "app/globals.css": `/* Reading Room. Concept: the library's own card catalogue. Oak-dark ink on paper, one banker's-lamp green for
   the way in, and the collection set as catalogue lines. Design tokens: change these first. */
:root {
  --bg: #f6f5f2;
  --surface: #fdfcfa;
  --text: #1c1b19;
  --muted: #5c5a55;
  --border: rgb(28 27 25 / 0.12);
  --field: #8a8880;
  --accent: #2f5d46;
  --on-accent: #ffffff;
  --error: #b42318;
  --ok: #2c6b3f;
  --radius: 6px;
  --ease: cubic-bezier(0.32, 0.72, 0, 1);
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --serif: Georgia, "Times New Roman", serif;
}

*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 var(--font); }
img { display: block; max-width: 100%; height: auto; }
button, input { font: inherit; color: inherit; }
a { color: var(--accent); }
h1, h2 { font-family: var(--serif); font-weight: 400; line-height: 1.15; margin: 0 0 12px; overflow-wrap: break-word; }
h1 { font-size: clamp(2rem, 4.5vw, 3.2rem); letter-spacing: -0.01em; text-wrap: balance; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.container { width: min(100% - 40px, 68rem); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--text); color: var(--bg); }
.skip:focus { top: 12px; }
.nav { border-bottom: 1px solid var(--border); background: var(--surface); }
.nav-inner { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 64px; }
.brand { font-family: var(--serif); font-size: 1.3rem; color: var(--text); text-decoration: none; }
.nav nav { display: flex; align-items: center; gap: 20px; }
.nav nav a, .link-button { color: var(--muted); text-decoration: none; }
.link-button { border: 0; background: none; padding: 0; cursor: pointer; }
main { padding-block: 40px 80px; }
.footer { border-top: 1px solid var(--border); color: var(--muted); font-size: 0.85rem; }
.footer p { margin: 12px 0; }

.btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; font-weight: 500; cursor: pointer; transition: transform 150ms var(--ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
.btn-primary { background: var(--accent); border-color: transparent; color: var(--on-accent); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: color-mix(in oklch, var(--text) 6%, var(--surface)); }
  .btn-primary:hover { background: color-mix(in oklch, var(--accent) 86%, black); }
  .nav nav a:hover, .link-button:hover { color: var(--text); }
}
.btn:disabled { opacity: 0.6; }
.lead { font-size: 1.15rem; color: var(--muted); }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }

.hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 40px; align-items: center; }
.hero img { aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
@media (max-width: 760px) { .hero { grid-template-columns: minmax(0, 1fr); } }
.rooms { margin-top: 64px; }
.room-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 24px; }
.room-grid figure { margin: 0; }
.room-grid img { aspect-ratio: 3 / 2; object-fit: cover; border-radius: var(--radius); }
.room-grid figcaption { margin-top: 8px; color: var(--muted); }

.book-list { list-style: none; margin: 24px 0 0; padding: 0; border-top: 1px solid var(--border); }
.book-list li { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border); }
.book-list a { font-family: var(--serif); font-size: 1.1rem; color: var(--text); text-decoration-color: var(--border); text-underline-offset: 4px; }
.book-list span { color: var(--muted); }
/* Availability, written the way a catalogue card is stamped: words, no badge */
.tag { font-size: 0.9rem; color: var(--muted); }
.tag.on { color: var(--ok); font-weight: 500; }
@media (max-width: 640px) { .book-list li { grid-template-columns: minmax(0, 1fr); gap: 2px; } .tag { justify-self: start; } }
.search label, .form label { display: grid; gap: 6px; font-weight: 500; }
.search input, .form input { min-height: 44px; padding: 8px 12px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); font-weight: 400; }
.search-results { margin: 8px 0 0; }
.narrow { max-width: 26rem; }
.form { display: grid; gap: 16px; }
.error { color: var(--error); margin: 0; }
.book dl { display: grid; grid-template-columns: repeat(2, max-content); gap: 8px 32px; }
.book dt { color: var(--muted); }
.book dd { margin: 0; font-weight: 500; }
`,
      "app/layout.tsx": `import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Nav } from '@/components/Nav';
import { PHOTO_CREDITS } from '@/lib/photoCredits';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Reading Room', template: '%s | Reading Room' },
  description: 'Browse the collection, borrow books and see your loans.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main" className="container">{children}</main>
        <footer className="footer">
          <div className="container">
            <p>Reading Room, a Next.js starter.</p>
            <p className="credits">
              Photos:{' '}
              {PHOTO_CREDITS.map((c, i) => (
                <span key={c.page}>{i > 0 && ', '}<a href={c.page}>{c.author}</a> ({c.license})</span>
              ))}
              , via Wikimedia Commons.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
`,
      "app/not-found.tsx": `import Link from 'next/link';

export default function NotFound() {
  return (
    <section>
      <h1>Not on our shelves</h1>
      <p className="lead">That page does not exist.</p>
      <Link href="/books" className="btn btn-primary">Browse the collection</Link>
    </section>
  );
}
`,
      "app/page.tsx": `import Link from 'next/link';
import { listBooks } from '@/lib/books';

export default function HomePage() {
  const books = listBooks();
  const available = books.filter((b) => b.available).length;
  return (
    <>
      <section className="hero">
        <img src="/images/library.jpg" alt="Wooden arches lined with old books in a historic library" width={1280} height={850} />
        <div className="hero-copy">
          <h1>{available} of {books.length} books are on the shelf today.</h1>
          <p className="lead">Borrow one and it is yours for 14 days. Sign in to see what you have out.</p>
          <div className="actions">
            <Link href="/books" className="btn btn-primary">Browse the collection</Link>
          </div>
        </div>
      </section>
      <section className="rooms" aria-labelledby="rooms-title">
        <h2 id="rooms-title">The reading rooms</h2>
        <div className="room-grid">
          <figure>
            <img src="/images/reading-room.jpg" alt="A gothic reading room with long tables, chandeliers and a stained glass window" width={1280} height={960} loading="lazy" />
            <figcaption>The long room, open every day until nine.</figcaption>
          </figure>
          <figure>
            <img src="/images/iron-hall.jpg" alt="An iron-vaulted reading room with long tables and green lamps" width={1280} height={850} loading="lazy" />
            <figcaption>The iron hall, kept quiet for study.</figcaption>
          </figure>
        </div>
      </section>
    </>
  );
}
`,
      "app/sign-in/page.tsx": `import type { Metadata } from 'next';
import { SignInForm } from '@/components/SignInForm';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Only send people on to a page on this site
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
  return (
    <section className="narrow">
      <h1>Sign in</h1>
      <p className="lead">Use <code>reader@readingroom.example</code> and <code>quiet please</code> to try it.</p>
      <SignInForm next={safeNext} />
    </section>
  );
}
`,
      "components/BookSearch.tsx": `'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type Result = { id: string; title: string; author: string; available: boolean };

export function BookSearch() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);

  useEffect(() => {
    if (!q.trim()) { setResults(null); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(\`/api/books?q=\${encodeURIComponent(q)}\`, { signal: controller.signal });
        const data = (await res.json()) as { books: Result[] };
        setResults(data.books);
      } catch {
        // A newer search replaced this one
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);

  return (
    <div className="search">
      <label>Search the collection<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, author or shelf" /></label>
      {results && (
        <p aria-live="polite" className="search-results">
          {results.length === 0 ? 'No matches.' : results.map((b, i) => (
            <span key={b.id}>{i > 0 && ', '}<Link href={\`/books/\${b.id}\`}>{b.title}</Link></span>
          ))}
        </p>
      )}
    </div>
  );
}
`,
      "components/Nav.tsx": `import Link from 'next/link';
import { getSession } from '@/lib/session';
import { SignOutButton } from './SignOutButton';

export async function Nav() {
  const session = await getSession();
  return (
    <header className="nav">
      <div className="container nav-inner">
        <Link href="/" className="brand">Reading Room</Link>
        <nav aria-label="Main">
          <Link href="/books">Collection</Link>
          <Link href="/dashboard">My loans</Link>
          {session ? <SignOutButton /> : <Link href="/sign-in">Sign in</Link>}
        </nav>
      </div>
    </header>
  );
}
`,
      "components/SignInForm.tsx": `'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'Sign-in failed. Try again.');
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError('Could not reach the server. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
    </form>
  );
}
`,
      "components/SignOutButton.tsx": `'use client';

import { useRouter } from 'next/navigation';

export function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    await fetch('/api/auth/sign-out', { method: 'POST' });
    router.push('/');
    router.refresh();
  }
  return <button type="button" className="link-button" onClick={signOut}>Sign out</button>;
}
`,
      "lib/books.ts": `// Sample data. Replace these functions with queries to your database; pages only call the functions.

export type Book = { id: string; title: string; author: string; year: number; shelf: string; available: boolean; summary: string };

const BOOKS: Book[] = [
  { id: 'middlemarch', title: 'Middlemarch', author: 'George Eliot', year: 1871, shelf: 'Fiction', available: true, summary: 'A provincial town and the people who try, and mostly fail, to change it.' },
  { id: 'walden', title: 'Walden', author: 'Henry David Thoreau', year: 1854, shelf: 'Essays', available: false, summary: 'Two years in a cabin by a pond, and what living simply taught.' },
  { id: 'origin-of-species', title: 'On the Origin of Species', author: 'Charles Darwin', year: 1859, shelf: 'Science', available: true, summary: 'The argument for evolution by natural selection.' },
  { id: 'pride-and-prejudice', title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, shelf: 'Fiction', available: true, summary: 'First impressions, second thoughts and a very long walk.' },
  { id: 'meditations', title: 'Meditations', author: 'Marcus Aurelius', year: 180, shelf: 'Philosophy', available: false, summary: 'Private notes on how to live well, by an emperor.' },
  { id: 'moby-dick', title: 'Moby-Dick', author: 'Herman Melville', year: 1851, shelf: 'Fiction', available: true, summary: 'A captain, a whale and everything there is to know about both.' },
  { id: 'the-souls-of-black-folk', title: 'The Souls of Black Folk', author: 'W. E. B. Du Bois', year: 1903, shelf: 'Essays', available: true, summary: 'Essays on race, history and double consciousness in America.' },
  { id: 'principia-ethica', title: 'Principia Ethica', author: 'G. E. Moore', year: 1903, shelf: 'Philosophy', available: true, summary: 'What "good" means, and why it cannot be defined.' },
];

export function listBooks(query = ''): Book[] {
  const q = query.trim().toLowerCase();
  return q ? BOOKS.filter((b) => \`\${b.title} \${b.author} \${b.shelf}\`.toLowerCase().includes(q)) : BOOKS;
}

export function getBook(id: string): Book | undefined {
  return BOOKS.find((b) => b.id === id);
}

/** Books a reader has on loan. */
export function loansFor(userId: string): Book[] {
  return userId === 'demo' ? BOOKS.filter((b) => !b.available) : [];
}
`,
      "lib/session.ts": `import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySession } from './token';
import type { SessionData } from './token';

/** The signed-in reader, or null. Use in server components and route handlers. */
export async function getSession(): Promise<SessionData | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifySession(token) : null;
}
`,
      "lib/token.ts": `// Signed session tokens with the Web Crypto API, so the same code runs in middleware (Edge) and on Node.
// A token is "<base64 payload>.<base64 HMAC>"; changing either part makes it invalid.

export const SESSION_COOKIE = 'session';
export const SESSION_DAYS = 7;

export type SessionData = { userId: string; name: string; expires: number };

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === 'production') throw new Error('Set AUTH_SECRET to at least 32 random characters.');
  return 'development-only-secret-change-me-before-deploying';
}

const encoder = new TextEncoder();
const toBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function key() {
  return crypto.subtle.importKey('raw', encoder.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signSession(data: Omit<SessionData, 'expires'>): Promise<string> {
  const payload: SessionData = { ...data, expires: Date.now() + SESSION_DAYS * 86400000 };
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', await key(), encoder.encode(body)));
  return \`\${body}.\${toBase64Url(mac)}\`;
}

export async function verifySession(token: string): Promise<SessionData | null> {
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await key(), fromBase64Url(mac), encoder.encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SessionData;
    return data.expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}
`,
      "lib/users.ts": `// shortcut: one demo reader with a plain password so the starter runs; replace with your user table and a
// slow password hash (Argon2id, scrypt or bcrypt) before real people sign in.
const DEMO_USERS = [{ id: 'demo', name: 'Demo Reader', email: 'reader@readingroom.example', password: 'quiet please' }];

export async function checkPassword(email: string, password: string) {
  const user = DEMO_USERS.find((u) => u.email === email.trim().toLowerCase());
  return user && user.password === password ? { id: user.id, name: user.name } : null;
}
`,
      "middleware.ts": `import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/token';

// Pages under /dashboard need a valid session; everyone else goes to sign in and comes back after.
export async function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token && (await verifySession(token))) return NextResponse.next();
  const signIn = new URL('/sign-in', request.url);
  signIn.searchParams.set('next', request.nextUrl.pathname);
  return NextResponse.redirect(signIn);
}

export const config = { matcher: ['/dashboard/:path*'] };
`,
      "next.config.ts": `import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default nextConfig;
`,
      "package.json": `{
  "name": "reading-room",
  "private": true,
  "version": "1.0.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "next": "^15.3.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "typescript": "^5.8.0"
  }
}
`,
      "README.md": `# Next.js Starter

A small full-stack Next.js 15 app (App Router) to build on: a library called Reading Room with server-rendered pages, a dynamic route, API routes, a client-side search that calls the API, sign-in with a signed, HTTP-only session cookie, middleware that protects \`/dashboard\`, a not-found page and per-page titles.

## Start

\`\`\`bash
npm install
cp .env.example .env.local   # then set AUTH_SECRET to a long random value
npm run dev
\`\`\`

Open http://localhost:3000 and sign in with \`reader@readingroom.example\` and \`quiet please\`.

## What is where

| Path | What it does |
|---|---|
| \`app/layout.tsx\` | The page shell, site title template and footer |
| \`app/page.tsx\` | Home page (server component) |
| \`app/books/page.tsx\`, \`app/books/[id]/page.tsx\` | Collection list and one book |
| \`app/dashboard/page.tsx\` | Signed-in page, reads the session on the server |
| \`app/sign-in/page.tsx\` | Sign-in page; the form is \`components/SignInForm.tsx\` (client) |
| \`app/api/books/route.ts\` | \`GET /api/books?q=\` |
| \`app/api/auth/sign-in/route.ts\`, \`sign-out/route.ts\` | Set and clear the session cookie |
| \`middleware.ts\` | Sends signed-out visitors from \`/dashboard\` to sign in |
| \`lib/books.ts\` | Sample data; replace with your database |
| \`lib/users.ts\` | The demo reader; replace before real use |
| \`lib/token.ts\`, \`lib/session.ts\` | Signing and reading the session |
| \`public/images/\` | Photos, served at \`/images/...\` |

## Before you ship

- Replace \`lib/users.ts\` with your user table and a slow password hash (Argon2id, scrypt or bcrypt), and rate-limit \`/api/auth/sign-in\`.
- Set \`AUTH_SECRET\` in your host's environment. The app refuses to start in production without it.
- Replace \`lib/books.ts\` with real queries. Pages only call its functions, so nothing else changes.
- Or swap the hand-rolled session for Auth.js or Clerk if you need OAuth sign-in.

## Hosting

Vercel runs it as is. On Cloudflare, use OpenNext (\`@opennextjs/cloudflare\`); the session code uses Web Crypto, so it also runs in the Edge runtime.

## About the preview

The Marketplace preview runs this app entirely in your browser: the pages, components and API route code are the real files, while a small stand-in replaces Next.js's server, router and cookies. The downloaded project runs on the real Next.js server.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`public/images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`public/images/library.jpg\` | Home page hero | Landscape 4:3, at least 1600 x 1200 |
| \`public/images/reading-room.jpg\` | Home page, "The reading rooms", left | Landscape 3:2, at least 1600 x 1067 |
| \`public/images/iron-hall.jpg\` | Home page, "The reading rooms", right | Landscape 3:2, at least 1600 x 1067 |

**To swap a photo:** save yours over the old file with the same name (for example \`public/images/library.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`public/images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "tsconfig.json": `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
`,
      "lib/photoCredits.ts": `// Photo credits for the sample photos (some are CC BY, which needs a visible credit). Remove a line once you replace that photo.
export const PHOTO_CREDITS: { author: string; license: string; page: string }[] = [
  {
    "author": "Ralf Roletschek",
    "license": "CC BY 3.0",
    "page": "https://commons.wikimedia.org/wiki/File:13-11-02-olb-by-RalfR-03.jpg"
  },
  {
    "author": "Guywelch2000",
    "license": "CC BY 4.0",
    "page": "https://commons.wikimedia.org/wiki/File:Suzzallo_Reading_Room_University_of_Washington_restoration_Seattle_Washington_2026.jpg"
  },
  {
    "author": "Marie-Lan Nguyen",
    "license": "CC BY 2.0 fr",
    "page": "https://commons.wikimedia.org/wiki/File:Salle_de_lecture_Bibliotheque_Sainte-Genevieve_n03.jpg"
  }
];
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`public/images/library.jpg\`: wooden arches lined with old books leading through a historic library. By Ralf Roletschek, CC BY 3.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:13-11-02-olb-by-RalfR-03.jpg
- \`public/images/reading-room.jpg\`: gothic reading room with long tables, chandeliers and a stained glass window. By Guywelch2000, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Suzzallo_Reading_Room_University_of_Washington_restoration_Seattle_Washington_2026.jpg
- \`public/images/iron-hall.jpg\`: iron-vaulted reading room with long tables and green lamps. By Marie-Lan Nguyen, CC BY 2.0 fr, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Salle_de_lecture_Bibliotheque_Sainte-Genevieve_n03.jpg
`,
    },
    assets: ["public/images/library.jpg", "public/images/reading-room.jpg", "public/images/iron-hall.jpg"],
    preview: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reading Room</title>
  <style>
/* Reading Room. Concept: the library's own card catalogue. Oak-dark ink on paper, one banker's-lamp green for
   the way in, and the collection set as catalogue lines. Design tokens: change these first. */
:root {
  --bg: #f6f5f2;
  --surface: #fdfcfa;
  --text: #1c1b19;
  --muted: #5c5a55;
  --border: rgb(28 27 25 / 0.12);
  --field: #8a8880;
  --accent: #2f5d46;
  --on-accent: #ffffff;
  --error: #b42318;
  --ok: #2c6b3f;
  --radius: 6px;
  --ease: cubic-bezier(0.32, 0.72, 0, 1);
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --serif: Georgia, "Times New Roman", serif;
}

*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; background: var(--bg); color: var(--text); font: 16px/1.6 var(--font); }
img { display: block; max-width: 100%; height: auto; }
button, input { font: inherit; color: inherit; }
a { color: var(--accent); }
h1, h2 { font-family: var(--serif); font-weight: 400; line-height: 1.15; margin: 0 0 12px; overflow-wrap: break-word; }
h1 { font-size: clamp(2rem, 4.5vw, 3.2rem); letter-spacing: -0.01em; text-wrap: balance; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.container { width: min(100% - 40px, 68rem); margin-inline: auto; }
.skip { position: absolute; left: 12px; top: -60px; padding: 8px 12px; background: var(--text); color: var(--bg); }
.skip:focus { top: 12px; }
.nav { border-bottom: 1px solid var(--border); background: var(--surface); }
.nav-inner { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 64px; }
.brand { font-family: var(--serif); font-size: 1.3rem; color: var(--text); text-decoration: none; }
.nav nav { display: flex; align-items: center; gap: 20px; }
.nav nav a, .link-button { color: var(--muted); text-decoration: none; }
.link-button { border: 0; background: none; padding: 0; cursor: pointer; }
main { padding-block: 40px 80px; }
.footer { border-top: 1px solid var(--border); color: var(--muted); font-size: 0.85rem; }
.footer p { margin: 12px 0; }

.btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); color: var(--text); text-decoration: none; font-weight: 500; cursor: pointer; transition: transform 150ms var(--ease), background-color 150ms ease; }
.btn:active { transform: scale(0.97); }
.btn-primary { background: var(--accent); border-color: transparent; color: var(--on-accent); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: color-mix(in oklch, var(--text) 6%, var(--surface)); }
  .btn-primary:hover { background: color-mix(in oklch, var(--accent) 86%, black); }
  .nav nav a:hover, .link-button:hover { color: var(--text); }
}
.btn:disabled { opacity: 0.6; }
.lead { font-size: 1.15rem; color: var(--muted); }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }

.hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 40px; align-items: center; }
.hero img { aspect-ratio: 4 / 3; object-fit: cover; border-radius: var(--radius); }
@media (max-width: 760px) { .hero { grid-template-columns: minmax(0, 1fr); } }
.rooms { margin-top: 64px; }
.room-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 24px; }
.room-grid figure { margin: 0; }
.room-grid img { aspect-ratio: 3 / 2; object-fit: cover; border-radius: var(--radius); }
.room-grid figcaption { margin-top: 8px; color: var(--muted); }

.book-list { list-style: none; margin: 24px 0 0; padding: 0; border-top: 1px solid var(--border); }
.book-list li { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border); }
.book-list a { font-family: var(--serif); font-size: 1.1rem; color: var(--text); text-decoration-color: var(--border); text-underline-offset: 4px; }
.book-list span { color: var(--muted); }
/* Availability, written the way a catalogue card is stamped: words, no badge */
.tag { font-size: 0.9rem; color: var(--muted); }
.tag.on { color: var(--ok); font-weight: 500; }
@media (max-width: 640px) { .book-list li { grid-template-columns: minmax(0, 1fr); gap: 2px; } .tag { justify-self: start; } }
.search label, .form label { display: grid; gap: 6px; font-weight: 500; }
.search input, .form input { min-height: 44px; padding: 8px 12px; border: 1px solid var(--field); border-radius: var(--radius); background: var(--surface); font-weight: 400; }
.search-results { margin: 8px 0 0; }
.narrow { max-width: 26rem; }
.form { display: grid; gap: 16px; }
.error { color: var(--error); margin: 0; }
.book dl { display: grid; grid-template-columns: repeat(2, max-content); gap: 8px 32px; }
.book dt { color: var(--muted); }
.book dd { margin: 0; font-weight: 500; }

.preview-note { position: fixed; right: 12px; bottom: 12px; z-index: 50; max-width: 22rem; margin: 0; padding: 8px 12px; border-radius: 8px; background: #111; color: #fff; font: 13px/1.4 system-ui, sans-serif; }
  </style>
</head>
<body>
  <div id="root"></div>
  <p class="preview-note">Preview: the real pages and API code, with Next.js's server simulated in your browser.</p>
  <script type="module">
import * as __R from 'https://cdn.jsdelivr.net/npm/react@19.3.1/+esm';
import * as __J from 'https://cdn.jsdelivr.net/npm/react@19.3.1/jsx-runtime/+esm';
import * as __D from 'https://cdn.jsdelivr.net/npm/react-dom@19.3.1/client/+esm';
const __ext = (m) => ({ ...m, default: m.default ?? m, __esModule: true });

window.process = { env: { NODE_ENV: 'development' } };
const ORIGIN = 'https://preview.local';
const jar = new Map();
const nav = { go: () => {}, refresh: () => {} };
const LocCtx = __R.createContext({ path: '/', search: '' });

// next/link
function Link({ href, children, prefetch, replace, scroll, onClick, ...rest }) {
  return __R.createElement('a', { href: String(href), ...rest, onClick: (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    nav.go(String(href), Boolean(replace));
  } }, children);
}
// next/navigation
class RedirectSignal { constructor(to) { this.to = to; } }
class NotFoundSignal {}
const router = { push: (to) => nav.go(to), replace: (to) => nav.go(to, true), refresh: () => nav.refresh(), back: () => nav.go('/'), forward: () => {}, prefetch: () => {} };
const navigation = {
  useRouter: () => router,
  usePathname: () => __R.useContext(LocCtx).path,
  useSearchParams: () => new URLSearchParams(__R.useContext(LocCtx).search),
  useParams: () => __R.useContext(LocCtx).params || {},
  redirect: (to) => { throw new RedirectSignal(to); },
  permanentRedirect: (to) => { throw new RedirectSignal(to); },
  notFound: () => { throw new NotFoundSignal(); },
};
// next/headers: cookies live in memory for the preview
const cookieStore = () => ({
  get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
  getAll: () => [...jar].map(([name, value]) => ({ name, value })),
  has: (name) => jar.has(name),
  set: (name, value) => { jar.set(name, value); },
  delete: (name) => { jar.delete(name); },
});
// next/server
class NextResponse extends Response {
  constructor(body, init) {
    super(body, init);
    this._cookies = [];
    this.cookies = { set: (name, value) => { this._cookies.push([name, value]); }, delete: (name) => { this._cookies.push([name, null]); } };
  }
  static json(data, init = {}) { return new NextResponse(JSON.stringify(data), { ...init, headers: { 'content-type': 'application/json', ...(init.headers || {}) } }); }
  static next() { const r = new NextResponse(null); r._next = true; return r; }
  static redirect(url, status = 307) { const r = new NextResponse(null, { status }); r._redirect = String(url); return r; }
}
// <html> and <body> from the root layout become fragments inside the preview's own page
const unwrap = (type, props) => (type === 'html' || type === 'body' || type === 'head' ? [__R.Fragment, { children: props.children }] : [type, props]);
const jsxRuntime = { ...__J, jsx: (t, p, k) => __J.jsx(...unwrap(t, p), k), jsxs: (t, p, k) => __J.jsxs(...unwrap(t, p), k), __esModule: true };
const EXTERNALS = {
  react: __ext(__R),
  'react/jsx-runtime': jsxRuntime,
  'react-dom/client': __ext(__D),
  'next/link': { __esModule: true, default: Link },
  'next/navigation': { __esModule: true, ...navigation },
  'next/headers': { __esModule: true, cookies: async () => cookieStore(), headers: async () => new Headers() },
  'next/server': { __esModule: true, NextResponse, NextRequest: Request },
  next: { __esModule: true },
};

const MODULES = {
"app/api/auth/sign-in/route.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const server_1 = require("next/server");
const users_1 = require("@/lib/users");
const token_1 = require("@/lib/token");
// POST /api/auth/sign-in  { email, password }
async function POST(request) {
    let body;
    try {
        body = await request.json();
    }
    catch {
        return server_1.NextResponse.json({ error: 'Send JSON with an email and a password.' }, { status: 400 });
    }
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password)
        return server_1.NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
    const user = await (0, users_1.checkPassword)(email, password);
    if (!user)
        return server_1.NextResponse.json({ error: 'That email and password do not match.' }, { status: 401 });
    const response = server_1.NextResponse.json({ ok: true });
    response.cookies.set(token_1.SESSION_COOKIE, await (0, token_1.signSession)({ userId: user.id, name: user.name }), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: token_1.SESSION_DAYS * 86400,
    });
    return response;
}

},
"app/api/auth/sign-out/route.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const server_1 = require("next/server");
const token_1 = require("@/lib/token");
// POST /api/auth/sign-out
async function POST() {
    const response = server_1.NextResponse.json({ ok: true });
    response.cookies.delete(token_1.SESSION_COOKIE);
    return response;
}

},
"app/api/books/route.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
const server_1 = require("next/server");
const books_1 = require("@/lib/books");
// GET /api/books?q=austen
async function GET(request) {
    const q = new URL(request.url).searchParams.get('q') ?? '';
    const books = (0, books_1.listBooks)(q.slice(0, 100)).map(({ id, title, author, available }) => ({ id, title, author, available }));
    return server_1.NextResponse.json({ books });
}

},
"app/books/page.tsx": function (require, module, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.metadata = void 0;
exports.default = BooksPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const books_1 = require("@/lib/books");
const BookSearch_1 = require("@/components/BookSearch");
exports.metadata = { title: 'Collection' };
function BooksPage() {
    const books = (0, books_1.listBooks)();
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h1", { children: "The collection" }), (0, jsx_runtime_1.jsxs)("p", { className: "lead", children: ["This list is rendered on the server. The search box below asks the ", (0, jsx_runtime_1.jsx)("code", { children: "/api/books" }), " route as you type."] }), (0, jsx_runtime_1.jsx)(BookSearch_1.BookSearch, {}), (0, jsx_runtime_1.jsx)("ul", { className: "book-list", children: books.map((b) => ((0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: \`/books/\${b.id}\`, children: b.title }), (0, jsx_runtime_1.jsxs)("span", { children: [b.author, ", ", b.year] }), (0, jsx_runtime_1.jsx)("span", { className: b.available ? 'tag on' : 'tag', children: b.available ? 'On the shelf' : 'On loan' })] }, b.id))) })] }));
}

},
"app/books/[id]/page.tsx": function (require, module, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = BookPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const books_1 = require("@/lib/books");
// Next.js 15 passes route params as a promise
async function BookPage({ params }) {
    const { id } = await params;
    const book = (0, books_1.getBook)(id);
    if (!book)
        (0, navigation_1.notFound)();
    return ((0, jsx_runtime_1.jsxs)("article", { className: "book", children: [(0, jsx_runtime_1.jsx)("p", { children: (0, jsx_runtime_1.jsx)(link_1.default, { href: "/books", children: "Back to the collection" }) }), (0, jsx_runtime_1.jsx)("h1", { children: book.title }), (0, jsx_runtime_1.jsxs)("p", { className: "lead", children: [book.author, ", ", book.year] }), (0, jsx_runtime_1.jsx)("p", { children: book.summary }), (0, jsx_runtime_1.jsxs)("dl", { children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("dt", { children: "Shelf" }), (0, jsx_runtime_1.jsx)("dd", { children: book.shelf })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("dt", { children: "Status" }), (0, jsx_runtime_1.jsx)("dd", { children: book.available ? 'On the shelf' : 'On loan' })] })] })] }));
}

},
"app/dashboard/page.tsx": function (require, module, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.metadata = void 0;
exports.default = DashboardPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const session_1 = require("@/lib/session");
const books_1 = require("@/lib/books");
exports.metadata = { title: 'My loans' };
async function DashboardPage() {
    // middleware.ts already sends signed-out visitors away; this check keeps the page safe on its own
    const session = await (0, session_1.getSession)();
    if (!session)
        (0, navigation_1.redirect)('/sign-in?next=/dashboard');
    const loans = (0, books_1.loansFor)(session.userId);
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsxs)("h1", { children: ["Hello, ", session.name] }), (0, jsx_runtime_1.jsx)("p", { className: "lead", children: loans.length ? \`You have \${loans.length} \${loans.length === 1 ? 'book' : 'books'} on loan.\` : 'You have nothing on loan.' }), (0, jsx_runtime_1.jsx)("ul", { className: "book-list", children: loans.map((b) => ((0, jsx_runtime_1.jsxs)("li", { children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: \`/books/\${b.id}\`, children: b.title }), (0, jsx_runtime_1.jsx)("span", { children: b.author }), (0, jsx_runtime_1.jsx)("span", { className: "tag", children: "Due back in 14 days" })] }, b.id))) })] }));
}

},
"app/layout.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.metadata = void 0;
exports.default = RootLayout;
const jsx_runtime_1 = require("react/jsx-runtime");
const Nav_1 = require("@/components/Nav");
const photoCredits_1 = require("@/lib/photoCredits");
require("./globals.css");
exports.metadata = {
    title: { default: 'Reading Room', template: '%s | Reading Room' },
    description: 'Browse the collection, borrow books and see your loans.',
};
function RootLayout({ children }) {
    return ((0, jsx_runtime_1.jsx)("html", { lang: "en", children: (0, jsx_runtime_1.jsxs)("body", { children: [(0, jsx_runtime_1.jsx)("a", { className: "skip", href: "#main", children: "Skip to content" }), (0, jsx_runtime_1.jsx)(Nav_1.Nav, {}), (0, jsx_runtime_1.jsx)("main", { id: "main", className: "container", children: children }), (0, jsx_runtime_1.jsx)("footer", { className: "footer", children: (0, jsx_runtime_1.jsxs)("div", { className: "container", children: [(0, jsx_runtime_1.jsx)("p", { children: "Reading Room, a Next.js starter." }), (0, jsx_runtime_1.jsxs)("p", { className: "credits", children: ["Photos:", ' ', photoCredits_1.PHOTO_CREDITS.map((c, i) => ((0, jsx_runtime_1.jsxs)("span", { children: [i > 0 && ', ', (0, jsx_runtime_1.jsx)("a", { href: c.page, children: c.author }), " (", c.license, ")"] }, c.page))), ", via Wikimedia Commons."] })] }) })] }) }));
}

},
"app/not-found.tsx": function (require, module, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NotFound;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
function NotFound() {
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h1", { children: "Not on our shelves" }), (0, jsx_runtime_1.jsx)("p", { className: "lead", children: "That page does not exist." }), (0, jsx_runtime_1.jsx)(link_1.default, { href: "/books", className: "btn btn-primary", children: "Browse the collection" })] }));
}

},
"app/page.tsx": function (require, module, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = HomePage;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const books_1 = require("@/lib/books");
function HomePage() {
    const books = (0, books_1.listBooks)();
    const available = books.filter((b) => b.available).length;
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("section", { className: "hero", children: [(0, jsx_runtime_1.jsx)("img", { src: "images/library.jpg", alt: "Wooden arches lined with old books in a historic library", width: 1280, height: 850 }), (0, jsx_runtime_1.jsxs)("div", { className: "hero-copy", children: [(0, jsx_runtime_1.jsxs)("h1", { children: [available, " of ", books.length, " books are on the shelf today."] }), (0, jsx_runtime_1.jsx)("p", { className: "lead", children: "Borrow one and it is yours for 14 days. Sign in to see what you have out." }), (0, jsx_runtime_1.jsx)("div", { className: "actions", children: (0, jsx_runtime_1.jsx)(link_1.default, { href: "/books", className: "btn btn-primary", children: "Browse the collection" }) })] })] }), (0, jsx_runtime_1.jsxs)("section", { className: "rooms", "aria-labelledby": "rooms-title", children: [(0, jsx_runtime_1.jsx)("h2", { id: "rooms-title", children: "The reading rooms" }), (0, jsx_runtime_1.jsxs)("div", { className: "room-grid", children: [(0, jsx_runtime_1.jsxs)("figure", { children: [(0, jsx_runtime_1.jsx)("img", { src: "images/reading-room.jpg", alt: "A gothic reading room with long tables, chandeliers and a stained glass window", width: 1280, height: 960, loading: "lazy" }), (0, jsx_runtime_1.jsx)("figcaption", { children: "The long room, open every day until nine." })] }), (0, jsx_runtime_1.jsxs)("figure", { children: [(0, jsx_runtime_1.jsx)("img", { src: "images/iron-hall.jpg", alt: "An iron-vaulted reading room with long tables and green lamps", width: 1280, height: 850, loading: "lazy" }), (0, jsx_runtime_1.jsx)("figcaption", { children: "The iron hall, kept quiet for study." })] })] })] })] }));
}

},
"app/sign-in/page.tsx": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.metadata = void 0;
exports.default = SignInPage;
const jsx_runtime_1 = require("react/jsx-runtime");
const SignInForm_1 = require("@/components/SignInForm");
exports.metadata = { title: 'Sign in' };
async function SignInPage({ searchParams }) {
    const { next } = await searchParams;
    // Only send people on to a page on this site
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
    return ((0, jsx_runtime_1.jsxs)("section", { className: "narrow", children: [(0, jsx_runtime_1.jsx)("h1", { children: "Sign in" }), (0, jsx_runtime_1.jsxs)("p", { className: "lead", children: ["Use ", (0, jsx_runtime_1.jsx)("code", { children: "reader@readingroom.example" }), " and ", (0, jsx_runtime_1.jsx)("code", { children: "quiet please" }), " to try it."] }), (0, jsx_runtime_1.jsx)(SignInForm_1.SignInForm, { next: safeNext })] }));
}

},
"components/BookSearch.tsx": function (require, module, exports) {
'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookSearch = BookSearch;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const link_1 = __importDefault(require("next/link"));
function BookSearch() {
    const [q, setQ] = (0, react_1.useState)('');
    const [results, setResults] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        if (!q.trim()) {
            setResults(null);
            return;
        }
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(\`/api/books?q=\${encodeURIComponent(q)}\`, { signal: controller.signal });
                const data = (await res.json());
                setResults(data.books);
            }
            catch {
                // A newer search replaced this one
            }
        }, 200);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [q]);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "search", children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Search the collection", (0, jsx_runtime_1.jsx)("input", { type: "search", value: q, onChange: (e) => setQ(e.target.value), placeholder: "Title, author or shelf" })] }), results && ((0, jsx_runtime_1.jsx)("p", { "aria-live": "polite", className: "search-results", children: results.length === 0 ? 'No matches.' : results.map((b, i) => ((0, jsx_runtime_1.jsxs)("span", { children: [i > 0 && ', ', (0, jsx_runtime_1.jsx)(link_1.default, { href: \`/books/\${b.id}\`, children: b.title })] }, b.id))) }))] }));
}

},
"components/Nav.tsx": function (require, module, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Nav = Nav;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const session_1 = require("@/lib/session");
const SignOutButton_1 = require("./SignOutButton");
async function Nav() {
    const session = await (0, session_1.getSession)();
    return ((0, jsx_runtime_1.jsx)("header", { className: "nav", children: (0, jsx_runtime_1.jsxs)("div", { className: "container nav-inner", children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: "/", className: "brand", children: "Reading Room" }), (0, jsx_runtime_1.jsxs)("nav", { "aria-label": "Main", children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: "/books", children: "Collection" }), (0, jsx_runtime_1.jsx)(link_1.default, { href: "/dashboard", children: "My loans" }), session ? (0, jsx_runtime_1.jsx)(SignOutButton_1.SignOutButton, {}) : (0, jsx_runtime_1.jsx)(link_1.default, { href: "/sign-in", children: "Sign in" })] })] }) }));
}

},
"components/SignInForm.tsx": function (require, module, exports) {
'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignInForm = SignInForm;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const navigation_1 = require("next/navigation");
function SignInForm({ next }) {
    const router = (0, navigation_1.useRouter)();
    const [error, setError] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    async function submit(e) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setBusy(true);
        setError('');
        try {
            const res = await fetch('/api/auth/sign-in', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
            });
            if (!res.ok) {
                const data = (await res.json().catch(() => ({})));
                setError(data.error ?? 'Sign-in failed. Try again.');
                return;
            }
            router.push(next);
            router.refresh();
        }
        catch {
            setError('Could not reach the server. Check your connection.');
        }
        finally {
            setBusy(false);
        }
    }
    return ((0, jsx_runtime_1.jsxs)("form", { className: "form", onSubmit: submit, children: [(0, jsx_runtime_1.jsxs)("label", { children: ["Email", (0, jsx_runtime_1.jsx)("input", { name: "email", type: "email", autoComplete: "username", required: true })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Password", (0, jsx_runtime_1.jsx)("input", { name: "password", type: "password", autoComplete: "current-password", required: true })] }), error && (0, jsx_runtime_1.jsx)("p", { className: "error", role: "alert", children: error }), (0, jsx_runtime_1.jsx)("button", { className: "btn btn-primary", type: "submit", disabled: busy, children: busy ? 'Signing in...' : 'Sign in' })] }));
}

},
"components/SignOutButton.tsx": function (require, module, exports) {
'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SignOutButton = SignOutButton;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
function SignOutButton() {
    const router = (0, navigation_1.useRouter)();
    async function signOut() {
        await fetch('/api/auth/sign-out', { method: 'POST' });
        router.push('/');
        router.refresh();
    }
    return (0, jsx_runtime_1.jsx)("button", { type: "button", className: "link-button", onClick: signOut, children: "Sign out" });
}

},
"lib/books.ts": function (require, module, exports) {
"use strict";
// Sample data. Replace these functions with queries to your database; pages only call the functions.
Object.defineProperty(exports, "__esModule", { value: true });
exports.listBooks = listBooks;
exports.getBook = getBook;
exports.loansFor = loansFor;
const BOOKS = [
    { id: 'middlemarch', title: 'Middlemarch', author: 'George Eliot', year: 1871, shelf: 'Fiction', available: true, summary: 'A provincial town and the people who try, and mostly fail, to change it.' },
    { id: 'walden', title: 'Walden', author: 'Henry David Thoreau', year: 1854, shelf: 'Essays', available: false, summary: 'Two years in a cabin by a pond, and what living simply taught.' },
    { id: 'origin-of-species', title: 'On the Origin of Species', author: 'Charles Darwin', year: 1859, shelf: 'Science', available: true, summary: 'The argument for evolution by natural selection.' },
    { id: 'pride-and-prejudice', title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, shelf: 'Fiction', available: true, summary: 'First impressions, second thoughts and a very long walk.' },
    { id: 'meditations', title: 'Meditations', author: 'Marcus Aurelius', year: 180, shelf: 'Philosophy', available: false, summary: 'Private notes on how to live well, by an emperor.' },
    { id: 'moby-dick', title: 'Moby-Dick', author: 'Herman Melville', year: 1851, shelf: 'Fiction', available: true, summary: 'A captain, a whale and everything there is to know about both.' },
    { id: 'the-souls-of-black-folk', title: 'The Souls of Black Folk', author: 'W. E. B. Du Bois', year: 1903, shelf: 'Essays', available: true, summary: 'Essays on race, history and double consciousness in America.' },
    { id: 'principia-ethica', title: 'Principia Ethica', author: 'G. E. Moore', year: 1903, shelf: 'Philosophy', available: true, summary: 'What "good" means, and why it cannot be defined.' },
];
function listBooks(query = '') {
    const q = query.trim().toLowerCase();
    return q ? BOOKS.filter((b) => \`\${b.title} \${b.author} \${b.shelf}\`.toLowerCase().includes(q)) : BOOKS;
}
function getBook(id) {
    return BOOKS.find((b) => b.id === id);
}
/** Books a reader has on loan. */
function loansFor(userId) {
    return userId === 'demo' ? BOOKS.filter((b) => !b.available) : [];
}

},
"lib/session.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSession = getSession;
const headers_1 = require("next/headers");
const token_1 = require("./token");
/** The signed-in reader, or null. Use in server components and route handlers. */
async function getSession() {
    const token = (await (0, headers_1.cookies)()).get(token_1.SESSION_COOKIE)?.value;
    return token ? (0, token_1.verifySession)(token) : null;
}

},
"lib/token.ts": function (require, module, exports) {
"use strict";
// Signed session tokens with the Web Crypto API, so the same code runs in middleware (Edge) and on Node.
// A token is "<base64 payload>.<base64 HMAC>"; changing either part makes it invalid.
Object.defineProperty(exports, "__esModule", { value: true });
exports.SESSION_DAYS = exports.SESSION_COOKIE = void 0;
exports.signSession = signSession;
exports.verifySession = verifySession;
exports.SESSION_COOKIE = 'session';
exports.SESSION_DAYS = 7;
function secret() {
    const value = process.env.AUTH_SECRET;
    if (value && value.length >= 32)
        return value;
    if (process.env.NODE_ENV === 'production')
        throw new Error('Set AUTH_SECRET to at least 32 random characters.');
    return 'development-only-secret-change-me-before-deploying';
}
const encoder = new TextEncoder();
const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
const fromBase64Url = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function key() {
    return crypto.subtle.importKey('raw', encoder.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function signSession(data) {
    const payload = { ...data, expires: Date.now() + exports.SESSION_DAYS * 86400000 };
    const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
    const mac = new Uint8Array(await crypto.subtle.sign('HMAC', await key(), encoder.encode(body)));
    return \`\${body}.\${toBase64Url(mac)}\`;
}
async function verifySession(token) {
    const [body, mac] = token.split('.');
    if (!body || !mac)
        return null;
    try {
        const ok = await crypto.subtle.verify('HMAC', await key(), fromBase64Url(mac), encoder.encode(body));
        if (!ok)
            return null;
        const data = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
        return data.expires > Date.now() ? data : null;
    }
    catch {
        return null;
    }
}

},
"lib/users.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkPassword = checkPassword;
// shortcut: one demo reader with a plain password so the starter runs; replace with your user table and a
// slow password hash (Argon2id, scrypt or bcrypt) before real people sign in.
const DEMO_USERS = [{ id: 'demo', name: 'Demo Reader', email: 'reader@readingroom.example', password: 'quiet please' }];
async function checkPassword(email, password) {
    const user = DEMO_USERS.find((u) => u.email === email.trim().toLowerCase());
    return user && user.password === password ? { id: user.id, name: user.name } : null;
}

},
"middleware.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.middleware = middleware;
const server_1 = require("next/server");
const token_1 = require("@/lib/token");
// Pages under /dashboard need a valid session; everyone else goes to sign in and comes back after.
async function middleware(request) {
    const token = request.cookies.get(token_1.SESSION_COOKIE)?.value;
    if (token && (await (0, token_1.verifySession)(token)))
        return server_1.NextResponse.next();
    const signIn = new URL('/sign-in', request.url);
    signIn.searchParams.set('next', request.nextUrl.pathname);
    return server_1.NextResponse.redirect(signIn);
}
exports.config = { matcher: ['/dashboard/:path*'] };

},
"lib/photoCredits.ts": function (require, module, exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PHOTO_CREDITS = void 0;
// Photo credits for the sample photos (some are CC BY, which needs a visible credit). Remove a line once you replace that photo.
exports.PHOTO_CREDITS = [
    {
        "author": "Ralf Roletschek",
        "license": "CC BY 3.0",
        "page": "https://commons.wikimedia.org/wiki/File:13-11-02-olb-by-RalfR-03.jpg"
    },
    {
        "author": "Guywelch2000",
        "license": "CC BY 4.0",
        "page": "https://commons.wikimedia.org/wiki/File:Suzzallo_Reading_Room_University_of_Washington_restoration_Seattle_Washington_2026.jpg"
    },
    {
        "author": "Marie-Lan Nguyen",
        "license": "CC BY 2.0 fr",
        "page": "https://commons.wikimedia.org/wiki/File:Salle_de_lecture_Bibliotheque_Sainte-Genevieve_n03.jpg"
    }
];

}
};
const SOURCES_CLIENT = {"components/BookSearch.tsx":true,"components/SignInForm.tsx":true,"components/SignOutButton.tsx":true};

const __resolve = (from, spec) => {
  if (spec in EXTERNALS) return spec;
  let base;
  if (spec.startsWith('@/')) base = spec.slice(2);
  else if (spec.startsWith('.')) {
    const parts = from.split('/').slice(0, -1);
    for (const p of spec.split('/')) { if (p === '..') parts.pop(); else if (p !== '.') parts.push(p); }
    base = parts.join('/');
  } else throw new Error('The preview cannot load "' + spec + '"');
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) if ((base + ext) in MODULES || (base + ext).endsWith('.css')) return base + ext;
  throw new Error('Not found: ' + spec + ' from ' + from);
};
const __cache = {};
const __require = (id) => {
  if (id in EXTERNALS) return EXTERNALS[id];
  if (id.endsWith('.css')) return {};
  if (__cache[id]) return __cache[id].exports;
  const module = { exports: {} };
  __cache[id] = module;
  MODULES[id].call(null, (spec) => __require(__resolve(id, spec)), module, module.exports);
  if (typeof AFTER_LOAD === 'function') AFTER_LOAD(id, module);
  return module.exports;
};

// Server components (files without 'use client') can be async: their promise is cached per navigation and read with use()
let generation = 0;
let locKey = '';
const promises = new Map();
let NotFoundPage = () => null;
function signal(err) {
  if (err instanceof RedirectSignal) { setTimeout(() => nav.go(err.to, true)); return null; }
  if (err instanceof NotFoundSignal) return __R.createElement(NotFoundPage);
  throw err;
}
const propsKey = (props) => JSON.stringify(props, (k, v) => (k === 'children' ? undefined : v && typeof v.then === 'function' ? '~' : v));
function serverComponent(fn, name) {
  const Wrapped = (props) => {
    const key = name + '|' + generation + '|' + locKey + '|' + propsKey(props);
    let pending = promises.get(key);
    if (!pending) {
      let out;
      try { out = fn(props); } catch (err) { return signal(err); }
      if (!out || typeof out.then !== 'function') return out;
      pending = out.catch(signal);
      promises.set(key, pending);
    }
    return __R.use(pending);
  };
  Wrapped.displayName = name;
  return Wrapped;
}
const AFTER_LOAD = (id, module) => {
  if (!id.endsWith('.tsx') || SOURCES_CLIENT[id]) return;
  for (const [k, v] of Object.entries(module.exports)) {
    if (typeof v === 'function' && (k === 'default' || /^[A-Z]/.test(k))) module.exports[k] = serverComponent(v, id + '#' + k);
  }
};

// Routes from the app/ folder
const PAGES = Object.keys(MODULES).filter((p) => /^app\\/(.*\\/)?page\\.tsx$/.test(p)).map((file) => {
  const parts = file.replace(/^app\\/?/, '').replace(/\\/?page\\.tsx$/, '').split('/').filter(Boolean);
  const names = [];
  const re = new RegExp('^/' + parts.map((s) => (s.startsWith('[') ? (names.push(s.slice(1, -1)), '([^/]+)') : s.replace(/[.*+?^$()|]/g, '\\\\$&'))).join('/') + '$');
  return { file, re, names };
});
const API = Object.keys(MODULES).filter((p) => /^app\\/api\\/.*route\\.ts$/.test(p)).map((file) => ({ file, path: '/' + file.replace(/^app\\//, '').replace(/\\/route\\.ts$/, '') }));
function matchPage(path) {
  for (const p of PAGES) {
    const m = p.re.exec(path === '/' ? '/' : path.replace(/\\/$/, ''));
    if (m) return { file: p.file, params: Object.fromEntries(p.names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

// API routes run in the page: fetch('/api/...') calls the route's exported GET or POST
const realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, ORIGIN);
  if (url.origin !== ORIGIN) return realFetch(input, init);
  const route = API.find((r) => r.path === url.pathname);
  if (!route) return new Response('Not found', { status: 404 });
  const handler = __require(route.file)[(init.method || 'GET').toUpperCase()];
  if (!handler) return new Response(null, { status: 405 });
  await new Promise((r) => setTimeout(r, 120)); // a little network delay, so loading states show
  const res = await handler(new Request(url, init), { params: Promise.resolve({}) });
  for (const [name, value] of res._cookies || []) { if (value === null) jar.delete(name); else jar.set(name, value); }
  return res;
};

// Middleware runs before each navigation, like on the server
async function runMiddleware(url) {
  if (!MODULES['middleware.ts']) return url;
  const mw = __require('middleware.ts');
  const matchers = (mw.config?.matcher ? [].concat(mw.config.matcher) : ['/:path*']).map((m) => new RegExp('^' + m.replace(/\\/:path\\*$/, '(/.*)?').replace(/:\\w+/g, '[^/]+') + '$'));
  if (!matchers.some((re) => re.test(url.pathname))) return url;
  const res = await mw.middleware({ url: url.href, nextUrl: url, cookies: cookieStore() });
  return res && res._redirect ? new URL(res._redirect, ORIGIN) : url;
}

const layout = __require('app/layout.tsx');
if (MODULES['app/not-found.tsx']) NotFoundPage = __require('app/not-found.tsx').default;
function titleFor(pageModule) {
  const t = layout.metadata?.title;
  const own = pageModule?.metadata?.title;
  if (own && t && typeof t === 'object' && t.template) return t.template.replace('%s', own);
  return own || (t && typeof t === 'object' ? t.default : t) || 'Preview';
}

function PreviewApp() {
  const [loc, setLoc] = __R.useState({ path: '/', search: '', params: {}, gen: 0 });
  nav.go = async (to, replace) => {
    let url = new URL(to, ORIGIN);
    url = await runMiddleware(url);
    generation += 1;
    promises.clear();
    __R.startTransition(() => setLoc({ path: url.pathname, search: url.search, params: matchPage(url.pathname)?.params || {}, gen: generation }));
    scrollTo(0, 0);
  };
  nav.refresh = () => {
    generation += 1;
    promises.clear();
    __R.startTransition(() => setLoc((l) => ({ ...l, gen: generation })));
  };
  locKey = loc.path + loc.search;
  const match = matchPage(loc.path);
  const pageModule = match ? __require(match.file) : null;
  __R.useEffect(() => { document.title = titleFor(pageModule); }, [pageModule]);
  const Page = pageModule ? pageModule.default : NotFoundPage;
  const props = { params: Promise.resolve(loc.params), searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(loc.search))) };
  return __R.createElement(LocCtx.Provider, { value: loc },
    __R.createElement(__R.Suspense, { fallback: null },
      __R.createElement(layout.default, null, __R.createElement(Page, props))));
}
__D.createRoot(document.getElementById('root')).render(__R.createElement(PreviewApp));

  </script>
</body>
</html>`,
  },
  {
    id: "tailwind-css-design-starter",
    title: "Tailwind CSS Design Starter",
    label: "Tailwind Starter - Prizm",
    category: 'template',
    description: "Configurable frontend starter with Tailwind CSS, semantic design tokens, responsive layouts, and reusable UI patterns.",
    tagline: "Tailwind CSS v4 with semantic tokens, layouts and ready UI patterns.",
    badge: "Template · Project starter",
    priceCents: 2000,
    priceDisplay: '$20',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ["Tailwind CSS 4", "HTML5"],
    tags: ["tailwind", "tokens", "css", "starter"],
    previewColors: ["#6B4423", "#F5F6F2", "#1B1E17"],
    installCommand: "npm install && npm run dev",
    files: {
      ".gitignore": `node_modules
dist
`,
      "components.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Components | Fieldwork</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600&family=Atkinson+Hyperlegible+Next:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="dist/output.css" />
</head>
<body class="bg-canvas font-sans text-ink antialiased">
  <header class="border-b border-line bg-surface">
    <div class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-6 px-5">
      <a href="index.html" class="font-display text-xl font-semibold">Fieldwork</a>
      <div class="flex items-center gap-4">
        <a href="index.html" class="text-muted hover:text-ink">Back to the page</a>
        <button type="button" class="btn btn-secondary min-h-9 px-3 text-sm" data-theme-toggle>Dark</button>
      </div>
    </div>
  </header>

  <!-- Each section is self-contained: copy the markup you need into your own pages -->
  <main class="mx-auto grid max-w-6xl gap-14 px-5 py-14">
    <div>
      <h1 class="font-display text-5xl font-semibold">Components</h1>
      <p class="mt-3 max-w-xl text-muted">Copy the markup you need. Every colour comes from the tokens in <code class="rounded bg-line px-1.5">src/input.css</code>, so they follow light and dark.</p>
    </div>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Buttons</h2>
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" class="btn btn-primary">Primary</button>
        <button type="button" class="btn btn-secondary">Secondary</button>
        <button type="button" class="btn text-danger hover:bg-danger/10">Delete</button>
        <button type="button" class="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50" disabled>Disabled</button>
      </div>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Form fields</h2>
      <form class="grid max-w-md gap-5" novalidate>
        <div class="field">
          <label for="c-name">Field name</label>
          <input id="c-name" class="input" placeholder="North meadow" />
        </div>
        <div class="field">
          <label for="c-area">Area in hectares</label>
          <input id="c-area" class="input" inputmode="decimal" value="-4" aria-invalid="true" aria-describedby="c-area-err" />
          <p id="c-area-err" class="text-sm text-danger">The area must be more than 0.</p>
        </div>
        <fieldset class="grid gap-2">
          <legend class="mb-1 text-sm font-medium">Crop</legend>
          <label class="flex items-center gap-2"><input type="radio" name="crop" checked class="accent-accent" /> Wheat</label>
          <label class="flex items-center gap-2"><input type="radio" name="crop" class="accent-accent" /> Barley</label>
          <label class="flex items-center gap-2"><input type="radio" name="crop" class="accent-accent" /> Grass</label>
        </fieldset>
        <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-accent" /> Organic</label>
      </form>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Alerts and badges</h2>
      <div class="grid gap-3">
        <p class="rounded-md bg-success/10 px-4 py-3 text-success" role="status">Saved. The field log is up to date.</p>
        <p class="rounded-md bg-warning/10 px-4 py-3 text-warning">Rain is forecast during the spraying window.</p>
        <p class="rounded-md bg-danger/10 px-4 py-3 text-danger" role="alert">Sync failed. Your entries are kept on this device.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <span class="rounded-sm bg-accent-soft px-2 py-0.5 text-sm font-medium text-accent">Planned</span>
        <span class="rounded-sm bg-success/10 px-2 py-0.5 text-sm font-medium text-success">Harvested</span>
        <span class="rounded-sm bg-line px-2 py-0.5 text-sm font-medium text-muted">Fallow</span>
      </div>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Cards</h2>
      <div class="grid gap-6 md:grid-cols-3">
        <article class="card"><h3 class="font-semibold">North meadow</h3><p class="mt-1 text-muted">12.4 ha, wheat</p><p class="mt-4 font-display text-3xl font-semibold">8.1 t/ha</p></article>
        <article class="card"><h3 class="font-semibold">River field</h3><p class="mt-1 text-muted">7.9 ha, barley</p><p class="mt-4 font-display text-3xl font-semibold">6.4 t/ha</p></article>
        <article class="card"><h3 class="font-semibold">Top paddock</h3><p class="mt-1 text-muted">4.2 ha, grass</p><p class="mt-4 font-display text-3xl font-semibold">3 cuts</p></article>
      </div>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Table</h2>
      <div class="overflow-x-auto rounded-(--radius-card) border border-line bg-surface">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-line text-muted"><tr><th class="px-4 py-3 font-medium">Date</th><th class="px-4 py-3 font-medium">Field</th><th class="px-4 py-3 font-medium">Job</th><th class="px-4 py-3 text-right font-medium">Hours</th></tr></thead>
          <tbody class="divide-y divide-line">
            <tr><td class="px-4 py-3">12 Mar</td><td class="px-4 py-3">North meadow</td><td class="px-4 py-3">Drilling</td><td class="px-4 py-3 text-right tabular-nums">6.5</td></tr>
            <tr><td class="px-4 py-3">14 Mar</td><td class="px-4 py-3">River field</td><td class="px-4 py-3">Rolling</td><td class="px-4 py-3 text-right tabular-nums">3.0</td></tr>
            <tr><td class="px-4 py-3">2 Apr</td><td class="px-4 py-3">North meadow</td><td class="px-4 py-3">Fertiliser</td><td class="px-4 py-3 text-right tabular-nums">2.5</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
  <script src="src/theme.js"></script>
</body>
</html>
`,
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fieldwork, a Tailwind starter</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600&family=Atkinson+Hyperlegible+Next:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="dist/output.css" />
</head>
<body class="bg-canvas font-sans text-ink antialiased">
  <a href="#main" class="absolute -top-20 left-3 z-50 bg-ink px-3 py-2 text-canvas focus:top-3">Skip to content</a>

  <header class="border-b border-line bg-surface">
    <div class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-6 px-5">
      <a href="index.html" class="font-display text-xl font-semibold">Fieldwork</a>
      <nav aria-label="Main" class="hidden items-center gap-6 text-muted sm:flex">
        <a href="#features" class="hover:text-ink">Features</a>
        <a href="#pricing" class="hover:text-ink">Pricing</a>
        <a href="components.html" class="hover:text-ink">Components</a>
      </nav>
      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-secondary min-h-9 px-3 text-sm" data-theme-toggle>Dark</button>
        <details class="relative sm:hidden">
          <summary class="btn btn-secondary min-h-9 list-none px-3 text-sm">Menu</summary>
          <nav aria-label="Main" class="absolute right-0 z-10 mt-2 grid w-48 gap-1 rounded-lg border border-line bg-surface p-2 shadow-lg">
            <a href="#features" class="rounded px-3 py-2 hover:bg-canvas">Features</a>
            <a href="#pricing" class="rounded px-3 py-2 hover:bg-canvas">Pricing</a>
            <a href="components.html" class="rounded px-3 py-2 hover:bg-canvas">Components</a>
          </nav>
        </details>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:py-24">
      <div>
        <h1 class="font-display text-5xl leading-[1.05] font-semibold tracking-[-0.02em] text-balance md:text-6xl">Farm records that keep up with the season.</h1>
        <p class="mt-5 max-w-md text-lg text-muted">Plan fields, log the work and see every harvest in one place.</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a href="#signup" class="btn btn-primary">Start free</a>
        </div>
      </div>
      <img src="images/hills.jpg" alt="Green rolling wheat hills seen from above in morning light" width="1280" height="853" class="aspect-[4/3] w-full rounded-(--radius-card) object-cover" />
    </section>

    <section id="features" class="border-y border-line bg-surface">
      <div class="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <h2 class="font-display text-4xl font-semibold tracking-[-0.01em]">Every job, on the field it happened in</h2>
          <p class="mt-4 max-w-sm text-muted">Draw each field once. Sowing, spraying and harvest attach to it, so a field's history is one page.</p>
        </div>
        <dl class="grid divide-y divide-line border-y border-line">
          <div class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="font-medium">Work log</dt><dd class="text-muted">Logged from a phone in the field, in a few taps.</dd></div>
          <div class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="font-medium">Harvest totals</dt><dd class="text-muted">Yields by field and year, ready for the accountant.</dd></div>
          <div class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="font-medium">Works offline</dt><dd class="text-muted">Entries save without signal and sync when you are back.</dd></div>
        </dl>
      </div>
    </section>

    <section class="mx-auto grid max-w-6xl gap-6 px-5 py-20 md:grid-cols-2" aria-label="In the field">
      <figure>
        <img src="images/wheat.jpg" alt="Green wheat ears and white chamomile against a blue sky" width="1280" height="853" loading="lazy" class="aspect-[3/2] w-full rounded-(--radius-card) object-cover" />
        <figcaption class="mt-3 text-muted">Sowing dates and seed lots, per field.</figcaption>
      </figure>
      <figure>
        <img src="images/vines.jpg" alt="Autumn vines in yellow rows with a single cypress beyond" width="1280" height="720" loading="lazy" class="aspect-[3/2] w-full rounded-(--radius-card) object-cover" />
        <figcaption class="mt-3 text-muted">Vineyards and orchards work the same way.</figcaption>
      </figure>
    </section>

    <section id="pricing" class="border-t border-line">
      <div class="mx-auto max-w-6xl px-5 py-20">
        <h2 class="font-display text-4xl font-semibold tracking-[-0.01em]">Pricing</h2>
        <div class="mt-10 grid border-y border-line md:grid-cols-2 md:divide-x md:divide-line">
          <div class="flex flex-col gap-4 py-8 md:pr-10">
            <h3 class="text-lg font-medium">Smallholding</h3>
            <p class="font-display text-5xl font-semibold tabular-nums">$0</p>
            <p class="text-muted">Up to 5 fields, the work log and one user. Free for as long as you farm.</p>
            <a href="#signup" class="btn btn-primary self-start">Start free</a>
          </div>
          <div class="flex flex-col gap-4 border-t border-line py-8 md:border-t-0 md:pl-10">
            <h3 class="text-lg font-medium">Farm</h3>
            <p class="font-display text-5xl font-semibold tabular-nums">$19<span class="font-sans text-base font-normal text-muted"> a month</span></p>
            <p class="text-muted">Unlimited fields, harvest reports and up to five people logging work.</p>
            <a href="#signup" class="btn btn-secondary self-start">Try Farm free</a>
          </div>
        </div>
        <p class="mt-6 text-muted">More than five people on the land? <a href="#signup" class="text-accent underline underline-offset-4">Write to us</a> and we will set up an estate account.</p>
      </div>
    </section>

    <section id="signup" class="mx-auto max-w-6xl px-5 pb-20">
      <div class="rounded-(--radius-card) bg-accent px-6 py-12 text-accent-ink md:px-12">
        <h2 class="font-display text-4xl font-semibold tracking-[-0.01em]">Try it this season</h2>
        <p class="mt-2 opacity-90">Free for small farms. No card needed.</p>
        <form class="mt-6 flex max-w-lg flex-wrap gap-3" novalidate data-signup>
          <label for="email" class="sr-only">Email</label>
          <input id="email" type="email" autocomplete="email" placeholder="you@farm.example" class="input min-w-56 flex-1 border-transparent" />
          <button type="submit" class="btn bg-surface text-ink hover:bg-canvas">Create account</button>
          <p class="w-full text-sm" role="status" data-signup-msg></p>
        </form>
      </div>
    </section>
  </main>

  <footer class="border-t border-line">
    <div class="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-sm text-muted">
      <p>Fieldwork, a Tailwind CSS starter.</p>
      <p>Photos: <a href="https://commons.wikimedia.org/wiki/File:PalouseFromSteptoeButteMay2023-2.jpg" class="underline">Caleb Riston</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Wheat_and_chamomille,_Kalkense_Meersen,_Wetteren,_2026.jpg" class="underline">DimiTalen</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Vineyard_in_Cabrerolles.jpg" class="underline">Christian Ferrer</a> (CC BY 4.0), via Wikimedia Commons.</p>
    </div>
  </footer>
  <script src="src/theme.js"></script>
  <script>
    // Signup: checks the address; connect it to your form service
    document.querySelector('[data-signup]').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      const msg = e.target.querySelector('[data-signup-msg]');
      const ok = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(input.value.trim());
      input.setAttribute('aria-invalid', String(!ok));
      msg.textContent = ok ? \`Thanks. Check \${input.value.trim()} for a link.\` : 'Enter a valid email address.';
      if (ok) e.target.reset();
    });
  </script>
</body>
</html>
`,
      "package.json": `{
  "name": "tailwind-design-starter",
  "private": true,
  "version": "1.0.0",
  "scripts": {
    "dev": "tailwindcss -i ./src/input.css -o ./dist/output.css --watch",
    "build": "tailwindcss -i ./src/input.css -o ./dist/output.css --minify"
  },
  "devDependencies": {
    "@tailwindcss/cli": "^4.1.0",
    "tailwindcss": "^4.1.0"
  }
}
`,
      "README.md": `# Tailwind Starter

A Tailwind CSS v4 starter with semantic design tokens, light and dark themes, a full landing page (\`index.html\`) and a page of ready components (\`components.html\`): buttons, form fields with error states, alerts, badges, cards and a table. Plain HTML, so it drops into any stack.

## Start

\`\`\`bash
npm install
npm run dev
\`\`\`

\`npm run dev\` watches your files and rebuilds \`dist/output.css\`; open \`index.html\` in a browser (or serve the folder with any static server). \`npm run build\` writes a minified \`dist/output.css\` for production.

## Tokens

All colours, faces and the card radius are set once in \`src/input.css\` under \`@theme\`. Tailwind makes utilities from the names, so \`--color-accent\` gives \`bg-accent\`, \`text-accent\`, \`border-accent\`, \`bg-accent/10\` and so on. Dark values for the same names are in the \`.dark\` block below it.

- **Rebrand:** change \`--color-accent\` (and its dark value), then the faces in \`--font-display\` and \`--font-sans\` (and the Google Fonts link in each page).
- **Field edges:** \`--color-field\` outlines inputs and secondary buttons; keep it at 3:1 against the surface so fields stay visible.
- **Add a colour:** add \`--color-<name>\` to \`@theme\` and use \`bg-<name>\`.
- **Repeat patterns:** \`.btn\`, \`.btn-primary\`, \`.btn-secondary\`, \`.card\`, \`.field\` and \`.input\` are in \`@layer components\`; add your own there with \`@apply\`.

## Dark mode

\`src/theme.js\` follows the device setting until someone presses a \`data-theme-toggle\` button, then remembers the choice. Use \`dark:\` utilities for anything the tokens do not cover.

## Using it in React, Vue or another framework

Copy \`src/input.css\` into your project's main stylesheet and install Tailwind's plugin for your bundler (for Vite: \`@tailwindcss/vite\`). The markup in the two HTML pages works as JSX after changing \`class\` to \`className\`.

## Photos

The sample photos are real photographs you may use, change or replace. They are in \`images/\`.

| File | Where it appears | Best size and crop |
|---|---|---|
| \`images/hills.jpg\` | Landing page hero | Landscape 4:3, at least 1600 x 1200 |
| \`images/wheat.jpg\` | Landing page photo pair, left | Landscape 3:2, at least 1600 x 1067 |
| \`images/vines.jpg\` | Landing page photo pair, right | Landscape 3:2, at least 1600 x 1067 |

**To swap a photo:** save yours over the old file with the same name (for example \`images/hills.jpg\`), and the page picks it up with no code changes. JPEG at about 1600 pixels on the long side keeps pages fast.

**To rename a photo:** rename the file, then search the project for the old name (it appears in the HTML and sometimes in the CSS or JavaScript) and change every match. Keep names lowercase with hyphens, no spaces.

**To add one:** put it in \`images/\`, reference it as \`images/<name>.jpg\`, and write a short \`alt\` text that says what the photo shows (or \`alt=""\` if it is decoration).

**Credits:** some sample photos are licensed CC BY, which requires a credit while you use them. \`CREDITS.md\` lists each photo's author and licence. Once you replace a photo, you can delete its line.
`,
      "src/input.css": `@import "tailwindcss";

/* Dark mode follows the .dark class on <html> (set by src/theme.js) instead of only the device setting */
@custom-variant dark (&:where(.dark, .dark *));

/*
  Semantic tokens. Utilities are generated from these names: bg-surface, text-ink, border-line,
  bg-accent, text-accent-ink, font-display and so on. Change a value here and every page follows.
*/
@theme {
  /* Fieldwork: field-grey paper, soil-brown ink for actions, read outdoors on a phone */
  --color-canvas: #f5f6f2;
  --color-surface: #fcfdfb;
  --color-ink: #1b1e17;
  --color-muted: #545a4d;
  --color-line: rgb(27 30 23 / 0.12);
  --color-field: #8a9081;
  --color-accent: #6b4423;
  --color-accent-ink: #ffffff;
  --color-accent-soft: #efe6dc;
  --color-success: #2f6b33;
  --color-warning: #85600a;
  --color-danger: #a8352e;

  --font-display: "Bitter", Georgia, serif;
  --font-sans: "Atkinson Hyperlegible Next", system-ui, sans-serif;

  --radius-card: 0.5rem;
}

/* Dark values for the same tokens */
@layer base {
  .dark {
    --color-canvas: #151812;
    --color-surface: #1c2018;
    --color-ink: #eceee8;
    --color-muted: #a6ab9f;
    --color-line: rgb(236 238 232 / 0.12);
    --color-field: #6f7566;
    --color-accent: #d2ab80;
    --color-accent-ink: #151812;
    --color-accent-soft: #33281d;
    --color-success: #8fc98f;
    --color-warning: #e2bd6a;
    --color-danger: #ef8d84;
    color-scheme: dark;
  }
  html { overflow-x: clip; }
  body { overflow-x: clip; }
  :focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
}

/* A few named patterns, so markup stays short where the same look repeats */
@layer components {
  .btn { @apply inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 font-medium transition-[transform,background-color] duration-150 active:scale-[0.97]; }
  .btn-primary { @apply bg-accent text-accent-ink hover:bg-accent/90; }
  .btn-secondary { @apply border border-field bg-surface text-ink hover:bg-canvas; }
  .card { @apply rounded-(--radius-card) border border-line bg-surface p-6; }
  .field { @apply grid gap-1.5; }
  .field > label { @apply text-sm font-medium; }
  .input { @apply min-h-11 w-full rounded-md border border-field bg-surface px-3 py-2 text-ink placeholder:text-muted/70 aria-invalid:border-danger; }
}
`,
      "src/theme.js": `// Light and dark: follows the device until someone presses a [data-theme-toggle] button, then remembers.
(function () {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  const apply = (dark) => {
    root.classList.toggle('dark', dark);
    for (const b of document.querySelectorAll('[data-theme-toggle]')) {
      b.textContent = dark ? 'Light' : 'Dark';
      b.setAttribute('aria-label', \`Switch to \${dark ? 'light' : 'dark'} theme\`);
    }
  };
  apply(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    const dark = !root.classList.contains('dark');
    apply(dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  });
})();
`,
      "CREDITS.md": `# Photo credits

Sample photos in this template come from Wikimedia Commons. Each is CC0 or public domain (no conditions) or CC BY (credit the author while you use it). Keep this file, or put the same credits on your site, until you replace the photo.

- \`images/hills.jpg\`: soft green rolling wheat hills seen from above in morning light. By Caleb Riston, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:PalouseFromSteptoeButteMay2023-2.jpg
- \`images/wheat.jpg\`: green wheat ears and white chamomile against a blue sky. By DimiTalen, CC0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Wheat_and_chamomille,_Kalkense_Meersen,_Wetteren,_2026.jpg
- \`images/vines.jpg\`: autumn vines in yellow rows with a single cypress beyond. By Christian Ferrer, CC BY 4.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Vineyard_in_Cabrerolles.jpg
`,
    },
    assets: ["images/hills.jpg", "images/wheat.jpg", "images/vines.jpg"],
    preview: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fieldwork, a Tailwind starter</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600&family=Atkinson+Hyperlegible+Next:wght@400;500&display=swap" rel="stylesheet" />
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.18"></script>
  <style type="text/tailwindcss">

/* Dark mode follows the .dark class on <html> (set by src/theme.js) instead of only the device setting */
@custom-variant dark (&:where(.dark, .dark *));

/*
  Semantic tokens. Utilities are generated from these names: bg-surface, text-ink, border-line,
  bg-accent, text-accent-ink, font-display and so on. Change a value here and every page follows.
*/
@theme {
  /* Fieldwork: field-grey paper, soil-brown ink for actions, read outdoors on a phone */
  --color-canvas: #f5f6f2;
  --color-surface: #fcfdfb;
  --color-ink: #1b1e17;
  --color-muted: #545a4d;
  --color-line: rgb(27 30 23 / 0.12);
  --color-field: #8a9081;
  --color-accent: #6b4423;
  --color-accent-ink: #ffffff;
  --color-accent-soft: #efe6dc;
  --color-success: #2f6b33;
  --color-warning: #85600a;
  --color-danger: #a8352e;

  --font-display: "Bitter", Georgia, serif;
  --font-sans: "Atkinson Hyperlegible Next", system-ui, sans-serif;

  --radius-card: 0.5rem;
}

/* Dark values for the same tokens */
@layer base {
  .dark {
    --color-canvas: #151812;
    --color-surface: #1c2018;
    --color-ink: #eceee8;
    --color-muted: #a6ab9f;
    --color-line: rgb(236 238 232 / 0.12);
    --color-field: #6f7566;
    --color-accent: #d2ab80;
    --color-accent-ink: #151812;
    --color-accent-soft: #33281d;
    --color-success: #8fc98f;
    --color-warning: #e2bd6a;
    --color-danger: #ef8d84;
    color-scheme: dark;
  }
  html { overflow-x: clip; }
  body { overflow-x: clip; }
  :focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
}

/* A few named patterns, so markup stays short where the same look repeats */
@layer components {
  .btn { @apply inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 font-medium transition-[transform,background-color] duration-150 active:scale-[0.97]; }
  .btn-primary { @apply bg-accent text-accent-ink hover:bg-accent/90; }
  .btn-secondary { @apply border border-field bg-surface text-ink hover:bg-canvas; }
  .card { @apply rounded-(--radius-card) border border-line bg-surface p-6; }
  .field { @apply grid gap-1.5; }
  .field > label { @apply text-sm font-medium; }
  .input { @apply min-h-11 w-full rounded-md border border-field bg-surface px-3 py-2 text-ink placeholder:text-muted/70 aria-invalid:border-danger; }
}

  </style>
</head>
<body class="bg-canvas font-sans text-ink antialiased">
<div data-preview-page="index.html">

  <a href="#main" class="absolute -top-20 left-3 z-50 bg-ink px-3 py-2 text-canvas focus:top-3">Skip to content</a>

  <header class="border-b border-line bg-surface">
    <div class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-6 px-5">
      <a href="index.html" class="font-display text-xl font-semibold">Fieldwork</a>
      <nav aria-label="Main" class="hidden items-center gap-6 text-muted sm:flex">
        <a href="#features" class="hover:text-ink">Features</a>
        <a href="#pricing" class="hover:text-ink">Pricing</a>
        <a href="components.html" class="hover:text-ink">Components</a>
      </nav>
      <div class="flex items-center gap-2">
        <button type="button" class="btn btn-secondary min-h-9 px-3 text-sm" data-theme-toggle>Dark</button>
        <details class="relative sm:hidden">
          <summary class="btn btn-secondary min-h-9 list-none px-3 text-sm">Menu</summary>
          <nav aria-label="Main" class="absolute right-0 z-10 mt-2 grid w-48 gap-1 rounded-lg border border-line bg-surface p-2 shadow-lg">
            <a href="#features" class="rounded px-3 py-2 hover:bg-canvas">Features</a>
            <a href="#pricing" class="rounded px-3 py-2 hover:bg-canvas">Pricing</a>
            <a href="components.html" class="rounded px-3 py-2 hover:bg-canvas">Components</a>
          </nav>
        </details>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:py-24">
      <div>
        <h1 class="font-display text-5xl leading-[1.05] font-semibold tracking-[-0.02em] text-balance md:text-6xl">Farm records that keep up with the season.</h1>
        <p class="mt-5 max-w-md text-lg text-muted">Plan fields, log the work and see every harvest in one place.</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a href="#signup" class="btn btn-primary">Start free</a>
        </div>
      </div>
      <img src="images/hills.jpg" alt="Green rolling wheat hills seen from above in morning light" width="1280" height="853" class="aspect-[4/3] w-full rounded-(--radius-card) object-cover" />
    </section>

    <section id="features" class="border-y border-line bg-surface">
      <div class="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <h2 class="font-display text-4xl font-semibold tracking-[-0.01em]">Every job, on the field it happened in</h2>
          <p class="mt-4 max-w-sm text-muted">Draw each field once. Sowing, spraying and harvest attach to it, so a field's history is one page.</p>
        </div>
        <dl class="grid divide-y divide-line border-y border-line">
          <div class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="font-medium">Work log</dt><dd class="text-muted">Logged from a phone in the field, in a few taps.</dd></div>
          <div class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="font-medium">Harvest totals</dt><dd class="text-muted">Yields by field and year, ready for the accountant.</dd></div>
          <div class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6"><dt class="font-medium">Works offline</dt><dd class="text-muted">Entries save without signal and sync when you are back.</dd></div>
        </dl>
      </div>
    </section>

    <section class="mx-auto grid max-w-6xl gap-6 px-5 py-20 md:grid-cols-2" aria-label="In the field">
      <figure>
        <img src="images/wheat.jpg" alt="Green wheat ears and white chamomile against a blue sky" width="1280" height="853" loading="lazy" class="aspect-[3/2] w-full rounded-(--radius-card) object-cover" />
        <figcaption class="mt-3 text-muted">Sowing dates and seed lots, per field.</figcaption>
      </figure>
      <figure>
        <img src="images/vines.jpg" alt="Autumn vines in yellow rows with a single cypress beyond" width="1280" height="720" loading="lazy" class="aspect-[3/2] w-full rounded-(--radius-card) object-cover" />
        <figcaption class="mt-3 text-muted">Vineyards and orchards work the same way.</figcaption>
      </figure>
    </section>

    <section id="pricing" class="border-t border-line">
      <div class="mx-auto max-w-6xl px-5 py-20">
        <h2 class="font-display text-4xl font-semibold tracking-[-0.01em]">Pricing</h2>
        <div class="mt-10 grid border-y border-line md:grid-cols-2 md:divide-x md:divide-line">
          <div class="flex flex-col gap-4 py-8 md:pr-10">
            <h3 class="text-lg font-medium">Smallholding</h3>
            <p class="font-display text-5xl font-semibold tabular-nums">$0</p>
            <p class="text-muted">Up to 5 fields, the work log and one user. Free for as long as you farm.</p>
            <a href="#signup" class="btn btn-primary self-start">Start free</a>
          </div>
          <div class="flex flex-col gap-4 border-t border-line py-8 md:border-t-0 md:pl-10">
            <h3 class="text-lg font-medium">Farm</h3>
            <p class="font-display text-5xl font-semibold tabular-nums">$19<span class="font-sans text-base font-normal text-muted"> a month</span></p>
            <p class="text-muted">Unlimited fields, harvest reports and up to five people logging work.</p>
            <a href="#signup" class="btn btn-secondary self-start">Try Farm free</a>
          </div>
        </div>
        <p class="mt-6 text-muted">More than five people on the land? <a href="#signup" class="text-accent underline underline-offset-4">Write to us</a> and we will set up an estate account.</p>
      </div>
    </section>

    <section id="signup" class="mx-auto max-w-6xl px-5 pb-20">
      <div class="rounded-(--radius-card) bg-accent px-6 py-12 text-accent-ink md:px-12">
        <h2 class="font-display text-4xl font-semibold tracking-[-0.01em]">Try it this season</h2>
        <p class="mt-2 opacity-90">Free for small farms. No card needed.</p>
        <form class="mt-6 flex max-w-lg flex-wrap gap-3" novalidate data-signup>
          <label for="email" class="sr-only">Email</label>
          <input id="email" type="email" autocomplete="email" placeholder="you@farm.example" class="input min-w-56 flex-1 border-transparent" />
          <button type="submit" class="btn bg-surface text-ink hover:bg-canvas">Create account</button>
          <p class="w-full text-sm" role="status" data-signup-msg></p>
        </form>
      </div>
    </section>
  </main>

  <footer class="border-t border-line">
    <div class="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-sm text-muted">
      <p>Fieldwork, a Tailwind CSS starter.</p>
      <p>Photos: <a href="https://commons.wikimedia.org/wiki/File:PalouseFromSteptoeButteMay2023-2.jpg" class="underline">Caleb Riston</a> (CC BY 4.0), <a href="https://commons.wikimedia.org/wiki/File:Wheat_and_chamomille,_Kalkense_Meersen,_Wetteren,_2026.jpg" class="underline">DimiTalen</a> (CC0), <a href="https://commons.wikimedia.org/wiki/File:Vineyard_in_Cabrerolles.jpg" class="underline">Christian Ferrer</a> (CC BY 4.0), via Wikimedia Commons.</p>
    </div>
  </footer>
  
</div>
<div data-preview-page="components.html" hidden>

  <header class="border-b border-line bg-surface">
    <div class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-6 px-5">
      <a href="index.html" class="font-display text-xl font-semibold">Fieldwork</a>
      <div class="flex items-center gap-4">
        <a href="index.html" class="text-muted hover:text-ink">Back to the page</a>
        <button type="button" class="btn btn-secondary min-h-9 px-3 text-sm" data-theme-toggle>Dark</button>
      </div>
    </div>
  </header>

  <!-- Each section is self-contained: copy the markup you need into your own pages -->
  <main class="mx-auto grid max-w-6xl gap-14 px-5 py-14">
    <div>
      <h1 class="font-display text-5xl font-semibold">Components</h1>
      <p class="mt-3 max-w-xl text-muted">Copy the markup you need. Every colour comes from the tokens in <code class="rounded bg-line px-1.5">src/input.css</code>, so they follow light and dark.</p>
    </div>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Buttons</h2>
      <div class="flex flex-wrap items-center gap-3">
        <button type="button" class="btn btn-primary">Primary</button>
        <button type="button" class="btn btn-secondary">Secondary</button>
        <button type="button" class="btn text-danger hover:bg-danger/10">Delete</button>
        <button type="button" class="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50" disabled>Disabled</button>
      </div>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Form fields</h2>
      <form class="grid max-w-md gap-5" novalidate>
        <div class="field">
          <label for="c-name">Field name</label>
          <input id="c-name" class="input" placeholder="North meadow" />
        </div>
        <div class="field">
          <label for="c-area">Area in hectares</label>
          <input id="c-area" class="input" inputmode="decimal" value="-4" aria-invalid="true" aria-describedby="c-area-err" />
          <p id="c-area-err" class="text-sm text-danger">The area must be more than 0.</p>
        </div>
        <fieldset class="grid gap-2">
          <legend class="mb-1 text-sm font-medium">Crop</legend>
          <label class="flex items-center gap-2"><input type="radio" name="crop" checked class="accent-accent" /> Wheat</label>
          <label class="flex items-center gap-2"><input type="radio" name="crop" class="accent-accent" /> Barley</label>
          <label class="flex items-center gap-2"><input type="radio" name="crop" class="accent-accent" /> Grass</label>
        </fieldset>
        <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-accent" /> Organic</label>
      </form>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Alerts and badges</h2>
      <div class="grid gap-3">
        <p class="rounded-md bg-success/10 px-4 py-3 text-success" role="status">Saved. The field log is up to date.</p>
        <p class="rounded-md bg-warning/10 px-4 py-3 text-warning">Rain is forecast during the spraying window.</p>
        <p class="rounded-md bg-danger/10 px-4 py-3 text-danger" role="alert">Sync failed. Your entries are kept on this device.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <span class="rounded-sm bg-accent-soft px-2 py-0.5 text-sm font-medium text-accent">Planned</span>
        <span class="rounded-sm bg-success/10 px-2 py-0.5 text-sm font-medium text-success">Harvested</span>
        <span class="rounded-sm bg-line px-2 py-0.5 text-sm font-medium text-muted">Fallow</span>
      </div>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Cards</h2>
      <div class="grid gap-6 md:grid-cols-3">
        <article class="card"><h3 class="font-semibold">North meadow</h3><p class="mt-1 text-muted">12.4 ha, wheat</p><p class="mt-4 font-display text-3xl font-semibold">8.1 t/ha</p></article>
        <article class="card"><h3 class="font-semibold">River field</h3><p class="mt-1 text-muted">7.9 ha, barley</p><p class="mt-4 font-display text-3xl font-semibold">6.4 t/ha</p></article>
        <article class="card"><h3 class="font-semibold">Top paddock</h3><p class="mt-1 text-muted">4.2 ha, grass</p><p class="mt-4 font-display text-3xl font-semibold">3 cuts</p></article>
      </div>
    </section>

    <section class="grid gap-4">
      <h2 class="text-2xl font-semibold">Table</h2>
      <div class="overflow-x-auto rounded-(--radius-card) border border-line bg-surface">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-line text-muted"><tr><th class="px-4 py-3 font-medium">Date</th><th class="px-4 py-3 font-medium">Field</th><th class="px-4 py-3 font-medium">Job</th><th class="px-4 py-3 text-right font-medium">Hours</th></tr></thead>
          <tbody class="divide-y divide-line">
            <tr><td class="px-4 py-3">12 Mar</td><td class="px-4 py-3">North meadow</td><td class="px-4 py-3">Drilling</td><td class="px-4 py-3 text-right tabular-nums">6.5</td></tr>
            <tr><td class="px-4 py-3">14 Mar</td><td class="px-4 py-3">River field</td><td class="px-4 py-3">Rolling</td><td class="px-4 py-3 text-right tabular-nums">3.0</td></tr>
            <tr><td class="px-4 py-3">2 Apr</td><td class="px-4 py-3">North meadow</td><td class="px-4 py-3">Fertiliser</td><td class="px-4 py-3 text-right tabular-nums">2.5</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
  
</div>
<script>
// Light and dark: follows the device until someone presses a [data-theme-toggle] button, then remembers.
(function () {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch {}
  const apply = (dark) => {
    root.classList.toggle('dark', dark);
    for (const b of document.querySelectorAll('[data-theme-toggle]')) {
      b.textContent = dark ? 'Light' : 'Dark';
      b.setAttribute('aria-label', \`Switch to \${dark ? 'light' : 'dark'} theme\`);
    }
  };
  apply(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    const dark = !root.classList.contains('dark');
    apply(dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  });
})();


    // Signup: checks the address; connect it to your form service
    document.querySelector('[data-signup]').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = e.target.querySelector('input');
      const msg = e.target.querySelector('[data-signup-msg]');
      const ok = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(input.value.trim());
      input.setAttribute('aria-invalid', String(!ok));
      msg.textContent = ok ? \`Thanks. Check \${input.value.trim()} for a link.\` : 'Enter a valid email address.';
      if (ok) e.target.reset();
    });
  
// Preview only: the two pages live in one document, so links between them switch which one shows
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href$=".html"]');
  if (!a) return;
  e.preventDefault();
  for (const p of document.querySelectorAll('[data-preview-page]')) p.hidden = p.dataset.previewPage !== a.getAttribute('href');
  scrollTo(0, 0);
});
</script>
</body>
</html>`,
  },
];
