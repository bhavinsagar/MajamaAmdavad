import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../data/siteConfig.js";
import { getYouTubeEmbedUrl } from "../utils/videoHelpers.js";

/**
 * Displays up to 5 vertical video reel cards below the New Arrival section,
 * each optionally linked to a product with a direct Add to Cart button.
 */
export default function NewArrivalVideoReels({ reels = [], products = [] }) {
  const { addToCart } = useCart();
  const [addedKey, setAddedKey] = useState("");

  const activeReels = (Array.isArray(reels) ? reels : [])
    .filter((r) => r && typeof r.videoUrl === "string" && r.videoUrl.trim())
    .slice(0, 5);

  if (activeReels.length === 0) return null;

  return (
    <div className="new-arrival-reels-wrap">
      <div className="new-arrival-reels-grid">
        {activeReels.map((reel, idx) => {
          const url = reel.videoUrl.trim();
          const ytEmbed = getYouTubeEmbedUrl(url, {
            autoplay: true,
            mute: true,
            loop: true,
            controls: false,
          });
          const product =
            (reel.productSlug && products.find((p) => p.slug === reel.productSlug)) ||
            null;
          const img =
            product?.listingImage || product?.images?.[0] || "/logo.png";
          const discountPct =
            product && product.originalPrice > product.price
              ? Math.round(
                  ((product.originalPrice - product.price) /
                    product.originalPrice) *
                    100,
                )
              : 0;
          const key = `${idx}-${url.slice(0, 24)}`;

          return (
            <div key={key} className="reel-card">
              <div className="reel-media-wrap">
                {ytEmbed ? (
                  <iframe
                    className="reel-video"
                    src={ytEmbed}
                    title={product?.name || `New Arrival Video ${idx + 1}`}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    className="reel-video"
                    src={url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                  />
                )}
                {reel.badge?.trim() && (
                  <span className="reel-badge">{reel.badge.trim()}</span>
                )}
              </div>

              {product ? (
                <div className="reel-product-bar">
                  <Link
                    to={`/products/${product.slug}`}
                    className="reel-product-top"
                  >
                    <img
                      src={img}
                      alt={product.name}
                      className="reel-product-thumb"
                    />
                    <div className="reel-product-meta">
                      <p className="reel-product-name">{product.name}</p>
                      <p className="reel-product-price">
                        <strong>{formatINR(product.price)}</strong>
                        {product.originalPrice > product.price && (
                          <span className="reel-product-mrp">
                            {formatINR(product.originalPrice)}
                          </span>
                        )}
                        {discountPct > 0 && (
                          <span className="reel-product-off">
                            {discountPct}% OFF
                          </span>
                        )}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    className="reel-add-btn"
                    onClick={() => {
                      addToCart(product, 1, true);
                      setAddedKey(key);
                      window.setTimeout(() => setAddedKey(""), 1400);
                    }}
                  >
                    {addedKey === key ? "Added ✓" : "Add to Cart"}
                  </button>
                </div>
              ) : (
                <div className="reel-product-bar">
                  <Link to="/products" className="reel-add-btn" style={{ textDecoration: "none" }}>
                    Shop Now
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
