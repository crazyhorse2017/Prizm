import { buildProjectFile, readProjectFile } from '../../src/utils/prizmProject.ts';

// Builds a ZIP by hand (CRC left at 0, which the reader ignores) so tests can use deflated entries and bad contents.
async function makeZip(entries: { name: string; text: string; deflate?: boolean }[]): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const e of entries) {
    const raw = enc.encode(e.text);
    const data = e.deflate
      ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
      : raw;
    const name = enc.encode(e.name);
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, e.deflate ? 8 : 0, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, e.deflate ? 8 : 0, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const dirSize = centrals.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, dirSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + dirSize + 22);
  let p = 0;
  for (const part of [...locals, ...centrals, end]) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

const manifest = (version: number) => JSON.stringify({ format: 'prizm-project', version });

export function register(test: any, assert: any): void {
  test('.prizm project: saves and reopens the active color, palette and names', async () => {
    const bytes = buildProjectFile({ activeColor: '#8B75C9', palette: ['#8b75c9', '#E89378'], paletteNames: ['Orchid', 'Coral'] });
    const res = await readProjectFile(bytes);
    assert.equal(res.ok, true);
    if (res.ok) assert.deepEqual(res.project, { activeColor: '#8b75c9', palette: ['#8b75c9', '#e89378'], paletteNames: ['Orchid', 'Coral'] });
  });

  test('.prizm project: reads deflated entries written by other zip tools', async () => {
    const bytes = await makeZip([
      { name: 'manifest.json', text: manifest(1), deflate: true },
      { name: 'project.json', text: JSON.stringify({ activeColor: '#112233', palette: ['#112233'], paletteNames: [] }), deflate: true },
    ]);
    const res = await readProjectFile(bytes);
    assert.equal(res.ok, true);
    if (res.ok) assert.equal(res.project.activeColor, '#112233');
  });

  test('.prizm project: refuses newer versions, bad contents, other zips and non-zips', async () => {
    const project = JSON.stringify({ activeColor: '#112233', palette: ['#112233'], paletteNames: [] });
    const cases: [string, Uint8Array][] = [
      ['newer version', await makeZip([{ name: 'manifest.json', text: manifest(2) }, { name: 'project.json', text: project }])],
      ['bad hex', await makeZip([{ name: 'manifest.json', text: manifest(1) }, { name: 'project.json', text: JSON.stringify({ activeColor: 'red', palette: [], paletteNames: [] }) }])],
      ['script in palette', await makeZip([{ name: 'manifest.json', text: manifest(1) }, { name: 'project.json', text: JSON.stringify({ activeColor: '#112233', palette: ['<img onerror=x>'], paletteNames: [] }) }])],
      ['missing project', await makeZip([{ name: 'manifest.json', text: manifest(1) }])],
      ['wrong format', await makeZip([{ name: 'manifest.json', text: JSON.stringify({ format: 'other', version: 1 }) }, { name: 'project.json', text: project }])],
      ['broken json', await makeZip([{ name: 'manifest.json', text: '{' }, { name: 'project.json', text: project }])],
      ['not a zip', new TextEncoder().encode('hello, this is plainly not a zip archive at all')],
      ['empty', new Uint8Array(0)],
    ];
    for (const [label, bytes] of cases) {
      const res = await readProjectFile(bytes);
      assert.equal(res.ok, false, label);
    }
    const newer = await readProjectFile(cases[0][1]);
    assert.ok(!newer.ok && /newer version/.test(newer.error));
  });
}
