import { BUNDLE_FORMATS } from '../../utils/bundleFormats.ts';
import { labelColors } from '../../utils/paletteImages.ts';
import { ExportModal } from './ExportModal.tsx';

const SIZES: Record<string, string> = {
  png: 'Swatch sheet, .png',
  svg: 'Swatch sheet, .svg',
  social: '1080×1350',
  story: '1080×1920',
  wallpaper: '1170×2532, OKLCH gradient',
  desktop: '2560×1440, OKLCH gradient',
  css: 'Custom properties, .css',
};
const LABELS: Record<string, string> = { png: 'PNG', svg: 'SVG', social: 'Instagram post', story: 'Instagram story', wallpaper: 'Phone wallpaper', desktop: 'Desktop wallpaper', css: 'CSS variables' };
const MIME: Record<string, string> = { png: 'image/png', svg: 'image/svg+xml', social: 'image/png', story: 'image/png', wallpaper: 'image/png', desktop: 'image/png', css: 'text/css;charset=utf-8' };

export const PALETTE_EXPORT_IDS = ['png', 'svg', 'social', 'story', 'wallpaper', 'desktop', 'css'];

type Props = { open: boolean; colors: string[]; name: string; onClose: () => void; onDone?: (message: string) => void };

/** Downloads a palette as images, wallpapers or CSS. Every other format lives on Palette Export. */
export function PaletteExportModal({ open, colors, name, onClose, onDone }: Props) {
  if (!open) return null;
  const title = name.trim() || 'Prizm palette';
  const names = labelColors(colors).map((c) => c.name);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'prizm-palette';
  const items = PALETTE_EXPORT_IDS.map((id) => {
    const f = BUNDLE_FORMATS.find((x) => x.id === id);
    return {
      id,
      label: LABELS[id],
      size: SIZES[id],
      file: f ? f.file : `${id}.txt`,
      mime: MIME[id],
      build: () => (f ? f.build(colors, title, 'semantic', names) : ''),
    };
  });
  return (
    <ExportModal
      open
      title={`Export ${title}`}
      subtitle={`${colors.length} colors`}
      swatch={`linear-gradient(90deg, ${colors.map((c, i) => `${c} ${(i / colors.length) * 100}% ${((i + 1) / colors.length) * 100}%`).join(', ')})`}
      slug={slug}
      items={items}
      onClose={onClose}
      onDone={onDone}
    />
  );
}
