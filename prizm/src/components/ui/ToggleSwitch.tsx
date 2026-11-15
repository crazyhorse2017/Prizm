import React, { useId } from 'react';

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
 * Accessible borderless pill toggle switch matching Prizm's clean settings switch styling
 * across admin permissions, moderation toggles, and studio settings.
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
  const generatedId = useId();
  const switchId = id || generatedId;
  const isSm = size === 'sm';
  const trackCls = isSm ? 'w-9 h-5' : 'w-10 h-6';
  const thumbCls = isSm ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const thumbTranslate = isSm
    ? checked
      ? 'translate-x-[19px]'
      : 'translate-x-[3px]'
    : checked
      ? 'translate-x-5'
      : 'translate-x-1';

  const buttonNode = (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || (typeof label === 'string' ? label : 'Toggle setting')}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full border-0 transition-colors duration-150 prizm-ui-noselect focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] ${trackCls} ${
        checked ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-150 ${thumbCls} ${thumbTranslate}`}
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
          <label
            htmlFor={switchId}
            className={`block text-left text-xs sm:text-sm font-medium text-[var(--text)] prizm-ui-noselect ${
              disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:opacity-90'
            }`}
          >
            {label}
          </label>
        ) : null}
        {description ? (
          <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
            {description}
          </p>
        ) : null}
      </div>
      {buttonNode}
    </div>
  );
}
