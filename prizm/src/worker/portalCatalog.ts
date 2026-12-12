import type {
  PortalCatalogItemSource,
  PortalCatalogItemSummary,
  PortalCategory,
} from '../types/prizm.ts';
import { SNIPPET_ITEMS_BATCH_1 } from './portalCatalogSnippets.ts';
import { MARKETPLACE_ITEMS_BATCH_2 } from './portalCatalogBatch2.ts';
import { MARKETPLACE_ITEMS_BATCH_3 } from './portalCatalogBatch3.ts';
import { MARKETPLACE_ITEMS_BATCH_4 } from './portalCatalogBatch4.ts';

export interface PortalCatalogItemDefinition {
  id: string;
  title: string;
  /**
   * Short plain label put as the first comment of every served file and the HTML download:
   * "<what it is> - Prizm", e.g. 'Color Picker - Prizm'. No marketing words.
   */
  label: string;
  category: PortalCategory;
  description: string;
  tagline: string;
  badge: string;
  priceCents: number;
  priceDisplay: string;
  freeWithPro: boolean;
  runnableInIde: boolean;
  /** Semver shown on the card; defaults to the bundle's package.json version or 1.0.0. */
  version?: string;
  techStack: string[];
  tags: string[];
  previewColors: string[];
  installCommand?: string;
  files: Record<string, string>;
  /** Photos in public/marketplace-media/<id>/, as paths inside the .zip (e.g. images/hero.jpg). */
  assets?: string[];
  /** Ready-made preview page, for items whose files cannot run as they are (framework starters). */
  preview?: string;
}

export const PORTAL_CATALOG_ITEMS: readonly PortalCatalogItemDefinition[] = [
  {
    id: 'prizm-swatch-studio',
    title: 'Swatch Palette Studio & Copy Bar',
    label: 'Swatch Palette - Prizm',
    category: 'component',
    description:
      'Daylight Minimalism 5-stop interactive swatch strip with instant HEX, RGB, HSL, and OKLCH conversion plus live AA/AAA contrast pills.',
    tagline: 'Interactive multi-format palette card with inline copy feedback.',
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS Grid', 'Vanilla JS', 'WCAG 2.1'],
    tags: ['swatches', 'clipboard', 'oklch', 'contrast'],
    previewColors: ['#8B75C9', '#65BFA5', '#E89378', '#5B9BF8', '#31394D'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Swatch Studio</title>
</head>
<body>
  <!-- Palette card: format switch, presets, swatches and copy bar -->
  <main class="studio-shell">
    <header class="studio-head">
      <div>
        <p class="eyebrow">Prizm Component #01</p>
        <h1>Swatch Palette Studio</h1>
      </div>
      <div class="format-pills" role="group" aria-label="Color Format">
        <button type="button" class="pill active" data-format="hex">HEX</button>
        <button type="button" class="pill" data-format="rgb">RGB</button>
        <button type="button" class="pill" data-format="hsl">HSL</button>
      </div>
    </header>
    <div class="preset-row" id="preset-row"></div>
    <section class="swatch-grid" id="swatch-grid" aria-live="polite"></section>
    <footer class="copy-bar">
      <span id="status-readout">Click any swatch to inspect and copy its value.</span>
      <button type="button" class="copy-all-btn" id="copy-css-btn">Copy CSS Variables</button>
    </footer>
  </main>
</body>
</html>`,
      'styles.css': `/* Colors and spacing */
:root {
  --ground: #F6F7F9;
  --surface: #FFFFFF;
  --ink: #181A20;
  --muted: #5F6778;
  --border: #E2E6EE;
  --accent: #8B75C9;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  background: var(--ground);
  color: var(--ink);
  min-height: 100vh;
  padding: 24px;
  display: grid;
  place-items: center;
}

/* Card layout */
.studio-shell {
  width: min(860px, 100%);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 12px 32px rgba(24, 26, 32, 0.06);
  display: grid;
  gap: 18px;
}

.studio-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.eyebrow {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--accent);
  margin-bottom: 4px;
}

h1 {
  font-size: 22px;
  letter-spacing: -0.02em;
}

/* Format and preset buttons */
.format-pills, .preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pill, .preset-btn, .copy-all-btn {
  appearance: none;
  border: 1px solid var(--border);
  background: var(--ground);
  color: var(--ink);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 13px;
  border-radius: 999px;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
}

.pill.active, .preset-btn.active {
  background: var(--ink);
  color: #FFFFFF;
  border-color: var(--ink);
}

/* Swatch grid */
.swatch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
  gap: 12px;
}

.swatch-card {
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  background: #FFFFFF;
  cursor: pointer;
  text-align: left;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}

.swatch-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px rgba(24, 26, 32, 0.08);
}

.swatch-fill {
  height: 110px;
  padding: 12px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
}

.swatch-meta {
  padding: 12px;
  display: grid;
  gap: 4px;
}

.swatch-code {
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: 12px;
  font-weight: 700;
}

.swatch-name {
  font-size: 12px;
  color: var(--muted);
}

/* Copy bar */
.copy-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 13px;
  color: var(--muted);
}

.copy-all-btn {
  background: var(--accent);
  border-color: var(--accent);
  color: #FFFFFF;
}`,
      'app.js': `// Built-in palettes
const PRESETS = [
  { id: 'daylight', label: 'Vivid Daylight', colors: ['#8B75C9', '#65BFA5', '#E89378', '#5B9BF8', '#31394D'] },
  { id: 'mineral', label: 'Mineral Paper', colors: ['#4A5568', '#68A691', '#D9A066', '#C97B84', '#1F2430'] },
  { id: 'citrus', label: 'Studio Citrus', colors: ['#FF6B4A', '#FFB547', '#4ECDC4', '#3D5A80', '#232931'] },
];

let activePreset = PRESETS[0];
let activeFormat = 'hex';

// Color conversions
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

// Relative luminance, for the contrast pills
function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const chan = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

// Show a color in the selected format
function formatColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  if (activeFormat === 'rgb') return 'rgb(' + r + ', ' + g + ', ' + b + ')';
  if (activeFormat === 'hsl') {
    const hsl = rgbToHsl(r, g, b);
    return 'hsl(' + hsl.h + 'deg ' + hsl.s + '% ' + hsl.l + '%)';
  }
  return hex.toUpperCase();
}

// Copy to the clipboard and confirm
function copyText(text, label) {
  const readout = document.getElementById('status-readout');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  readout.textContent = 'Copied ' + label + ': ' + text;
}

// Draw the swatches for the active palette
function render() {
  const presetRow = document.getElementById('preset-row');
  presetRow.innerHTML = '';
  PRESETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn' + (p.id === activePreset.id ? ' active' : '');
    btn.textContent = p.label;
    btn.addEventListener('click', () => { activePreset = p; render(); });
    presetRow.appendChild(btn);
  });

  const grid = document.getElementById('swatch-grid');
  grid.innerHTML = '';
  activePreset.colors.forEach((hex, idx) => {
    const lum = luminance(hex);
    const ink = lum > 0.36 ? '#181A20' : '#FFFFFF';
    const whiteRatio = ((1.05) / (lum + 0.05)).toFixed(1);
    const formatted = formatColor(hex);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'swatch-card';
    card.innerHTML =
      '<div class="swatch-fill" style="background:' + hex + ';color:' + ink + '">' +
      '<span>Stop ' + (idx + 1) + '</span><span>' + whiteRatio + ':1</span>' +
      '</div>' +
      '<div class="swatch-meta">' +
      '<span class="swatch-code">' + formatted + '</span>' +
      '<span class="swatch-name">' + activePreset.label + '</span>' +
      '</div>';
    card.addEventListener('click', () => copyText(formatted, 'Stop ' + (idx + 1)));
    grid.appendChild(card);
  });
}

// Controls
document.querySelectorAll('[data-format]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-format]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeFormat = btn.getAttribute('data-format') || 'hex';
    render();
  });
});

document.getElementById('copy-css-btn').addEventListener('click', () => {
  const vars = activePreset.colors.map((c, i) => '  --prizm-' + (i + 1) + ': ' + formatColor(c) + ';').join('\\n');
  copyText(':root {\\n' + vars + '\\n}', 'CSS bundle');
});

render();`,
    },
  },
  {
    id: 'prizm-color-wheel-widget',
    title: 'Interactive Harmony Color Wheel',
    label: 'Color Wheel - Prizm',
    category: 'component',
    description:
      'High-DPI Canvas HSV color wheel with draggable reticle, custom pointer lightness rail, and live Complementary, Analogous, and Triadic harmony swatches.',
    tagline: 'Pure Canvas + pointer-event harmonic color selector.',
    badge: 'Component · Canvas & JS',
    priceCents: 600,
    priceDisplay: '$6',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5 Canvas', 'Pointer Events', 'HSL Math'],
    tags: ['color-wheel', 'harmony', 'canvas', 'interactive'],
    previewColors: ['#8B75C9', '#C9B375', '#65BFA5', '#E89378'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Interactive Harmony Wheel</title>
</head>
<body>
  <!-- Wheel, lightness slider and harmony list -->
  <main class="wheel-card">
    <section class="wheel-stage">
      <div class="canvas-wrap">
        <canvas id="harmony-wheel" width="280" height="280" aria-label="Color wheel"></canvas>
        <div id="reticle" class="reticle"></div>
      </div>
      <div class="lightness-track" id="light-track" role="slider" aria-label="Lightness" tabindex="0">
        <div class="lightness-thumb" id="light-thumb"></div>
      </div>
    </section>
    <section class="controls">
      <p class="eyebrow">Prizm Component #02</p>
      <h1>Harmony Wheel Explorer</h1>
      <div class="harmony-pills" id="harmony-pills">
        <button type="button" class="pill active" data-mode="triadic">Triadic</button>
        <button type="button" class="pill" data-mode="complementary">Complementary</button>
        <button type="button" class="pill" data-mode="analogous">Analogous</button>
        <button type="button" class="pill" data-mode="split">Split</button>
      </div>
      <div class="harmony-list" id="harmony-list"></div>
    </section>
  </main>
</body>
</html>`,
      'styles.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
/* Page */
body {
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  background: #F6F7F9;
  color: #181A20;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
}
/* Card layout */
.wheel-card {
  width: min(820px, 100%);
  background: #FFFFFF;
  border: 1px solid #E2E6EE;
  border-radius: 22px;
  padding: 24px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 24px;
  box-shadow: 0 12px 32px rgba(24, 26, 32, 0.06);
}
/* Wheel and lightness track */
.wheel-stage {
  display: grid;
  justify-items: center;
  gap: 16px;
}
.canvas-wrap {
  position: relative;
  width: 260px;
  height: 260px;
  cursor: crosshair;
  touch-action: none;
}
#harmony-wheel {
  width: 260px;
  height: 260px;
  border-radius: 50%;
  display: block;
}
.reticle {
  position: absolute;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 3px solid #FFFFFF;
  box-shadow: 0 0 0 1.5px #181A20;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.lightness-track {
  position: relative;
  width: 240px;
  height: 16px;
  border-radius: 999px;
  border: 1px solid #D7DCE6;
  background: linear-gradient(90deg, #101218 0%, #8B75C9 52%, #FFFFFF 100%);
  cursor: pointer;
  touch-action: none;
}
.lightness-thumb {
  position: absolute;
  top: 50%;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #FFFFFF;
  border: 2px solid #181A20;
  transform: translate(-50%, -50%);
  pointer-events: none;
}
/* Labels and buttons */
.eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #8B75C9;
  margin-bottom: 6px;
}
h1 { font-size: 22px; margin-bottom: 14px; }
.harmony-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.pill {
  border: 1px solid #E2E6EE;
  background: #F6F7F9;
  color: #181A20;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: 999px;
  cursor: pointer;
}
.pill.active { background: #181A20; color: #FFFFFF; border-color: #181A20; }
.harmony-list { display: grid; gap: 10px; }
/* Harmony list */
.harmony-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border: 1px solid #E2E6EE;
  border-radius: 14px;
  font-size: 13px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
}
.dot {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  border: 1px solid rgba(24, 26, 32, 0.12);
}
code { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; }`,
      'app.js': `// Elements and state
const canvas = document.getElementById('harmony-wheel');
const ctx = canvas.getContext('2d');
const reticle = document.getElementById('reticle');
const lightTrack = document.getElementById('light-track');
const lightThumb = document.getElementById('light-thumb');

let hue = 258;
let sat = 52;
let light = 60;
let mode = 'triadic';

// HSL to hex
function hslToHex(h, s, l) {
  const sn = s / 100, ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return ('#' + f(0) + f(8) + f(4)).toUpperCase();
}

// Paint the hue and saturation wheel
function drawWheel() {
  const size = canvas.width;
  const half = size / 2;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - half, dy = y - half;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= half) {
        const angle = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        const hex = hslToHex(angle, Math.round((dist / half) * 100), light);
        const n = parseInt(hex.slice(1), 16);
        const idx = (y * size + x) * 4;
        img.data[idx] = (n >> 16) & 255;
        img.data[idx + 1] = (n >> 8) & 255;
        img.data[idx + 2] = n & 255;
        img.data[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Hue offsets for the selected harmony
function harmonyOffsets() {
  if (mode === 'complementary') return [0, 180];
  if (mode === 'analogous') return [-30, 0, 30];
  if (mode === 'split') return [0, 150, 210];
  return [0, 120, 240];
}

// Update the reticle, slider and harmony colors
function renderState() {
  const rad = hue * Math.PI / 180;
  const r = (sat / 100) * 130;
  reticle.style.left = (130 + Math.cos(rad) * r) + 'px';
  reticle.style.top = (130 + Math.sin(rad) * r) + 'px';
  lightThumb.style.left = ((light - 15) / 70 * 100) + '%';
  lightTrack.style.background =
    'linear-gradient(90deg, #181A20 0%, ' + hslToHex(hue, sat, 55) + ' 50%, #F6F7F9 100%)';

  const list = document.getElementById('harmony-list');
  list.innerHTML = '';
  harmonyOffsets().forEach((offset, idx) => {
    const h = (hue + offset + 360) % 360;
    const hex = hslToHex(h, sat, light);
    const row = document.createElement('div');
    row.className = 'harmony-item';
    row.innerHTML =
      '<span class="chip"><span class="dot" style="background:' + hex + '"></span>' +
      (idx === 0 ? 'Seed Hue' : 'Harmony +' + ((offset + 360) % 360) + 'deg') + '</span>' +
      '<code>' + hex + '</code>';
    list.appendChild(row);
  });
}

// Pointer input
function pickFromWheel(ev) {
  const rect = canvas.getBoundingClientRect();
  const dx = ev.clientX - rect.left - rect.width / 2;
  const dy = ev.clientY - rect.top - rect.height / 2;
  const maxR = rect.width / 2;
  hue = Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360);
  sat = Math.min(100, Math.round((Math.sqrt(dx * dx + dy * dy) / maxR) * 100));
  renderState();
}

function pickLightness(ev) {
  const rect = lightTrack.getBoundingClientRect();
  const pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
  light = Math.round(15 + pct * 70);
  drawWheel();
  renderState();
}

let draggingWheel = false;
canvas.addEventListener('pointerdown', (e) => { draggingWheel = true; pickFromWheel(e); });
window.addEventListener('pointermove', (e) => { if (draggingWheel) pickFromWheel(e); });
window.addEventListener('pointerup', () => { draggingWheel = false; });

let draggingLight = false;
lightTrack.addEventListener('pointerdown', (e) => { draggingLight = true; pickLightness(e); });
window.addEventListener('pointermove', (e) => { if (draggingLight) pickLightness(e); });
window.addEventListener('pointerup', () => { draggingLight = false; });

// Harmony buttons
document.querySelectorAll('[data-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    mode = btn.getAttribute('data-mode') || 'triadic';
    renderState();
  });
});

drawWheel();
renderState();`,
    },
  },
  {
    id: 'prizm-gradient-css-card',
    title: 'Mesh & Linear Gradient CSS Builder Card',
    label: 'Gradient Builder - Prizm',
    category: 'component',
    description:
      'Dual-mode Linear and Radial Mesh gradient composer with angle presets, interactive stop pills, live preview canvas, and one-click CSS variable export.',
    tagline: 'Compose copy-ready CSS linear and mesh gradients.',
    badge: 'Component · Gradient UI',
    priceCents: 600,
    priceDisplay: '$6',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['CSS Gradients', 'Custom Properties', 'Vanilla JS'],
    tags: ['gradients', 'mesh', 'css-generator'],
    previewColors: ['#8B75C9', '#5B9BF8', '#65BFA5'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Gradient CSS Builder</title>
</head>
<body>
  <!-- Gradient preview, controls and CSS output -->
  <main class="builder">
    <div id="preview" class="preview-canvas">
      <span class="preview-badge" id="preview-badge">Linear 135deg</span>
    </div>
    <section class="panel">
      <div class="row">
        <button type="button" class="tab active" data-kind="linear">Linear</button>
        <button type="button" class="tab" data-kind="mesh">Aurora Mesh</button>
        <button type="button" class="tab" data-kind="conic">Conic Ring</button>
      </div>
      <div class="row" id="angle-row">
        <button type="button" class="chip" data-angle="45">45deg</button>
        <button type="button" class="chip active" data-angle="135">135deg</button>
        <button type="button" class="chip" data-angle="210">210deg</button>
        <button type="button" class="chip" data-angle="315">315deg</button>
      </div>
      <div class="row" id="palette-row"></div>
      <pre id="css-output" class="code-box"></pre>
      <button type="button" id="copy-btn" class="primary-btn">Copy Gradient CSS</button>
    </section>
  </main>
</body>
</html>`,
      'styles.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
/* Page */
body {
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  background: #F6F7F9;
  color: #181A20;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
}
.builder {
  width: min(760px, 100%);
  background: #FFFFFF;
  border: 1px solid #E2E6EE;
  border-radius: 22px;
  padding: 20px;
  display: grid;
  gap: 18px;
  box-shadow: 0 12px 30px rgba(24, 26, 32, 0.06);
}
/* Preview */
.preview-canvas {
  height: 220px;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  align-items: flex-end;
  border: 1px solid rgba(24, 26, 32, 0.08);
  transition: background 0.25s ease;
}
.preview-badge {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 700;
}
.panel { display: grid; gap: 12px; }
.row { display: flex; flex-wrap: wrap; gap: 8px; }
/* Controls */
.tab, .chip {
  border: 1px solid #E2E6EE;
  background: #F6F7F9;
  color: #181A20;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: 999px;
  cursor: pointer;
}
.tab.active, .chip.active { background: #181A20; color: #FFFFFF; border-color: #181A20; }
/* CSS output and copy button */
.code-box {
  background: #F6F7F9;
  border: 1px solid #E2E6EE;
  border-radius: 14px;
  padding: 14px;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  white-space: pre-wrap;
  line-height: 1.5;
}
.primary-btn {
  border: 0;
  background: #8B75C9;
  color: #FFFFFF;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 11px 16px;
  border-radius: 12px;
  cursor: pointer;
}`,
      'app.js': `// Color recipes
const RECIPES = [
  { name: 'Iris Mist', stops: ['#8B75C9', '#5B9BF8', '#65BFA5'] },
  { name: 'Warm Clay', stops: ['#E89378', '#F2C185', '#8B75C9'] },
  { name: 'Deep Tide', stops: ['#31394D', '#4A6FA5', '#65BFA5'] },
];

let kind = 'linear';
let angle = 135;
let recipe = RECIPES[0];

// Build the CSS for the current settings
function buildGradientCss() {
  const [a, b, c] = recipe.stops;
  if (kind === 'mesh') {
    return 'radial-gradient(at 18% 20%, ' + a + ' 0px, transparent 58%), radial-gradient(at 84% 24%, ' + b + ' 0px, transparent 56%), radial-gradient(at 52% 88%, ' + c + ' 0px, transparent 60%), #F6F7F9';
  }
  if (kind === 'conic') {
    return 'conic-gradient(from ' + angle + 'deg at 50% 50%, ' + a + ', ' + b + ', ' + c + ', ' + a + ')';
  }
  return 'linear-gradient(' + angle + 'deg, ' + a + ' 0%, ' + b + ' 52%, ' + c + ' 100%)';
}

// Update the preview and the code
function render() {
  const cssValue = buildGradientCss();
  document.getElementById('preview').style.background = cssValue;
  document.getElementById('preview-badge').textContent = recipe.name + ' · ' + kind + ' (' + angle + 'deg)';
  document.getElementById('css-output').textContent = '.prizm-gradient {\\n  background-image: ' + cssValue + ';\\n}';

  const row = document.getElementById('palette-row');
  row.innerHTML = '';
  RECIPES.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (item.name === recipe.name ? ' active' : '');
    btn.textContent = item.name;
    btn.addEventListener('click', () => { recipe = item; render(); });
    row.appendChild(btn);
  });
}

// Controls
document.querySelectorAll('[data-kind]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-kind]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    kind = btn.getAttribute('data-kind') || 'linear';
    render();
  });
});

document.querySelectorAll('[data-angle]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-angle]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    angle = Number(btn.getAttribute('data-angle') || 135);
    render();
  });
});

// Copy the CSS
document.getElementById('copy-btn').addEventListener('click', () => {
  const code = document.getElementById('css-output').textContent;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).catch(() => {});
  }
  document.getElementById('copy-btn').textContent = 'Copied to Clipboard';
  setTimeout(() => { document.getElementById('copy-btn').textContent = 'Copy Gradient CSS'; }, 1200);
});

render();`,
    },
  },
  {
    id: 'prizm-wcag-contrast-matrix',
    title: 'WCAG Contrast Pair Matrix Inspector',
    label: 'Contrast Matrix - Prizm',
    category: 'component',
    description:
      'Interactive 5x5 foreground-vs-background contrast matrix calculating real WCAG 2.1 luminance ratios with AA/AAA filter pills and cell drill-down.',
    tagline: 'Verify every token pair against WCAG AA and AAA thresholds.',
    badge: 'Component · Accessibility',
    priceCents: 700,
    priceDisplay: '$7',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['WCAG 2.1 Luminance', 'CSS Grid', 'Vanilla JS'],
    tags: ['wcag', 'a11y', 'contrast', 'matrix'],
    previewColors: ['#181A20', '#8B75C9', '#F6F7F9', '#FFFFFF'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm WCAG Matrix Inspector</title>
</head>
<body>
  <!-- Contrast matrix and pair inspector -->
  <main class="matrix-shell">
    <header class="matrix-head">
      <div>
        <p class="eyebrow">Prizm Component #04</p>
        <h1>WCAG Contrast Matrix</h1>
      </div>
      <div class="filters">
        <button type="button" class="pill active" data-min="1">All Pairs</button>
        <button type="button" class="pill" data-min="4.5">AA (4.5+)</button>
        <button type="button" class="pill" data-min="7">AAA (7.0+)</button>
      </div>
    </header>
    <div class="matrix-wrap" id="matrix-grid"></div>
    <aside class="inspector" id="inspector">Hover or click a cell to inspect contrast details.</aside>
  </main>
</body>
</html>`,
      'styles.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
/* Page */
body {
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  background: #F6F7F9;
  color: #181A20;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
}
.matrix-shell {
  width: min(820px, 100%);
  background: #FFFFFF;
  border: 1px solid #E2E6EE;
  border-radius: 20px;
  padding: 22px;
  display: grid;
  gap: 16px;
}
.matrix-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
.eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #8B75C9; }
h1 { font-size: 20px; }
.filters { display: flex; gap: 8px; }
.pill {
  border: 1px solid #E2E6EE;
  background: #F6F7F9;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
}
.pill.active { background: #181A20; color: #FFFFFF; border-color: #181A20; }
/* Matrix */
.matrix-wrap {
  display: grid;
  grid-template-columns: 92px repeat(5, minmax(84px, 1fr));
  gap: 8px;
}
.head-cell {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-weight: 700;
  padding: 8px;
  border-radius: 10px;
  background: #F6F7F9;
  text-align: center;
  border: 1px solid #E2E6EE;
}
.pair-cell {
  border-radius: 12px;
  padding: 10px 6px;
  text-align: center;
  border: 1px solid rgba(24, 26, 32, 0.12);
  cursor: pointer;
  display: grid;
  gap: 2px;
  font: inherit;
}
.pair-cell.dim { opacity: 0.2; }
.ratio { font-size: 13px; font-weight: 700; }
.grade { font-size: 10px; font-weight: 700; text-transform: uppercase; }
/* Inspector */
.inspector {
  background: #F6F7F9;
  border: 1px solid #E2E6EE;
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 13px;
}`,
      'app.js': `// Colors to compare
const TOKENS = [
  { name: 'Ground', hex: '#F6F7F9' },
  { name: 'Surface', hex: '#FFFFFF' },
  { name: 'Lavender', hex: '#8B75C9' },
  { name: 'Slate', hex: '#4B5565' },
  { name: 'Ink', hex: '#181A20' },
];

let minThreshold = 1;

// WCAG contrast math
function relLum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a, b) {
  const l1 = relLum(a), l2 = relLum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// AA or AAA grade for a ratio
function gradeLabel(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

// Build the matrix
function render() {
  const grid = document.getElementById('matrix-grid');
  grid.innerHTML = '<div class="head-cell">FG \\\\ BG</div>';
  TOKENS.forEach((bg) => {
    grid.innerHTML += '<div class="head-cell">' + bg.name + '</div>';
  });

  TOKENS.forEach((fg) => {
    const rowLabel = document.createElement('div');
    rowLabel.className = 'head-cell';
    rowLabel.textContent = fg.name;
    grid.appendChild(rowLabel);

    TOKENS.forEach((bg) => {
      const ratio = contrastRatio(fg.hex, bg.hex);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'pair-cell' + (ratio < minThreshold ? ' dim' : '');
      cell.style.background = bg.hex;
      cell.style.color = fg.hex;
      cell.innerHTML = '<span class="ratio">' + ratio.toFixed(2) + '</span><span class="grade">' + gradeLabel(ratio) + '</span>';
      cell.addEventListener('click', () => {
        document.getElementById('inspector').textContent =
          fg.name + ' (' + fg.hex + ') on ' + bg.name + ' (' + bg.hex + ') = ' + ratio.toFixed(2) + ':1 (' + gradeLabel(ratio) + ')';
      });
      grid.appendChild(cell);
    });
  });
}

// Threshold buttons
document.querySelectorAll('[data-min]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-min]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    minThreshold = Number(btn.getAttribute('data-min') || 1);
    render();
  });
});

render();`,
    },
  },
  {
    id: 'prizm-saas-landing-template',
    title: 'Daylight SaaS Color System Starter',
    label: 'SaaS Landing Page - Prizm',
    category: 'template',
    description:
      'Complete Daylight Minimalism landing template with semantic surface hierarchy, Bento architecture cards, pricing grid, and live accent theme switcher.',
    tagline: 'Production-inspired SaaS layout driven by semantic CSS tokens.',
    badge: 'Template · SaaS UI',
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['Semantic CSS Tokens', 'Responsive Grid', 'Vanilla JS'],
    tags: ['saas', 'template', 'landing-page', 'theming'],
    previewColors: ['#F6F7F9', '#FFFFFF', '#8B75C9', '#65BFA5'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Daylight SaaS Color System Starter</title>
</head>
<body>
  <!-- Navigation -->
  <header class="nav">
    <strong class="brand">PRIZM STUDIO</strong>
    <div class="accent-bar" aria-label="Switch brand accent">
      <button type="button" class="swatch active" data-accent="#8B75C9" style="background:#8B75C9" title="Lavender"></button>
      <button type="button" class="swatch" data-accent="#65BFA5" style="background:#65BFA5" title="Sage Mint"></button>
      <button type="button" class="swatch" data-accent="#E89378" style="background:#E89378" title="Warm Coral"></button>
      <button type="button" class="swatch" data-accent="#5B9BF8" style="background:#5B9BF8" title="Cobalt"></button>
    </div>
  </header>
  <!-- Hero, accent picker and token list -->
  <main class="container">
    <section class="hero">
      <span class="badge">Daylight Minimalism v2</span>
      <h1>Design tokens tuned for clarity and high readability.</h1>
      <p>Switch the live accent swatch above to preview full-page semantic tint, border, and button adaptation.</p>
      <div class="hero-actions">
        <button type="button" class="btn primary" id="cta-btn">Start Building</button>
        <button type="button" class="btn ghost" id="inspect-btn">Toggle Token Spec</button>
      </div>
    </section>
    <section class="bento">
      <article class="card"><h2>Surface Elevation</h2><p>Cool neutral ground (#F6F7F9) paired with crisp #FFFFFF hairline cards.</p></article>
      <article class="card"><h2>WCAG Guardrails</h2><p>Adaptive contrast text prevents washed-out CTAs across every accent hue.</p></article>
      <article class="card"><h2>Zero Runtime Bloat</h2><p>Four CSS custom properties drive the entire typographic and border scale.</p></article>
    </section>
    <pre class="token-drawer hidden" id="token-drawer"></pre>
  </main>
</body>
</html>`,
      'styles.css': `/* Theme tokens */
:root {
  --accent: #8B75C9;
  --accent-soft: color-mix(in srgb, var(--accent) 14%, #FFFFFF);
  --ground: #F6F7F9;
  --surface: #FFFFFF;
  --ink: #181A20;
  --muted: #5C6475;
  --border: #E2E6EE;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--ground); color: var(--ink); padding: 24px; }
.nav, .container { width: min(920px, 100%); margin: 0 auto; }
.nav { display: flex; justify-content: space-between; align-items: center; padding-bottom: 24px; }
.brand { letter-spacing: 0.08em; font-size: 13px; }
.accent-bar { display: flex; gap: 8px; }
.swatch { width: 22px; height: 22px; border-radius: 999px; border: 2px solid #FFFFFF; box-shadow: 0 0 0 1px #CBD2E0; cursor: pointer; }
.swatch.active { box-shadow: 0 0 0 2px var(--ink); transform: scale(1.1); }
.hero { background: var(--surface); border: 1px solid var(--border); border-radius: 22px; padding: 36px; margin-bottom: 18px; }
.badge { display: inline-block; padding: 5px 12px; border-radius: 999px; background: var(--accent-soft); color: var(--ink); font-size: 12px; font-weight: 700; margin-bottom: 14px; }
h1 { font-size: clamp(26px, 4vw, 38px); line-height: 1.12; letter-spacing: -0.025em; margin-bottom: 12px; max-width: 18ch; }
.hero p { color: var(--muted); max-width: 56ch; line-height: 1.6; margin-bottom: 20px; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.btn { font: inherit; font-size: 13px; font-weight: 700; padding: 10px 18px; border-radius: 12px; cursor: pointer; border: 1px solid var(--border); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #FFFFFF; }
.btn.ghost { background: var(--ground); color: var(--ink); }
.bento { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 20px; display: grid; gap: 8px; }
.card h2 { font-size: 16px; }
.card p { font-size: 13px; color: var(--muted); line-height: 1.5; }
.token-drawer { margin-top: 16px; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 16px; font-family: ui-monospace, monospace; font-size: 12px; }
.hidden { display: none; }`,
      'app.js': `// Selected accent
let currentAccent = '#8B75C9';

// List the current tokens
function renderTokens() {
  document.documentElement.style.setProperty('--accent', currentAccent);
  document.getElementById('token-drawer').textContent =
    ':root {\\n  --accent: ' + currentAccent + ';\\n  --ground: #F6F7F9;\\n  --surface: #FFFFFF;\\n  --ink: #181A20;\\n}';
}

// Accent buttons
document.querySelectorAll('[data-accent]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-accent]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentAccent = btn.getAttribute('data-accent') || '#8B75C9';
    renderTokens();
  });
});

// Buttons
document.getElementById('inspect-btn').addEventListener('click', () => {
  document.getElementById('token-drawer').classList.toggle('hidden');
});

document.getElementById('cta-btn').addEventListener('click', () => {
  const btn = document.getElementById('cta-btn');
  btn.textContent = 'Accent Applied (' + currentAccent + ')';
  setTimeout(() => { btn.textContent = 'Start Building'; }, 1200);
});

renderTokens();`,
    },
  },
  {
    id: 'prizm-docs-portal-template',
    title: 'Technical Docs Color Theme Kit',
    label: 'Docs Theme Kit - Prizm',
    category: 'template',
    description:
      'Dual-theme technical documentation portal with searchable token navigation, Daylight/Graphite mode toggle, semantic callout boxes, and copyable CSS snippets.',
    tagline: 'Clean documentation shell built around readable code blocks.',
    badge: 'Template · Docs Shell',
    priceCents: 900,
    priceDisplay: '$9',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS Variables', 'Client Search'],
    tags: ['docs', 'template', 'theme-toggle', 'code-blocks'],
    previewColors: ['#FFFFFF', '#181A20', '#5B9BF8', '#65BFA5'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Docs Theme Kit</title>
</head>
<body>
  <!-- Sidebar with search, and the article -->
  <div class="docs-shell">
    <aside class="sidebar">
      <div class="brand-row">
        <strong>Token Docs</strong>
        <button type="button" id="theme-toggle" class="mini-btn">Graphite</button>
      </div>
      <input type="text" id="doc-search" class="search" placeholder="Filter topics..." />
      <nav id="doc-nav" class="nav-list"></nav>
    </aside>
    <main class="content" id="doc-content"></main>
  </div>
</body>
</html>`,
      'styles.css': `/* Light theme tokens */
:root {
  --bg: #F6F7F9;
  --panel: #FFFFFF;
  --ink: #181A20;
  --muted: #5F6778;
  --border: #E2E6EE;
  --accent: #5B9BF8;
}
/* Graphite (dark) theme */
body.graphite {
  --bg: #12151C;
  --panel: #191D26;
  --ink: #F2F4F8;
  --muted: #A3ACBE;
  --border: #2B3140;
  --accent: #8B75C9;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--bg); color: var(--ink); padding: 20px; }
/* Layout */
.docs-shell {
  width: min(920px, 100%);
  margin: 0 auto;
  display: grid;
  grid-template-columns: 230px 1fr;
  gap: 16px;
}
.sidebar, .content {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 18px;
}
.brand-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.mini-btn { border: 1px solid var(--border); background: var(--bg); color: var(--ink); padding: 4px 10px; border-radius: 999px; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
.search { width: 100%; border: 1px solid var(--border); background: var(--bg); color: var(--ink); padding: 8px 10px; border-radius: 10px; font: inherit; font-size: 12px; margin-bottom: 12px; }
.nav-list { display: grid; gap: 6px; }
.nav-item { text-align: left; border: 0; background: transparent; color: var(--muted); font: inherit; font-size: 13px; font-weight: 600; padding: 8px 10px; border-radius: 10px; cursor: pointer; }
.nav-item.active { background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--ink); }
.content h1 { font-size: 22px; margin-bottom: 8px; }
.content p { color: var(--muted); line-height: 1.6; margin-bottom: 14px; font-size: 14px; }
.callout { border-left: 3px solid var(--accent); background: var(--bg); padding: 12px 14px; border-radius: 10px; font-size: 13px; margin-bottom: 14px; }
pre { background: var(--bg); border: 1px solid var(--border); border-radius: 12px; padding: 14px; font-family: ui-monospace, monospace; font-size: 12px; overflow-x: auto; }`,
      'app.js': `// Doc pages
const TOPICS = [
  {
    id: 'surfaces',
    title: 'Surface Tokens',
    summary: 'Layered backgrounds establish visual hierarchy without heavy drop shadows.',
    note: 'Use --bg for canvas grounding and reserve --panel for elevated interactive cards.',
    code: ':root {\\n  --surface-canvas: #F6F7F9;\\n  --surface-card: #FFFFFF;\\n  --border-subtle: #E2E6EE;\\n}',
  },
  {
    id: 'contrast',
    title: 'Ink & Contrast Pairs',
    summary: 'All body copy enforces at least 4.5:1 contrast ratio across both Daylight and Graphite modes.',
    note: 'Never apply translucent alpha ink below 0.72 opacity on secondary surfaces.',
    code: '.text-primary { color: #181A20; }\\n.text-secondary { color: #5F6778; }',
  },
  {
    id: 'accents',
    title: 'Semantic Status Hues',
    summary: 'Accent tokens signal interactive focus, verified states, and caution alerts cleanly.',
    note: 'Pair status backgrounds with saturated ink labels rather than raw neon borders.',
    code: '--status-success: #65BFA5;\\n--status-info: #5B9BF8;\\n--status-warn: #E89378;',
  },
];

let activeId = TOPICS[0].id;
let query = '';

// Draw the sidebar and the active page
function render() {
  const filtered = TOPICS.filter((t) =>
    (t.title + ' ' + t.summary).toLowerCase().includes(query.toLowerCase())
  );
  if (filtered.length && !filtered.some((t) => t.id === activeId)) {
    activeId = filtered[0].id;
  }
  const nav = document.getElementById('doc-nav');
  nav.innerHTML = '';
  filtered.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-item' + (t.id === activeId ? ' active' : '');
    btn.textContent = t.title;
    btn.addEventListener('click', () => { activeId = t.id; render(); });
    nav.appendChild(btn);
  });

  const current = filtered.find((t) => t.id === activeId) || TOPICS[0];
  document.getElementById('doc-content').innerHTML =
    '<h1>' + current.title + '</h1>' +
    '<p>' + current.summary + '</p>' +
    '<div class="callout"><strong>Token Guidance:</strong> ' + current.note + '</div>' +
    '<pre>' + current.code + '</pre>';
}

// Search
document.getElementById('doc-search').addEventListener('input', (e) => {
  query = e.target.value || '';
  render();
});

// Theme switch
document.getElementById('theme-toggle').addEventListener('click', () => {
  document.body.classList.toggle('graphite');
  document.getElementById('theme-toggle').textContent =
    document.body.classList.contains('graphite') ? 'Daylight' : 'Graphite';
});

render();`,
    },
  },
  {
    id: 'prizm-react-hooks-pack',
    title: 'useColorPalette & useThemeTokens Hooks',
    label: 'Color Palette Hooks - Prizm',
    category: 'snippet',
    description:
      'Production-ready React 19 TypeScript hooks for undo/redo color palette state, lockable stops, and automatic :root CSS custom property synchronization.',
    tagline: 'Zero-dependency React hooks for studio-grade color state.',
    badge: 'Package · React 19 TS',
    priceCents: 800,
    priceDisplay: '$8',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['React 19', 'TypeScript', 'CSS Variables'],
    tags: ['react', 'hooks', 'state', 'typescript'],
    previewColors: ['#8B75C9', '#5B9BF8', '#181A20'],
    files: {
      'package.json': `{
  "name": "@prizm-color/react-hooks",
  "version": "1.2.0",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "peerDependencies": {
    "react": "^19.0.0"
  }
}`,
      'src/useColorPalette.ts': `import { useCallback, useState } from 'react';

// One color in the palette
export interface PaletteStop {
  hex: string;
  locked: boolean;
}

// Palette state with lock, undo and redo
export function useColorPalette(initialHexes: string[] = ['#8B75C9', '#65BFA5', '#E89378']) {
  const [history, setHistory] = useState<PaletteStop[][]>(() => [
    initialHexes.map((hex) => ({ hex: hex.toUpperCase(), locked: false })),
  ]);
  const [cursor, setCursor] = useState(0);

  const stops = history[cursor] || [];

  const commit = useCallback(
    (next: PaletteStop[]) => {
      setHistory((prev) => [...prev.slice(0, cursor + 1), next].slice(-30));
      setCursor((prev) => Math.min(prev + 1, 29));
    },
    [cursor]
  );

  const toggleLock = useCallback(
    (index: number) => {
      const next = stops.map((s, i) => (i === index ? { ...s, locked: !s.locked } : s));
      commit(next);
    },
    [stops, commit]
  );

  const updateStop = useCallback(
    (index: number, hex: string) => {
      const normalized = hex.startsWith('#') ? hex.toUpperCase() : '#' + hex.toUpperCase();
      if (!/^#[0-9A-F]{6}$/.test(normalized)) return;
      const next = stops.map((s, i) => (i === index ? { ...s, hex: normalized } : s));
      commit(next);
    },
    [stops, commit]
  );

  const undo = useCallback(() => setCursor((c) => Math.max(0, c - 1)), []);
  const redo = useCallback(
    () => setCursor((c) => Math.min(history.length - 1, c + 1)),
    [history.length]
  );

  return {
    stops,
    toggleLock,
    updateStop,
    undo,
    redo,
    canUndo: cursor > 0,
    canRedo: cursor < history.length - 1,
  };
}`,
      'src/useThemeTokens.ts': `import { useEffect } from 'react';

// Write tokens as CSS variables on an element
export function useThemeTokens(tokens: Record<string, string>, target?: HTMLElement | null) {
  useEffect(() => {
    const el = target ?? (typeof document !== 'undefined' ? document.documentElement : null);
    if (!el) return;
    const entries = Object.entries(tokens);
    for (const [name, value] of entries) {
      const cssVar = name.startsWith('--') ? name : '--' + name;
      el.style.setProperty(cssVar, value);
    }
    return () => {
      for (const [name] of entries) {
        const cssVar = name.startsWith('--') ? name : '--' + name;
        el.style.removeProperty(cssVar);
      }
    };
  }, [tokens, target]);
}`,
      'src/index.ts': `// Public exports
export { useColorPalette } from './useColorPalette.js';
export type { PaletteStop } from './useColorPalette.js';
export { useThemeTokens } from './useThemeTokens.js';`,
      'README.md': `# @prizm-color/react-hooks

Zero-dependency React 19 hooks for undoable color palettes and live CSS custom property binding.

## Install
This bundle is not published to npm. Copy the src/ folder into your project
(for example src/lib/prizm-hooks/) and import from its index.ts. React 19 is the only peer dependency.

## Quick Example

\`\`\`tsx
const { stops, toggleLock, undo, redo } = useColorPalette(['#8B75C9', '#65BFA5']);
useThemeTokens({ 'prizm-accent': stops[0].hex });
\`\`\``,
    },
  },
  {
    id: 'prizm-css-vars-engine',
    title: 'CSS Custom Properties & OKLCH Runtime',
    label: 'OKLCH CSS Variables - Prizm',
    category: 'snippet',
    description:
      'Lightweight runtime converting sRGB hex seeds into perceptually uniform OKLCH 11-step scales (50-950) and injecting scoped CSS custom properties.',
    tagline: 'Deterministic 11-step perceptual OKLCH shade ramps in pure TS.',
    badge: 'Package · OKLCH Engine',
    priceCents: 700,
    priceDisplay: '$7',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['OKLCH Color Space', 'TypeScript', 'CSS Vars'],
    tags: ['oklch', 'ramp', 'css-variables', 'theming'],
    previewColors: ['#E9E4F5', '#8B75C9', '#4A3980'],
    files: {
      'package.json': `{
  "name": "@prizm-color/oklch-runtime",
  "version": "1.1.0",
  "type": "module",
  "main": "./dist/index.js"
}`,
      'src/oklchEngine.ts': `// OKLCH color
export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

// Ramp steps, 50 to 950
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

// Hex to OKLCH
export function hexToOklch(hex: string): OklchColor {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLin((num >> 16) & 255);
  const g = toLin((num >> 8) & 255);
  const b = toLin(num & 255);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(A * A + B * B);
  const H = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  return { l: Number(L.toFixed(4)), c: Number(C.toFixed(4)), h: Number(H.toFixed(2)) };
}

// Build a lightness ramp from one color
export function buildOklchRamp(seedHex: string): Record<number, string> {
  const base = hexToOklch(seedHex);
  const lightnessTargets = [0.97, 0.93, 0.86, 0.76, 0.66, 0.56, 0.48, 0.40, 0.32, 0.24, 0.16];
  const out: Record<number, string> = {};
  STEPS.forEach((step, idx) => {
    const l = lightnessTargets[idx];
    const c = Number((base.c * (1 - Math.abs(idx - 5) * 0.11)).toFixed(4));
    out[step] = 'oklch(' + (l * 100).toFixed(1) + '% ' + Math.max(0.01, c) + ' ' + base.h + ')';
  });
  return out;
}`,
      'src/applyThemeVars.ts': `import { buildOklchRamp } from './oklchEngine.js';

// The ramp as CSS variables
export function injectScaleCss(prefix: string, seedHex: string): string {
  const ramp = buildOklchRamp(seedHex);
  const lines = Object.entries(ramp).map(([step, val]) => '  --' + prefix + '-' + step + ': ' + val + ';');
  return ':root {\\n' + lines.join('\\n') + '\\n}';
}`,
      'README.md': `# @prizm-color/oklch-runtime

Perceptual 11-step OKLCH ramp synthesis with zero external math packages.`,
    },
  },
  {
    id: 'prizm-tailwind-v4-plugin',
    title: 'Tailwind v4 @theme Token Generator',
    label: 'Tailwind Theme Generator - Prizm',
    category: 'snippet',
    description:
      'Compiles semantic Prizm brand palettes directly into native Tailwind CSS v4 @theme blocks with surface, ink, and accent utilities.',
    tagline: 'Zero-config CSS-first Tailwind v4 @theme output.',
    badge: 'Package · Tailwind v4',
    priceCents: 800,
    priceDisplay: '$8',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['Tailwind CSS v4', '@theme', 'TypeScript'],
    tags: ['tailwind-v4', 'css', 'design-tokens'],
    previewColors: ['#38BDF8', '#8B75C9', '#F6F7F9'],
    files: {
      'package.json': `{
  "name": "@prizm-color/tailwind-v4-theme",
  "version": "1.0.4",
  "type": "module"
}`,
      'src/generateTailwindTheme.ts': `// Theme options
export interface TailwindThemeInput {
  brandName: string;
  accent: string;
  surface: string;
  ground: string;
  ink: string;
}

// Build the @theme block
export function generateTailwindThemeBlock(input: TailwindThemeInput): string {
  const slug = input.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return [
    '@theme {',
    '  --color-' + slug + '-accent: ' + input.accent + ';',
    '  --color-' + slug + '-surface: ' + input.surface + ';',
    '  --color-' + slug + '-ground: ' + input.ground + ';',
    '  --color-' + slug + '-ink: ' + input.ink + ';',
    '  --radius-card: 1.25rem;',
    '}',
  ].join('\\n');
}`,
      'src/themePreset.css': `@import "tailwindcss";

/* Prizm color tokens for Tailwind v4 */
@theme {
  --color-prizm-ground: #F6F7F9;
  --color-prizm-surface: #FFFFFF;
  --color-prizm-ink: #181A20;
  --color-prizm-accent: #8B75C9;
  --color-prizm-mint: #65BFA5;
  --color-prizm-coral: #E89378;
}`,
      'README.md': `# Tailwind v4 @theme Token Generator

Import \`src/themePreset.css\` directly inside your main stylesheet or generate brand blocks dynamically via \`generateTailwindThemeBlock\`.`,
    },
  },
  {
    id: 'prizm-w3c-token-exporter',
    title: 'W3C Design Tokens JSON Transformer',
    label: 'Design Token Exporter - Prizm',
    category: 'snippet',
    description:
      'Formats Prizm palettes into specification-compliant W3C Design Tokens Community Group (DTCG) JSON plus CSS and SCSS map adapters.',
    tagline: 'Spec-compliant DTCG ($value / $type) multi-format serializer.',
    badge: 'Package · W3C DTCG',
    priceCents: 600,
    priceDisplay: '$6',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['W3C DTCG Spec', 'JSON', 'TypeScript'],
    tags: ['w3c', 'dtcg', 'tokens', 'json'],
    previewColors: ['#8B75C9', '#65BFA5', '#31394D'],
    files: {
      'package.json': `{
  "name": "@prizm-color/dtcg-exporter",
  "version": "1.0.2",
  "type": "module"
}`,
      'src/toDtcgJson.ts': `// Token input
export interface ColorTokenInput {
  token: string;
  hex: string;
  description?: string;
}

// Tokens as W3C (DTCG) JSON
export function serializeDtcgTokens(groupName: string, items: ColorTokenInput[]): string {
  const group: Record<string, { $type: string; $value: string; $description?: string }> = {};
  for (const item of items) {
    const key = item.token.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    group[key] = {
      $type: 'color',
      $value: item.hex.toUpperCase(),
      ...(item.description ? { $description: item.description } : {}),
    };
  }
  return JSON.stringify({ [groupName]: group }, null, 2);
}`,
      'src/exporters.ts': `import type { ColorTokenInput } from './toDtcgJson.js';

// Tokens as an SCSS map
export function serializeScssMap(name: string, items: ColorTokenInput[]): string {
  const rows = items.map((i) => '  "' + i.token + '": ' + i.hex.toUpperCase() + ',');
  return '$' + name + ': (\\n' + rows.join('\\n') + '\\n);';
}`,
      'README.md': `# W3C Design Tokens JSON Transformer

Exports color sets in official DTCG \`$type: "color"\` format alongside SCSS map definitions.`,
    },
  },
  {
    id: 'prizm-cvd-filter-lib',
    title: 'Lightweight CVD Simulation Matrix',
    label: 'Color Blindness Filters - Prizm',
    category: 'snippet',
    description:
      'Linear-light Machado 3x3 Color Vision Deficiency matrices for Protanopia, Deuteranopia, Tritanopia, and Achromatopsia palette testing.',
    tagline: 'Linear RGB 3x3 simulation matrices without canvas overhead.',
    badge: 'Package · Accessibility Math',
    priceCents: 700,
    priceDisplay: '$7',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['Linear RGB Math', 'TypeScript', 'A11y'],
    tags: ['cvd', 'colorblindness', 'accessibility', 'math'],
    previewColors: ['#65BFA5', '#E89378', '#5B9BF8'],
    files: {
      'package.json': `{
  "name": "@prizm-color/cvd-matrices",
  "version": "1.0.0",
  "type": "module"
}`,
      'src/cvdMatrices.ts': `// Supported conditions
export type CvdCondition = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

// Simulation matrices, in linear RGB
export const CVD_MATRICES: Record<CvdCondition, readonly number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  achromatopsia: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};`,
      'src/simulateCvd.ts': `import { CVD_MATRICES, type CvdCondition } from './cvdMatrices.js';

// sRGB helpers
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// How a hex color looks with the condition
export function simulateHexCvd(hex: string, condition: CvdCondition): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = toLinear(((n >> 16) & 255) / 255);
  const g = toLinear(((n >> 8) & 255) / 255);
  const b = toLinear((n & 255) / 255);
  const m = CVD_MATRICES[condition];

  const out = [
    clamp01(toSrgb(clamp01(m[0] * r + m[1] * g + m[2] * b))),
    clamp01(toSrgb(clamp01(m[3] * r + m[4] * g + m[5] * b))),
    clamp01(toSrgb(clamp01(m[6] * r + m[7] * g + m[8] * b))),
  ];
  return '#' + out.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}`,
      'README.md': `# @prizm-color/cvd-matrices

Evaluate palette separability under simulated Protanopia, Deuteranopia, Tritanopia, and Achromatopsia.`,
    },
  },
  {
    id: 'prizm-token-sync-cli',
    title: 'Token Sync CLI (DTCG -> CSS / SCSS / Tailwind)',
    label: 'Token Sync CLI - Prizm',
    category: 'cli',
    description:
      'Executable zero-dependency Node ESM CLI that compiles W3C DTCG JSON files into deterministic CSS variables, SCSS tokens, and Tailwind v4 @theme output.',
    tagline: 'Compile DTCG token files across CSS, SCSS, and Tailwind v4.',
    badge: 'CLI · Node ESM',
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['Node ESM CLI', 'W3C DTCG', 'CSS/SCSS/Tailwind'],
    tags: ['cli', 'tokens', 'build-tool', 'ci'],
    previewColors: ['#181A20', '#8B75C9', '#65BFA5'],
    installCommand: 'node bin/prizm-sync.mjs --in prizm.tokens.json --out dist/tokens',
    files: {
      'package.json': `{
  "name": "@prizm-color/token-sync-cli",
  "version": "1.3.0",
  "type": "module",
  "bin": {
    "prizm-sync": "./bin/prizm-sync.mjs"
  }
}`,
      'bin/prizm-sync.mjs': `#!/usr/bin/env node
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Flatten nested tokens into name and value pairs
function flattenDtcg(node, prefix = []) {
  const out = [];
  for (const [k, v] of Object.entries(node || {})) {
    if (v && typeof v === 'object' && '$value' in v) {
      out.push({ key: [...prefix, k].join('-'), value: String(v.$value) });
    } else if (v && typeof v === 'object') {
      out.push(...flattenDtcg(v, [...prefix, k]));
    }
  }
  return out;
}

// Command line options
const args = process.argv.slice(2);
const inFile = args[args.indexOf('--in') + 1] || 'prizm.tokens.json';
const outDir = args[args.indexOf('--out') + 1] || 'dist';

// Read the tokens and write each output
const tokens = flattenDtcg(JSON.parse(readFileSync(inFile, 'utf8')));
mkdirSync(outDir, { recursive: true });

writeFileSync(
  join(outDir, 'tokens.css'),
  ':root {\\n' + tokens.map((t) => '  --' + t.key + ': ' + t.value + ';').join('\\n') + '\\n}\\n'
);
writeFileSync(
  join(outDir, 'tokens.scss'),
  tokens.map((t) => '$' + t.key + ': ' + t.value + ';').join('\\n') + '\\n'
);
writeFileSync(
  join(outDir, 'tailwind.css'),
  '@theme {\\n' + tokens.map((t) => '  --color-' + t.key + ': ' + t.value + ';').join('\\n') + '\\n}\\n'
);
console.log('[prizm-sync] Generated CSS, SCSS, and Tailwind tokens (' + tokens.length + ' entries).');`,
      'prizm.tokens.json': `{
  "brand": {
    "accent": { "$type": "color", "$value": "#8B75C9" },
    "mint": { "$type": "color", "$value": "#65BFA5" },
    "coral": { "$type": "color", "$value": "#E89378" }
  },
  "surface": {
    "ground": { "$type": "color", "$value": "#F6F7F9" },
    "card": { "$type": "color", "$value": "#FFFFFF" },
    "ink": { "$type": "color", "$value": "#181A20" }
  }
}`,
      'README.md': `# Prizm Token Sync CLI

Run \`node bin/prizm-sync.mjs --in prizm.tokens.json --out dist\` to build CSS, SCSS, and Tailwind v4 theme stylesheets automatically.`,
    },
  },
  {
    id: 'prizm-a11y-audit-cli',
    title: 'Contrast Gatekeeper CLI for CI',
    label: 'Contrast Check CLI - Prizm',
    category: 'cli',
    description:
      'Zero-dependency Node CI gatekeeper that audits foreground/background token pairs against AA (4.5:1) or AAA (7.0:1) budgets and fails the build on regressions.',
    tagline: 'Enforce WCAG contrast budgets in GitHub Actions or local hooks.',
    badge: 'CLI · CI Gatekeeper',
    priceCents: 900,
    priceDisplay: '$9',
    freeWithPro: true,
    runnableInIde: false,
    techStack: ['Node ESM CLI', 'WCAG 2.1', 'CI Pipelines'],
    tags: ['cli', 'a11y', 'ci', 'wcag'],
    previewColors: ['#181A20', '#65BFA5', '#FFFFFF'],
    installCommand: 'node bin/prizm-a11y.mjs --config prizm.a11y.json',
    files: {
      'package.json': `{
  "name": "@prizm-color/a11y-audit-cli",
  "version": "1.1.0",
  "type": "module",
  "bin": {
    "prizm-a11y": "./bin/prizm-a11y.mjs"
  }
}`,
      'bin/prizm-a11y.mjs': `#!/usr/bin/env node
import { readFileSync } from 'node:fs';

// WCAG contrast math
function relLuminance(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const chan = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

function ratio(fg, bg) {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Read the pairs to check
const configPath = process.argv[process.argv.indexOf('--config') + 1] || 'prizm.a11y.json';
const pairs = JSON.parse(readFileSync(configPath, 'utf8')).pairs || [];
let failures = 0;

// Check each pair; exit with 1 if any fail
for (const pair of pairs) {
  const min = Number(pair.minRatio || 4.5);
  const actual = ratio(pair.fg, pair.bg);
  const pass = actual >= min;
  if (!pass) failures += 1;
  console.log((pass ? 'PASS' : 'FAIL') + ' ' + pair.name + ': ' + actual.toFixed(2) + ':1 (min ' + min + ':1)');
}

if (failures > 0) process.exit(1);`,
      'prizm.a11y.json': `{
  "pairs": [
    { "name": "body-on-ground", "fg": "#181A20", "bg": "#F6F7F9", "minRatio": 7.0 },
    { "name": "muted-on-surface", "fg": "#5F6778", "bg": "#FFFFFF", "minRatio": 4.5 },
    { "name": "ink-on-mint-chip", "fg": "#181A20", "bg": "#65BFA5", "minRatio": 4.5 }
  ]
}`,
      'README.md': `# Prizm Contrast Gatekeeper CLI

Add \`node bin/prizm-a11y.mjs --config prizm.a11y.json\` to CI scripts to fail builds when design tokens dip below WCAG ratios.`,
    },
  },
  {
    id: 'prizm-badge-system-kit',
    title: 'Micro-Interaction Badge & Chip Kit',
    label: 'Badges and Chips - Prizm',
    category: 'component',
    description:
      'Accessible tactile status badges, dismissible filter chips, and plan pills featuring semantic Daylight Minimalism tints, sizes, and interactive state controls.',
    tagline: 'Daylight tinted pill & filter chip primitives with copyable CSS.',
    badge: 'Component · UI Kit',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['CSS Tokens', 'Micro-Interactions', 'Vanilla JS'],
    tags: ['badges', 'chips', 'pills', 'design-system'],
    previewColors: ['#8B75C9', '#65BFA5', '#E89378', '#5B9BF8'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Prizm Badge &amp; Chip Kit</title>
</head>
<body>
  <!-- Size buttons, badges and chips -->
  <main class="kit-card">
    <header class="kit-head">
      <div>
        <p class="eyebrow">Prizm Component #14</p>
        <h1>Badge &amp; Chip System</h1>
      </div>
      <div class="size-toggle">
        <button type="button" class="pill" data-size="sm">Compact</button>
        <button type="button" class="pill active" data-size="md">Standard</button>
      </div>
    </header>
    <section class="badge-showcase" id="badge-showcase">
      <span class="prizm-badge tone-lavender"><span class="dot"></span>Pro Active</span>
      <span class="prizm-badge tone-mint"><span class="dot"></span>AAA Contrast</span>
      <span class="prizm-badge tone-coral"><span class="dot"></span>Beta Preview</span>
      <span class="prizm-badge tone-cobalt"><span class="dot"></span>Cloudflare D1</span>
    </section>
    <section class="chips-block">
      <h2>Interactive Filter Chips</h2>
      <div class="chips-row" id="chips-row"></div>
      <button type="button" id="reset-chips" class="pill">Restore All Chips</button>
    </section>
  </main>
</body>
</html>`,
      'styles.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
/* Page */
body {
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  background: #F6F7F9;
  color: #181A20;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
}
.kit-card {
  width: min(680px, 100%);
  background: #FFFFFF;
  border: 1px solid #E2E6EE;
  border-radius: 22px;
  padding: 24px;
  display: grid;
  gap: 20px;
}
.kit-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #8B75C9; }
h1 { font-size: 20px; }
h2 { font-size: 14px; color: #5F6778; margin-bottom: 10px; }
.size-toggle { display: flex; gap: 8px; }
/* Size buttons */
.pill {
  border: 1px solid #E2E6EE;
  background: #F6F7F9;
  color: #181A20;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
}
.pill.active { background: #181A20; color: #FFFFFF; border-color: #181A20; }
.badge-showcase, .chips-row { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
/* Badges */
.prizm-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  border: 1px solid transparent;
}
.badge-showcase.sm .prizm-badge { padding: 4px 9px; font-size: 11px; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.tone-lavender { background: #F1ECFB; color: #543C9A; border-color: #DDD2F7; }
.tone-mint { background: #E9F8F3; color: #1B6B55; border-color: #C7EDE1; }
.tone-coral { background: #FDF0EB; color: #A14325; border-color: #F8D5C7; }
.tone-cobalt { background: #EEF4FE; color: #2659A8; border-color: #CFE0FC; }
/* Removable chips */
.chip-btn {
  border: 1px solid #E2E6EE;
  background: #F6F7F9;
  color: #181A20;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.14s ease, background 0.14s ease;
}
.chip-btn:hover { background: #EAEFF6; transform: translateY(-1px); }`,
      'app.js': `// Starting chips
const DEFAULT_CHIPS = ['Daylight UI', 'OKLCH', 'WCAG AA', 'Tailwind v4', 'CSS Vars'];
let activeChips = [...DEFAULT_CHIPS];

// Draw the chips
function renderChips() {
  const row = document.getElementById('chips-row');
  row.innerHTML = '';
  if (!activeChips.length) {
    row.innerHTML = '<span style="font-size:12px;color:#5F6778">All chips dismissed.</span>';
    return;
  }
  activeChips.forEach((label) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip-btn';
    btn.textContent = label + ' ×';
    btn.addEventListener('click', () => {
      activeChips = activeChips.filter((c) => c !== label);
      renderChips();
    });
    row.appendChild(btn);
  });
}

// Size buttons
document.querySelectorAll('[data-size]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-size]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const showcase = document.getElementById('badge-showcase');
    showcase.classList.toggle('sm', btn.getAttribute('data-size') === 'sm');
  });
});

// Reset
document.getElementById('reset-chips').addEventListener('click', () => {
  activeChips = [...DEFAULT_CHIPS];
  renderChips();
});

renderChips();`,
    },
  },
  {
    id: 'prizm-theme-toggle',
    title: 'Light / Dark / System Theme Toggle',
    label: 'Theme Toggle - Prizm',
    category: 'snippet',
    description:
      'Accessible three-way theme switch that remembers the choice, follows the OS setting live in System mode, and applies the saved theme before first paint so reloads never flash.',
    tagline: 'Drop-in theme switching without the white flash on reload.',
    badge: 'Snippet · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    version: '1.0.0',
    techStack: ['prefers-color-scheme', 'CSS Custom Properties', 'Vanilla JS', 'ARIA radiogroup'],
    tags: ['dark-mode', 'theme', 'a11y', 'localStorage'],
    previewColors: ['#F6F7F9', '#FFFFFF', '#6B4FBB', '#171B24', '#0E1117'],
    files: {
      'index.html': `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <title>Theme Toggle</title>
  <!-- Keep this tiny script in <head>, before your stylesheet, so the saved theme applies before first paint. -->
  <script>
    (function () {
      var saved = null;
      try { saved = localStorage.getItem('theme'); } catch (e) {}
      var mode = saved === 'light' || saved === 'dark' ? saved : 'system';
      var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.documentElement.dataset.themeMode = mode;
    })();
  </script>
</head>
<body>
  <!-- Toggle and status -->
  <main class="page">
    <header class="bar">
      <strong class="brand">Acme UI</strong>
      <div class="theme-toggle" role="radiogroup" aria-label="Color theme">
        <button type="button" role="radio" data-mode="light" aria-checked="false">Light</button>
        <button type="button" role="radio" data-mode="dark" aria-checked="false">Dark</button>
        <button type="button" role="radio" data-mode="system" aria-checked="false">System</button>
      </div>
    </header>
    <section class="card">
      <h1>Light, dark, or follow the system</h1>
      <p>Your choice is saved in localStorage. System mode tracks the OS setting live, and the head script applies the saved theme before the page paints, so reloads never flash.</p>
      <p class="status" aria-live="polite"></p>
    </section>
  </main>
</body>
</html>`,
      'styles.css': `:root,
/* Light colors */
[data-theme="light"] {
  --bg: #F6F7F9;
  --surface: #FFFFFF;
  --ink: #181A20;
  --muted: #535A68;
  --border: #DDE1E8;
  --accent: #6B4FBB;
  --on-accent: #FFFFFF;
  color-scheme: light;
}

/* Dark colors */
[data-theme="dark"] {
  --bg: #0E1117;
  --surface: #171B24;
  --ink: #E8EAF0;
  --muted: #A3AAB8;
  --border: #2A3140;
  --accent: #A996E6;
  --on-accent: #12141A;
  color-scheme: dark;
}

body {
  margin: 0;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  background: var(--bg);
  color: var(--ink);
  transition: background-color 0.2s ease, color 0.2s ease;
}

@media (prefers-reduced-motion: reduce) {
  body { transition: none; }
}

.page { max-width: 720px; margin: 0 auto; padding: 24px; }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
.brand { font-size: 15px; }

/* Toggle */
.theme-toggle {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}

.theme-toggle button {
  font: inherit;
  font-size: 13px;
  padding: 6px 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.theme-toggle button[aria-checked="true"] { background: var(--accent); color: var(--on-accent); }
.theme-toggle button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 20px; }
.card h1 { font-size: 20px; margin: 0 0 8px; }
.card p { color: var(--muted); line-height: 1.6; margin: 0 0 8px; }
.status { font-size: 13px; }`,
      'app.js': `// Saved choice and elements
const STORAGE_KEY = 'theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
const buttons = Array.from(document.querySelectorAll('.theme-toggle [data-mode]'));
const status = document.querySelector('.status');

// Read and save the choice
function readMode() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch (e) {
    return 'system';
  }
}

function saveMode(mode) {
  try {
    if (mode === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, mode);
  } catch (e) {
    // Storage blocked (private mode or a sandboxed preview): the theme still applies for this visit.
  }
}

// Apply a mode to the page
function apply(mode) {
  const dark = mode === 'dark' || (mode === 'system' && media.matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.themeMode = mode;
  buttons.forEach((button) => {
    const on = button.dataset.mode === mode;
    button.setAttribute('aria-checked', String(on));
    button.tabIndex = on ? 0 : -1;
  });
  status.textContent = 'Theme: ' + mode + (mode === 'system' ? ' (currently ' + (dark ? 'dark' : 'light') + ')' : '');
}

let mode = readMode();
apply(mode);

// Buttons
buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    saveMode(mode);
    apply(mode);
    console.log('[theme] ' + mode);
  });
  // Arrow keys move between options, as expected for a radiogroup.
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : buttons.length - 1;
    const next = buttons[(index + step) % buttons.length];
    next.focus();
    next.click();
  });
});

// System mode follows OS changes live; other tabs stay in sync through the storage event.
media.addEventListener('change', () => {
  if (mode === 'system') apply('system');
});
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    mode = readMode();
    apply(mode);
  }
});`,
      'README.md': `# Light / Dark / System Theme Toggle

## Install
1. Copy the inline script from index.html into your page <head>, before your stylesheet.
2. Add the [data-theme] token blocks from styles.css (rename the tokens to match your system).
3. Add the toggle markup and app.js.

## How it works
- The choice is stored under localStorage key "theme" ("light" or "dark"; System removes the key).
- System mode listens to prefers-color-scheme changes and updates live.
- The head script runs before first paint, so a saved dark theme never flashes white on reload.
- The toggle is an ARIA radiogroup: Tab focuses the active option, Left/Right arrows switch.
- Transitions are disabled under prefers-reduced-motion.

## Notes
The Prizm IDE preview is sandboxed without storage access, so the choice resets on reload there.
It persists normally on a real site.`,
    },
  },
  {
    id: 'prizm-image-palette-extractor',
    title: 'Image Palette Extractor (OKLab k-means)',
    label: 'Image Palette Extractor - Prizm',
    category: 'component',
    description:
      'Pull a dominant-color palette from any image in the browser. Clusters pixels in OKLab for perceptually even results, is deterministic for the same image, and outputs ready-to-paste CSS variables.',
    tagline: 'Turn a photo or screenshot into a usable palette, entirely client-side.',
    badge: 'Component · Canvas/JS',
    priceCents: 800,
    priceDisplay: '$8',
    freeWithPro: true,
    runnableInIde: true,
    version: '1.0.0',
    techStack: ['Canvas 2D', 'OKLab', 'k-means++', 'Vanilla JS'],
    tags: ['palette', 'image', 'extraction', 'oklab', 'css-variables'],
    previewColors: ['#F2A65A', '#E05A47', '#3B2C5E', '#6C8CBF', '#F6E3B4'],
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Palette Extractor</title>
</head>
<body>
  <!-- Drop area, swatches and CSS output -->
  <main class="extractor">
    <header class="head">
      <div>
        <h1>Image Palette Extractor</h1>
        <p>Drop an image or pick a file. Everything runs locally in your browser.</p>
      </div>
      <div class="count" role="group" aria-label="Number of colors">
        <button type="button" class="step" data-step="-1" aria-label="Fewer colors">-</button>
        <span class="count-value" aria-live="polite">6</span>
        <button type="button" class="step" data-step="1" aria-label="More colors">+</button>
      </div>
    </header>

    <label class="drop" tabindex="0">
      <input type="file" accept="image/*" class="file" />
      <canvas class="preview" width="480" height="270" aria-label="Image being analyzed"></canvas>
      <span class="drop-hint">Drop an image here or click to choose one</span>
    </label>

    <ol class="swatches" aria-label="Extracted palette"></ol>

    <section class="output">
      <div class="output-head">
        <h2>CSS variables</h2>
        <button type="button" class="copy">Copy</button>
      </div>
      <textarea class="css" rows="8" readonly spellcheck="false" aria-label="Generated CSS variables"></textarea>
    </section>
  </main>
</body>
</html>`,
      'styles.css': `/* Colors */
:root {
  --bg: #F6F7F9;
  --surface: #FFFFFF;
  --ink: #181A20;
  --muted: #5B6270;
  --border: #DDE1E8;
  --accent: #6B4FBB;
}

* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
.extractor { max-width: 760px; margin: 0 auto; padding: 24px; display: grid; gap: 16px; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.head h1 { margin: 0; font-size: 20px; }
.head p { margin: 4px 0 0; color: var(--muted); font-size: 13px; }

.count { display: inline-flex; align-items: center; gap: 6px; padding: 4px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.count-value { min-width: 20px; text-align: center; font-weight: 700; font-variant-numeric: tabular-nums; }
.step { width: 28px; height: 28px; border: 0; border-radius: 7px; background: var(--bg); color: var(--ink); font-size: 16px; cursor: pointer; }
.step:focus-visible, .copy:focus-visible, .drop:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.drop { position: relative; display: block; border: 1.5px dashed var(--border); border-radius: 14px; background: var(--surface); overflow: hidden; cursor: pointer; }
.drop.is-over { border-color: var(--accent); }
.file { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.preview { display: block; width: 100%; height: auto; }
.drop-hint { position: absolute; left: 12px; bottom: 10px; padding: 4px 10px; border-radius: 999px; background: rgba(24, 26, 32, 0.72); color: #FFFFFF; font-size: 12px; pointer-events: none; }

.swatches { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; }
.swatch { border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--surface); }
.swatch-chip { height: 64px; }
.swatch-meta { padding: 8px 10px; font-size: 12px; display: flex; justify-content: space-between; gap: 6px; }
.swatch-hex { font-family: ui-monospace, Menlo, Consolas, monospace; font-weight: 600; }
.swatch-share { color: var(--muted); font-variant-numeric: tabular-nums; }

.output { border: 1px solid var(--border); border-radius: 14px; background: var(--surface); padding: 12px; }
.output-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.output-head h2 { margin: 0; font-size: 14px; }
.copy { border: 1px solid var(--border); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 6px 12px; font: inherit; font-size: 12px; cursor: pointer; }
.css { width: 100%; resize: vertical; border: 0; background: var(--bg); border-radius: 8px; padding: 10px; font: 12px/1.6 ui-monospace, Menlo, Consolas, monospace; color: var(--ink); }`,
      'app.js': `// ---- Color math: sRGB <-> OKLab (Bjorn Ottosson's published matrices) ----
function toLinear(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function rgbToOklab(r, g, b) {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function toHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
}

// Small seeded PRNG so the same image always yields the same palette.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distance2(a, b) {
  const dl = a[0] - b[0], da = a[1] - b[1], db = a[2] - b[2];
  return dl * dl + da * da + db * db;
}

/**
 * Extracts up to k dominant colors from RGBA pixel data.
 * Returns [{ hex, share }] sorted by how much of the image each color covers.
 */
function extractPalette(data, k) {
  const samples = [];
  const rgb = [];
  const pixelCount = data.length / 4;
  const stride = Math.max(1, Math.floor(pixelCount / 12000));
  for (let i = 0; i < pixelCount; i += stride) {
    const o = i * 4;
    if (data[o + 3] < 128) continue; // skip transparent pixels
    samples.push(rgbToOklab(data[o], data[o + 1], data[o + 2]));
    rgb.push([data[o], data[o + 1], data[o + 2]]);
  }
  if (samples.length === 0) return [];
  k = Math.min(k, samples.length);

  // k-means++ seeding
  const random = mulberry32(samples.length * 2654435761);
  const centers = [samples[Math.floor(random() * samples.length)].slice()];
  const nearest = samples.map((p) => distance2(p, centers[0]));
  while (centers.length < k) {
    const total = nearest.reduce((sum, d) => sum + d, 0);
    let pick = random() * total;
    let index = 0;
    for (; index < nearest.length - 1; index++) {
      pick -= nearest[index];
      if (pick <= 0) break;
    }
    centers.push(samples[index].slice());
    for (let i = 0; i < samples.length; i++) {
      nearest[i] = Math.min(nearest[i], distance2(samples[i], centers[centers.length - 1]));
    }
  }

  // Lloyd iterations
  const assignment = new Int32Array(samples.length);
  for (let iter = 0; iter < 12; iter++) {
    let moved = 0;
    for (let i = 0; i < samples.length; i++) {
      let best = 0, bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const d = distance2(samples[i], centers[c]);
        if (d < bestD) { bestD = d; best = c; }
      }
      if (assignment[i] !== best) { assignment[i] = best; moved++; }
    }
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < samples.length; i++) {
      const s = sums[assignment[i]];
      s[0] += samples[i][0]; s[1] += samples[i][1]; s[2] += samples[i][2]; s[3]++;
    }
    sums.forEach((s, c) => { if (s[3]) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    if (iter > 0 && moved === 0) break;
  }

  // Report each cluster as the average sRGB of its members.
  const groups = centers.map(() => [0, 0, 0, 0]);
  for (let i = 0; i < samples.length; i++) {
    const g = groups[assignment[i]];
    g[0] += rgb[i][0]; g[1] += rgb[i][1]; g[2] += rgb[i][2]; g[3]++;
  }
  return groups
    .filter((g) => g[3] > 0)
    .map((g) => ({ hex: toHex(g[0] / g[3], g[1] / g[3], g[2] / g[3]), share: g[3] / samples.length }))
    .sort((a, b) => b.share - a.share);
}

// ---- UI ----
const canvas = document.querySelector('.preview');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const fileInput = document.querySelector('.file');
const drop = document.querySelector('.drop');
const list = document.querySelector('.swatches');
const cssOut = document.querySelector('.css');
const countValue = document.querySelector('.count-value');
let colorCount = 6;

// Sample image shown before a file is chosen
function drawSample() {
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#3B2C5E');
  sky.addColorStop(0.55, '#E05A47');
  sky.addColorStop(1, '#F2A65A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#F6E3B4';
  ctx.beginPath();
  ctx.arc(330, 170, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6C8CBF';
  ctx.fillRect(0, 210, canvas.width, 60);
}

// Show the swatches and the CSS
function render() {
  const palette = extractPalette(ctx.getImageData(0, 0, canvas.width, canvas.height).data, colorCount);
  list.innerHTML = '';
  palette.forEach((color, index) => {
    const item = document.createElement('li');
    item.className = 'swatch';
    item.innerHTML =
      '<div class="swatch-chip" style="background:' + color.hex + '"></div>' +
      '<div class="swatch-meta"><span class="swatch-hex">' + color.hex + '</span>' +
      '<span class="swatch-share">' + Math.round(color.share * 100) + '%</span></div>';
    item.title = 'Color ' + (index + 1);
    list.appendChild(item);
  });
  const NL = String.fromCharCode(10);
  cssOut.value = ':root {' + NL + palette.map((c, i) => '  --palette-' + (i + 1) + ': ' + c.hex + ';').join(NL) + NL + '}';
  console.log('[palette] ' + palette.map((c) => c.hex).join(' '));
}

// Load a dropped or chosen file
function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 960 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    render();
  };
  img.onerror = () => console.error('Could not read that image.');
  img.src = url;
}

fileInput.addEventListener('change', () => loadFile(fileInput.files[0]));
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('is-over');
  loadFile(e.dataTransfer.files[0]);
});

document.querySelectorAll('.step').forEach((button) => {
  button.addEventListener('click', () => {
    colorCount = Math.min(12, Math.max(2, colorCount + Number(button.dataset.step)));
    countValue.textContent = String(colorCount);
    render();
  });
});

document.querySelector('.copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(cssOut.value);
    console.log('[palette] CSS copied');
  } catch (e) {
    // Clipboard can be blocked (e.g. sandboxed previews): select the text so Ctrl/Cmd+C works.
    cssOut.focus();
    cssOut.select();
    console.warn('Clipboard blocked here: the CSS is selected, press Ctrl/Cmd+C.');
  }
});

drawSample();
render();`,
      'README.md': `# Image Palette Extractor

Extracts the dominant colors of an image in the browser and prints them as CSS variables.

## Use it
- Drop an image on the preview or click it to choose a file (nothing is uploaded).
- Use - / + to pick 2 to 12 colors.
- Copy the generated :root block into your stylesheet.

## Reuse the function
extractPalette(rgbaData, k) takes ImageData.data and returns [{ hex, share }] sorted by coverage.

## How it works
- Samples about 12,000 pixels (transparent pixels are skipped).
- Clusters in OKLab, so the groups match how different colors look, not raw RGB distance.
- k-means++ seeding with a fixed-seed PRNG: the same image always gives the same palette.
- Each swatch is the average sRGB color of its cluster, so the hex values come from real pixels.`,
    },
  },
  ...SNIPPET_ITEMS_BATCH_1,
  ...MARKETPLACE_ITEMS_BATCH_2,
  ...MARKETPLACE_ITEMS_BATCH_3,
  ...MARKETPLACE_ITEMS_BATCH_4,
];

/** Version shown in the marketplace: explicit, else the bundle's package.json version, else 1.0.0. */
export function resolveCatalogItemVersion(item: PortalCatalogItemDefinition): string {
  if (item.version) return item.version;
  const pkg = item.files['package.json'];
  if (pkg) {
    try {
      const parsed = JSON.parse(pkg);
      if (parsed && typeof parsed.version === 'string') return parsed.version;
    } catch {
      // fall through
    }
  }
  return '1.0.0';
}

export function getPortalCatalogItem(itemId: string): PortalCatalogItemDefinition | null {
  const needle = String(itemId || '').trim();
  if (!needle) return null;
  return PORTAL_CATALOG_ITEMS.find((item) => item.id === needle) || null;
}

export function toPublicCatalogSummary(
  item: PortalCatalogItemDefinition,
  unlocked: boolean
): PortalCatalogItemSummary {
  return {
    id: item.id,
    title: item.title,
    category: item.category,
    description: item.description,
    tagline: item.tagline,
    badge: item.badge,
    priceCents: item.priceCents,
    priceDisplay: item.priceDisplay,
    freeWithPro: item.freeWithPro,
    runnableInIde: item.runnableInIde,
    version: resolveCatalogItemVersion(item),
    hasDocs: Object.keys(item.files).some((name) => /(^|\/)readme\.md$/i.test(name)),
    techStack: [...item.techStack],
    tags: [...item.tags],
    previewColors: [...item.previewColors],
    fileList: Object.keys(item.files),
    ...(item.category === 'template' ? { previewable: true } : {}),
    ...(item.assets?.length ? { assetList: [...item.assets] } : {}),
    ...(item.installCommand ? { installCommand: item.installCommand } : {}),
    unlocked: Boolean(unlocked),
  };
}

export function toUnlockedCatalogSource(
  item: PortalCatalogItemDefinition
): PortalCatalogItemSource {
  return {
    ...toPublicCatalogSummary(item, true),
    files: { ...item.files },
  };
}
