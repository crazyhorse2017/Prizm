import React, { useId } from 'react';

interface PrizmLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export const PrizmLogo: React.FC<PrizmLogoProps> = ({ size = 28, showWordmark = true }) => {
  const uid = useId().replace(/:/g, '');
  const edgeId = `${uid}-edge`;
  const beamTopId = `${uid}-beam-top`;
  const beamMidId = `${uid}-beam-mid`;
  const beamBotId = `${uid}-beam-bot`;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={edgeId} x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-purple)" />
            <stop offset="50%" stopColor="var(--accent-blue)" />
            <stop offset="100%" stopColor="var(--accent-green)" />
          </linearGradient>
          <linearGradient id={beamTopId} x1="18" y1="12" x2="34" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E58B72" />
            <stop offset="100%" stopColor="#D6A85F" />
          </linearGradient>
          <linearGradient id={beamMidId} x1="19" y1="18" x2="34" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#65BFA5" />
            <stop offset="100%" stopColor="#75A9D6" />
          </linearGradient>
          <linearGradient id={beamBotId} x1="21" y1="24" x2="34" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B75C9" />
            <stop offset="100%" stopColor="#75A9D6" />
          </linearGradient>
        </defs>
        <path d="M2 20L12.5 16.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeOpacity="0.85" />
        <path d="M21 15L34 11" stroke={`url(#${beamTopId})`} strokeWidth="2" strokeLinecap="round" />
        <path d="M22.5 18.5L34 18.5" stroke={`url(#${beamMidId})`} strokeWidth="2" strokeLinecap="round" />
        <path d="M24 22L34 26" stroke={`url(#${beamBotId})`} strokeWidth="2" strokeLinecap="round" />
        <path
          d="M17.5 6.5L28.5 27.5H6.5L17.5 6.5Z"
          fill="var(--surface)"
          fillOpacity="0.92"
          stroke={`url(#${edgeId})`}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 11.5L23.5 24H11.5L17.5 11.5Z"
          fill={`url(#${edgeId})`}
          fillOpacity="0.16"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-[var(--text)] whitespace-nowrap">
          Prizm
        </span>
      )}
    </div>
  );
};
