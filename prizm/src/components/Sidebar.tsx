import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Bot,
  Code2,
  Compass,
  Contrast,
  Home,
  Keyboard,
  Layers,
  Layout,
  Palette,
  Pipette,
  Sliders,
  Sparkles,
  Sun,
  Terminal,
  User,
  Users,
  Wand2,
  Settings,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { PrizmLogo } from './ui/PrizmLogo.tsx';
import { CrownBadge } from './ui/CrownBadge.tsx';
import { OwnerGemBadge } from './ui/OwnerGemBadge.tsx';
import { AdminShieldBadge } from './ui/AdminShieldBadge.tsx';
import { PLAN_CATALOG, isPaidTier } from '../utils/plans.ts';

export const NAV_GROUPS = [
  {
    label: 'Explore & Learn',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'explorer', label: 'Color Explorer', icon: Compass },
      { id: 'harmony', label: 'Color Harmony', icon: Layers },
      { id: 'pairing', label: 'Color Pairing', icon: Palette },
      { id: 'theory', label: 'Color Theory', icon: BookOpen },
      { id: 'catalog', label: 'Color Catalog', icon: Sparkles },
    ],
  },
  {
    label: 'Daily Highlight',
    items: [
      { id: 'daily-color', label: 'Color of the Day', icon: Sun },
    ],
  },
  {
    label: 'Create & Validate',
    items: [
      { id: 'quick-create', label: 'Quick Create', icon: Wand2 },
      { id: 'palette-maker', label: 'Palette Maker', icon: Sliders },
      { id: 'gradient-generator', label: 'Gradient Generator', icon: Palette },
      { id: 'eyedropper', label: 'Image Eyedropper', icon: Pipette },
      { id: 'contrast', label: 'Contrast Checker', icon: Contrast },
      { id: 'design-preview', label: 'Design Preview', icon: Layout },
      { id: 'css-generator', label: 'CSS Generator', icon: Code2 },
    ],
  },
  {
    label: 'Account & Community',
    items: [
      { id: 'feed', label: 'Community Feed', icon: Users },
      { id: 'saved', label: 'Saved Palettes', icon: Bookmark },
      { id: 'ai', label: 'Prizm AI', icon: Bot },
      { id: 'profile', label: 'Profile', icon: User },
    ],
  },
  {
    label: 'Workspace',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

export function Sidebar() {
  const {
    currentPage,
    navigate,
    activeColor,
    openColorPicker,
    setActiveColor,
    user,
    planTier,
    openCheckoutModal,
    setShortcutsOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  } = usePrizm();

  const resolvedPlan = PLAN_CATALOG[planTier] || PLAN_CATALOG.free;
  const isOwner = Boolean(user && (user.isOwner || resolvedPlan.id === 'owner'));
  const isAdmin = Boolean(user && !isOwner && (user.isAdmin || user.adminAccess));
  const isPaid = Boolean(user && !isOwner && isPaidTier(resolvedPlan.id));

  const NavBody = (
    <div className="flex flex-col h-full bg-[var(--surface)] border-r border-[var(--border)] prizm-ui-noselect">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-[var(--border)] shrink-0 prizm-ui-noselect">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="text-left cursor-pointer focus-visible:outline-none prizm-ui-noselect"
        >
          <PrizmLogo size={26} />
        </button>
        <div className="flex items-center gap-1 prizm-ui-noselect">
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard Controls (?)"
            aria-label="Open keyboard controls"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer prizm-ui-noselect"
          >
            <Keyboard size={16} />
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer prizm-ui-noselect"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 prizm-ui-noselect" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)] prizm-ui-noselect">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer prizm-ui-noselect ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                    }`}
                  >
                    <Icon size={16} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {user?.adminAccess ? (
          <div>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)] prizm-ui-noselect">
              Developer
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => navigate('developer')}
                aria-current={currentPage === 'developer' ? 'page' : undefined}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer prizm-ui-noselect ${
                  currentPage === 'developer'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                }`}
              >
                <Terminal size={16} className="shrink-0" />
                <span className="truncate">Developer Console</span>
              </button>
            </div>
          </div>
        ) : null}
      </nav>

      {/* Active Color, Profile, Plan Upgrade & CSS Reference Footer */}
      <div className="p-3 border-t border-[var(--border)] space-y-2 shrink-0 prizm-ui-noselect">
        <button
          type="button"
          onClick={() => openColorPicker(activeColor, (chosen) => setActiveColor(chosen))}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer text-left prizm-ui-noselect"
        >
          <span
            className="w-7 h-7 rounded-lg border border-white/15 shrink-0 shadow-sm"
            style={{ backgroundColor: activeColor }}
          />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Active Color
            </div>
            <div className="text-xs font-mono font-semibold text-[var(--text)] truncate">
              {activeColor}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('profile')}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] transition-colors cursor-pointer text-left prizm-ui-noselect"
        >
          {user?.avatarDataUrl ? (
            <img
              src={user.avatarDataUrl}
              alt={user.username}
              className="w-7 h-7 rounded-[20%] object-cover border border-[var(--border)] shrink-0"
            />
          ) : (
            <div className="w-7 h-7 rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
              {user ? user.username.slice(0, 1).toUpperCase() : <User size={14} />}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-semibold text-[var(--text)] truncate">
                {user ? user.displayName || user.username : 'Guest Mode'}
              </span>
              {isOwner ? (
                <OwnerGemBadge size={15} className="shrink-0" />
              ) : isAdmin ? (
                <>
                  <AdminShieldBadge size={14} className="shrink-0" />
                  {isPaid && (
                    <CrownBadge label={resolvedPlan.badge} size={10} className="shrink-0" />
                  )}
                </>
              ) : isPaid ? (
                <CrownBadge label={resolvedPlan.badge} size={10} className="shrink-0" />
              ) : null}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {user ? `@${user.username}` : 'Sign in to save'}
            </div>
          </div>
        </button>

        {isOwner ? (
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--owner-badge)]/35 bg-[var(--background)] hover:border-[var(--owner-badge)] transition-colors cursor-pointer text-left prizm-ui-noselect"
          >
            <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
              Studio Access
            </span>
            <OwnerGemBadge size={15} className="shrink-0" />
          </button>
        ) : isAdmin ? (
          isPaid ? (
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--crown-gold)]/35 bg-[var(--background)] hover:border-[var(--crown-gold)] transition-colors cursor-pointer text-left prizm-ui-noselect"
            >
              <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                Plan Tier
              </span>
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <AdminShieldBadge size={14} />
                <CrownBadge label={resolvedPlan.badge} size={11} />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--admin-badge)]/35 bg-[var(--background)] hover:border-[var(--admin-badge)] transition-colors cursor-pointer text-left prizm-ui-noselect"
            >
              <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                Studio Perks
              </span>
              <AdminShieldBadge size={14} className="shrink-0" />
            </button>
          )
        ) : isPaid ? (
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--crown-gold)]/35 bg-[var(--background)] hover:border-[var(--crown-gold)] transition-colors cursor-pointer text-left prizm-ui-noselect"
            title={`Active tier: ${resolvedPlan.label}`}
          >
            <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
              Plan Tier
            </span>
            <CrownBadge label={resolvedPlan.badge} size={12} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openCheckoutModal('Upgrade to unlock unlimited mood synth, 1,000 daily AI credits, 50 saved colors, and full export bundles.')}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--crown-gold)]/40 bg-[var(--crown-gold-soft)] hover:border-[var(--crown-gold)] transition-colors cursor-pointer text-left prizm-ui-noselect"
          >
            <span className="text-xs font-semibold text-[var(--text)] truncate">
              Upgrade to Pro
            </span>
            <CrownBadge label="Pro" size={12} />
          </button>
        )}

        <a
          href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors prizm-ui-noselect"
        >
          <span>CSS Reference</span>
          <ArrowUpRight size={13} className="shrink-0 opacity-80" />
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* Persistent Desktop Left Rail */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0 z-30">
        {NavBody}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside className="w-[260px] h-full" onClick={(e) => e.stopPropagation()}>
            {NavBody}
          </aside>
        </div>
      )}
    </>
  );
}
