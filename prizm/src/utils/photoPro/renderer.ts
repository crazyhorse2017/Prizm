import {
  ClampToEdgeWrapping,
  Data3DTexture,
  DataTexture,
  DataUtils,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  NoColorSpace,
  NoToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  RGBAFormat,
  Scene,
  Texture,
  UnsignedByteType,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { Mask, ProEdits } from './edits.ts';
import { HSL_BANDS, HSL_BAND_CENTERS, LEAK_BLENDS, LEAK_SHAPES, MASK_ADJUST_KEYS, MASK_TYPES, MAX_MASKS } from './edits.ts';
import { buildCurveTable } from './curves.ts';
import type { Lut3D } from './lut.ts';
import { straightenScale, turnedSize } from './crop.ts';

export interface ViewOptions {
  /** Before/after split position 0..1 (original on the left), or -1 for none. */
  split: number;
  /** Hold-to-compare portal: 0 hidden, 1 the original fills the frame (see utils/comparePortal.ts). */
  portal: number;
  portalPhase: number;
  /** Paint clipped highlights red and crushed shadows blue. */
  clipping: boolean;
  /** Index of the mask to show as a red overlay, or -1. */
  maskOverlay?: number;
}

export interface PhotoSize {
  w: number;
  h: number;
}

/** Pixel size of the edited photo: the crop of the turned (and straightened) frame. */
export function outputSize(src: PhotoSize, crop: ProEdits['crop'], maxSide = Infinity): PhotoSize {
  const t = turnedSize(src, crop.turns);
  let w = crop.w * t.w;
  let h = crop.h * t.h;
  const k = Math.min(1, maxSide / Math.max(w, h));
  w = Math.max(1, Math.round(w * k));
  h = Math.max(1, Math.round(h * k));
  return { w, h };
}

const VERT = /* glsl */ `
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2 uSrcSize;
uniform vec2 uTurned;
uniform vec4 uCrop;
uniform float uAngle;
uniform float uScale;
uniform int uTurns;
uniform vec2 uFlip;
uniform vec2 uOutSize;
uniform vec2 uPersp;
uniform float uDistortion;

uniform float uExposure, uContrast, uHighlights, uShadows, uWhites, uBlacks;
uniform vec3 uWb;
uniform float uVibrance, uSaturation;
uniform float uTexture, uClarity, uDehaze;
uniform float uSharpen, uSharpRadius, uSharpDetail, uSharpMask, uNoise, uColorNoise;
uniform float uLensVig, uPurple, uGreen;
uniform vec4 uVig;
uniform vec3 uGrainP;
uniform vec4 uOptics;
uniform float uFringing;
uniform vec2 uDamage;
uniform vec4 uLeak;
uniform vec4 uTilt;
uniform vec2 uMotion;
uniform float uSeed;
uniform sampler2D uCurves;
uniform vec3 uHsl[8];
uniform float uHslCenters[8];
uniform vec3 uGradeS, uGradeM, uGradeH, uGradeLum;
uniform float uBalance, uBlend;
uniform sampler3D uLut;
uniform float uLutSize, uLutMix;
uniform int uMaskCount, uMaskShow;
uniform vec4 uMaskGeo[8];
uniform vec4 uMaskOpt[8];
uniform vec4 uMaskExt[8];
uniform vec4 uMaskAdj[32];
uniform sampler2D uBrush;
uniform float uSplit;
uniform bool uClip;
uniform float uPortal, uPortalPhase;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
// Same as whiteBalance() below.
vec3 wbOf(float t, float g) { return vec3(1.0 + t * 0.32, 1.0 - g * 0.22, 1.0 - t * 0.42); }

// Output position (0..1, y down) -> position in the turned frame (0..1). Masks live in this space.
vec2 framePos(vec2 o) { return uCrop.xy + o * uCrop.zw; }

// Turned frame -> source texture coordinate, through lens distortion, perspective, flip, straighten and turns.
vec2 frameToSource(vec2 p) {
  vec2 q = (p - 0.5) * uTurned;
  float m = 0.5 * max(uTurned.x, uTurned.y);
  if (abs(uDistortion) > 0.001) {
    vec2 nq = q / m;
    float k = -uDistortion * 0.25;
    float rc2 = dot(uTurned, uTurned) / (4.0 * m * m);
    q *= (1.0 + k * dot(nq, nq)) / (k > 0.0 ? 1.0 + k * rc2 : 1.0);
  }
  vec2 h = q / (0.5 * uTurned);
  q.x *= (1.0 + uPersp.x * 0.3 * h.y) / (1.0 + abs(uPersp.x) * 0.3);
  q.y *= (1.0 + uPersp.y * 0.3 * h.x) / (1.0 + abs(uPersp.y) * 0.3);
  q *= uFlip;
  float c = cos(uAngle), s = sin(uAngle);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) * uScale;
  for (int i = 0; i < 4; i++) { if (i >= uTurns) break; q = vec2(q.y, -q.x); }
  return q / uSrcSize + 0.5;
}
vec2 sourceUv(vec2 o) { return frameToSource(framePos(o)); }

vec3 rgb2hsl(vec3 c) {
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
  float l = (mx + mn) * 0.5, d = mx - mn, h = 0.0, s = 0.0;
  if (d > 1e-5) {
    s = d / (1.0 - abs(2.0 * l - 1.0) + 1e-5);
    if (mx == c.r) h = mod((c.g - c.b) / d, 6.0);
    else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
    else h = (c.r - c.g) / d + 4.0;
    h *= 60.0;
  }
  return vec3(h, s, l);
}
vec3 hsl2rgb(vec3 hsl) {
  vec3 k = mod(vec3(0.0, 8.0, 4.0) + hsl.x / 30.0, 12.0);
  float a = hsl.y * min(hsl.z, 1.0 - hsl.z);
  return hsl.z - a * clamp(min(k - 3.0, 9.0 - k), -1.0, 1.0);
}

float gLod = 0.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }

// How much mask i covers this pixel, 0..1.
float maskWeight(int i, vec2 p, vec3 src) {
  vec4 g = uMaskGeo[i], opt = uMaskOpt[i], ext = uMaskExt[i];
  int type = int(opt.x + 0.5);
  vec2 P = p * uTurned;
  float w = 0.0;
  if (type == 0) {
    vec2 a = g.xy * uTurned, ab = g.zw * uTurned - a;
    w = 1.0 - smoothstep(0.0, 1.0, dot(P - a, ab) / max(dot(ab, ab), 1e-6));
  } else if (type == 1) {
    vec2 d = P - g.xy * uTurned;
    float ca = cos(ext.x), sa = sin(ext.x);
    d = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
    float r = length(d / max(g.zw * uTurned, vec2(1.0)));
    w = 1.0 - smoothstep(1.0 - opt.z, 1.001, r);
  } else if (type == 2) {
    vec4 b = textureLod(uBrush, p, 0.0);
    int ch = int(ext.x + 0.5);
    w = ch == 0 ? b.r : ch == 1 ? b.g : ch == 2 ? b.b : b.a;
  } else if (type == 3) {
    float y = luma(src), s = max(ext.z, 0.005);
    w = smoothstep(ext.x - s, ext.x, y) * (1.0 - smoothstep(ext.y, ext.y + s, y));
  } else {
    vec3 h = rgb2hsl(src);
    float d = abs(h.x - ext.x);
    d = min(d, 360.0 - d);
    float tol = ext.y * 180.0;
    w = (1.0 - smoothstep(tol, tol + 25.0, d)) * smoothstep(0.06, 0.18, h.y) * smoothstep(0.03, 0.1, h.z) * (1.0 - smoothstep(0.92, 0.98, h.z));
  }
  if (opt.w > 0.5) w = 1.0 - w;
  return clamp(w, 0.0, 1.0) * opt.y;
}

// The photo under this pixel, with the blurs and colour fringing that change where it is sampled from.
vec3 fetchColor(vec2 o, vec2 suv, float localBlur) {
  vec3 c;
  if (uMotion.x > 0.001) {
    vec2 dir = vec2(cos(uMotion.y), sin(uMotion.y)) * uMotion.x * 0.06 * vec2(uOutSize.y / uOutSize.x, 1.0);
    c = vec3(0.0);
    for (int i = 0; i < 11; i++) c += textureLod(uSrc, sourceUv(o + dir * (float(i) / 10.0 - 0.5)), gLod + 0.5).rgb;
    c /= 11.0;
  } else {
    c = textureLod(uSrc, suv, gLod).rgb;
  }
  float blurAmt = localBlur;
  if (uTilt.x > 0.001) {
    vec2 n = vec2(-sin(uTilt.w), cos(uTilt.w));
    vec2 pp = (o - vec2(0.5, uTilt.y)) * vec2(uOutSize.x / uOutSize.y, 1.0);
    blurAmt = max(blurAmt, uTilt.x * smoothstep(uTilt.z * 0.5, uTilt.z * 0.5 + 0.3, abs(dot(pp, n))));
  }
  if (blurAmt > 0.001) {
    float lod = gLod + blurAmt * 5.0;
    vec2 r = exp2(lod) / uSrcSize * 0.7;
    vec3 b = textureLod(uSrc, suv, lod).rgb * 0.4
      + 0.15 * (textureLod(uSrc, suv + vec2(r.x, 0.0), lod).rgb + textureLod(uSrc, suv - vec2(r.x, 0.0), lod).rgb
              + textureLod(uSrc, suv + vec2(0.0, r.y), lod).rgb + textureLod(uSrc, suv - vec2(0.0, r.y), lod).rgb);
    c = mix(c, b, smoothstep(0.0, 0.3, blurAmt));
  }
  if (uFringing > 0.001) {
    float k = uFringing * 0.008;
    c.r = textureLod(uSrc, sourceUv(0.5 + (o - 0.5) * (1.0 - k)), gLod).r;
    c.b = textureLod(uSrc, sourceUv(0.5 + (o - 0.5) * (1.0 + k)), gLod).b;
  }
  return c;
}

// The whole develop stack for one pixel. la..ld are what the masks add here (MASK_ADJUST_KEYS order, -1..1).
vec3 develop(vec2 suv, vec2 o, vec2 p, vec4 la, vec4 lb, vec4 lc, vec4 ld) {
  vec3 src = fetchColor(o, suv, max(ld.w, 0.0));
  vec3 c = src;
  vec2 px = max(uCrop.zw * uTurned / uOutSize * uScale / uSrcSize, 1.0 / uSrcSize);

  // Noise reduction, defringe and sharpening read the neighbourhood before anything else changes it.
  float sharpen = max(0.0, uSharpen + ld.y);
  float noise = clamp(uNoise + ld.z, 0.0, 1.0);
  if (sharpen > 0.001 || noise > 0.001 || uPurple + uGreen > 0.001) {
    vec2 sp = px * uSharpRadius;
    vec3 n0 = textureLod(uSrc, suv + vec2(sp.x, 0.0), gLod).rgb, n1 = textureLod(uSrc, suv - vec2(sp.x, 0.0), gLod).rgb;
    vec3 n2 = textureLod(uSrc, suv + vec2(0.0, sp.y), gLod).rgb, n3 = textureLod(uSrc, suv - vec2(0.0, sp.y), gLod).rgb;
    vec3 avg4 = (n0 + n1 + n2 + n3) * 0.25;
    if (noise > 0.001) {
      // Edge-aware: neighbours close to this pixel's colour count more, so edges stay.
      float sig = 0.02 + noise * 0.12;
      vec2 dp = px * 1.5;
      vec3 acc = c;
      float wsum = 1.0;
      vec3 nb[8] = vec3[8](n0, n1, n2, n3,
        textureLod(uSrc, suv + dp, gLod).rgb, textureLod(uSrc, suv - dp, gLod).rgb,
        textureLod(uSrc, suv + vec2(dp.x, -dp.y), gLod).rgb, textureLod(uSrc, suv + vec2(-dp.x, dp.y), gLod).rgb);
      for (int i = 0; i < 8; i++) {
        vec3 d = nb[i] - src;
        float w = exp(-dot(d, d) / (sig * sig));
        acc += nb[i] * w;
        wsum += w;
      }
      c = mix(c, acc / wsum, noise);
    }
    if (uPurple + uGreen > 0.001) {
      float edge = length(src - avg4) * 4.0;
      vec3 hs = rgb2hsl(c);
      float pw = smoothstep(0.0, 25.0, 35.0 - abs(hs.x - 290.0)) * uPurple;
      float gw = smoothstep(0.0, 25.0, 40.0 - abs(hs.x - 115.0)) * uGreen;
      c = mix(c, vec3(luma(c)), clamp((pw + gw) * smoothstep(0.02, 0.15, edge), 0.0, 1.0));
    }
    if (sharpen > 0.001) {
      float lim = mix(0.04, 0.5, uSharpDetail);
      vec3 diff = clamp(src - avg4, -lim, lim);
      float m = uSharpMask > 0.001 ? smoothstep(uSharpMask * 0.06, uSharpMask * 0.06 + 0.02, abs(luma(src) - luma(avg4))) : 1.0;
      c = clamp(c + sharpen * 1.5 * diff * m, 0.0, 1.0);
    }
  }
  if (uColorNoise > 0.001) {
    vec3 bl = textureLod(uSrc, suv, gLod + 2.5).rgb;
    c = clamp(luma(c) + mix(c - luma(c), bl - luma(bl), uColorNoise), 0.0, 1.0);
  }

  float clarity = uClarity + lc.w, texture_ = uTexture + lc.z;
  float localDiff = 0.0, texDiff = 0.0;
  if (abs(clarity) > 0.001) {
    vec2 r = vec2(0.012) * vec2(uSrcSize.y / uSrcSize.x, 1.0);
    float acc = 0.0;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 0.5236;
      vec2 d = vec2(cos(a), sin(a)) * r * (i % 2 == 0 ? 1.0 : 0.5);
      acc += luma(textureLod(uSrc, suv + d, 2.0).rgb);
    }
    localDiff = luma(src) - acc / 12.0;
  }
  if (abs(texture_) > 0.001) {
    vec2 r = px * 3.0;
    float acc = luma(textureLod(uSrc, suv + vec2(r.x, 0.0), gLod + 1.0).rgb) + luma(textureLod(uSrc, suv - vec2(r.x, 0.0), gLod + 1.0).rgb)
              + luma(textureLod(uSrc, suv + vec2(0.0, r.y), gLod + 1.0).rgb) + luma(textureLod(uSrc, suv - vec2(0.0, r.y), gLod + 1.0).rgb);
    texDiff = luma(src) - acc * 0.25;
  }

  // Light, in linear light.
  float exposure = uExposure + la.x * 2.0;
  vec3 wb = uWb * wbOf(lb.z, lb.w);
  vec3 lin = toLinear(c) * wb * exp2(exposure);
  if (abs(uLensVig) > 0.001) {
    vec2 v = (p - 0.5) * 2.0 * uTurned / max(uTurned.x, uTurned.y);
    lin *= max(0.0, 1.0 + uLensVig * dot(v, v) * 0.6);
  }
  c = toSrgb(lin);
  float y = luma(c);
  float y2 = y;
  y2 += (uShadows + la.w) * 0.32 * pow(1.0 - smoothstep(0.0, 0.62, y), 2.0);
  y2 += (uHighlights + la.z) * 0.32 * pow(smoothstep(0.38, 1.0, y), 2.0);
  y2 += (uWhites + lb.x) * 0.22 * smoothstep(0.55, 1.0, y);
  y2 += (uBlacks + lb.y) * 0.18 * (1.0 - smoothstep(0.0, 0.32, y));
  y2 += clarity * 1.6 * localDiff * (1.0 - abs(y - 0.5) * 1.4);
  y2 += texture_ * 1.4 * texDiff;
  float contrast = uContrast + la.y;
  float yc = clamp(y2, 0.0, 1.0);
  if (contrast >= 0.0) y2 = mix(y2, yc * yc * (3.0 - 2.0 * yc), min(contrast, 1.5) * 0.9);
  else y2 = mix(y2, 0.5 + (y2 - 0.5) * 0.4, min(-contrast, 1.0));
  c = y > 0.002 ? c * (y2 / y) : vec3(y2);
  c = mix(vec3(luma(c)), c, 1.0 / max(0.4, 1.0 + max(0.0, y2 - 1.0)));

  // Dehaze: remove (or add) a pale veil.
  float dehaze = uDehaze + ld.x;
  if (abs(dehaze) > 0.001) {
    float k = clamp(dehaze, -1.5, 1.5) * 0.22;
    c = dehaze > 0.0 ? (c - k * 0.85) / (1.0 - k) : mix(c, vec3(0.86), -k);
    c = mix(vec3(luma(c)), c, 1.0 + dehaze * 0.25);
  }
  c = clamp(c, 0.0, 1.0);

  // Curves (point curve, then the parametric one, both folded into this table).
  c = vec3(textureLod(uCurves, vec2(c.r * 255.0 / 256.0 + 0.5 / 256.0, 0.5), 0.0).r,
           textureLod(uCurves, vec2(c.g * 255.0 / 256.0 + 0.5 / 256.0, 0.5), 0.0).g,
           textureLod(uCurves, vec2(c.b * 255.0 / 256.0 + 0.5 / 256.0, 0.5), 0.0).b);

  // Colour mixer: eight hue bands, blended by distance on the wheel.
  vec3 hsl = rgb2hsl(c);
  vec3 shift = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 8; i++) {
    float d = abs(hsl.x - uHslCenters[i]);
    d = min(d, 360.0 - d);
    float w = max(0.0, 1.0 - d / 45.0);
    w = w * w * (3.0 - 2.0 * w);
    shift += uHsl[i] * w;
    total += w;
  }
  if (total > 0.0) shift /= max(total, 1.0);
  float chroma = clamp(hsl.y * 2.0, 0.0, 1.0);
  hsl.x = mod(hsl.x + shift.x * chroma + lc.x * 30.0 + 360.0, 360.0);
  hsl.y = clamp(hsl.y * (1.0 + shift.y), 0.0, 1.0);
  hsl.z = clamp(hsl.z + shift.z * 0.25 * chroma, 0.0, 1.0);
  c = hsl2rgb(hsl);

  // Vibrance favours muted colours; saturation moves them all.
  float yl = luma(c);
  float s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  c = mix(vec3(yl), c, 1.0 + uVibrance * (1.0 - s) * 1.2);
  c = mix(vec3(luma(c)), c, max(0.0, 1.0 + uSaturation + lc.y));

  // Colour grading. Blending widens or narrows the overlap between the three ranges.
  float yg = clamp(luma(c), 0.0, 1.0);
  float pivot = 0.5 + uBalance * 0.3;
  float spread = 0.5 + uBlend;
  float ws = 1.0 - smoothstep(0.0, pivot * spread, yg);
  float wh = smoothstep(1.0 - (1.0 - pivot) * spread, 1.0, yg);
  float wm = clamp(1.0 - ws - wh, 0.0, 1.0);
  c += uGradeS * ws + uGradeM * wm + uGradeH * wh;
  c += (uGradeLum.x * ws + uGradeLum.y * wm + uGradeLum.z * wh) * 0.2;
  c = clamp(c, 0.0, 1.0);

  // Look or LUT.
  if (uLutMix > 0.0) {
    vec3 lc3 = c * ((uLutSize - 1.0) / uLutSize) + 0.5 / uLutSize;
    c = mix(c, textureLod(uLut, lc3, 0.0).rgb, uLutMix);
  }

  // Optics: light spreading from the bright parts of the photo.
  if (uOptics.x + uOptics.y + uOptics.z + uOptics.w > 0.001) {
    vec3 k = wb * exp2(exposure);
    if (uOptics.x > 0.001) {
      vec3 h = toSrgb(toLinear(textureLod(uSrc, suv, gLod + 4.5).rgb) * k);
      c += vec3(1.0, 0.32, 0.12) * smoothstep(0.6, 1.0, luma(h)) * uOptics.x * 0.55;
    }
    if (uOptics.y > 0.001) {
      vec3 b = clamp((toSrgb(toLinear(textureLod(uSrc, suv, gLod + 5.5).rgb) * k) - 0.55) / 0.45, 0.0, 1.0);
      c = 1.0 - (1.0 - c) * (1.0 - b * uOptics.y * 0.9);
    }
    if (uOptics.z > 0.001) {
      vec3 d = toSrgb(toLinear(textureLod(uSrc, suv, gLod + 3.0).rgb) * k);
      c = mix(c, max(c, d), uOptics.z * 0.7);
    }
    if (uOptics.w > 0.001) {
      vec3 g = clamp(toSrgb(toLinear(textureLod(uSrc, suv, gLod + 4.0).rgb) * k), 0.0, 1.0);
      c = 1.0 - (1.0 - c) * (1.0 - g * uOptics.w * 0.4);
    }
    c = clamp(c, 0.0, 1.0);
  }

  vec2 aspect = uOutSize / max(uOutSize.x, uOutSize.y);

  // Light leak, on the output frame.
  if (uLeak.x > 0.001) {
    vec2 dir = vec2(cos(uLeak.z), sin(uLeak.z));
    vec2 q = (o - 0.5) * aspect * 2.0;
    float sd = dot(q, dir), t = dot(q, vec2(-dir.y, dir.x));
    vec3 col = mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.18, 0.22), smoothstep(-0.5, 0.8, t));
    int shape = int(uLeak.y + 0.5);
    float w;
    if (shape == 0) w = smoothstep(-0.2, 0.9, sd);
    else if (shape == 1) w = 1.0 - smoothstep(0.0, 1.6, length(q - dir * 1.41));
    else if (shape == 2) {
      w = exp(-pow((sd - 0.35) / 0.18, 2.0));
      col = hsl2rgb(vec3(mod(t * 200.0 + 720.0, 360.0), 0.9, 0.6));
    } else if (shape == 3) {
      float d = length(q - dir * 0.7);
      w = exp(-d * 4.0) + 0.35 * exp(-pow((d - 0.35) / 0.04, 2.0));
      col = vec3(1.0, 0.8, 0.55);
    } else w = exp(-pow(t / 0.06, 2.0)) * (0.6 + 0.4 * smoothstep(-1.0, 1.0, sd));
    w *= 0.85 + 0.3 * hash(vec2(3.1, 7.7));
    vec3 L = clamp(col * w * uLeak.x * 1.35, 0.0, 1.0);
    int blend = int(uLeak.w + 0.5);
    if (blend == 0) c = 1.0 - (1.0 - c) * (1.0 - L);
    else if (blend == 1) c += L;
    else {
      vec3 b = 0.5 + L * 0.5;
      c = mix(2.0 * c * b + c * c * (1.0 - 2.0 * b), sqrt(max(c, 0.0)) * (2.0 * b - 1.0) + 2.0 * c * (1.0 - b), step(0.5, b));
    }
    c = clamp(c, 0.0, 1.0);
  }

  // Vignette: midpoint sets where it starts, roundness goes from the frame's shape to a circle, feather softens it.
  if (abs(uVig.x) > 0.001) {
    vec2 vv = (o - 0.5) * 2.0;
    vec2 vr = mix(vv, vv * aspect, max(uVig.z, 0.0));
    float n = 2.0 + max(-uVig.z, 0.0) * 6.0;
    float dist = pow(pow(abs(vr.x), n) + pow(abs(vr.y), n), 1.0 / n);
    float inner = mix(0.25, 1.15, uVig.y);
    float f = 0.05 + uVig.w * 0.8;
    float d = smoothstep(inner - f, inner + f, dist);
    c = uVig.x < 0.0 ? c * (1.0 + uVig.x * d * 0.9) : mix(c, vec3(1.0), uVig.x * d * 0.75);
  }

  // Film damage, fixed to the photo so it doesn't swim when you crop or zoom.
  vec2 fp = p * uTurned / max(uTurned.x, uTurned.y);
  if (uDamage.x > 0.001) {
    vec2 F = fp * 90.0;
    vec2 ci = floor(F);
    if (hash(ci + 31.0) > 1.0 - uDamage.x * 0.06) {
      vec2 ctr = ci + 0.2 + 0.6 * vec2(hash(ci + 5.0), hash(ci + 9.0));
      float rad = 0.06 + 0.22 * hash(ci + 13.0);
      float a = 1.0 - smoothstep(rad * 0.6, rad, length(F - ctr));
      c = mix(c, hash(ci + 21.0) > 0.4 ? vec3(0.05) : vec3(0.95), a * 0.85);
    }
  }
  if (uDamage.y > 0.001) {
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      if (hash(vec2(fi, 2.0)) > uDamage.y) continue;
      float x = hash(vec2(fi, 4.0)) + 0.004 * sin(p.y * 23.0 + fi * 3.0);
      float y0 = hash(vec2(fi, 6.0)) * 0.5, y1 = y0 + 0.3 + hash(vec2(fi, 8.0)) * 0.7;
      float lw = 0.0012 + 0.0015 * hash(vec2(fi, 10.0));
      float line = (1.0 - smoothstep(lw * 0.5, lw, abs(p.x - x))) * step(y0, p.y) * step(p.y, y1);
      c = mix(c, vec3(0.92), line * 0.7);
    }
  }

  // Grain: size in thousandths of the photo's long side, roughness from smooth clumps to single specks.
  if (uGrainP.x > 0.001) {
    vec2 G = fp * 1400.0 / (0.6 + uGrainP.y * 3.0);
    vec2 gi = floor(G), gf = fract(G);
    gf = gf * gf * (3.0 - 2.0 * gf);
    float vn = mix(mix(hash(gi), hash(gi + vec2(1.0, 0.0)), gf.x), mix(hash(gi + vec2(0.0, 1.0)), hash(gi + vec2(1.0, 1.0)), gf.x), gf.y);
    float g = mix(vn, hash(floor(G * 2.0) + 17.0), uGrainP.z * 0.7) - 0.5;
    c += g * uGrainP.x * 0.2 * (1.0 - abs(luma(c) - 0.5) * 1.2);
  }
  return clamp(c, 0.0, 1.0);
}

void main() {
  vec2 o = vec2(vUv.x, 1.0 - vUv.y);
  vec2 suv = sourceUv(o);
  // Derivatives only work in uniform control flow, so the mip level is fixed here, before any branch.
  vec2 dx = dFdx(suv * uSrcSize), dy = dFdy(suv * uSrcSize);
  gLod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
  if (suv.x < 0.0 || suv.y < 0.0 || suv.x > 1.0 || suv.y > 1.0) { outColor = vec4(0.0, 0.0, 0.0, 1.0); return; }

  // What the masks add at this pixel.
  vec2 p = framePos(o);
  vec4 la = vec4(0.0), lb = vec4(0.0), lc = vec4(0.0), ld = vec4(0.0);
  float shown = 0.0;
  if (uMaskCount > 0) {
    vec3 src0 = textureLod(uSrc, suv, gLod).rgb;
    for (int i = 0; i < 8; i++) {
      if (i >= uMaskCount) break;
      float w = maskWeight(i, p, src0);
      la += w * uMaskAdj[i * 4];
      lb += w * uMaskAdj[i * 4 + 1];
      lc += w * uMaskAdj[i * 4 + 2];
      ld += w * uMaskAdj[i * 4 + 3];
      if (i == uMaskShow) shown = w;
    }
  }

  bool original = uSplit >= 0.0 && o.x < uSplit;
  if (uPortal > 0.0) {
    // Same shape as portalEdge() / PORTAL_REACH in utils/comparePortal.ts.
    vec2 pp = (o - 0.5) * uOutSize;
    float a = atan(pp.y, pp.x);
    float edge = 1.0 + 0.07 * (0.62 * sin(5.0 * a + uPortalPhase) + 0.38 * sin(9.0 * a - 1.7 * uPortalPhase)) * min(1.0, uPortal * 3.0);
    float dist = length(pp) - uPortal * 1.112 * 0.5 * length(uOutSize) * edge;
    // Glass rim, in step with drawPortalGlass() in utils/comparePortal.ts.
    float rim = max(8.0, 0.03 * min(uOutSize.x, uOutSize.y));
    float k = min(1.0, uPortal * 6.0) * (1.0 - smoothstep(0.85, 1.0, uPortal));
    if (uPortal >= 1.0 || dist < -rim) original = true;
    else if (!original && dist < rim * 1.4) {
      // 0 at the inner side of the band, 1 at its outer side.
      float t = clamp((dist + rim) / (rim * 1.5), 0.0, 1.0);
      float band = sin(t * 3.14159);
      // Glass bends the picture toward the centre and frosts it.
      vec2 bend = normalize(pp + 1e-4) / uOutSize * rim * 0.6 * band;
      vec3 frost = textureLod(uSrc, sourceUv(o - bend), gLod + 2.5).rgb * 1.08 + 0.03;
      vec3 orig = textureLod(uSrc, suv, gLod).rgb;
      vec3 ed = develop(suv, o, p, la, lb, lc, ld);
      vec3 base = mix(orig, ed, smoothstep(0.45, 0.62, t));
      vec3 g = mix(base, clamp(frost, 0.0, 1.0), band * 0.8 * k);
      // A thin highlight on the edge, and a soft shadow just outside it.
      g += 0.45 * k * exp(-pow(dist / max(1.0, rim * 0.09), 2.0));
      g *= 1.0 - 0.2 * k * smoothstep(0.55, 1.0, t);
      outColor = vec4(clamp(g, 0.0, 1.0), 1.0);
      return;
    }
  }
  vec3 c = original ? textureLod(uSrc, suv, gLod).rgb : develop(suv, o, p, la, lb, lc, ld);
  if (uClip && !original) {
    if (max(c.r, max(c.g, c.b)) >= 0.998) c = vec3(1.0, 0.15, 0.2);
    else if (max(c.r, max(c.g, c.b)) <= 0.002) c = vec3(0.1, 0.35, 1.0);
  }
  if (shown > 0.0 && !original) c = mix(c, vec3(1.0, 0.12, 0.18), shown * 0.55);
  if (uSplit >= 0.0 && abs(o.x - uSplit) * uOutSize.x < 1.0) c = vec3(1.0);
  outColor = vec4(c, 1.0);
}`;

function hueTint(hue: number, amount: number): [number, number, number] {
  // A unit colour at this hue, minus its own luminance, so a tint shifts colour without brightening.
  const h = (((hue % 360) + 360) % 360) / 60;
  const x = 1 - Math.abs((h % 2) - 1);
  const rgb = h < 1 ? [1, x, 0] : h < 2 ? [x, 1, 0] : h < 3 ? [0, 1, x] : h < 4 ? [0, x, 1] : h < 5 ? [x, 0, 1] : [1, 0, x];
  const y = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const k = (amount / 100) * 0.22;
  return [(rgb[0] - y) * k, (rgb[1] - y) * k, (rgb[2] - y) * k];
}

/** White balance multipliers from the Temp and Tint sliders (-100..100). */
export function whiteBalance(temp: number, tint: number): [number, number, number] {
  const t = temp / 100;
  const g = tint / 100;
  return [1 + t * 0.32, 1 - g * 0.22, 1 - t * 0.42];
}

/** Brush masks, a channel each, in the order they appear in `masks`. */
export function brushChannels(masks: Mask[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of masks) if (m.type === 'brush' && out.size < 4) out.set(m.id, out.size);
  return out;
}

/** Paints brush strokes into a 2D canvas (white on transparent), sized to the frame. */
export function paintStrokes(ctx: CanvasRenderingContext2D, strokes: Mask['strokes'], w: number, h: number): void {
  const long = Math.max(w, h);
  for (const s of strokes) {
    ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    const r = Math.max(0.5, s.size * long);
    const hard = Math.max(0, Math.min(0.999, 1 - s.feather / 100));
    const alpha = s.flow / 100;
    const dab = (x: number, y: number) => {
      const g = ctx.createRadialGradient(x, y, r * hard, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const pts = s.points;
    const step = Math.max(1, r * 0.25);
    for (let i = 0; i + 1 < pts.length; i += 2) {
      const x = pts[i] * w;
      const y = pts[i + 1] * h;
      if (i === 0) {
        dab(x, y);
        continue;
      }
      const px = pts[i - 2] * w;
      const py = pts[i - 1] * h;
      const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / step));
      for (let k = 1; k <= n; k++) dab(px + ((x - px) * k) / n, py + ((y - py) * k) / n);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

const BRUSH_SIDE = 768;

/** Draws a photo with its whole edit stack in one GPU pass, on screen or into pixels for export. */
export class ProRenderer {
  readonly gl: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: RawShaderMaterial;
  private srcTex: Texture | null = null;
  private curveTex: DataTexture;
  private lutTex: Data3DTexture;
  private lutRef: Lut3D | null = null;
  private brushTex: DataTexture;
  private brushKey = '';
  private srcSize: PhotoSize = { w: 1, h: 1 };
  readonly maxTextureSize: number;

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.gl.outputColorSpace = LinearSRGBColorSpace;
    this.gl.toneMapping = NoToneMapping;
    this.maxTextureSize = this.gl.capabilities.maxTextureSize;
    this.curveTex = new DataTexture(buildCurveTable({ rgb: [], r: [], g: [], b: [] } as any), 256, 1, RGBAFormat, UnsignedByteType);
    this.curveTex.minFilter = LinearFilter;
    this.curveTex.magFilter = LinearFilter;
    this.curveTex.needsUpdate = true;
    this.brushTex = this.makeBrushTexture(new Uint8Array(4), 1, 1);
    this.lutTex = this.makeLutTexture(null);
    const uniforms: Record<string, { value: unknown }> = {};
    const u = (name: string, value: unknown) => (uniforms[name] = { value });
    u('uSrc', null);
    u('uSrcSize', [1, 1]);
    u('uTurned', [1, 1]);
    u('uCrop', [0, 0, 1, 1]);
    u('uAngle', 0);
    u('uScale', 1);
    u('uTurns', 0);
    u('uFlip', [1, 1]);
    u('uOutSize', [1, 1]);
    u('uPersp', [0, 0]);
    for (const k of [
      'uDistortion', 'uExposure', 'uContrast', 'uHighlights', 'uShadows', 'uWhites', 'uBlacks', 'uVibrance', 'uSaturation',
      'uTexture', 'uClarity', 'uDehaze', 'uSharpen', 'uSharpDetail', 'uSharpMask', 'uNoise', 'uColorNoise', 'uLensVig',
      'uPurple', 'uGreen', 'uFringing', 'uSeed', 'uBalance', 'uLutMix',
    ]) u(k, 0);
    u('uSharpRadius', 1);
    u('uBlend', 0.5);
    u('uVig', [0, 0.5, 0, 0.5]);
    u('uGrainP', [0, 0.25, 0.5]);
    u('uOptics', [0, 0, 0, 0]);
    u('uDamage', [0, 0]);
    u('uLeak', [0, 0, 0, 0]);
    u('uTilt', [0, 0.5, 0.3, 0]);
    u('uMotion', [0, 0]);
    u('uWb', [1, 1, 1]);
    u('uCurves', this.curveTex);
    u('uHsl', new Float32Array(24));
    u('uHslCenters', new Float32Array(HSL_BAND_CENTERS));
    u('uGradeS', [0, 0, 0]);
    u('uGradeM', [0, 0, 0]);
    u('uGradeH', [0, 0, 0]);
    u('uGradeLum', [0, 0, 0]);
    u('uLut', this.lutTex);
    u('uLutSize', 2);
    u('uMaskCount', 0);
    u('uMaskShow', -1);
    u('uMaskGeo', new Float32Array(MAX_MASKS * 4));
    u('uMaskOpt', new Float32Array(MAX_MASKS * 4));
    u('uMaskExt', new Float32Array(MAX_MASKS * 4));
    u('uMaskAdj', new Float32Array(MAX_MASKS * 16));
    u('uBrush', this.brushTex);
    u('uSplit', -1);
    u('uPortal', 0);
    u('uPortalPhase', 0);
    u('uClip', false);
    this.material = new RawShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, glslVersion: GLSL3, uniforms: uniforms as any });
    this.scene.add(new Mesh(new PlaneGeometry(2, 2), this.material));
  }

  private makeLutTexture(lut: Lut3D | null): Data3DTexture {
    const size = lut ? lut.size : 2;
    const rgba = new Uint16Array(size * size * size * 4);
    for (let i = 0, j = 0; i < size * size * size; i++) {
      for (let c = 0; c < 3; c++) {
        const v = lut ? lut.data[i * 3 + c] : [i & 1, (i >> 1) & 1, (i >> 2) & 1][c];
        rgba[j++] = DataUtils.toHalfFloat(v);
      }
      rgba[j++] = DataUtils.toHalfFloat(1);
    }
    const tex = new Data3DTexture(rgba, size, size, size);
    tex.format = RGBAFormat;
    tex.type = HalfFloatType;
    tex.minFilter = LinearFilter;
    tex.magFilter = LinearFilter;
    tex.wrapS = tex.wrapT = tex.wrapR = ClampToEdgeWrapping;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    return tex;
  }

  private makeBrushTexture(data: Uint8Array, w: number, h: number): DataTexture {
    const tex = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType);
    tex.minFilter = LinearFilter;
    tex.magFilter = LinearFilter;
    tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  /** Rasterises the brush masks into one RGBA texture, a channel each, when their strokes change. */
  private updateBrushes(masks: Mask[], turned: PhotoSize): void {
    const channels = brushChannels(masks);
    const brushes = masks.filter((m) => channels.has(m.id));
    const key = brushes.length ? JSON.stringify([turned.w / turned.h, brushes.map((m) => m.strokes)]) : '';
    if (key === this.brushKey) return;
    this.brushKey = key;
    let w = 1;
    let h = 1;
    let data = new Uint8Array(4);
    if (brushes.length) {
      const k = BRUSH_SIDE / Math.max(turned.w, turned.h);
      w = Math.max(1, Math.round(turned.w * k));
      h = Math.max(1, Math.round(turned.h * k));
      data = new Uint8Array(w * h * 4);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        for (const m of brushes) {
          const ch = channels.get(m.id) as number;
          ctx.clearRect(0, 0, w, h);
          paintStrokes(ctx, m.strokes, w, h);
          const a = ctx.getImageData(0, 0, w, h).data;
          for (let i = 0; i < w * h; i++) data[i * 4 + ch] = a[i * 4 + 3];
        }
      }
    }
    this.brushTex.dispose();
    this.brushTex = this.makeBrushTexture(data, w, h);
    this.uni('uBrush', this.brushTex);
  }

  /** Uploads the photo (an ImageBitmap or canvas no larger than maxTextureSize). */
  setSource(source: ImageBitmap | HTMLCanvasElement, size: PhotoSize): void {
    this.srcTex?.dispose();
    const tex = new Texture(source as any);
    tex.colorSpace = NoColorSpace;
    tex.flipY = false;
    tex.generateMipmaps = true;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
    tex.anisotropy = Math.min(8, this.gl.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    this.srcTex = tex;
    this.srcSize = size;
    this.uni('uSrc', tex);
    this.uni('uSrcSize', [size.w, size.h]);
  }

  private uni(name: string, value: unknown): void {
    (this.material.uniforms as any)[name].value = value;
  }

  setEdits(e: ProEdits, lut: Lut3D | null): void {
    const cr = e.crop;
    const turned = turnedSize(this.srcSize, cr.turns);
    this.uni('uTurned', [turned.w, turned.h]);
    this.uni('uCrop', [cr.x, cr.y, cr.w, cr.h]);
    this.uni('uAngle', (cr.angle * Math.PI) / 180);
    this.uni('uScale', straightenScale(turned, cr.angle));
    this.uni('uTurns', cr.turns);
    this.uni('uFlip', [cr.flipH ? -1 : 1, cr.flipV ? -1 : 1]);
    this.uni('uPersp', [cr.perspV / 100, cr.perspH / 100]);
    const L = e.light;
    this.uni('uExposure', L.exposure);
    this.uni('uContrast', L.contrast / 100);
    this.uni('uHighlights', L.highlights / 100);
    this.uni('uShadows', L.shadows / 100);
    this.uni('uWhites', L.whites / 100);
    this.uni('uBlacks', L.blacks / 100);
    this.uni('uWb', whiteBalance(e.color.temp, e.color.tint));
    this.uni('uVibrance', e.color.vibrance / 100);
    this.uni('uSaturation', e.color.saturation / 100);
    const D = e.detail;
    this.uni('uTexture', D.texture / 100);
    this.uni('uClarity', D.clarity / 100);
    this.uni('uDehaze', D.dehaze / 100);
    this.uni('uSharpen', D.sharpen / 100);
    this.uni('uSharpRadius', D.sharpenRadius);
    this.uni('uSharpDetail', D.sharpenDetail / 100);
    this.uni('uSharpMask', D.sharpenMasking / 100);
    this.uni('uNoise', D.noise / 100);
    this.uni('uColorNoise', D.colorNoise / 100);
    this.uni('uDistortion', e.lens.distortion / 100);
    this.uni('uLensVig', e.lens.vignetting / 100);
    this.uni('uPurple', e.lens.purpleFringe / 100);
    this.uni('uGreen', e.lens.greenFringe / 100);
    const F = e.effects;
    this.uni('uVig', [F.vignette / 100, F.vignetteMidpoint / 100, F.vignetteRoundness / 100, F.vignetteFeather / 100]);
    this.uni('uGrainP', [F.grain / 100, F.grainSize / 100, F.grainRoughness / 100]);
    this.uni('uOptics', [F.halation / 100, F.bloom / 100, F.diffusion / 100, F.glow / 100]);
    this.uni('uFringing', F.fringing / 100);
    this.uni('uDamage', [F.dust / 100, F.scratches / 100]);
    this.uni('uLeak', [F.leak / 100, LEAK_SHAPES.indexOf(F.leakShape), (F.leakAngle * Math.PI) / 180, LEAK_BLENDS.indexOf(F.leakBlend)]);
    this.uni('uTilt', [F.tiltShift / 100, F.focusLine / 100, F.focusBand / 100, (F.bandAngle * Math.PI) / 180]);
    this.uni('uMotion', [F.motionBlur / 100, (F.motionAngle * Math.PI) / 180]);
    // Kept small, so sin() in the shader's hash keeps its precision.
    this.uni('uSeed', (e.seed * 0.6180339) % 6.2831853);
    this.uni('uHsl', new Float32Array(HSL_BANDS.flatMap((b) => [e.hsl[b].hue, e.hsl[b].sat / 100, e.hsl[b].lum / 100])));
    this.uni('uGradeS', hueTint(e.grade.shadows.hue, e.grade.shadows.amount));
    this.uni('uGradeM', hueTint(e.grade.midtones.hue, e.grade.midtones.amount));
    this.uni('uGradeH', hueTint(e.grade.highlights.hue, e.grade.highlights.amount));
    this.uni('uGradeLum', [e.grade.shadows.lum / 100, e.grade.midtones.lum / 100, e.grade.highlights.lum / 100]);
    this.uni('uBalance', e.grade.balance / 100);
    this.uni('uBlend', e.grade.blending / 100);
    const table = buildCurveTable(e.curves, e.tone);
    (this.curveTex.image.data as Uint8Array).set(table);
    this.curveTex.needsUpdate = true;
    this.setMasks(e.masks, turned);
    if (lut !== this.lutRef) {
      this.lutTex.dispose();
      this.lutTex = this.makeLutTexture(lut);
      this.lutRef = lut;
      this.uni('uLut', this.lutTex);
      this.uni('uLutSize', lut ? lut.size : 2);
    }
    this.uni('uLutMix', lut ? e.look.strength / 100 : 0);
  }

  private setMasks(masks: Mask[], turned: PhotoSize): void {
    const list = masks.slice(0, MAX_MASKS);
    const channels = brushChannels(list);
    const geo = new Float32Array(MAX_MASKS * 4);
    const opt = new Float32Array(MAX_MASKS * 4);
    const ext = new Float32Array(MAX_MASKS * 4);
    const adj = new Float32Array(MAX_MASKS * 16);
    list.forEach((m, i) => {
      geo.set([m.x1, m.y1, m.x2, m.y2], i * 4);
      opt.set([MASK_TYPES.indexOf(m.type), m.amount / 100, m.feather / 100, m.invert ? 1 : 0], i * 4);
      if (m.type === 'radial') ext.set([(m.angle * Math.PI) / 180, 0, 0, 0], i * 4);
      else if (m.type === 'brush') ext.set([channels.get(m.id) ?? 0, 0, 0, 0], i * 4);
      else if (m.type === 'luminance') ext.set([m.lumFrom / 100, m.lumTo / 100, m.lumSmooth / 100, 0], i * 4);
      else if (m.type === 'color') ext.set([m.hue, m.tol / 100, 0, 0], i * 4);
      adj.set(MASK_ADJUST_KEYS.map((k) => m.adjust[k] / 100), i * 16);
    });
    this.uni('uMaskCount', list.length);
    this.uni('uMaskGeo', geo);
    this.uni('uMaskOpt', opt);
    this.uni('uMaskExt', ext);
    this.uni('uMaskAdj', adj);
    this.updateBrushes(list, turned);
  }

  setView(v: ViewOptions): void {
    this.uni('uSplit', v.split);
    this.uni('uPortal', v.portal);
    this.uni('uPortalPhase', v.portalPhase);
    this.uni('uClip', v.clipping);
    this.uni('uMaskShow', v.maskOverlay ?? -1);
  }

  /** Draws to the canvas at w × h device pixels. */
  render(w: number, h: number): void {
    if (!this.srcTex) return;
    this.gl.setSize(w, h, false);
    this.uni('uOutSize', [w, h]);
    this.gl.setRenderTarget(null);
    this.gl.render(this.scene, this.camera);
  }

  /** Renders off screen, without any view overlays, and returns RGBA rows top first (export, histogram). */
  renderPixels(w: number, h: number): Uint8Array {
    const target = new WebGLRenderTarget(w, h, { colorSpace: NoColorSpace, depthBuffer: false });
    const names = ['uSplit', 'uClip', 'uPortal', 'uMaskShow'];
    const saved = names.map((n) => this.material.uniforms[n].value);
    try {
      this.uni('uOutSize', [w, h]);
      this.uni('uSplit', -1);
      this.uni('uClip', false);
      this.uni('uPortal', 0);
      this.uni('uMaskShow', -1);
      this.gl.setRenderTarget(target);
      this.gl.render(this.scene, this.camera);
      const raw = new Uint8Array(w * h * 4);
      this.gl.readRenderTargetPixels(target, 0, 0, w, h, raw);
      // WebGL reads bottom row first.
      const out = new Uint8Array(raw.length);
      const row = w * 4;
      for (let y = 0; y < h; y++) out.set(raw.subarray((h - 1 - y) * row, (h - y) * row), y * row);
      return out;
    } finally {
      names.forEach((n, i) => this.uni(n, saved[i]));
      this.gl.setRenderTarget(null);
      target.dispose();
    }
  }

  dispose(): void {
    this.srcTex?.dispose();
    this.curveTex.dispose();
    this.lutTex.dispose();
    this.brushTex.dispose();
    this.material.dispose();
    this.gl.dispose();
  }
}
