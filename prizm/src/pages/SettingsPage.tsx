import {
  Bug,
  Check,
  Cookie,
  Eye,
  Keyboard,
  MessageSquare,
  Moon,
  Pipette,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';
import { BugReportLink } from '../components/ui/BugReportButton.tsx';
import { apiClient } from '../utils/apiClient.ts';
import { KEYBOARD_SHORTCUTS } from '../utils/keyboardShortcuts.ts';
import {
  DEFAULT_CUSTOM_ACCENT_HEX,
  DEFAULT_DM_RETENTION_MODE,
  DEFAULT_SITE_SETTINGS,
} from '../utils/siteStateHelpers.ts';
import type { AccentPreset, CookieConsentState, CvdMode, DmRetentionMode } from '../types/prizm.ts';

// Each preset's colour in every mode, matching the data-accent rules in index.css (keep the two in step):
// dark, light (>= 4.5:1 on paper and under white text) and light High Contrast (>= 7:1).
interface AccentPresetInfo {
  id: AccentPreset;
  label: string;
  hex: string;
  lightHex: string;
  lightHighContrastHex: string;
  isDefault: boolean;
}

const ACCENT_PRESETS: AccentPresetInfo[] = [
  { id: 'purple', label: 'Orchid Purple', hex: '#8B75C9', lightHex: '#725BB8', lightHighContrastHex: '#4C2D9E', isDefault: true },
  { id: 'gold', label: 'Prizm Gold', hex: '#E0AF68', lightHex: '#94641A', lightHighContrastHex: '#6E4600', isDefault: false },
  { id: 'coral', label: 'Coral Spark', hex: '#E58B72', lightHex: '#B8502F', lightHighContrastHex: '#922814', isDefault: false },
  { id: 'green', label: 'Mint Jade', hex: '#65BFA5', lightHex: '#1F7A60', lightHighContrastHex: '#005A3C', isDefault: false },
  { id: 'blue', label: 'Sky Cobalt', hex: '#75A9D6', lightHex: '#2B6CA8', lightHighContrastHex: '#0C4585', isDefault: false },
];

const CVD_MODES: { id: CvdMode; label: string; detail: string }[] = [
  { id: 'normal', label: 'Normal Vision', detail: 'Standard trichromatic perception' },
  { id: 'protanopia', label: 'Protanopia', detail: 'Red-cone deficiency (L-cone)' },
  { id: 'deuteranopia', label: 'Deuteranopia', detail: 'Green-cone deficiency (M-cone)' },
  { id: 'tritanopia', label: 'Tritanopia', detail: 'Blue-cone deficiency (S-cone)' },
  { id: 'achromatopsia', label: 'Achromatopsia', detail: 'Monochrome luminance + stroke patterns' },
];

function getCookieConsentSummary(cookieConsent: CookieConsentState | null | undefined) {
  if (!cookieConsent?.decided) {
    return {
      label: 'Pending',
      detail: 'Not yet configured. Essential session cookies only until you choose Accepted, Declined, or Custom.',
    };
  }
  if (cookieConsent.preferences && cookieConsent.analytics) {
    return {
      label: 'Accepted',
      detail: 'All cookie categories enabled (Essential Session, Workspace Preferences, and Anonymous Telemetry).',
    };
  }
  if (!cookieConsent.preferences && !cookieConsent.analytics) {
    return {
      label: 'Declined',
      detail:
        'Optional guest storage and telemetry declined. Account-bound saved colors, palettes, custom accent color, and encrypted DM keys remain preserved.',
    };
  }
  return {
    label: 'Custom',
    detail: `Preferences: ${cookieConsent.preferences ? 'On' : 'Off'}, Telemetry: ${cookieConsent.analytics ? 'On' : 'Off'}.`,
  };
}

export function SettingsPage() {
  const {
    settings,
    setSettings,
    toggleTheme,
    activeColor,
    openColorPicker,
    setActiveColor,
    user,
    cookieConsent,
    reopenCookieBanner,
    setSavedColors,
    setSavedPalettes,
    openConfirm,
    setShortcutsOpen,
    showToast,
  } = usePrizm();

  const categories = [...new Set(KEYBOARD_SHORTCUTS.map((s) => s.category))];
  const consentSummary = getCookieConsentSummary(cookieConsent);
  const currentCvdMode = settings?.cvdMode || 'normal';
  const cvdAssistEnabled = typeof settings?.cvdAssist === 'boolean' ? settings.cvdAssist : true;
  const cvdSimulateEnabled = Boolean(settings?.cvdSimulateScreen);
  const highContrastEnabled = Boolean(settings?.highContrast);

  const handleClearSavedColors = async () => {
    if (!user) return;
    const ok = await openConfirm({
      title: 'Clear All Saved Colors?',
      message: 'This permanently deletes every individual color in your cloud library.',
      confirmLabel: 'Clear Colors',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteSavedColor('all');
    if (res.ok) {
      setSavedColors([]);
      showToast('Cleared all saved colors');
    } else {
      showToast(res.data?.error || res.error || 'Could not clear saved colors.', 'error');
    }
  };

  const handleClearSavedPalettes = async () => {
    if (!user) return;
    const ok = await openConfirm({
      title: 'Clear All Saved Palettes?',
      message: 'This permanently deletes every saved palette in your cloud library.',
      confirmLabel: 'Clear Palettes',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteSavedPalette('all');
    if (res.ok) {
      setSavedPalettes([]);
      showToast('Cleared all saved palettes');
    } else {
      showToast(res.data?.error || res.error || 'Could not clear saved palettes.', 'error');
    }
  };

  const handleResetDefaults = async () => {
    const ok = await openConfirm({
      title: 'Reset Theme & Accessibility Defaults?',
      message:
        'Restore Dark mode (#0B0F19), Orchid Purple (#8B75C9) accent, standard contrast, and Normal Vision accessibility defaults?',
      confirmLabel: 'Reset Defaults',
      destructive: false,
    });
    if (!ok) return;
    setSettings({ ...DEFAULT_SITE_SETTINGS });
    showToast('Workspace theme & accessibility restored to defaults', 'success');
  };

  return (
    <div data-clarity-mask="true" className="prizm-page-enter space-y-6 pb-12 max-w-4xl">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] flex items-center gap-2.5">Settings</h1>
        <p className="text-base text-[var(--text-secondary)] mt-2 max-w-2xl">Theme, accent color, contrast, color blindness tools and keyboard shortcuts.</p>
      </div>

      {/* Appearance & Accent Theme Selector */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Theme mode</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Switch between Prizm Dark Navy (#0B0F19) and Crisp Light Surface (#F4F6FA). Shortcut:{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel)] font-mono">T</kbd>
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {settings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>

        {/* Accent Theme Selector */}
        <div className="pt-5 border-t border-[var(--border)] space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text)] mb-1">Accent theme selector</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Highlights active focus rings, primary buttons, sliders, and navigation state.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 prizm-ui-noselect">
            {ACCENT_PRESETS.map((preset) => {
              const selected = settings.accent === preset.id;
              const shownHex =
                settings.theme === 'light'
                  ? highContrastEnabled
                    ? preset.lightHighContrastHex
                    : preset.lightHex
                  : preset.hex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, accent: preset.id }));
                    showToast(`Accent set to ${preset.label}`);
                  }}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer prizm-ui-noselect ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--text-secondary)]'
}`}
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <span
                      className="block w-8 h-8 rounded-xl border border-white/15 shrink-0"
                      style={{ backgroundColor: shownHex }}
                    />
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {preset.isDefault && (
                        <span className="px-1.5 py-0.5 text-xs font-medium bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)]">
                          Default
                        </span>
                      )}
                      {selected && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)]">
                          <Check size={9} /> Active
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-medium text-[var(--text)]">{preset.label}</div>
                  <div className="text-xs font-mono text-[var(--text-secondary)]">{shownHex}</div>
                </button>
              );
            })}
          </div>

          {/* Static Account-Bound Custom Accent Card */}
          <div
            className={`p-4 rounded-2xl border transition flex flex-wrap items-center justify-between gap-4 ${
              settings.accent === 'custom' || settings.accent === 'active'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border)] bg-[var(--background)]'
}`}
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div
                className="w-12 h-12 rounded-2xl border border-white/15 shrink-0 shadow-sm"
                style={{
                  backgroundColor: settings.customAccentHex || DEFAULT_CUSTOM_ACCENT_HEX,
                }}
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[var(--text)]">
                    Static custom accent color
                  </span>
                  <code className="px-2 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] font-mono text-xs text-[var(--text)] select-text">
                    {settings.customAccentHex || DEFAULT_CUSTOM_ACCENT_HEX}
                  </code>
                  {(settings.accent === 'custom' || settings.accent === 'active') && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)] prizm-ui-noselect">
                      <Check size={10} /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Stays locked once chosen. Independent of your workspace{' '}
                  <strong className="text-[var(--text)]">Active color</strong>. And syncs to your account across devices and cookie resets.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
              <button
                type="button"
                onClick={() =>
                  openColorPicker(
                    settings.customAccentHex || DEFAULT_CUSTOM_ACCENT_HEX,
                    (chosen) => {
                      setSettings((prev) => ({
                        ...prev,
                        accent: 'custom',
                        customAccentHex: chosen,
                      }));
                      showToast(`Custom accent locked to ${chosen}`, 'success');
                    }
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
              >
                <Pipette size={13} /> Pick custom accent
              </button>
              <button
                type="button"
                onClick={() => {
                  const hex = settings.customAccentHex || DEFAULT_CUSTOM_ACCENT_HEX;
                  setSettings((prev) => ({
                    ...prev,
                    accent: 'custom',
                    customAccentHex: hex,
                  }));
                  showToast(`Static custom accent (${hex}) enabled`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer prizm-ui-noselect min-h-10"
                style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
              >
                <Sparkles size={13} />
                {settings.accent === 'custom' || settings.accent === 'active'
                  ? 'Using Custom Accent'
                  : 'Use Custom Accent'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* High Contrast Mode Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Sliders size={17} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--text)]">High contrast mode</h2>
              <span className="px-2 py-0.5 text-xs font-medium bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
                {highContrastEnabled ? 'WCAG AAA Active' : 'Standard'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Maximizes surface contrast with crisp 2px borders and bold focus rings.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={highContrastEnabled}
            aria-label="Toggle High Contrast Mode"
            onClick={() => {
              const nextVal = !highContrastEnabled;
              setSettings((prev) => ({ ...prev, highContrast: nextVal }));
              showToast(nextVal ? 'High Contrast Mode enabled' : 'High Contrast Mode disabled');
            }}
            className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors prizm-ui-noselect min-h-10 ${
              highContrastEnabled
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--accent)]'
            }`}>
            <span
              className={`w-9 h-5 rounded-full relative transition-colors ${
                highContrastEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
              }`}
            >
              <span
                className={`block w-3.5 h-3.5 rounded-full bg-white shadow-sm absolute top-[3px] transition-transform ${
                  highContrastEnabled ? 'left-[19px]' : 'left-[3px]'
                }`}
              />
            </span>
            <span>{highContrastEnabled ? 'Enabled' : 'Disabled'}</span>
          </button>
        </div>
      </section>

      {/* Colorblindness (CVD) Accessibility Section */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
            <Eye size={18} className="text-[var(--accent)]" /> Colorblindness (CVD) Accessibility
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Select a color-vision profile to adjust status colors or preview a full-screen vision filter.
          </p>
        </div>

        {/* 5 Mode Selector Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 prizm-ui-noselect">
          {CVD_MODES.map((mode) => {
            const active = currentCvdMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSettings((prev) => ({
                    ...prev,
                    cvdMode: mode.id,
                    cvdAssist: mode.id !== 'normal' && prev.cvdMode === 'normal' ? true : prev.cvdAssist,
                  }));
                  showToast(`CVD mode set to ${mode.label}`);
                }}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer prizm-ui-noselect ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--text-secondary)]'
}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="text-xs font-bold text-[var(--text)]">{mode.label}</div>
                  {active && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)] shrink-0">
                      <Check size={9} /> Active
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                  {mode.detail}
                </div>
              </button>
            );
          })}
        </div>

        {/* Dual Controls: Toggle A & Toggle B */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 prizm-ui-noselect">
          {/* Toggle A: Assistive CUD Re-coloring */}
          <div className="p-4 rounded-2xl bg-[var(--panel)] flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text)]">
                  Assistive CUD Re-coloring
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cvdAssistEnabled}
                  aria-label="Toggle Assistive CUD Re-coloring"
                  onClick={() => {
                    const nextVal = !cvdAssistEnabled;
                    setSettings((prev) => ({ ...prev, cvdAssist: nextVal }));
                    showToast(
                      nextVal
                        ? 'Assistive CUD Re-coloring enabled'
                        : 'Assistive CUD Re-coloring disabled'
                    );
                  }}
                  className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 prizm-ui-noselect ${
                    cvdAssistEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform absolute top-1 ${
                      cvdAssistEnabled ? 'left-5' : 'left-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Uses colorblind-safe status colors with distinct border styles.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-2.5 py-1 rounded-lg border border-prizm-status-success text-xs font-medium prizm-status-success">
                Success
              </span>
              <span className="px-2.5 py-1 rounded-lg border border-prizm-status-warning text-xs font-medium prizm-status-warning">
                Warning
              </span>
              <span className="px-2.5 py-1 rounded-lg border border-prizm-status-danger text-xs font-medium prizm-status-danger">
                Danger
              </span>
            </div>
          </div>

          {/* Toggle B: Whole-App Vision Simulation Filter */}
          <div className="p-4 rounded-2xl bg-[var(--panel)] flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text)]">
                  Whole-App Vision Simulation Filter
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cvdSimulateEnabled}
                  aria-label="Toggle Whole-App Vision Simulation Filter"
                  onClick={() => {
                    const nextVal = !cvdSimulateEnabled;
                    setSettings((prev) => ({ ...prev, cvdSimulateScreen: nextVal }));
                    showToast(
                      nextVal
                        ? 'Whole-App Vision Simulation Filter enabled'
                        : 'Whole-App Vision Simulation Filter disabled'
                    );
                  }}
                  className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 prizm-ui-noselect ${
                    cvdSimulateEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform absolute top-1 ${
                      cvdSimulateEnabled ? 'left-5' : 'left-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Applies a real-time color-vision simulation filter across the entire workspace.
              </p>
            </div>

            <div className="text-xs font-medium text-[var(--text-secondary)]">
              {currentCvdMode === 'normal'
                ? 'Choose Protanopia, Deuteranopia, Tritanopia, or Achromatopsia above to preview simulation.'
                : cvdSimulateEnabled
                  ? `Active simulation filter: ${CVD_MODES.find((m) => m.id === currentCvdMode)?.label}`
                  : `Ready to simulate ${CVD_MODES.find((m) => m.id === currentCvdMode)?.label} when toggled on.`}
            </div>
          </div>
        </div>
      </section>

      {/* Direct Message Auto-Clear Retention Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <MessageSquare size={18} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--text)]">
                Direct message history retention
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              DM message history never clears automatically unless you change this default policy or configure per-chat retention in Messages.
            </p>
          </div>

          <div className="w-full sm:w-72">
            <CustomSelect
              value={settings.dmRetention || DEFAULT_DM_RETENTION_MODE}
              onChange={(val) => {
                const mode = val as DmRetentionMode;
                setSettings((prev) => ({ ...prev, dmRetention: mode }));
                showToast(
                  mode === 'never'
                    ? 'DM history retention set to Never auto-clear'
                    : mode === '24h'
                      ? 'DM history retention set to Clear after 24 hours'
                      : 'DM history retention set to Clear after viewing',
                  'success'
                );
              }}
              options={[
                { value: 'never', label: 'Never auto-clear (Default)' },
                { value: '24h', label: 'Clear after 24 hours' },
                { value: 'after_viewing', label: 'Clear after viewing' },
              ]}
              ariaLabel="Direct Message History Retention"
            />
          </div>
        </div>
      </section>

      {/* Cookie Preferences Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Cookie size={18} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--text)]">Cookie preferences</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent)] prizm-ui-noselect">
                <ShieldCheck size={12} /> {consentSummary.label}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {consentSummary.detail}
            </p>
          </div>

          <button
            type="button"
            onClick={() => reopenCookieBanner()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <Cookie size={14} /> Manage cookie preferences
          </button>
        </div>
      </section>

      {/* Data Management & Reset to Defaults */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--text)]">Data &amp; workspace reset</h2>
        <div className="flex flex-wrap gap-3 prizm-ui-noselect">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-xs font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect min-h-10"
          >
            <RotateCcw size={14} /> Reset to defaults
          </button>
          {user && (
            <>
              <button
                type="button"
                onClick={handleClearSavedColors}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-prizm-status-danger prizm-status-danger text-xs font-medium hover:opacity-90 cursor-pointer prizm-ui-noselect min-h-10"
                style={{ backgroundColor: 'color-mix(in srgb, var(--status-danger) 12%, transparent)' }}
              >
                <Trash2 size={14} /> Clear saved colors
              </button>
              <button
                type="button"
                onClick={handleClearSavedPalettes}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-prizm-status-danger prizm-status-danger text-xs font-medium hover:opacity-90 cursor-pointer prizm-ui-noselect min-h-10"
                style={{ backgroundColor: 'color-mix(in srgb, var(--status-danger) 12%, transparent)' }}
              >
                <Trash2 size={14} /> Clear Saved Palettes
              </button>
            </>
          )}
        </div>
      </section>

      {/* Support */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <Bug size={18} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--text)]">Report a bug</h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Tell us what went wrong. Your report includes the current page and browser context.
            </p>
          </div>
          <BugReportLink className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs hover:no-underline hover:border-[var(--accent)]">
            <Bug size={14} /> Report a bug
          </BugReportLink>
        </div>
      </section>

      {/* Full Categorized Keyboard Controls Directory */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Keyboard size={18} className="text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--text)]">Keyboard controls directory</h2>
          </div>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer prizm-ui-noselect"
          >
            Open Quick Modal (?)
          </button>
        </div>

        <div className="space-y-4">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="text-xs font-bold text-[var(--text-secondary)] mb-2">
                {cat}
              </div>
              <div className="divide-y divide-[var(--border)] rounded-2xl bg-[var(--background)]">
                {KEYBOARD_SHORTCUTS.filter((s) => s.category === cat).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                  >
                    <span className="text-[var(--text)]">{item.description}</span>
                    <kbd className="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] font-mono font-bold text-[var(--accent)]">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
