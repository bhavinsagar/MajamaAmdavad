import { useEffect, useMemo, useState } from "react";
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
    const base =
      selectedCategory === "All"
        ? products
        : products.filter(
            (p) => getProductCategory(p, categoryMap) === selectedCategory,
          );
    const groupedSets = (settings.catalogGroups || []).filter(
      (g) => g && g.displayMode === "grouped" && Array.isArray(g.variants) && g.variants.length > 1,
    );
    if (groupedSets.length === 0) return base;
    const seenGroups = new Set();
    return base.filter((p) => {
      const grp = groupedSets.find((g) => g.variants.some((v) => v.slug === p.slug));
      if (!grp) return true;
      if (seenGroups.has(grp.id)) return false;
      seenGroups.add(grp.id);
      return true;
    });
  }, [products, selectedCategory, categoryMap, settings.catalogGroups]);

  function handleSelect(cat) {
    setSelectedCategory(cat);
    if (cat === "All") {
      setSearchParams({});
    } else {
      setSearchParams({ category: cat });
    }
  }

  const pageMeta = settings.productsPage || {};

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
            <div
              className="category-pills-bar"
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
                    onClick={() => handleSelect(cat)}
                  >
                    <span>{cat}</span>
                    <span className="category-pill-count">{count}</span>
                  </button>
                );
              })}
            </div>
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
            <div className="products-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

