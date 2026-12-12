import type { PortalCatalogItemDefinition } from './portalCatalog.ts';

/**
 * Batch 3 of the 120-product catalog (src/data/marketplaceCatalog.ts): all fifteen Components.
 * Each is plain HTML, CSS and JavaScript that runs in the portal IDE preview and in any framework.
 * Server-only, like portalCatalog.ts. Behaviour is tested in tests/suites/marketplaceComponents.test.ts.
 */
export const MARKETPLACE_ITEMS_BATCH_3: readonly PortalCatalogItemDefinition[] = [
  {
    id: "advanced-color-picker",
    title: "Advanced Color Picker",
    label: "Color Picker - Prizm",
    category: 'component',
    description: "Interactive color picker supporting HEX, RGB, HSL, HSV, LAB, LCH, OKLab, and OKLCH. Includes alpha controls, hue sliders, saturation controls, and live color previews.",
    tagline: "Eight color formats, alpha and keyboard control in one picker.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["color-picker", "oklch", "lab", "a11y"],
    previewColors: ["#8B75C9", "#E89378", "#65BFA5"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Advanced Color Picker</title>
</head>
<body>
<!-- Demo: one picker, its value shown in eight color formats -->
<main class="pz-demo">
  <h1>Advanced color picker</h1>
  <p>Drag, click or use the arrow keys. Every format updates as you go.</p>
  <div id="picker"></div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Picker layout: square, two rails, then readouts */
.cp {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 24px;
  background: var(--pz-surface);
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  padding: 20px;
}
@media (max-width: 640px) {
  .cp { grid-template-columns: minmax(0, 1fr); }
}
.cp-area {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: 6px;
  touch-action: none;
  cursor: crosshair;
  background:
    linear-gradient(to top, #000, transparent),
    linear-gradient(to right, #fff, hsl(var(--cp-hue, 0) 100% 50%));
}
.cp-thumb {
  position: absolute;
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -9px;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.5);
  pointer-events: none;
}
.cp-rail {
  position: relative;
  height: 16px;
  margin-top: 16px;
  border-radius: 8px;
  touch-action: none;
  cursor: pointer;
}
.cp-hue { background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
/* Alpha rail sits over a checkerboard so transparency is visible */
.cp-alpha {
  background:
    linear-gradient(to right, transparent, var(--cp-solid, #000)),
    repeating-conic-gradient(#c8c8c8 0 25%, #fff 0 50%) 0 0 / 12px 12px;
}
.cp-rail .cp-thumb { top: 50%; }
.cp-area:focus-visible, .cp-rail:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 3px; }
.cp-side { display: grid; gap: 12px; align-content: start; min-width: 0; }
.cp-preview {
  height: 64px;
  border-radius: 6px;
  border: 1px solid var(--pz-border);
  background:
    linear-gradient(var(--cp-color, #000), var(--cp-color, #000)),
    repeating-conic-gradient(#c8c8c8 0 25%, #fff 0 50%) 0 0 / 12px 12px;
}
.cp-hex { display: grid; gap: 4px; font-size: 0.875rem; color: var(--pz-muted); }
.cp-hex input {
  font-family: var(--pz-mono);
  padding: 8px 10px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-bg);
}
.cp-hex input[aria-invalid="true"] { border-color: var(--pz-danger); }
.cp-formats { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.cp-formats li {
  display: grid;
  grid-template-columns: 4.5em minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
}
.cp-formats span { color: var(--pz-muted); }
.cp-formats code { font-family: var(--pz-mono); overflow-wrap: anywhere; }`,
      "app.js": `// Advanced Color Picker - Prizm
// PrizmColorPicker.create(root, { value, alpha, onChange }) builds the picker.
// PrizmColor holds the conversions (HEX, RGB, HSL, HSV, CIE Lab/LCH and OKLab/OKLCH) for reuse.
(function () {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

  function hsvToRgb(h, s, v) {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return [f(5), f(3), f(1)].map((x) => Math.round(x * 255));
  }
  function rgbToHsv(r, g, b) {
    [r, g, b] = [r / 255, g / 255, b / 255];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, max ? d / max : 0, max];
  }
  function rgbToHsl(r, g, b) {
    [r, g, b] = [r / 255, g / 255, b / 255];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return [rgbToHsv(r * 255, g * 255, b * 255)[0], s, l];
  }
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

  // CSS lab()/lch() use CIE Lab with a D50 white, so XYZ is adapted from D65 (Bradford).
  function rgbToLab(r, g, b) {
    const [R, G, B] = [lin(r), lin(g), lin(b)];
    const X65 = 0.4123907993 * R + 0.3575843394 * G + 0.1804807884 * B;
    const Y65 = 0.2126390059 * R + 0.7151686788 * G + 0.0721923154 * B;
    const Z65 = 0.0193308187 * R + 0.1191947798 * G + 0.9505321522 * B;
    const X = 1.0479298208 * X65 + 0.0229467933 * Y65 - 0.0501922295 * Z65;
    const Y = 0.0296278157 * X65 + 0.9904344846 * Y65 - 0.017073825 * Z65;
    const Z = -0.0092430582 * X65 + 0.0150551449 * Y65 + 0.7521316354 * Z65;
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
    const [fx, fy, fz] = [f(X / 0.9642956764), f(Y), f(Z / 0.8251046025)];
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function rgbToOklab(r, g, b) {
    const [R, G, B] = [lin(r), lin(g), lin(b)];
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  const polar = ([L, a, b]) => {
    const h = (Math.atan2(b, a) * 180) / Math.PI;
    return [L, Math.hypot(a, b), h < 0 ? h + 360 : h];
  };
  function parseHex(text) {
    const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(String(text).trim());
    if (!m) return null;
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const n = [0, 2, 4, 6].map((i) => parseInt(h.slice(i, i + 2), 16));
    return { rgb: n.slice(0, 3), alpha: h.length === 8 ? round(n[3] / 255, 3) : 1 };
  }
  const hex2 = (n) => n.toString(16).padStart(2, '0');

  /** Every format for an RGB color and alpha (0 to 1). */
  function formats(rgb, alpha = 1) {
    const [r, g, b] = rgb;
    const a = alpha < 1 ? \` / \${round(alpha, 2)}\` : '';
    const [h, s, l] = rgbToHsl(r, g, b);
    const [, sv, v] = rgbToHsv(r, g, b);
    const lab = rgbToLab(r, g, b);
    const lch = polar(lab);
    const ok = rgbToOklab(r, g, b);
    const okl = polar(ok);
    // Hue is meaningless for greys, so it is written as 0
    const hue = (c, x) => (c < 0.0001 * 100 ? 0 : round(x, 2));
    return {
      hex: '#' + rgb.map(hex2).join('') + (alpha < 1 ? hex2(Math.round(alpha * 255)) : ''),
      rgb: \`rgb(\${r} \${g} \${b}\${a})\`,
      hsl: \`hsl(\${round(h, 1)} \${round(s * 100, 1)}% \${round(l * 100, 1)}%\${a})\`,
      hsv: \`hsv(\${round(h, 1)} \${round(sv * 100, 1)}% \${round(v * 100, 1)}%)\`,
      lab: \`lab(\${round(lab[0], 2)} \${round(lab[1], 2)} \${round(lab[2], 2)}\${a})\`,
      lch: \`lch(\${round(lch[0], 2)} \${round(lch[1], 2)} \${hue(lch[1], lch[2])}\${a})\`,
      oklab: \`oklab(\${round(ok[0], 3)} \${round(ok[1], 3)} \${round(ok[2], 3)}\${a})\`,
      oklch: \`oklch(\${round(okl[0], 3)} \${round(okl[1], 3)} \${hue(okl[1] * 100, okl[2])}\${a})\`,
    };
  }

  // A pointer- and keyboard-driven control. onMove gets x and y from 0 to 1.
  function draggable(el, onMove) {
    const move = (e) => {
      const r = el.getBoundingClientRect();
      onMove(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
    };
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      el.focus();
      move(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (el.hasPointerCapture(e.pointerId)) move(e);
    });
  }

  function create(root, options = {}) {
    const start = parseHex(options.value || '#8b75c9') || { rgb: [139, 117, 201], alpha: 1 };
    let [h, s, v] = rgbToHsv(...start.rgb);
    let alpha = options.alpha ?? start.alpha;
    root.innerHTML = \`
      <div class="cp">
        <div>
          <div class="cp-area" tabindex="0" role="slider" aria-label="Saturation and brightness"><span class="cp-thumb"></span></div>
          <div class="cp-rail cp-hue" tabindex="0" role="slider" aria-label="Hue" aria-valuemin="0" aria-valuemax="360"><span class="cp-thumb"></span></div>
          <div class="cp-rail cp-alpha" tabindex="0" role="slider" aria-label="Opacity" aria-valuemin="0" aria-valuemax="100"><span class="cp-thumb"></span></div>
        </div>
        <div class="cp-side">
          <div class="cp-preview" aria-hidden="true"></div>
          <label class="cp-hex">Hex<input spellcheck="false" autocomplete="off"></label>
          <ul class="cp-formats"></ul>
          <p class="pz-visually-hidden" aria-live="polite"></p>
        </div>
      </div>\`;
    const $ = (sel) => root.querySelector(sel);
    const area = $('.cp-area');
    const hueRail = $('.cp-hue');
    const alphaRail = $('.cp-alpha');
    const hexInput = $('.cp-hex input');
    const list = $('.cp-formats');
    const status = $('[aria-live]');
    const names = ['hex', 'rgb', 'hsl', 'hsv', 'lab', 'lch', 'oklab', 'oklch'];
    list.innerHTML = names.map((n) => \`<li><span>\${n.toUpperCase()}</span><code data-f="\${n}"></code><button type="button" class="pz-btn pz-btn-small" data-copy="\${n}">Copy</button></li>\`).join('');

    const current = () => ({ rgb: hsvToRgb(h, s, v), alpha });
    function render(fromInput) {
      const { rgb } = current();
      const all = formats(rgb, alpha);
      root.style.setProperty('--cp-hue', String(h));
      root.style.setProperty('--cp-color', all.rgb);
      root.style.setProperty('--cp-solid', \`rgb(\${rgb.join(' ')})\`);
      $('.cp-area .cp-thumb').style.cssText = \`left:\${s * 100}%;top:\${(1 - v) * 100}%;background:rgb(\${rgb.join(' ')})\`;
      hueRail.querySelector('.cp-thumb').style.left = \`\${(h / 360) * 100}%\`;
      alphaRail.querySelector('.cp-thumb').style.left = \`\${alpha * 100}%\`;
      area.setAttribute('aria-valuetext', \`Saturation \${Math.round(s * 100)}%, brightness \${Math.round(v * 100)}%\`);
      hueRail.setAttribute('aria-valuenow', String(Math.round(h)));
      alphaRail.setAttribute('aria-valuenow', String(Math.round(alpha * 100)));
      for (const n of names) list.querySelector(\`[data-f="\${n}"]\`).textContent = all[n];
      if (!fromInput) {
        hexInput.value = all.hex;
        hexInput.removeAttribute('aria-invalid');
      }
      options.onChange?.({ ...all, rgbValues: rgb, alpha });
    }

    draggable(area, (x, y) => { s = x; v = 1 - y; render(); });
    draggable(hueRail, (x) => { h = x * 360; render(); });
    draggable(alphaRail, (x) => { alpha = round(x, 2); render(); });
    // Arrow keys move 1 step, Shift moves 10
    area.addEventListener('keydown', (e) => {
      const d = e.shiftKey ? 0.1 : 0.01;
      const k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key];
      if (!k) return;
      e.preventDefault();
      s = clamp(s + k[0], 0, 1);
      v = clamp(v + k[1], 0, 1);
      render();
    });
    const railKeys = (el, get, set, step, max) => el.addEventListener('keydown', (e) => {
      const d = (e.shiftKey ? 10 : 1) * step;
      const next = { ArrowLeft: get() - d, ArrowDown: get() - d, ArrowRight: get() + d, ArrowUp: get() + d, Home: 0, End: max }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      set(clamp(next, 0, max));
      render();
    });
    railKeys(hueRail, () => h, (x) => (h = x), 1, 360);
    railKeys(alphaRail, () => alpha, (x) => (alpha = round(x, 2)), 0.01, 1);
    hexInput.addEventListener('input', () => {
      const parsed = parseHex(hexInput.value);
      hexInput.setAttribute('aria-invalid', String(!parsed));
      if (!parsed) return;
      [h, s, v] = rgbToHsv(...parsed.rgb);
      alpha = parsed.alpha;
      render(true);
    });
    hexInput.addEventListener('blur', () => render());
    list.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-copy]');
      if (!btn) return;
      const text = list.querySelector(\`[data-f="\${btn.dataset.copy}"]\`).textContent;
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = \`Copied \${text}\`;
      } catch {
        status.textContent = 'Copying is blocked here; select the value instead.';
      }
    });
    render();
    return {
      get value() { return formats(current().rgb, alpha); },
      setColor(hex) {
        const parsed = parseHex(hex);
        if (!parsed) throw new Error(\`Not a hex color: \${hex}\`);
        [h, s, v] = rgbToHsv(...parsed.rgb);
        alpha = parsed.alpha;
        render();
      },
    };
  }

  window.PrizmColor = { parseHex, formats, hsvToRgb, rgbToHsv, rgbToHsl, rgbToLab, rgbToOklab };
  window.PrizmColorPicker = { create };

  // Demo wiring (remove when you mount the picker yourself)
  const demo = document.getElementById('picker');
  if (demo) create(demo, { value: '#8b75c9' });
})();`,
      "README.md": `# Advanced Color Picker

A color picker with a saturation/brightness square, a hue rail and an opacity rail. It shows the color as HEX, RGB, HSL, HSV, CIE Lab, CIE LCH, OKLab and OKLCH, each with a copy button. It has no dependencies and works with any framework.

\`\`\`html
<div id="brand-color"></div>
<script src="app.js"></script>
<script>
  const picker = PrizmColorPicker.create(document.getElementById('brand-color'), {
    value: '#8b75c9',
    onChange: (c) => console.log(c.oklch, c.hex),
  });
  picker.setColor('#e5484d80'); // 8-digit hex sets opacity too
</script>
\`\`\`

## Keyboard
- Square: the arrow keys change saturation and brightness. Hold Shift to move in steps of 10%.
- Rails: the arrow keys move one step, Shift moves ten, and Home and End jump to the ends.
- Hex field: type any 3, 4, 6 or 8-digit hex value.

## Conversions
\`PrizmColor.formats([r, g, b], alpha)\` returns all eight strings, so you can use the math without the UI. Lab and LCH use the D50 white that CSS \`lab()\` and \`lch()\` use. OKLab and OKLCH follow Björn Ottosson's published matrices.

Remove the demo lines at the end of \`app.js\` once you mount the picker yourself.`,
    },
  },
  {
    id: "typography-scale-generator",
    title: "Typography Scale Generator",
    label: "Type Scale - Prizm",
    category: 'component',
    description: "Configurable typography system with modular scale ratios, responsive font sizing, and automatic CSS clamp() generation.",
    tagline: "Fluid clamp() type sizes from two screen widths and a ratio.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["typography", "clamp", "fluid-type", "tokens"],
    previewColors: ["#1B1B22", "#6E56B8", "#F6F6F9"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Typography Scale Generator</title>
</head>
<body>
<!-- Demo: settings on the left, the live scale and its CSS on the right -->
<main class="pz-demo">
  <h1>Typography scale generator</h1>
  <p>Fluid type sizes that grow smoothly between two screen widths.</p>
  <div class="ts">
    <form class="ts-form" id="ts-form">
      <fieldset>
        <legend>Small screens</legend>
        <label>Width (px)<input name="minWidth" type="number" value="360" min="200" max="1200"></label>
        <label>Base size (px)<input name="minBase" type="number" value="16" min="10" max="32" step="0.5"></label>
        <div class="ts-ratios" data-for="minRatio" role="group" aria-label="Small screen ratio"></div>
      </fieldset>
      <fieldset>
        <legend>Large screens</legend>
        <label>Width (px)<input name="maxWidth" type="number" value="1240" min="400" max="2560"></label>
        <label>Base size (px)<input name="maxBase" type="number" value="18" min="10" max="40" step="0.5"></label>
        <div class="ts-ratios" data-for="maxRatio" role="group" aria-label="Large screen ratio"></div>
      </fieldset>
      <fieldset>
        <legend>Steps</legend>
        <label>Below base<input name="stepsDown" type="number" value="2" min="0" max="4"></label>
        <label>Above base<input name="stepsUp" type="number" value="5" min="1" max="8"></label>
        <label>Variable prefix<input name="prefix" value="step" spellcheck="false"></label>
      </fieldset>
    </form>
    <section class="ts-out" aria-label="Result">
      <ol class="ts-preview" id="ts-preview"></ol>
      <div class="ts-code">
        <button type="button" class="pz-btn" id="ts-copy">Copy CSS</button>
        <pre><code id="ts-css"></code></pre>
      </div>
      <p class="pz-visually-hidden" aria-live="polite" id="ts-status"></p>
    </section>
  </div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Two columns: form, then output */
.ts { display: grid; grid-template-columns: minmax(0, 18rem) minmax(0, 1fr); gap: 24px; }
@media (max-width: 760px) { .ts { grid-template-columns: minmax(0, 1fr); } }
.ts-form { display: grid; gap: 16px; align-content: start; }
.ts-form fieldset {
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  padding: 12px 14px 14px;
  display: grid;
  gap: 10px;
  background: var(--pz-surface);
}
.ts-form legend { padding: 0 4px; font-weight: 600; }
.ts-form label { display: grid; gap: 4px; font-size: 0.875rem; color: var(--pz-muted); }
.ts-form input {
  padding: 6px 8px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-bg);
}
.ts-ratios { display: flex; flex-wrap: wrap; gap: 4px; }
.ts-ratios button[aria-pressed="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-color: var(--pz-accent); }
.ts-out { min-width: 0; display: grid; gap: 16px; align-content: start; }
.ts-preview { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.ts-preview li { display: grid; grid-template-columns: 4.5rem minmax(0, 1fr); align-items: baseline; gap: 12px; border-bottom: 1px solid var(--pz-border); padding-bottom: 8px; }
.ts-preview small { font-family: var(--pz-mono); color: var(--pz-muted); font-size: 0.75rem; }
.ts-preview span { overflow-wrap: break-word; min-width: 0; line-height: 1.15; }
.ts-code { position: relative; }
.ts-code button { position: absolute; top: 8px; right: 8px; }
.ts-code pre {
  margin: 0;
  padding: 16px;
  overflow-x: auto;
  background: var(--pz-raised);
  border-radius: var(--pz-radius);
  font: 0.8125rem/1.6 var(--pz-mono);
}`,
      "app.js": `// Typography Scale Generator - Prizm
// PrizmTypeScale.generate(options) returns one clamp() size per step; toCss() writes custom properties.
(function () {
  const RATIOS = { 'Minor second': 1.067, 'Major second': 1.125, 'Minor third': 1.2, 'Major third': 1.25, 'Perfect fourth': 1.333, 'Augmented fourth': 1.414, 'Perfect fifth': 1.5, 'Golden': 1.618 };
  const DEFAULTS = { minWidth: 360, maxWidth: 1240, minBase: 16, maxBase: 18, minRatio: 1.2, maxRatio: 1.25, stepsDown: 2, stepsUp: 5, prefix: 'step', rootSize: 16 };
  const r4 = (n) => Math.round(n * 10000) / 10000;

  /**
   * Each step's size grows in a straight line from minWidth to maxWidth and stops at both ends:
   * clamp(smallest, intercept + slope * 100vw, largest), in rem so it follows the reader's font setting.
   */
  function generate(options = {}) {
    const o = { ...DEFAULTS, ...options };
    if (!(o.maxWidth > o.minWidth)) throw new Error('The large screen width must be bigger than the small one');
    if (o.minBase <= 0 || o.maxBase <= 0 || o.minRatio <= 1 || o.maxRatio <= 1) throw new Error('Sizes must be positive and ratios above 1');
    const steps = [];
    for (let i = -o.stepsDown; i <= o.stepsUp; i++) {
      const min = o.minBase * o.minRatio ** i;
      const max = o.maxBase * o.maxRatio ** i;
      const slope = (max - min) / (o.maxWidth - o.minWidth);
      const intercept = min - slope * o.minWidth;
      const lo = Math.min(min, max) / o.rootSize;
      const hi = Math.max(min, max) / o.rootSize;
      const clamp = slope === 0 ? \`\${r4(lo)}rem\` : \`clamp(\${r4(lo)}rem, \${r4(intercept / o.rootSize)}rem + \${r4(slope * 100)}vw, \${r4(hi)}rem)\`;
      steps.push({ step: i, name: \`--\${o.prefix}-\${i < 0 ? 'n' + -i : i}\`, min: r4(min), max: r4(max), clamp });
    }
    return steps;
  }

  function toCss(steps, selector = ':root') {
    return \`\${selector} {\\n\${steps.map((s) => \`  \${s.name}: \${s.clamp}; /* \${s.min}px to \${s.max}px */\`).join('\\n')}\\n}\\n\`;
  }

  /** Size in px for one step at a given viewport width (what the browser would compute). */
  function sizeAt(step, width, options = {}) {
    const o = { ...DEFAULTS, ...options };
    const t = Math.min(1, Math.max(0, (width - o.minWidth) / (o.maxWidth - o.minWidth)));
    const min = o.minBase * o.minRatio ** step;
    const max = o.maxBase * o.maxRatio ** step;
    return r4(min + (max - min) * t);
  }

  window.PrizmTypeScale = { RATIOS, DEFAULTS, generate, toCss, sizeAt };

  // Demo wiring
  const form = document.getElementById('ts-form');
  if (!form) return;
  const state = { ...DEFAULTS };
  for (const group of form.querySelectorAll('.ts-ratios')) {
    group.innerHTML = Object.entries(RATIOS).map(([label, value]) => \`<button type="button" class="pz-btn pz-btn-small" data-value="\${value}" title="\${label}">\${value}</button>\`).join('');
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      state[group.dataset.for] = Number(btn.dataset.value);
      render();
    });
  }
  const sample = 'Colour that reads well';
  function render() {
    for (const input of form.querySelectorAll('input')) state[input.name] = input.type === 'number' ? Number(input.value) : input.value.replace(/[^a-z0-9-]/gi, '') || 'step';
    for (const group of form.querySelectorAll('.ts-ratios')) {
      for (const b of group.children) b.setAttribute('aria-pressed', String(Number(b.dataset.value) === state[group.dataset.for]));
    }
    let steps;
    try {
      steps = generate(state);
    } catch (err) {
      document.getElementById('ts-css').textContent = \`/* \${err.message} */\`;
      return;
    }
    const css = toCss(steps);
    document.getElementById('ts-css').textContent = css;
    document.getElementById('ts-preview').innerHTML = steps
      .slice()
      .reverse()
      .map((s) => \`<li><small>\${s.name.slice(2)}</small><span style="font-size:\${s.clamp}">\${sample}</span></li>\`)
      .join('');
  }
  form.addEventListener('input', render);
  document.getElementById('ts-copy').addEventListener('click', async () => {
    const status = document.getElementById('ts-status');
    try {
      await navigator.clipboard.writeText(document.getElementById('ts-css').textContent);
      status.textContent = 'CSS copied';
    } catch {
      status.textContent = 'Copying is blocked here; select the CSS instead.';
    }
  });
  render();
})();`,
      "README.md": `# Typography Scale Generator

Builds a modular type scale that grows smoothly with the screen. Each step becomes a \`clamp()\` value in \`rem\`. Text sizes then follow the reader's browser font setting and never drop below or rise above the sizes you chose.

The demo shows the controls and a live preview. Use the generator on its own like this:

\`\`\`js
const steps = PrizmTypeScale.generate({
  minWidth: 360, maxWidth: 1240,   // screen widths where growth starts and stops
  minBase: 16, maxBase: 18,        // body size at each end
  minRatio: 1.2, maxRatio: 1.25,   // scale ratio at each end
  stepsDown: 2, stepsUp: 5,
});
PrizmTypeScale.toCss(steps);
// :root {
//   --step-n2: clamp(0.6944rem, 0.684rem + 0.0465vw, 0.72rem); /* 11.1111px to 11.52px */
//   ...
//   --step-0: clamp(1rem, 0.9489rem + 0.2273vw, 1.125rem); /* 16px to 18px */
\`\`\`

Then use \`font-size: var(--step-3)\` on headings. \`PrizmTypeScale.sizeAt(step, width)\` gives the pixel size at any width, which is handy for tests.

Ratios: minor second (1.067) up to the golden ratio (1.618). A larger ratio on big screens gives headings more contrast where there is room.`,
    },
  },
  {
    id: "spacing-sizing-system",
    title: "Spacing & Sizing System",
    label: "Spacing System - Prizm",
    category: 'component',
    description: "Reusable spacing, sizing, padding, margin, and radius controls with customizable design-token output.",
    tagline: "Spacing, control sizes and radii from one base unit, as tokens.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["spacing", "tokens", "utilities", "layout"],
    previewColors: ["#6E56B8", "#ECECF2", "#1B1B22"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Spacing & Sizing System</title>
</head>
<body>
<!-- Demo: choose a base unit and method, see the scale, copy tokens -->
<main class="pz-demo">
  <h1>Spacing and sizing system</h1>
  <p>One base unit becomes spacing, control sizes and corner radii, as tokens you can paste.</p>
  <div class="sp">
    <form class="sp-form" id="sp-form">
      <label>Base unit (px)<input name="base" type="number" value="4" min="1" max="16"></label>
      <fieldset>
        <legend>Scale method</legend>
        <label class="sp-radio"><input type="radio" name="method" value="linear" checked> Multiples of the base</label>
        <label class="sp-radio"><input type="radio" name="method" value="geometric"> Each step times a ratio</label>
      </fieldset>
      <label>Ratio (geometric)<input name="ratio" type="number" value="1.5" min="1.1" max="2.5" step="0.05"></label>
      <label>Radius base (px)<input name="radius" type="number" value="6" min="0" max="24"></label>
      <label>Token prefix<input name="prefix" value="space" spellcheck="false"></label>
    </form>
    <section class="sp-out" aria-label="Result">
      <ol class="sp-bars" id="sp-bars"></ol>
      <div class="sp-radii" id="sp-radii"></div>
      <div class="sp-tabs" role="tablist" aria-label="Output format">
        <button type="button" role="tab" class="pz-btn pz-btn-small" data-format="css" aria-selected="true">CSS variables</button>
        <button type="button" role="tab" class="pz-btn pz-btn-small" data-format="utilities" aria-selected="false">Utility classes</button>
        <button type="button" role="tab" class="pz-btn pz-btn-small" data-format="json" aria-selected="false">Design tokens JSON</button>
        <button type="button" class="pz-btn pz-btn-small" id="sp-copy">Copy</button>
      </div>
      <pre role="tabpanel"><code id="sp-code"></code></pre>
      <p class="pz-visually-hidden" aria-live="polite" id="sp-status"></p>
    </section>
  </div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Settings column and output column */
.sp { display: grid; grid-template-columns: minmax(0, 16rem) minmax(0, 1fr); gap: 24px; }
@media (max-width: 760px) { .sp { grid-template-columns: minmax(0, 1fr); } }
.sp-form { display: grid; gap: 12px; align-content: start; }
.sp-form label { display: grid; gap: 4px; font-size: 0.875rem; color: var(--pz-muted); }
.sp-form input:not([type="radio"]) { padding: 6px 8px; border: 1px solid var(--pz-border); border-radius: 6px; background: var(--pz-bg); }
.sp-form fieldset { border: 1px solid var(--pz-border); border-radius: var(--pz-radius); padding: 8px 12px 12px; display: grid; gap: 6px; }
.sp-form legend { font-size: 0.875rem; padding: 0 4px; }
.sp-form .sp-radio { display: flex; gap: 8px; align-items: center; color: var(--pz-text); }
.sp-out { min-width: 0; display: grid; gap: 16px; align-content: start; }
.sp-bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.sp-bars li { display: grid; grid-template-columns: 5rem 3.5rem minmax(0, 1fr); align-items: center; gap: 8px; font-size: 0.8125rem; }
.sp-bars code { font-family: var(--pz-mono); color: var(--pz-muted); }
.sp-bar { height: 12px; background: var(--pz-accent); border-radius: 2px; max-width: 100%; }
.sp-radii { display: flex; flex-wrap: wrap; gap: 12px; }
.sp-radii figure { margin: 0; display: grid; gap: 4px; justify-items: center; font-size: 0.75rem; color: var(--pz-muted); }
.sp-radii div { width: 56px; height: 40px; border: 2px solid var(--pz-accent); background: var(--pz-raised); }
.sp-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.sp-tabs [aria-selected="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-color: var(--pz-accent); }
#sp-copy { margin-left: auto; }
.sp-out pre { margin: 0; padding: 16px; max-height: 22rem; overflow: auto; background: var(--pz-raised); border-radius: var(--pz-radius); font: 0.8125rem/1.6 var(--pz-mono); }`,
      "app.js": `// Spacing & Sizing System - Prizm
// PrizmSpacing.generate(options) builds spacing, size and radius scales from one base unit.
// toCss, toUtilities and toTokens turn the result into pasteable output.
(function () {
  const NAMES = ['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'];
  const LINEAR = [0.5, 1, 2, 3, 4, 6, 8, 12, 16, 24];
  const DEFAULTS = { base: 4, method: 'linear', ratio: 1.5, radius: 6, prefix: 'space' };
  const px = (n) => Math.round(n * 100) / 100;

  function generate(options = {}) {
    const o = { ...DEFAULTS, ...options };
    if (!(o.base > 0)) throw new Error('Base unit must be above 0');
    if (o.method === 'geometric' && !(o.ratio > 1)) throw new Error('Ratio must be above 1');
    // Geometric scales are anchored so "md" equals 4 base units, like the linear one
    const space = NAMES.map((name, i) => ({
      name,
      value: px(o.method === 'geometric' ? o.base * 4 * o.ratio ** (i - 4) : o.base * LINEAR[i]),
    }));
    // Control heights stay on the base grid and never drop below 24px, a practical minimum for pointer targets
    const snap = (v) => Math.max(o.base, Math.round(v / o.base) * o.base);
    const size = [
      { name: 'icon-sm', value: snap(16) },
      { name: 'icon', value: snap(20) },
      { name: 'control-sm', value: Math.max(24, snap(32)) },
      { name: 'control', value: Math.max(24, snap(40)) },
      { name: 'control-lg', value: Math.max(24, snap(48)) },
    ];
    const radius = [
      { name: 'none', value: 0 },
      { name: 'sm', value: px(o.radius / 2) },
      { name: 'md', value: px(o.radius) },
      { name: 'lg', value: px(o.radius * 2) },
      { name: 'full', value: 9999 },
    ];
    return { prefix: o.prefix, space, size, radius };
  }

  const rem = (v) => (v === 0 ? '0' : v === 9999 ? '9999px' : \`\${px(v / 16)}rem\`);

  function toCss(scale) {
    const lines = [
      ...scale.space.map((s) => \`  --\${scale.prefix}-\${s.name}: \${rem(s.value)}; /* \${s.value}px */\`),
      ...scale.size.map((s) => \`  --size-\${s.name}: \${rem(s.value)};\`),
      ...scale.radius.map((s) => \`  --radius-\${s.name}: \${rem(s.value)};\`),
    ];
    return \`:root {\\n\${lines.join('\\n')}\\n}\\n\`;
  }

  // Padding, margin and gap helpers for every spacing step
  function toUtilities(scale) {
    const props = { p: 'padding', px: 'padding-inline', py: 'padding-block', m: 'margin', mx: 'margin-inline', my: 'margin-block', gap: 'gap' };
    const out = [];
    for (const s of scale.space) {
      for (const [short, prop] of Object.entries(props)) out.push(\`.\${short}-\${s.name} { \${prop}: var(--\${scale.prefix}-\${s.name}); }\`);
    }
    for (const r of scale.radius) out.push(\`.rounded-\${r.name} { border-radius: var(--radius-\${r.name}); }\`);
    return out.join('\\n') + '\\n';
  }

  /** W3C Design Tokens (DTCG) dimension tokens. */
  function toTokens(scale) {
    const group = (list) => Object.fromEntries(list.map((s) => [s.name, { $value: { value: s.value, unit: 'px' } }]));
    return JSON.stringify({ [scale.prefix]: { $type: 'dimension', ...group(scale.space) }, size: { $type: 'dimension', ...group(scale.size) }, radius: { $type: 'dimension', ...group(scale.radius) } }, null, 2) + '\\n';
  }

  window.PrizmSpacing = { NAMES, generate, toCss, toUtilities, toTokens };

  // Demo wiring
  const form = document.getElementById('sp-form');
  if (!form) return;
  let format = 'css';
  function render() {
    const data = new FormData(form);
    let scale;
    try {
      scale = generate({ base: Number(data.get('base')), method: data.get('method'), ratio: Number(data.get('ratio')), radius: Number(data.get('radius')), prefix: String(data.get('prefix')).replace(/[^a-z0-9-]/gi, '') || 'space' });
    } catch (err) {
      document.getElementById('sp-code').textContent = \`/* \${err.message} */\`;
      return;
    }
    const widest = scale.space[scale.space.length - 1].value;
    document.getElementById('sp-bars').innerHTML = scale.space.map((s) => \`<li><code>\${s.name}</code><span>\${s.value}px</span><span class="sp-bar" style="width:\${(s.value / widest) * 100}%"></span></li>\`).join('');
    document.getElementById('sp-radii').innerHTML = scale.radius.map((r) => \`<figure><div style="border-radius:\${Math.min(r.value, 20)}px"></div><figcaption>\${r.name}</figcaption></figure>\`).join('');
    document.getElementById('sp-code').textContent = format === 'css' ? toCss(scale) : format === 'utilities' ? toUtilities(scale) : toTokens(scale);
  }
  form.addEventListener('input', render);
  document.querySelector('.sp-tabs').addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'sp-copy') {
      const status = document.getElementById('sp-status');
      try {
        await navigator.clipboard.writeText(document.getElementById('sp-code').textContent);
        status.textContent = 'Copied';
      } catch {
        status.textContent = 'Copying is blocked here; select the code instead.';
      }
      return;
    }
    format = btn.dataset.format;
    for (const tab of document.querySelectorAll('.sp-tabs [role="tab"]')) tab.setAttribute('aria-selected', String(tab === btn));
    render();
  });
  render();
})();`,
      "README.md": `# Spacing & Sizing System

Turns one base unit into a spacing scale (3xs to 4xl), control and icon sizes, and corner radii. It outputs CSS custom properties, utility classes or W3C design tokens.

\`\`\`js
const scale = PrizmSpacing.generate({ base: 4, method: 'linear', radius: 6 });
PrizmSpacing.toCss(scale);
// :root {
//   --space-3xs: 0.125rem; /* 2px */
//   --space-md: 1rem; /* 16px */
//   --size-control: 2.5rem;
//   --radius-md: 0.375rem;
PrizmSpacing.toUtilities(scale); // .p-md { padding: var(--space-md); } .gap-lg { ... }
PrizmSpacing.toTokens(scale);    // DTCG JSON with dimension tokens
\`\`\`

## Methods
- \`linear\`: multiples of the base (0.5, 1, 2, 3, 4, 6, 8, 12, 16 and 24 units). This suits interfaces on a 4px or 8px grid.
- \`geometric\`: each step is the previous one times \`ratio\`, anchored so \`md\` is 4 base units. This suits editorial layouts.

Values are written in \`rem\`, so spacing follows the reader's font size. Control sizes snap to the base grid and never go below 24px.`,
    },
  },
  {
    id: "notification-toast-system",
    title: "Notification & Toast System",
    label: "Toast Notifications - Prizm",
    category: 'component',
    description: "Accessible notification component supporting success, warning, error, and informational messages with stacking, animations, and dismissal.",
    tagline: "Stacked, announced toasts that pause while people read them.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["toast", "notifications", "aria-live", "a11y"],
    previewColors: ["#1E7A4D", "#1D5FB8", "#B4232F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Notification & Toast System</title>
</head>
<body>
<!-- Demo: buttons that raise each kind of notification -->
<main class="pz-demo">
  <h1>Notifications and toasts</h1>
  <p>Messages stack in a corner, pause while you read them, and are announced to screen readers.</p>
  <div class="tn-buttons">
    <button type="button" class="pz-btn" data-type="success">Saved</button>
    <button type="button" class="pz-btn" data-type="info">New version</button>
    <button type="button" class="pz-btn" data-type="warning">Storage almost full</button>
    <button type="button" class="pz-btn" data-type="error">Upload failed</button>
    <button type="button" class="pz-btn" id="tn-clear">Clear all</button>
  </div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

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
      "app.js": `// Notification & Toast System - Prizm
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

  // Demo wiring
  const samples = {
    success: { title: 'Palette saved', message: 'Ocean Dusk is in your library.' },
    info: { title: 'New version available', message: 'Reload to get the latest features.', action: { label: 'Reload', onClick: () => {} } },
    warning: { title: 'Storage almost full', message: '9 of 10 palettes used.' },
    error: { title: 'Upload failed', message: 'The file is larger than 5 MB.' },
  };
  document.querySelector('.tn-buttons')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.id === 'tn-clear') clear();
    else show({ type: btn.dataset.type, ...samples[btn.dataset.type] });
  });
})();`,
      "README.md": `# Notification & Toast System

Toast messages for success, information, warnings and errors. They stack, animate in and out, and can be dismissed. Each one is announced to screen readers, and its countdown pauses while it is hovered or focused, so people have time to read it.

\`\`\`html
<script src="app.js"></script>
<script>
  PrizmToast.success('Palette saved', 'Ocean Dusk is in your library.');
  PrizmToast.error('Upload failed', 'The file is larger than 5 MB.'); // stays until dismissed
  const id = PrizmToast.show({
    type: 'info',
    title: 'New version available',
    action: { label: 'Reload', onClick: () => location.reload() },
    duration: 8000,
  });
  PrizmToast.dismiss(id);
  PrizmToast.configure({ position: 'bottom-center', max: 3 });
</script>
\`\`\`

## Behaviour
- Positions: \`top-right\` (default), \`top-left\`, \`top-center\`, \`bottom-right\`, \`bottom-left\` and \`bottom-center\`.
- Errors stay on screen until they are dismissed, because people need to act on them. Other types close after 5 seconds.
- When there are more than \`max\` toasts (4 by default), the oldest one closes.
- Errors and warnings use an \`alert\` live region. Success and information use a polite \`status\` region.
- Escape closes the newest toast while focus is in the stack.
- With reduced motion turned on, toasts appear and leave without sliding.

Copy the \`.tn\` rules from \`styles.css\`. They use the \`--pz-*\` color tokens at the top of the file.`,
    },
  },
  {
    id: "advanced-data-table",
    title: "Advanced Data Table",
    label: "Data Table - Prizm",
    category: 'component',
    description: "Interactive data table with sorting, filtering, pagination, column visibility, row selection, and responsive layouts.",
    tagline: "Sorting, filtering, paging, column toggles and row selection.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["table", "sorting", "pagination", "selection"],
    previewColors: ["#6E56B8", "#ECECF2", "#2A9D8F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Advanced Data Table</title>
</head>
<body>
<!-- Demo: a table of colors with every feature turned on -->
<main class="pz-demo">
  <h1>Data table</h1>
  <p>Sort, filter, page, hide columns and select rows. On narrow screens rows become cards.</p>
  <div id="table"></div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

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
}`,
      "app.js": `// Advanced Data Table - Prizm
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

  // Demo wiring
  const demo = document.getElementById('table');
  if (!demo) return;
  const names = ['Orchid', 'Coral', 'Mint', 'Sky', 'Slate', 'Saffron', 'Rose', 'Teal', 'Indigo', 'Sand', 'Moss', 'Plum', 'Ember', 'Fog', 'Lagoon', 'Clay', 'Lilac', 'Pine', 'Peach', 'Storm', 'Honey', 'Berry', 'Sea', 'Ash'];
  const hexes = ['#8b75c9', '#e89378', '#65bfa5', '#5b9bf8', '#31394d', '#f2b134', '#d96c8a', '#2a9d8f', '#4b4fbf', '#d8c3a5', '#6b8e4e', '#7b3f72', '#d9542b', '#b8bec7', '#1f8aa8', '#a86b4c', '#b9a3e3', '#2f5d50', '#f4b393', '#4a5568', '#e3a72f', '#9c2d55', '#3fa7a0', '#8a8f98'];
  const data = names.map((name, i) => ({ id: i + 1, name, hex: hexes[i], uses: (i * 37) % 120 + 3, updated: \`2026-\${String((i % 12) + 1).padStart(2, '0')}-\${String((i * 7) % 28 + 1).padStart(2, '0')}\` }));
  create(demo, {
    selectable: true,
    pageSize: 10,
    rows: data,
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'hex', label: 'Color', render: (v) => \`<span style="display:inline-flex;gap:8px;align-items:center"><span style="width:14px;height:14px;border-radius:3px;background:\${v}"></span><code>\${v}</code></span>\` },
      { key: 'uses', label: 'Uses', type: 'number' },
      { key: 'updated', label: 'Updated' },
      { key: 'id', label: 'ID', type: 'number', hidden: true },
    ],
  });
})();`,
      "README.md": `# Advanced Data Table

A dependency-free table with sorting, a filter box, pagination, column visibility, row selection and a card layout on narrow screens.

\`\`\`js
const table = PrizmDataTable.create(document.getElementById('orders'), {
  rows: orders,
  rowId: (r) => r.id,
  selectable: true,
  pageSize: 10,
  pageSizes: [10, 25, 50],
  columns: [
    { key: 'customer', label: 'Customer' },
    { key: 'total', label: 'Total', type: 'number', render: (v) => \`$\${v.toFixed(2)}\` },
    { key: 'status', label: 'Status', sortable: false },
    { key: 'internalId', label: 'Internal ID', hidden: true },
  ],
  onSelectionChange: (rows) => console.log(rows.length, 'selected'),
});
table.setRows(newOrders);
table.sort('total', 'desc');
\`\`\`

## Details
- Clicking a header sorts ascending, then descending, then clears the sort. Headers carry \`aria-sort\`. Text sorts naturally, so "Item 2" comes before "Item 10".
- The filter matches any visible column and ignores case.
- The select-all box covers the current page and shows a mixed state when only some rows are picked. Selection is kept across pages.
- At least one column always stays visible.
- \`render(value, row)\` returns HTML, so escape any user text you put in it. Plain values are escaped for you.
- For server-side data, call \`PrizmDataTable.query(rows, state, columns)\` there with the same state, or replace \`rows\` with \`setRows\` per page.`,
    },
  },
  {
    id: "modal-dialog-system",
    title: "Modal & Dialog System",
    label: "Dialog System - Prizm",
    category: 'component',
    description: "Customizable modal components with keyboard navigation, focus management, backdrop controls, animations, and nested dialogs.",
    tagline: "Native dialog modals with promises, forms and stacking.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["modal", "dialog", "focus", "a11y"],
    previewColors: ["#1B1B22", "#6E56B8", "#B4232F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Modal & Dialog System</title>
</head>
<body>
<!-- Demo: plain, question, form and nested dialogs -->
<main class="pz-demo">
  <h1>Modals and dialogs</h1>
  <p>Built on the native dialog element: focus stays inside, Escape closes, and focus returns to where it was.</p>
  <div class="md-buttons">
    <button type="button" class="pz-btn" id="md-info">Show details</button>
    <button type="button" class="pz-btn" id="md-ask">Delete palette</button>
    <button type="button" class="pz-btn" id="md-form">Rename</button>
    <button type="button" class="pz-btn" id="md-nested">Nested dialogs</button>
  </div>
  <p id="md-result" aria-live="polite"></p>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Dialog frame, backdrop and sizes */
.md-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.md {
  width: min(32rem, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  padding: 0;
  border: 1px solid var(--pz-border);
  border-radius: 12px;
  background: var(--pz-surface);
  color: var(--pz-text);
  box-shadow: var(--pz-shadow);
}
.md[data-size="sm"] { width: min(24rem, calc(100vw - 32px)); }
.md[data-size="lg"] { width: min(48rem, calc(100vw - 32px)); }
.md::backdrop { background: rgb(10 10 16 / 0.55); }
.md[open] { animation: md-in 200ms var(--pz-ease); }
.md[open]::backdrop { animation: md-fade 200ms ease-out; }
.md[data-closing] { animation: md-out 150ms ease-in forwards; }
.md[data-closing]::backdrop { animation: md-fade 150ms ease-in reverse forwards; }
.md-inner { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; max-height: inherit; }
.md-head { display: flex; align-items: start; gap: 12px; padding: 18px 20px 8px; }
.md-head h2 { margin: 0; font-size: 1.125rem; flex: 1; }
.md-close { border: 0; background: transparent; width: 32px; height: 32px; margin: -4px -6px 0 0; border-radius: 6px; cursor: pointer; color: var(--pz-muted); display: grid; place-items: center; }
.md-close:hover { background: var(--pz-raised); color: var(--pz-text); }
.md-body { padding: 4px 20px 16px; overflow: auto; color: var(--pz-muted); }
.md-body label { display: grid; gap: 6px; color: var(--pz-text); }
.md-body input { padding: 8px 10px; border: 1px solid var(--pz-border); border-radius: 6px; background: var(--pz-bg); }
.md-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 12px 20px 18px; }
@keyframes md-in { from { opacity: 0; transform: translateY(8px) scale(0.97); } }
@keyframes md-out { to { opacity: 0; transform: scale(0.97); } }
@keyframes md-fade { from { opacity: 0; } }`,
      "app.js": `// Modal & Dialog System - Prizm
// PrizmDialog.open(options) shows a dialog and resolves with the chosen action's value (null when dismissed).
// PrizmDialog.ask(question) is a ready-made yes/no dialog; PrizmDialog.closeAll() closes every open one.
(function () {
  const stack = [];
  let seq = 0;
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * options: title, body (text or a Node), actions [{ label, value, variant: 'primary'|'danger', autofocus }],
   * size ('sm'|'md'|'lg'), dismissible (true), closeOnBackdrop (true), onOpen(dialog), beforeClose(value) => false to keep open.
   */
  function open(options = {}) {
    const id = \`md-\${++seq}\`;
    const dialog = document.createElement('dialog');
    dialog.className = 'md';
    dialog.dataset.size = options.size || 'md';
    dialog.setAttribute('aria-labelledby', \`\${id}-title\`);
    const actions = options.actions || [{ label: 'Close', value: true, variant: 'primary' }];
    const dismissible = options.dismissible !== false;
    dialog.innerHTML = \`
      <form method="dialog" class="md-inner">
        <div class="md-head">
          <h2 id="\${id}-title">\${escapeHtml(options.title || 'Dialog')}</h2>
          \${dismissible ? '<button type="button" class="md-close" aria-label="Close dialog"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : ''}
        </div>
        <div class="md-body" id="\${id}-body"></div>
        <div class="md-actions">\${actions
          .map((a, i) => \`<button type="\${a.submit ? 'submit' : 'button'}" class="pz-btn\${a.variant === 'primary' ? ' pz-btn-primary' : a.variant === 'danger' ? ' pz-btn-danger' : ''}" data-index="\${i}">\${escapeHtml(a.label)}</button>\`)
          .join('')}</div>
      </form>\`;
    const body = dialog.querySelector('.md-body');
    if (options.body instanceof Node) body.append(options.body);
    else if (options.body) {
      const p = document.createElement('p');
      p.textContent = options.body;
      body.append(p);
    }
    if (options.body) dialog.setAttribute('aria-describedby', body.id);

    const opener = document.activeElement;
    let settle;
    const result = new Promise((resolve) => (settle = resolve));
    let closing = false;

    // beforeClose can veto, for example to keep a form open while it is invalid
    async function close(value) {
      if (closing) return;
      if (options.beforeClose && (await options.beforeClose(value, dialog)) === false) return;
      closing = true;
      const finish = () => {
        dialog.close();
        dialog.remove();
        stack.splice(stack.indexOf(api), 1);
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
        settle(value);
      };
      if (reduced()) return finish();
      dialog.dataset.closing = '';
      dialog.addEventListener('animationend', finish, { once: true });
      setTimeout(finish, 300);
    }

    dialog.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-index]');
      if (btn) {
        e.preventDefault();
        const action = actions[Number(btn.dataset.index)];
        if (action.submit && !dialog.querySelector('form').reportValidity()) return;
        close(typeof action.value === 'function' ? action.value(dialog) : action.value ?? action.label);
        return;
      }
      if (e.target.closest('.md-close')) return close(null);
      // A click on the backdrop lands on the dialog element itself, outside its box
      if (e.target === dialog && dismissible && options.closeOnBackdrop !== false) {
        const r = dialog.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) close(null);
      }
    });
    // Escape: native "cancel" event; only the top dialog reacts
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (dismissible && stack[stack.length - 1] === api) close(null);
    });
    dialog.querySelector('form').addEventListener('submit', (e) => e.preventDefault());

    document.body.append(dialog);
    dialog.showModal();
    const auto = actions.findIndex((a) => a.autofocus);
    (auto >= 0 ? dialog.querySelector(\`[data-index="\${auto}"]\`) : dialog.querySelector('[autofocus], input, textarea, .md-actions button'))?.focus();
    const api = { dialog, close, result };
    stack.push(api);
    options.onOpen?.(dialog);
    return result;
  }

  function ask(question, { title = 'Are you sure?', yes = 'Continue', no = 'Cancel', danger = false } = {}) {
    return open({
      title,
      body: question,
      size: 'sm',
      actions: [
        { label: no, value: false, autofocus: true },
        { label: yes, value: true, variant: danger ? 'danger' : 'primary' },
      ],
    }).then((v) => v === true);
  }

  window.PrizmDialog = {
    open,
    ask,
    closeAll: () => Promise.all([...stack].reverse().map((d) => d.close(null))),
    get openCount() { return stack.length; },
  };

  // Demo wiring
  const out = document.getElementById('md-result');
  if (!out) return;
  const say = (text) => (out.textContent = text);
  document.getElementById('md-info').addEventListener('click', async () => {
    await open({ title: 'Ocean Dusk', body: 'Five colors, created in March. Shared with two people.' });
    say('Details closed');
  });
  document.getElementById('md-ask').addEventListener('click', async () => {
    const ok = await ask('Ocean Dusk will be removed from your library. This cannot be undone.', { title: 'Delete palette?', yes: 'Delete', danger: true });
    say(ok ? 'Deleted' : 'Kept');
  });
  document.getElementById('md-form').addEventListener('click', async () => {
    const field = document.createElement('label');
    field.innerHTML = 'Palette name <input name="name" required maxlength="40" value="Ocean Dusk">';
    const name = await open({
      title: 'Rename palette',
      body: field,
      actions: [
        { label: 'Cancel', value: null },
        { label: 'Save', variant: 'primary', submit: true, value: (d) => d.querySelector('input').value.trim() },
      ],
    });
    say(name ? \`Renamed to \${name}\` : 'Rename cancelled');
  });
  document.getElementById('md-nested').addEventListener('click', () => {
    const inner = document.createElement('div');
    inner.innerHTML = '<p>This dialog can open another one on top.</p><button type="button" class="pz-btn">Open the second dialog</button>';
    inner.querySelector('button').addEventListener('click', () => open({ title: 'Second dialog', body: 'Escape closes only this one.', size: 'sm' }));
    open({ title: 'First dialog', body: inner });
  });
})();`,
      "README.md": `# Modal & Dialog System

Modals built on the native \`<dialog>\` element, so the browser provides the focus trap, the top layer and inert page content. On top of that this adds animation, focus return, backdrop control, actions that resolve a promise, form dialogs and stacked dialogs.

\`\`\`js
const choice = await PrizmDialog.open({
  title: 'Export palette',
  body: 'Choose a format.',
  actions: [
    { label: 'Cancel', value: null },
    { label: 'CSS', value: 'css' },
    { label: 'JSON', value: 'json', variant: 'primary', autofocus: true },
  ],
});

if (await PrizmDialog.ask('Remove this color?', { yes: 'Remove', danger: true })) removeColor();
\`\`\`

## Options
- \`title\`; \`body\` as text or a DOM node, for example a form.
- \`actions\`: each has a \`label\` and a \`value\`. The value can be a function \`(dialog) => value\`. Add \`variant: 'primary' | 'danger'\`, \`autofocus\`, and \`submit: true\` to run the form's own validation first.
- \`size\`: \`sm\`, \`md\` or \`lg\`.
- \`dismissible: false\` hides the close button and ignores Escape and backdrop clicks. Use it only when a choice is required.
- \`closeOnBackdrop: false\` keeps Escape and the close button working but ignores backdrop clicks.
- \`beforeClose(value, dialog)\`: return \`false\` to keep the dialog open.

## Behaviour
- Focus moves to the first field, or to the first action button, when the dialog opens. It returns to the element that opened the dialog when it closes.
- In stacked dialogs, Escape closes only the top one.
- The dialog is labelled by its title and described by its body.
- With reduced motion turned on, it opens and closes without animation.`,
    },
  },
  {
    id: "dropdown-command-menu",
    title: "Dropdown & Command Menu",
    label: "Command Menu - Prizm",
    category: 'component',
    description: "Keyboard-accessible dropdown menus and command interfaces with search, nested options, shortcuts, and customizable actions.",
    tagline: "Menu buttons with submenus and a fuzzy-search command palette.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["menu", "command-palette", "keyboard", "a11y"],
    previewColors: ["#6E56B8", "#1B1B22", "#ECECF2"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dropdown & Command Menu</title>
</head>
<body>
<!-- Demo: a menu button with a submenu, and a command palette on Ctrl+K -->
<main class="pz-demo">
  <h1>Dropdown and command menu</h1>
  <p>Arrow keys move, Enter picks, Escape closes. Press Ctrl+K (or Cmd+K) for the command palette.</p>
  <div class="cm-row">
    <button type="button" class="pz-btn" id="cm-menu">Palette actions</button>
    <button type="button" class="pz-btn" id="cm-open">Open command palette <kbd>Ctrl K</kbd></button>
  </div>
  <p id="cm-result" aria-live="polite"></p>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Menus share one surface style */
.cm-row { display: flex; flex-wrap: wrap; gap: 8px; }
kbd { font: 0.75rem var(--pz-mono); padding: 1px 5px; border: 1px solid var(--pz-border); border-radius: 4px; background: var(--pz-raised); color: var(--pz-muted); }
.cm-menu {
  position: fixed;
  z-index: 1000;
  min-width: 13rem;
  max-width: calc(100vw - 16px);
  padding: 4px;
  margin: 0;
  list-style: none;
  background: var(--pz-surface);
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: cm-in 120ms var(--pz-ease);
}
.cm-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 7px 10px;
  border-radius: 5px;
  cursor: pointer;
  outline: none;
}
.cm-item:focus, .cm-item[aria-selected="true"] { background: var(--pz-raised); }
.cm-item[aria-disabled="true"] { opacity: 0.5; cursor: default; }
.cm-item[data-tone="danger"] { color: var(--pz-danger); }
.cm-item .cm-label { flex: 1; }
.cm-item kbd { margin-left: auto; }
.cm-sep { height: 1px; margin: 4px 6px; background: var(--pz-border); }
/* Command palette dialog */
.cm-palette {
  width: min(36rem, calc(100vw - 24px));
  margin-top: 12vh;
  padding: 0;
  border: 1px solid var(--pz-border);
  border-radius: 12px;
  background: var(--pz-surface);
  color: var(--pz-text);
  box-shadow: var(--pz-shadow);
}
.cm-palette::backdrop { background: rgb(10 10 16 / 0.45); }
.cm-palette input { width: 100%; padding: 14px 16px; border: 0; border-bottom: 1px solid var(--pz-border); background: transparent; font-size: 1.0625rem; }
.cm-palette input:focus-visible { outline: none; }
.cm-results { list-style: none; margin: 0; padding: 6px; max-height: 50vh; overflow: auto; }
.cm-group { padding: 8px 10px 4px; font-size: 0.75rem; color: var(--pz-muted); }
.cm-empty { padding: 24px; text-align: center; color: var(--pz-muted); }
.cm-results mark { background: none; color: var(--pz-accent); font-weight: 600; }
@keyframes cm-in { from { opacity: 0; transform: translateY(-4px); } }`,
      "app.js": `// Dropdown & Command Menu - Prizm
// PrizmMenu.attach(button, items) turns a button into an accessible menu button (with submenus).
// PrizmCommand.create({ commands, hotkey }) adds a searchable command palette and registers shortcuts.
(function () {
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // "Mod" means Cmd on Apple devices and Ctrl elsewhere
  const showKeys = (combo) => combo.split('+').map((k) => (k === 'Mod' ? (isMac ? '⌘' : 'Ctrl') : k)).join(isMac ? '' : ' ');
  function matchesCombo(e, combo) {
    const parts = combo.toLowerCase().split('+');
    const key = parts.pop();
    const mod = parts.includes('mod');
    // e.code covers Alt combinations, where e.key is a special character on some layouts
    const keyOk = e.key.toLowerCase() === key || (e.code || '').toLowerCase() === \`key\${key}\`;
    return keyOk &&
      e.ctrlKey === (parts.includes('ctrl') || (mod && !isMac)) &&
      e.metaKey === (parts.includes('meta') || (mod && isMac)) &&
      e.shiftKey === parts.includes('shift') && e.altKey === parts.includes('alt');
  }

  function place(menu, rect, side) {
    const w = menu.offsetWidth;
    const h = menu.offsetHeight;
    let x = side === 'right' ? rect.right - 4 : rect.left;
    let y = side === 'right' ? rect.top - 4 : rect.bottom + 4;
    if (x + w > innerWidth - 8) x = side === 'right' ? rect.left - w + 4 : innerWidth - w - 8;
    if (y + h > innerHeight - 8) y = side === 'right' ? innerHeight - h - 8 : rect.top - h - 4;
    menu.style.left = \`\${Math.max(8, x)}px\`;
    menu.style.top = \`\${Math.max(8, y)}px\`;
  }

  /**
   * items: [{ label, onSelect, shortcut, disabled, tone: 'danger', items: [...] }] or { separator: true }.
   * Returns { open, close, destroy }.
   */
  function attach(button, items, options = {}) {
    const id = \`cm\${Math.random().toString(36).slice(2, 8)}\`;
    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');
    const openMenus = [];
    let typed = '';
    let typedAt = 0;

    function build(list, parentItem) {
      const menu = document.createElement('ul');
      menu.className = 'cm-menu';
      menu.setAttribute('role', 'menu');
      menu.id = \`\${id}-\${openMenus.length}\`;
      menu.setAttribute('aria-label', parentItem ? parentItem.label : button.textContent.trim());
      list.forEach((item, i) => {
        const li = document.createElement('li');
        if (item.separator) {
          li.className = 'cm-sep';
          li.setAttribute('role', 'separator');
        } else {
          li.className = 'cm-item';
          li.setAttribute('role', 'menuitem');
          li.tabIndex = -1;
          li.dataset.index = String(i);
          if (item.disabled) li.setAttribute('aria-disabled', 'true');
          if (item.tone) li.dataset.tone = item.tone;
          if (item.items) li.setAttribute('aria-haspopup', 'menu');
          li.innerHTML = \`<span class="cm-label">\${escapeHtml(item.label)}</span>\${item.shortcut ? \`<kbd>\${escapeHtml(showKeys(item.shortcut))}</kbd>\` : ''}\${item.items ? '<span aria-hidden="true">›</span>' : ''}\`;
        }
        menu.append(li);
      });
      menu.addEventListener('keydown', (e) => onKey(e, menu, list));
      menu.addEventListener('click', (e) => {
        const li = e.target.closest('.cm-item');
        if (li) activate(menu, list, li);
      });
      menu.addEventListener('pointermove', (e) => {
        const li = e.target.closest('.cm-item');
        if (li && document.activeElement !== li) li.focus();
      });
      return menu;
    }

    const itemsOf = (menu) => [...menu.querySelectorAll(':scope > .cm-item:not([aria-disabled="true"])')];
    function focusItem(menu, which) {
      const all = itemsOf(menu);
      if (!all.length) return;
      const at = all.indexOf(document.activeElement);
      const next = which === 'first' ? 0 : which === 'last' ? all.length - 1 : which === 'next' ? (at + 1) % all.length : (at - 1 + all.length) % all.length;
      all[next].focus();
    }

    function openSub(menu, list, li) {
      const item = list[Number(li.dataset.index)];
      closeFrom(openMenus.indexOf(menu) + 1);
      const sub = build(item.items, item);
      document.body.append(sub);
      openMenus.push(sub);
      li.setAttribute('aria-expanded', 'true');
      place(sub, li.getBoundingClientRect(), 'right');
      focusItem(sub, 'first');
    }

    function activate(menu, list, li) {
      const item = list[Number(li.dataset.index)];
      if (!item || item.disabled) return;
      if (item.items) return openSub(menu, list, li);
      close();
      item.onSelect?.(item);
      options.onSelect?.(item);
    }

    function onKey(e, menu, list) {
      const level = openMenus.indexOf(menu);
      const li = document.activeElement.closest?.('.cm-item');
      const map = {
        ArrowDown: () => focusItem(menu, 'next'),
        ArrowUp: () => focusItem(menu, 'prev'),
        Home: () => focusItem(menu, 'first'),
        End: () => focusItem(menu, 'last'),
        Enter: () => li && activate(menu, list, li),
        ' ': () => li && activate(menu, list, li),
        ArrowRight: () => li?.hasAttribute('aria-haspopup') && openSub(menu, list, li),
        ArrowLeft: () => level > 0 && closeFrom(level, true),
        Escape: () => (level > 0 ? closeFrom(level, true) : close(true)),
        Tab: () => close(),
      };
      if (map[e.key]) {
        if (e.key !== 'Tab') e.preventDefault();
        map[e.key]();
        return;
      }
      // Typeahead: typing letters jumps to the next matching item
      if (e.key.length === 1 && /\\S/.test(e.key)) {
        typed = Date.now() - typedAt > 600 ? e.key.toLowerCase() : typed + e.key.toLowerCase();
        typedAt = Date.now();
        const all = itemsOf(menu);
        const from = all.indexOf(document.activeElement);
        const hit = [...all.slice(from + 1), ...all.slice(0, from + 1)].find((x) => x.textContent.trim().toLowerCase().startsWith(typed));
        hit?.focus();
      }
    }

    function closeFrom(level, refocus) {
      const removed = openMenus.splice(level);
      removed.forEach((m) => m.remove());
      if (level > 0) {
        const trigger = openMenus[level - 1]?.querySelector('[aria-expanded="true"]');
        trigger?.removeAttribute('aria-expanded');
        if (refocus) trigger?.focus();
      }
    }

    function open(focus = 'first') {
      if (openMenus.length) return;
      const menu = build(items);
      button.setAttribute('aria-controls', menu.id);
      document.body.append(menu);
      openMenus.push(menu);
      button.setAttribute('aria-expanded', 'true');
      place(menu, button.getBoundingClientRect(), 'below');
      focusItem(menu, focus);
      setTimeout(() => document.addEventListener('pointerdown', outside));
    }
    function close(refocus) {
      if (!openMenus.length) return;
      closeFrom(0);
      button.setAttribute('aria-expanded', 'false');
      button.removeAttribute('aria-controls');
      document.removeEventListener('pointerdown', outside);
      if (refocus !== false) button.focus();
    }
    const outside = (e) => {
      if (!openMenus.some((m) => m.contains(e.target)) && !button.contains(e.target)) close(false);
    };
    const onClick = () => (openMenus.length ? close() : open());
    const onButtonKey = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        open(e.key === 'ArrowDown' ? 'first' : 'last');
      }
    };
    button.addEventListener('click', onClick);
    button.addEventListener('keydown', onButtonKey);
    return {
      open,
      close,
      get isOpen() { return openMenus.length > 0; },
      destroy() {
        close(false);
        button.removeEventListener('click', onClick);
        button.removeEventListener('keydown', onButtonKey);
      },
    };
  }

  /**
   * Fuzzy match: every query letter must appear in order. Returns a score (higher is better) and the
   * matched positions, or null. Matches at word starts and in a row score more.
   */
  function score(query, text) {
    const q = query.toLowerCase().replace(/\\s+/g, '');
    const t = text.toLowerCase();
    if (!q) return { score: 0, positions: [] };
    const positions = [];
    let total = 0;
    let from = 0;
    for (const ch of q) {
      const at = t.indexOf(ch, from);
      if (at < 0) return null;
      const wordStart = at === 0 || /[\\s\\-_/.]/.test(t[at - 1]);
      total += 1 + (wordStart ? 3 : 0) + (positions.length && at === positions[positions.length - 1] + 1 ? 2 : 0);
      positions.push(at);
      from = at + 1;
    }
    return { score: total - positions[0] * 0.1 - t.length * 0.01, positions };
  }
  const highlight = (text, positions) => [...text].map((c, i) => (positions.includes(i) ? \`<mark>\${escapeHtml(c)}</mark>\` : escapeHtml(c))).join('');

  /** commands: [{ id, label, group, keywords, shortcut, run }]. hotkey: combo that toggles the palette (Mod+K). */
  function createPalette({ commands, hotkey = 'Mod+K', placeholder = 'Type a command' }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'cm-palette';
    dialog.setAttribute('aria-label', 'Command palette');
    dialog.innerHTML = \`<input type="text" role="combobox" aria-expanded="true" aria-controls="cm-results" aria-autocomplete="list" placeholder="\${escapeHtml(placeholder)}" autocomplete="off" spellcheck="false"><ul class="cm-results" id="cm-results" role="listbox" aria-label="Commands"></ul>\`;
    document.body.append(dialog);
    const input = dialog.querySelector('input');
    const list = dialog.querySelector('ul');
    let shown = [];
    let active = 0;

    function search(q) {
      return commands
        .map((c) => {
          const label = score(q, c.label);
          const extra = c.keywords ? score(q, c.keywords.join(' ')) : null;
          const best = label || (extra && { score: extra.score - 2, positions: [] });
          return best ? { c, ...best } : null;
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);
    }

    function render() {
      const q = input.value;
      shown = search(q);
      active = Math.min(active, Math.max(0, shown.length - 1));
      if (!shown.length) {
        list.innerHTML = \`<li class="cm-empty" role="presentation">No commands match "\${escapeHtml(q)}"</li>\`;
        input.removeAttribute('aria-activedescendant');
        return;
      }
      let group = null;
      // Grouped only when there is no query; a search is ranked by score instead
      list.innerHTML = shown
        .map((r, i) => {
          const head = !q && r.c.group && r.c.group !== group ? \`<li class="cm-group" role="presentation">\${escapeHtml((group = r.c.group))}</li>\` : '';
          return \`\${head}<li class="cm-item" role="option" id="cm-opt-\${i}" data-i="\${i}" aria-selected="\${i === active}"><span class="cm-label">\${highlight(r.c.label, r.positions)}</span>\${r.c.shortcut ? \`<kbd>\${escapeHtml(showKeys(r.c.shortcut))}</kbd>\` : ''}</li>\`;
        })
        .join('');
      input.setAttribute('aria-activedescendant', \`cm-opt-\${active}\`);
      list.querySelector(\`#cm-opt-\${active}\`)?.scrollIntoView({ block: 'nearest' });
    }

    function run(i) {
      const hit = shown[i];
      if (!hit) return;
      dialog.close();
      hit.c.run?.(hit.c);
    }
    input.addEventListener('input', () => {
      active = 0;
      render();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length);
        render();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        run(active);
      }
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('[data-i]');
      if (li) run(Number(li.dataset.i));
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    let opener = null;
    dialog.addEventListener('close', () => opener?.focus?.());

    function open() {
      if (dialog.open) return;
      opener = document.activeElement;
      input.value = '';
      active = 0;
      render();
      dialog.showModal();
      input.focus();
    }
    // Global keys: the hotkey toggles the palette; command shortcuts run when it is closed and focus is not in a text field
    const onKey = (e) => {
      if (matchesCombo(e, hotkey)) {
        e.preventDefault();
        dialog.open ? dialog.close() : open();
        return;
      }
      if (dialog.open || e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      const hit = commands.find((c) => c.shortcut && matchesCombo(e, c.shortcut));
      if (hit) {
        e.preventDefault();
        hit.run?.(hit);
      }
    };
    document.addEventListener('keydown', onKey);
    return {
      open,
      close: () => dialog.close(),
      search,
      get isOpen() { return dialog.open; },
      destroy() {
        document.removeEventListener('keydown', onKey);
        dialog.remove();
      },
    };
  }

  window.PrizmMenu = { attach };
  window.PrizmCommand = { create: createPalette, score, matchesCombo };

  // Demo wiring
  const out = document.getElementById('cm-result');
  if (!out) return;
  const say = (text) => () => (out.textContent = text);
  attach(document.getElementById('cm-menu'), [
    { label: 'Duplicate', shortcut: 'Mod+D', onSelect: say('Duplicated') },
    { label: 'Rename', onSelect: say('Rename chosen') },
    { label: 'Export as', items: [
      { label: 'CSS variables', onSelect: say('Exported CSS') },
      { label: 'Design tokens JSON', onSelect: say('Exported JSON') },
      { label: 'SVG swatches', onSelect: say('Exported SVG') },
    ] },
    { label: 'Share (Pro)', disabled: true },
    { separator: true },
    { label: 'Delete', tone: 'danger', onSelect: say('Delete chosen') },
  ]);
  const palette = createPalette({
    commands: [
      { id: 'new', label: 'New palette', group: 'Palettes', shortcut: 'Alt+N', run: say('New palette') },
      { id: 'dup', label: 'Duplicate palette', group: 'Palettes', shortcut: 'Mod+D', run: say('Duplicated') },
      { id: 'exp', label: 'Export as CSS', group: 'Export', keywords: ['download', 'variables'], run: say('Exported CSS') },
      { id: 'json', label: 'Export as design tokens', group: 'Export', keywords: ['json', 'dtcg'], run: say('Exported JSON') },
      { id: 'theme', label: 'Toggle dark mode', group: 'View', keywords: ['theme', 'light'], run: say('Theme toggled') },
      { id: 'help', label: 'Keyboard shortcuts', group: 'Help', run: say('Shortcuts shown') },
    ],
  });
  document.getElementById('cm-open').addEventListener('click', palette.open);
})();`,
      "README.md": `# Dropdown & Command Menu

Two keyboard-first menus with no dependencies.

## Menu button
\`\`\`js
PrizmMenu.attach(document.querySelector('#actions'), [
  { label: 'Duplicate', shortcut: 'Mod+D', onSelect: duplicate },
  { label: 'Export as', items: [
    { label: 'CSS', onSelect: () => exportAs('css') },
    { label: 'JSON', onSelect: () => exportAs('json') },
  ] },
  { label: 'Share', disabled: true },
  { separator: true },
  { label: 'Delete', tone: 'danger', onSelect: remove },
]);
\`\`\`
It follows the WAI-ARIA menu button pattern:
- Down or Up on the button opens the menu at the first or last item.
- The arrow keys, Home and End move through items. Right opens a submenu and Left closes it.
- Typing letters jumps to the matching item.
- Escape closes one level and returns focus.
- Menus flip to stay inside the window.

## Command palette
\`\`\`js
const palette = PrizmCommand.create({
  hotkey: 'Mod+K',
  commands: [
    { id: 'new', label: 'New palette', group: 'Palettes', shortcut: 'Alt+N', run: createPalette },
    { id: 'theme', label: 'Toggle dark mode', keywords: ['theme', 'light'], run: toggleTheme },
  ],
});
\`\`\`
- Search is fuzzy: "expc" finds "Export as CSS". Matches at the start of a word rank higher, and keywords are searched too.
- Commands can declare shortcuts, which run them anywhere on the page except while typing in a field.
- \`Mod\` means Cmd on Apple devices and Ctrl elsewhere.
- The palette is a modal dialog with a combobox and listbox, so screen readers announce the active result.

A menu item's \`shortcut\` is only a label. Register the key itself with the command palette or your own handler.`,
    },
  },
  {
    id: "skeleton-loading-components",
    title: "Skeleton & Loading Components",
    label: "Loading States - Prizm",
    category: 'component',
    description: "Collection of loading indicators, skeleton screens, progress bars, and animated placeholders for different interface elements.",
    tagline: "Skeletons, spinners and progress bars that respect reduced motion.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["skeleton", "loading", "progress", "css"],
    previewColors: ["#ECECF2", "#6E56B8", "#D6D6DF"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Skeleton & Loading Components</title>
</head>
<body>
<!-- Demo: skeleton templates that swap for content, plus spinners and progress bars -->
<main class="pz-demo">
  <h1>Skeletons and loading states</h1>
  <p>Placeholders that match the shape of what is coming, and progress you can read.</p>
  <div class="ld-row">
    <button type="button" class="pz-btn" id="ld-reload">Load again</button>
    <button type="button" class="pz-btn" id="ld-upload">Start progress</button>
  </div>
  <section class="ld-grid" id="ld-cards" aria-label="Palettes"></section>
  <div class="ld-row">
    <span class="pz-spinner" role="status"><span class="pz-visually-hidden">Loading</span></span>
    <span class="pz-dots" role="status"><span></span><span></span><span></span><span class="pz-visually-hidden">Loading</span></span>
    <div class="pz-progress" id="ld-progress" role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>
    <div class="pz-progress" data-indeterminate role="progressbar" aria-label="Syncing"><span></span></div>
  </div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Skeleton blocks: a soft base with a light sweep moving across */
.pz-skeleton {
  position: relative;
  overflow: hidden;
  background: var(--pz-raised);
  border-radius: 4px;
  color: transparent;
}
.pz-skeleton::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--pz-surface) 70%, transparent), transparent);
  transform: translateX(-100%);
  animation: pz-sweep 1.4s ease-in-out infinite;
}
.pz-skeleton-text { height: 0.9em; margin: 0.35em 0; }
.pz-skeleton-text:last-child { width: 60%; }
.pz-skeleton-title { height: 1.3em; width: 55%; margin-bottom: 0.6em; }
.pz-skeleton-circle { border-radius: 50%; aspect-ratio: 1; }
.pz-skeleton-rect { border-radius: 6px; }
[aria-busy="true"] { cursor: progress; }

/* Spinner: one rotating arc */
.pz-spinner {
  display: inline-block;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 3px solid var(--pz-raised);
  border-top-color: var(--pz-accent);
  animation: pz-spin 0.8s linear infinite;
}
/* Three dots that rise in turn */
.pz-dots { display: inline-flex; gap: 4px; align-items: center; }
.pz-dots > span:not(.pz-visually-hidden) { width: 8px; height: 8px; border-radius: 50%; background: var(--pz-accent); animation: pz-bounce 1s ease-in-out infinite; }
.pz-dots > span:nth-child(2) { animation-delay: 0.15s; }
.pz-dots > span:nth-child(3) { animation-delay: 0.3s; }

/* Progress bar: the fill scales, so it never triggers layout */
.pz-progress {
  position: relative;
  overflow: hidden;
  width: 12rem;
  height: 8px;
  border-radius: 4px;
  background: var(--pz-raised);
}
.pz-progress > span {
  position: absolute;
  inset: 0;
  background: var(--pz-accent);
  transform-origin: left;
  transform: scaleX(var(--pz-value, 0));
  transition: transform 200ms var(--pz-ease);
}
.pz-progress[data-indeterminate] > span { transform: translateX(-100%) scaleX(0.4); animation: pz-indeterminate 1.3s ease-in-out infinite; }
@keyframes pz-sweep { to { transform: translateX(100%); } }
@keyframes pz-spin { to { transform: rotate(1turn); } }
@keyframes pz-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: 0.5; } 40% { transform: translateY(-5px); opacity: 1; } }
@keyframes pz-indeterminate { to { transform: translateX(250%) scaleX(0.4); } }
/* Reduced motion: no sweep or bounce; a slow fade shows the page is still working */
@media (prefers-reduced-motion: reduce) {
  .pz-skeleton::after { display: none; }
  .pz-skeleton { animation: pz-fade 2s ease-in-out infinite alternate !important; animation-duration: 2s !important; animation-iteration-count: infinite !important; }
  .pz-spinner, .pz-dots > span { animation-duration: 2s !important; animation-iteration-count: infinite !important; }
}
@keyframes pz-fade { to { opacity: 0.55; } }

/* Demo layout */
.ld-row { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; margin: 16px 0; }
.ld-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); gap: 16px; }
.ld-card { display: grid; gap: 10px; padding: 14px; background: var(--pz-surface); border: 1px solid var(--pz-border); border-radius: var(--pz-radius); }
.ld-card .pz-skeleton-rect, .ld-swatches { height: 64px; }
.ld-swatches { display: flex; border-radius: 6px; overflow: hidden; }
.ld-swatches span { flex: 1; }
.ld-meta { display: flex; gap: 10px; align-items: center; }
.ld-meta p { margin: 0; }
.ld-meta small { color: var(--pz-muted); }
.ld-avatar { width: 32px; height: 32px; border-radius: 20%; background: var(--pz-accent); flex: none; }
.ld-avatar.pz-skeleton { background: var(--pz-raised); }`,
      "app.js": `// Skeleton & Loading Components - Prizm
// PrizmLoading.template(kind, count) returns skeleton HTML; PrizmLoading.whileLoading(container, kind, promise)
// shows it until the promise settles; PrizmLoading.progress(el) drives a progress bar.
(function () {
  const line = (cls = 'pz-skeleton-text', style = '') => \`<div class="pz-skeleton \${cls}"\${style ? \` style="\${style}"\` : ''}></div>\`;
  const TEMPLATES = {
    text: () => \`<div>\${line('pz-skeleton-title')}\${line()}\${line()}\${line()}</div>\`,
    card: () => \`<div class="ld-card">\${line('pz-skeleton-rect')}<div class="ld-meta">\${line('pz-skeleton-circle', 'width:32px')}<div style="flex:1">\${line()}\${line()}</div></div></div>\`,
    list: () => \`<div class="ld-meta" style="padding:8px 0">\${line('pz-skeleton-circle', 'width:40px')}<div style="flex:1">\${line('pz-skeleton-text', 'width:40%')}\${line('pz-skeleton-text', 'width:75%')}</div></div>\`,
    profile: () => \`<div style="display:grid;justify-items:center;gap:8px">\${line('pz-skeleton-circle', 'width:72px')}\${line('pz-skeleton-title', 'width:9rem')}\${line('pz-skeleton-text', 'width:12rem')}</div>\`,
    table: () => \`<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px">\${Array.from({ length: 4 }, () => line('pz-skeleton-text', 'height:1.1em')).join('')}</div>\`,
  };

  function template(kind = 'text', count = 1) {
    const make = TEMPLATES[kind];
    if (!make) throw new Error(\`Unknown skeleton "\${kind}". Use \${Object.keys(TEMPLATES).join(', ')}\`);
    return Array.from({ length: count }, make).join('');
  }

  /**
   * Shows skeletons in \`container\` while \`work\` (a promise or a function returning one) runs, then
   * calls render(result) with the result. The container is marked aria-busy, and a short status
   * message tells screen reader users when loading starts and ends.
   */
  async function whileLoading(container, kind, work, { count = 3, render, label = 'Loading', done = 'Loaded' } = {}) {
    const status = document.createElement('p');
    status.className = 'pz-visually-hidden';
    status.setAttribute('role', 'status');
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = template(kind, count);
    container.before(status);
    status.textContent = label;
    try {
      const result = await (typeof work === 'function' ? work() : work);
      container.innerHTML = '';
      render?.(result, container);
      status.textContent = done;
      return result;
    } catch (err) {
      container.innerHTML = '';
      status.textContent = 'Loading failed';
      throw err;
    } finally {
      container.removeAttribute('aria-busy');
      setTimeout(() => status.remove(), 1500);
    }
  }

  /** Controls a .pz-progress bar. set(0..100) for known progress; indeterminate() when the total is unknown. */
  function progress(el) {
    return {
      set(value) {
        const v = Math.max(0, Math.min(100, Number(value) || 0));
        el.removeAttribute('data-indeterminate');
        el.setAttribute('aria-valuenow', String(Math.round(v)));
        el.setAttribute('aria-valuetext', \`\${Math.round(v)}%\`);
        el.style.setProperty('--pz-value', String(v / 100));
        return v;
      },
      indeterminate() {
        el.setAttribute('data-indeterminate', '');
        el.removeAttribute('aria-valuenow');
        el.removeAttribute('aria-valuetext');
      },
      get value() { return Number(el.getAttribute('aria-valuenow') || 0); },
    };
  }

  window.PrizmLoading = { template, whileLoading, progress, TEMPLATES };

  // Demo wiring
  const cards = document.getElementById('ld-cards');
  if (!cards) return;
  const palettes = [
    { name: 'Ocean Dusk', by: 'Ines', colors: ['#1f3b4d', '#2a9d8f', '#8ab6a9', '#e9c46a', '#f4a261'] },
    { name: 'Orchid Field', by: 'Sam', colors: ['#3d2b5a', '#8b75c9', '#c5b8ea', '#f2e8cf', '#e89378'] },
    { name: 'Granite', by: 'Ade', colors: ['#1c1f26', '#31394d', '#5b6478', '#a3abbd', '#eef0f4'] },
  ];
  const load = () => whileLoading(cards, 'card', () => new Promise((r) => setTimeout(() => r(palettes), 1400)), {
    label: 'Loading palettes',
    done: 'Palettes loaded',
    render: (list, el) => {
      el.innerHTML = list.map((p) => \`<article class="ld-card"><div class="ld-swatches">\${p.colors.map((c) => \`<span style="background:\${c}"></span>\`).join('')}</div><div class="ld-meta"><span class="ld-avatar"></span><div><p>\${p.name}</p><small>by \${p.by}</small></div></div></article>\`).join('');
    },
  });
  document.getElementById('ld-reload').addEventListener('click', load);
  const bar = progress(document.getElementById('ld-progress'));
  document.getElementById('ld-upload').addEventListener('click', () => {
    let v = 0;
    bar.set(0);
    const timer = setInterval(() => {
      v = bar.set(v + 7 + Math.random() * 10);
      if (v >= 100) clearInterval(timer);
    }, 250);
  });
  load();
})();`,
      "README.md": `# Skeleton & Loading Components

Loading indicators that match the shape of what is coming, plus spinners and progress bars. The CSS works on its own, and a small script adds templates and loading states.

## CSS only
\`\`\`html
<div class="pz-skeleton pz-skeleton-title"></div>
<div class="pz-skeleton pz-skeleton-text"></div>
<div class="pz-skeleton pz-skeleton-circle" style="width:40px"></div>
<span class="pz-spinner" role="status"><span class="pz-visually-hidden">Loading</span></span>
<div class="pz-progress" role="progressbar" aria-label="Upload" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" style="--pz-value:0.4"><span></span></div>
<div class="pz-progress" data-indeterminate role="progressbar" aria-label="Syncing"><span></span></div>
\`\`\`

## Script
\`\`\`js
await PrizmLoading.whileLoading(listEl, 'card', fetchPalettes(), {
  count: 6,
  label: 'Loading palettes',
  render: (palettes, el) => { el.innerHTML = palettes.map(cardHtml).join(''); },
});

const bar = PrizmLoading.progress(document.querySelector('.pz-progress'));
bar.set(65);         // updates aria-valuenow and the fill
bar.indeterminate(); // when the total is unknown
\`\`\`

Templates: \`text\`, \`card\`, \`list\`, \`profile\` and \`table\`.

## Accessibility and motion
- The container is marked \`aria-busy\` while loading, and a status message announces the start and the end.
- Progress bars use \`role="progressbar"\` with a current value; the indeterminate bar has no value, as the ARIA spec asks.
- Only \`transform\` and \`opacity\` animate. With reduced motion turned on, the sweep and bounce stop and a slow fade remains, so the page still shows that it is working.`,
    },
  },
  {
    id: "responsive-navigation-system",
    title: "Responsive Navigation System",
    label: "Navigation System - Prizm",
    category: 'component',
    description: "Configurable navigation bars, sidebars, mobile menus, breadcrumbs, and expandable navigation groups.",
    tagline: "Top bar, phone menu, sidebar groups and breadcrumbs.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["navigation", "menu", "breadcrumbs", "responsive"],
    previewColors: ["#1B1B22", "#6E56B8", "#FFFFFF"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Responsive Navigation System</title>
</head>
<body>
<!-- Demo: top bar that folds into a menu on phones, a sidebar with groups, and breadcrumbs -->
<header class="nv-bar" data-nav>
  <a class="nv-brand" href="#home">Palette Lab</a>
  <button type="button" class="nv-toggle" aria-expanded="false" aria-controls="nv-main">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    <span>Menu</span>
  </button>
  <nav class="nv-main" id="nv-main" aria-label="Main">
    <ul>
      <li><a href="#home">Home</a></li>
      <li><a href="#palettes">Palettes</a></li>
      <li><a href="#tools">Tools</a></li>
      <li><a href="#docs">Docs</a></li>
    </ul>
  </nav>
</header>
<div class="nv-layout">
  <nav class="nv-side" aria-label="Section" data-nav>
    <button type="button" class="nv-group" aria-expanded="true" aria-controls="nv-g1">Palettes</button>
    <ul id="nv-g1">
      <li><a href="#palettes">All palettes</a></li>
      <li><a href="#palettes/shared">Shared with me</a></li>
      <li><a href="#palettes/archived">Archived</a></li>
    </ul>
    <button type="button" class="nv-group" aria-expanded="false" aria-controls="nv-g2">Tools</button>
    <ul id="nv-g2" hidden>
      <li><a href="#tools/contrast">Contrast checker</a></li>
      <li><a href="#tools/mixer">Color mixer</a></li>
      <li><a href="#tools/gradients">Gradients</a></li>
    </ul>
  </nav>
  <main class="nv-content">
    <nav aria-label="Breadcrumb" id="nv-crumbs"></nav>
    <h1 id="nv-title">Home</h1>
    <p>Pick a link. The current page is marked in every menu and the breadcrumb follows it.</p>
  </main>
</div>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Top bar */
.nv-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 20px;
  min-height: 56px;
  background: var(--pz-surface);
  border-bottom: 1px solid var(--pz-border);
  position: relative;
}
.nv-brand { font-weight: 700; color: var(--pz-text); text-decoration: none; margin-right: auto; }
.nv-main ul { display: flex; gap: 4px; list-style: none; margin: 0; padding: 0; }
.nv-main a, .nv-side a {
  display: block;
  padding: 8px 12px;
  border-radius: 6px;
  color: var(--pz-muted);
  text-decoration: none;
}
.nv-main a:hover, .nv-side a:hover { color: var(--pz-text); background: var(--pz-raised); }
.nv-main a[aria-current="page"], .nv-side a[aria-current="page"] { color: var(--pz-text); background: var(--pz-raised); box-shadow: inset 3px 0 0 var(--pz-accent); }
.nv-toggle {
  display: none;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
}
/* Phones: links fold into a panel under the bar */
@media (max-width: 720px) {
  .nv-toggle { display: inline-flex; }
  .nv-main { display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 20; background: var(--pz-surface); border-bottom: 1px solid var(--pz-border); box-shadow: var(--pz-shadow); padding: 8px 12px; }
  .nv-main[data-open] { display: block; animation: nv-drop 160ms var(--pz-ease); }
  .nv-main ul { flex-direction: column; }
}
/* Sidebar with collapsible groups */
.nv-layout { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr); min-height: calc(100dvh - 57px); }
@media (max-width: 720px) { .nv-layout { grid-template-columns: minmax(0, 1fr); } .nv-side { border-right: 0; border-bottom: 1px solid var(--pz-border); } }
.nv-side { padding: 12px; border-right: 1px solid var(--pz-border); background: var(--pz-surface); }
.nv-side ul { list-style: none; margin: 0 0 8px; padding: 0 0 0 8px; }
.nv-group {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font-weight: 600;
  cursor: pointer;
}
.nv-group:hover { background: var(--pz-raised); }
.nv-group::after { content: ""; width: 7px; height: 7px; border: solid var(--pz-muted); border-width: 0 2px 2px 0; transform: rotate(45deg); transition: transform 150ms var(--pz-ease); }
.nv-group[aria-expanded="false"]::after { transform: rotate(-45deg); }
.nv-content { padding: 24px; min-width: 0; }
/* Breadcrumbs */
.nv-crumbs { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0 0 8px; padding: 0; font-size: 0.875rem; }
.nv-crumbs li { display: flex; gap: 6px; align-items: center; color: var(--pz-muted); }
.nv-crumbs li + li::before { content: "/"; color: var(--pz-border); }
.nv-crumbs a { color: var(--pz-muted); }
.nv-crumbs [aria-current="page"] { color: var(--pz-text); }
@keyframes nv-drop { from { opacity: 0; transform: translateY(-6px); } }`,
      "app.js": `// Responsive Navigation System - Prizm
// PrizmNav.init(root) wires the mobile menu toggle, collapsible groups and current-page marking.
// PrizmNav.breadcrumbs(el, trail) renders an accessible breadcrumb list.
(function () {
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Any [aria-controls] button with aria-expanded becomes a disclosure toggle. Groups show and hide with
  // the hidden attribute; the phone menu uses data-open, because CSS shows it on wide screens regardless.
  function wireDisclosure(button, usesHidden = true) {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return null;
    const set = (open) => {
      button.setAttribute('aria-expanded', String(open));
      if (usesHidden) panel.hidden = !open;
      else if (open) panel.dataset.open = '';
      else delete panel.dataset.open;
    };
    button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
    return { button, panel, set, get open() { return button.getAttribute('aria-expanded') === 'true'; } };
  }

  /** Marks links matching the current URL (path or hash) with aria-current="page". Returns the match. */
  function markCurrent(root, url = location.href) {
    const here = new URL(url, location.href);
    const key = (u) => (u.hash ? u.pathname + u.hash : u.pathname.replace(/\\/$/, '') || '/');
    let found = null;
    for (const a of root.querySelectorAll('a[href]')) {
      const target = new URL(a.getAttribute('href'), here);
      const match = target.origin === here.origin && key(target) === key(here);
      if (match) {
        a.setAttribute('aria-current', 'page');
        found = found || a;
      } else a.removeAttribute('aria-current');
    }
    // A current link inside a collapsed group opens that group
    if (found) {
      const list = found.closest('ul[id]');
      const toggle = list && root.querySelector(\`[aria-controls="\${list.id}"]\`);
      if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
    }
    return found;
  }

  function init(root = document) {
    const navs = root.matches?.('[data-nav]') ? [root] : [...root.querySelectorAll('[data-nav]')];
    const disclosures = [];
    for (const nav of navs) {
      for (const btn of nav.querySelectorAll('button[aria-controls][aria-expanded]')) {
        const isMenu = btn.classList.contains('nv-toggle');
        const d = wireDisclosure(btn, !isMenu);
        if (!d) continue;
        disclosures.push(d);
        if (!isMenu) continue;
        // Mobile menu: Escape and outside clicks close it, choosing a link closes it
        nav.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && d.open) {
            d.set(false);
            btn.focus();
          }
        });
        document.addEventListener('pointerdown', (e) => {
          if (d.open && !nav.contains(e.target)) d.set(false);
        });
        d.panel.addEventListener('click', (e) => {
          if (e.target.closest('a')) d.set(false);
        });
        // Back on a wide screen the panel is always shown, so reset the toggle state
        matchMedia('(min-width: 721px)').addEventListener('change', (m) => m.matches && d.set(false));
      }
    }
    const update = () => navs.forEach((n) => markCurrent(n));
    addEventListener('hashchange', update);
    addEventListener('popstate', update);
    update();
    return { disclosures, update };
  }

  /** trail: [{ label, href }]; the last entry is the current page and is not a link. */
  function breadcrumbs(el, trail) {
    el.innerHTML = \`<ol class="nv-crumbs">\${trail
      .map((c, i) => (i === trail.length - 1 ? \`<li><span aria-current="page">\${escapeHtml(c.label)}</span></li>\` : \`<li><a href="\${escapeHtml(c.href)}">\${escapeHtml(c.label)}</a></li>\`))
      .join('')}</ol>\`;
  }

  window.PrizmNav = { init, markCurrent, breadcrumbs };

  // Demo wiring: the hash is the page
  const crumbs = document.getElementById('nv-crumbs');
  if (!crumbs) return;
  const titles = { home: 'Home', palettes: 'Palettes', shared: 'Shared with me', archived: 'Archived', tools: 'Tools', contrast: 'Contrast checker', mixer: 'Color mixer', gradients: 'Gradients', docs: 'Docs' };
  const show = () => {
    const parts = (location.hash.slice(1) || 'home').split('/');
    const trail = [{ label: 'Home', href: '#home' }];
    parts.forEach((p, i) => p !== 'home' && trail.push({ label: titles[p] || p, href: \`#\${parts.slice(0, i + 1).join('/')}\` }));
    breadcrumbs(crumbs, trail);
    document.getElementById('nv-title').textContent = trail[trail.length - 1].label;
  };
  addEventListener('hashchange', show);
  init();
  show();
})();`,
      "README.md": `# Responsive Navigation System

A top bar that folds into a menu on phones, a sidebar with collapsible groups, and breadcrumbs. They are plain HTML links and buttons, and the script only adds behaviour. Without JavaScript every link still works.

## Markup
- Put \`data-nav\` on each navigation region.
- Any button with \`aria-expanded\` and \`aria-controls="panel-id"\` toggles that panel. Groups start closed with \`hidden\` on the list.
- The \`.nv-toggle\` button is the phone menu. It shows below 720px.

\`\`\`js
const nav = PrizmNav.init();  // wires everything with data-nav
PrizmNav.breadcrumbs(document.querySelector('#crumbs'), [
  { label: 'Home', href: '/' },
  { label: 'Tools', href: '/tools' },
  { label: 'Contrast checker' }, // current page
]);
nav.update(); // after a client-side route change
\`\`\`

## Behaviour
- Links matching the current URL (path, or path plus hash) get \`aria-current="page"\` and an accent bar. When that link sits in a closed group, the group opens.
- The phone menu closes on Escape, which returns focus to the toggle. It also closes on a click outside, after a link is chosen, and when the window gets wide again.
- Breadcrumbs are an ordered list inside \`<nav aria-label="Breadcrumb">\`. The last entry is the current page and is not a link.
- For single-page apps, call \`update()\` or \`PrizmNav.markCurrent(navEl, url)\` after each route change. Hash and history navigation are picked up automatically.`,
    },
  },
  {
    id: "multi-step-form-wizard",
    title: "Multi-Step Form Wizard",
    label: "Form Wizard - Prizm",
    category: 'component',
    description: "Form component supporting multiple steps, field validation, conditional questions, progress tracking, and submission handling.",
    tagline: "Validated steps, conditional questions, review and submit.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["forms", "wizard", "validation", "a11y"],
    previewColors: ["#6E56B8", "#1E7A4D", "#B4232F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Multi-Step Form Wizard</title>
</head>
<body>
<!-- Demo: a three-step sign-up with a question that only appears for teams -->
<main class="pz-demo">
  <h1>Multi-step form</h1>
  <p>Each step checks its fields before moving on. Your answers stay when you go back.</p>
  <div id="wizard"></div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Wizard frame: progress, step list, fields, buttons */
.wz { max-width: 36rem; display: grid; gap: 20px; background: var(--pz-surface); border: 1px solid var(--pz-border); border-radius: 12px; padding: 24px; }
.wz-steps { display: flex; gap: 8px; list-style: none; margin: 0; padding: 0; counter-reset: wz; font-size: 0.875rem; color: var(--pz-muted); flex-wrap: wrap; }
.wz-steps li { counter-increment: wz; display: flex; gap: 6px; align-items: center; }
.wz-steps li::before { content: counter(wz); display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--pz-border); font-size: 0.75rem; }
.wz-steps li[data-done]::before { content: "✓"; background: var(--pz-success); border-color: var(--pz-success); color: var(--pz-surface); }
.wz-steps li[aria-current="step"] { color: var(--pz-text); font-weight: 600; }
.wz-steps li[aria-current="step"]::before { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.wz-bar { height: 4px; border-radius: 2px; background: var(--pz-raised); overflow: hidden; }
.wz-bar span { display: block; height: 100%; background: var(--pz-accent); transform-origin: left; transform: scaleX(var(--wz-progress, 0)); transition: transform 250ms var(--pz-ease); }
.wz h2 { margin: 0; font-size: 1.25rem; }
.wz-fields { display: grid; gap: 16px; }
.wz-field { display: grid; gap: 6px; border: 0; margin: 0; padding: 0; min-width: 0; }
.wz-field > label, .wz-field > legend { font-weight: 600; padding: 0; }
.wz-field input[type="text"], .wz-field input[type="email"], .wz-field input[type="number"], .wz-field input[type="tel"], .wz-field input[type="url"], .wz-field textarea {
  padding: 9px 11px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-bg);
}
.wz-field textarea { min-height: 6rem; resize: vertical; }
.wz-field [aria-invalid="true"] { border-color: var(--pz-danger); }
.wz-choice { display: flex; gap: 8px; align-items: center; font-weight: 400; }
.wz-choice input { accent-color: var(--pz-accent); width: 16px; height: 16px; }
.wz-hint { margin: 0; font-size: 0.875rem; color: var(--pz-muted); }
.wz-error { margin: 0; font-size: 0.875rem; color: var(--pz-danger); }
.wz-error:empty { display: none; }
.wz-review { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 16px; margin: 0; }
.wz-review dt { color: var(--pz-muted); }
.wz-review dd { margin: 0; overflow-wrap: anywhere; }
.wz-actions { display: flex; gap: 8px; justify-content: space-between; }
.wz-actions .pz-btn-primary { margin-left: auto; }
.wz-banner { padding: 12px 14px; border-radius: 6px; background: var(--pz-raised); }
.wz-banner[data-tone="error"] { color: var(--pz-danger); }`,
      "app.js": `// Multi-Step Form Wizard - Prizm
// PrizmWizard.create(root, { steps, onSubmit, review }) renders a validated multi-step form.
// validateField and visibleSteps are pure helpers you can reuse on the server.
(function () {
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const EMAIL = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

  /** Returns an error message, or '' when the value is fine. Hidden fields are never checked. */
  function validateField(field, value, values = {}) {
    if (field.showIf && !field.showIf(values)) return '';
    const empty = value === undefined || value === null || value === '' || value === false || (Array.isArray(value) && !value.length);
    if (empty) return field.required ? field.requiredMessage || \`\${field.label} is required\` : '';
    if (field.type === 'email' && !EMAIL.test(String(value))) return 'Enter an email address like name@example.com';
    if (field.type === 'number') {
      const n = Number(value);
      if (!Number.isFinite(n)) return \`\${field.label} must be a number\`;
      if (field.min !== undefined && n < field.min) return \`\${field.label} must be at least \${field.min}\`;
      if (field.max !== undefined && n > field.max) return \`\${field.label} must be at most \${field.max}\`;
    }
    if (field.minLength && String(value).length < field.minLength) return \`\${field.label} needs at least \${field.minLength} characters\`;
    if (field.maxLength && String(value).length > field.maxLength) return \`\${field.label} can have at most \${field.maxLength} characters\`;
    if (field.pattern && !new RegExp(\`^(?:\${field.pattern})$\`).test(String(value))) return field.patternMessage || \`\${field.label} is not in the right format\`;
    return field.validate?.(value, values) || '';
  }

  const visibleSteps = (steps, values) => steps.filter((s) => !s.showIf || s.showIf(values));
  const visibleFields = (step, values) => step.fields.filter((f) => !f.showIf || f.showIf(values));

  function fieldHtml(f, value, id) {
    const hint = f.hint ? \`<p class="wz-hint" id="\${id}-hint">\${escapeHtml(f.hint)}</p>\` : '';
    const described = \`\${f.hint ? \`\${id}-hint \` : ''}\${id}-err\`;
    const err = \`<p class="wz-error" id="\${id}-err"></p>\`;
    if (f.type === 'radio' || f.type === 'checkboxes') {
      const type = f.type === 'radio' ? 'radio' : 'checkbox';
      const picked = Array.isArray(value) ? value : [value];
      return \`<fieldset class="wz-field" data-name="\${f.name}" aria-describedby="\${described}"><legend>\${escapeHtml(f.label)}\${f.required ? '' : ' (optional)'}</legend>\${hint}\${f.options
        .map((o) => \`<label class="wz-choice"><input type="\${type}" name="\${f.name}" value="\${escapeHtml(o.value)}"\${picked.includes(o.value) ? ' checked' : ''}> \${escapeHtml(o.label)}</label>\`)
        .join('')}\${err}</fieldset>\`;
    }
    if (f.type === 'checkbox') {
      return \`<div class="wz-field" data-name="\${f.name}"><label class="wz-choice"><input type="checkbox" id="\${id}" name="\${f.name}" aria-describedby="\${described}"\${value ? ' checked' : ''}> \${escapeHtml(f.label)}</label>\${hint}\${err}</div>\`;
    }
    const attrs = \`id="\${id}" name="\${f.name}" aria-describedby="\${described}"\${f.autocomplete ? \` autocomplete="\${f.autocomplete}"\` : ''}\${f.placeholder ? \` placeholder="\${escapeHtml(f.placeholder)}"\` : ''}\`;
    const input = f.type === 'textarea' ? \`<textarea \${attrs}>\${escapeHtml(value)}</textarea>\` : \`<input type="\${f.type || 'text'}" \${attrs} value="\${escapeHtml(value)}"\${f.type === 'number' ? ' inputmode="decimal"' : ''}>\`;
    return \`<div class="wz-field" data-name="\${f.name}"><label for="\${id}">\${escapeHtml(f.label)}\${f.required ? '' : ' (optional)'}</label>\${hint}\${input}\${err}</div>\`;
  }

  function create(root, options) {
    const steps = options.steps;
    const values = { ...(options.initialValues || {}) };
    const uid = \`wz\${Math.random().toString(36).slice(2, 7)}\`;
    let index = 0;
    let busy = false;
    const reviewStep = options.review === false ? null : { id: '__review', title: options.reviewTitle || 'Review', fields: [] };

    const allSteps = () => [...visibleSteps(steps, values), ...(reviewStep ? [reviewStep] : [])];

    // Reads the current step's inputs back into values
    function collect(form) {
      const step = allSteps()[index];
      for (const f of step.fields) {
        const inputs = form.querySelectorAll(\`[name="\${f.name}"]\`);
        if (!inputs.length) continue;
        if (f.type === 'checkboxes') values[f.name] = [...inputs].filter((i) => i.checked).map((i) => i.value);
        else if (f.type === 'radio') values[f.name] = [...inputs].find((i) => i.checked)?.value ?? '';
        else if (f.type === 'checkbox') values[f.name] = inputs[0].checked;
        else values[f.name] = inputs[0].value.trim();
      }
    }

    function showErrors(form, errors) {
      for (const el of form.querySelectorAll('.wz-field')) {
        const msg = errors[el.dataset.name] || '';
        el.querySelector('.wz-error').textContent = msg;
        for (const input of el.querySelectorAll('input, textarea')) {
          if (msg) input.setAttribute('aria-invalid', 'true');
          else input.removeAttribute('aria-invalid');
        }
      }
    }

    function checkStep(form) {
      collect(form);
      const errors = {};
      for (const f of visibleFields(allSteps()[index], values)) {
        const e = validateField(f, values[f.name], values);
        if (e) errors[f.name] = e;
      }
      showErrors(form, errors);
      const first = Object.keys(errors)[0];
      if (first) form.querySelector(\`[name="\${first}"]\`)?.focus();
      return !first;
    }

    function render(focusHeading = true) {
      const list = allSteps();
      index = Math.min(index, list.length - 1);
      const step = list[index];
      const isReview = step === reviewStep;
      const isLast = index === list.length - 1;
      const reviewRows = isReview
        ? visibleSteps(steps, values).flatMap((s) => visibleFields(s, values)).map((f) => {
            const v = values[f.name];
            const shown = f.options ? [].concat(v).map((x) => f.options.find((o) => o.value === x)?.label ?? x).join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v;
            return \`<dt>\${escapeHtml(f.label)}</dt><dd>\${escapeHtml(shown || 'Not given')}</dd>\`;
          }).join('')
        : '';
      root.innerHTML = \`
        <form class="wz" novalidate aria-labelledby="\${uid}-h">
          <ol class="wz-steps">\${list.map((s, i) => \`<li\${i === index ? ' aria-current="step"' : ''}\${i < index ? ' data-done' : ''}>\${escapeHtml(s.title)}</li>\`).join('')}</ol>
          <div class="wz-bar" role="progressbar" aria-label="Progress" aria-valuemin="1" aria-valuemax="\${list.length}" aria-valuenow="\${index + 1}" aria-valuetext="Step \${index + 1} of \${list.length}"><span style="--wz-progress:\${(index + 1) / list.length}"></span></div>
          <h2 id="\${uid}-h" tabindex="-1">\${escapeHtml(step.title)}</h2>
          \${step.description ? \`<p class="wz-hint">\${escapeHtml(step.description)}</p>\` : ''}
          <div class="wz-fields">\${isReview ? \`<dl class="wz-review">\${reviewRows}</dl>\` : visibleFields(step, values).map((f) => fieldHtml(f, values[f.name] ?? (f.type === 'checkboxes' ? [] : ''), \`\${uid}-\${f.name}\`)).join('')}</div>
          <div class="wz-banner" role="alert" hidden></div>
          <div class="wz-actions">
            \${index > 0 ? '<button type="button" class="pz-btn" data-back>Back</button>' : ''}
            <button type="submit" class="pz-btn pz-btn-primary">\${isLast ? escapeHtml(options.submitLabel || 'Submit') : 'Continue'}</button>
          </div>
        </form>\`;
      const form = root.querySelector('form');
      // A changed answer can show or hide later questions right away
      form.addEventListener('change', (e) => {
        const before = visibleFields(step, values).map((f) => f.name).join();
        collect(form);
        if (visibleFields(step, values).map((f) => f.name).join() === before) return;
        render(false);
        // Keep focus on the control that was just changed
        const { name, value, type } = e.target;
        const sel = type === 'radio' || type === 'checkbox' ? \`[name="\${name}"][value="\${CSS.escape(value)}"]\` : \`[name="\${name}"]\`;
        root.querySelector(sel)?.focus();
      });
      form.querySelector('[data-back]')?.addEventListener('click', () => {
        if (!isReview) collect(form);
        index--;
        render();
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (busy || (!isReview && !checkStep(form))) return;
        if (!isLast) {
          index++;
          options.onStepChange?.(index, values);
          return render();
        }
        // Final check across every visible step, in case answers changed what is required
        for (const [i, s] of visibleSteps(steps, values).entries()) {
          if (visibleFields(s, values).some((f) => validateField(f, values[f.name], values))) {
            index = i;
            render();
            checkStep(root.querySelector('form'));
            return;
          }
        }
        const banner = form.querySelector('.wz-banner');
        const submit = form.querySelector('[type="submit"]');
        busy = true;
        submit.disabled = true;
        submit.textContent = 'Sending';
        form.setAttribute('aria-busy', 'true');
        try {
          await options.onSubmit?.(JSON.parse(JSON.stringify(values)));
          root.innerHTML = \`<div class="wz" role="status"><h2>\${escapeHtml(options.successTitle || 'All done')}</h2><p class="wz-hint">\${escapeHtml(options.successMessage || 'Your answers were sent.')}</p></div>\`;
        } catch (err) {
          banner.hidden = false;
          banner.dataset.tone = 'error';
          banner.textContent = err?.message || 'Something went wrong. Your answers are still here; try again.';
          submit.disabled = false;
          submit.textContent = options.submitLabel || 'Submit';
        } finally {
          busy = false;
          form.removeAttribute('aria-busy');
        }
      });
      if (focusHeading) form.querySelector('h2').focus();
    }

    render(false);
    return {
      get values() { return { ...values }; },
      get step() { return index; },
      goTo(i) { index = Math.max(0, i); render(); },
    };
  }

  window.PrizmWizard = { create, validateField, visibleSteps };

  // Demo wiring
  const demo = document.getElementById('wizard');
  if (!demo) return;
  create(demo, {
    submitLabel: 'Create account',
    successTitle: 'Welcome aboard',
    successMessage: 'Check your inbox for a confirmation link.',
    steps: [
      { id: 'you', title: 'About you', fields: [
        { name: 'name', label: 'Full name', required: true, autocomplete: 'name' },
        { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
      ] },
      { id: 'use', title: 'How you work', fields: [
        { name: 'usage', label: 'Who will use it?', type: 'radio', required: true, options: [{ value: 'solo', label: 'Just me' }, { value: 'team', label: 'My team' }] },
        { name: 'teamSize', label: 'Team size', type: 'number', min: 2, max: 500, required: true, showIf: (v) => v.usage === 'team' },
        { name: 'tools', label: 'Tools you use', type: 'checkboxes', options: [{ value: 'figma', label: 'Figma' }, { value: 'code', label: 'Code' }, { value: 'print', label: 'Print' }] },
      ] },
      { id: 'terms', title: 'Last bit', fields: [
        { name: 'about', label: 'Anything we should know?', type: 'textarea', maxLength: 300 },
        { name: 'agree', label: 'I agree to the terms of use', type: 'checkbox', required: true, requiredMessage: 'Please accept the terms to continue' },
      ] },
    ],
    onSubmit: () => new Promise((r) => setTimeout(r, 800)),
  });
})();`,
      "README.md": `# Multi-Step Form Wizard

A form split into steps. It has validation, conditional questions and steps, a progress bar, a review step, and submission with error recovery.

\`\`\`js
PrizmWizard.create(document.getElementById('signup'), {
  steps: [
    { id: 'you', title: 'About you', fields: [
      { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'email' },
    ] },
    { id: 'team', title: 'Your team', showIf: (v) => v.usage === 'team', fields: [
      { name: 'size', label: 'Team size', type: 'number', min: 2, max: 500, required: true },
    ] },
  ],
  onSubmit: async (values) => {
    const res = await fetch('/api/signup', { method: 'POST', body: JSON.stringify(values) });
    if (!res.ok) throw new Error('We could not create your account. Try again.');
  },
});
\`\`\`

## Field options
- \`type\`: \`text\`, \`email\`, \`number\`, \`tel\`, \`url\`, \`textarea\`, \`radio\`, \`checkboxes\` (with \`options\`) or \`checkbox\` (a single box).
- Checks: \`required\`, \`min\`, \`max\`, \`minLength\`, \`maxLength\`, \`pattern\` with \`patternMessage\`, and \`validate(value, values)\` returning an error message.
- \`showIf(values)\` works on fields and whole steps. Hidden fields are skipped by validation and by the review.
- \`hint\`, \`placeholder\` and \`autocomplete\`.

## Behaviour
- Continue checks only the current step. Errors are written next to each field, linked with \`aria-describedby\` and marked \`aria-invalid\`. Focus moves to the first error.
- Going back keeps every answer.
- The step heading gets focus on each step, so screen readers announce where you are.
- Before submitting, every visible step is checked again. If an earlier answer now makes another field required, the wizard returns to that step.
- If \`onSubmit\` throws, its message is shown in an alert and nothing is lost.
- \`review: false\` skips the review step.

Validate on your server too. \`PrizmWizard.validateField\` runs anywhere JavaScript runs.`,
    },
  },
  {
    id: "tooltip-popover-system",
    title: "Tooltip & Popover System",
    label: "Tooltips and Popovers - Prizm",
    category: 'component',
    description: "Lightweight contextual overlays with positioning, hover and click triggers, animations, and accessibility support.",
    tagline: "Self-positioning tooltips and popovers that flip to stay on screen.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["tooltip", "popover", "positioning", "a11y"],
    previewColors: ["#1B1B22", "#FFFFFF", "#6E56B8"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tooltip & Popover System</title>
</head>
<body>
<!-- Demo: tooltips on icon buttons, a click popover and an info popover -->
<main class="pz-demo">
  <h1>Tooltips and popovers</h1>
  <p>Hover or tab to an icon for its tooltip. Popovers open on click and close with Escape.</p>
  <div class="tp-row">
    <button type="button" class="tp-icon" data-tooltip="Copy hex value" aria-label="Copy">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>
    </button>
    <button type="button" class="tp-icon" data-tooltip="Lock this color" data-placement="bottom" aria-label="Lock">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
    </button>
    <button type="button" class="pz-btn" id="tp-share">Share</button>
    <span>Contrast 4.6:1 <button type="button" class="tp-info" id="tp-info" aria-label="About contrast">?</button></span>
  </div>
  <div id="tp-share-panel" hidden>
    <p class="tp-title">Share palette</p>
    <label class="tp-field">Link<input readonly value="https://example.com/p/ocean-dusk"></label>
    <button type="button" class="pz-btn pz-btn-small" data-close>Done</button>
  </div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Floating surfaces */
.tp-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-top: 32px; }
.tp-icon, .tp-info {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--pz-border);
  border-radius: 8px;
  background: var(--pz-surface);
  cursor: pointer;
}
.tp-info { width: 22px; height: 22px; border-radius: 50%; font-size: 0.75rem; font-weight: 700; vertical-align: middle; }
.pz-tooltip, .pz-popover {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000;
  max-width: min(20rem, calc(100vw - 16px));
}
.pz-tooltip {
  padding: 5px 9px;
  border-radius: 6px;
  background: var(--pz-text);
  color: var(--pz-bg);
  font-size: 0.8125rem;
  line-height: 1.35;
  pointer-events: none;
  animation: tp-in 120ms var(--pz-ease);
}
.pz-popover {
  padding: 14px;
  background: var(--pz-surface);
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  box-shadow: var(--pz-shadow);
  animation: tp-in 140ms var(--pz-ease);
}
/* The arrow is a rotated square placed by the script */
.pz-arrow { position: absolute; width: 10px; height: 10px; background: inherit; transform: rotate(45deg); }
.pz-popover .pz-arrow { border: inherit; }
.pz-popover[data-placement="top"] .pz-arrow { border-top: 0; border-left: 0; }
.pz-popover[data-placement="bottom"] .pz-arrow { border-bottom: 0; border-right: 0; }
.pz-popover[data-placement="left"] .pz-arrow { border-bottom: 0; border-left: 0; }
.pz-popover[data-placement="right"] .pz-arrow { border-top: 0; border-right: 0; }
.tp-title { margin: 0 0 8px; font-weight: 600; }
.tp-field { display: grid; gap: 4px; margin-bottom: 10px; font-size: 0.875rem; color: var(--pz-muted); }
.tp-field input { padding: 6px 8px; border: 1px solid var(--pz-border); border-radius: 6px; background: var(--pz-bg); font-family: var(--pz-mono); font-size: 0.8125rem; }
@keyframes tp-in { from { opacity: 0; transform: scale(0.96); } }`,
      "app.js": `// Tooltip & Popover System - Prizm
// PrizmTooltip.attach(el, text, { placement }) and PrizmPopover.attach(trigger, content, { placement, on })
// PrizmPosition.compute(...) is the pure placement math (flip and shift to stay on screen).
(function () {
  const GAP = 8;
  const EDGE = 8;
  const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

  /**
   * Places a box of size {width, height} next to anchor {top, left, right, bottom, width, height} inside
   * viewport {width, height}. Tries the preferred side, flips to the opposite side if it does not fit,
   * then shifts along the edge to stay on screen. Returns { x, y, placement, arrow }.
   */
  function compute(anchor, box, viewport, placement = 'top', gap = GAP) {
    const fits = {
      top: anchor.top - gap - box.height >= EDGE,
      bottom: anchor.bottom + gap + box.height <= viewport.height - EDGE,
      left: anchor.left - gap - box.width >= EDGE,
      right: anchor.right + gap + box.width <= viewport.width - EDGE,
    };
    let side = placement;
    if (!fits[side] && fits[OPPOSITE[side]]) side = OPPOSITE[side];
    let x;
    let y;
    if (side === 'top' || side === 'bottom') {
      x = anchor.left + anchor.width / 2 - box.width / 2;
      y = side === 'top' ? anchor.top - gap - box.height : anchor.bottom + gap;
    } else {
      y = anchor.top + anchor.height / 2 - box.height / 2;
      x = side === 'left' ? anchor.left - gap - box.width : anchor.right + gap;
    }
    const cx = Math.min(Math.max(x, EDGE), Math.max(EDGE, viewport.width - box.width - EDGE));
    const cy = Math.min(Math.max(y, EDGE), Math.max(EDGE, viewport.height - box.height - EDGE));
    // The arrow keeps pointing at the anchor's centre even after shifting
    const arrow = side === 'top' || side === 'bottom'
      ? { left: Math.min(Math.max(anchor.left + anchor.width / 2 - cx - 5, 8), box.width - 18) }
      : { top: Math.min(Math.max(anchor.top + anchor.height / 2 - cy - 5, 8), box.height - 18) };
    return { x: Math.round(cx), y: Math.round(cy), placement: side, arrow };
  }

  function position(floating, anchorEl, placement) {
    const r = anchorEl.getBoundingClientRect();
    const result = compute(r, { width: floating.offsetWidth, height: floating.offsetHeight }, { width: innerWidth, height: innerHeight }, placement);
    floating.style.left = \`\${result.x}px\`;
    floating.style.top = \`\${result.y}px\`;
    floating.dataset.placement = result.placement;
    const arrow = floating.querySelector('.pz-arrow');
    if (arrow) {
      arrow.style.cssText = '';
      Object.entries(result.arrow).forEach(([k, v]) => (arrow.style[k] = \`\${v}px\`));
      arrow.style[OPPOSITE[result.placement]] = '-6px';
    }
    return result;
  }

  // Keeps an open floating element attached while the page scrolls or resizes
  function follow(floating, anchorEl, placement) {
    const update = () => position(floating, anchorEl, placement);
    addEventListener('scroll', update, true);
    addEventListener('resize', update);
    return () => {
      removeEventListener('scroll', update, true);
      removeEventListener('resize', update);
    };
  }

  let seq = 0;

  /** Tooltip on hover (after a short delay) and keyboard focus. Escape hides it. The text describes the element. */
  function attachTooltip(el, text, { placement = 'top', delay = 300 } = {}) {
    const tip = document.createElement('div');
    tip.className = 'pz-tooltip';
    tip.id = \`pz-tip-\${++seq}\`;
    tip.setAttribute('role', 'tooltip');
    tip.innerHTML = '<span></span><span class="pz-arrow"></span>';
    tip.firstChild.textContent = text;
    // An element named only by its tooltip (aria-label missing) gets the text as its name instead
    const relation = el.getAttribute('aria-label') || el.textContent.trim() ? 'aria-describedby' : 'aria-labelledby';
    el.setAttribute(relation, [el.getAttribute(relation), tip.id].filter(Boolean).join(' '));
    let timer = 0;
    let stop = null;
    const show = (now) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (tip.isConnected) return;
        document.body.append(tip);
        position(tip, el, placement);
        stop = follow(tip, el, placement);
      }, now ? 0 : delay);
    };
    const hide = () => {
      clearTimeout(timer);
      tip.remove();
      stop?.();
      stop = null;
    };
    const onKey = (e) => e.key === 'Escape' && hide();
    el.addEventListener('pointerenter', () => show(false));
    el.addEventListener('pointerleave', hide);
    el.addEventListener('focus', () => show(true));
    el.addEventListener('blur', hide);
    el.addEventListener('keydown', onKey);
    return {
      show: () => show(true),
      hide,
      setText(t) { tip.firstChild.textContent = t; },
      get isOpen() { return tip.isConnected; },
    };
  }

  /**
   * Popover: content (a Node or text) opens on click (or on: 'hover'). The trigger gets aria-expanded and
   * aria-controls; focus moves into the popover and comes back on Escape. Clicks outside close it.
   */
  function attachPopover(trigger, content, { placement = 'bottom', on = 'click', label, onOpen, onClose } = {}) {
    const pop = document.createElement('div');
    pop.className = 'pz-popover';
    pop.id = \`pz-pop-\${++seq}\`;
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', label || trigger.getAttribute('aria-label') || trigger.textContent.trim());
    pop.tabIndex = -1;
    if (content instanceof Node) {
      if (content.hidden) content.hidden = false;
      pop.append(content);
    } else pop.textContent = content;
    pop.insertAdjacentHTML('beforeend', '<span class="pz-arrow"></span>');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', pop.id);
    let stop = null;
    let hoverTimer = 0;

    function open() {
      if (pop.isConnected) return;
      document.body.append(pop);
      trigger.setAttribute('aria-expanded', 'true');
      position(pop, trigger, placement);
      stop = follow(pop, trigger, placement);
      if (on === 'click') (pop.querySelector('input, button, [href], textarea, [tabindex]:not([tabindex="-1"])') || pop).focus();
      setTimeout(() => document.addEventListener('pointerdown', outside));
      onOpen?.(pop);
    }
    function close(refocus = true) {
      if (!pop.isConnected) return;
      pop.remove();
      stop?.();
      trigger.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside);
      if (refocus) trigger.focus();
      onClose?.();
    }
    const outside = (e) => {
      if (!pop.contains(e.target) && !trigger.contains(e.target)) close(false);
    };
    pop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    });
    // Leaving the popover with Tab closes it, so it never hides content behind it
    pop.addEventListener('focusout', (e) => {
      if (on === 'click' && e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== trigger) close(false);
    });
    pop.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) close();
    });
    if (on === 'hover') {
      const enter = () => { clearTimeout(hoverTimer); open(); };
      const leave = () => { hoverTimer = setTimeout(() => close(false), 200); };
      for (const el of [trigger, pop]) {
        el.addEventListener('pointerenter', enter);
        el.addEventListener('pointerleave', leave);
      }
      trigger.addEventListener('focus', enter);
      trigger.addEventListener('click', () => (pop.isConnected ? close() : open()));
      trigger.addEventListener('keydown', (e) => e.key === 'Escape' && close());
    } else trigger.addEventListener('click', () => (pop.isConnected ? close() : open()));
    return { open, close, element: pop, get isOpen() { return pop.isConnected; } };
  }

  /** Attaches tooltips to every [data-tooltip] element inside root. */
  function autoTooltips(root = document) {
    return [...root.querySelectorAll('[data-tooltip]')].map((el) => attachTooltip(el, el.dataset.tooltip, { placement: el.dataset.placement || 'top' }));
  }

  window.PrizmPosition = { compute };
  window.PrizmTooltip = { attach: attachTooltip, auto: autoTooltips };
  window.PrizmPopover = { attach: attachPopover };

  // Demo wiring
  const share = document.getElementById('tp-share');
  if (!share) return;
  autoTooltips();
  attachPopover(share, document.getElementById('tp-share-panel'), { label: 'Share palette' });
  attachPopover(document.getElementById('tp-info'), 'Contrast compares text and background lightness. 4.5:1 passes WCAG AA for body text.', { on: 'hover', placement: 'right' });
})();`,
      "README.md": `# Tooltip & Popover System

Small floating labels and panels that position themselves, flip to stay on screen, and work with a keyboard. There are no dependencies.

\`\`\`js
// Tooltips: hover (after 300 ms) or keyboard focus shows them; Escape hides them
PrizmTooltip.attach(button, 'Copy hex value', { placement: 'top' });
PrizmTooltip.auto(); // every [data-tooltip] (and optional data-placement) on the page

// Popovers: click to open, Escape, an outside click or [data-close] to close
const share = PrizmPopover.attach(shareButton, document.getElementById('share-panel'), { placement: 'bottom', label: 'Share palette' });
PrizmPopover.attach(infoButton, 'Short explanation text', { on: 'hover', placement: 'right' });
share.open();
\`\`\`

## Positioning
\`PrizmPosition.compute(anchorRect, boxSize, viewport, placement)\` is a pure function. It tries the side you ask for, flips to the other side when there is no room, then shifts along the edge so the box stays 8px inside the window. The arrow keeps pointing at the anchor. Open floating elements follow their anchor on scroll and resize.

## Accessibility
- A tooltip describes its element with \`aria-describedby\`. When the element has no other name, the tooltip names it with \`aria-labelledby\`. Keep tooltip text short and never put links in it.
- A popover is a non-modal \`role="dialog"\`. The trigger carries \`aria-expanded\` and \`aria-controls\`. On open, focus moves to the first control inside. Escape returns focus to the trigger, and tabbing out closes it.
- Hover popovers also open on focus and stay open while the pointer moves into them, so their content can be read and selected.`,
    },
  },
  {
    id: "interactive-chart-components",
    title: "Interactive Chart Components",
    label: "Chart Kit - Prizm",
    category: 'component',
    description: "Reusable line, bar, area, scatter, and pie charts with tooltips, legends, responsive scaling, and customizable colors.",
    tagline: "Line, area, bar, scatter and pie charts as accessible SVG.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["charts", "svg", "dataviz", "a11y"],
    previewColors: ["#6E56B8", "#D9542B", "#2A9D8F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Interactive Chart Components</title>
</head>
<body>
<!-- Demo: the same data drawn five ways -->
<main class="pz-demo">
  <h1>Charts</h1>
  <p>Hover or tab through points for values. Legend buttons show and hide series.</p>
  <div class="ch-tabs" role="group" aria-label="Chart type">
    <button type="button" class="pz-btn pz-btn-small" data-type="line" aria-pressed="true">Line</button>
    <button type="button" class="pz-btn pz-btn-small" data-type="area" aria-pressed="false">Area</button>
    <button type="button" class="pz-btn pz-btn-small" data-type="bar" aria-pressed="false">Bar</button>
    <button type="button" class="pz-btn pz-btn-small" data-type="scatter" aria-pressed="false">Scatter</button>
    <button type="button" class="pz-btn pz-btn-small" data-type="pie" aria-pressed="false">Pie</button>
  </div>
  <div id="chart"></div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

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
.ch-tip[hidden] { display: none; }`,
      "app.js": `// Interactive Chart Components - Prizm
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

  // Demo wiring
  const demo = document.getElementById('chart');
  if (!demo) return;
  const chart = create(demo, {
    type: 'line',
    title: 'Palettes created per month',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
      series: [
        { name: 'Web', values: [120, 180, 150, 220, 260, 240, 310, 290] },
        { name: 'Desktop', values: [40, 55, 70, 65, 90, 120, 115, 140] },
        { name: 'API', values: [10, 18, 25, 40, 38, 52, 60, 75] },
      ],
    },
  });
  document.querySelector('.ch-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-type]');
    if (!btn) return;
    for (const b of document.querySelectorAll('.ch-tabs button')) b.setAttribute('aria-pressed', String(b === btn));
    chart.update({ type: btn.dataset.type });
  });
})();`,
      "README.md": `# Interactive Chart Components

Line, area, bar, scatter and pie charts drawn as SVG. There are no dependencies, and the charts include tooltips, a legend and responsive resizing.

\`\`\`js
const chart = PrizmChart.create(document.getElementById('sales'), {
  type: 'bar',                      // line | area | bar | scatter | pie
  title: 'Sales per quarter',
  height: 300,
  colors: ['#6e56b8', '#d9542b'],   // optional; per-series \`color\` also works
  format: (v) => \`$\${v.toLocaleString()}\`,
  data: {
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    series: [
      { name: '2025', values: [120, 140, 160, 210] },
      { name: '2026', values: [150, 170, 190, 260] },
    ],
  },
});
chart.update({ type: 'line' });
\`\`\`

## Behaviour
- Axes use round tick values (\`PrizmChart.niceTicks(min, max)\`) and always include zero. Bars grow from zero, including negative values.
- Hover or Tab through points, bars and slices to see their value. Each one has a text label, so screen readers read the same value.
- Legend buttons show and hide series (\`aria-pressed\`). The last visible series stays on.
- A visually hidden data table carries the full numbers for assistive technology.
- Charts redraw when their container changes size, and x-axis labels thin out when space is short.
- Pie charts use the first series. Each label is a slice, and negative values count as zero.

Series are told apart by color, so for readers with color-vision deficiencies the legend, tooltips and hidden table carry the names too. If you choose your own colors, check them in a color-blindness simulator.`,
    },
  },
  {
    id: "drag-and-drop-file-uploader",
    title: "Drag-and-Drop File Uploader",
    label: "File Uploader - Prizm",
    category: 'component',
    description: "File upload interface with drag-and-drop support, previews, validation, progress indicators, and configurable file restrictions.",
    tagline: "Drop zone, previews, validation, progress, cancel and retry.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["upload", "drag-and-drop", "files", "progress"],
    previewColors: ["#6E56B8", "#1E7A4D", "#B4232F"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Drag-and-Drop File Uploader</title>
</head>
<body>
<!-- Demo: images and PDFs up to 5 MB, five files at most; uploads are simulated -->
<main class="pz-demo">
  <h1>File uploader</h1>
  <p>Drop files or choose them. Images get a preview, and every file shows its progress.</p>
  <div id="uploader"></div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Drop zone and file list */
.up { display: grid; gap: 12px; }
.up-zone {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 32px 16px;
  border: 2px dashed var(--pz-border);
  border-radius: 12px;
  background: var(--pz-surface);
  text-align: center;
  color: var(--pz-muted);
}
.up-zone[data-over] { border-color: var(--pz-accent); background: color-mix(in srgb, var(--pz-accent) 8%, var(--pz-surface)); color: var(--pz-text); }
.up-zone svg { color: var(--pz-accent); }
.up-zone strong { color: var(--pz-text); }
.up-rules { font-size: 0.8125rem; }
.up-errors { margin: 0; padding: 10px 14px 10px 30px; border-radius: 6px; background: color-mix(in srgb, var(--pz-danger) 10%, transparent); color: var(--pz-danger); font-size: 0.875rem; }
.up-errors:empty { display: none; }
.up-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.up-file {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 10px;
  border: 1px solid var(--pz-border);
  border-radius: var(--pz-radius);
  background: var(--pz-surface);
}
.up-thumb { width: 44px; height: 44px; border-radius: 6px; object-fit: cover; background: var(--pz-raised); display: grid; place-items: center; font-size: 0.6875rem; color: var(--pz-muted); }
.up-name { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.up-meta { margin: 2px 0 6px; font-size: 0.8125rem; color: var(--pz-muted); }
.up-file[data-state="error"] .up-meta { color: var(--pz-danger); }
.up-file[data-state="done"] .up-meta { color: var(--pz-success); }
.up-bar { height: 4px; border-radius: 2px; background: var(--pz-raised); overflow: hidden; }
.up-bar span { display: block; height: 100%; background: var(--pz-accent); transform-origin: left; transform: scaleX(var(--p, 0)); transition: transform 150ms linear; }
.up-file[data-state="done"] .up-bar span { background: var(--pz-success); }
.up-file[data-state="error"] .up-bar span { background: var(--pz-danger); }
.up-actions { display: flex; gap: 4px; }`,
      "app.js": `// Drag-and-Drop File Uploader - Prizm
// PrizmUploader.create(root, { accept, maxSize, maxFiles, multiple, upload | url, onComplete })
// validate(file, rules) and matchesAccept(file, accept) are pure helpers.
(function () {
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function formatBytes(n) {
    if (n < 1024) return \`\${n} B\`;
    const units = ['KB', 'MB', 'GB'];
    let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < units.length - 1);
    return \`\${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10} \${units[i]}\`;
  }

  /** Same rules as the <input accept> attribute: ".pdf", "image/*" or "image/png". */
  function matchesAccept(file, accept) {
    if (!accept || !accept.length) return true;
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();
    return accept.some((rule) => {
      const r = rule.trim().toLowerCase();
      if (r.startsWith('.')) return name.endsWith(r);
      if (r.endsWith('/*')) return type.startsWith(r.slice(0, -1));
      return type === r;
    });
  }

  /** Returns an error message or null. existing: how many files are already in the list. */
  function validate(file, { accept = [], maxSize = Infinity, minSize = 0, maxFiles = Infinity } = {}, existing = 0) {
    if (existing >= maxFiles) return \`Only \${maxFiles} file\${maxFiles === 1 ? '' : 's'} can be added\`;
    if (!matchesAccept(file, accept)) return \`\${file.name} is not an accepted file type\`;
    if (file.size > maxSize) return \`\${file.name} is \${formatBytes(file.size)}; the limit is \${formatBytes(maxSize)}\`;
    if (file.size < minSize) return \`\${file.name} is empty or too small\`;
    return null;
  }

  /** Default uploader: POSTs the file as multipart form data to \`url\`, reporting progress. */
  function xhrUpload(url, field = 'file', headers = {}) {
    return (file, onProgress, signal) => new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.response) : reject(new Error(\`Server answered \${xhr.status}\`)));
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.onabort = () => reject(new DOMException('Cancelled', 'AbortError'));
      signal.addEventListener('abort', () => xhr.abort());
      const body = new FormData();
      body.append(field, file);
      xhr.send(body);
    });
  }

  function create(root, options = {}) {
    const rules = { accept: options.accept || [], maxSize: options.maxSize ?? Infinity, maxFiles: options.multiple === false ? 1 : options.maxFiles ?? Infinity, minSize: options.minSize ?? 1 };
    const upload = options.upload || (options.url ? xhrUpload(options.url, options.field, options.headers) : null);
    const items = [];
    let seq = 0;
    const uid = \`up\${Math.random().toString(36).slice(2, 7)}\`;
    const describe = [
      rules.accept.length ? \`Accepted: \${rules.accept.join(', ')}\` : '',
      Number.isFinite(rules.maxSize) ? \`up to \${formatBytes(rules.maxSize)} each\` : '',
      Number.isFinite(rules.maxFiles) ? \`\${rules.maxFiles} file\${rules.maxFiles === 1 ? '' : 's'} at most\` : '',
    ].filter(Boolean).join(', ');
    root.innerHTML = \`
      <div class="up">
        <div class="up-zone">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
          <span><strong>Drop files here</strong> or</span>
          <button type="button" class="pz-btn pz-btn-primary" aria-describedby="\${uid}-rules">Choose files</button>
          <span class="up-rules" id="\${uid}-rules">\${escapeHtml(describe)}</span>
          <input type="file" class="pz-visually-hidden" tabindex="-1" aria-hidden="true"\${rules.maxFiles > 1 ? ' multiple' : ''}\${rules.accept.length ? \` accept="\${escapeHtml(rules.accept.join(','))}"\` : ''}>
        </div>
        <ul class="up-errors" role="alert"></ul>
        <ul class="up-list" aria-label="Files"></ul>
        <p class="pz-visually-hidden" role="status"></p>
      </div>\`;
    const zone = root.querySelector('.up-zone');
    const input = root.querySelector('input[type="file"]');
    const list = root.querySelector('.up-list');
    const errors = root.querySelector('.up-errors');
    const status = root.querySelector('[role="status"]');

    function renderItem(item) {
      let li = list.querySelector(\`[data-id="\${item.id}"]\`);
      if (!li) {
        li = document.createElement('li');
        li.className = 'up-file';
        li.dataset.id = item.id;
        list.append(li);
      }
      li.dataset.state = item.state;
      const pct = Math.round(item.progress * 100);
      const meta = { queued: 'Waiting', uploading: \`Uploading, \${pct}%\`, done: 'Uploaded', error: item.error, ready: 'Ready', cancelled: 'Cancelled' }[item.state];
      li.innerHTML = \`
        \${item.preview ? \`<img class="up-thumb" src="\${item.preview}" alt="">\` : \`<span class="up-thumb" aria-hidden="true">\${escapeHtml((item.file.name.split('.').pop() || 'file').slice(0, 4).toUpperCase())}</span>\`}
        <div>
          <p class="up-name" title="\${escapeHtml(item.file.name)}">\${escapeHtml(item.file.name)}</p>
          <p class="up-meta">\${formatBytes(item.file.size)}, \${escapeHtml(meta)}</p>
          <div class="up-bar" role="progressbar" aria-label="\${escapeHtml(item.file.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="\${pct}"><span style="--p:\${item.progress}"></span></div>
        </div>
        <div class="up-actions">
          \${item.state === 'uploading' ? \`<button type="button" class="pz-btn pz-btn-small" data-act="cancel" aria-label="Cancel \${escapeHtml(item.file.name)}">Cancel</button>\` : ''}
          \${item.state === 'error' || item.state === 'cancelled' ? \`<button type="button" class="pz-btn pz-btn-small" data-act="retry" aria-label="Retry \${escapeHtml(item.file.name)}">Retry</button>\` : ''}
          \${item.state !== 'uploading' ? \`<button type="button" class="pz-btn pz-btn-small" data-act="remove" aria-label="Remove \${escapeHtml(item.file.name)}">Remove</button>\` : ''}
        </div>\`;
    }

    async function start(item) {
      if (!upload) {
        item.state = 'ready';
        return renderItem(item);
      }
      item.state = 'uploading';
      item.progress = 0;
      item.error = '';
      item.controller = new AbortController();
      renderItem(item);
      let last = 0;
      try {
        item.result = await upload(item.file, (p) => {
          item.progress = Math.max(0, Math.min(1, p));
          // Redraw at most every 5% so the list stays cheap
          if (item.progress - last >= 0.05 || item.progress === 1) {
            last = item.progress;
            renderItem(item);
          }
        }, item.controller.signal);
        item.state = 'done';
        item.progress = 1;
        status.textContent = \`\${item.file.name} uploaded\`;
      } catch (err) {
        item.state = err?.name === 'AbortError' ? 'cancelled' : 'error';
        item.error = err?.message || 'Upload failed';
        status.textContent = \`\${item.file.name}: \${item.state === 'cancelled' ? 'cancelled' : item.error}\`;
      }
      renderItem(item);
      if (items.every((i) => i.state === 'done' || i.state === 'error' || i.state === 'cancelled')) options.onComplete?.(items.map(api.describe));
    }

    function add(files) {
      const problems = [];
      for (const file of files) {
        const error = validate(file, rules, items.length);
        if (error) {
          problems.push(error);
          continue;
        }
        const item = { id: ++seq, file, state: 'queued', progress: 0, preview: file.type.startsWith('image/') && file.type !== 'image/svg+xml' ? URL.createObjectURL(file) : '' };
        items.push(item);
        renderItem(item);
        start(item);
      }
      errors.innerHTML = problems.map((p) => \`<li>\${escapeHtml(p)}</li>\`).join('');
      options.onChange?.(items.map(api.describe));
      return problems;
    }

    function remove(id) {
      const at = items.findIndex((i) => i.id === id);
      if (at < 0) return;
      const [item] = items.splice(at, 1);
      item.controller?.abort();
      if (item.preview) URL.revokeObjectURL(item.preview); // frees the preview's memory
      list.querySelector(\`[data-id="\${id}"]\`)?.remove();
      status.textContent = \`\${item.file.name} removed\`;
      options.onChange?.(items.map(api.describe));
    }

    root.querySelector('.up-zone button').addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      add([...input.files]);
      input.value = '';
    });
    // dragenter/leave fire for every child element, so a counter tracks when the drag really leaves
    let depth = 0;
    zone.addEventListener('dragenter', (e) => {
      e.preventDefault();
      depth++;
      zone.dataset.over = '';
    });
    zone.addEventListener('dragover', (e) => e.preventDefault());
    zone.addEventListener('dragleave', () => {
      if (--depth <= 0) {
        depth = 0;
        delete zone.dataset.over;
      }
    });
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      depth = 0;
      delete zone.dataset.over;
      add([...(e.dataTransfer?.files || [])]);
    });
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const id = Number(btn.closest('[data-id]').dataset.id);
      const item = items.find((i) => i.id === id);
      if (btn.dataset.act === 'remove') remove(id);
      else if (btn.dataset.act === 'cancel') item?.controller?.abort();
      else if (btn.dataset.act === 'retry' && item) start(item);
    });

    const api = {
      add,
      remove,
      clear: () => [...items].forEach((i) => remove(i.id)),
      describe: (i) => ({ id: i.id, name: i.file.name, size: i.file.size, type: i.file.type, state: i.state, error: i.error || null, result: i.result }),
      get files() { return items.map(api.describe); },
    };
    return api;
  }

  window.PrizmUploader = { create, validate, matchesAccept, formatBytes, xhrUpload };

  // Demo wiring: a fake upload that takes about two seconds and fails for files named "fail"
  const demo = document.getElementById('uploader');
  if (!demo) return;
  create(demo, {
    accept: ['image/*', '.pdf'],
    maxSize: 5 * 1024 * 1024,
    maxFiles: 5,
    upload: (file, onProgress, signal) => new Promise((resolve, reject) => {
      let p = 0;
      const timer = setInterval(() => {
        p += 0.08 + Math.random() * 0.08;
        onProgress(Math.min(1, p));
        if (p >= 1) {
          clearInterval(timer);
          file.name.includes('fail') ? reject(new Error('The server refused this file')) : resolve({ ok: true });
        }
      }, 150);
      signal.addEventListener('abort', () => {
        clearInterval(timer);
        reject(new DOMException('Cancelled', 'AbortError'));
      });
    }),
  });
})();`,
      "README.md": `# Drag-and-Drop File Uploader

A file picker with a drop zone, previews, validation, per-file progress, cancel and retry. You supply the upload function, or a URL to POST to.

\`\`\`js
PrizmUploader.create(document.getElementById('attachments'), {
  accept: ['image/*', '.pdf'],
  maxSize: 5 * 1024 * 1024,   // bytes
  maxFiles: 5,
  url: '/api/upload',          // multipart POST with progress, field name "file"
  headers: { 'X-CSRF-Token': token },
  onComplete: (files) => console.log(files),
});

// Or bring your own transport (fetch to a signed URL, chunked upload, and so on)
PrizmUploader.create(el, {
  upload: async (file, onProgress, signal) => {
    const res = await fetch(await getSignedUrl(file), { method: 'PUT', body: file, signal });
    onProgress(1);
    if (!res.ok) throw new Error('Upload failed');
    return res.headers.get('ETag');
  },
});
\`\`\`

Without \`upload\` or \`url\`, files are only collected (state \`ready\`), so you can send them with the rest of a form.

## Details
- \`accept\` uses the same rules as the HTML attribute: extensions, \`type/*\` or exact types. The browser's file dialog filters with it too.
- Rejected files are listed with the reason, in an alert region. Accepted ones still go through.
- Image previews use object URLs, which are released when a file is removed. SVG files are not previewed.
- The drop zone is an enhancement: the "Choose files" button opens the normal file dialog and works with a keyboard and screen readers.
- Progress bars use \`role="progressbar"\`, and a status message announces finished, failed and removed files.

Check type and size on your server as well. A file's name and reported type can be changed by whoever sends it.`,
    },
  },
  {
    id: "color-coded-calendar-date-picker",
    title: "Color-Coded Calendar & Date Picker",
    label: "Calendar Picker - Prizm",
    category: 'component',
    description: "Interactive calendar component supporting date ranges, custom events, disabled dates, and semantic color indicators.",
    tagline: "Calendar with ranges, disabled days and colored events.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 1000,
    priceDisplay: '$10',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["calendar", "date-picker", "range", "a11y"],
    previewColors: ["#6E56B8", "#1E7A4D", "#8A5A00"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Color-Coded Calendar & Date Picker</title>
</head>
<body>
<!-- Demo: a calendar with colored events and a range picker attached to a text field -->
<main class="pz-demo">
  <h1>Calendar and date picker</h1>
  <p>Arrow keys move between days, Page Up and Page Down change month, and Enter picks.</p>
  <div class="cal-demo">
    <div id="calendar"></div>
    <div>
      <label class="cal-field">Trip dates
        <span class="cal-input-row"><input id="trip" placeholder="YYYY-MM-DD to YYYY-MM-DD" autocomplete="off"><button type="button" class="pz-btn" id="trip-btn" aria-label="Choose trip dates">Pick</button></span>
      </label>
      <p id="cal-out" aria-live="polite"></p>
    </div>
  </div>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Calendar grid */
.cal-demo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: 24px; align-items: start; }
.cal { width: min(100%, 22rem); padding: 14px; background: var(--pz-surface); border: 1px solid var(--pz-border); border-radius: 12px; }
.cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.cal-head h2 { margin: 0; font-size: 1rem; }
.cal-nav { width: 32px; height: 32px; border: 1px solid var(--pz-border); border-radius: 6px; background: transparent; cursor: pointer; display: grid; place-items: center; }
.cal table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.cal th { font-size: 0.75rem; font-weight: 600; color: var(--pz-muted); padding: 4px 0; }
.cal td { padding: 1px; text-align: center; }
.cal-day {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  border: 0;
  border-radius: 8px;
  background: transparent;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}
.cal-day:hover { background: var(--pz-raised); }
.cal-day[data-outside] { color: var(--pz-muted); opacity: 0.6; }
.cal-day[data-today] { box-shadow: inset 0 0 0 1px var(--pz-accent); }
.cal-day[aria-disabled="true"] { opacity: 0.35; cursor: not-allowed; text-decoration: line-through; }
.cal-day[data-in-range] { background: color-mix(in srgb, var(--pz-accent) 16%, transparent); border-radius: 0; }
.cal-day[aria-selected="true"] { background: var(--pz-accent); color: var(--pz-on-accent); border-radius: 8px; }
/* Event dots under the number, one per tone */
.cal-dots { position: absolute; left: 0; right: 0; bottom: 4px; display: flex; justify-content: center; gap: 2px; }
.cal-dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--t); }
.cal-legend { display: flex; flex-wrap: wrap; gap: 10px; margin: 10px 0 0; padding: 0; list-style: none; font-size: 0.75rem; color: var(--pz-muted); }
.cal-legend li { display: flex; gap: 5px; align-items: center; }
.cal-legend i { width: 8px; height: 8px; border-radius: 50%; background: var(--t); }
.cal-events { margin: 10px 0 0; padding: 0; list-style: none; font-size: 0.875rem; display: grid; gap: 4px; }
.cal-events li { display: flex; gap: 8px; align-items: center; }
.cal-events i { width: 8px; height: 8px; border-radius: 50%; background: var(--t); flex: none; }
/* Picker popup */
.cal-field { display: grid; gap: 6px; font-weight: 600; }
.cal-input-row { display: flex; gap: 6px; }
.cal-input-row input { flex: 1; min-width: 0; padding: 8px 10px; border: 1px solid var(--pz-border); border-radius: 6px; background: var(--pz-surface); font-weight: 400; }
.cal-popup { position: absolute; z-index: 1000; box-shadow: var(--pz-shadow); }`,
      "app.js": `// Color-Coded Calendar & Date Picker - Prizm
// PrizmCalendar.create(root, { mode, value, min, max, disabled, events, weekStartsOn, locale, onChange })
// PrizmDatePicker.attach(input, button, options) opens the calendar in a popup for a text field.
(function () {
  const TONES = { accent: 'var(--pz-accent)', success: 'var(--pz-success)', warning: 'var(--pz-warning)', danger: 'var(--pz-danger)', info: 'var(--pz-info)' };
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Dates are plain "YYYY-MM-DD" strings in local time, so time zones never shift a day
  const pad = (n) => String(n).padStart(2, '0');
  const toISO = (d) => \`\${d.getFullYear()}-\${pad(d.getMonth() + 1)}-\${pad(d.getDate())}\`;
  function parseISO(s) {
    const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return toISO(d) === m[0] ? d : null; // rejects 2026-02-30
  }
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  // Keeps the day when moving months, but stops at the month's last day (Jan 31 + 1 month = Feb 28)
  function addMonths(d, n) {
    const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
    return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
  }

  /** 6 weeks of dates covering the month, starting on weekStartsOn (0 Sunday, 1 Monday). */
  function monthGrid(year, month, weekStartsOn = 1) {
    const first = new Date(year, month, 1);
    const start = addDays(first, -((first.getDay() - weekStartsOn + 7) % 7));
    return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  }

  function create(root, options = {}) {
    const o = { mode: 'single', weekStartsOn: 1, locale: undefined, events: [], ...options };
    const min = parseISO(o.min);
    const max = parseISO(o.max);
    const disabledSet = new Set(Array.isArray(o.disabled) ? o.disabled : []);
    const isDisabled = (d) => (min && d < min) || (max && d > max) || disabledSet.has(toISO(d)) || (typeof o.disabled === 'function' && o.disabled(d));
    let start = null;
    let end = null;
    if (o.mode === 'range' && o.value) [start, end] = [parseISO(o.value.start), parseISO(o.value.end)];
    else if (o.value) start = parseISO(o.value);
    let focus = start || new Date();
    focus = new Date(focus.getFullYear(), focus.getMonth(), focus.getDate());
    let hover = null;
    const uid = \`cal\${Math.random().toString(36).slice(2, 7)}\`;
    const monthFmt = new Intl.DateTimeFormat(o.locale, { month: 'long', year: 'numeric' });
    const dayFmt = new Intl.DateTimeFormat(o.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const weekdayFmt = new Intl.DateTimeFormat(o.locale, { weekday: 'short' });
    const eventsOn = (iso) => o.events.filter((e) => e.date === iso || (e.end && e.date <= iso && iso <= e.end));

    function render(moveFocus) {
      const grid = monthGrid(focus.getFullYear(), focus.getMonth(), o.weekStartsOn);
      const today = toISO(new Date());
      const rangeEnd = end || (o.mode === 'range' && start && hover) || null;
      const [lo, hi] = start && rangeEnd ? [start, rangeEnd].sort((a, b) => a - b) : [null, null];
      const tones = [...new Set(o.events.map((e) => e.tone || 'accent'))];
      const monthEvents = o.events.filter((e) => e.date.slice(0, 7) === toISO(focus).slice(0, 7));
      root.innerHTML = \`
        <div class="cal">
          <div class="cal-head">
            <button type="button" class="cal-nav" data-nav="-1" aria-label="Previous month">‹</button>
            <h2 id="\${uid}-m" aria-live="polite">\${escapeHtml(monthFmt.format(focus))}</h2>
            <button type="button" class="cal-nav" data-nav="1" aria-label="Next month">›</button>
          </div>
          <table role="grid" aria-labelledby="\${uid}-m"\${o.mode === 'range' ? ' aria-multiselectable="true"' : ''}>
            <thead><tr>\${grid[0].map((d) => \`<th scope="col" abbr="\${escapeHtml(new Intl.DateTimeFormat(o.locale, { weekday: 'long' }).format(d))}">\${escapeHtml(weekdayFmt.format(d))}</th>\`).join('')}</tr></thead>
            <tbody>\${grid
              .map((week) => \`<tr>\${week
                .map((d) => {
                  const iso = toISO(d);
                  const ev = eventsOn(iso);
                  const selected = (start && iso === toISO(start)) || (end && iso === toISO(end));
                  const inRange = lo && d > lo && d < hi;
                  const label = [dayFmt.format(d), ...ev.map((e) => e.label)].join(', ');
                  return \`<td role="gridcell"><button type="button" class="cal-day" data-date="\${iso}" tabindex="\${iso === toISO(focus) ? 0 : -1}" aria-label="\${escapeHtml(label)}"\${selected ? ' aria-selected="true"' : ''}\${inRange ? ' data-in-range' : ''}\${iso === today ? ' data-today aria-current="date"' : ''}\${d.getMonth() !== focus.getMonth() ? ' data-outside' : ''}\${isDisabled(d) ? ' aria-disabled="true"' : ''}>\${d.getDate()}\${ev.length ? \`<span class="cal-dots" aria-hidden="true">\${[...new Set(ev.map((e) => e.tone || 'accent'))].map((t) => \`<i style="--t:\${TONES[t] || t}"></i>\`).join('')}</span>\` : ''}</button></td>\`;
                })
                .join('')}</tr>\`)
              .join('')}</tbody>
          </table>
          \${tones.length && o.legend ? \`<ul class="cal-legend">\${tones.map((t) => \`<li><i style="--t:\${TONES[t] || t}"></i>\${escapeHtml(o.legend[t] || t)}</li>\`).join('')}</ul>\` : ''}
          \${o.listEvents && monthEvents.length ? \`<ul class="cal-events" aria-label="Events this month">\${monthEvents.map((e) => \`<li><i style="--t:\${TONES[e.tone || 'accent'] || e.tone}"></i>\${escapeHtml(parseISO(e.date).getDate())}: \${escapeHtml(e.label)}</li>\`).join('')}</ul>\` : ''}
        </div>\`;
      if (moveFocus) root.querySelector('[tabindex="0"]')?.focus();
    }

    function choose(d) {
      if (isDisabled(d)) return;
      focus = d;
      if (o.mode === 'range') {
        if (!start || end) [start, end] = [d, null];
        else {
          [start, end] = [start, d].sort((a, b) => a - b);
          // A range may not jump over disabled days
          for (let x = addDays(start, 1); x < end; x = addDays(x, 1)) {
            if (isDisabled(x)) {
              [start, end] = [d, null];
              break;
            }
          }
        }
        hover = null;
      } else start = d;
      render(true);
      if (o.mode !== 'range' || end) o.onChange?.(api.value);
    }

    root.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) {
        focus = addMonths(focus, Number(nav.dataset.nav));
        render();
        return;
      }
      const day = e.target.closest('[data-date]');
      if (day) choose(parseISO(day.dataset.date));
    });
    root.addEventListener('pointerover', (e) => {
      const day = e.target.closest('[data-date]');
      if (o.mode === 'range' && start && !end && day && day.dataset.date !== (hover && toISO(hover))) {
        hover = parseISO(day.dataset.date);
        const keep = document.activeElement?.dataset?.date;
        render();
        if (keep) root.querySelector(\`[data-date="\${keep}"]\`)?.focus();
      }
    });
    // Keyboard model from the WAI-ARIA date picker dialog example
    root.addEventListener('keydown', (e) => {
      if (!e.target.closest('[data-date]')) return;
      const moves = {
        ArrowLeft: () => addDays(focus, -1),
        ArrowRight: () => addDays(focus, 1),
        ArrowUp: () => addDays(focus, -7),
        ArrowDown: () => addDays(focus, 7),
        Home: () => addDays(focus, -((focus.getDay() - o.weekStartsOn + 7) % 7)),
        End: () => addDays(focus, 6 - ((focus.getDay() - o.weekStartsOn + 7) % 7)),
        PageUp: () => (e.shiftKey ? addMonths(focus, -12) : addMonths(focus, -1)),
        PageDown: () => (e.shiftKey ? addMonths(focus, 12) : addMonths(focus, 1)),
      };
      if (moves[e.key]) {
        e.preventDefault();
        focus = moves[e.key]();
        if (o.mode === 'range' && start && !end) hover = focus;
        render(true);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        choose(focus);
      }
    });

    const api = {
      get value() {
        return o.mode === 'range' ? { start: start && toISO(start), end: end && toISO(end) } : start && toISO(start);
      },
      setValue(v) {
        if (o.mode === 'range') [start, end] = [parseISO(v?.start), parseISO(v?.end)];
        else start = parseISO(v);
        if (start) focus = start;
        render();
      },
      setEvents(list) { o.events = list; render(); },
      focusDay: () => root.querySelector('[tabindex="0"]')?.focus(),
      goTo(iso) { const d = parseISO(iso); if (d) { focus = d; render(); } },
    };
    render();
    return api;
  }

  /**
   * Attaches a calendar popup to a text field and a button. Typing a valid date (or "start to end")
   * also works, so the field never depends on the popup.
   */
  function attach(input, button, options = {}) {
    const popup = document.createElement('div');
    popup.className = 'cal-popup';
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'false');
    popup.setAttribute('aria-label', options.label || 'Choose date');
    popup.hidden = true;
    document.body.append(popup);
    const range = options.mode === 'range';
    const read = () => {
      if (!range) return input.value.trim();
      const [s, e] = input.value.split(/\\s+to\\s+/i);
      return { start: s?.trim(), end: e?.trim() };
    };
    const cal = create(popup, {
      ...options,
      value: read(),
      onChange(v) {
        input.value = range ? \`\${v.start} to \${v.end}\` : v;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        options.onChange?.(v);
        close();
      },
    });
    function open() {
      cal.setValue(read());
      const r = input.getBoundingClientRect();
      popup.style.left = \`\${r.left + scrollX}px\`;
      popup.style.top = \`\${r.bottom + scrollY + 6}px\`;
      popup.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      cal.focusDay();
      setTimeout(() => document.addEventListener('pointerdown', outside));
    }
    function close(refocus = true) {
      if (popup.hidden) return;
      popup.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside);
      if (refocus) button.focus();
    }
    const outside = (e) => {
      if (!popup.contains(e.target) && e.target !== button && e.target !== input) close(false);
    };
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => (popup.hidden ? open() : close()));
    popup.addEventListener('keydown', (e) => e.key === 'Escape' && close());
    input.addEventListener('change', () => cal.setValue(read()));
    return { open, close, calendar: cal };
  }

  window.PrizmCalendar = { create, monthGrid, toISO, parseISO, addMonths, TONES };
  window.PrizmDatePicker = { attach };

  // Demo wiring: events this month and next, weekends blocked in the trip picker
  const demo = document.getElementById('calendar');
  if (!demo) return;
  const now = new Date();
  const day = (n) => toISO(new Date(now.getFullYear(), now.getMonth(), n));
  const next = (n) => toISO(new Date(now.getFullYear(), now.getMonth() + 1, n));
  create(demo, {
    listEvents: true,
    legend: { success: 'Launch', warning: 'Review', danger: 'Deadline', info: 'Meeting' },
    events: [
      { date: day(4), label: 'Design review', tone: 'warning' },
      { date: day(9), label: 'Palette launch', tone: 'success' },
      { date: day(9), label: 'Team call', tone: 'info' },
      { date: day(17), end: day(19), label: 'Brand sprint', tone: 'info' },
      { date: day(26), label: 'Handoff deadline', tone: 'danger' },
      { date: next(3), label: 'Retro', tone: 'info' },
    ],
    onChange: (v) => (document.getElementById('cal-out').textContent = \`Picked \${v}\`),
  });
  attach(document.getElementById('trip'), document.getElementById('trip-btn'), {
    mode: 'range',
    label: 'Choose trip dates',
    min: toISO(now),
    disabled: (d) => d.getDay() === 0 || d.getDay() === 6,
    onChange: (v) => (document.getElementById('cal-out').textContent = \`Trip from \${v.start} to \${v.end}\`),
  });
})();`,
      "README.md": `# Color-Coded Calendar & Date Picker

A month calendar with single dates or ranges, disabled dates and colored event markers. It also includes a popup picker for text fields. Dates are plain \`YYYY-MM-DD\` strings in local time, so a day never shifts because of time zones.

\`\`\`js
const cal = PrizmCalendar.create(document.getElementById('schedule'), {
  mode: 'single',               // or 'range'
  value: '2026-12-10',
  min: '2026-12-01', max: '2027-06-30',
  disabled: (d) => d.getDay() === 0,          // or an array of ISO dates
  weekStartsOn: 1,              // Monday; 0 for Sunday
  locale: 'en-GB',
  events: [
    { date: '2026-12-14', label: 'Design review', tone: 'warning' },
    { date: '2026-12-17', end: '2026-12-19', label: 'Brand sprint', tone: 'info' },
  ],
  legend: { warning: 'Review', info: 'Meeting' },
  listEvents: true,
  onChange: (value) => save(value),
});

PrizmDatePicker.attach(tripInput, tripButton, { mode: 'range', min: '2026-12-10' });
\`\`\`

Tones: \`accent\`, \`success\`, \`warning\`, \`danger\`, \`info\`, or any CSS color.

## Keyboard
The arrow keys move by a day or a week. Home and End go to the start and end of the week. Page Up and Page Down change the month, and with Shift they change the year. Enter or Space picks. In the popup, Escape closes it and returns focus to the button.

## Accessibility
- Each day's label reads the full date plus its events, for example "Monday, 14 December 2026, Design review". Colors are never the only signal.
- Today is marked \`aria-current="date"\`. Picked days are \`aria-selected\`, and disabled days are \`aria-disabled\`, so they stay focusable and are announced.
- A range cannot jump over a disabled day; picking across one starts a new range.
- The text field accepts typed dates ("2026-12-10" or "2026-12-10 to 2026-12-14"), so the popup is optional.`,
    },
  },
  {
    id: "interactive-svg-icon-system",
    title: "Interactive SVG Icon System",
    label: "Icon System - Prizm",
    category: 'component',
    description: "Customizable icon component with adjustable stroke width, dimensions, colors, animation states, and SVG export support.",
    tagline: "A prizm-icon element with 24 line icons and SVG export.",
    badge: 'Component · HTML/CSS/JS',
    priceCents: 500,
    priceDisplay: '$5',
    freeWithPro: true,
    runnableInIde: true,
    techStack: ['HTML5', 'CSS', 'Vanilla JS', 'WAI-ARIA'],
    tags: ["icons", "svg", "web-components", "export"],
    previewColors: ["#1B1B22", "#6E56B8", "#D9542B"],
    files: {
      "index.html": `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Interactive SVG Icon System</title>
</head>
<body>
<!-- Demo: the icon set with live size, stroke, color and animation controls -->
<main class="pz-demo">
  <h1>SVG icon system</h1>
  <p>One custom element, twenty-four line icons. Change them all at once, then copy or download any icon as SVG.</p>
  <form class="ic-controls" id="ic-controls">
    <label>Size (px)<input name="size" type="number" value="28" min="12" max="96"></label>
    <label>Stroke width<input name="stroke" type="number" value="2" min="0.5" max="4" step="0.25"></label>
    <fieldset>
      <legend>Color</legend>
      <div class="ic-swatches">
        <label><input type="radio" name="color" value="currentColor" checked> Text</label>
        <label><input type="radio" name="color" value="#6e56b8"> Purple</label>
        <label><input type="radio" name="color" value="#d9542b"> Ember</label>
        <label><input type="radio" name="color" value="#2a9d8f"> Teal</label>
      </div>
    </fieldset>
    <fieldset>
      <legend>Animation</legend>
      <div class="ic-swatches">
        <label><input type="radio" name="state" value="" checked> None</label>
        <label><input type="radio" name="state" value="spin"> Spin</label>
        <label><input type="radio" name="state" value="pulse"> Pulse</label>
        <label><input type="radio" name="state" value="bounce"> Bounce</label>
      </div>
    </fieldset>
  </form>
  <ul class="ic-grid" id="ic-grid"></ul>
  <p class="pz-visually-hidden" aria-live="polite" id="ic-status"></p>
</main>
</body>
</html>`,
      "styles.css": `/* Tokens: every color and font used below comes from here. Light by default, dark when the system asks. */
:root {
  --pz-bg: #f6f6f9;
  --pz-surface: #ffffff;
  --pz-raised: #ececf2;
  --pz-border: #d6d6df;
  --pz-text: #1b1b22;
  --pz-muted: #575764;
  --pz-accent: #6e56b8;
  --pz-on-accent: #ffffff;
  --pz-success: #1e7a4d;
  --pz-warning: #8a5a00;
  --pz-danger: #b4232f;
  --pz-info: #1d5fb8;
  --pz-focus: #6e56b8;
  --pz-radius: 8px;
  --pz-shadow: 0 10px 30px rgb(20 20 30 / 0.14);
  --pz-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --pz-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --pz-mono: ui-monospace, "Cascadia Code", Menlo, Consolas, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root {
    --pz-bg: #141419;
    --pz-surface: #1c1c24;
    --pz-raised: #272731;
    --pz-border: #3a3a47;
    --pz-text: #ececf1;
    --pz-muted: #a6a6b4;
    --pz-accent: #ab98e8;
    --pz-on-accent: #141419;
    --pz-success: #55c690;
    --pz-warning: #e3b450;
    --pz-danger: #f17e87;
    --pz-info: #7db2f6;
    --pz-focus: #ab98e8;
    --pz-shadow: 0 10px 30px rgb(0 0 0 / 0.45);
  }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body { margin: 0; font: 16px/1.5 var(--pz-font); background: var(--pz-bg); color: var(--pz-text); }
button, input, textarea { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--pz-focus); outline-offset: 2px; }
.pz-demo { max-width: 60rem; margin: 0 auto; padding: 32px 20px 48px; }
.pz-demo > h1 { margin: 0 0 4px; font-size: 1.5rem; line-height: 1.2; }
.pz-demo > p { margin: 0 0 24px; color: var(--pz-muted); }
.pz-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 14px;
  border: 1px solid var(--pz-border);
  border-radius: 6px;
  background: var(--pz-surface);
  color: var(--pz-text);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.pz-btn:hover { background: var(--pz-raised); }
.pz-btn:active { transform: translateY(1px); }
.pz-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
.pz-btn-small { min-height: 28px; padding: 2px 10px; font-size: 0.8125rem; }
.pz-btn-primary { background: var(--pz-accent); border-color: var(--pz-accent); color: var(--pz-on-accent); }
.pz-btn-primary:hover { background: var(--pz-accent); filter: brightness(1.08); }
.pz-btn-danger { background: var(--pz-danger); border-color: var(--pz-danger); color: var(--pz-surface); }
.pz-btn-danger:hover { background: var(--pz-danger); filter: brightness(1.08); }
.pz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

/* Icon element defaults: inherits text color, never shrinks in flex rows */
prizm-icon { display: inline-flex; flex: none; line-height: 0; vertical-align: middle; color: inherit; }
prizm-icon svg { display: block; }
prizm-icon[state="spin"] svg { animation: ic-spin 1s linear infinite; }
prizm-icon[state="pulse"] svg { animation: ic-pulse 1.2s ease-in-out infinite; }
prizm-icon[state="bounce"] svg { animation: ic-bounce 0.9s var(--pz-ease) infinite; }
@keyframes ic-spin { to { transform: rotate(1turn); } }
@keyframes ic-pulse { 50% { opacity: 0.35; transform: scale(0.9); } }
@keyframes ic-bounce { 40% { transform: translateY(-20%); } }
@media (prefers-reduced-motion: reduce) {
  prizm-icon[state] svg { animation: none !important; }
}
/* Demo layout */
.ic-controls { display: flex; flex-wrap: wrap; gap: 16px; align-items: end; margin-bottom: 20px; }
.ic-controls > label { display: grid; gap: 4px; font-size: 0.875rem; color: var(--pz-muted); }
.ic-controls input[type="number"] { width: 7rem; padding: 6px 8px; border: 1px solid var(--pz-border); border-radius: 6px; background: var(--pz-surface); }
.ic-controls fieldset { border: 1px solid var(--pz-border); border-radius: var(--pz-radius); padding: 6px 10px 8px; }
.ic-controls legend { font-size: 0.875rem; color: var(--pz-muted); padding: 0 4px; }
.ic-swatches { display: flex; flex-wrap: wrap; gap: 10px; }
.ic-swatches label { display: flex; gap: 4px; align-items: center; font-size: 0.875rem; }
.ic-swatches input { accent-color: var(--pz-accent); }
.ic-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.5rem), 1fr)); gap: 10px; }
.ic-grid li { display: grid; justify-items: center; gap: 8px; padding: 16px 8px 10px; background: var(--pz-surface); border: 1px solid var(--pz-border); border-radius: var(--pz-radius); }
.ic-grid code { font: 0.75rem var(--pz-mono); color: var(--pz-muted); }
.ic-grid div { display: flex; gap: 4px; }`,
      "app.js": `// Interactive SVG Icon System - Prizm
// <prizm-icon name="check" size="24" stroke="2" color="#6e56b8" state="spin" label="Done"></prizm-icon>
// PrizmIcons.register(name, svgInner), PrizmIcons.toSvg(name, options) and PrizmIcons.download(name, options).
(function () {
  // 24 x 24 line icons, drawn for this set. Each is the inner markup of the <svg>.
  const ICONS = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M5 19.5h14"/>',
    upload: '<path d="M12 16V5M7 9.5l5-5 5 5"/><path d="M5 19.5h14"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v5.5M14 11v5.5"/>',
    edit: '<path d="M14.5 5.5l4 4L9 19H5v-4z"/><path d="M12.5 7.5l4 4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    'arrow-right': '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
    'chevron-down': '<path d="M6 9.5l6 6 6-6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    loader: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 1.8-.9 1.4-2-.5-1.2.1-2.5 1.5-2.5H17a3.5 3.5 0 0 0 3.5-3.5C20.5 7.3 16.7 3.5 12 3.5z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
    droplet: '<path d="M12 3.5s-6 6.3-6 10.5a6 6 0 0 0 12 0c0-4.2-6-10.5-6-10.5z"/>',
  };

  const escapeAttr = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = (v, fallback, lo, hi) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
  };

  /** Adds or replaces an icon. inner: SVG markup drawn on a 24 x 24 grid with strokes, no fills. */
  function register(name, inner) {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Icon names are lowercase letters, digits and dashes');
    if (/<script|\\son\\w+=|javascript:/i.test(inner)) throw new Error('Icon markup cannot contain scripts or event handlers');
    ICONS[name] = inner;
    document.querySelectorAll(\`prizm-icon[name="\${name}"]\`).forEach((el) => el.render?.());
  }

  /** Standalone SVG text, ready to save as a file or paste into a design tool. */
  function toSvg(name, { size = 24, stroke = 2, color = 'currentColor', title } = {}) {
    const inner = ICONS[name];
    if (!inner) throw new Error(\`Unknown icon "\${name}"\`);
    const s = num(size, 24, 8, 512);
    const w = num(stroke, 2, 0.25, 6);
    const head = title ? \`<title>\${escapeAttr(title)}</title>\` : '';
    return \`<svg xmlns="http://www.w3.org/2000/svg" width="\${s}" height="\${s}" viewBox="0 0 24 24" fill="none" stroke="\${escapeAttr(color)}" stroke-width="\${w}" stroke-linecap="round" stroke-linejoin="round"\${title ? ' role="img"' : ' aria-hidden="true"'}>\${head}\${inner}</svg>\`;
  }

  function download(name, options = {}) {
    const blob = new Blob([toSvg(name, { ...options, color: options.color === 'currentColor' || !options.color ? '#000000' : options.color })], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = \`\${name}.svg\`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Decorative by default (hidden from screen readers); with a label it becomes an image with that name
  class PrizmIcon extends HTMLElement {
    static get observedAttributes() { return ['name', 'size', 'stroke', 'color', 'label']; }
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const name = this.getAttribute('name');
      if (!ICONS[name]) {
        this.innerHTML = '';
        return;
      }
      const label = this.getAttribute('label');
      this.innerHTML = toSvg(name, { size: this.getAttribute('size') || 24, stroke: this.getAttribute('stroke') || 2, color: this.getAttribute('color') || 'currentColor' });
      if (label) {
        this.setAttribute('role', 'img');
        this.setAttribute('aria-label', label);
      } else {
        this.removeAttribute('role');
        this.removeAttribute('aria-label');
        this.setAttribute('aria-hidden', 'true');
      }
      if (label) this.removeAttribute('aria-hidden');
    }
  }
  if (!customElements.get('prizm-icon')) customElements.define('prizm-icon', PrizmIcon);

  window.PrizmIcons = { register, toSvg, download, get names() { return Object.keys(ICONS); } };

  // Demo wiring
  const grid = document.getElementById('ic-grid');
  if (!grid) return;
  const form = document.getElementById('ic-controls');
  const status = document.getElementById('ic-status');
  grid.innerHTML = Object.keys(ICONS)
    .map((n) => \`<li><prizm-icon name="\${n}"></prizm-icon><code>\${n}</code><div><button type="button" class="pz-btn pz-btn-small" data-copy="\${n}" aria-label="Copy \${n} SVG">Copy</button><button type="button" class="pz-btn pz-btn-small" data-download="\${n}" aria-label="Download \${n}.svg">SVG</button></div></li>\`)
    .join('');
  const current = () => {
    const d = new FormData(form);
    return { size: d.get('size'), stroke: d.get('stroke'), color: d.get('color'), state: d.get('state') };
  };
  const apply = () => {
    const c = current();
    for (const icon of grid.querySelectorAll('prizm-icon')) {
      icon.setAttribute('size', c.size);
      icon.setAttribute('stroke', c.stroke);
      icon.setAttribute('color', c.color);
      if (c.state) icon.setAttribute('state', c.state);
      else icon.removeAttribute('state');
    }
  };
  form.addEventListener('input', apply);
  grid.addEventListener('click', async (e) => {
    const copy = e.target.closest('[data-copy]');
    const dl = e.target.closest('[data-download]');
    if (dl) download(dl.dataset.download, current());
    if (!copy) return;
    try {
      await navigator.clipboard.writeText(toSvg(copy.dataset.copy, current()));
      status.textContent = \`\${copy.dataset.copy} copied\`;
    } catch {
      status.textContent = 'Copying is blocked here; use the SVG button instead.';
    }
  });
  apply();
})();`,
      "README.md": `# Interactive SVG Icon System

A \`<prizm-icon>\` custom element with 24 line icons drawn on one grid. Size, stroke width, color and animation are attributes, and any icon can be exported as a standalone SVG file.

\`\`\`html
<script src="app.js"></script>
<link rel="stylesheet" href="styles.css">

<button><prizm-icon name="download"></prizm-icon> Export</button>
<prizm-icon name="loader" state="spin" label="Loading"></prizm-icon>
<prizm-icon name="heart" size="32" stroke="1.5" color="#d9542b"></prizm-icon>
\`\`\`

Icons: check, x, plus, minus, search, home, user, heart, star, bell, mail, calendar, download, upload, trash, edit, eye, lock, arrow-right, chevron-down, menu, loader, palette and droplet.

## Attributes
- \`size\`: pixels, default 24. \`stroke\`: width in grid units, default 2. \`color\`: any CSS color. The default, \`currentColor\`, follows the surrounding text.
- \`state\`: \`spin\`, \`pulse\` or \`bounce\`. Animation stops when the reader has reduced motion turned on.
- \`label\`: makes the icon an image with that accessible name. Without it the icon is decorative and hidden from screen readers, which is right when a text label sits next to it. An icon-only button needs a \`label\` or an \`aria-label\` on the button.

## Script
\`\`\`js
PrizmIcons.register('sparkle', '<path d="M12 4v4M12 16v4M4 12h4M16 12h4"/>');
PrizmIcons.toSvg('palette', { size: 48, stroke: 1.5, color: '#6e56b8', title: 'Palette' });
PrizmIcons.download('palette', { size: 48 }); // saves palette.svg
\`\`\`

Registered markup should be strokes on a 24 x 24 grid. Scripts and event handlers are refused.`,
    },
  },
];
