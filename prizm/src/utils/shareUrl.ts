import type { GradientStop, GradientType, PrizmPage } from '../types/prizm';
import { clamp, getAllColorFormats, getRecommendedTextColor, normalizeHex } from './colorMath';

export interface ShareableGradientState {
  type: GradientType;
  angle: number;
  stops: GradientStop[];
}

export interface ShareablePrizmState {
  page?: PrizmPage;
  color?: string;
  palette?: string[];
  gradient?: ShareableGradientState;
}

const VALID_PAGES = new Set<PrizmPage>([
  'home',
  'explorer',
  'harmony',
  'pairing',
  'theory',
  'catalog',
  'color-of-the-day',
  'quick-create',
  'palette-maker',
  'image-extractor',
  'gradient-generator',
  'contrast',
  'gamut-inspector',
  'design-preview',
  'css-generator',
  'saved',
  'settings',
  'profile',
  'prizm-ai',
]);

export function encodePrizmShareUrl(originAndPath: string, state: ShareablePrizmState): string {
  const params = new URLSearchParams();
  if (state.page) params.set('page', state.page);
  if (state.color) params.set('color', normalizeHex(state.color).slice(1));
  if (state.palette && state.palette.length > 0) {
    params.set(
      'palette',
      state.palette.slice(0, 6).map((c) => normalizeHex(c).slice(1)).join('-')
    );
  }
  if (state.gradient && state.gradient.stops.length >= 2) {
    params.set('gtype', state.gradient.type);
    params.set('gangle', String(Math.round(state.gradient.angle)));
    params.set(
      'gstops',
      state.gradient.stops
        .slice(0, 8)
        .map((s) => `${normalizeHex(s.color).slice(1)}:${clamp(Math.round(s.position), 0, 100)}`)
        .join(',')
    );
  }
  const cleanBase = originAndPath.split('?')[0];
  const qs = params.toString();
  return qs ? `${cleanBase}?${qs}` : cleanBase;
}

export function parsePrizmShareUrl(search: string): ShareablePrizmState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const result: ShareablePrizmState = {};

  const rawPage = params.get('page') as PrizmPage | null;
  if (rawPage && VALID_PAGES.has(rawPage)) {
    result.page = rawPage;
  }

  const rawColor = params.get('color');
  if (rawColor && /^[0-9a-fA-F]{3,6}$/.test(rawColor)) {
    result.color = normalizeHex(rawColor);
  }

  const rawPalette = params.get('palette');
  if (rawPalette) {
    const parsed = rawPalette
      .split('-')
      .filter((seg) => /^[0-9a-fA-F]{3,6}$/.test(seg))
      .map((seg) => normalizeHex(seg));
    if (parsed.length >= 2) {
      result.palette = parsed;
    }
  }

  const rawGStops = params.get('gstops');
  if (rawGStops) {
    const rawType = params.get('gtype');
    const type: GradientType =
      rawType === 'radial' || rawType === 'conic' || rawType === 'mesh' ? rawType : 'linear';
    const angle = parseInt(params.get('gangle') || '135', 10) || 135;
    const stops: GradientStop[] = rawGStops
      .split(',')
      .map((part, idx) => {
        const [hexPart, posPart] = part.split(':');
        if (!hexPart || !/^[0-9a-fA-F]{3,6}$/.test(hexPart)) return null;
        return {
          id: `shared-stop-${idx}`,
          color: normalizeHex(hexPart),
          position: clamp(parseInt(posPart || '50', 10) || 0, 0, 100),
        };
      })
      .filter((s): s is GradientStop => Boolean(s));

    if (stops.length >= 2) {
      result.gradient = { type, angle, stops };
    }
  }

  return result;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPaletteSvgCard(params: {
  title: string;
  colors: string[];
  subtitle?: string;
}): string {
  const colors = (params.colors.length > 0 ? params.colors : ['#8B75C9']).slice(0, 6).map((c) => normalizeHex(c));
  const width = 920;
  const height = 430;
  const pad = 36;
  const gap = 14;
  const innerW = width - pad * 2;
  const cardW = (innerW - gap * (colors.length - 1)) / colors.length;
  const title = escapeXml(params.title.trim() || 'Prizm Palette');
  const subtitle = escapeXml(
    params.subtitle?.trim() || `${colors.length}-Color Swatch Specification · Exported from Prizm`
  );

  const swatchNodes = colors
    .map((hex, i) => {
      const x = pad + i * (cardW + gap);
      const y = 112;
      const swatchH = 216;
      const formats = getAllColorFormats(hex);
      const fg = getRecommendedTextColor(hex);
      return `
  <g>
    <rect x="${x.toFixed(1)}" y="${y}" width="${cardW.toFixed(1)}" height="${swatchH}" rx="16" fill="${hex}" stroke="#283244" stroke-width="1"/>
    <text x="${(x + 14).toFixed(1)}" y="${y + 28}" fill="${fg}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" opacity="0.82">SWATCH ${i + 1}</text>
    <text x="${(x + 14).toFixed(1)}" y="${y + swatchH - 18}" fill="${fg}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="700">${hex}</text>
    <rect x="${x.toFixed(1)}" y="${y + swatchH + 10}" width="${cardW.toFixed(1)}" height="54" rx="10" fill="#181F2E" stroke="#283244" stroke-width="1"/>
    <text x="${(x + 12).toFixed(1)}" y="${y + swatchH + 31}" fill="#E5E7EB" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="600">${hex}</text>
    <text x="${(x + 12).toFixed(1)}" y="${y + swatchH + 50}" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10">${escapeXml(formats.formatted.oklch)}</text>
  </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" rx="22" fill="#0B0F19"/>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="21" fill="none" stroke="#283244" stroke-width="2"/>
  <text x="${pad}" y="54" fill="#F8FAFC" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700">${title}</text>
  <text x="${pad}" y="80" fill="#94A3B8" font-family="system-ui, -apple-system, sans-serif" font-size="13">${subtitle}</text>
  <text x="${width - pad}" y="54" text-anchor="end" fill="#E0AF68" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="700">PRIZM STUDIO</text>
  ${swatchNodes}
</svg>`;
}
