import { useState } from 'react';
import { Blend, BookOpen } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { formatOklch, hexToRgb, recommendedTextColor, rgbToHex, rgbToOklch } from '../utils/colorMath.js';
import { CustomSlider } from '../components/ui/CustomSlider.jsx';

export function ColorTheoryPage() {
  const { openColorMixer, setActiveColor, navigate } = usePrizm();

  const [r, setR] = useState(22);
  const [g, setG] = useState(168);
  const [b, setB] = useState(217);

  const liveHex = rgbToHex({ r, g, b });
  const oklch = rgbToOklch({ r, g, b });

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)]">Color Theory &amp; Physics</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Interactive foundations of additive light, subtractive ink, perceptual uniformity, and WCAG contrast math.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openColorMixer(['#FF0000', '#00FF00', '#0000FF'])}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer shadow-md"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
        >
          <Blend size={15} />
          Launch RGB in Color Mixer
        </button>
      </div>

      {/* Section 1: Interactive Additive RGB Demonstration (#16A8D9 & #FF00FF) */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <BookOpen size={18} className="text-[var(--accent)]" />
          <h2 className="text-lg font-bold text-[var(--text)]">
            1. Additive RGB Light &amp; 16,777,216 Combinations
          </h2>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Digital screens emit red, green, and blue photons. Each 8-bit channel spans <code className="font-mono text-[var(--text)]">0–255</code> (256 levels), yielding{' '}
          <strong className="text-[var(--text)]">256 × 256 × 256 = 16,777,216</strong> unique colors. Combining full Red and Blue produces pure Magenta (<code className="font-mono text-[var(--text)]">#FF00FF</code>), while <code className="font-mono text-[var(--text)]">#16A8D9</code> encodes <code className="font-mono text-[var(--text)]">rgb(22, 168, 217)</code>.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 rounded-2xl overflow-hidden border border-[var(--border)]">
            <div
              className="p-6 min-h-[150px] flex flex-col justify-between"
              style={{ backgroundColor: liveHex, color: recommendedTextColor(liveHex) }}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Live Additive Emission
              </span>
              <div>
                <div className="text-3xl font-mono font-extrabold">{liveHex}</div>
                <div className="text-xs font-mono mt-1 opacity-90">
                  rgb({r}, {g}, {b}) &middot; {formatOklch(oklch)}
                </div>
              </div>
            </div>
            <div className="p-3 bg-[var(--background)] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setR(22);
                  setG(168);
                  setB(217);
                }}
                className="px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono text-[11px] text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
              >
                Load #16A8D9
              </button>
              <button
                type="button"
                onClick={() => {
                  setR(255);
                  setG(0);
                  setB(255);
                }}
                className="px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono text-[11px] text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
              >
                Load #FF00FF
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveColor(liveHex);
                  navigate('explorer');
                }}
                className="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Inspect &rarr;
              </button>
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <CustomSlider
              label="Red Photon Intensity (R)"
              value={r}
              min={0}
              max={255}
              trackBackground="linear-gradient(90deg, #000000, #FF0000)"
              onChange={setR}
            />
            <CustomSlider
              label="Green Photon Intensity (G)"
              value={g}
              min={0}
              max={255}
              trackBackground="linear-gradient(90deg, #000000, #00FF00)"
              onChange={setG}
            />
            <CustomSlider
              label="Blue Photon Intensity (B)"
              value={b}
              min={0}
              max={255}
              trackBackground="linear-gradient(90deg, #000000, #0000FF)"
              onChange={setB}
            />
          </div>
        </div>
      </section>

      {/* Sections 2-5 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text)]">
            2. Subtractive CMYK Print Model
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Printed paper reflects ambient light rather than emitting it. Cyan, Magenta, and Yellow inks absorb red, green, and blue wavelengths respectively, while Key black (K) adds dense neutral shadow depth without oversaturating paper stock.
          </p>
          <div className="flex gap-2 pt-2">
            {['#00B4D8', '#EC4899', '#FACC15', '#111827'].map((c, idx) => (
              <div
                key={c}
                className="flex-1 h-9 rounded-xl flex items-center justify-center font-mono text-xs font-bold"
                style={{ backgroundColor: c, color: recommendedTextColor(c) }}
              >
                {['C', 'M', 'Y', 'K'][idx]}
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text)]">
            3. HSL vs Perceptual OKLCH
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Standard HSL treats 50% Lightness identically mathematically, yet human cones perceive pure <code className="font-mono text-[var(--text)]">#FFFF00</code> yellow as dramatically brighter than <code className="font-mono text-[var(--text)]">#0000FF</code> blue. <strong>OKLCH</strong> aligns <code className="font-mono text-[var(--text)]">L</code> directly with human lightness so UI palettes share balanced weight across hues.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-mono">
            <div className="p-2.5 rounded-xl bg-[#FFFF00] text-black font-bold">
              HSL 50% Yellow (Lum 0.93)
            </div>
            <div className="p-2.5 rounded-xl bg-[#0000FF] text-white font-bold">
              HSL 50% Blue (Lum 0.07)
            </div>
          </div>
        </article>

        <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text)]">
            4. Traditional RYB vs Modern RGB/CMY Wheel
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Classical painters used Red–Yellow–Blue pigments where orange sits opposite blue. Modern display physics pairs Red with Cyan, Green with Magenta, and Blue with Yellow — allowing crisp complementary contrast calibration in web interfaces.
          </p>
        </article>

        <article className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text)]">
            5. WCAG 2.1 Relative Luminance &amp; Contrast Ratio
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Luminance linearizes sRGB channels weighted by human cone sensitivity (<code className="font-mono text-[var(--text)]">0.2126 R + 0.7152 G + 0.0722 B</code>). Contrast ratio evaluates <code className="font-mono text-[var(--text)]">(L1 + 0.05) / (L2 + 0.05)</code> from <strong className="text-[var(--text)]">1:1</strong> to <strong className="text-[var(--text)]">21:1</strong>, requiring <strong className="text-[var(--text)]">4.5:1</strong> for AA normal text and <strong className="text-[var(--text)]">7.0:1</strong> for AAA.
          </p>
        </article>
      </div>
    </div>
  );
}
