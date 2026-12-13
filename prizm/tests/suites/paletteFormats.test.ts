import { buildGradientCardImage, paletteGradientConfig } from '../../src/utils/gradientExport.ts';
import { BUNDLE_FORMATS, buildLibraryBundle, cleanBundleFormats } from '../../src/utils/bundleFormats.ts';
import { resolveNextSessionPreferences } from '../../src/utils/siteStateHelpers.ts';
import { COLOR_CATALOG, nearestCatalogName } from '../../src/data/colorCatalog.ts';
import { buildColorCardImage, buildColorDesktopWallpaper, buildColorPhoneWallpaper, buildColorStoryImage, formatColorCss, formatColorValuesText } from '../../src/utils/paletteImages.ts';
import { formatTailwindThemeExport, formatW3cTokensJson } from '../../src/utils/exportHelpers.ts';
import {
  buildAcoFile,
  buildAseFile,
  buildPdfSwatches,
  buildProcreateSwatches,
  formatCssInJsExport,
  formatSketchPalette,
  formatStyleDictionaryJson,
  formatTailwindV3Config,
  formatTokensStudioJson,
  namedColors,
} from '../../src/utils/paletteFormats.ts';

const P = ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];
const ascii = (b: Uint8Array, from: number, len: number) => String.fromCharCode(...Array.from(b.slice(from, from + len)));

export function register(test: any, assert: any): void {
  test('library bundle: defaults, a folder per palette, every format builds', () => {
    assert.deepEqual(cleanBundleFormats(undefined), ['css', 'tailwind', 'png', 'pdf']);
    assert.deepEqual(cleanBundleFormats(['pdf', 'nope', 'css']), ['pdf', 'css']);
    assert.deepEqual(cleanBundleFormats(['nope']), ['css', 'tailwind', 'png', 'pdf']);
    const all = BUNDLE_FORMATS.map((f) => f.id);
    assert.equal(all.length, 36);
    ['Images and print', 'Code', 'Design tokens', 'Design apps'].forEach((g) =>
      assert.equal(BUNDLE_FORMATS.filter((f) => f.group === g).length, 9, g)
    );
    assert.equal(new Set(BUNDLE_FORMATS.map((f) => f.file)).size, 36);
    const files = buildLibraryBundle(
      [{ name: 'Ocean', colors: ['#0B0F19', '#65BFA5', '#F4A261'] }, { name: 'Ocean', colors: ['#111111', '#EEEEEE'] }],
      all
    );
    assert.equal(files.length, 36 * 2 + 1);
    assert.ok(files.some((f) => f.name === 'prizm-library/ocean-2/ocean-2-adobe.ase'));
    files.forEach((f) => assert.ok(f.content.length > 0, f.name));
    const png = files.find((f) => f.name === 'prizm-library/ocean/ocean-swatches.png');
    assert.deepEqual(Array.from((png && png.content as Uint8Array) || []).slice(0, 4), [0x89, 0x50, 0x4e, 0x47]);
    assert.deepEqual(resolveNextSessionPreferences({ bundleFormats: ['css', 7 as any] } as any).bundleFormats, ['css']);
  });

  test('catalog names: exact hex wins, near-black stays dark, colors never change', () => {
    const item = COLOR_CATALOG[10];
    assert.ok(nearestCatalogName(item.hex) === item.name, 'an exact catalog hex returns its own name');
    assert.ok(nearestCatalogName(item.hex.toLowerCase()) === item.name, 'case does not matter');
    const darkest = COLOR_CATALOG.reduce((a, b) => (parseInt(a.hex.slice(1), 16) < parseInt(b.hex.slice(1), 16) ? a : b));
    const blackName = nearestCatalogName('#000000');
    const black = COLOR_CATALOG.find((c) => c.name === blackName);
    assert.ok(!!black && parseInt(black.hex.slice(1, 3), 16) < 60 && parseInt(black.hex.slice(5, 7), 16) < 80, `#000000 lands on a near-black (${blackName} ${black && black.hex}), darkest is ${darkest.hex}`);
    assert.ok(nearestCatalogName('nope') === 'Color', 'bad input falls back');
    const svgFiles = buildLibraryBundle([{ name: 'Mono', colors: ['#000000', '#FFFFFF'] }], ['svg']);
    const svg = String(svgFiles.find((f) => f.name.endsWith('.svg'))?.content);
    assert.ok(svg.includes(blackName) && svg.includes('#000000'), 'the SVG sheet shows the name and the unchanged hex');
  });

  test('single color: values, CSS and every image build', () => {
    const hex = '#4DD1AC';
    const name = nearestCatalogName(hex);
    const txt = formatColorValuesText(hex);
    ['#4DD1AC', 'rgb(77, 209, 172)', 'OKLCH', 'CMYK', 'Contrast with white 1.90:1'].forEach((part) => assert.ok(txt.includes(part), `values has ${part}`));
    assert.ok(txt.startsWith(name), 'values open with the catalog name');
    assert.ok(formatColorCss(hex, 'Daily Pick').includes('--color-daily-pick: #4DD1AC;'), 'CSS uses the given name');
    [buildColorCardImage(hex), buildColorStoryImage(hex), buildColorPhoneWallpaper(hex), buildColorDesktopWallpaper(hex)].forEach((png, i) => {
      assert.equal(png[0], 0x89, `image ${i} is a PNG`);
      assert.equal(png[1], 0x50, `image ${i} is a PNG`);
    });
  });

  test('naming option reaches every code exporter', () => {
    const cols = ['#43D6C5', '#2FAFA3', '#0D3B3D'];
    assert.ok(formatTailwindThemeExport(cols, 'numbered').includes('--color-prizm-1: #43D6C5'), 'tailwind numbered');
    assert.ok(formatTailwindThemeExport(cols).includes('--color-prizm-primary'), 'tailwind defaults to roles');
    assert.ok('background' in JSON.parse(formatW3cTokensJson(cols, 'p', 'semantic')).p, 'w3c semantic');
    assert.ok('color-1' in JSON.parse(formatW3cTokensJson(cols, 'p')).p, 'w3c defaults to numbered');
    const ids = BUNDLE_FORMATS.filter((f) => f.group === 'code' || f.group === 'tokens').map((f) => f.id).filter((id) => id !== 'txt' && id !== 'csv');
    const numbered = buildLibraryBundle([{ name: 'P', colors: cols }], ids, 'numbered');
    const semantic = buildLibraryBundle([{ name: 'P', colors: cols }], ids, 'semantic');
    numbered.forEach((f, i) => {
      if (f.name.endsWith('README.md')) return;
      assert.ok(String(f.content) !== String(semantic[i].content), `${f.name} changes with the naming option`);
    });
    const prefs = resolveNextSessionPreferences({ exportNaming: 'numbered' } as any) as any;
    assert.ok(prefs.exportNaming === 'numbered', 'the naming choice is kept with the account');
  });

  test('named colors: numbered keeps order, semantic gives the six roles', () => {
    assert.deepEqual(namedColors(P, 'numbered').map((c) => c.name), ['color-1', 'color-2', 'color-3', 'color-4', 'color-5']);
    assert.deepEqual(namedColors(P).map((c) => c.name), ['background', 'surface', 'primary', 'secondary', 'accent', 'text']);
  });

  test('JSON token formats parse and carry every color', () => {
    const sd = JSON.parse(formatStyleDictionaryJson(P, 'numbered'));
    assert.equal(sd.color.prizm['color-3'].value, '#8B75C9');
    const ts = JSON.parse(formatTokensStudioJson(P, 'numbered'));
    assert.equal(ts.prizm['color-5'].type, 'color');
    assert.equal(JSON.parse(formatSketchPalette(P)).colors.length, 5);
    assert.ok(formatTailwindV3Config(P, 'numbered').includes("'color-1': '#0B0F19'"));
    assert.ok(formatCssInJsExport(P, 'numbered').includes("color1: '#0B0F19'"));
  });

  test('ASE has its header, block count and block lengths that add up', () => {
    const b = buildAseFile(P, 'numbered');
    const v = new DataView(b.buffer);
    assert.equal(ascii(b, 0, 4), 'ASEF');
    assert.equal(v.getUint32(8), 5);
    let off = 12;
    for (let i = 0; i < 5; i++) {
      assert.equal(v.getUint16(off), 1);
      off += 6 + v.getUint32(off + 2);
    }
    assert.equal(off, b.length);
    // First color's red channel: 0x0B / 255 after the name.
    const nameUnits = v.getUint16(18);
    assert.ok(Math.abs(v.getFloat32(20 + nameUnits * 2 + 4) - 11 / 255) < 1e-6);
  });

  test('ACO holds a version 1 and a version 2 section of the same colors', () => {
    const b = buildAcoFile(P, 'numbered');
    const v = new DataView(b.buffer);
    assert.equal(v.getUint16(0), 1);
    assert.equal(v.getUint16(2), 5);
    assert.equal(v.getUint16(4 + 5 * 10), 2);
    assert.equal(v.getUint16(4 + 2), Math.round((11 / 255) * 65535));
  });

  test('Procreate swatches is a zip, and the PDF has a valid trailer', () => {
    const z = buildProcreateSwatches(P);
    assert.equal(ascii(z, 0, 4), 'PK\u0003\u0004');
    const pdf = buildPdfSwatches(P);
    const text = ascii(pdf, 0, pdf.length);
    assert.ok(text.startsWith('%PDF-1.4'));
    const xref = Number(/startxref\n(\d+)/.exec(text)?.[1]);
    assert.equal(text.slice(xref, xref + 4), 'xref');
    assert.ok(text.includes('(#8B75C9) Tj'));
  });

  test('palette wallpapers: OKLCH gradient, stops spread evenly in palette order', () => {
    const cfg = paletteGradientConfig(['#111111', '#222222', '#333333', '#444444', '#555555'], 180);
    assert.equal(cfg.space, 'oklch');
    assert.equal(cfg.angle, 180);
    assert.deepEqual(cfg.stops.map((s: any) => s.position), [0, 25, 50, 75, 100]);
    assert.equal(cfg.stops[3].color, '#444444');
    const png = buildGradientCardImage({ type: 'linear', angle: 90, stops: [{ color: '#000000', position: 0 }, { color: '#FFFFFF', position: 100 }] });
    assert.equal(ascii(png, 1, 3), 'PNG');
  });
}
