import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, getCachedProduct } from "../api.js";
import MarketplaceButtons from "../components/MarketplaceButtons.jsx";
import ProductCard from "../components/ProductCard.jsx";
import ProductFaqs from "../components/ProductFaqs.jsx";
import ProductGallery from "../components/ProductGallery.jsx";
import ReviewsCarousel from "../components/ReviewsCarousel.jsx";
import { ProductDetailSkeleton } from "../components/Skeletons.jsx";
import { useCart } from "../context/CartContext.jsx";
import { formatINR, getDiscountPercent } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { brandPrompt } from "../utils/brandDialog.js";
import { getProductVideoUrl } from "../utils/videoHelpers.js";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, startBuyNow } = useCart();
  const settings = useSiteSettings();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    const cached = getCachedProduct(slug);
    if (cached) {
      setProduct(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError("");
    setQuantity(1);

    api
      .getProduct(slug)
      .then((res) => {
        if (!mounted) return;
        setProduct(res.product);
        setReviews(res.reviews || []);
        setRelated(res.related || []);
      })
      .catch((err) => {
        if (mounted && !cached) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="pdp-section">
        <div className="container">
          <ProductDetailSkeleton />
        </div>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className="pdp-section">
        <div className="container">
          <div className="empty-state">
            <h2>Product Not Found</h2>
            <p>{error || "We could not find that product."}</p>
            <Link to="/products" className="btn btn-primary">
              Back to Products →
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const discount = getDiscountPercent(product.price, product.originalPrice);
  const globalLabels = settings.productPageLabels || {};
  const prodOverride = settings.productPageOverrides?.[product.slug] || {};

  const getLabel = (key, fallback) =>
    prodOverride[key]?.trim() || globalLabels[key]?.trim() || fallback;

  const isLineHidden = (key) => Boolean(globalLabels[key] || prodOverride[key]);

  const benefitsList = (product.benefits || []).filter((b) => b && b.trim());
  const ingredientsList = (product.ingredients || []).filter(
    (ing) => ing && (ing.name?.trim() || ing.why?.trim()),
  );
  const rawHowToUse = (product.howToUse || []).filter((s) => s && s.trim());
  const isDefaultSkincareHowToUse =
    rawHowToUse.length === 2 &&
    rawHowToUse[0].toLowerCase() === "apply evenly to clean skin." &&
    rawHowToUse[1].toLowerCase() === "use daily for best results.";
  const howToUseList = isDefaultSkincareHowToUse ? [] : rawHowToUse;
  const descriptionText = (product.description || "").trim();
  const descriptionImage = (prodOverride.descriptionImage || "").trim();
  const specsList = (product.specs || []).filter(
    (s) => s && (s.label?.trim() || s.value?.trim()),
  );
  const approvedSubmittedForProduct = (
    Array.isArray(settings.submittedReviews) ? settings.submittedReviews : []
  ).filter((r) => r && r.approved === true && r.productSlug === product.slug);

  const matchingCustomReviews = Array.isArray(settings.customReviews)
    ? settings.customReviews.filter(
        (r) =>
          r &&
          r.visible !== false &&
          r.productSlug &&
          r.productSlug === product.slug,
      )
    : [];

  const reviewsList = [
    ...approvedSubmittedForProduct,
    ...matchingCustomReviews,
    ...(Array.isArray(reviews) ? reviews : []),
  ];

  const showBenefits =
    !globalLabels.hideBenefits && !prodOverride.hideBenefits && benefitsList.length > 0;
  const showIngredients =
    !globalLabels.hideIngredients &&
    !prodOverride.hideIngredients &&
    ingredientsList.length > 0;
  const showHowToUse =
    !globalLabels.hideHowToUse && !prodOverride.hideHowToUse && howToUseList.length > 0;
  const showDescription =
    !globalLabels.hideDescription &&
    !prodOverride.hideDescription &&
    (Boolean(descriptionText) || specsList.length > 0);
  const showReviews =
    !globalLabels.hideReviews && !prodOverride.hideReviews && reviewsList.length > 0;

  const variantGroup = (settings.catalogGroups || []).find(
    (g) =>
      Array.isArray(g.variants) &&
      g.variants.some((v) => v.slug === product.slug),
  );
  const siblingVariants =
    variantGroup && variantGroup.variants.length > 1
      ? variantGroup.variants
      : [];

  function handleBuyNow() {
    startBuyNow(product, quantity);
    navigate("/checkout?mode=buynow");
  }

  const shareUrl = `${window.location.origin}/products/${product.slug}`;
  const shareText = `${product.name}\nPrice: ${formatINR(product.price)}${
    product.originalPrice > product.price
      ? ` (MRP ${formatINR(product.originalPrice)}, ${discount}% OFF)`
      : ""
  }\nOrder Now: ${shareUrl}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      await brandPrompt("Copy product link:", shareUrl, { title: "Share Product Link" });
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleNativeShare() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: `${product.name} — ${formatINR(product.price)}`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // User cancelled share dialog
      return;
    }
    handleCopyLink();
  }

  return (
    <>
      <section className="pdp-section">
        <div className="container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/products">Products</Link>
            <span>/</span>
            <span className="current">{product.name.replace(/^Rebikon\s+/i, "")}</span>
          </nav>

          <div className="pdp-grid">
            <ProductGallery
              images={product.images || []}
              videoUrl={getProductVideoUrl(product, settings)}
              name={product.name}
            />

            <div>
              <p className="eyebrow">{settings.brandName || "Majama Ahmedabad"}</p>
              <h1 className="pdp-title">{product.name}</h1>
              <p className="pdp-tagline">{product.tagline}</p>
              <p className="pdp-meta">
                {product.volume}
                {product.sku ? ` · SKU ${product.sku}` : ""}
              </p>

              <div className="pdp-price-bar">
                <span className="price">{formatINR(product.price)}</span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="mrp">MRP {formatINR(product.originalPrice)}</span>
                    <span className="off-pill">{discount}% OFF</span>
                  </>
                )}
                <span className="stock-pill">In Stock</span>
              </div>

              {siblingVariants.length > 0 && (() => {
                const activeVar =
                  siblingVariants.find((v) => v.slug === product.slug) || siblingVariants[0];
                const activeLabel = [activeVar?.color, activeVar?.size]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <div style={{ margin: "18px 0 8px" }}>
                    <p style={{ fontSize: 13.5, fontWeight: 600, color: "#142D4E", marginBottom: 10 }}>
                      Selected Color / Variant:{" "}
                      <strong style={{ color: "#142D4E" }}>{activeLabel || product.name}</strong>
                    </p>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 10,
                      }}
                    >
                      {siblingVariants.map((variant) => {
                        const active = variant.slug === product.slug;
                        const label = [variant.color, variant.size]
                          .filter(Boolean)
                          .join(" · ");
                        const relProd = related.find((r) => r.slug === variant.slug);
                        const thumb =
                          variant.image ||
                          relProd?.listingImage ||
                          relProd?.images?.[0] ||
                          (active ? product.listingImage || product.images?.[0] : "") ||
                          "";
                        const vPrice = variant.price || relProd?.price || product.price;
                        return (
                          <Link
                            key={variant.slug}
                            to={`/products/${variant.slug}`}
                            style={{
                              width: 86,
                              padding: 6,
                              borderRadius: 10,
                              border: active ? "2px solid #142D4E" : "1px solid var(--line)",
                              background: active ? "#eef2f7" : "#FFFFFF",
                              color: "#142D4E",
                              textDecoration: "none",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 4,
                              boxShadow: active ? "0 2px 8px rgba(20,45,78,0.12)" : "none",
                            }}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={label || variant.slug}
                                style={{
                                  width: 68,
                                  height: 68,
                                  objectFit: "cover",
                                  borderRadius: 6,
                                  border: "1px solid rgba(0,0,0,0.08)",
                                }}
                              />
                            ) : (
                              <span
                                style={{
                                  width: 68,
                                  height: 68,
                                  borderRadius: 6,
                                  background: variant.colorHex || "#142D4E",
                                  border: "1px solid rgba(0,0,0,0.15)",
                                }}
                                aria-hidden="true"
                              />
                            )}
                            <span
                              style={{
                                fontSize: 11.5,
                                fontWeight: active ? 700 : 600,
                                textAlign: "center",
                                lineHeight: 1.2,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                width: "100%",
                              }}
                            >
                              {label || variant.slug}
                            </span>
                            {vPrice > 0 && (
                              <span style={{ fontSize: 11, fontWeight: 700, color: "#800020" }}>
                                ₹{vPrice}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="qty-row">
                <span className="qty-label">Quantity</span>
                <div className="qty-control">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  >
                    +
                  </button>
                </div>
                <span className="form-note">
                  Subtotal: <strong>{formatINR(product.price * quantity)}</strong>
                </span>
              </div>

              <div className="pdp-buy-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => addToCart(product, quantity, true)}
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleBuyNow}
                >
                  Buy Now →
                </button>
              </div>
              <p className="form-note" style={{ marginTop: 10 }}>
                Cash on Delivery (COD) available at checkout. Free delivery on all orders.
              </p>

              {/* Product Share Buttons */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 14,
                  paddingTop: 14,
                  paddingBottom: 16,
                  borderTop: "1px solid var(--line)",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#142D4E", marginRight: 2 }}>
                  Share:
                </span>
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                  style={{
                    borderRadius: 999,
                    padding: "7px 14px",
                    fontSize: 12.5,
                    borderColor: "#142D4E",
                    background: "#142D4E",
                    color: "#FFFFFF",
                  }}
                >
                  WhatsApp Share
                </a>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleNativeShare}
                  style={{
                    borderRadius: 999,
                    padding: "7px 14px",
                    fontSize: 12.5,
                    borderColor: "#800020",
                    color: "#800020",
                  }}
                >
                  ↑ Share
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleCopyLink}
                  style={{
                    borderRadius: 999,
                    padding: "7px 14px",
                    fontSize: 12.5,
                    borderColor: "#142D4E",
                    color: "#142D4E",
                  }}
                >
                  {copiedLink ? "✓ Link Copied!" : "Copy Link"}
                </button>
              </div>

              <p className="pdp-desc">
                {product.shortDescription || product.description}
              </p>

              {product.highlights?.length > 0 && (() => {
                const markerStyle = prodOverride.highlightStyle || globalLabels.highlightStyle || "check";
                return (
                  <ul className="pdp-highlights">
                    {product.highlights.map((item, idx) => {
                      const marker =
                        markerStyle === "none"
                          ? null
                          : markerStyle === "number"
                            ? `${idx + 1}.`
                            : markerStyle === "bullet"
                              ? "•"
                              : markerStyle === "star"
                                ? "★"
                                : markerStyle === "arrow"
                                  ? "→"
                                  : "✓";
                      return (
                        <li key={`${idx}_${item}`}>
                          {marker && (
                            <span style={{ fontWeight: 700, minWidth: markerStyle === "number" ? 18 : undefined }}>
                              {marker}
                            </span>
                          )}
                          <span>{item}</span>
                        </li>
                      );
                    })}
                  </ul>
                );
              })()}

              {(() => {
                const visibleBadges = (product.badges || []).filter(
                  (b) => b && b.trim().toLowerCase() !== "made in india",
                );
                if (visibleBadges.length === 0) return null;
                return (
                  <ul className="pdp-badges">
                    {visibleBadges.map((badge) => (
                      <li key={badge}>{badge}</li>
                    ))}
                  </ul>
                );
              })()}

              <MarketplaceButtons marketplaces={product.marketplaces} />
            </div>
          </div>
        </div>
      </section>

      {showBenefits && (
        <section className="section border-top">
          <div className="container">
            {!isLineHidden("hideBenefitsEyebrow") && (
              <p className="eyebrow">
                {getLabel("benefitsEyebrow", "Why You'll Love It")}
              </p>
            )}
            {!isLineHidden("hideBenefitsTitle") && (
              <h2 className="section-title">
                {getLabel("benefitsTitle", "Key Benefits")}
              </h2>
            )}
            <ul className="benefits-list" style={{ marginTop: 32 }}>
              {benefitsList.map((benefit, i) => (
                <li key={benefit}>
                  <span className="num">{String(i + 1).padStart(2, "0")}</span>
                  <p style={{ paddingTop: 4 }}>{benefit}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {showIngredients && (
        <section className="section section-surface border-top">
          <div className="container">
            {!isLineHidden("hideIngredientsEyebrow") && (
              <p className="eyebrow">
                {getLabel("ingredientsEyebrow", "What's Inside")}
              </p>
            )}
            {!isLineHidden("hideIngredientsTitle") && (
              <h2 className="section-title">
                {getLabel("ingredientsTitle", "Key Ingredients")}
              </h2>
            )}
            <div
              className={`ingredients-grid${
                ingredientsList.length <= 3 ? " cols-3" : ""
              }`}
              style={{ marginTop: 36 }}
            >
              {ingredientsList.map((ing, i) => (
                <article key={ing.name} className="ingredient-card">
                  <span className="num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{ing.name}</h3>
                  <p className="why">{ing.why}</p>
                  {ing.detail && <p className="detail">{ing.detail}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {showHowToUse && (
        <section className="section section-dark border-top">
          <div className="container">
            {!isLineHidden("hideHowToUseEyebrow") && (
              <p className="eyebrow">
                {getLabel("howToUseEyebrow", "Your Ritual")}
              </p>
            )}
            {!isLineHidden("hideHowToUseTitle") && (
              <h2 className="section-title">
                {getLabel("howToUseTitle", "How to Use")}
              </h2>
            )}
            <ol className="ritual-grid" style={{ marginTop: 36 }}>
              {howToUseList.map((step, i) => {
                const [title, ...rest] = step.split(" — ");
                const detail = rest.join(" — ");
                return (
                  <li key={step} className="ritual-card">
                    <div className="ritual-num">{String(i + 1).padStart(2, "0")}</div>
                    <h3>{detail ? title : `Step ${i + 1}`}</h3>
                    <p>{detail || step}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      {showDescription && (
        <section className="section section-surface border-top">
          <div
            className="container specs-layout"
            style={{
              alignItems: "center",
              gap: 40,
              ...(specsList.length === 0 && !descriptionImage
                ? { gridTemplateColumns: "1fr", maxWidth: 820 }
                : {}),
            }}
          >
            {descriptionText && (
              <div>
                {!isLineHidden("hideDescriptionTitle") && (
                  <h2 className="section-title" style={{ marginTop: 0 }}>
                    {getLabel("descriptionTitle", "Product Description")}
                  </h2>
                )}
                <p className="pdp-desc" style={{ fontSize: 15.5, lineHeight: 1.75 }}>
                  {descriptionText}
                </p>
                {specsList.length > 0 && prodOverride.descriptionImage && (
                  <div
                    style={{
                      marginTop: 22,
                      borderRadius: 16,
                      overflow: "hidden",
                      border: "1px solid var(--line)",
                      background: "#FFFFFF",
                      boxShadow: "0 8px 24px rgba(20, 45, 78, 0.08)",
                    }}
                  >
                    <img
                      src={prodOverride.descriptionImage}
                      alt={product.name}
                      style={{
                        width: "100%",
                        maxHeight: 380,
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  </div>
                )}
              </div>
            )}
            {specsList.length > 0 ? (
              <div>
                {!isLineHidden("hideSpecsTitle") && (
                  <h2 className="section-title" style={{ marginTop: 0 }}>
                    {getLabel("specsTitle", "Specifications")}
                  </h2>
                )}
                <dl className="specs-table">
                  {specsList.map((spec) => (
                    <div key={spec.label} className="specs-row">
                      <dt>{spec.label}</dt>
                      <dd>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              descriptionImage && (
                <div
                  style={{
                    borderRadius: 18,
                    overflow: "hidden",
                    border: "1px solid var(--line)",
                    background: "#FFFFFF",
                    boxShadow: "0 10px 30px rgba(20, 45, 78, 0.08)",
                  }}
                >
                  <img
                    src={descriptionImage}
                    alt={product.name}
                    style={{
                      width: "100%",
                      maxHeight: 440,
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </div>
              )
            )}
          </div>
        </section>
      )}

      {showReviews && (
        <section className="section border-top">
          <div className="container">
            {!isLineHidden("hideReviewsEyebrow") && (
              <p className="eyebrow">
                {getLabel("reviewsEyebrow", "Reviews")}
              </p>
            )}
            {!isLineHidden("hideReviewsTitle") && (
              <h2 className="section-title">
                {getLabel("reviewsTitle", "What Our Customers Say")}
              </h2>
            )}
            <ReviewsCarousel items={reviewsList} mode="product" />
          </div>
        </section>
      )}

      <ProductFaqs faqs={product.faqs} />

      {related.length > 0 && (
        <section className="section border-top">
          <div className="container">
            <h2 className="section-title" style={{ marginTop: 0, marginBottom: 32 }}>
              You May Also Like
            </h2>
            <div className="products-grid cols-3">
              {related.map((item) => (
                <ProductCard key={item.slug} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

