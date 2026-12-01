import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Bot,
  ChevronDown,
  Code2,
  Compass,
  Contrast,
  ExternalLink,
  History,
  Home,
  Info,
  Keyboard,
  Layers,
  Layout,
  Menu,
  MessageSquare,
  Palette,
  Pipette,
  Settings,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  User,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { PrizmLogo } from './ui/PrizmLogo.tsx';
import { CrownBadge } from './ui/CrownBadge.tsx';
import { NotificationBell } from './ui/NotificationBell.tsx';
import { BugReportButton } from './ui/BugReportButton.tsx';
import { MessagesQuickModal } from './messages/MessagesQuickModal.tsx';
import { isPaidTier, hasProAccess } from '../utils/plans.ts';
import { isRouteMarkedComingSoon } from '../utils/siteStateHelpers.ts';

/** `hue`: the item's own soft color, used for its icon tile (see .prizm-nav-hue in index.css). */
type NavItem = { id: string; label: string; hint: string; icon: LucideIcon; hue: string };

/** Inline style that hands an item's hue to the .prizm-nav-hue CSS. */
function hueStyle(hue: string | undefined): CSSProperties | undefined {
  return hue ? ({ '--nav-hue': hue } as CSSProperties) : undefined;
}
type NavSection = { label: string; items: NavItem[] };
type CategoryId = 'explore' | 'create' | 'community' | 'workspace';
type MenuId = CategoryId | 'account';
type NavCategory = { id: CategoryId; label: string; sections: NavSection[] };

/**
 * Every Studio destination, grouped into the topbar's categories. Each route appears exactly
 * once here; the account menu (Profile / Settings / Saved Palettes) is extra quick access.
 */
export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'explore',
    label: 'Explore',
    sections: [
      {
        label: 'Explore and learn',
        items: [
          { id: 'home', hue: '#6F86C9', label: 'Home', hint: 'Start here', icon: Home },
          { id: 'explorer', hue: '#3FA7A9', label: 'Color Explorer', hint: 'Inspect any color', icon: Compass },
          { id: 'harmony', hue: '#8B75C9', label: 'Color Harmony', hint: 'Harmony rules', icon: Layers },
          { id: 'pairing', hue: '#C9759A', label: 'Color Pairing', hint: 'Colors that work together', icon: Palette },
          { id: 'catalog', hue: '#C99A4F', label: 'Color Catalog', hint: 'Browse named colors', icon: Sparkles },
        ],
      },
      {
        label: 'Daily picks',
        items: [
          { id: 'daily-color', hue: '#D9893A', label: 'Color of the Day', hint: "Today's color", icon: Sun },
          { id: 'daily-palette', hue: '#B0679E', label: 'Palette of the Day', hint: "Today's palette", icon: Palette },
        ],
      },
    ],
  },
  {
    id: 'create',
    label: 'Create',
    sections: [
      {
        label: 'Create',
        items: [
          { id: 'quick-create', hue: '#7C6FD0', label: 'Quick Create', hint: 'Instant palettes', icon: Wand2 },
          { id: 'palette-maker', hue: '#4F9A7A', label: 'Palette Maker', hint: 'Build by hand', icon: Sliders },
          { id: 'gradient-generator', hue: '#D0716F', label: 'Gradient Generator', hint: 'Blend colors', icon: Palette },
          { id: 'eyedropper', hue: '#4F9BCF', label: 'Image Eyedropper', hint: 'Colors from images', icon: Pipette },
          { id: 'photo-editor', hue: '#D6669B', label: 'Photo Editor', hint: 'Adjust, filters & effects', icon: SlidersHorizontal },
        ],
      },
      {
        label: 'Check and export',
        items: [
          { id: 'contrast', hue: '#7A9E4F', label: 'Contrast Checker', hint: 'WCAG contrast', icon: Contrast },
          { id: 'design-preview', hue: '#A06FC9', label: 'Design Preview', hint: 'See it on a UI', icon: Layout },
          { id: 'css-generator', hue: '#4F7FC9', label: 'CSS Generator', hint: 'Export code', icon: Code2 },
        ],
      },
    ],
  },
  {
    id: 'community',
    label: 'Community',
    sections: [
      {
        label: 'Community',
        items: [
          { id: 'feed', hue: '#C9804F', label: 'Community Feed', hint: 'Shared palettes', icon: Users },
          { id: 'messages', hue: '#3FA88A', label: 'Messages', hint: 'Direct messages', icon: MessageSquare },
          { id: 'ai', hue: '#9B7BD6', label: 'Prizm AI', hint: 'Ask about color', icon: Bot },
        ],
      },
      {
        label: 'Your account',
        items: [
          { id: 'saved', hue: '#C7A23F', label: 'Saved Palettes', hint: 'Your library', icon: Bookmark },
          { id: 'profile', hue: '#5F94C9', label: 'Profile', hint: 'Profile & friends', icon: User },
        ],
      },
    ],
  },
  {
    id: 'workspace',
    label: 'Workspace',
    sections: [
      {
        label: 'Workspace',
        items: [
          { id: 'updates', hue: '#8E9A4F', label: 'Updates', hint: "What's new", icon: History },
          { id: 'settings', hue: '#7D8BA6', label: 'Settings', hint: 'Theme & accessibility', icon: Settings },
          { id: 'about', hue: '#5FA8C9', label: 'About Prizm', hint: 'Who builds Prizm', icon: Info },
        ],
      },
    ],
  },
];

const ADMIN_ITEM: NavItem = {
  id: 'developer',
  hue: '#C9606E',
  label: 'Administrator Tools',
  hint: 'Administration',
  icon: Terminal,
};

const RESOURCE_HUES = { portal: '#5B8FD6', cssReference: '#B08A5A', keyboard: '#8C80B4' };

/** Hue per route id, so the account menu matches the same destinations in the mega menus. */
const ITEM_HUES: Record<string, string> = Object.fromEntries(
  NAV_CATEGORIES.flatMap((c) => c.sections.flatMap((s) => s.items.map((i) => [i.id, i.hue])))
);

const ACCOUNT_ITEM_IDS = ['profile', 'messages', 'settings', 'saved'];
const ACCOUNT_ICONS: Record<string, LucideIcon> = {
  profile: User,
  messages: MessageSquare,
  settings: Settings,
  saved: Bookmark,
};
const ACCOUNT_LABELS: Record<string, string> = {
  profile: 'Profile',
  messages: 'Messages',
  settings: 'Settings',
  saved: 'Saved Palettes',
};

const CSS_REFERENCE_URL = 'https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value';
const UPGRADE_MESSAGE =
  'Upgrade to unlock Plus (1,000 daily AI credits) or Pro (3,000 daily AI credits, 50 palettes, 200 colors, unlimited moods, and full export bundles).';

const HOVER_CLOSE_DELAY_MS = 220;
const HOVER_CLICK_GRACE_MS = 450;

function categoryOf(pageId: string): CategoryId | null {
  if (pageId === 'developer') return 'workspace';
  for (const cat of NAV_CATEGORIES) {
    if (cat.sections.some((s) => s.items.some((i) => i.id === pageId))) return cat.id;
  }
  return null;
}

function countLabel(n: number): string {
  return n > 99 ? '99+' : String(n);
}

/** Moves focus between the focusable entries of a menu panel with the arrow keys. */
function handlePanelArrowKeys(e: ReactKeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-nav-entry]'));
  if (!items.length) return;
  e.preventDefault();
  const idx = items.indexOf(document.activeElement as HTMLElement);
  let next = 0;
  if (e.key === 'End') next = items.length - 1;
  else if (e.key === 'ArrowDown') next = idx < 0 ? 0 : (idx + 1) % items.length;
  else if (e.key === 'ArrowUp') next = idx <= 0 ? items.length - 1 : idx - 1;
  items[next]?.focus();
}

export function Topbar() {
  const {
    currentPage,
    navigate,
    user,
    friendRequests,
    planTier,
    isAdmin,
    isModerator,
    entitlements,
    openCheckoutModal,
    setShortcutsOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    unreadMessagesCount,
    pendingMessageRequestsCount,
    siteStatus,
    activeColor,
    openColorPicker,
    setActiveColor,
    sessionRestoring,
  } = usePrizm();

  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [messagesModalOpen, setMessagesModalOpen] = useState(false);
  const closeMessagesModal = useCallback(() => setMessagesModalOpen(false), []);
  const [mobileExpanded, setMobileExpanded] = useState<CategoryId | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<MenuId, HTMLDivElement | null>>>({});
  const closeTimer = useRef<number | null>(null);
  const hoverOpenedAt = useRef(0);

  const totalDmAlerts = user ? (unreadMessagesCount || 0) + (pendingMessageRequestsCount || 0) : 0;
  const incomingFriendRequestsCount = user ? (friendRequests?.incoming?.length || 0) : 0;
  const isOwner = Boolean(user && (user.isOwner || planTier === 'owner'));
  const isMaggie = Boolean(
    user && !isOwner && (user.customBadge === 'maggie_rose' || user.customBadge === 'custom_shark')
  );
  const isStaff = isAdmin || isModerator || isMaggie;
  const isPaid = Boolean(user && !isOwner && isPaidTier(planTier));
  const hasPro = hasProAccess(entitlements);
  const showUpgradeCta = !isOwner && !isStaff && !isPaid && !hasPro;
  const showAdmin = Boolean(user?.adminAccess);
  const activeCategory = categoryOf(currentPage);

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const closeMenus = useCallback(() => {
    cancelClose();
    setOpenMenu(null);
  }, [cancelClose]);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      setOpenMenu(null);
    }, HOVER_CLOSE_DELAY_MS);
  }, [cancelClose]);

  useEffect(() => () => cancelClose(), [cancelClose]);

  // Any navigation closes every menu and the mobile panel.
  useEffect(() => {
    setOpenMenu(null);
    setMobileDrawerOpen(false);
  }, [currentPage, setMobileDrawerOpen]);

  // Outside click / tap, Escape, resize.
  useEffect(() => {
    if (!openMenu && !mobileDrawerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && headerRef.current?.contains(target)) return;
      closeMenus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (openMenu) {
        const trigger = triggerRefs.current[openMenu];
        closeMenus();
        trigger?.focus();
      } else {
        setMobileDrawerOpen(false);
      }
    };
    const onResize = () => closeMenus();
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onResize);
    };
  }, [openMenu, mobileDrawerOpen, closeMenus, setMobileDrawerOpen]);

  // The compact panel only exists below the desktop breakpoint.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (mq.matches) setMobileDrawerOpen(false);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [setMobileDrawerOpen]);

  // Lock page scroll behind the compact panel; open the active route's category.
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    setOpenMenu(null);
    setMobileExpanded(categoryOf(currentPage) || 'explore');
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileDrawerOpen]);

  const go = (pageId: string) => {
    closeMenus();
    setMobileDrawerOpen(false);
    navigate(pageId);
  };

  const openUpgrade = () => {
    closeMenus();
    setMobileDrawerOpen(false);
    openCheckoutModal(UPGRADE_MESSAGE);
  };

  const openShortcuts = () => {
    closeMenus();
    setMobileDrawerOpen(false);
    setShortcutsOpen(true);
  };

  // ---- Trigger behaviour: hover (mouse), click / tap, keyboard ----
  const onTriggerPointerEnter = (id: MenuId) => (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    cancelClose();
    if (openMenu !== id) {
      hoverOpenedAt.current = Date.now();
      setOpenMenu(id);
    }
  };

  const onTriggerClick = (id: MenuId) => {
    cancelClose();
    if (openMenu === id) {
      // A click right after hover-opening is the same intent; keep it open.
      if (Date.now() - hoverOpenedAt.current < HOVER_CLICK_GRACE_MS) return;
      setOpenMenu(null);
    } else {
      hoverOpenedAt.current = 0;
      setOpenMenu(id);
    }
  };

  const focusFirstEntry = (id: MenuId) => {
    window.requestAnimationFrame(() => {
      panelRefs.current[id]?.querySelector<HTMLElement>('[data-nav-entry]')?.focus();
    });
  };

  const triggerOrder: MenuId[] = [...NAV_CATEGORIES.map((c) => c.id), 'account'];

  const onTriggerKeyDown = (id: MenuId) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cancelClose();
      setOpenMenu(id);
      focusFirstEntry(id);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const visible = triggerOrder.filter((t) => triggerRefs.current[t]?.offsetParent);
      const i = visible.indexOf(id);
      const next = visible[(i + (e.key === 'ArrowRight' ? 1 : -1) + visible.length) % visible.length];
      if (next) {
        triggerRefs.current[next]?.focus();
        if (openMenu) setOpenMenu(next);
      }
    }
  };

  // Focus leaving the topbar (Tab) closes any open menu.
  const onHeaderBlur = (e: ReactFocusEvent<HTMLElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && !headerRef.current?.contains(next)) closeMenus();
  };

  // ---- Rendering helpers ----
  const renderBadges = (id: string) => {
    const isComingSoon = isRouteMarkedComingSoon(id, siteStatus);
    const messages = id === 'messages' && totalDmAlerts > 0;
    const friends = id === 'profile' && incomingFriendRequestsCount > 0;
    if (!isComingSoon && !messages && !friends) return null;
    return (
      <span className="ml-auto flex items-center gap-1 shrink-0">
        {isComingSoon ? (
          <span
            title="Coming Soon"
            aria-label="Coming Soon"
            className="px-1.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide leading-none bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/35"
          >
            Soon
          </span>
        ) : null}
        {messages ? (
          <span
            className="px-1.5 py-0.5 rounded-full text-xs font-bold leading-none bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums"
            aria-label={`${totalDmAlerts} unread message or request${totalDmAlerts === 1 ? '' : 's'}`}
          >
            {countLabel(totalDmAlerts)}
          </span>
        ) : null}
        {friends ? (
          <span
            className="px-1.5 py-0.5 rounded-full text-xs font-bold leading-none bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums"
            aria-label={`${incomingFriendRequestsCount} pending friend request${incomingFriendRequestsCount === 1 ? '' : 's'}`}
          >
            {countLabel(incomingFriendRequestsCount)}
          </span>
        ) : null}
      </span>
    );
  };

  const renderItem = (item: NavItem, opts: { withHint: boolean }) => {
    const Icon = item.icon;
    const active = currentPage === item.id;
    return (
      <button
        key={item.id}
        type="button"
        data-nav-entry
        onClick={() => go(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect min-h-10 ${
          active
            ? 'bg-[var(--panel)] text-[var(--text)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
        }`}>
        <span
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border prizm-nav-hue ${
            active ? 'ring-1 ring-[var(--accent)]/50' : ''
          }`}
          style={hueStyle(item.hue)}
        >
          <Icon size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[13px] truncate ${active ? 'font-medium' : 'font-medium text-[var(--text)]'}`}>
            {item.label}
          </span>
          {opts.withHint ? (
            <span className="block text-xs text-[var(--text-secondary)] truncate">{item.hint}</span>
          ) : null}
        </span>
        {renderBadges(item.id)}
      </button>
    );
  };

  const sectionHeading = (label: string) => (
    <div className="px-2.5 mb-2 text-xs font-medium text-[var(--text-secondary)] prizm-ui-noselect">
      {label}
    </div>
  );

  const resourceLinks = (
    <>
      <a
        href="/developer-portal"
        target="_blank"
        rel="noopener noreferrer"
        data-nav-entry
        onClick={() => {
          closeMenus();
          setMobileDrawerOpen(false);
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect"
      >
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border prizm-nav-hue"
          style={hueStyle(RESOURCE_HUES.portal)}
        >
          <Code2 size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium text-[var(--text)] truncate">Developer Portal</span>
          <span className="block text-xs truncate">Opens in a new tab</span>
        </span>
        <ExternalLink size={13} className="shrink-0 opacity-80" aria-hidden="true" />
      </a>
      <a
        href={CSS_REFERENCE_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-nav-entry
        onClick={() => {
          closeMenus();
          setMobileDrawerOpen(false);
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect"
      >
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border prizm-nav-hue"
          style={hueStyle(RESOURCE_HUES.cssReference)}
        >
          <ArrowUpRight size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium text-[var(--text)] truncate">CSS reference</span>
          <span className="block text-xs truncate">MDN color values</span>
        </span>
        <ArrowUpRight size={13} className="shrink-0 opacity-80" aria-hidden="true" />
      </a>
    </>
  );

  const shortcutsEntry = (
    <button
      type="button"
      data-nav-entry
      onClick={openShortcuts}
      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect min-h-10"
    >
      <span
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border prizm-nav-hue"
        style={hueStyle(RESOURCE_HUES.keyboard)}
      >
        <Keyboard size={15} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-[var(--text)] truncate">Keyboard controls</span>
        <span className="block text-xs truncate">Press ? anywhere</span>
      </span>
    </button>
  );

  const upgradeEntry = showUpgradeCta ? (
    <button
      type="button"
      data-nav-entry
      onClick={openUpgrade}
      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-[var(--crown-gold)]/40 bg-[var(--crown-gold-soft)] hover:border-[var(--crown-gold)] transition-colors cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--crown-gold)] prizm-ui-noselect min-h-10"
    >
      <span className="text-xs font-medium text-[var(--text)] truncate">Upgrade to Pro</span>
      <CrownBadge label="Pro" size={12} />
    </button>
  ) : null;

  /** Columns for a category's mega menu / mobile accordion (Workspace adds Resources & Administration). */
  const categoryColumns = (cat: NavCategory, withHint: boolean) => {
    const columns = cat.sections.map((section) => (
      <div key={section.label} className="min-w-0">
        {sectionHeading(section.label)}
        <div className="space-y-0.5">
          {section.items.map((item) => renderItem(item, { withHint }))}
          {cat.id === 'workspace' && section.label === 'Workspace' ? shortcutsEntry : null}
        </div>
      </div>
    ));
    if (cat.id === 'workspace') {
      columns.push(
        <div key="resources" className="min-w-0">
          {sectionHeading('Resources')}
          <div className="space-y-0.5">{resourceLinks}</div>
        </div>
      );
      if (showAdmin) {
        columns.push(
          <div key="administration" className="min-w-0">
            {sectionHeading('Administration')}
            <div className="space-y-0.5">{renderItem(ADMIN_ITEM, { withHint })}</div>
          </div>
        );
      }
    }
    return columns;
  };

  const communityAlerts = totalDmAlerts + incomingFriendRequestsCount;

  const avatar = (sizeClass: string) =>
    sessionRestoring && !user ? (
      // Restoring a signed-in session: a neutral placeholder instead of the guest icon.
      <span
        aria-hidden="true"
        className={`${sizeClass} rounded-[20%] bg-[var(--panel)] border border-[var(--border)] animate-pulse motion-reduce:animate-none shrink-0`}
      />
    ) : user?.avatarDataUrl ? (
      <img
        src={user.avatarDataUrl}
        alt=""
        className={`${sizeClass} rounded-[20%] object-cover border border-[var(--border)] shrink-0`}
      />
    ) : (
      <span
        className={`${sizeClass} rounded-[20%] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0`}
      >
        {user ? user.username.slice(0, 1).toUpperCase() : <User size={14} />}
      </span>
    );

  const openCategory = NAV_CATEGORIES.find((c) => c.id === openMenu) || null;
  const openColumns = openCategory ? categoryColumns(openCategory, true) : [];

  return (
    <header
      ref={headerRef}
      onBlur={onHeaderBlur}
      className="sticky top-0 z-40 w-full h-14 lg:h-16 bg-[var(--background)] border-b border-[var(--border)] prizm-ui-noselect"
    >
      <div className="h-full max-w-[1600px] mx-auto px-3 sm:px-5 flex items-center gap-2 lg:gap-4">
        {/* Compact navigation toggle (below desktop) */}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
          aria-label={mobileDrawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileDrawerOpen}
          aria-controls="prizm-compact-nav"
          className="lg:hidden p-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center"
        >
          {mobileDrawerOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <button
          type="button"
          onClick={() => go('home')}
          aria-label="Prizm home"
          className="shrink-0 cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <PrizmLogo size={26} />
        </button>

        {/* Desktop category triggers + mega menus */}
        <nav
          aria-label="Primary navigation"
          className="relative hidden lg:flex self-stretch items-stretch gap-0.5 ml-2"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') cancelClose();
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse' && openMenu && openMenu !== 'account') scheduleClose();
          }}
        >
          {NAV_CATEGORIES.map((cat) => {
            const isOpen = openMenu === cat.id;
            const isActive = activeCategory === cat.id;
            return (
              <div key={cat.id} className="flex items-center">
                <button
                  ref={(el) => {
                    triggerRefs.current[cat.id] = el;
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`prizm-menu-${cat.id}`}
                  onPointerEnter={onTriggerPointerEnter(cat.id)}
                  onClick={() => onTriggerClick(cat.id)}
                  onKeyDown={onTriggerKeyDown(cat.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                    isOpen
                      ? 'bg-[var(--panel)] text-[var(--text)]'
                      : isActive
                        ? 'text-[var(--text)] hover:bg-[var(--panel)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                  }`}>
                  {cat.label}
                  {cat.id === 'community' && communityAlerts > 0 ? (
                    <span
                      className="px-1.5 py-0.5 rounded-full text-xs font-bold leading-none bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums"
                      aria-label={`${communityAlerts} new`}
                    >
                      {countLabel(communityAlerts)}
                    </span>
                  ) : null}
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={`transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
                  />
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-3 right-3 -bottom-[13px] h-[2px] bg-[var(--color-mark)]"
                    />
                  ) : null}
                  {isActive ? <span className="sr-only">(current section)</span> : null}
                </button>
              </div>
            );
          })}

          {openCategory ? (
            <div
              id={`prizm-menu-${openCategory.id}`}
              ref={(el) => {
                panelRefs.current[openCategory.id] = el;
              }}
              role="region"
              aria-label={`${openCategory.label} menu`}
              onKeyDown={handlePanelArrowKeys}
              className={`absolute left-0 top-full ${
                openColumns.length > 2 ? 'w-[min(52rem,calc(100vw-10rem))]' : 'w-[min(36rem,calc(100vw-10rem))]'
              } max-h-[calc(100vh-5rem)] overflow-y-auto rounded-b-2xl border border-t-0 border-[var(--border)] bg-[var(--surface)] shadow-2xl`}
            >
              <div
                className="grid gap-x-6 gap-y-5 p-5"
                style={{ gridTemplateColumns: `repeat(${Math.max(2, openColumns.length)}, minmax(0, 1fr))` }}
              >
                {openColumns}
              </div>
              {openCategory.id === 'workspace' && upgradeEntry ? (
                <div className="px-5 pb-5 -mt-1 max-w-xs">{upgradeEntry}</div>
              ) : null}
            </div>
          ) : null}
        </nav>

        <div className="flex-1" />

        {/* Right cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {showUpgradeCta ? (
            <button
              type="button"
              onClick={openUpgrade}
              className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--crown-gold)]/40 bg-[var(--crown-gold-soft)] hover:border-[var(--crown-gold)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--crown-gold)] min-h-10"
            >
              Upgrade
              <CrownBadge label="Pro" size={12} />
            </button>
          ) : null}

          {/* Workspace tools: bug report + active color (moved up from the page header) */}
          <BugReportButton />
          <button
            type="button"
            onClick={() => openColorPicker(activeColor, setActiveColor)}
            title="Change active workspace color"
            aria-label={`Active color ${activeColor}. Click to change`}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
          >
            <span
              className="w-3.5 h-3.5 rounded-[4px] border border-[var(--border)] shrink-0"
              style={{ backgroundColor: activeColor }}
            />
            <span className="hidden 2xl:inline text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              Active color
            </span>
            <span className="hidden sm:inline text-xs font-mono font-medium text-[var(--text)]">{activeColor}</span>
          </button>

          <NotificationBell />

          {user ? (
            <button
              type="button"
              onClick={() => {
                closeMenus();
                setMobileDrawerOpen(false);
                // Already on the Messages page: the full inbox is right there.
                if (currentPage !== 'messages') setMessagesModalOpen(true);
              }}
              title="Messages"
              aria-haspopup="dialog"
              aria-expanded={messagesModalOpen}
              aria-current={currentPage === 'messages' ? 'page' : undefined}
              aria-label={totalDmAlerts > 0 ? `Messages, ${totalDmAlerts} new` : 'Messages'}
              className={`relative p-2 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center ${
                messagesModalOpen || currentPage === 'messages'
                  ? 'text-[var(--text)] bg-[var(--panel)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
              }`}>
              <MessageSquare size={17} />
              {totalDmAlerts > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-bold leading-4 text-center tabular-nums border border-[var(--surface)]"
                >
                  {countLabel(totalDmAlerts)}
                </span>
              ) : null}
            </button>
          ) : null}

          <button
            type="button"
            onClick={openShortcuts}
            title="Keyboard Controls (?)"
            aria-label="Open keyboard controls"
            className="hidden sm:inline-flex p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <Keyboard size={17} />
          </button>

          {/* Account avatar + dropdown */}
          <div
            className="relative self-stretch flex items-center"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') cancelClose();
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse' && openMenu === 'account') scheduleClose();
            }}
          >
            <button
              ref={(el) => {
                triggerRefs.current.account = el;
              }}
              type="button"
              aria-expanded={openMenu === 'account'}
              aria-controls="prizm-menu-account"
              aria-label={user ? `Account menu for @${user.username}` : 'Account menu (guest)'}
              onPointerEnter={onTriggerPointerEnter('account')}
              onClick={() => onTriggerClick('account')}
              onKeyDown={onTriggerKeyDown('account')}
              className={`relative p-1 rounded-[20%] border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center ${
                openMenu === 'account' ? 'border-[var(--accent)]' : 'border-transparent hover:border-[var(--border)]'
              }`}>
              {avatar('w-8 h-8')}
              {incomingFriendRequestsCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--accent)] border-2 border-[var(--surface)]"
                />
              ) : null}
            </button>

            {openMenu === 'account' ? (
              <div
                id="prizm-menu-account"
                ref={(el) => {
                  panelRefs.current.account = el;
                }}
                role="region"
                aria-label="Account menu"
                onKeyDown={handlePanelArrowKeys}
                className="absolute right-0 top-full w-64 max-w-[calc(100vw-1.5rem)] rounded-b-2xl rounded-tl-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-2"
              >
                <div className="flex items-center gap-2.5 px-2.5 pt-1.5 pb-2.5 mb-1 border-b border-[var(--border)]">
                  {avatar('w-9 h-9')}
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--text)] truncate">
                      {user ? user.displayName || user.username : sessionRestoring ? 'Signing in…' : 'Guest Mode'}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {user ? `@${user.username}` : sessionRestoring ? 'Restoring your session' : 'Sign in to save'}
                    </div>
                  </div>
                </div>
                {ACCOUNT_ITEM_IDS.map((id) => {
                  const Icon = ACCOUNT_ICONS[id];
                  const active = currentPage === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-nav-entry
                      onClick={() => go(id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
                          : 'text-[var(--text)] font-medium hover:bg-[var(--panel)]'
                      }`}>
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border prizm-nav-hue"
                        style={hueStyle(ITEM_HUES[id])}
                      >
                        <Icon size={14} />
                      </span>
                      <span className="truncate">{ACCOUNT_LABELS[id]}</span>
                      {(id === 'profile' && incomingFriendRequestsCount > 0) || (id === 'messages' && totalDmAlerts > 0)
                        ? renderBadges(id)
                        : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Compact navigation panel (tablet & mobile) */}
      {mobileDrawerOpen ? (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileDrawerOpen(false)}
            className="lg:hidden fixed inset-x-0 top-14 bottom-0 z-40 bg-black/50"
          />
          <nav
            id="prizm-compact-nav"
            aria-label="Primary navigation"
            className="lg:hidden fixed inset-x-0 top-14 z-50 max-h-[calc(100dvh-3.5rem)] overflow-y-auto bg-[var(--surface)] border-b border-[var(--border)] shadow-2xl"
          >
            <div className="max-w-3xl mx-auto p-3 sm:p-4 space-y-1.5">
              {NAV_CATEGORIES.map((cat) => {
                const expanded = mobileExpanded === cat.id;
                const isActive = activeCategory === cat.id;
                return (
                  <div key={cat.id} className="rounded-2xl border border-[var(--border)] bg-[var(--background)]">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`prizm-compact-${cat.id}`}
                      onClick={() => setMobileExpanded(expanded ? null : cat.id)}
                      className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      <span className={`inline-flex items-center gap-2 text-sm font-bold ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text)]'}`}>
                        {cat.label}
                        {isActive ? <span className="sr-only"> (current section)</span> : null}
                      </span>
                      <span className="flex items-center gap-2">
                        {cat.id === 'community' && communityAlerts > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-full text-xs font-bold leading-none bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums">
                            {countLabel(communityAlerts)}
                          </span>
                        ) : null}
                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          className={`text-[var(--text-secondary)] transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>
                    {expanded ? (
                      <div
                        id={`prizm-compact-${cat.id}`}
                        className="px-2 pb-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4"
                      >
                        {categoryColumns(cat, false)}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {upgradeEntry ? <div className="pt-1">{upgradeEntry}</div> : null}
            </div>
          </nav>
        </>
      ) : null}

      <MessagesQuickModal open={messagesModalOpen && Boolean(user)} onClose={closeMessagesModal} />
    </header>
  );
}
