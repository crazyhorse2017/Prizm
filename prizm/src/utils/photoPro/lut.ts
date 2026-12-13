/** A 3D colour lookup table: `size`³ RGB triples, red changing fastest (the .cube order). */
export interface Lut3D {
  title: string;
  size: number;
  data: Float32Array;
}

export const MAX_LUT_SIZE = 65;
export const MAX_LUT_BYTES = 8 * 1024 * 1024;

/** Parses an Adobe/Resolve .cube file. Throws an Error with a plain message when it isn't one. */
export function parseCubeLut(text: string): Lut3D {
  if (text.length > MAX_LUT_BYTES) throw new Error('That LUT file is too large.');
  let title = '';
  let size = 0;
  let min = [0, 0, 0];
  let max = [1, 1, 1];
  const values: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    const key = parts[0].toUpperCase();
    if (key === 'TITLE') {
      title = line.slice(5).trim().replace(/^"|"$/g, '').slice(0, 80);
    } else if (key === 'LUT_3D_SIZE') {
      size = Number(parts[1]);
      if (!Number.isInteger(size) || size < 2 || size > MAX_LUT_SIZE) {
        throw new Error(`LUT size must be 2 to ${MAX_LUT_SIZE}.`);
      }
    } else if (key === 'LUT_1D_SIZE') {
      throw new Error('Only 3D LUTs are supported, and this one is 1D.');
    } else if (key === 'DOMAIN_MIN' || key === 'DOMAIN_MAX') {
      const v = parts.slice(1, 4).map(Number);
      if (v.length !== 3 || v.some((n) => !Number.isFinite(n))) throw new Error(`Bad ${key} line.`);
      if (key === 'DOMAIN_MIN') min = v;
      else max = v;
    } else if (/^[-+.\d]/.test(parts[0])) {
      if (parts.length < 3) throw new Error('A colour line needs three numbers.');
      for (let i = 0; i < 3; i++) {
        const n = Number(parts[i]);
        if (!Number.isFinite(n)) throw new Error('A colour line has something that is not a number.');
        values.push(n);
      }
    }
  }
  if (!size) throw new Error('This file has no LUT_3D_SIZE line, so it is not a 3D .cube LUT.');
  if (values.length !== size * size * size * 3) {
    throw new Error(`Expected ${size ** 3} colours for a size ${size} LUT, found ${values.length / 3}.`);
  }
  const data = new Float32Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const c = i % 3;
    const span = max[c] - min[c] || 1;
    data[i] = Math.min(1, Math.max(0, (values[i] - min[c]) / span));
  }
  return { title, size, data };
}

/** Looks a colour up with trilinear filtering (the GPU does the same; this is for tests and CPU previews). */
export function applyLut(lut: Lut3D, r: number, g: number, b: number): [number, number, number] {
  const n = lut.size - 1;
  const pos = [r, g, b].map((v) => Math.min(1, Math.max(0, v)) * n);
  const i0 = pos.map((p) => Math.min(n - 1, Math.floor(p)));
  const f = pos.map((p, k) => p - i0[k]);
  const at = (x: number, y: number, z: number, c: number) => lut.data[((z * lut.size + y) * lut.size + x) * 3 + c];
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    let acc = 0;
    for (let dz = 0; dz <= 1; dz++)
      for (let dy = 0; dy <= 1; dy++)
        for (let dx = 0; dx <= 1; dx++) {
          const w = (dx ? f[0] : 1 - f[0]) * (dy ? f[1] : 1 - f[1]) * (dz ? f[2] : 1 - f[2]);
          if (w) acc += w * at(i0[0] + dx, i0[1] + dy, i0[2] + dz, c);
        }
    out[c] = acc;
  }
  return out;
}

/** Builds a LUT by running every lattice colour through `fn` (used to bake the built-in looks). */
export function bakeLut(size: number, fn: (r: number, g: number, b: number) => [number, number, number], title = ''): Lut3D {
  const data = new Float32Array(size * size * size * 3);
  let i = 0;
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++) {
        const o = fn(r / (size - 1), g / (size - 1), b / (size - 1));
        data[i++] = Math.min(1, Math.max(0, o[0]));
        data[i++] = Math.min(1, Math.max(0, o[1]));
        data[i++] = Math.min(1, Math.max(0, o[2]));
      }
  return { title, size, data };
}
