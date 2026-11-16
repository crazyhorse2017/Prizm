import { Crown } from 'lucide-react';

export interface CrownBadgeProps {
  label?: string;
  showLabel?: boolean;
  size?: number;
  className?: string;
}

export function CrownBadge({
  label = 'Pro',
  showLabel = true,
  size = 13,
  className = '',
}: CrownBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] border border-[var(--crown-gold)]/30 prizm-ui-noselect ${className}`}
      title={label ? `Prizm ${label}` : 'Prizm Pro'}
    >
      <Crown size={size} className="shrink-0 text-[var(--crown-gold)]" fill="currentColor" fillOpacity={0.2} />
      {showLabel && label && <span>{label}</span>}
    </span>
  );
}
