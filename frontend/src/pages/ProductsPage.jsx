import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, getCachedProducts } from "../api.js";
import ProductCard from "../components/ProductCard.jsx";
import { ProductGridSkeleton } from "../components/Skeletons.jsx";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

function getProductCategory(product, map) {
  if (!product) return "Other";
  return map?.[product.slug] || product.category || "Other";
}

export default function ProductsPage() {
  const settings = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCached = getCachedProducts()?.products || [];
  const [products, setProducts] = useState(initialCached);
  const [loading, setLoading] = useState(initialCached.length === 0);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get("category") || "All",
  );
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);
  const pillsBarRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api
      .getProducts()
      .then((res) => {
        if (mounted) setProducts(res.products || []);
      })
      .catch((err) => {
        if (mounted && initialCached.length === 0) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const categoryMap = settings.productCategories || {};
  const configuredCategories = Array.isArray(settings.categories)
    ? settings.categories.filter((c) => c && c.trim())
    : [];

  const categoryList = useMemo(() => {
    const set = new Set(configuredCategories);
    products.forEach((p) => {
      const cat = getProductCategory(p, categoryMap);
      if (cat && cat !== "Other") set.add(cat);
    });
    const list = Array.from(set);
    const hasOther = products.some(
      (p) => getProductCategory(p, categoryMap) === "Other",
    );
    if (hasOther) list.push("Other");
    return list;
  }, [configuredCategories, products, categoryMap]);

  const counts = useMemo(() => {
    const map = { All: products.length };
    products.forEach((p) => {
      const cat = getProductCategory(p, categoryMap);
      map[cat] = (map[cat] || 0) + 1;
    });
    return map;
  }, [products, categoryMap]);

  const filteredProducts = useMemo(() => {
    let base =
      selectedCategory === "All"
        ? products
        : products.filter(
            (p) => getProductCategory(p, categoryMap) === selectedCategory,
          );

    const groupedSets = (settings.catalogGroups || []).filter(
      (g) => g && g.displayMode === "grouped" && Array.isArray(g.variants) && g.variants.length > 1,
    );
    if (groupedSets.length > 0) {
      const seenGroups = new Set();
      base = base.filter((p) => {
        const grp = groupedSets.find((g) => g.variants.some((v) => v.slug === p.slug));
        if (!grp) return true;
        if (seenGroups.has(grp.id)) return false;
        seenGroups.add(grp.id);
        return true;
      });
    }

    if (availabilityFilter === "in_stock") {
      base = base.filter((p) => Number(p.stock ?? 1) > 0);
    } else if (availabilityFilter === "out_of_stock") {
      base = base.filter((p) => Number(p.stock ?? 1) <= 0);
    }

    if (priceFilter === "under_500") {
      base = base.filter((p) => Number(p.price) < 500);
    } else if (priceFilter === "500_1000") {
      base = base.filter((p) => Number(p.price) >= 500 && Number(p.price) <= 1000);
    } else if (priceFilter === "above_1000") {
      base = base.filter((p) => Number(p.price) > 1000);
    }

    const sorted = [...base];
    if (sortBy === "az") {
      sorted.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (sortBy === "za") {
      sorted.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
    } else if (sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return sorted;
  }, [
    products,
    selectedCategory,
    categoryMap,
    settings.catalogGroups,
    availabilityFilter,
    priceFilter,
    sortBy,
  ]);

  function handleSelect(cat) {
    setSelectedCategory(cat);
    setCurrentPage(1);
    if (cat === "All") {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  }

  const pageMeta = settings.productsPage || {};
  const perPage = pageMeta.perPage !== undefined ? Number(pageMeta.perPage) : 12;
  const totalPages =
    perPage > 0 ? Math.max(1, Math.ceil(filteredProducts.length / perPage)) : 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts =
    perPage > 0
      ? filteredProducts.slice((safePage - 1) * perPage, safePage * perPage)
      : filteredProducts;

  function goToPage(pageNum) {
    const clamped = Math.max(1, Math.min(totalPages, pageNum));
    setCurrentPage(clamped);
    window.scrollTo({ top: 180, behavior: "smooth" });
  }

  return (
    <>
      {pageMeta.enabled !== false && (
        <section className="page-hero">
          <div className="container">
            {pageMeta.eyebrow?.trim() && (
              <p className="eyebrow">{pageMeta.eyebrow}</p>
            )}
            <h1 className="page-title">{pageMeta.title || "Our Products"}</h1>
            {pageMeta.subtitle?.trim() && (
              <p className="page-subtitle">{pageMeta.subtitle}</p>
            )}
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          {!loading && !error && products.length > 0 && (
            <>
              {pageMeta.showCategories !== false && (
                <div className="category-pills-outer">
                  {(pageMeta.categoryBarStyle || "scroll") === "scroll" && (
                    <button
                      type="button"
                      className="category-scroll-arrow"
                      aria-label="Scroll categories left"
                      onClick={() => {
                        pillsBarRef.current?.scrollBy({ left: -160, behavior: "smooth" });
                      }}
                    >
                      ‹
                    </button>
                  )}
                  <div
                    ref={pillsBarRef}
                    className={`category-pills-bar${(pageMeta.categoryBarStyle || "scroll") === "scroll" ? " scroll-row" : ""}`}
                    role="tablist"
                    aria-label="Filter products by category"
                  >
                    {["All", ...categoryList].map((cat) => {
                      const active = selectedCategory === cat;
                      const count = counts[cat] || 0;
                      return (
                        <button
                          key={cat}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          className={`category-pill${active ? " active" : ""}`}
                          onClick={(e) => {
                            handleSelect(cat);
                            e.currentTarget.scrollIntoView({
                              behavior: "smooth",
                              inline: "center",
                              block: "nearest",
                            });
                          }}
                        >
                          <span>{cat}</span>
                          <span className="category-pill-count">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                  {(pageMeta.categoryBarStyle || "scroll") === "scroll" && (
                    <button
                      type="button"
                      className="category-scroll-arrow"
                      aria-label="Scroll categories right"
                      onClick={() => {
                        pillsBarRef.current?.scrollBy({ left: 160, behavior: "smooth" });
                      }}
                    >
                      ›
                    </button>
                  )}
                </div>
              )}

              {pageMeta.showToolbar !== false && (
                <div className="products-toolbar" aria-label="Filter and sort products">
                <div className="products-toolbar-left">
                  <span className="products-toolbar-label">Filter:</span>
                  <select
                    className="products-toolbar-select"
                    aria-label="Filter by availability"
                    value={availabilityFilter}
                    onChange={(e) => {
                      setAvailabilityFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="all">Availability</option>
                    <option value="in_stock">In Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                  <select
                    className="products-toolbar-select"
                    aria-label="Filter by price"
                    value={priceFilter}
                    onChange={(e) => {
                      setPriceFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="all">Price</option>
                    <option value="under_500">Under ₹500</option>
                    <option value="500_1000">₹500 – ₹1,000</option>
                    <option value="above_1000">Above ₹1,000</option>
                  </select>
                  {(availabilityFilter !== "all" || priceFilter !== "all") && (
                    <button
                      type="button"
                      className="products-toolbar-clear"
                      onClick={() => {
                        setAvailabilityFilter("all");
                        setPriceFilter("all");
                        setCurrentPage(1);
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="products-toolbar-right">
                  <label htmlFor="products-sort" className="products-toolbar-label">
                    Sort by:
                  </label>
                  <select
                    id="products-sort"
                    className="products-toolbar-select"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setCurrentPage(1);
                    }}
                  >
                    <option value="featured">Featured</option>
                    <option value="az">Alphabetically, A-Z</option>
                    <option value="za">Alphabetically, Z-A</option>
                    <option value="price_asc">Price, low to high</option>
                    <option value="price_desc">Price, high to low</option>
                  </select>
                  <span className="products-toolbar-count">
                    {filteredProducts.length}{" "}
                    {filteredProducts.length === 1 ? "product" : "products"}
                  </span>
                </div>
              </div>
              )}
            </>
          )}

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="form-error">{error}</div>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">
              <h3>No products in “{selectedCategory}”</h3>
              <p>Choose another category or view all products.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: 14 }}
                onClick={() => handleSelect("All")}
              >
                Show All Products
              </button>
            </div>
          ) : (
            <>
              <div className="products-grid">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.slug} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="products-pagination" aria-label="Products pagination">
                  {safePage > 1 && (
                    <button
                      type="button"
                      className="pagination-btn"
                      onClick={() => goToPage(safePage - 1)}
                      aria-label="Previous page"
                    >
                      ‹
                    </button>
                  )}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`pagination-btn${pageNum === safePage ? " active" : ""}`}
                      onClick={() => goToPage(pageNum)}
                      aria-current={pageNum === safePage ? "page" : undefined}
                    >
                      {pageNum}
                    </button>
                  ))}
                  {safePage < totalPages && (
                    <button
                      type="button"
                      className="pagination-btn"
                      onClick={() => goToPage(safePage + 1)}
                      aria-label="Next page"
                    >
                      ›
                    </button>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

