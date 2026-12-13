# Photo Editor Pro: plan (2026-12-12, planning only, nothing built)

## Source

`C:\Users\Ghost\Downloads\expanded photo editor.zip`, which the owner is extracting by hand. It holds:

- `index.html` (4 MB), "Brightloom": one page with one minified script that looks Vue-built, two stylesheets, and five Google fonts (Inter, Playfair Display, Caveat, Courier Prime, Archivo). Its code mentions crop, healing and cloning, brushes and masks, curves, a histogram, HSL, LUTs, RAW, undo, export, three.js/WebGL, localStorage and IndexedDB.
- `lib/flashraw/`: a RAW decoder under MIT. It has `flashraw.wasm` and `flashraw_simd.wasm` (about 3.8 MB each), bindings and a worker.
- `thumb.png`: a preview image.

**Origin:** the owner remixed it from Robert Bye's claude.ai artifact "Vignette – Professional photo editor". Its description: "desktop and mobile photo editor supporting all image formats including RAW, with custom presets and film effects". It is a reference only (Settled 1).

## Decisions (owner, 2026-12-12)

1. **Written from scratch** as React and TSX components with engine modules in `src/utils/`. Brightloom is only an example of what a full editor does (see Settled 1).
2. **Two editors.** The existing Photo Editor (`/design/photo-editor`, `utils/photoEditor.ts`) stays as the free, cross-platform version. The new one is paid and desktop-only. It needs the Design plan (Settled 2).
3. **Every Brightloom feature goes in:** adjustments, curves, HSL, histogram, crop, brushes, masks, healing and cloning, LUTs, presets and film effects, RAW, layers, undo and redo, export.
4. **RAW: yes.** flashraw loads lazily, only when a RAW file is opened, and is credited on `/credits` (MIT).
   - The security headers (`public/_headers`) need `'wasm-unsafe-eval'` in `script-src`, plus `'self'` and `blob:` in `worker-src`.
5. **three.js: yes,** as an npm dependency, and it's preferred.
6. **AI** uses Prizm AI through the Worker, never the browser. The owner may move to a stronger, image-capable model, since the default `gemini-3.8-flash` handles text and can't edit pixels. Choose the model from Google's current docs at build time, not from memory, and set it with a variable (not hard-coded). Paid only, and it uses AI credits.
7. **Look:** fully restyled to Prizm's Grid look: `tokens.css`, Radio Canada fonts, and no native controls (`CustomSlider`, `CustomSelect`, `ColorPickerModal`). Brightloom's five fonts survive only as choices in the text tool (Google Fonts is already allowed by the CSP).
8. **Desktop only:** it opens at widths of 1024 px or more with a fine pointer. Smaller screens get a short note and a link to the free editor.
9. **Projects:** saved to the Prizm account and listed on a new page, **Projects**, at `/design/projects`. It lives only in Design Studio: `/color` has Saved Palettes and `/dev` has Library.
   - It needs a migration (a `photo_projects` table: id, user, name, timestamps, edit-stack JSON, thumbnail key).
   - Images go in R2. CLAUDE.md allows it since 2026-12-10: a private bucket, read only through Worker-checked access.
   - Register the route in PrizmContext, App, `seoPages` (noindex), the sitemap rule, the topbar and the admin page-lock list. `verify_repo.py`'s route count goes up by one or two.
10. **Export** uses the shared Export dialog, with files named `[photo name]-edited.png`. Formats are PNG, JPEG and WebP, with a quality setting.
11. **Color tools, to start:**
    - an eyedropper that sets the active color;
    - "Extract palette" from the photo (`imageQuantizer.ts` already exists);
    - apply a saved palette as a color grade.

    The owner will add more later. Design Preview isn't one of them, because it previews webpage palettes.
12. **Shortcuts:** a full Photoshop-style set that doesn't clash with the global ones in `utils/keyboardShortcuts.ts`.
    - The global ones are 1–9, `,`, `?`, C, S, P, M, R, `[`, `]`, `-`, `=`, T and Esc.
    - Recommended: the editor's keys apply only while the editor canvas has focus. There they replace the global single-letter keys, so Photoshop's `[` and `]` for brush size and B, V, C (crop), S (clone) and so on work. Only `?` and Esc stay global.
    - They're listed as their own group, "Photo Editor Pro", in the Keyboard Controls window. Ask the owner whether they'd rather have keys that never reuse a global letter.
13. **No phases:** build the whole thing after the owner's credits reset (about two hours after this was written).

## Settled (owner, 2026-12-12)

1. **Built from scratch.** The zip only shows the kind of logic a full editor needs. No Brightloom code, names, assets or layout go into Prizm, and nothing is copied or ported. flashraw is a separate MIT library, used as-is with credit.
2. **Design plan.** The editor, Projects, RAW, LUTs and AI tools need the Design plan (or Prizm Full); see `2026-12-12-product-plans-design.md`. Gate with `hasProduct(entitlements, 'design')` in the UI and the Worker (the plans shipped 2026-12-13). Free users keep the current Photo Editor.
3. **AI model:** chosen at build time from Google's current image-capable models, then priced in AI credits per edit.

## Build checklist (for the session that builds it)

- Skim the extracted app only to list the kinds of tools a full editor needs. Design and write every tool, preset and film effect fresh for Prizm.
- Use erasable TypeScript only. Keep the engine in `src/utils/photoPro/*` with a test suite in `tests/suites/` (curves, HSL, LUT parsing, crop math, undo stack).
- Run `typecheck.py`, `verify_repo.py` and `run_js_tests.py all`. Then check it in the browser at 1280 and 1920 wide, and confirm the desktop-only note shows on a phone.
- Add an Updates entry, a spec note, and a CREDITS line for flashraw.

## Status (2026-12-13)

**Built** (slice 1, then the Develop pass). The feature list came from the 97 reference screenshots, used only as a checklist:
- **Develop:** light; color with Pick a neutral and As shot; a tone curve with region sliders (highlights, lights, darks, shadows and three splits); the color mixer; grading with luminance per wheel and blending; detail (texture, clarity, dehaze, sharpening with radius, detail and masking, luminance and color noise reduction); lens corrections (distortion, vignetting, purple and green defringe).
- **Effects:**
  - vignette with midpoint, roundness and feather;
  - grain with size and roughness;
  - optics: fringing, halation, bloom, diffusion and glow;
  - film damage: dust and scratches;
  - a light leak with five shapes and three blends;
  - tilt-shift and motion blur;
  - Vary, which reseeds the random parts.
- **Masks:** linear, radial, brush, luminance range and color range, eight per photo and four of them brush masks. Each has invert, amount and 16 local adjustments, plus on-photo handles, brush painting (paint, erase, size, feather, flow) and a red overlay.
- **Crop:** 5:4 and 2:3, vertical and horizontal perspective, and Auto level (a structure-tensor horizon finder).
- **Frame:** six borders, five formats (including 4:5 post and 9:16 story), a date stamp and up to 12 draggable text layers. It is drawn over the live photo and composited on export.
- **Presets:** five built in; your own are saved in this browser when preference cookies are allowed. Presets can be shared as a `prizm-preset:` text line.
- **History tab:** snapshots per photo; copy and paste of the develop settings (Ctrl+Shift+C and Ctrl+Shift+V).
- **Histogram:** a waveform view, plus a pixel readout (hex, RGB and HSL).
- **Open in Pro**, from the free editor, arrives looking the same as it did there. Colour-only edits travel as a 65-point LUT on the untouched original: the look "From Photo Editor", whose strength stays adjustable, with Before/After showing the real original. Blur, sharpen, effects and filter vignette or grain depend on position, so with those everything is baked in. The handoff is kept on the device in IndexedDB for an hour, so reloading Pro reopens the photo.

**Deferred**, from the screenshots:
- **Library:** library and culling (flags, stars, compare), and Projects (these wait on the `prizm-photos` R2 bucket).
- **Retouching:** healing, clone and remove; touch-to-adjust; paint with light.
- **Modes:** soft proofing; a Simple mode.
- **AI:** the AI assistant and "match a vibe"; sky, subject, skin, object and select-by-description masks; refine, snap and shift edge on masks.
- **Output:** carousel or multi-image posts; an edit replay video; RAW through flashraw.
