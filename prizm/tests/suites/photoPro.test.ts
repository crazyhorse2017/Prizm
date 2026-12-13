import { defaultEdits, isDefaultEdits, sanitizeEdits, groupEdited, resetGroup, newMask, MAX_MASKS, MAX_BRUSH_MASKS } from '../../src/utils/photoPro/edits.ts';
import { applyToneCurve } from '../../src/utils/photoPro/curves.ts';
import { BUILT_IN_PRESETS, applyPreset, decodePreset, encodePreset } from '../../src/utils/photoPro/presets.ts';
import { freeEditsLut, planHandoff } from '../../src/utils/photoPro/handoff.ts';
import { renderPhoto, DEFAULT_ADJUSTMENTS } from '../../src/utils/photoEditor.ts';
import { frameLayout } from '../../src/utils/photoPro/frame.ts';
import { autoLevelAngle } from '../../src/utils/photoPro/crop.ts';
import { computeWaveform, WAVEFORM_COLS, WAVEFORM_ROWS } from '../../src/utils/photoPro/histogram.ts';
import { createHistory, commit, undo, redo, canUndo, canRedo, currentEdits, jumpTo, HISTORY_LIMIT } from '../../src/utils/photoPro/history.ts';
import { sampleCurve, buildCurveTable, addCurvePoint, removeCurvePoint } from '../../src/utils/photoPro/curves.ts';
import { parseCubeLut, applyLut, bakeLut } from '../../src/utils/photoPro/lut.ts';
import { straightenScale, fitAspect, dragRect, clampRect, turnedSize } from '../../src/utils/photoPro/crop.ts';
import { computeHistogram, autoTone } from '../../src/utils/photoPro/histogram.ts';
import { LOOKS, lookLut, gradeFromPalette } from '../../src/utils/photoPro/looks.ts';
import { resolveKeyboardShortcut } from '../../src/utils/keyboardShortcuts.ts';
import { PORTAL_CRACK, PORTAL_CRACK_MS, PORTAL_HOLD_MS, PORTAL_REACH, PORTAL_WOBBLE, portalEdge, portalGlass, portalCloseAt, portalCloseMs, portalOpenAt, portalOpenMs, portalRadius } from '../../src/utils/comparePortal.ts';

const near = (a: number, b: number, eps = 1e-3) => Math.abs(a - b) <= eps;
function throwsLike(fn: () => unknown, re: RegExp): boolean {
  try {
    fn();
  } catch (err: any) {
    return re.test(String(err?.message));
  }
  return false;
}

export function register(test: any, assert: any): void {
  test('photo pro: default edits, groups and sanitizing a hostile file', () => {
    const e = defaultEdits();
    assert.equal(isDefaultEdits(e), true);
    e.light.exposure = 1.5;
    assert.equal(groupEdited(e, 'light'), true);
    assert.equal(groupEdited(e, 'color'), false);
    assert.equal(isDefaultEdits(resetGroup(e, 'light')), true);
    const bad = sanitizeEdits({
      light: { exposure: 99, contrast: 'x', shadows: NaN },
      curves: { rgb: [{ x: 2, y: -1 }, { x: 0.5, y: 0.5 }] },
      crop: { x: 0.9, w: 0.5, turns: 7.4 },
      look: { id: '<script>', strength: 400 },
      junk: { a: 1 },
    });
    assert.equal(bad.light.exposure, 5);
    assert.equal(bad.light.contrast, 0);
    assert.equal(bad.light.shadows, 0);
    assert.deepEqual(bad.curves.rgb, [{ x: 0.5, y: 0.5 }, { x: 1, y: 0 }]);
    assert.ok(bad.crop.x + bad.crop.w <= 1 + 1e-9, 'crop stays inside the photo');
    assert.equal(bad.crop.turns, 3);
    assert.equal(bad.look.id, 'none');
    assert.equal(bad.look.strength, 100);
    assert.equal((bad as any).junk, undefined);
    assert.deepEqual(sanitizeEdits(null), defaultEdits());
  });

  test('photo pro: history coalesces one drag, undoes, redoes and caps its length', () => {
    let h = createHistory(defaultEdits());
    const at = (ev: number) => {
      const e = defaultEdits();
      e.light.exposure = ev;
      return e;
    };
    h = commit(h, at(0.1), 'Exposure', 'light.exposure', 1000);
    h = commit(h, at(0.2), 'Exposure', 'light.exposure', 1100);
    h = commit(h, at(0.3), 'Exposure', 'light.exposure', 1200);
    assert.equal(h.entries.length, 2, 'one drag is one step');
    h = commit(h, at(0.5), 'Exposure', 'light.exposure', 5000);
    assert.equal(h.entries.length, 3, 'a later change of the same control is a new step');
    assert.equal(commit(h, at(0.5), 'Exposure', 'x', 9000), h, 'no-op commits are ignored');
    h = undo(h);
    assert.equal(currentEdits(h).light.exposure, 0.3);
    assert.equal(canRedo(h), true);
    h = redo(h);
    assert.equal(currentEdits(h).light.exposure, 0.5);
    h = undo(undo(h));
    h = commit(h, at(-1), 'Exposure', 'k', 20000);
    assert.equal(canRedo(h), false, 'a new edit drops the redo steps');
    assert.equal(jumpTo(h, 0).index, 0);
    assert.equal(canUndo(jumpTo(h, 0)), false);
    let big = createHistory(defaultEdits());
    for (let i = 1; i <= HISTORY_LIMIT + 20; i++) big = commit(big, at(i / 1000), 'Exposure', 'k' + i, i * 10000);
    assert.equal(big.entries.length, HISTORY_LIMIT);
    assert.equal(currentEdits(big).light.exposure, (HISTORY_LIMIT + 20) / 1000);
  });

  test('photo pro: curves are monotone, hit their points and fold master into channels', () => {
    const id = sampleCurve([{ x: 0, y: 0 }, { x: 1, y: 1 }]);
    assert.ok(near(id[128], 128 / 255));
    const pts = [{ x: 0, y: 0 }, { x: 0.25, y: 0.15 }, { x: 0.5, y: 0.6 }, { x: 0.75, y: 0.62 }, { x: 1, y: 1 }];
    const c = sampleCurve(pts, 1001);
    for (let i = 1; i < c.length; i++) assert.ok(c[i] >= c[i - 1] - 1e-6, 'never decreases');
    assert.ok(near(c[250], 0.15, 2e-3) && near(c[500], 0.6, 2e-3), 'passes through its points');
    const inverted = buildCurveTable({
      rgb: [{ x: 0, y: 1 }, { x: 1, y: 0 }],
      r: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
      g: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
      b: [{ x: 0, y: 0 }, { x: 1, y: 0.5 }],
    });
    assert.equal(inverted[0], 255);
    assert.equal(inverted[255 * 4], 0);
    assert.equal(inverted[2], 128, 'blue: master 0→1, then its own 1→0.5');
    let p = addCurvePoint([{ x: 0, y: 0 }, { x: 1, y: 1 }], { x: 0.5, y: 0.7 });
    assert.equal(p.length, 3);
    p = addCurvePoint(p, { x: 0.51, y: 0.4 });
    assert.equal(p.length, 3, 'a click near a point moves it');
    assert.ok(near(p[1].y, 0.4));
    assert.equal(removeCurvePoint(p, 0).length, 3, 'end points stay');
    assert.equal(removeCurvePoint(p, 1).length, 2);
  });

  test('photo pro: .cube LUTs parse, reject bad files and look colours up', () => {
    const cube = ['TITLE "Swap"', 'LUT_3D_SIZE 2', '# red fastest'];
    for (let b = 0; b < 2; b++) for (let g = 0; g < 2; g++) for (let r = 0; r < 2; r++) cube.push(`${b} ${g} ${r}`);
    const lut = parseCubeLut(cube.join('\n'));
    assert.equal(lut.title, 'Swap');
    assert.equal(lut.size, 2);
    const out = applyLut(lut, 1, 0.25, 0);
    assert.ok(near(out[0], 0) && near(out[1], 0.25) && near(out[2], 1), 'swaps red and blue');
    assert.ok(throwsLike(() => parseCubeLut('LUT_3D_SIZE 2\n0 0 0'), /Expected 8/));
    assert.ok(throwsLike(() => parseCubeLut('LUT_1D_SIZE 16'), /1D/));
    assert.ok(throwsLike(() => parseCubeLut('hello'), /LUT_3D_SIZE/));
    assert.ok(throwsLike(() => parseCubeLut('LUT_3D_SIZE 999'), /size/));
    const scaled = parseCubeLut('DOMAIN_MAX 2 2 2\nLUT_3D_SIZE 2\n' + Array(8).fill('2 0 1').join('\n'));
    assert.ok(near(scaled.data[0], 1) && near(scaled.data[2], 0.5), 'domain rescales to 0..1');
    const ident = bakeLut(9, (r, g, b) => [r, g, b]);
    const o = applyLut(ident, 0.3, 0.6, 0.9);
    assert.ok(near(o[0], 0.3) && near(o[1], 0.6) && near(o[2], 0.9), 'identity LUT is exact between lattice points');
  });

  test('photo pro: straighten never shows corners, crops keep their aspect and stay inside', () => {
    assert.equal(straightenScale({ w: 300, h: 200 }, 0), 1);
    const s = straightenScale({ w: 300, h: 200 }, 10);
    assert.ok(s < 1 && s > 0.7);
    const a = (10 * Math.PI) / 180;
    const W = 300 * s;
    const H = 200 * s;
    assert.ok(W * Math.cos(a) + H * Math.sin(a) <= 300 + 1e-6 && W * Math.sin(a) + H * Math.cos(a) <= 200 + 1e-6);
    assert.deepEqual(turnedSize({ w: 300, h: 200 }, 1), { w: 200, h: 300 });
    const sq = fitAspect({ x: 0, y: 0, w: 1, h: 1 }, 1, { w: 300, h: 200 });
    assert.ok(near(sq.w * 300, sq.h * 200), 'a 1:1 crop is square in pixels');
    assert.ok(near(sq.h, 1) && near(sq.x, (1 - sq.w) / 2));
    const c = clampRect({ x: -0.5, y: 0.9, w: 0.5, h: 0.5 });
    assert.deepEqual(c, { x: 0, y: 0.5, w: 0.5, h: 0.5 });
    const moved = dragRect({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 'move', 0.9, 0, 0, { w: 100, h: 100 });
    assert.ok(near(moved.x, 0.5), 'moving stops at the edge');
    const se = dragRect({ x: 0.1, y: 0.1, w: 0.4, h: 0.4 }, 'se', 0.2, 0.05, 1, { w: 100, h: 100 });
    assert.ok(near(se.w, se.h) && near(se.x, 0.1) && near(se.y, 0.1), 'corner drag keeps 1:1 and the opposite corner');
    const tiny = dragRect({ x: 0.1, y: 0.1, w: 0.4, h: 0.4 }, 'w', 0.9, 0, 0, { w: 100, h: 100 });
    assert.ok(tiny.w >= 0.02 - 1e-9);
  });

  test('photo pro: histogram counts and auto tone pull a dark photo up', () => {
    const dark = new Uint8ClampedArray(100 * 4);
    for (let i = 0; i < 100; i++) dark.set([20 + (i % 30), 20 + (i % 30), 20 + (i % 30), 255], i * 4);
    dark.set([255, 255, 255, 255], 0);
    const h = computeHistogram(dark);
    assert.equal(h.total, 100);
    assert.equal(h.clippedHigh, 1);
    assert.equal(h.r[255], 1);
    const auto = autoTone(h);
    assert.ok(auto.exposure > 0.5, 'brightens');
    assert.ok(auto.contrast >= 0 && auto.blacks <= 0 && auto.whites >= 0);
    assert.deepEqual(autoTone(computeHistogram(new Uint8ClampedArray(0))), { exposure: 0, whites: 0, blacks: 0, contrast: 0 });
  });

  test('compare portal: starts closed, ends fully open, and its wobbly edge clears every corner', () => {
    assert.equal(portalRadius(0, 400, 300, 1, 0), 0);
    assert.ok(portalRadius(1, 400, 300, 2, 0) >= 250, 'full open reaches the corners');
    assert.equal(portalGlass(0), 0);
    assert.equal(portalGlass(1), 0, 'no glass left once the original fills the frame');
    assert.ok(portalGlass(0.4) === 1);
    let lo = Infinity;
    let hi = 0;
    for (let a = 0; a < Math.PI * 2; a += 0.01) for (const ph of [0, 1.3, 4]) {
      lo = Math.min(lo, portalEdge(a, ph));
      hi = Math.max(hi, portalEdge(a, ph));
    }
    assert.ok(hi <= 1 + PORTAL_WOBBLE + 1e-9 && lo >= 1 - PORTAL_WOBBLE - 1e-9, 'wobble stays in its band');
    assert.ok(PORTAL_REACH * lo >= 1, 'at full reach even the inward wobble covers the corners');
    // Crack, hold, open.
    assert.equal(portalOpenAt(0), 0);
    assert.equal(portalOpenAt(PORTAL_CRACK_MS + 1), PORTAL_CRACK);
    assert.equal(portalOpenAt(PORTAL_CRACK_MS + PORTAL_HOLD_MS - 1), PORTAL_CRACK);
    assert.ok(portalOpenAt(PORTAL_CRACK_MS + PORTAL_HOLD_MS + 60) > PORTAL_CRACK);
    // Closing mirrors opening: same total length, holds at the crack, ends shut.
    assert.equal(portalCloseMs(1), portalOpenMs(0));
    assert.equal(portalCloseAt(0, 1), 1);
    const holdStart = portalCloseMs(1) - PORTAL_CRACK_MS - PORTAL_HOLD_MS;
    assert.equal(portalCloseAt(holdStart + 10, 1), PORTAL_CRACK);
    assert.equal(portalCloseAt(portalCloseMs(1), 1), 0);
    assert.ok(portalCloseAt(10, 0.05) < 0.05 && portalCloseMs(0.05) < PORTAL_CRACK_MS);
    assert.equal(portalOpenAt(portalOpenMs()), 1);
    // Re-pressed while mostly open, it skips the crack and hold.
    assert.ok(portalOpenAt(10, 0.6) > 0.6);
    assert.equal(portalOpenAt(portalOpenMs(0.6), 0.6), 1);
  });

  test('photo pro: site shortcuts step aside inside the editor, except ? and Esc', () => {
    const inside = { tagName: 'DIV', closest: (sel: string) => (sel === '[data-photo-pro]' ? {} : null) };
    const outside = { tagName: 'DIV', closest: () => null };
    assert.equal(resolveKeyboardShortcut({ key: 'c', target: inside }), null);
    assert.equal(resolveKeyboardShortcut({ key: '1', target: inside }), null);
    assert.deepEqual(resolveKeyboardShortcut({ key: '?', target: inside }), { action: 'OPEN_SHORTCUTS' });
    assert.deepEqual(resolveKeyboardShortcut({ key: 'Escape', target: inside }), { action: 'CLOSE_OVERLAY' });
    assert.deepEqual(resolveKeyboardShortcut({ key: 'c', target: outside }), { action: 'COPY_HEX' });
  });

  test('photo pro: looks bake valid LUTs, names are unique, palettes become a grade', () => {
    const ids = new Set(LOOKS.map((l) => l.id));
    assert.equal(ids.size, LOOKS.length);
    for (const l of LOOKS) {
      const lut = lookLut(l.id) as any;
      assert.equal(lut.size, 17);
      assert.ok(lut.data.every((v) => v >= 0 && v <= 1 && Number.isFinite(v)), l.id + ' stays in range');
    }
    assert.equal(lookLut('none'), null);
    const mono = lookLut('lampblack') as any;
    const m = applyLut(mono, 0.8, 0.2, 0.4);
    assert.ok(near(m[0], m[1], 1e-6) && near(m[1], m[2], 1e-6), 'black and white is grey');
    const g = gradeFromPalette(['#0b1f4a', '#c8743a', '#f4e9c8']) as any;
    assert.ok(g.shadows.hue > 200 && g.shadows.hue < 240, 'navy tints the shadows');
    assert.ok(g.midtones.hue > 15 && g.midtones.hue < 40, 'orange the midtones');
    assert.ok(g.highlights.amount <= 60 && g.shadows.amount > 0);
    assert.equal(gradeFromPalette([]), null);
  });

  test('photo pro: sanitizing clamps develop fields, masks and frame text', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ ...newMask(i % 2 ? 'brush' : 'radial', 'm' + i), amount: 500 }));
    const e = sanitizeEdits({
      detail: { sharpenRadius: 99, noise: -5 },
      effects: { leakShape: 'nope', leakAngle: 999, vignetteRoundness: -400 },
      grade: { shadows: { hue: 30, amount: 20, lum: 300 }, blending: -1 },
      masks: many,
      frame: { border: 'instant', color: 'red', width: 50, texts: Array.from({ length: 30 }, () => ({ text: 'x'.repeat(500), size: 99 })) },
      seed: 1e9,
    });
    assert.equal(e.detail.sharpenRadius, 3);
    assert.equal(e.detail.noise, 0);
    assert.equal(e.effects.leakShape, 'edge');
    assert.equal(e.effects.leakAngle, 360);
    assert.equal(e.effects.vignetteRoundness, -100);
    assert.equal(e.grade.shadows.lum, 100);
    assert.equal(e.grade.blending, 0);
    assert.ok(e.masks.length <= MAX_MASKS, 'mask count capped');
    assert.ok(e.masks.filter((m) => m.type === 'brush').length <= MAX_BRUSH_MASKS, 'brush masks capped');
    assert.ok(e.masks.every((m) => m.amount <= 100));
    assert.equal(e.frame.border, 'instant');
    assert.ok(/^#[0-9A-F]{6}$/i.test(e.frame.color), 'bad colour replaced');
    assert.equal(e.frame.width, 20);
    assert.ok(e.frame.texts.length <= 12 && e.frame.texts.every((t) => t.text.length <= 200 && t.size <= 20));
    assert.ok(e.seed >= 0 && e.seed <= 9999);
    const seeded = defaultEdits();
    seeded.seed = 42;
    assert.equal(isDefaultEdits(seeded), true, 'a new seed alone is not an edit');
  });

  test('photo pro: the parametric tone curve stays monotone and pinned at the ends', () => {
    const t = defaultEdits().tone;
    const base = Array.from({ length: 256 }, (_, i) => i / 255);
    for (const k of ['highlights', 'lights', 'darks', 'shadows'] as const) {
      for (const amt of [-100, 100]) {
        const out = applyToneCurve(base.slice(), { ...t, [k]: amt });
        for (let i = 1; i < 256; i++) assert.ok(out[i] >= out[i - 1] - 1e-9, `${k} ${amt} monotone at ${i}`);
        assert.ok(near(out[0], 0, 0.02) && near(out[255], 1, 0.02), `${k} ${amt} keeps black and white`);
      }
    }
    const lifted = applyToneCurve(base.slice(), { ...t, darks: 100 });
    assert.ok(lifted[64] > base[64] + 0.02, 'darks lift the dark quarter');
  });

  test('photo pro: presets round-trip as text and leave crop, masks and frame alone', () => {
    const p = BUILT_IN_PRESETS[0];
    const back = decodePreset('look at this: ' + encodePreset(p)) as any;
    assert.equal(back.name, p.name);
    assert.equal(back.edits.light.exposure, p.edits.light.exposure);
    assert.equal(decodePreset('prizm-preset:!!!'), null);
    assert.equal(decodePreset('hello'), null);
    const cur = defaultEdits();
    cur.crop.angle = 4;
    cur.masks = [newMask('radial', 'r')];
    cur.frame.border = 'white';
    const out = applyPreset(cur, p);
    assert.equal(out.crop.angle, 4);
    assert.equal(out.masks.length, 1);
    assert.equal(out.frame.border, 'white');
    assert.equal(out.light.exposure, p.edits.light.exposure);
  });

  test('photo pro: Open in Pro carries colour edits as a LUT that matches the free editor', () => {
    const state = {
      adjustments: { ...DEFAULT_ADJUSTMENTS, exposure: 30, brightness: 12, contrast: 25, saturation: -20, hue: 18, temperature: 40, tint: -15, sepia: 20 },
      filter: 'retro',
      effect: 'none',
    };
    assert.equal(planHandoff(state), 'lut');
    assert.equal(planHandoff({ ...state, adjustments: { ...DEFAULT_ADJUSTMENTS }, filter: 'none' }), 'none');
    assert.equal(planHandoff({ ...state, effect: 'vhs' }), 'bake', 'effects depend on position');
    assert.equal(planHandoff({ ...state, filter: 'noir' }), 'bake', 'a filter vignette depends on position');
    assert.equal(planHandoff({ ...state, adjustments: { ...state.adjustments, sharpen: -10 } }), 'bake');
    // Every colour the free editor renders, the LUT reproduces within a level or two.
    const lut = freeEditsLut(state);
    const n = 600;
    const data = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) data.set([(i * 37) % 256, (i * 91 + 40) % 256, (i * 13 + 200) % 256, 255], i * 4);
    const want = renderPhoto({ width: n, height: 1, data }, state).data;
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const got = applyLut(lut, data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255);
      for (let c = 0; c < 3; c++) worst = Math.max(worst, Math.abs(got[c] * 255 - want[i * 4 + c]));
    }
    assert.ok(worst <= 2, 'LUT matches the free editor, worst ' + worst.toFixed(2) + ' levels');
  });

  test('photo pro: frames fit their format and keep the photo inside', () => {
    const f = defaultEdits().frame;
    const none = frameLayout({ w: 400, h: 300 }, f);
    assert.deepEqual(none.canvas, { w: 400, h: 300 });
    const post = frameLayout({ w: 400, h: 300 }, { ...f, border: 'white', format: '4:5', width: 5 });
    assert.ok(near(post.canvas.w / post.canvas.h, 0.8, 0.01), '4:5 card');
    assert.ok(post.photo.x >= 0 && post.photo.y >= 0 && post.photo.x + post.photo.w <= post.canvas.w && post.photo.y + post.photo.h <= post.canvas.h);
    const instant = frameLayout({ w: 300, h: 300 }, { ...f, border: 'instant', width: 5 });
    assert.ok(instant.canvas.h - instant.photo.y - instant.photo.h > instant.photo.y, 'instant frames have a deeper bottom edge');
  });

  test('photo pro: auto level finds a tilted horizon and the waveform counts every pixel', () => {
    const w = 200;
    const h = 120;
    const px = new Uint8Array(w * h * 4);
    const tilt = Math.tan((3 * Math.PI) / 180);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = y > 60 + (x - 100) * tilt ? 40 : 220;
        px.set([v, v, v, 255], (y * w + x) * 4);
      }
    const a = autoLevelAngle(px, w, h);
    // The line falls to the right, so the straighten angle that levels it is negative (see frameToSource in renderer.ts).
    assert.ok(Math.abs(a + 3) <= 0.6, 'levels a 3 degree tilt, got ' + a);
    const flat = new Uint8Array(w * h * 4).fill(128);
    assert.equal(autoLevelAngle(flat, w, h), 0, 'no lines, no change');
    const wf = computeWaveform(px, w, h);
    assert.equal(wf.length, WAVEFORM_COLS * WAVEFORM_ROWS);
    assert.equal(wf.reduce((s, v) => s + v, 0), w * h);
  });
}
