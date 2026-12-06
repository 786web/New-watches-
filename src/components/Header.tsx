import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';
import { SiteConfig, WatchCategoryName } from '../data/store';

interface HeaderProps {
  siteConfig: SiteConfig;
  bagCount: number;
  userEmail: string | null;
  isAdmin: boolean;
  showAnnouncement: boolean;
  onDismissAnnouncement: () => void;
  onSelectCategory: (cat: WatchCategoryName) => void;
  onOpenSearch: () => void;
  onOpenBag: () => void;
  onOpenAccount: () => void;
}

export function Header({
  siteConfig,
  bagCount,
  userEmail,
  isAdmin,
  showAnnouncement,
  onDismissAnnouncement,
  onSelectCategory,
  onOpenSearch,
  onOpenBag,
  onOpenAccount,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateAndFilter = (cat?: WatchCategoryName, hash?: string) => {
    setMobileMenuOpen(false);
    if (cat) {
      onSelectCategory(cat);
      const shopEl = document.getElementById('shop');
      shopEl?.scrollIntoView({ behavior: 'smooth' });
    } else if (hash) {
      const target = document.querySelector(hash);
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <div className="sticky top-0 z-40">
        {showAnnouncement && siteConfig.announcementText && (
          <div className="h-8 bg-[#F8F7F3] border-b border-[#111111]/8 px-4 sm:px-8 flex items-center justify-between text-[11px] sm:text-xs text-[#5C5C5C]">
            <span className="mx-auto truncate px-2">
              {siteConfig.announcementText}
            </span>
            <button
              type="button"
              onClick={onDismissAnnouncement}
              aria-label="Dismiss announcement"
              className="p-1 text-[#5C5C5C] hover:text-[#111111] transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <header
          className={`transition-all duration-300 ${
            scrolled
              ? 'bg-[#FFFFFF]/95 backdrop-blur-md shadow-[0_6px_28px_rgba(17,17,17,0.06)] border-b border-[#111111]/10'
              : 'bg-[#FFFFFF]/85 backdrop-blur-md border-b border-[#111111]/6'
          }`}
        >
          <div className="max-w-[1320px] mx-auto h-16 sm:h-[72px] px-4 sm:px-8 flex items-center justify-between gap-4 lg:gap-8">
            {/* Brand Logo */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden w-10 h-10 -ml-2 flex items-center justify-center rounded-full text-[#111111] hover:bg-[#F8F7F3] transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>

              <a
                href="#top"
                className="inline-flex items-center gap-2.5 font-serif text-xl sm:text-2xl font-semibold tracking-[0.16em] text-[#111111] whitespace-nowrap shrink-0"
              >
                {siteConfig.logoUrl && (
                  <img
                    src={siteConfig.logoUrl}
                    alt="MY WATCH emblem"
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 object-contain rounded"
                  />
                )}
                <span>MY WATCH</span>
              </a>
            </div>

            {/* Single-line Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#5C5C5C]"
            >
              <a
                href="#top"
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                Home
              </a>
              <button
                type="button"
                onClick={() => navigateAndFilter('All')}
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                Shop
              </button>
              <button
                type="button"
                onClick={() => navigateAndFilter("Men's Watches")}
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                Men&apos;s Watches
              </button>
              <button
                type="button"
                onClick={() => navigateAndFilter("Women's Watches")}
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                Women&apos;s Watches
              </button>
              <button
                type="button"
                onClick={() => navigateAndFilter('Luxury Watches')}
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                Luxury Collection
              </button>
              <a
                href="#about"
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                About Us
              </a>
              <a
                href="#contact"
                className="hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                Contact
              </a>
            </nav>

            {/* Utility Actions: Search, Account/Admin, Bag */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search watches"
                className="w-10 h-10 flex items-center justify-center rounded-full text-[#111111] hover:bg-[#F8F7F3] transition-colors"
              >
                <Search className="w-[18px] h-[18px]" />
              </button>

              <button
                type="button"
                onClick={onOpenAccount}
                aria-label={isAdmin ? 'Open Admin Dashboard' : 'Account'}
                title={userEmail ? `Signed in as ${userEmail}` : 'Sign in / Admin'}
                className={`h-10 px-3 flex items-center gap-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  userEmail
                    ? 'bg-[#F8F7F3] text-[#111111] border border-[#C6A66B]/40'
                    : 'text-[#111111] hover:bg-[#F8F7F3]'
                }`}
              >
                <User className="w-[18px] h-[18px]" />
                {isAdmin && <span className="hidden sm:inline text-[#8E703B]">Admin</span>}
              </button>

              <button
                type="button"
                onClick={onOpenBag}
                aria-label="Open shopping cart"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#111111] hover:bg-[#292929] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-4 h-4 text-[#C6A66B]" aria-hidden="true" />
                <span className="hidden sm:inline">Bag</span>
                <span className="tabular-nums font-mono text-[11px] bg-white/15 px-1.5 py-0.5 rounded-full">
                  {bagCount}
                </span>
              </button>
            </div>
          </div>

          {/* Scroll Progress Indicator */}
          <motion.div
            style={{ scaleX, transformOrigin: '0%' }}
            className="h-[2px] bg-[#C6A66B] w-full"
            aria-hidden="true"
          />
        </header>
      </div>

      {/* Mobile Navigation Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-[82%] max-w-xs h-full bg-[#FFFFFF] border-r border-[#111111]/10 p-6 flex flex-col justify-between shadow-2xl"
              aria-label="Mobile menu"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#111111]/10">
                  <span className="font-serif text-xl font-semibold tracking-[0.16em]">
                    MY WATCH
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F8F7F3]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-2">
                  {[
                    { label: 'Home', action: () => navigateAndFilter(undefined, '#top') },
                    { label: 'Shop All', action: () => navigateAndFilter('All') },
                    {
                      label: "Men's Watches",
                      action: () => navigateAndFilter("Men's Watches"),
                    },
                    {
                      label: "Women's Watches",
                      action: () => navigateAndFilter("Women's Watches"),
                    },
                    {
                      label: 'Luxury Collection',
                      action: () => navigateAndFilter('Luxury Watches'),
                    },
                    { label: 'About Us', action: () => navigateAndFilter(undefined, '#about') },
                    { label: 'Contact', action: () => navigateAndFilter(undefined, '#contact') },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="w-full text-left px-4 py-3.5 rounded-xl text-base font-medium text-[#111111] hover:bg-[#F8F7F3] transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="pt-5 border-t border-[#111111]/10 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAccount();
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#F8F7F3] text-sm font-medium text-[#111111]"
                >
                  {isAdmin ? 'Admin Dashboard' : userEmail ? 'My Account' : 'Account & Admin Sign In'}
                </button>
                <p className="text-[11px] text-[#777777] text-center">
                  Concierge: {siteConfig.contactPhone}
                </p>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
