import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  Contrast,
  FolderHeart,
  Home,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Menu,
  Paintbrush,
  Palette,
  Settings,
  Sparkles,
  SunMedium,
  SwatchBook,
  User,
  Wand2,
  X,
  Code2,
  Blend,
  ScanEye,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import type { PrizmPage } from '../types/prizm';
import { PrizmLogo } from './ui/PrizmLogo';

interface NavGroup {
  title: string;
  items: Array<{
    id: PrizmPage;
    label: string;
    icon: React.ReactNode;
    tooltip: string;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { id: 'home', label: 'Home', icon: <Home size={17} />, tooltip: 'Overview and quick studio launchpad' },
      { id: 'explorer', label: 'Color Explorer', icon: <Compass size={17} />, tooltip: 'Analyze conversions, harmonies & accessibility' },
      { id: 'harmony', label: 'Color Harmony', icon: <Palette size={17} />, tooltip: 'Wheel harmonies & advanced generator' },
      { id: 'pairing', label: 'Color Pairing', icon: <Layers size={17} />, tooltip: 'Evaluate color combinations together' },
    ],
  },
  {
    title: 'Learn',
    items: [
      { id: 'theory', label: 'Color Theory', icon: <BookOpen size={17} />, tooltip: 'RGB, HEX, HSL, wheel math & challenges' },
      { id: 'catalog', label: 'Color Catalog', icon: <SwatchBook size={17} />, tooltip: 'Browse 550+ named pigments & histories' },
      { id: 'color-of-the-day', label: 'Color of the Day', icon: <SunMedium size={17} />, tooltip: 'Daily curated pigment with 137-day cooldown pool' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { id: 'quick-create', label: 'Quick Create', icon: <Wand2 size={17} />, tooltip: 'Generate 5-color flip palettes instantly' },
      { id: 'palette-maker', label: 'Palette Maker', icon: <Paintbrush size={17} />, tooltip: 'Build, grade & visualize 5-color palettes' },
      { id: 'image-extractor', label: 'Image Extractor', icon: <ImagePlus size={17} />, tooltip: 'Extract palettes & eyedropper pixels from images' },
      { id: 'gradient-generator', label: 'Gradient Generator', icon: <Blend size={17} />, tooltip: 'Linear, radial, conic & mesh gradients' },
      { id: 'contrast', label: 'Contrast Checker', icon: <Contrast size={17} />, tooltip: 'WCAG AA/AAA & APCA contrast matrix' },
      { id: 'gamut-inspector', label: 'Gamut Inspector', icon: <ScanEye size={17} />, tooltip: 'OKLCH out-of-sRGB detection, P3 & CMYK print shift' },
      { id: 'design-preview', label: 'Design Preview', icon: <LayoutTemplate size={17} />, tooltip: 'Test palettes & colorblindness on real UI' },
      { id: 'css-generator', label: 'CSS Generator', icon: <Code2 size={17} />, tooltip: 'Export CSS, Tailwind v4, SCSS & W3C tokens' },
    ],
  },
  {
    title: 'Personal & AI',
    items: [
      { id: 'saved', label: 'Saved Palettes', icon: <FolderHeart size={17} />, tooltip: 'Saved colors, palettes & exports' },
      { id: 'prizm-ai', label: 'Prizm AI', icon: <Sparkles size={17} />, tooltip: 'Gemini assistant & AI color suggestions' },
      { id: 'profile', label: 'Profile', icon: <User size={17} />, tooltip: 'Creator profile, posts & Google Auth' },
      { id: 'settings', label: 'Settings', icon: <Settings size={17} />, tooltip: 'Theme, accents & storage controls' },
    ],
  },
];

export const Sidebar: React.FC = () => {
  const { activePage, setActivePage, activeColor, openColorPicker, setActiveColor } = usePrizm();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PrizmPage) => {
    setActivePage(page);
    setMobileOpen(false);
  };

  const navContent = (
    <div className="flex flex-col h-full">
      {/* Top Branding */}
      <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-lg cursor-pointer"
        >
          <PrizmLogo size={28} />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-3.5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-0.5">
            <div className="px-3 pb-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              {group.title}
            </div>
            {group.items.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.tooltip}
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    isActive
                      ? 'text-[var(--accent-contrast)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                  }`}
                  style={isActive ? { backgroundColor: 'var(--accent)' } : undefined}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Active Color Quick Footer */}
      <div className="p-3 border-t border-[var(--border)] shrink-0">
        <button
          type="button"
          onClick={() =>
            openColorPicker(activeColor, (hex) => setActiveColor(hex), 'Select Active Workspace Color')
          }
          className="w-full flex items-center gap-3 p-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer text-left"
        >
          <span
            className="w-7 h-7 rounded-lg border border-[var(--border)] shrink-0"
            style={{ backgroundColor: activeColor }}
          />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] text-[var(--text-secondary)]">Active Color</div>
            <div className="font-mono text-xs font-semibold text-[var(--text)] truncate">
              {activeColor}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-[var(--surface)] border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="cursor-pointer"
        >
          <PrizmLogo size={26} />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              openColorPicker(activeColor, (hex) => setActiveColor(hex), 'Select Active Color')
            }
            aria-label={`Change active color ${activeColor}`}
            className="w-8 h-8 rounded-lg border border-[var(--border)] cursor-pointer"
            style={{ backgroundColor: activeColor }}
          />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] cursor-pointer"
          >
            <Menu size={18} />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/60 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border)]"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}

      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[var(--surface)] border-r border-[var(--border)] h-screen sticky top-0">
        {navContent}
      </aside>
    </>
  );
};
