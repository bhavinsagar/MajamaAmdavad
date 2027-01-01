import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../data/siteConfig.js";
import { getYouTubeEmbedUrl } from "../utils/videoHelpers.js";

/**
 * Displays up to 5 vertical video reel cards:
 * - Desktop: 5-column grid with product bar & Add to Cart
 * - Mobile: Infinite circular snap carousel with blurred side cards & floating product thumbnail
 * - Click any video: Opens Fullscreen Reel Viewer with Mute/Play, swipe/next, & Add to Cart
 */
export default function NewArrivalVideoReels({ reels = [], products = [] }) {
  const { addToCart } = useCart();
  const [addedKey, setAddedKey] = useState("");
  const [activeReelIdx, setActiveReelIdx] = useState(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 640px)").matches : false,
  );
  const [centerIdx, setCenterIdx] = useState(0);
  const modalVideoRef = useRef(null);
  const gridRef = useRef(null);
  const touchStartX = useRef(null);
  const scrollIdleTimer = useRef(null);

  const activeReels = (Array.isArray(reels) ? reels : [])
    .filter((r) => r && typeof r.videoUrl === "string" && r.videoUrl.trim())
    .slice(0, 5);

  const useInfiniteMobile = isMobile && activeReels.length >= 2;
  const displayReels = useInfiniteMobile
    ? [...activeReels, ...activeReels, ...activeReels]
    : activeReels;

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (activeReelIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setActiveReelIdx(null);
      if (e.key === "ArrowRight") {
        setActiveReelIdx((i) => (i === null ? null : (i + 1) % activeReels.length));
      }
      if (e.key === "ArrowLeft") {
        setActiveReelIdx((i) =>
          i === null ? null : (i - 1 + activeReels.length) % activeReels.length,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeReelIdx, activeReels.length]);

  useEffect(() => {
    setPaused(false);
  }, [activeReelIdx]);

  useEffect(() => {
    if (activeReelIdx === null) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeReelIdx]);

  // Center the initial card in the middle set on mobile for seamless infinite left/right swipe
  useEffect(() => {
    const el = gridRef.current;
    if (!el || !useInfiniteMobile) {
      setCenterIdx(0);
      return;
    }
    const timer = window.setTimeout(() => {
      const startSlot = activeReels.length + (activeReels.length >= 3 ? 1 : 0);
      const card = el.children?.[startSlot];
      if (card) {
        const left = card.offsetLeft - (el.clientWidth - card.clientWidth) / 2;
        el.scrollTo({ left: Math.max(0, left), behavior: "auto" });
        setCenterIdx(startSlot);
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [useInfiniteMobile, activeReels.length]);

  if (activeReels.length === 0) return null;

  function handleGridScroll() {
    const el = gridRef.current;
    if (!el) return;
    const containerCenter = el.scrollLeft + el.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    Array.from(el.children || []).forEach((child, idx) => {
      const childCenter = child.offsetLeft + child.clientWidth / 2;
      const dist = Math.abs(containerCenter - childCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    setCenterIdx(bestIdx);

    if (useInfiniteMobile) {
      if (scrollIdleTimer.current) window.clearTimeout(scrollIdleTimer.current);
      scrollIdleTimer.current = window.setTimeout(() => {
        const count = activeReels.length;
        if (bestIdx < count || bestIdx >= count * 2) {
          const normalizedIdx = count + (bestIdx % count);
          const targetCard = el.children?.[normalizedIdx];
          if (targetCard) {
            const left =
              targetCard.offsetLeft - (el.clientWidth - targetCard.clientWidth) / 2;
            el.scrollTo({ left: Math.max(0, left), behavior: "auto" });
            setCenterIdx(normalizedIdx);
          }
        }
      }, 140);
    }
  }

  function resolveProduct(reel) {
    return (
      (reel?.productSlug && products.find((p) => p.slug === reel.productSlug)) ||
      null
    );
  }

  function triggerAdd(product, key) {
    if (!product) return;
    addToCart(product, 1, true);
    setAddedKey(key);
    window.setTimeout(() => setAddedKey(""), 1400);
  }

  function toggleModalPlay() {
    const v = modalVideoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  }

  const currentReel =
    activeReelIdx !== null ? activeReels[activeReelIdx] || null : null;
  const currentProduct = currentReel ? resolveProduct(currentReel) : null;
  const currentYt = currentReel
    ? getYouTubeEmbedUrl(currentReel.videoUrl.trim(), {
        autoplay: true,
        mute: false,
        loop: true,
        controls: true,
      })
    : "";

  return (
    <div className="new-arrival-reels-wrap">
      <div
        ref={gridRef}
        className="new-arrival-reels-grid"
        onScroll={handleGridScroll}
      >
        {displayReels.map((reel, idx) => {
          const realIdx = useInfiniteMobile ? idx % activeReels.length : idx;
          const url = reel.videoUrl.trim();
          const ytEmbed = getYouTubeEmbedUrl(url, {
            autoplay: true,
            mute: true,
            loop: true,
            controls: false,
          });
          const product = resolveProduct(reel);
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
          const key = `${idx}-${realIdx}-${url.slice(0, 18)}`;

          return (
            <div
              key={key}
              className={`reel-card${idx === centerIdx ? " is-center" : " is-side"}`}
            >
              <div
                className="reel-media-wrap"
                role="button"
                tabIndex={0}
                onClick={() => setActiveReelIdx(realIdx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setActiveReelIdx(realIdx);
                }}
                style={{ cursor: "pointer" }}
              >
                {ytEmbed ? (
                  <>
                    <iframe
                      className="reel-video"
                      src={ytEmbed}
                      title={product?.name || `Video Reel ${realIdx + 1}`}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      style={{ pointerEvents: "none" }}
                    />
                    <span className="reel-tap-play" aria-hidden="true">
                      ▶
                    </span>
                  </>
                ) : (
                  <video
                    className="reel-video"
                    src={url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    onLoadedData={(e) => {
                      e.currentTarget.play().catch(() => {});
                    }}
                  />
                )}
                {reel.badge?.trim() && (
                  <span className="reel-badge">👁 {reel.badge.trim()}</span>
                )}
              </div>

              {/* Mobile Floating Center Product Thumbnail */}
              {product && (
                <button
                  type="button"
                  className="reel-mobile-float-thumb"
                  onClick={() => setActiveReelIdx(realIdx)}
                  aria-label={`Open ${product.name} reel`}
                >
                  <img src={img} alt={product.name} />
                </button>
              )}

              {/* Desktop Product Bar */}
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
                    onClick={() => triggerAdd(product, key)}
                  >
                    {addedKey === key ? "Added ✓" : "Add to Cart"}
                  </button>
                </div>
              ) : (
                <div className="reel-product-bar">
                  <Link
                    to="/products"
                    className="reel-add-btn"
                    style={{ textDecoration: "none" }}
                  >
                    Shop Now
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Fullscreen Reel Modal (Opens on Click) */}
      {currentReel && (
        <div
          className="reel-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Product Video Reel"
        >
          <div
            className="reel-modal-frame"
            onTouchStart={(e) => {
              touchStartX.current = e.changedTouches?.[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || activeReels.length <= 1) return;
              const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(diff) < 40) return;
              if (diff < 0) {
                setActiveReelIdx((activeReelIdx + 1) % activeReels.length);
              } else {
                setActiveReelIdx(
                  (activeReelIdx - 1 + activeReels.length) % activeReels.length,
                );
              }
            }}
          >
            <button
              type="button"
              className="reel-modal-close"
              onClick={() => setActiveReelIdx(null)}
              aria-label="Close video"
            >
              ✕
            </button>

            {activeReels.length > 1 && (
              <>
                <button
                  type="button"
                  className="reel-modal-nav prev"
                  onClick={() =>
                    setActiveReelIdx(
                      (activeReelIdx - 1 + activeReels.length) % activeReels.length,
                    )
                  }
                  aria-label="Previous reel"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="reel-modal-nav next"
                  onClick={() =>
                    setActiveReelIdx((activeReelIdx + 1) % activeReels.length)
                  }
                  aria-label="Next reel"
                >
                  ›
                </button>
              </>
            )}

            <div className="reel-modal-video-box" onClick={toggleModalPlay}>
              {currentYt ? (
                <iframe
                  src={currentYt}
                  title={currentProduct?.name || "Reel Video"}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  style={{ width: "100%", height: "100%", border: "none" }}
                />
              ) : (
                <>
                  <video
                    ref={modalVideoRef}
                    src={currentReel.videoUrl.trim()}
                    autoPlay
                    muted={muted}
                    loop
                    playsInline
                    onLoadedData={(e) => {
                      e.currentTarget.play().catch(() => {});
                    }}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  {paused && (
                    <span className="reel-modal-play-indicator" aria-hidden="true">
                      ▶
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="reel-modal-bottom">
              {!currentYt && (
                <div className="reel-modal-controls-row">
                  <button
                    type="button"
                    className="reel-modal-mute-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMuted((m) => !m);
                    }}
                  >
                    {muted ? "🔇 Mute" : "🔊 Sound"}
                  </button>
                </div>
              )}

              {currentProduct && (
                <div className="reel-modal-product-card">
                  <Link
                    to={`/products/${currentProduct.slug}`}
                    className="reel-modal-product-link"
                    onClick={() => setActiveReelIdx(null)}
                  >
                    <img
                      src={
                        currentProduct.listingImage ||
                        currentProduct.images?.[0] ||
                        "/logo.png"
                      }
                      alt={currentProduct.name}
                    />
                    <div className="reel-modal-product-info">
                      <strong>{currentProduct.name}</strong>
                      <span>
                        <b>{formatINR(currentProduct.price)}</b>
                        {currentProduct.originalPrice > currentProduct.price && (
                          <s>{formatINR(currentProduct.originalPrice)}</s>
                        )}
                        {currentProduct.originalPrice > currentProduct.price && (
                          <em>
                            {Math.round(
                              ((currentProduct.originalPrice - currentProduct.price) /
                                currentProduct.originalPrice) *
                                100,
                            )}
                            % OFF
                          </em>
                        )}
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    className="reel-modal-add-btn"
                    onClick={() =>
                      triggerAdd(currentProduct, `modal-${activeReelIdx}`)
                    }
                  >
                    {addedKey === `modal-${activeReelIdx}`
                      ? "Added ✓"
                      : "Add to Cart"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
