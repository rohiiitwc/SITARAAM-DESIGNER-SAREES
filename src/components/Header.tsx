import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, User, Heart, ShoppingBag, Menu, X, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Sarees', to: '/sarees' },
  { label: 'New Arrivals', to: '/sarees?new=true' },
  { label: 'Best Sellers', to: '/sarees?bestseller=true' },
  { label: 'Collections', to: '/#collections' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
];

export function Header() {
  const { settings, cartCount, wishlist, user, setIsCartOpen } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isNavActive = (to: string) => {
    const params = new URLSearchParams(location.search);
    if (to === '/') {
      return location.pathname === '/' && location.hash !== '#collections';
    }
    if (to === '/#collections') {
      return location.pathname === '/' && location.hash === '#collections';
    }
    if (to === '/sarees') {
      return (
        (location.pathname === '/sarees' && params.get('new') !== 'true' && params.get('bestseller') !== 'true') ||
        location.pathname.startsWith('/saree/')
      );
    }
    if (to === '/sarees?new=true') {
      return location.pathname === '/sarees' && params.get('new') === 'true';
    }
    if (to === '/sarees?bestseller=true') {
      return location.pathname === '/sarees' && params.get('bestseller') === 'true';
    }
    return location.pathname === to;
  };

  const handleNavClick = (to: string) => {
    if (to === '/#collections' && location.pathname === '/') {
      document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openDrawer = () => drawerRef.current?.showModal();
  const closeDrawer = () => drawerRef.current?.close();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setMobileSearchOpen(false);
    navigate(`/sarees?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    const onClick = (e: MouseEvent) => {
      if (e.target === dialog) dialog.close();
    };
    dialog.addEventListener('click', onClick);
    return () => dialog.removeEventListener('click', onClick);
  }, []);

  const announcement = settings.announcement_text || 'Celebrate Every Tradition with SITARAAM DESIGNER SAREES';

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement Marquee */}
      {settings.announcement_enabled !== 'false' && (
        <div className="bg-[#641B2E] text-[#FFF8EA] text-[11px] sm:text-xs py-1.5 overflow-hidden border-b border-[#C6A15B]/35">
          <div className="animate-marquee">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-10 px-5 whitespace-nowrap tracking-[0.18em] uppercase font-light">
                <span><span className="text-[#C6A15B] mr-2">✦</span>{announcement}</span>
                <span><span className="text-[#C6A15B] mr-2">✦</span>Traditional Elegance, Timeless Beauty</span>
                <span><span className="text-[#C6A15B] mr-2">✦</span>Festive &amp; Bridal Silk Collections Now Available</span>
                <span><span className="text-[#C6A15B] mr-2">✦</span>Exclusively Curated Indian Sarees</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Two-Tier Editorial Boutique Header */}
      <div
        className={`transition-all duration-300 border-b ${
          scrolled
            ? 'glass-cream border-[#C6A15B]/45 shadow-md'
            : 'bg-[#FFF8EA]/98 border-[#C6A15B]/30'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top Tier: Mobile Menu (Left) | Brand Centerpiece (Center) | Icons (Right) */}
          <div className="grid grid-cols-3 items-center py-2.5 sm:py-3 gap-3">
            {/* Left: Mobile Menu */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openDrawer}
                className="lg:hidden p-2 rounded-full text-[#641B2E] hover:bg-[#F8F1E5] border border-[#C6A15B]/30 transition-colors cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>

            {/* Center: Official Logo + || SITARAAM DESIGNER SAREES || + Sarv Shrest */}
            <Link
              to="/"
              className="flex flex-col items-center justify-center text-center group focus-visible:outline-2 focus-visible:outline-[#641B2E] rounded"
              aria-label="SITARAAM DESIGNER SAREES — Sarv Shresht"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                <img
                  src={settings.logo_url || '/images/logo-transparent.svg'}
                  alt="SITARAAM DESIGNER SAREES Logo"
                  className="h-10 sm:h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                />
                <div className="hidden sm:flex flex-col items-start">
                  <span className="font-display italic text-[10px] tracking-[0.16em] text-[#641B2E] pl-5 -mb-0.5 leading-none">
                    Sarv Shresht
                  </span>
                  <span className="font-serif text-base md:text-lg lg:text-xl tracking-[0.14em] text-[#38251D] font-medium whitespace-nowrap">
                    <span className="text-[#641B2E] font-light mr-1.5">||</span>
                    SITARAAM DESIGNER SAREES
                    <span className="text-[#641B2E] font-light ml-1.5">||</span>
                  </span>
                </div>
              </div>
            </Link>

            {/* Right: Search, Wishlist, Account, Shopping Bag, Admin */}
            <div className="flex items-center justify-end gap-1 sm:gap-2">
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1.5 rounded-full bg-[#641B2E] text-[#FFF8EA] hover:bg-[#800020] transition-colors shadow-sm"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C6A15B]" />
                  Admin
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                className="p-2 rounded-full text-[#38251D] hover:text-[#641B2E] hover:bg-[#F8F1E5] transition-colors cursor-pointer"
                aria-label="Search sarees"
                aria-expanded={mobileSearchOpen}
              >
                <Search className="w-[19px] h-[19px]" />
              </button>

              <Link
                to="/wishlist"
                className="relative p-2 rounded-full text-[#38251D] hover:text-[#641B2E] hover:bg-[#F8F1E5] transition-colors"
                aria-label={`Wishlist (${wishlist.length} items)`}
              >
                <Heart className="w-[19px] h-[19px]" />
                {wishlist.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#234B38] text-[#FFF8EA] text-[9px] font-semibold flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              <Link
                to={user ? '/account' : '/login'}
                className="p-2 rounded-full text-[#38251D] hover:text-[#641B2E] hover:bg-[#F8F1E5] transition-colors"
                aria-label={user ? 'My Account' : 'Sign In'}
                title={user ? `Signed in as ${user.name}` : 'My Account'}
              >
                <User className="w-[19px] h-[19px]" />
              </Link>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#641B2E] text-[#FFF8EA] hover:bg-[#800020] transition-colors shadow-sm cursor-pointer"
                aria-label={`Shopping Bag (${cartCount} items)`}
              >
                <ShoppingBag className="w-4 h-4 text-[#C6A15B]" />
                <span className="text-xs font-medium">{cartCount}</span>
              </button>
            </div>
          </div>

          {/* Expandable Search Bar */}
          {mobileSearchOpen && (
            <div className="pb-3 pt-1 border-t border-[#C6A15B]/20 animate-fade-in">
              <search>
                <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-xl mx-auto">
                  <label htmlFor="header-search-mobile" className="sr-only">
                    Search sarees
                  </label>
                  <input
                    id="header-search-mobile"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="What are you looking for?"
                    autoFocus
                    className="flex-1 bg-white border border-[#C6A15B]/60 rounded-full px-4 py-2 text-sm text-[#38251D] focus:outline-none focus:border-[#641B2E]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full bg-[#641B2E] text-[#FFF8EA] text-xs uppercase tracking-wider font-medium"
                  >
                    Go
                  </button>
                </form>
              </search>
            </div>
          )}

          {/* Bottom Tier: Centered Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center justify-center gap-2 xl:gap-4 py-2.5 border-t border-[#C6A15B]/25"
          >
            {NAV_LINKS.map((item) => {
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => handleNavClick(item.to)}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap text-[11px] xl:text-xs uppercase tracking-[0.14em] px-3.5 py-1.5 rounded-full transition-all duration-300 ${
                    active
                      ? 'bg-[#641B2E] text-[#FFF8EA] font-semibold shadow-sm ring-1 ring-[#C6A15B]/60'
                      : 'font-medium text-[#38251D] hover:text-[#641B2E] hover:bg-[#641B2E]/5'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Native <dialog> Mobile Navigation Drawer */}
      <dialog
        ref={drawerRef}
        aria-label="Mobile navigation menu"
        className="m-0 h-full max-h-none w-80 max-w-[85vw] bg-[#FFF8EA] text-[#38251D] p-0 shadow-2xl border-r border-[#C6A15B]/40"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#C6A15B]/30 bg-[#F8F1E5]">
            <div className="flex items-center gap-2.5">
              <img
                src={settings.logo_url || '/images/logo-transparent.svg'}
                alt="SITARAAM DESIGNER SAREES"
                className="h-11 w-auto object-contain"
              />
              <div className="flex flex-col">
                <span className="font-serif text-xs font-semibold tracking-wider text-[#38251D]">
                  SITARAAM DESIGNER SAREES
                </span>
                <span className="font-display italic text-xs text-[#641B2E]">Sarv Shresht</span>
              </div>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              autoFocus
              aria-label="Close navigation menu"
              className="p-2 rounded-full text-[#641B2E] hover:bg-[#FFF8EA]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-5 py-6 space-y-1.5">
            {NAV_LINKS.map((item) => {
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => {
                    handleNavClick(item.to);
                    closeDrawer();
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`block py-3 px-4 rounded-xl font-serif text-lg transition-colors ${
                    active
                      ? 'bg-[#641B2E] text-[#FFF8EA] font-semibold shadow-sm'
                      : 'text-[#38251D] hover:bg-[#F8F1E5] hover:text-[#641B2E] border-b border-[#C6A15B]/15'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to={user ? '/account' : '/login'}
              onClick={closeDrawer}
              className="block py-3 px-4 rounded-xl font-serif text-lg text-[#641B2E] hover:bg-[#F8F1E5]"
            >
              {user ? 'My Account' : 'Sign In / Register'}
            </Link>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={closeDrawer}
                className="block py-3 px-4 rounded-xl font-serif text-lg font-semibold text-[#800020] bg-[#F8F1E5]"
              >
                Admin Dashboard
              </Link>
            )}
          </nav>

          <div className="p-5 bg-[#641B2E] text-[#FFF8EA] text-xs tracking-[0.2em] uppercase text-center">
            Sarv Shresht · Traditional Indian Sarees
          </div>
        </div>
      </dialog>
    </header>
  );
}
