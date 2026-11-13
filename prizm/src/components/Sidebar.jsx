import {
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
  Sliders,
  Sparkles,
  User,
  Users,
  Wand2,
  Settings,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { PrizmLogo } from './ui/PrizmLogo.jsx';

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
    label: 'Create & Validate',
    items: [
      { id: 'quick-create', label: 'Quick Create', icon: Wand2 },
      { id: 'palette-maker', label: 'Palette Maker', icon: Sliders },
      { id: 'gradient-generator', label: 'Gradient Generator', icon: Palette },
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
    setShortcutsOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
  } = usePrizm();

  const NavBody = (
    <div className="flex flex-col h-full bg-[var(--surface)] border-r border-[var(--border)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-[var(--border)] shrink-0">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="text-left cursor-pointer focus-visible:outline-none"
        >
          <PrizmLogo size={26} />
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard Controls (?)"
            aria-label="Open keyboard controls"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer"
          >
            <Keyboard size={16} />
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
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
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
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
      </nav>

      {/* Active Color & User Profile Footer */}
      <div className="p-3 border-t border-[var(--border)] space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => openColorPicker(activeColor, (chosen) => setActiveColor(chosen))}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer text-left"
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
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--panel)] hover:bg-[var(--panel-hover)] border border-[var(--border)] transition-colors cursor-pointer text-left"
        >
          {user?.avatarDataUrl ? (
            <img
              src={user.avatarDataUrl}
              alt={user.username}
              className="w-7 h-7 rounded-full object-cover border border-[var(--border)] shrink-0"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
              {user ? user.username.slice(0, 1).toUpperCase() : <User size={14} />}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[var(--text)] truncate">
              {user ? user.displayName || user.username : 'Guest Mode'}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {user ? `@${user.username}` : 'Sign in to save'}
            </div>
          </div>
        </button>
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
