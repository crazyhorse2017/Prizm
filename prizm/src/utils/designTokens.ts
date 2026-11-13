import { generateOklchScale, hexToRgb, normalizeHex } from './colorMath';

export type DesignTokenFormat = 'css' | 'tailwind' | 'scss' | 'json';

export interface DesignTokenOptions {
  prefix: string;
  colors: string[];
  includeRgbTriplets?: boolean;
  includeUtilities?: boolean;
  includeScale?: boolean;
}

const SEMANTIC_NAMES = ['background', 'primary', 'secondary', 'accent', 'text'];

export function generateDesignTokens(
  format: DesignTokenFormat,
  options: DesignTokenOptions
): string {
  const cleanPrefix = options.prefix.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'prizm';
  const colors = (options.colors.length > 0
    ? options.colors
    : ['#0B0F19', '#8B75C9', '#75A9D6', '#65BFA5', '#E5E7EB']
  ).map((c) => normalizeHex(c));

  const primaryHex = colors[1] ?? colors[0];
  const scale = options.includeScale ? generateOklchScale(primaryHex) : [];

  if (format === 'tailwind') {
    const tokenLines = colors.map((hex, i) => {
      const name = SEMANTIC_NAMES[i] ?? `color-${i + 1}`;
      return `  --color-${cleanPrefix}-${name}: ${hex};`;
    });
    const scaleLines = scale.map(
      (s) => `  --color-${cleanPrefix}-${s.step}: ${s.hex};`
    );
    return `@theme {\n${tokenLines.join('\n')}${
      scaleLines.length > 0 ? `\n\n  /* OKLCH 50–950 Primary Scale */\n${scaleLines.join('\n')}` : ''
    }\n}`;
  }

  if (format === 'scss') {
    const mapEntries = colors.map((hex, i) => {
      const name = SEMANTIC_NAMES[i] ?? `color-${i + 1}`;
      return `  "${name}": ${hex},`;
    });
    const scaleEntries = scale.map((s) => `  "${s.step}": ${s.hex},`);
    const scaleBlock =
      scaleEntries.length > 0
        ? `\n\n$${cleanPrefix}-primary-scale: (\n${scaleEntries.join('\n')}\n);`
        : '';
    return `$${cleanPrefix}-colors: (\n${mapEntries.join('\n')}\n);${scaleBlock}\n\n@each $token, $val in $${cleanPrefix}-colors {\n  .${cleanPrefix}-#{$token} {\n    color: $val;\n  }\n}`;
  }

  if (format === 'json') {
    const paletteObj: Record<string, { $type: string; $value: string }> = {};
    colors.forEach((hex, i) => {
      const name = SEMANTIC_NAMES[i] ?? `color-${i + 1}`;
      paletteObj[name] = { $type: 'color', $value: hex };
    });

    const doc: Record<string, unknown> = {
      [cleanPrefix]: {
        ...paletteObj,
        ...(scale.length > 0
          ? {
              scale: Object.fromEntries(
                scale.map((s) => [
                  String(s.step),
                  {
                    $type: 'color',
                    $value: s.hex,
                    $description: `OKLCH(${s.oklch.l}% ${s.oklch.c} ${s.oklch.h})`,
                  },
                ])
              ),
            }
          : {}),
      },
    };
    return JSON.stringify(doc, null, 2);
  }

  // Standard CSS variables
  const rootVars = colors
    .map((hex, i) => {
      const name = SEMANTIC_NAMES[i] ?? `color-${i + 1}`;
      const rgb = hexToRgb(hex);
      const lines = [`  --${cleanPrefix}-${name}: ${hex};`];
      if (options.includeRgbTriplets) {
        lines.push(`  --${cleanPrefix}-${name}-rgb: ${rgb.r}, ${rgb.g}, ${rgb.b};`);
      }
      return lines.join('\n');
    })
    .join('\n');

  const scaleVars =
    scale.length > 0
      ? `\n\n  /* OKLCH 50–950 Shade Scale (${primaryHex}) */\n${scale
          .map((s) => `  --${cleanPrefix}-scale-${s.step}: ${s.hex};`)
          .join('\n')}`
      : '';

  const utilityBlock = options.includeUtilities
    ? `\n\n/* Semantic Utility Helpers */\n.${cleanPrefix}-bg-primary { background-color: var(--${cleanPrefix}-primary, ${primaryHex}); }\n.${cleanPrefix}-text-primary { color: var(--${cleanPrefix}-primary, ${primaryHex}); }\n.${cleanPrefix}-border-accent { border-color: var(--${cleanPrefix}-accent, ${colors[3] ?? colors[0]}); }`
    : '';

  return `:root {\n${rootVars}${scaleVars}\n}${utilityBlock}`;
}
