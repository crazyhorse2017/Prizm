import React from 'react';

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (nextChecked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  description?: string;
  size?: 'sm' | 'md';
  id?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * Accessible pill toggle switch replacing native checkboxes in admin permissions,
 * moderation toggles, and studio settings.
 */
export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  size = 'md',
  id,
  className = '',
  ariaLabel,
}: ToggleSwitchProps) {
  const isSm = size === 'sm';
  const trackCls = isSm ? 'w-9 h-5' : 'w-11 h-6';
  const thumbCls = isSm ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5 w-[18px] h-[18px]';
  const thumbTranslate = isSm
    ? checked
      ? 'translate-x-[18px]'
      : 'translate-x-[3px]'
    : checked
      ? 'translate-x-[22px]'
      : 'translate-x-[3px]';

  const buttonNode = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || (typeof label === 'string' ? label : 'Toggle setting')}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${trackCls} ${
        checked
          ? 'bg-[var(--color-primary)] border-[var(--color-primary)]'
          : 'bg-[var(--color-surface-3)] border-[var(--color-border-strong)]'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block rounded-full bg-white shadow-sm transition-transform duration-150 ${thumbCls} ${thumbTranslate}`}
      />
    </button>
  );

  if (!label && !description) {
    return <span className={`inline-flex items-center ${className}`}>{buttonNode}</span>;
  }

  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        disabled ? 'opacity-60' : ''
      } ${className}`}
    >
      <div className="min-w-0 flex-1">
        {label ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              if (!disabled) onChange(!checked);
            }}
            className="text-left text-xs sm:text-sm font-medium text-[var(--color-text-primary)] hover:opacity-90 disabled:cursor-not-allowed"
          >
            {label}
          </button>
        ) : null}
        {description ? (
          <p className="text-[11px] text-[var(--color-text-muted)] leading-snug mt-0.5">
            {description}
          </p>
        ) : null}
      </div>
      {buttonNode}
    </div>
  );
}
