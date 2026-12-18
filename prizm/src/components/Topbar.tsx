import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Bookmark,
  Bug,
  ChevronDown,
  ClipboardCheck,
  FileDown,
  FileCode,
  Code2,
  Compass,
  Contrast,
  Feather,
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
  Aperture,
  Sparkles,
  Sun,
  Tag,
  Terminal,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { PrizmLogo } from './ui/PrizmLogo.tsx';
import { NotificationBell } from './ui/NotificationBell.tsx';
import { MessagesQuickModal } from './messages/MessagesQuickModal.tsx';
import { getRouteOptionLabel, isRouteMarkedComingSoon } from '../utils/siteStateHelpers.ts';
import { openBugReportEmail } from './ui/BugReportButton.tsx';
import { MARKETPLACE_CATEGORIES, MARKETPLACE_PRODUCTS } from '../data/marketplaceCatalog.ts';
import { SketchArrow, SketchBox, SketchPeek, SketchUnderline } from './ui/Sketch.tsx';
import { contentList } from '../utils/content.ts';
import navText from '../../content/site/navigation.json';

/** `hue`: the item's own soft color, used for its icon tile (see .prizm-nav-hue in index.css). */
type NavItem = { id: string; label: string; hint: string; icon: LucideIcon; hue: string };

/** Inline style that hands an item's hue to the .prizm-nav-hue CSS. */
function hueStyle(hue: string | undefined): CSSProperties | undefined {
  return hue ? ({ '--nav-hue': hue } as CSSProperties) : undefined;
}
type NavSection = { label: string; items: NavItem[] };
type CategoryId = 'color' | 'design' | 'dev' | 'workspace';
/** The landing page's bar has two menus instead of the four categories. */
type LandingMenuId = 'products' | 'resources';
type MenuId = CategoryId | LandingMenuId | 'account';
type NavCategory = { id: CategoryId; label: string; sections: NavSection[]; home?: { id: string; label: string } };

/**
 * Every Studio destination, grouped into the topbar's categories. Each route appears exactly
 * once here; the account menu (Profile / Settings / Saved Palettes) is extra quick access.
 */
export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'color',
    label: 'Color',
    home: { id: 'color-home', label: 'All of Prizm Color' },
    sections: [
      {
        label: 'Make',
        items: [
          { id: 'quick-create', hue: '#7C6FD0', label: 'Quick Create', hint: 'Instant palettes', icon: Wand2 },
          { id: 'palette-maker', hue: '#4F9A7A', label: 'Palette Maker', hint: 'Build by hand', icon: Sliders },
          { id: 'eyedropper', hue: '#4F9BCF', label: 'Image Eyedropper', hint: 'Colors from images', icon: Pipette },
        ],
      },
      {
        label: 'Explore',
        items: [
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
    id: 'design',
    label: 'Design Studio',
    home: { id: 'design-home', label: 'All of Design Studio' },
    sections: [
      {
        label: 'Tools',
        items: [
          { id: 'palette-grader', hue: '#C2563B', label: 'Palette Grader', hint: 'Grade a palette', icon: ClipboardCheck },
          { id: 'photo-editor', hue: '#D6669B', label: 'Photo Editor', hint: 'Adjust, filters & effects', icon: SlidersHorizontal },
          { id: 'photo-editor-pro', hue: '#B8507F', label: 'Photo Editor Pro', hint: 'Curves, looks & LUTs', icon: Aperture },
          { id: 'gradient-generator', hue: '#D0716F', label: 'Gradient Generator', hint: 'Blend colors', icon: Palette },
          { id: 'contrast', hue: '#7A9E4F', label: 'Contrast Checker', hint: 'WCAG contrast', icon: Contrast },
          { id: 'design-preview', hue: '#A06FC9', label: 'Design Preview', hint: 'See it on a UI', icon: Layout },
          { id: 'palette-export', hue: '#3C7FB0', label: 'Palette Export', hint: 'Swatch files & code', icon: FileDown },
          { id: 'stylesheet-studio', hue: '#5A6BC4', label: 'Stylesheet Studio', hint: 'Design tokens in CSS', icon: FileCode },
        ],
      },
    ],
  },
  {
    id: 'dev',
    label: 'Developer',
    home: { id: 'developer-portal', label: 'All of the Developer Portal' },
    sections: [
      {
        label: 'Code',
        items: [
          { id: 'css-generator', hue: '#4F7FC9', label: 'CSS Generator', hint: 'Export code', icon: Code2 },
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
          { id: 'pricing', hue: '#C98A4F', label: 'Pricing', hint: 'Free and four plans', icon: Tag },
        ],
      },
    ],
  },
];

/**
 * Menu wording from content/site/navigation.json (Pages CMS) laid over the data above: category and
 * section names, and each page's label and hint by page id. Anything missing there keeps its value here.
 */
type NavText = { label?: string; hint?: string };
const PAGE_TEXT: Record<string, NavText | undefined> = navText.pages;
const MENU_TEXT: Record<string, { label?: string; home_label?: string; sections?: readonly string[] } | undefined> =
  navText.menus;
for (const category of NAV_CATEGORIES) {
  const text = MENU_TEXT[category.id];
  if (text?.label) category.label = text.label;
  if (category.home && text?.home_label) category.home.label = text.home_label;
  category.sections.forEach((section, i) => {
    const name = contentList(text?.sections)[i];
    if (name) section.label = name;
    for (const item of section.items) {
      item.label = PAGE_TEXT[item.id]?.label || item.label;
      item.hint = PAGE_TEXT[item.id]?.hint ?? item.hint;
    }
  });
}

const ADMIN_ITEM: NavItem = {
  id: 'developer',
  hue: '#C9606E',
  label: navText.admin.label || 'Administrator Tools',
  hint: navText.admin.hint,
  icon: Terminal,
};

const RESOURCE_HUES = { credits: '#B08A5A', keyboard: '#8C80B4', bug: '#C9606E' };

/**
 * The landing page's Products menu drills down: the three products, then one product's tools, and for the
 * Developer Portal the Marketplace's categories and one category's products (the owner's sketch, 2026-12-13).
 */
const PRODUCT_IDS: CategoryId[] = ['color', 'design', 'dev'];
const PRODUCT_NAMES: Record<string, string> = navText.landing.product_names;
/** Each product's pen colour: three of the prism's spectrum bands (tokens.css). */
const PRODUCT_INKS: Record<string, string> = {
  color: 'var(--color-spectrum-1)',
  design: 'var(--color-spectrum-6)',
  dev: 'var(--color-spectrum-5)',
};
/** The portal is a separate page load, so these are plain links. */
const PORTAL_TOOLS: readonly { label: string; href: string }[] = contentList(navText.landing.portal_tools);
/** '' = nothing open yet, else the open product ('color' | 'design' | 'dev'). */
type ProductsView = string;
const LANDING_MENUS: { id: LandingMenuId; label: string }[] = [
  { id: 'products', label: navText.landing.products },
  { id: 'resources', label: navText.landing.resources },
];
const workspaceItem = (id: string) =>
  NAV_CATEGORIES.find((c) => c.id === 'workspace')!.sections[0].items.find((i) => i.id === id)!;

/** Hue per route id, so the account menu matches the same destinations in the mega menus. */
const ITEM_HUES: Record<string, string> = {
  ...Object.fromEntries(NAV_CATEGORIES.flatMap((c) => c.sections.flatMap((s) => s.items.map((i) => [i.id, i.hue])))),
  // Account pages live only in the avatar menu (the Community menu went with the feed, 2026-12-12).
  messages: '#3FA88A', saved: '#C7A23F', profile: '#5F94C9',
};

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


const HOVER_CLOSE_DELAY_MS = 220;
const HOVER_CLICK_GRACE_MS = 450;

function categoryOf(pageId: string): CategoryId | null {
  if (pageId === 'developer') return 'workspace';
  for (const cat of NAV_CATEGORIES) {
    if (cat.home?.id === pageId) return cat.id;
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
    setShortcutsOpen,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    unreadMessagesCount,
    pendingMessageRequestsCount,
    siteStatus,
    sessionRestoring,
  } = usePrizm();

  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [productsView, setProductsView] = useState<ProductsView>('');
  /** Inside the Developer Portal: 'tools' or a Marketplace category id. */
  const [devView, setDevView] = useState('tools');
  // Every time Products opens it starts at the three names.
  useEffect(() => {
    if (openMenu !== 'products' && !mobileDrawerOpen) {
      setProductsView('');
      setDevView('tools');
    }
  }, [openMenu, mobileDrawerOpen]);
  const [messagesModalOpen, setMessagesModalOpen] = useState(false);
  const closeMessagesModal = useCallback(() => setMessagesModalOpen(false), []);
  const [mobileExpanded, setMobileExpanded] = useState<CategoryId | null>(null);
  const [isScrolled, setIsScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 16
  );
  const headerRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<MenuId, HTMLDivElement | null>>>({});
  const closeTimer = useRef<number | null>(null);
  const hoverOpenedAt = useRef(0);

  const totalDmAlerts = user ? (unreadMessagesCount || 0) + (pendingMessageRequestsCount || 0) : 0;
  const incomingFriendRequestsCount = user ? (friendRequests?.incoming?.length || 0) : 0;
  const showAdmin = Boolean(user?.adminAccess);
  const activeCategory = categoryOf(currentPage);
  const isTransparent = currentPage === 'home' && !isScrolled && !openMenu && !mobileDrawerOpen;
  const landing = currentPage === 'home';

  useEffect(() => {
    const syncScrollState = () => {
      const next = window.scrollY > 16;
      setIsScrolled((current) => (current === next ? current : next));
    };
    syncScrollState();
    window.addEventListener('scroll', syncScrollState, { passive: true });
    return () => window.removeEventListener('scroll', syncScrollState);
  }, [currentPage]);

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

  const pinned = useRef(false);
  useEffect(() => {
    if (!openMenu) pinned.current = false;
  }, [openMenu]);

  const scheduleClose = useCallback(() => {
    if (pinned.current) return;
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
    setMobileExpanded(categoryOf(currentPage) || 'color');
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

  const reportBug = () => {
    closeMenus();
    setMobileDrawerOpen(false);
    openBugReportEmail({ pageLabel: getRouteOptionLabel(currentPage), username: user?.username });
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
      // A click on a hover-opened menu (or right after hover opened it) pins it open.
      if (!pinned.current || Date.now() - hoverOpenedAt.current < HOVER_CLICK_GRACE_MS) {
        pinned.current = true;
        return;
      }
      setOpenMenu(null);
    } else {
      hoverOpenedAt.current = 0;
      pinned.current = true;
      setOpenMenu(id);
    }
  };

  const focusFirstEntry = (id: MenuId) => {
    window.requestAnimationFrame(() => {
      panelRefs.current[id]?.querySelector<HTMLElement>('[data-nav-entry]')?.focus();
    });
  };

  const triggerOrder: MenuId[] = landing
    ? [...LANDING_MENUS.map((m) => m.id), 'account']
    : [...NAV_CATEGORIES.map((c) => c.id), 'account'];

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
            className="px-1.5 py-0.5 text-xs font-medium leading-none bg-[var(--accent-soft)] text-[var(--accent)]"
          >
            Soon
          </span>
        ) : null}
        {messages ? (
          <span
            className="px-1.5 py-0.5 text-xs font-semibold leading-none bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums"
            aria-label={`${totalDmAlerts} unread message or request${totalDmAlerts === 1 ? '' : 's'}`}
          >
            {countLabel(totalDmAlerts)}
          </span>
        ) : null}
        {friends ? (
          <span
            className="px-1.5 py-0.5 text-xs font-semibold leading-none bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums"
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
          <span className={`block text-[14px] truncate ${active ? 'font-medium' : 'font-medium text-[var(--text)]'}`}>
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
        href="/credits"
        data-nav-entry
        aria-current={currentPage === 'credits' ? 'page' : undefined}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          go('credits');
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect"
      >
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border prizm-nav-hue"
          style={hueStyle(RESOURCE_HUES.credits)}
        >
          <Feather size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium text-[var(--text)] truncate">{navText.resources.credits.label}</span>
          <span className="block text-xs truncate">{navText.resources.credits.hint}</span>
        </span>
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
        <span className="block text-[14px] font-medium text-[var(--text)] truncate">{navText.resources.keyboard.label}</span>
        <span className="block text-xs truncate">{navText.resources.keyboard.hint}</span>
      </span>
    </button>
  );

  /** Columns for a category's mega menu / mobile accordion (Workspace adds Resources & Administration). */
  const categoryColumns = (cat: NavCategory, withHint: boolean) => {
    const columns = cat.sections.map((section, index) => (
      <div key={section.label} className="min-w-0">
        {index === 0 && cat.home ? (
          <button
            type="button"
            data-nav-entry
            onClick={() => go(cat.home!.id)}
            aria-current={currentPage === cat.home.id ? 'page' : undefined}
            className="mb-3 px-2.5 min-h-10 inline-flex items-center text-[14px] font-medium text-[var(--text)] underline underline-offset-4 decoration-[var(--border)] hover:decoration-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] prizm-ui-noselect"
          >
            {cat.home.label}
          </button>
        ) : null}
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

  /** Moves the Products menu to a product (hover, click, tap or focus all do it). */
  // Hover intent for the Marketplace list: a category shows once the pointer rests on it for a beat,
  // so sweeping across the list doesn't flash every category on the way.
  const devPreviewTimer = useRef<number | null>(null);
  const cancelDevPreview = () => {
    if (devPreviewTimer.current !== null) window.clearTimeout(devPreviewTimer.current);
    devPreviewTimer.current = null;
  };
  const previewDev = (key: string) => {
    cancelDevPreview();
    devPreviewTimer.current = window.setTimeout(() => {
      devPreviewTimer.current = null;
      setDevView(key);
    }, 70);
  };
  useEffect(() => cancelDevPreview, []);

  const showProduct = (id: string) => {
    setProductsView(id);
    if (id !== 'dev') setDevView('tools');
  };

  /** The menus' one hover effect: a hand-drawn line under the text (and its icon), shown on hover or when `on`. */
  const hoverLine = (seed: string, on = false) => (
    <span
      aria-hidden="true"
      className={`absolute left-2 right-2 bottom-1 transition-opacity duration-150 motion-reduce:transition-none ${
        on ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
      }`}
    >
      <SketchUnderline color="var(--sketch-ink)" seed={seed} />
    </span>
  );

  const sketchLink = (key: string, label: string, onPick: { page?: string; href?: string; run?: () => void }) => {
    const cls =
      'group relative flex w-fit items-center min-h-10 px-2 py-1.5 text-base leading-snug text-left text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]';
    const mark = hoverLine(key);
    return onPick.href ? (
      <a key={key} href={onPick.href} data-nav-entry className={cls}>
        {label}
        {mark}
      </a>
    ) : (
      <button key={key} type="button" data-nav-entry onClick={() => (onPick.run ? onPick.run() : go(onPick.page!))} className={cls}>
        {label}
        {mark}
      </button>
    );
  };

  /** The open product's box: its tools, or for the Developer Portal its Tools and Marketplace. */
  const productBody = (id: string, compact: boolean) => {
    const cat = NAV_CATEGORIES.find((c) => c.id === id);
    if (id !== 'dev') {
      return (
        <>
          <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-3'} gap-x-4`}>
            {cat!.sections.flatMap((sec) => sec.items).map((item) => sketchLink(item.id, item.label, { page: item.id }))}
          </div>
          {cat?.home ? (
            <button
              type="button"
              data-nav-entry
              onClick={() => go(cat.home!.id)}
              className="group relative mt-2 inline-flex items-center gap-1.5 min-h-10 px-2 text-sm text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              Open {PRODUCT_NAMES[id]}
              <SketchArrow size={16} color="var(--sketch-ink)" />
              {hoverLine(`open-${id}`)}
            </button>
          ) : null}
        </>
      );
    }
    const category = MARKETPLACE_CATEGORIES.find((c) => c.id === devView);
    const entry = (key: string, label: string) => (
      <button
        key={key}
        type="button"
        data-nav-entry
        aria-pressed={devView === key}
        onPointerEnter={(e) => {
          if (!compact && e.pointerType === 'mouse') previewDev(key);
        }}
        onPointerLeave={cancelDevPreview}
        onFocus={() => {
          if (!compact) setDevView(key);
        }}
        onClick={() => {
          cancelDevPreview();
          setDevView(compact && devView === key ? '' : key);
        }}
        className={`group relative flex w-fit items-center gap-2 min-h-10 px-2 text-sm text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
          devView === key ? 'text-[var(--text)]' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
        }`}
      >
        {label}
        <SketchPeek size={16} looking={devView === key} color={devView === key ? 'var(--sketch-ink)' : 'currentColor'} />
        {hoverLine(`dev-${key}`, devView === key)}
      </button>
    );
    const detail = (
      <div key={devView} className="prizm-sketch-swap min-w-0">
        {category ? (
          <>
            {compact ? null : <p className="px-2 text-base font-semibold text-[var(--text)]">{category.label}</p>}
            <div className={`mt-1 grid ${compact ? 'grid-cols-1' : 'grid-cols-3'} gap-x-4`}>
              {MARKETPLACE_PRODUCTS.filter((pr) => pr.category === category.id).map((pr) =>
                sketchLink(pr.id, pr.name, { href: `/dev?tab=catalog&category=${category.id}&product=${encodeURIComponent(pr.id)}` })
              )}
            </div>
            <a
              href={`/dev?tab=catalog&category=${category.id}`}
              data-nav-entry
              className="group relative mt-1 inline-flex items-center gap-1.5 min-h-10 px-2 text-sm text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              All {category.label.toLowerCase()}
              <SketchArrow size={16} color="var(--sketch-ink)" />
              {hoverLine(`all-${category.id}`)}
            </a>
          </>
        ) : devView === 'tools' ? (
          <>
            {compact ? null : <p className="px-2 text-base font-semibold text-[var(--text)]">Tools</p>}
            <div className="mt-1">{PORTAL_TOOLS.map((t) => sketchLink(t.href, t.label, { href: t.href }))}</div>
            <a
              href="/dev"
              data-nav-entry
              className="group relative mt-1 inline-flex items-center gap-1.5 min-h-10 px-2 text-sm text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              Open Developer Portal
              <SketchArrow size={16} color="var(--sketch-ink)" />
              {hoverLine('open-dev')}
            </a>
          </>
        ) : null}
      </div>
    );
    if (compact) {
      // Phones: one list; tapping a group opens it underneath.
      return (
        <div>
          {entry('tools', 'Tools')}
          {devView === 'tools' ? <div className="pl-2 pb-2">{detail}</div> : null}
          <p className="mt-2 px-2 text-xs text-[var(--text-secondary)]">Marketplace</p>
          {MARKETPLACE_CATEGORIES.map((c) => (
            <div key={c.id}>
              {entry(c.id, c.label)}
              {devView === c.id ? <div className="pl-2 pb-2">{detail}</div> : null}
            </div>
          ))}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-[13rem_minmax(0,1fr)] gap-6">
        <div className="pr-4 border-r border-dashed border-[var(--border)]">
          {entry('tools', 'Tools')}
          <p className="mt-3 mb-1 px-2 text-xs text-[var(--text-secondary)]">Marketplace</p>
          {MARKETPLACE_CATEGORIES.map((c) => entry(c.id, c.label))}
        </div>
        {detail}
      </div>
    );
  };

  /** The three product names, each with a hand-drawn underline and arrow in its own colour. */
  const productHeading = (id: string, compact: boolean) => {
    const open = productsView === id;
    return (
      <button
        key={id}
        type="button"
        data-nav-entry
        aria-expanded={open}
        aria-controls="prizm-products-body"
        onPointerEnter={(e) => {
          if (!compact && e.pointerType === 'mouse') showProduct(id);
        }}
        onFocus={() => {
          if (!compact) showProduct(id);
        }}
        onClick={() => (compact && open ? setProductsView('') : showProduct(id))}
        style={{ '--sketch-ink': PRODUCT_INKS[id] } as CSSProperties}
        className="group relative inline-flex flex-col items-start cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <span className="inline-flex items-center gap-2 text-2xl text-[var(--text)]">
          {PRODUCT_NAMES[id]}
          <SketchArrow size={20} down={open} color={PRODUCT_INKS[id]} />
        </span>
        <SketchUnderline color={PRODUCT_INKS[id]} seed={`head-${id}`} strong={open} className="mt-0.5" />
      </button>
    );
  };

  const resourceEntries = () => (
    <>
      {sketchLink('pricing', 'Pricing', { page: 'pricing' })}
      {sketchLink('credits', 'Credits', { page: 'credits' })}
      {sketchLink('about', 'About us', { page: 'about' })}
      {sketchLink('settings', 'Settings', { page: 'settings' })}
      {sketchLink('shortcuts', 'Keyboard shortcuts', { run: openShortcuts })}
      {sketchLink('updates', 'Updates', { page: 'updates' })}
      {showAdmin ? sketchLink('developer', 'Administrator Tools', { page: 'developer' }) : null}
    </>
  );

  const renderProductsMenu = () => {
    const open = productsView;
    return (
      <div className="p-6 prizm-sketch">
        <p className="text-xl text-[var(--text)]">{navText.landing.products}</p>
        <p className="text-base text-[var(--text-secondary)]">{navText.landing.products_intro}</p>
        <div className="mt-5 flex flex-wrap gap-x-10 gap-y-3">{PRODUCT_IDS.map((id) => productHeading(id, false))}</div>
        {/* The box opens smoothly under the names (grid rows 0fr to 1fr). */}
        <div
          id="prizm-products-body"
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="min-h-0 overflow-hidden" inert={!open}>
            {open ? (
              <div style={{ '--sketch-ink': PRODUCT_INKS[open] } as CSSProperties} className="pt-4 pb-1 px-1">
                <SketchBox seed={`box-${open}`} color={PRODUCT_INKS[open]} className="p-4">
                  <div key={open} className="prizm-sketch-fade">{productBody(open, false)}</div>
                </SketchBox>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  const openCategory = NAV_CATEGORIES.find((c) => c.id === openMenu) || null;
  const openColumns = openCategory ? categoryColumns(openCategory, true) : [];

  return (
    <header
      ref={headerRef}
      onBlur={onHeaderBlur}
      // Overlay look (see-through, white text) only while the hero really sits under the bar: index.css
      // applies it with :has(), so freeze, coming-soon and banner screens always get the solid bar.
      data-overlay={isTransparent ? 'true' : undefined}
      className="prizm-topbar sticky top-0 z-40 w-full h-14 lg:h-16 border-b prizm-ui-noselect bg-[var(--background)] border-[var(--border)] transition-colors motion-reduce:transition-none"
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
          {(landing ? LANDING_MENUS : NAV_CATEGORIES).map((cat) => {
            const isOpen = openMenu === cat.id;
            const isActive = !landing && activeCategory === cat.id;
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
                  className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl ${landing ? "prizm-sketch text-base" : "text-[14px] font-medium"} transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                    isOpen
                      ? 'bg-[var(--panel)] text-[var(--text)]'
                      : isActive
                        ? 'text-[var(--text)] hover:bg-[var(--panel)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                  }`}>
                  {cat.label}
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

          {landing && (openMenu === 'products' || openMenu === 'resources') ? (
            <div
              id={`prizm-menu-${openMenu}`}
              ref={(el) => {
                panelRefs.current[openMenu] = el;
              }}
              role="region"
              aria-label={openMenu === 'products' ? 'Products menu' : 'Resources menu'}
              onKeyDown={handlePanelArrowKeys}
              onPointerDown={() => {
                pinned.current = true;
              }}
              className={`absolute left-0 top-full ${
                openMenu === 'products' ? 'w-[min(68rem,calc(100vw-4rem))]' : 'w-80'
              } max-h-[calc(100vh-5rem)] overflow-y-auto border border-t-0 border-[var(--border)] bg-[var(--surface)] shadow-2xl prizm-menu-drop`}
            >
              {openMenu === 'products' ? (
                renderProductsMenu()
              ) : (
                <div className="p-6 prizm-sketch" style={{ '--sketch-ink': 'var(--color-spectrum-2)' } as CSSProperties}>
                  <p className="text-xl text-[var(--text)]">{navText.landing.resources}</p>
                  <p className="text-base text-[var(--text-secondary)]">{navText.landing.resources_intro}</p>
                  <SketchBox seed="box-resources" color="var(--color-spectrum-2)" className="mt-4 p-2">
                    {resourceEntries()}
                  </SketchBox>
                </div>
              )}
            </div>
          ) : null}

          {openCategory ? (
            <div
              id={`prizm-menu-${openCategory.id}`}
              ref={(el) => {
                panelRefs.current[openCategory.id] = el;
              }}
              role="region"
              aria-label={`${openCategory.label} menu`}
              onKeyDown={handlePanelArrowKeys}
              onPointerDown={() => {
                pinned.current = true;
              }}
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
            </div>
          ) : null}
        </nav>

        <div className="flex-1" />

        {/* Right cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
                  className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-bold leading-4 text-center tabular-nums border border-[var(--surface)]"
                >
                  {countLabel(totalDmAlerts)}
                </span>
              ) : null}
            </button>
          ) : null}

          {/* The landing bar keeps it under Resources and the account menu. */}
          {landing ? null : (
          <button
            type="button"
            onClick={openShortcuts}
            title="Keyboard Controls (?)"
            aria-label="Open keyboard controls"
            className="hidden sm:inline-flex p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10 inline-flex items-center justify-center"
          >
            <Keyboard size={17} />
          </button>
          )}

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
              {communityAlerts > 0 ? (
                <span
                  aria-label={`${communityAlerts} new`}
                  className="absolute -top-1 -right-1 min-w-4 h-4 px-1 text-[10px] font-semibold leading-4 text-center bg-[var(--accent)] text-[var(--accent-contrast)] tabular-nums"
                >
                  {countLabel(communityAlerts)}
                </span>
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
                onPointerDown={() => {
                  pinned.current = true;
                }}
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
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[14px] text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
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
                <div className="mt-1 pt-1 border-t border-[var(--border)]">
                  {[
                    { label: 'Keyboard shortcuts', icon: Keyboard, hue: RESOURCE_HUES.keyboard, run: openShortcuts },
                    { label: 'Report a bug', icon: Bug, hue: RESOURCE_HUES.bug, run: reportBug },
                  ].map(({ label, icon: Icon, hue, run }) => (
                    <button
                      key={label}
                      type="button"
                      data-nav-entry
                      onClick={run}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-[14px] text-left text-[var(--text)] font-medium hover:bg-[var(--panel)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
                    >
                      <span className="w-7 h-7 flex items-center justify-center shrink-0 border prizm-nav-hue" style={hueStyle(hue)}>
                        <Icon size={14} />
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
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
            {landing ? (
              <div className="prizm-sketch max-w-3xl mx-auto p-5 space-y-7">
                <section>
                  <p className="text-xl text-[var(--text)]">{navText.landing.products}</p>
                  <div className="mt-3 space-y-4">
                    {PRODUCT_IDS.map((id) => (
                      <div key={id}>
                        {productHeading(id, true)}
                        {productsView === id ? (
                          <div style={{ '--sketch-ink': PRODUCT_INKS[id] } as CSSProperties} className="prizm-sketch-fade pt-3">
                            <SketchBox seed={`mbox-${id}`} color={PRODUCT_INKS[id]} className="p-3">
                              {productBody(id, true)}
                            </SketchBox>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
                <section style={{ '--sketch-ink': 'var(--color-spectrum-2)' } as CSSProperties}>
                  <p className="text-xl text-[var(--text)]">{navText.landing.resources}</p>
                  <SketchBox seed="mbox-resources" color="var(--color-spectrum-2)" className="mt-3 p-2">
                    {resourceEntries()}
                  </SketchBox>
                </section>
              </div>
            ) : (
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
            </div>
            )}
          </nav>
        </>
      ) : null}

      <MessagesQuickModal open={messagesModalOpen && Boolean(user)} onClose={closeMessagesModal} />
    </header>
  );
}
