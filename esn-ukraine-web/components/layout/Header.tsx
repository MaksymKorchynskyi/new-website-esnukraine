'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';

import { MAIN_NAV, SOCIAL_LINKS } from '@/lib/navigation';
import type { NavItem, NavItemMega, NavItemDropdown } from '@/lib/navigation';
import { lockScroll } from '@/lib/scrollLock';

// -- Helpers --
const hasSubItems = (item: NavItem): item is NavItemMega | NavItemDropdown =>
  item.type === 'mega' || item.type === 'dropdown';

/** Flatten mega columns or dropdown items into a single link list */
const getLinks = (item: NavItem) => {
  if (item.type === 'mega') return item.columns.flatMap((col) => col.items);
  if (item.type === 'dropdown') return item.items;
  return [];
};

const NAV_HREFS = MAIN_NAV.flatMap((item) =>
  item.type === 'link' ? [item.href] : getLinks(item).map((link) => link.href),
);

/** The menu link for the current page: the longest href that is the path itself or a parent
    of it, so /news/some-article marks News and /about-us/former-boards marks only Former Boards */
const findCurrentHref = (pathname: string | null) => {
  if (!pathname) return null;
  const matches = NAV_HREFS.filter(
    (href) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`)),
  );
  return matches.sort((a, b) => b.length - a.length)[0] ?? null;
};

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  // The dropdown a mouse hover just opened: the click that usually follows the hover
  // must keep it open rather than toggle it shut again
  const hoverOpenedRef = useRef<string | null>(null);
  const currentHref = findCurrentHref(usePathname());

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 0);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu when viewport reaches xl breakpoint (1280px)
  // to prevent scroll-lock from persisting when menu is hidden by CSS
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1280px)');
    const handler = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsMobileMenuOpen(false);
        setActiveDropdown(null);
      }
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  // While the mobile menu is open: iOS-safe scroll lock, and the page behind the
  // menu becomes inert so Tab and screen readers cannot reach it
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const unlock = lockScroll();
    const inertTargets = [document.getElementById('content'), document.querySelector('footer')].filter(
      (el): el is HTMLElement => el instanceof HTMLElement,
    );
    inertTargets.forEach((el) => el.setAttribute('inert', ''));
    return () => {
      unlock();
      inertTargets.forEach((el) => el.removeAttribute('inert'));
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setActiveDropdown(null);
      if (isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isMobileMenuOpen]);

  // A desktop dropdown opened by click or keyboard closes on a click anywhere outside the menu
  useEffect(() => {
    if (!activeDropdown || isMobileMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && desktopMenuRef.current?.contains(e.target)) return;
      setActiveDropdown(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [activeDropdown, isMobileMenuOpen]);

  // Cleanup timeout on unmount
  useEffect(() => () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
  }, []);

  // -- Hover-intent --
  const cancelClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimeoutRef.current = setTimeout(() => setActiveDropdown(null), 150);
  }, [cancelClose]);

  const openDropdown = useCallback((label: string) => {
    cancelClose();
    setActiveDropdown(label);
  }, [cancelClose]);

  // -- Mobile --
  const handleMobileToggle = useCallback((label: string) => {
    setActiveDropdown((prev) => (prev === label ? null : label));
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
  }, []);

  /** Whether the current page is this item or one of its dropdown links */
  const isCurrentSection = (item: NavItem) =>
    currentHref !== null &&
    (item.type === 'link' ? item.href === currentHref : getLinks(item).some((link) => link.href === currentHref));

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white transition-all duration-300">
      {/* ESN Color Bar */}
      <div className="flex h-1">
        <div className="flex-1 bg-esn-cyan" />
        <div className="flex-1 bg-esn-magenta" />
        <div className="flex-1 bg-esn-green" />
        <div className="flex-1 bg-yellow-400" />
        <div className="flex-1 bg-orange-500" />
      </div>

      <nav
        aria-label="Main"
        className={`w-full transition-all duration-300 ${
          isScrolled ? 'shadow-md border-b border-gray-100' : 'border-b border-gray-100'
        }`}
      >
        {/* On desktop a 1fr | auto | 1fr grid keeps the menu centred on the page,
            whatever the logo and right-side widths are */}
        <div className="flex justify-between items-center xl:grid xl:grid-cols-[1fr_auto_1fr] h-[72px] sm:h-20 pl-2 pr-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            onClick={(e) => {
              if (window.location.pathname === '/') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'instant' });
              }
            }}
            className="flex items-center transition-opacity duration-200 hover:opacity-90 cursor-pointer shrink-0 xl:justify-self-start"
          >
            <div className="w-28 h-14 sm:w-32 sm:h-16 flex items-center justify-start sm:justify-center">
              <Image
                src="/logo-esn-ukraine.png"
                alt="ESN Ukraine"
                width={128}
                height={64}
                className="w-full h-full object-contain object-left sm:object-center"
              />
            </div>
          </Link>

          {/* ==================== Desktop Menu ==================== */}
          <div ref={desktopMenuRef} className="hidden xl:flex items-center space-x-5 2xl:space-x-7">
            {MAIN_NAV.map((item) => {
              const isOpen = activeDropdown === item.label;
              const isCurrent = isCurrentSection(item);
              const links = getLinks(item);

              // Simple link (no dropdown)
              if (item.type === 'link') {
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`relative text-[13px] font-bold tracking-wider uppercase transition-colors duration-200 py-2 block whitespace-nowrap group ${
                      isCurrent ? 'text-esn-cyan' : 'text-esn-dark hover:text-esn-cyan'
                    }`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') openDropdown('');
                    }}
                  >
                    {item.label}
                    <span
                      className={`absolute bottom-0 left-0 h-[2px] bg-esn-cyan transition-all duration-300 ${
                        isCurrent ? 'w-full' : 'w-0 group-hover:w-full'
                      }`}
                    />
                  </Link>
                );
              }

              // Dropdown item. Hover opens it only for a mouse: on a touch screen the tap's
              // emulated hover would open it and the click right after would close it again
              return (
                <div
                  key={item.label}
                  className="relative"
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    if (!isOpen) hoverOpenedRef.current = item.label;
                    openDropdown(item.label);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') scheduleClose();
                  }}
                  onBlur={(e) => {
                    // Keyboard focus moved past this dropdown: close it. A blur with no new
                    // focus target (e.g. Safari, which does not focus links on click) is left
                    // to the outside-click handler, so a click on a dropdown link still lands
                    const next = e.relatedTarget;
                    if (next instanceof Node && !e.currentTarget.contains(next)) {
                      setActiveDropdown((prev) => (prev === item.label ? null : prev));
                    }
                  }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      // e.detail is 0 for Enter/Space, so the keyboard always toggles
                      if (e.detail > 0 && hoverOpenedRef.current === item.label) {
                        hoverOpenedRef.current = null;
                        setActiveDropdown(item.label);
                        return;
                      }
                      hoverOpenedRef.current = null;
                      setActiveDropdown(isOpen ? null : item.label);
                    }}
                    className={`relative flex items-center gap-1 py-2 text-[13px] font-bold tracking-wider uppercase transition-colors duration-200 whitespace-nowrap group ${
                      isOpen || isCurrent ? 'text-esn-cyan' : 'text-esn-dark hover:text-esn-cyan'
                    }`}
                    aria-expanded={isOpen}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    />
                    <span
                      className={`absolute bottom-0 left-0 h-[2px] bg-esn-cyan transition-all duration-300 ${
                        isOpen || isCurrent ? 'w-full' : 'w-0 group-hover:w-full'
                      }`}
                    />
                  </button>

                  {/* Dropdown Panel */}
                  {isOpen && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 z-50">
                      <div className="bg-white rounded-xl shadow-xl border border-gray-100/80 overflow-hidden animate-menu-slide-down min-w-[220px]">
                        {/* ESN gradient stripe */}
                        <div className="flex h-[3px]">
                          <div className="flex-1 bg-esn-cyan" />
                          <div className="flex-1 bg-esn-magenta" />
                          <div className="flex-1 bg-esn-green" />
                          <div className="flex-1 bg-yellow-400" />
                          <div className="flex-1 bg-orange-500" />
                        </div>

                        <div className="py-2">
                          {links.map((link) => (
                            <Link
                              key={link.href}
                              href={link.href}
                              aria-current={link.href === currentHref ? 'page' : undefined}
                              onClick={() => setActiveDropdown(null)}
                              className={`block px-5 py-3 text-sm font-medium hover:text-esn-cyan hover:bg-esn-cyan/5 transition-all duration-150 ${
                                link.href === currentHref ? 'text-esn-cyan bg-esn-cyan/5' : 'text-esn-dark'
                              }`}
                            >
                              {link.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Side */}
          <div className="flex items-center shrink-0 xl:justify-self-end">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="xl:hidden p-2 rounded-md text-esn-dark hover:bg-esn-cyan/10 transition-colors duration-200"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* ==================== Mobile Menu ==================== */}
        {isMobileMenuOpen && (
          <div
            className="xl:hidden fixed inset-0 top-[76px] sm:top-[84px] bg-esn-dark/10 backdrop-blur-sm z-40 touch-none overscroll-none"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
        )}

        {isMobileMenuOpen && (
          <div id="mobile-menu" className="xl:hidden bg-white border-t border-gray-100 relative z-50 shadow-xl max-h-[calc(100dvh-76px)] sm:max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain">
            <div className="px-4 py-6 space-y-6">
              {/* Social */}
              <div className="pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2 flex-wrap">
                  {SOCIAL_LINKS.map(({ Icon, href, label }) => (
                    <a
                      key={label}
                      href={href}
                      target={href.startsWith('mailto:') ? '_self' : '_blank'}
                      rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                      aria-label={label}
                      className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-200 bg-gray-50 text-esn-dark hover:bg-esn-cyan hover:text-white hover:border-esn-cyan transition-all duration-200 shadow-sm shrink-0"
                    >
                      <Icon className="w-5 h-5" />
                    </a>
                  ))}
                </div>
              </div>

              {/* Menu Items */}
              <div className="space-y-4">
                {MAIN_NAV.map((item) => (
                  <div key={item.label}>
                    {hasSubItems(item) ? (
                      <div>
                        <button
                          type="button"
                          onClick={() => handleMobileToggle(item.label)}
                          className={`flex items-center justify-between w-full text-left font-bold text-sm tracking-wider uppercase hover:text-esn-cyan transition-colors duration-200 ${
                            isCurrentSection(item) ? 'text-esn-cyan' : 'text-esn-dark'
                          }`}
                          aria-expanded={activeDropdown === item.label}
                        >
                          <span>{item.label}</span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${
                              activeDropdown === item.label ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {activeDropdown === item.label && (
                          <div className="mt-2 ml-4 space-y-2">
                            {getLinks(item).map((link) => (
                              <Link
                                key={link.href}
                                href={link.href}
                                aria-current={link.href === currentHref ? 'page' : undefined}
                                onClick={closeMobileMenu}
                                className={`block py-2 text-sm hover:text-esn-cyan transition-colors duration-200 ${
                                  link.href === currentHref ? 'text-esn-cyan font-semibold' : 'text-esn-dark'
                                }`}
                              >
                                {link.label}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={item.href}
                        aria-current={isCurrentSection(item) ? 'page' : undefined}
                        onClick={closeMobileMenu}
                        className={`block font-bold text-sm tracking-wider uppercase hover:text-esn-cyan transition-colors duration-200 ${
                          isCurrentSection(item) ? 'text-esn-cyan' : 'text-esn-dark'
                        }`}
                      >
                        {item.label}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
