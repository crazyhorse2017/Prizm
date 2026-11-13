import { usePrizm } from '../../context/PrizmContext.tsx';
import { CVD_LINEAR_MATRICES } from '../../utils/colorMath.ts';

function buildSvgMatrix(mode: string): string {
  const m = CVD_LINEAR_MATRICES[mode];
  if (!m) {
    return '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0';
  }
  return `${m[0][0]} ${m[0][1]} ${m[0][2]} 0 0  ${m[1][0]} ${m[1][1]} ${m[1][2]} 0 0  ${m[2][0]} ${m[2][1]} ${m[2][2]} 0 0  0 0 0 1 0`;
}

export function CvdScreenFilterSvg() {
  const { settings } = usePrizm();
  const cvdMode = settings?.cvdMode || 'normal';
  const matrixValues = buildSvgMatrix(cvdMode);

  return (
    <svg
      aria-hidden="true"
      className="sr-only fixed -top-full -left-full pointer-events-none"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
    >
      <defs>
        <filter id="prizm-cvd-screen-filter" colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={matrixValues} />
        </filter>
      </defs>
    </svg>
  );
}
