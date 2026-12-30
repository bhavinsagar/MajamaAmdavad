import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR, getDiscountPercent } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { getProductVideoUrl, getYouTubeEmbedUrl } from "../utils/videoHelpers.js";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart, startBuyNow } = useCart();
  const settings = useSiteSettings();
  const [failedCover, setFailedCover] = useState("");
  const [failedVideo, setFailedVideo] = useState("");

  const discount = getDiscountPercent(product.price, product.originalPrice);
  const cover = product.listingImage || product.images?.[0];
  const title = product.name.replace(/^Rebikon\s+/i, "");
  const showImg = Boolean(cover) && failedCover !== cover;
  const videoUrl = getProductVideoUrl(product, settings);
  const ytEmbed = videoUrl ? getYouTubeEmbedUrl(videoUrl, { autoplay: true, mute: true, loop: true, controls: false }) : "";
  const showVideo = Boolean(videoUrl) && failedVideo !== videoUrl;

  function handleBuyNow() {
    startBuyNow(product, 1);
    navigate("/checkout?mode=buynow");
  }

  return (
    <article className="product-card">
      <Link to={`/products/${product.slug}`} className="product-card-media" style={{ position: "relative", overflow: "hidden" }}>
        {showVideo ? (
          ytEmbed ? (
            <iframe
              src={ytEmbed}
              title={`${product.name} video`}
              allow="autoplay; encrypted-media; picture-in-picture"
              style={{
                width: "100%",
                height: "100%",
                border: "none",
                display: "block",
                pointerEvents: "none",
              }}
            />
          ) : (
            <video
              src={videoUrl}
              poster={showImg ? cover : undefined}
              autoPlay
              muted
              loop
              playsInline
              onError={() => setFailedVideo(videoUrl)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          )
        ) : showImg ? (
          <img
            src={cover}
            alt={`${product.name} ${product.volume || ""}`.trim()}
            onError={() => setFailedCover(cover)}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "rgba(255,255,255,0.55)",
              fontSize: 13,
              padding: 16,
              textAlign: "center",
            }}
          >
            No Image
          </div>
        )}
        {discount > 0 && <span className="discount-tag">{discount}% Off</span>}
        {showVideo && (
          <span
            style={{
              position: "absolute",
              bottom: 10,
              left: 10,
              background: "rgba(20, 45, 78, 0.88)",
              color: "#FFFFFF",
              fontSize: 11,
              fontWeight: 700,
              padding: "3px 9px",
              borderRadius: 999,
              letterSpacing: "0.04em",
            }}
          >
            ▶ Video
          </span>
        )}
      </Link>

      <div className="product-card-body">
        {product.volume && <p className="product-volume">{product.volume}</p>}
        <h3 className="product-card-title">
          <Link to={`/products/${product.slug}`}>{title}</Link>
        </h3>

        <div className="product-card-price">
          <div>
            <span className="price-now">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="price-mrp">{formatINR(product.originalPrice)}</span>
            )}
          </div>
          <Link to={`/products/${product.slug}`} className="text-link">
            View →
          </Link>
        </div>

        <div className="card-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => addToCart(product, 1, true)}
          >
            Add to Cart
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleBuyNow}
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}

