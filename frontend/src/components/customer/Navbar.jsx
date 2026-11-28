import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  User,
  Search,
  Menu,
  X,
  LogOut,
  Package,
  Settings,
  Coffee,
  ChevronDown,
} from "lucide-react";
import useAuthStore from "../../stores/useAuthStore";
import useCartStore from "../../stores/useCartStore";

const navLinks = [
  { to: "/", label: "Trang chủ" },
  { to: "/products", label: "Sản phẩm" },
  { to: "/policy/about", label: "Về chúng tôi" },
  { to: "/policy/contact", label: "Liên hệ" },
];

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const userMenuRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { totalItems, fetchCart, clearCart } = useCartStore();

  const roleId = user?.roleId || user?.role_id || user?.role;
  const isEnterpriseUser = [1, 3, 4, 5].includes(roleId);
  const canUseCart = roleId === 2;

  useEffect(() => {
    if (user && canUseCart) {
      fetchCart();
      return;
    }

    clearCart();
  }, [user, canUseCart, fetchCart, clearCart]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, []);

  useEffect(() => {
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const isActiveLink = (path) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/products") return location.pathname.startsWith("/products");
    if (path === "/policy/about") {
      return (
        location.pathname === "/policy/about" || location.pathname === "/about"
      );
    }
    if (path === "/policy/contact") {
      return (
        location.pathname === "/policy/contact" ||
        location.pathname === "/contact"
      );
    }
    return location.pathname === path;
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setIsMobileMenuOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    localStorage.clear();
    navigate("/");
  };

  const cartBadgeText = totalItems > 99 ? "99+" : totalItems;

  return (
    <header
      className={`sticky top-0 z-50 glass-nav ${
        isScrolled ? "glass-nav-scrolled" : ""
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4 md:h-20">
          {/* Brand */}
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-3 focus:outline-none"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#8B4A24] text-[#FAF7F2] shadow-[0_6px_18px_rgba(139,74,36,0.24)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-display text-xl font-bold leading-none tracking-tight text-[#1C1410]">
                CoffeeBot
              </span>
              <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.18em] text-[#8C7A6B] sm:block">
                Rang Xay Nguyên Chất
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1 lg:flex"
          >
            {navLinks.map((link) => {
              const active = isActiveLink(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active
                      ? "bg-[#8B4A24]/[0.1] text-[#8B4A24] ring-1 ring-[#8B4A24]/15"
                      : "text-[#5C4D43] hover:bg-white/70 hover:text-[#1C1410]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Search */}
          <form
            onSubmit={handleSearch}
            className="hidden max-w-xs flex-1 items-center md:flex lg:max-w-sm"
          >
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm cà phê Robusta, Arabica..."
                aria-label="Tìm kiếm sản phẩm cà phê"
                className="w-full rounded-full border border-[#1C1410]/[0.09] bg-white/75 py-2.5 pl-10 pr-4 text-sm text-[#1C1410] placeholder:text-[#8C7A6B] transition-all duration-300 focus:border-[#8B4A24]/45 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C89252]/30"
              />
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A6B]" />
            </div>
          </form>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            {/* Tablet compact nav link to products when lg nav is hidden */}
            <Link
              to="/products"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-[#5C4D43] hover:bg-white/70 hover:text-[#1C1410] lg:hidden"
            >
              Sản phẩm
            </Link>

            <Link
              to="/cart"
              aria-label={`Giỏ hàng (${totalItems} sản phẩm)`}
              className="glass-pill relative h-10 w-10 justify-center text-[#1C1410] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/90 hover:text-[#8B4A24] active:scale-[0.96]"
            >
              <ShoppingCart className="h-[18px] w-[18px]" />
              {totalItems > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#8B4A24] px-1.5 text-[10px] font-bold tabular-nums text-[#FAF7F2] ring-2 ring-[#FAF7F2]">
                  {cartBadgeText}
                </span>
              )}
            </Link>

            {user ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="menu"
                  className="glass-pill flex h-10 items-center gap-2.5 pl-1.5 pr-3 text-left transition-all duration-300 hover:bg-white/90"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8B4A24] text-xs font-semibold text-[#FAF7F2]">
                    {user.name?.charAt(0).toUpperCase() || "U"}
                  </div>
                  <span className="max-w-[120px] truncate text-sm font-medium text-[#1C1410]">
                    {user.name}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#8C7A6B] transition-transform duration-300 ${
                      isUserMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isUserMenuOpen && (
                  <div
                    role="menu"
                    className="glass-popover animate-slide-down absolute right-0 mt-2.5 w-56 rounded-2xl p-1.5"
                  >
                    <div className="mb-1 border-b border-[#1C1410]/[0.06] px-3 py-2">
                      <p className="truncate text-sm font-semibold text-[#1C1410]">
                        {user.name}
                      </p>
                      <p className="text-xs text-[#8C7A6B]">Tài khoản của bạn</p>
                    </div>

                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-[#1C1410] transition-colors hover:bg-[#8B4A24]/[0.08] hover:text-[#8B4A24]"
                    >
                      <User className="h-4 w-4 text-[#8B4A24]" />
                      <span>Thông tin tài khoản</span>
                    </Link>

                    <Link
                      to="/profile/orders"
                      role="menuitem"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-[#1C1410] transition-colors hover:bg-[#8B4A24]/[0.08] hover:text-[#8B4A24]"
                    >
                      <Package className="h-4 w-4 text-[#8B4A24]" />
                      <span>Đơn hàng của tôi</span>
                    </Link>

                    {isEnterpriseUser && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-[#1C1410] transition-colors hover:bg-[#8B4A24]/[0.08] hover:text-[#8B4A24]"
                      >
                        <Settings className="h-4 w-4 text-[#8B4A24]" />
                        <span>Trang quản trị</span>
                      </Link>
                    )}

                    <div className="my-1 border-t border-[#1C1410]/[0.06]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#A63A2B] transition-colors hover:bg-[#A63A2B]/[0.08]"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="glass-button inline-flex h-10 items-center px-5 text-sm font-semibold text-[#FAF7F2]"
              >
                Đăng nhập
              </Link>
            )}
          </div>

          {/* Mobile Quick Actions */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/cart"
              aria-label={`Giỏ hàng (${totalItems} sản phẩm)`}
              className="glass-pill relative h-10 w-10 justify-center text-[#1C1410] active:scale-[0.96]"
            >
              <ShoppingCart className="h-[18px] w-[18px]" />
              {totalItems > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#8B4A24] px-1 text-[10px] font-bold tabular-nums text-[#FAF7F2] ring-2 ring-[#FAF7F2]">
                  {cartBadgeText}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={isMobileMenuOpen}
              className="glass-pill h-10 w-10 justify-center text-[#1C1410] active:scale-[0.96]"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form onSubmit={handleSearch} className="pb-3 md:hidden">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm cà phê rang xay..."
              aria-label="Tìm kiếm sản phẩm cà phê"
              className="w-full rounded-full border border-[#1C1410]/[0.09] bg-white/80 py-2 pl-10 pr-4 text-sm text-[#1C1410] placeholder:text-[#8C7A6B] focus:border-[#8B4A24]/45 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C89252]/30"
            />
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A6B]" />
          </div>
        </form>

        {/* Mobile Drawer Menu */}
        {isMobileMenuOpen && (
          <div className="animate-slide-down pb-4 md:hidden">
            <div className="glass-card rounded-2xl p-2">
              <nav aria-label="Điều hướng di động" className="space-y-1">
                {navLinks.map((link) => {
                  const active = isActiveLink(link.to);
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[#8B4A24]/[0.1] text-[#8B4A24]"
                          : "text-[#1C1410] hover:bg-white/70"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
                <Link
                  to="/cart"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1C1410] hover:bg-white/70"
                >
                  <span>Giỏ hàng</span>
                  <span className="rounded-full bg-[#8B4A24]/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#8B4A24]">
                    {totalItems}
                  </span>
                </Link>
              </nav>

              <div className="my-2 border-t border-[#1C1410]/[0.06]" />

              {user ? (
                <div className="space-y-1">
                  <Link
                    to="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1C1410] hover:bg-white/70"
                  >
                    <User className="h-4 w-4 text-[#8B4A24]" />
                    <span>Tài khoản ({user.name})</span>
                  </Link>
                  <Link
                    to="/profile/orders"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1C1410] hover:bg-white/70"
                  >
                    <Package className="h-4 w-4 text-[#8B4A24]" />
                    <span>Đơn hàng</span>
                  </Link>
                  {isEnterpriseUser && (
                    <Link
                      to="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1C1410] hover:bg-white/70"
                    >
                      <Settings className="h-4 w-4 text-[#8B4A24]" />
                      <span>Quản trị</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#A63A2B] hover:bg-[#A63A2B]/[0.08]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="glass-button mt-1 flex w-full items-center justify-center py-2.5 text-sm font-semibold text-[#FAF7F2]"
                >
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
