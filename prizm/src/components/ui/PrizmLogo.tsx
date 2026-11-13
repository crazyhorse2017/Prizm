import { useId } from 'react';

export interface PrizmLogoProps {
  size?: number;
  showText?: boolean;
}

export function PrizmLogo({ size = 28, showText = true }: PrizmLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradA = `prizm-a-${uid}`;
  const gradB = `prizm-b-${uid}`;
  const gradC = `prizm-c-${uid}`;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradA} x1="4" y1="4" x2="28" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B75C9" />
            <stop offset="55%" stopColor="#75A9D6" />
            <stop offset="100%" stopColor="#65BFA5" />
          </linearGradient>
          <linearGradient id={gradB} x1="18" y1="4" x2="33" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0AF68" />
            <stop offset="100%" stopColor="#E58B72" />
          </linearGradient>
          <linearGradient id={gradC} x1="6" y1="30" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#65BFA5" />
            <stop offset="100%" stopColor="#D6A85F" />
          </linearGradient>
        </defs>
        {/* Multi-faceted optical prism geometry */}
        <polygon points="18,3 4,29 18,22" fill={`url(#${gradA})`} fillOpacity="0.95" />
        <polygon points="18,3 32,29 18,22" fill={`url(#${gradB})`} fillOpacity="0.92" />
        <polygon points="4,29 32,29 18,22" fill={`url(#${gradC})`} fillOpacity="0.88" />
        <polygon points="18,3 4,29 32,29" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" fill="none" />
      </svg>
      {showText && (
        <span className="font-bold tracking-tight text-lg text-[var(--text)]">
          Prizm
        </span>
      )}
    </span>
  );
}
