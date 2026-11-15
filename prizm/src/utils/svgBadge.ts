/**
 * Shared SVG normalization, sanitization, and safe DOM parsing helpers for Custom Badge Studio.
 * Handles both standard SVG XML and pasted React/JSX SVG snippets (e.g. Lucide JSX).
 */

const JSX_ATTR_MAP: Readonly<Record<string, string>> = Object.freeze({
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  strokeDashoffset: 'stroke-dashoffset',
  strokeMiterlimit: 'stroke-miterlimit',
  strokeOpacity: 'stroke-opacity',
  fillOpacity: 'fill-opacity',
  fillRule: 'fill-rule',
  clipRule: 'clip-rule',
  clipPath: 'clip-path',
  stopColor: 'stop-color',
  stopOpacity: 'stop-opacity',
  className: 'class',
});

const JSX_ATTR_PATTERN = new RegExp(
  `(\\s)(${Object.keys(JSX_ATTR_MAP).join('|')})(?=\\s*=)`,
  'g'
);

const PRESENTATION_ATTR_TO_REACT: Readonly<Record<string, string>> = Object.freeze({
  fill: 'fill',
  stroke: 'stroke',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-opacity': 'strokeOpacity',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  opacity: 'opacity',
});

export interface BadgeSvgShapeSpec {
  tag: 'path' | 'circle' | 'rect' | 'polygon' | 'polyline' | 'line' | 'ellipse';
  props: Record<string, string>;
}

export interface ParsedBadgeSvgSpec {
  viewBox: string;
  rootProps: Record<string, string>;
  shapes: BadgeSvgShapeSpec[];
}

/**
 * Repairs concatenated attributes (e.g. `"24"height="24"`) and converts React JSX
 * camelCase SVG attributes (`strokeWidth`, `strokeLinecap`, `className`) to valid SVG XML.
 */
export function normalizeBadgeSvgMarkup(rawSvg: string): string {
  const trimmed = String(rawSvg || '').trim();
  if (!trimmed) return '';

  return trimmed.replace(/<[^>]+>/g, (tagToken) => {
    let fixed = tagToken.replace(
      /\s([a-zA-Z_:][\w:-]*)\s*=\s*\{\s*(?:"([^"]*)"|'([^']*)'|([0-9.+-]+))\s*\}/g,
      (_m, attr, dq, sq, num) => ` ${attr}="${dq ?? sq ?? num ?? ''}"`
    );

    fixed = fixed.replace(/("[^"]*"|'[^']*')(?=[a-zA-Z_:][\w:-]*\s*=)/g, '$1 ');

    fixed = fixed.replace(JSX_ATTR_PATTERN, (_m, ws, jsxAttr) => {
      return `${ws}${JSX_ATTR_MAP[jsxAttr] || jsxAttr}`;
    });

    return fixed;
  });
}

/**
 * Normalizes and strips unsafe tags, event handlers, and scriptable URIs from custom badge SVGs.
 */
export function sanitizeBadgeSvg(rawSvg: unknown): string {
  if (typeof rawSvg !== 'string') return '';
  let svg = normalizeBadgeSvgMarkup(rawSvg);
  if (!svg || svg.length > 16000) return '';
  if (!/^<svg[\s>]/i.test(svg) || !/<\/svg>\s*$/i.test(svg)) {
    return '';
  }

  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');

  return svg.trim();
}

function readPresentationProps(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [attr, reactKey] of Object.entries(PRESENTATION_ATTR_TO_REACT)) {
    const val = el.getAttribute(attr);
    if (val !== null) {
      out[reactKey] = val;
    }
  }
  return out;
}

function collectShapeSpecs(
  parentEl: Element,
  inheritedProps: Record<string, string>,
  hasAncestorPaint: boolean,
  outShapes: BadgeSvgShapeSpec[]
) {
  parentEl.childNodes.forEach((child) => {
    if (child.nodeType !== 1) return;
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    const ownPresentation = readPresentationProps(el);
    const mergedPresentation = { ...inheritedProps, ...ownPresentation };
    const hasPaint =
      hasAncestorPaint ||
      ownPresentation.fill !== undefined ||
      ownPresentation.stroke !== undefined;

    if (tag === 'g') {
      collectShapeSpecs(el, mergedPresentation, hasPaint, outShapes);
      return;
    }

    const shapeProps: Record<string, string> = { ...mergedPresentation };
    if (!hasPaint) {
      shapeProps.fill = 'currentColor';
    }

    if (tag === 'path') {
      const d = el.getAttribute('d');
      if (d) {
        outShapes.push({ tag: 'path', props: { ...shapeProps, d } });
      }
    } else if (tag === 'circle') {
      outShapes.push({
        tag: 'circle',
        props: {
          ...shapeProps,
          cx: el.getAttribute('cx') || '12',
          cy: el.getAttribute('cy') || '12',
          r: el.getAttribute('r') || '4',
        },
      });
    } else if (tag === 'ellipse') {
      outShapes.push({
        tag: 'ellipse',
        props: {
          ...shapeProps,
          cx: el.getAttribute('cx') || '12',
          cy: el.getAttribute('cy') || '12',
          rx: el.getAttribute('rx') || '6',
          ry: el.getAttribute('ry') || '4',
        },
      });
    } else if (tag === 'rect') {
      const rectProps: Record<string, string> = {
        ...shapeProps,
        x: el.getAttribute('x') || '0',
        y: el.getAttribute('y') || '0',
        width: el.getAttribute('width') || '12',
        height: el.getAttribute('height') || '12',
      };
      const rx = el.getAttribute('rx');
      if (rx) rectProps.rx = rx;
      const ry = el.getAttribute('ry');
      if (ry) rectProps.ry = ry;
      outShapes.push({ tag: 'rect', props: rectProps });
    } else if (tag === 'polygon' || tag === 'polyline') {
      const pts = el.getAttribute('points');
      if (pts) {
        outShapes.push({ tag, props: { ...shapeProps, points: pts } });
      }
    } else if (tag === 'line') {
      outShapes.push({
        tag: 'line',
        props: {
          ...shapeProps,
          x1: el.getAttribute('x1') || '0',
          y1: el.getAttribute('y1') || '0',
          x2: el.getAttribute('x2') || '24',
          y2: el.getAttribute('y2') || '24',
        },
      });
    }
  });
}

/**
 * Safely parses sanitized custom badge `<svg>` markup in browser DOM contexts, preserving root
 * stroke/fill presentation props (e.g. Lucide outline icons) and `<g>` wrappers.
 */
export function parseBadgeSvgSpec(rawSvg: unknown): ParsedBadgeSvgSpec | null {
  if (typeof DOMParser === 'undefined') return null;
  const sanitized = sanitizeBadgeSvg(rawSvg);
  if (!sanitized) return null;

  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(sanitized, 'image/svg+xml');
    let svgEl: Element | null = xmlDoc.documentElement;
    if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg' || xmlDoc.querySelector('parsererror')) {
      const htmlDoc = parser.parseFromString(sanitized, 'text/html');
      svgEl = htmlDoc.body?.querySelector('svg') || null;
    }
    if (!svgEl || svgEl.tagName.toLowerCase() !== 'svg') return null;

    const viewBox = svgEl.getAttribute('viewBox') || '0 0 24 24';
    const rootProps = readPresentationProps(svgEl);
    if (rootProps.fill === undefined) {
      rootProps.fill = 'none';
    }
    const rootHasPaint = Boolean(
      (svgEl.getAttribute('fill') && svgEl.getAttribute('fill') !== 'none') ||
        svgEl.getAttribute('stroke')
    );

    const shapes: BadgeSvgShapeSpec[] = [];
    collectShapeSpecs(svgEl, {}, rootHasPaint, shapes);
    return shapes.length > 0 ? { viewBox, rootProps, shapes } : null;
  } catch {
    return null;
  }
}
