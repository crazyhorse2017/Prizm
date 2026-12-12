import { PaletteExports } from '../components/export/PaletteExports.tsx';

/** /design/export: the same exports as the CSS Generator, design-app files first. */
export function PaletteExportPage() {
  return (
    <PaletteExports
      title="Palette Export"
      intro="Take your palette into Adobe apps, Sketch, Procreate or print, or copy it as code."
      designFirst
    />
  );
}
