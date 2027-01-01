import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getCachedProducts, getCachedReviews } from "../api.js";
import FeaturedSpotlight from "../components/FeaturedSpotlight.jsx";
import HeroSlider from "../components/HeroSlider.jsx";
import { resolveTrustIconComponent, SparkleIcon } from "../components/Icons.jsx";
import NewArrivalVideoReels from "../components/NewArrivalVideoReels.jsx";
import ProductCard from "../components/ProductCard.jsx";
import ReviewsCarousel from "../components/ReviewsCarousel.jsx";
import { HeroSkeleton, ProductGridSkeleton, SpotlightSkeleton } from "../components/Skeletons.jsx";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

function pickSpotlightProducts(products, cfg) {
  if (!products.length) return [];
  const slugs = Array.isArray(cfg?.productSlugs)
    ? cfg.productSlugs.filter(Boolean)
    : [];
  if (slugs.length > 0) {
    return slugs
      .map((slug) => products.find((p) => p.slug === slug))
      .filter(Boolean)
      .slice(0, 3);
  }
  if (cfg?.productSlug) {
    const single = products.find((p) => p.slug === cfg.productSlug);
    if (single) return [single];
  }
  return [];
}

function pickProductList(products, slugs, fallback = []) {
  if (Array.isArray(slugs) && slugs.length > 0) {
    return slugs
      .map((slug) => products.find((p) => p.slug === slug))
      .filter(Boolean);
  }
  return fallback;
}

export default function HomePage() {
  const settings = useSiteSettings();
  const initialCachedProducts = getCachedProducts()?.products || [];
  const initialCachedReviews = getCachedReviews()?.reviews || [];
  const [products, setProducts] = useState(initialCachedProducts);
  const [reviews, setReviews] = useState(initialCachedReviews);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(initialCachedProducts.length === 0);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    api
      .getProducts()
      .then((pRes) => {
        if (!mounted) return;
        setProducts(pRes.products || []);
        setError("");
      })
      .catch((err) => {
        if (mounted && initialCachedProducts.length === 0) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    api
      .getReviews()
      .then((rRes) => {
        if (mounted) setReviews(rRes.reviews || []);
      })
      .catch(() => {});

    api
      .getIngredients()
      .then((iRes) => {
        if (mounted) setIngredients(iRes.ingredients || []);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const approvedSubmittedHome = (
    Array.isArray(settings.submittedReviews) ? settings.submittedReviews : []
  ).filter((r) => r && r.approved === true && r.showOnHome !== false);

  const visibleCustomReviews = Array.isArray(settings.customReviews)
    ? settings.customReviews.filter((r) => r && r.visible !== false)
    : reviews;

  const displayReviews = [...approvedSubmittedHome, ...visibleCustomReviews];
  const displayIngredients = Array.isArray(settings.ingredientsSection?.items)
    ? settings.ingredientsSection.items
    : ingredients;
  const trustItems = settings.trustBar?.items || [];
  const routineSteps = settings.routine?.steps || [];
  const ctaCards = settings.cta?.cards || [];

  const todayProducts = pickSpotlightProducts(products, settings.todaySpecial, 0);
  const weekProducts = pickSpotlightProducts(products, settings.weekSpecial, 1);
  const monthProducts = pickSpotlightProducts(products, settings.monthSpecial, 2);

  const bestsellerProducts = pickProductList(
    products,
    settings.bestsellers?.productSlugs,
    products.slice(0, 8),
  ).slice(0, 8);

  const newArrivalProducts = pickProductList(
    products,
    settings.newArrival?.productSlugs,
    products.slice(-4).reverse(),
  );
  const newArrivalVideos = (settings.newArrival?.videoReels || []).filter(
    (v) => v && v.videoUrl?.trim(),
  );

  return (
    <>
      {loading && products.length === 0 ? (
        <HeroSkeleton />
      ) : (
        <HeroSlider products={products} reviews={displayReviews} />
      )}

      {settings.trustBar?.enabled && trustItems.length > 0 && (
        <section className="trust-bar-section border-bottom">
          <div className="container">
            <ul className="trust-grid">
              {trustItems.map((item, idx) => {
                const Icon = resolveTrustIconComponent(item, idx);
                return (
                  <li key={`${item.label}-${idx}`} className="trust-item">
                    <span className="icon-box">
                      <Icon />
                    </span>
                    <span>{item.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {settings.todaySpecial?.enabled !== false && !loading && !error && todayProducts.length > 0 && (
        <FeaturedSpotlight
          title={settings.todaySpecial?.title || "#Today's Special"}
          products={todayProducts}
          buttonText={settings.todaySpecial?.buttonText || "Order Now - Cash on Delivery"}
        />
      )}

      {settings.weekSpecial?.enabled !== false && !loading && !error && weekProducts.length > 0 && (
        <FeaturedSpotlight
          title={settings.weekSpecial?.title || "#This Week Special"}
          products={weekProducts}
          buttonText={settings.weekSpecial?.buttonText || "Order Now - Cash on Delivery"}
        />
      )}

      {settings.monthSpecial?.enabled !== false && !loading && !error && monthProducts.length > 0 && (
        <FeaturedSpotlight
          title={settings.monthSpecial?.title || "#This Month's Special"}
          products={monthProducts}
          buttonText={settings.monthSpecial?.buttonText || "Order Now - Cash on Delivery"}
        />
      )}

      {settings.bestsellers?.enabled && (loading || bestsellerProducts.length > 0) && (
        <section className="section section-surface border-top border-bottom">
          <div className="container">
            <div className="section-head">
              <div>
                {settings.bestsellers.eyebrow?.trim() && (
                  <p className="eyebrow">{settings.bestsellers.eyebrow}</p>
                )}
                <h2 className="section-title">
                  {settings.bestsellers.title || "Our Bestsellers"}
                </h2>
                {settings.bestsellers.subtitle?.trim() && (
                  <p className="lead">{settings.bestsellers.subtitle}</p>
                )}
              </div>
              {settings.bestsellers.linkText?.trim() && (
                <Link to="/products" className="text-link">
                  {settings.bestsellers.linkText}
                </Link>
              )}
            </div>

            {loading ? (
              <ProductGridSkeleton count={8} />
            ) : error ? (
              <div className="form-error">
                {error} — Make sure the FastAPI backend and MongoDB are running.
              </div>
            ) : (
              <div className="products-grid">
                {bestsellerProducts.map((product) => (
                  <ProductCard key={`best-${product.slug}`} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {settings.newArrival?.enabled &&
        (loading || newArrivalProducts.length > 0 || newArrivalVideos.length > 0) && (
          <section className="section border-bottom">
            <div className="container">
              <div className="section-head">
                <div>
                  <h2 className="section-title">
                    {settings.newArrival.title || "New Arrival"}
                  </h2>
                  {settings.newArrival.subtitle?.trim() && (
                    <p className="lead">{settings.newArrival.subtitle}</p>
                  )}
                </div>
                {settings.newArrival.linkText?.trim() && (
                  <Link to="/products" className="text-link">
                    {settings.newArrival.linkText}
                  </Link>
                )}
              </div>

              {loading ? (
                <ProductGridSkeleton count={4} />
              ) : (
                <>
                  {newArrivalProducts.length > 0 && (
                    <div className="products-grid">
                      {newArrivalProducts.map((product) => (
                        <ProductCard key={`new-${product.slug}`} product={product} />
                      ))}
                    </div>
                  )}
                  <NewArrivalVideoReels
                    reels={newArrivalVideos}
                    products={products}
                  />
                </>
              )}
            </div>
          </section>
        )}

      {settings.specials?.enabled && (
        <section className="section section-surface border-bottom">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">{settings.specials.eyebrow}</p>
                <h2 className="section-title">{settings.specials.title}</h2>
                <p className="lead">{settings.specials.subtitle}</p>
              </div>
              {settings.specials.linkText?.trim() && (
                <Link to="/products" className="text-link">
                  {settings.specials.linkText}
                </Link>
              )}
            </div>

            {loading ? (
              <SpotlightSkeleton />
            ) : error ? (
              <div className="form-error">
                {error} — Make sure the FastAPI backend and MongoDB are running.
              </div>
            ) : (
              <div className="products-grid">
                {[...products]
                  .sort(
                    (a, b) =>
                      ((b.originalPrice - b.price) / (b.originalPrice || 1)) -
                      ((a.originalPrice - a.price) / (a.originalPrice || 1)),
                  )
                  .slice(0, 4)
                  .map((product) => (
                    <ProductCard key={`special-${product.slug}`} product={product} />
                  ))}
              </div>
            )}
          </div>
        </section>
      )}

      {settings.story?.enabled && (
        <section className="section section-dark">
          <div className="container split-grid">
            <div>
              <p className="eyebrow">{settings.story.eyebrow}</p>
              <h2 className="section-title">{settings.story.title}</h2>
            </div>
            <div>
              <p className="story-copy">{settings.story.copy}</p>
              {settings.story.buttonText?.trim() && (
                <Link
                  to={settings.story.buttonLink || "/about"}
                  className="btn btn-outline-light"
                  style={{ marginTop: 28 }}
                >
                  {settings.story.buttonText}
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {settings.routine?.enabled && routineSteps.length > 0 && (
        <section className="section">
          <div className="container">
            <p className="eyebrow">{settings.routine.eyebrow}</p>
            <h2 className="section-title">{settings.routine.title}</h2>
            <ol className="routine-grid" style={{ marginTop: 40 }}>
              {routineSteps.map((item, idx) => (
                <li key={`${item.step}-${idx}`} className="routine-step">
                  <p className="num">{item.step}</p>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {settings.reviewsSection?.enabled && (
        <section className="section border-top border-bottom">
          <div className="container">
            <p className="eyebrow">{settings.reviewsSection.eyebrow}</p>
            <h2 className="section-title">{settings.reviewsSection.title}</h2>
            <ReviewsCarousel items={displayReviews} mode="home" />
          </div>
        </section>
      )}

      {settings.ingredientsSection?.enabled && displayIngredients.length > 0 && (
        <section className="section">
          <div className="container">
            <p className="eyebrow">{settings.ingredientsSection.eyebrow}</p>
            <h2 className="section-title">{settings.ingredientsSection.title}</h2>
            <div className="ingredients-home-grid" style={{ marginTop: 40 }}>
              {displayIngredients.map((item, idx) => (
                <div key={`${item.name}-${idx}`}>
                  <div className="icon-box-dark">
                    <SparkleIcon />
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {settings.cta?.enabled && (
        <section className="section-sm section-surface border-top">
          <div className="container cta-grid">
            <div>
              <p className="eyebrow">{settings.cta.eyebrow}</p>
              <h2 className="section-title">{settings.cta.title}</h2>
              <p className="page-subtitle">{settings.cta.subtitle}</p>
              <div className="hero-actions">
                {settings.cta.primaryBtnText?.trim() && (
                  <Link
                    to={settings.cta.primaryBtnLink || "/products"}
                    className="btn btn-primary"
                  >
                    {settings.cta.primaryBtnText}
                  </Link>
                )}
                {settings.cta.secondaryBtnText?.trim() && (
                  <Link
                    to={settings.cta.secondaryBtnLink || "/contact"}
                    className="btn btn-outline"
                  >
                    {settings.cta.secondaryBtnText}
                  </Link>
                )}
              </div>
            </div>

            {ctaCards.length > 0 && (
              <ul className="cta-list">
                {ctaCards.map((card, idx) => (
                  <li key={`${card.title}-${idx}`} className="cta-card">
                    <strong>{card.title}</strong>
                    <span>{card.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {settings.bottomVideos?.enabled &&
        (settings.bottomVideos.reels || []).some((v) => v && v.videoUrl?.trim()) && (
          <section className="section border-top">
            <div className="container">
              {(settings.bottomVideos.eyebrow?.trim() ||
                settings.bottomVideos.title?.trim() ||
                settings.bottomVideos.subtitle?.trim()) && (
                <div className="section-head">
                  <div>
                    {settings.bottomVideos.eyebrow?.trim() && (
                      <p className="eyebrow">{settings.bottomVideos.eyebrow}</p>
                    )}
                    {settings.bottomVideos.title?.trim() && (
                      <h2 className="section-title">{settings.bottomVideos.title}</h2>
                    )}
                    {settings.bottomVideos.subtitle?.trim() && (
                      <p className="lead">{settings.bottomVideos.subtitle}</p>
                    )}
                  </div>
                </div>
              )}
              {loading ? (
                <ProductGridSkeleton count={4} />
              ) : (
                <NewArrivalVideoReels
                  reels={settings.bottomVideos.reels}
                  products={products}
                />
              )}
            </div>
          </section>
        )}
    </>
  );
}

