import { PaletteExports } from '../components/export/PaletteExports.tsx';

/** /dev/css-generator: the palette as code first, then as design files. */
export function CssGeneratorPage() {
  return (
    <PaletteExports
      title="CSS and token generator"
      intro="Your palette as CSS, Sass, Less, Stylus, Tailwind, CSS-in-JS or token JSON, plus swatch files for design apps."
    />
  );
}
