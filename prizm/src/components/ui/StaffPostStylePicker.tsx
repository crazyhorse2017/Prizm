import type { CSSProperties } from 'react';
import { Palette, RotateCcw, Sparkles } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { ToggleSwitch } from './ToggleSwitch.tsx';
import type { PostStyleConfig } from '../../types/prizm.ts';

interface StaffPostPreset {
  id: string;
  label: string;
  ownerOnly?: boolean;
  style: PostStyleConfig;
}

const STAFF_POST_PRESETS: StaffPostPreset[] = [
  {
    id: 'prizmarine',
    label: 'Prizmarine',
    ownerOnly: true,
    style: {
      surfaceBg: '#071F22',
      gradientEnd: '#0D3B3D',
      borderColor: '#2FAFA3',
      accentColor: '#43D6C5',
      textColor: '#E8FFFB',
      mutedTextColor: '#8BC9C1',
      badgeLabel: 'Prizmarine',
    },
  },
  {
    id: 'cosmic',
    label: 'Cosmic Violet',
    style: {
      surfaceBg: '#17122B',
      gradientEnd: '#251B47',
      borderColor: '#7C5CFF',
      accentColor: '#A78BFA',
      textColor: '#F8FAFC',
      mutedTextColor: '#CBD5E1',
      badgeLabel: 'Staff Highlight',
    },
  },
  {
    id: 'ocean',
    label: 'Deep Ocean',
    style: {
      surfaceBg: '#091E29',
      gradientEnd: '#0F3242',
      borderColor: '#008996',
      accentColor: '#38BDF8',
      textColor: '#F0F9FF',
      mutedTextColor: '#BAE6FD',
      badgeLabel: 'Curated Pick',
    },
  },
  {
    id: 'emerald',
    label: 'Emerald Studio',
    style: {
      surfaceBg: '#0A221B',
      gradientEnd: '#10352A',
      borderColor: '#10B981',
      accentColor: '#34D399',
      textColor: '#ECFDF5',
      mutedTextColor: '#A7F3D0',
      badgeLabel: 'Mod Note',
    },
  },
  {
    id: 'amber',
    label: 'Sunset Amber',
    style: {
      surfaceBg: '#27170A',
      gradientEnd: '#3A210D',
      borderColor: '#F59E0B',
      accentColor: '#FBBF24',
      textColor: '#FFFBEB',
      mutedTextColor: '#FDE68A',
      badgeLabel: 'Featured',
    },
  },
];

export function getStaffPostCardStyle(
  style?: PostStyleConfig | null
): CSSProperties | undefined {
  if (!style) return undefined;
  const hasGradient = Boolean(style.surfaceBg && style.gradientEnd);
  const vars: Record<string, string | undefined> = {
    background: hasGradient
      ? `linear-gradient(135deg, ${style.surfaceBg} 0%, ${style.gradientEnd} 100%)`
      : style.surfaceBg || undefined,
    borderColor: style.borderColor || undefined,
    color: style.textColor || undefined,
  };
  if (style.textColor) vars['--text'] = style.textColor;
  if (style.mutedTextColor) vars['--text-secondary'] = style.mutedTextColor;
  if (style.accentColor) vars['--accent'] = style.accentColor;
  return vars as CSSProperties;
}

export function StaffPostStyleBadge({ style }: { style?: PostStyleConfig | null }) {
  if (!style?.badgeLabel) return null;
  const accent = style.accentColor || '#8B75C9';
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0"
      style={{
        backgroundColor: `${accent}22`,
        borderColor: `${accent}66`,
        color: accent,
      }}
    >
      <Sparkles size={10} />
      {style.badgeLabel}
    </span>
  );
}

export function StaffPostStylePicker({
  value,
  onChange,
}: {
  value: PostStyleConfig | null;
  onChange: (next: PostStyleConfig | null) => void;
}) {
  const { user, isAdmin, isModerator, openColorPicker } = usePrizm();
  const isStaff = Boolean(user && (user.isOwner || isAdmin || isModerator));
  if (!isStaff) return null;

  const enabled = Boolean(value);
  // Prizmarine is the Owner's default; other staff start from the first shared preset.
  const defaultPreset =
    STAFF_POST_PRESETS.find((preset) => !preset.ownerOnly || user?.isOwner) || STAFF_POST_PRESETS[1];

  const toggleEnabled = (nextEnabled: boolean) => {
    if (!nextEnabled) {
      onChange(null);
      return;
    }
    onChange({ ...defaultPreset.style });
  };

  const updateField = (key: keyof PostStyleConfig, val: string) => {
    const base: PostStyleConfig = value || { ...defaultPreset.style };
    onChange({
      ...base,
      [key]: val,
    });
  };

  const swatches: { key: keyof PostStyleConfig; label: string; fallback: string }[] = [
    { key: 'surfaceBg', label: 'Surface', fallback: '#17122B' },
    { key: 'gradientEnd', label: 'Gradient', fallback: '#251B47' },
    { key: 'borderColor', label: 'Border', fallback: '#7C5CFF' },
    { key: 'accentColor', label: 'Accent', fallback: '#A78BFA' },
    { key: 'textColor', label: 'Text', fallback: '#F8FAFC' },
    { key: 'mutedTextColor', label: 'Muted', fallback: '#CBD5E1' },
  ];

  const visiblePresets = STAFF_POST_PRESETS.filter(
    (preset) => !preset.ownerOnly || user?.isOwner
  );

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)]/75 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Palette size={15} className="text-[var(--accent)]" />
          <div>
            <div className="text-xs font-semibold text-[var(--text)]">
              Staff Custom Post Colors
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Available to Owners, Admins &amp; Mods — style this post like an announcement card.
            </div>
          </div>
        </div>
        <ToggleSwitch
          checked={enabled}
          onChange={toggleEnabled}
          ariaLabel="Enable custom post colors"
          size="sm"
        />
      </div>

      {enabled && value && (
        <div className="space-y-3 pt-1">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {visiblePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...preset.style })}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-transform hover:scale-[1.02]"
                style={{
                  background: `linear-gradient(135deg, ${preset.style.surfaceBg}, ${preset.style.gradientEnd})`,
                  borderColor: preset.style.borderColor,
                  color: preset.style.textColor,
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: preset.style.accentColor }}
                />
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw size={11} /> Reset
            </button>
          </div>

          {/* Individual Color Triggers + Optional Custom Tag */}
          <div className="flex flex-wrap items-center gap-2">
            {swatches.map((sw) => {
              const hex = value[sw.key] || sw.fallback;
              return (
                <button
                  key={sw.key}
                  type="button"
                  onClick={() =>
                    openColorPicker(hex, (picked) => updateField(sw.key, picked))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] cursor-pointer"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{sw.label}</span>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                    {hex}
                  </span>
                </button>
              );
            })}

            <input
              type="text"
              value={value.badgeLabel || ''}
              onChange={(e) => updateField('badgeLabel', e.target.value.slice(0, 24))}
              maxLength={24}
              placeholder="Badge label (e.g. Staff Pick)"
              className="px-2.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none min-w-[165px]"
            />
          </div>

          {/* Live Mini Preview */}
          <div
            className="rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2"
            style={getStaffPostCardStyle(value)}
          >
            <div className="text-xs font-semibold truncate">
              Preview: Custom Community Card Appearance
            </div>
            <StaffPostStyleBadge style={value} />
          </div>
        </div>
      )}
    </div>
  );
}
