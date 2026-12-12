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
}
