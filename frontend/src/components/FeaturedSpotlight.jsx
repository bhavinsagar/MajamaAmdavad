import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR, getDiscountPercent } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { getProductVideoUrl, getYouTubeEmbedUrl } from "../utils/videoHelpers.js";
import { BagIcon } from "./Icons.jsx";

export function WaveSectionHeading({ title }) {
  if (!title?.trim()) return null;
  return (
    <div className="wave-heading-wrap">
      <h2 className="wave-heading">{title}</h2>
    </div>
  );
}

function SpotlightItem({ product, buttonText, compact = false }) {
  const navigate = useNavigate();
  const { startBuyNow } = useCart();
  const settings = useSiteSettings();
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const [failedCover, setFailedCover] = useState("");
  const [failedVideo, setFailedVideo] = useState("");

  if (!product) return null;

  const cover = product.listingImage || product.images?.[0] || product.heroImage;
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const showImg = Boolean(cover) && failedCover !== cover;
  const videoUrl = getProductVideoUrl(product, settings);
  const ytEmbed = videoUrl ? getYouTubeEmbedUrl(videoUrl, { autoplay: true, mute: true, loop: true, controls: false }) : "";
  const showVideo = Boolean(videoUrl) && failedVideo !== videoUrl;

  function handleOrderNow() {
    startBuyNow(product, qty);
    navigate("/checkout?mode=buynow");
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/products/${product.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore canceled share
    }
  }

  return (
    <div className={compact ? "spotlight-card-vertical" : "spotlight-grid"}>
      <Link
        to={`/products/${product.slug}`}
        className="spotlight-media"
        aria-label={product.name}
        style={{ position: "relative", overflow: "hidden" }}
      >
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
            alt={product.name}
            onError={() => setFailedCover(cover)}
          />
        ) : (
          <div className="spotlight-no-img">No Image</div>
        )}
      </Link>

      <div className="spotlight-info">
        <h3 className="spotlight-title">
          <Link to={`/products/${product.slug}`}>{product.name}</Link>
        </h3>

        <div className="spotlight-price-row">
          {product.originalPrice > product.price && (
            <span className="spotlight-mrp">
              Rs. {Number(product.originalPrice).toLocaleString("en-IN")}.00
            </span>
          )}
          <span className="spotlight-price">
            Rs. {Number(product.price || 0).toLocaleString("en-IN")}.00
          </span>
          {discount > 0 && <span className="spotlight-sale-pill">Sale</span>}
        </div>

        {product.benefit && (
          <p className="spotlight-benefit">{product.benefit}</p>
        )}

        <div className="spotlight-actions-bottom">
          <div className="spotlight-qty-block">
            <label className="spotlight-qty-label">Quantity</label>
            <div className="spotlight-qty-box">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span>{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
              >
                +
              </button>
            </div>
          </div>

          <button
            type="button"
            className="spotlight-cod-btn"
            onClick={handleOrderNow}
          >
            <BagIcon size={18} />
            <span>{buttonText || "Order Now - Cash on Delivery"}</span>
          </button>

          <div className="spotlight-meta-row">
            <button
              type="button"
              className="spotlight-share-btn"
              onClick={handleShare}
            >
              {copied ? "✓ Link copied" : "↑ Share"}
            </button>
            <Link
              to={`/products/${product.slug}`}
              className="spotlight-details-link"
            >
              View full details →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FeaturedSpotlight({
  title,
  product,
  products,
  buttonText = "Order Now - Cash on Delivery",
}) {
  const list = Array.isArray(products) && products.length > 0
    ? products.filter(Boolean).slice(0, 3)
    : product
      ? [product]
      : [];

  if (list.length === 0) return null;

  const isMulti = list.length > 1;

  return (
    <section className="spotlight-section">
      <WaveSectionHeading title={title} />

      <div className="container">
        {isMulti ? (
          <div
            className={`spotlight-multi-grid cols-${list.length}`}
          >
            {list.map((item, idx) => (
              <SpotlightItem
                key={`${item.slug}-${idx}`}
                product={item}
                buttonText={buttonText}
                compact
              />
            ))}
          </div>
        ) : (
          <SpotlightItem product={list[0]} buttonText={buttonText} />
        )}
      </div>
    </section>
  );
}
