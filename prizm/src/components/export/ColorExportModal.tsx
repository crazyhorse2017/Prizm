import {
  buildColorCardImage,
  buildColorDesktopWallpaper,
  buildColorPhoneWallpaper,
  buildColorStoryImage,
  colorSlug,
  formatColorCss,
  formatColorValuesText,
} from '../../utils/paletteImages.ts';
import { nearestCatalogName } from '../../data/colorCatalog.ts';
import { ExportModal } from './ExportModal.tsx';

type ColorExport = { id: string; label: string; size: string; file: string; mime: string; build: (hex: string, name: string) => string | Uint8Array };

export const COLOR_EXPORTS: ColorExport[] = [
  { id: 'card', label: 'Color card', size: '1080×1350', file: 'card.png', mime: 'image/png', build: buildColorCardImage },
  { id: 'story', label: 'Instagram story', size: '1080×1920', file: 'story.png', mime: 'image/png', build: buildColorStoryImage },
  { id: 'phone', label: 'Phone wallpaper', size: '1170×2532', file: 'wallpaper-phone.png', mime: 'image/png', build: buildColorPhoneWallpaper },
  { id: 'desktop', label: 'Desktop wallpaper', size: '2560×1440', file: 'wallpaper-desktop.png', mime: 'image/png', build: buildColorDesktopWallpaper },
  { id: 'values', label: 'Every value', size: 'HEX to OKLCH, .txt', file: 'values.txt', mime: 'text/plain;charset=utf-8', build: formatColorValuesText },
  { id: 'css', label: 'CSS variable', size: '.css', file: 'variable.css', mime: 'text/css;charset=utf-8', build: formatColorCss },
];

type Props = { open: boolean; hex: string; name?: string; onClose: () => void; onDone?: (message: string) => void };

/** Downloads one color as images or values. */
export function ColorExportModal({ open, hex, name = '', onClose, onDone }: Props) {
  if (!open) return null;
  return (
    <ExportModal
      open
      title={`Export ${name || nearestCatalogName(hex)}`}
      subtitle={hex}
      swatch={hex}
      slug={colorSlug(hex, name)}
      items={COLOR_EXPORTS.map((f) => ({ ...f, build: () => f.build(hex, name) }))}
      onClose={onClose}
      onDone={onDone}
    />
  );
}
