import {
  ADJUSTMENT_CONTROLS,
  DEFAULT_ADJUSTMENTS,
  PHOTO_EFFECTS,
  PHOTO_FILTERS,
  generatePlaceholderPhoto,
  hasEdits,
  isDefaultAdjustments,
  renderPhoto,
} from '../../src/utils/photoEditor.ts';

function solid(width: number, height: number, rgb: number[]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = rgb[0];
    data[i + 1] = rgb[1];
    data[i + 2] = rgb[2];
    data[i + 3] = 255;
  }
  return { data, width, height };
}

function state(overrides: any = {}) {
  return {
    adjustments: { ...DEFAULT_ADJUSTMENTS, ...(overrides.adjustments || {}) },
    filter: overrides.filter || 'none',
    effect: overrides.effect || 'none',
    effectStrength: overrides.effectStrength,
  };
}

function diff(a: any, b: any): number {
  let t = 0;
  for (let i = 0; i < a.data.length; i += 4) t += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
  return t;
}

export function register(test: any, assert: any): void {
  test('photo editor: defaults leave the photo untouched and never mutate the source', () => {
    const src = generatePlaceholderPhoto(40, 30);
    const before = Array.from(src.data);
    const out = renderPhoto(src, state());
    assert.deepEqual(Array.from(out.data), before);
    assert.notEqual(out.data, src.data);
    renderPhoto(src, state({ filter: 'vivid', effect: 'painting', adjustments: { contrast: 50 } }));
    assert.deepEqual(Array.from(src.data), before, 'source buffer unchanged');
    assert.equal(isDefaultAdjustments({ ...DEFAULT_ADJUSTMENTS }), true);
    assert.equal(hasEdits(state()), false);
    assert.equal(hasEdits(state({ filter: 'noir' })), true);
    assert.equal(hasEdits(state({ adjustments: { tint: 5 } })), true);
  });

  test('photo editor: adjustments move colors in the expected direction', () => {
    const mid = solid(4, 4, [120, 90, 60]);
    const px = (s: any) => Array.from(renderPhoto(mid, s).data.slice(0, 3));
    const [r0, g0, b0] = [120, 90, 60];

    const brighter = px(state({ adjustments: { brightness: 50 } }));
    assert.ok(brighter[0] > r0 && brighter[1] > g0 && brighter[2] > b0, 'brightness raises all channels');
    const exposed = px(state({ adjustments: { exposure: -50 } }));
    assert.ok(exposed[0] < r0, 'negative exposure darkens');

    const grey = px(state({ adjustments: { saturation: -100 } }));
    assert.ok(Math.abs(grey[0] - grey[1]) <= 1 && Math.abs(grey[1] - grey[2]) <= 1, 'saturation -100 is grey');

    const warm = px(state({ adjustments: { temperature: 80 } }));
    assert.ok(warm[0] > r0 && warm[2] < b0, 'warm = more red, less blue');
    const green = px(state({ adjustments: { tint: 80 } }));
    assert.ok(green[1] > g0, 'positive tint is greener');

    const fullHue = px(state({ adjustments: { hue: 180 } }));
    assert.ok(fullHue[2] > fullHue[0], 'hue 180 flips orange toward blue');

    const contrast = px(state({ adjustments: { contrast: 80 } }));
    assert.ok(contrast[0] < r0 && contrast[2] < b0, 'contrast pushes dark values darker');

    const sepia = px(state({ adjustments: { sepia: 100 } }));
    assert.ok(sepia[0] >= sepia[1] && sepia[1] >= sepia[2], 'sepia is warm brown');

    assert.equal(ADJUSTMENT_CONTROLS.length, 9);
  });

  test('photo editor: effect strength 0 changes nothing, and more strength changes more', () => {
    const src = generatePlaceholderPhoto(120, 90);
    for (const e of PHOTO_EFFECTS) {
      if (e.id === 'none') continue;
      const off = diff(src, renderPhoto(src, state({ effect: e.id, effectStrength: 0 })));
      const low = diff(src, renderPhoto(src, state({ effect: e.id, effectStrength: 20 })));
      const std = diff(src, renderPhoto(src, state({ effect: e.id })));
      const high = diff(src, renderPhoto(src, state({ effect: e.id, effectStrength: 100 })));
      assert.equal(off, 0, `${e.id} at 0 leaves the photo alone`);
      assert.ok(low < std, `${e.id} grows with strength (${low} < ${std})`);
      // Past the standard look halftone's dots get bigger, not denser, so it differs rather than adds.
      if (e.id === 'halftone') assert.ok(high !== std, 'halftone changes past 50');
      else assert.ok(std < high, `${e.id} grows past 50 (${std} < ${high})`);
    }
    // Missing strength is the standard look.
    assert.equal(diff(renderPhoto(src, state({ effect: 'water' })), renderPhoto(src, state({ effect: 'water', effectStrength: 50 }))), 0);
  });

  test('photo editor: every filter and effect renders a same-size, opaque image', () => {
    const src = generatePlaceholderPhoto(48, 36);
    for (const f of PHOTO_FILTERS) {
      const out = renderPhoto(src, state({ filter: f.id }));
      assert.equal(out.width, 48);
      assert.equal(out.height, 36);
      assert.equal(out.data.length, src.data.length);
      for (let i = 3; i < out.data.length; i += 4) assert.equal(out.data[i], 255, `${f.id} keeps alpha`);
    }
    for (const e of PHOTO_EFFECTS) {
      const out = renderPhoto(src, state({ effect: e.id }));
      assert.equal(out.data.length, src.data.length, `${e.id} keeps size`);
    }
    assert.equal(PHOTO_FILTERS.length, 19);
    assert.equal(PHOTO_EFFECTS.length, 8);
    // Sharpen and blur both run without changing size.
    assert.equal(renderPhoto(src, state({ adjustments: { sharpen: 100 } })).data.length, src.data.length);
    assert.equal(renderPhoto(src, state({ adjustments: { sharpen: -100 } })).data.length, src.data.length);
  });

  test('photo editor: filters and effects do what their names say', () => {
    const negative = renderPhoto(solid(2, 2, [10, 200, 30]), state({ filter: 'negative' }));
    assert.deepEqual(Array.from(negative.data.slice(0, 3)), [245, 55, 225]);

    const noir = renderPhoto(solid(2, 2, [200, 40, 40]), state({ filter: 'moon' }));
    assert.ok(Math.abs(noir.data[0] - noir.data[1]) <= 1, 'moon is black and white');

    const poster = renderPhoto(generatePlaceholderPhoto(40, 40), state({ effect: 'posterize' }));
    const levels = new Set<number>();
    for (let i = 0; i < poster.data.length; i += 4) levels.add(poster.data[i]);
    assert.ok(levels.size <= 4, `posterize uses at most 4 levels per channel (got ${levels.size})`);

    // Pixelate makes square blocks of one color.
    const pix = renderPhoto(generatePlaceholderPhoto(90, 90), state({ effect: 'pixelate' }));
    assert.deepEqual(Array.from(pix.data.slice(0, 3)), Array.from(pix.data.slice(4, 7)));

    // Halftone leaves paper-colored background between dots.
    const half = renderPhoto(solid(80, 80, [200, 30, 30]), state({ effect: 'halftone' }));
    let paper = 0;
    for (let i = 0; i < half.data.length; i += 4) if (half.data[i] === 246 && half.data[i + 2] === 233) paper++;
    assert.ok(paper > 0, 'halftone has gaps between dots');
  });

  test('photo editor: placeholder photo is deterministic, colorful, and fully opaque', () => {
    const a = generatePlaceholderPhoto(60, 40);
    const b = generatePlaceholderPhoto(60, 40);
    assert.deepEqual(Array.from(a.data), Array.from(b.data));
    assert.equal(a.width, 60);
    assert.equal(a.height, 40);
    let redish = 0;
    let bluish = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      assert.equal(a.data[i + 3], 255);
      if (a.data[i] > a.data[i + 2] + 60) redish++;
      if (a.data[i + 2] > a.data[i] + 60) bluish++;
    }
    assert.ok(redish > 100 && bluish > 50, 'warm and cool regions both present');
  });
}
