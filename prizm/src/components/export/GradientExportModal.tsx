import { buildGradientCss } from '../../utils/colorMath.ts';
import { buildGradientCardImage, describeGradient, renderGradientImage } from '../../utils/gradientExport.ts';
import { ExportModal } from './ExportModal.tsx';

type Props = { open: boolean; config: any; name: string; onClose: () => void; onDone?: (message: string) => void };

/** Downloads a gradient as a card, images in common sizes, or CSS. */
export function GradientExportModal({ open, config, name, onClose, onDone }: Props) {
  if (!open) return null;
  const title = name.trim() || 'Prizm gradient';
  const css = buildGradientCss(config);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'prizm-gradient';
  const png = (w: number, h: number) => () => renderGradientImage(config, w, h);
  const items = [
    { id: 'card', label: 'Gradient card', size: 'Stops, names and settings, .png', file: 'card.png', mime: 'image/png', build: () => buildGradientCardImage(config, title) },
    { id: 'png', label: 'PNG', size: '1600×900', file: 'image.png', mime: 'image/png', build: png(1600, 900) },
    { id: 'phone', label: 'Phone wallpaper', size: '1170×2532', file: 'wallpaper-phone.png', mime: 'image/png', build: png(1170, 2532) },
    { id: 'desktop', label: 'Desktop wallpaper', size: '2560×1440', file: 'wallpaper-desktop.png', mime: 'image/png', build: png(2560, 1440) },
    { id: 'css', label: 'CSS', size: '.css', file: 'background.css', mime: 'text/css;charset=utf-8', build: () => `.gradient {\n  background: ${css};\n}\n` },
  ];
  return (
    <ExportModal
      open
      title={`Export ${title}`}
      subtitle={describeGradient(config, Array.isArray(config?.stops) ? config.stops.length : 0)}
      swatch={css}
      slug={slug}
      items={items}
      onClose={onClose}
      onDone={onDone}
    />
  );
}
