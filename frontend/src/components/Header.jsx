import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../api.js";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { trackPageVisit } from "../utils/visitorAnalytics.js";
import AnnouncementBanner, { TickerBanner, TopStrip } from "./AnnouncementBanner.jsx";
import { BagIcon, SearchIcon, TruckIcon } from "./Icons.jsx";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const { pathname, search } = useLocation();
  const { totals, setDrawerOpen } = useCart();
  const settings = useSiteSettings();
  const brandName = settings.brandName || "Majama Ahmedabad";
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [catalog, setCatalog] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [compactHeader, setCompactHeader] = useState(false);
  const inputRef = useRef(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY || 0;
      if (y <= 24) {
        setCompactHeader(false);
      } else if (y > lastScrollY.current + 6 && y > 48) {
        setCompactHeader(true);
      } else if (y < lastScrollY.current - 6) {
        setCompactHeader(false);
      }
      lastScrollY.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
    trackPageVisit(pathname, search);
  }, [pathname, search]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    function onKeyDown(e) {
      if (e.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);

    if (!catalogLoaded) {
      api
        .getProducts()
        .then((res) => {
          setCatalog(res.products || []);
          setCatalogLoaded(true);
          setSearchError("");
        })
        .catch(() => {
          setSearchError("Could not load products right now.");
        });
    }

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen, catalogLoaded]);

  const matches = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((item) =>
      [item.name, item.tagline, item.benefit, item.sku, item.slug]
        .filter(Boolean)
        .some((val) => val.toLowerCase().includes(q)),
    );
  }, [catalog, searchText]);

  function isActive(to) {
    if (to === "/") return pathname === "/";
    return pathname.startsWith(to);
  }

  function toggleSearch() {
    setMenuOpen(false);
    setSearchOpen((prev) => !prev);
  }

  return (
    <div className={`site-chrome${compactHeader ? " compact-scroll" : ""}`}>
      <TopStrip />
      <AnnouncementBanner />

      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="header-logo" aria-label={`${brandName} home`}>
            <img src={settings.logoUrl || "/logo.png"} alt={brandName} />
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`nav-link${isActive(link.to) ? " active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions" aria-label="Header actions">
            <button
              type="button"
              className="header-icon-btn"
              onClick={toggleSearch}
              aria-label={searchOpen ? "Close search" : "Search products"}
              aria-expanded={searchOpen}
              title="Search"
            >
              <SearchIcon size={24} />
            </button>

            <Link
              to="/orders"
              className="header-icon-btn"
              aria-label="Track order"
              title="Track Order"
            >
              <TruckIcon size={25} />
            </Link>

            <button
              type="button"
              className="header-icon-btn header-cart-icon"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open cart with ${totals.itemCount} items`}
              title="Cart"
            >
              <BagIcon size={24} />
              {totals.itemCount > 0 && (
                <span className="header-cart-count">{totals.itemCount}</span>
              )}
            </button>

            <button
              type="button"
              className="menu-toggle"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => {
                setSearchOpen(false);
                setMenuOpen((prev) => !prev);
              }}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="header-search-panel" role="dialog" aria-label="Search products">
            <div className="container">
              <div className="header-search-bar">
                <SearchIcon size={18} />
                <input
                  ref={inputRef}
                  type="search"
                  className="header-search-input"
                  placeholder="Search face wash, sunscreen, scrub, moisturiser..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
                <button
                  type="button"
                  className="header-search-close"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                >
                  ✕
                </button>
              </div>

              {searchError ? (
                <p className="header-search-empty">{searchError}</p>
              ) : matches.length === 0 ? (
                <p className="header-search-empty">
                  No products found matching “{searchText}”.
                </p>
              ) : (
                <ul className="header-search-results">
                  {matches.map((product) => (
                    <li key={product.slug}>
                      <Link
                        to={`/products/${product.slug}`}
                        className="header-search-item"
                        onClick={() => setSearchOpen(false)}
                      >
                        <img
                          src={product.listingImage || product.images?.[0]}
                          alt={product.name}
                        />
                        <div className="header-search-item-info">
                          <strong>{product.name}</strong>
                          <span>{product.volume} · {formatINR(product.price)}</span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {menuOpen && (
          <nav className="mobile-menu" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={isActive(link.to) ? "active" : ""}
              >
                <span>{link.label}</span>
                <span className="mobile-menu-arrow" aria-hidden="true">›</span>
              </Link>
            ))}
            <Link
              to="/orders"
              className={pathname.startsWith("/orders") ? "active" : ""}
            >
              <span>Track Order</span>
              <span className="mobile-menu-arrow" aria-hidden="true">›</span>
            </Link>
            <Link
              to="/cart"
              className={`mobile-menu-cart${pathname.startsWith("/cart") ? " active" : ""}`}
            >
              <span>My Cart</span>
              <span className="mobile-menu-badge">{totals.itemCount}</span>
            </Link>
          </nav>
        )}
      </header>

      {!menuOpen && !searchOpen && <TickerBanner />}
    </div>
  );
}
