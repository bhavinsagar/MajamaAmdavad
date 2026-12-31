import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

function getYouTubeEmbedUrl(url) {
  if (!url) return "";
  try {
    const u = new URL(url.trim());
    let id = "";
    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.replace(/^\//, "").split("/")[0];
    } else if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        id = u.pathname.split("/shorts/")[1]?.split("/")[0];
      } else if (u.pathname.startsWith("/embed/")) {
        id = u.pathname.split("/embed/")[1]?.split("/")[0];
      } else {
        id = u.searchParams.get("v") || "";
      }
    }
    if (!id) return "";
    return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0`;
  } catch {
    return "";
  }
}

export default function HeroSlider({ products = [], reviews = [] }) {
  const navigate = useNavigate();
  const { startBuyNow } = useCart();
  const settings = useSiteSettings();
  const heroConfig = settings.hero || { enabled: true, slides: {}, selectedSlugs: [] };
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const visibleProducts = useMemo(() => {
    const selected = Array.isArray(heroConfig.selectedSlugs)
      ? heroConfig.selectedSlugs.filter(Boolean)
      : [];

    if (selected.length > 0) {
      return selected
        .map((slug) => products.find((p) => p.slug === slug))
        .filter(Boolean)
        .filter((p) => {
          const slideCfg = heroConfig.slides?.[p.slug];
          return slideCfg ? slideCfg.enabled !== false : true;
        })
        .slice(0, 3);
    }

    // Default: show only first 3 enabled products instead of all products
    return products
      .filter((p) => {
        const slideCfg = heroConfig.slides?.[p.slug];
        return slideCfg ? slideCfg.enabled !== false : true;
      })
      .slice(0, 3);
  }, [products, heroConfig.slides, heroConfig.selectedSlugs]);

  const safeIndex = visibleProducts.length ? index % visibleProducts.length : 0;

  useEffect(() => {
    if (!heroConfig.enabled || paused || visibleProducts.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % visibleProducts.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [heroConfig.enabled, paused, visibleProducts.length]);

  const ratingStats = useMemo(() => {
    if (!reviews.length) {
      return { avg: "5.0", count: 0 };
    }
    const sum = reviews.reduce((total, r) => total + (Number(r.rating) || 5), 0);
    return {
      avg: (sum / reviews.length).toFixed(1),
      count: reviews.length,
    };
  }, [reviews]);

  if (!heroConfig.enabled || !visibleProducts.length) return null;

  const slide = visibleProducts[safeIndex] || visibleProducts[0];
  const slideCopy = heroConfig.slides?.[slide.slug] || {};
  const videoUrl = (slideCopy.videoUrl || "").trim();
  const youtubeEmbed = getYouTubeEmbedUrl(videoUrl);

  const bgType = slideCopy.bgType || "color"; // "color" | "image" | "video"
  const bgColor1 = slideCopy.bgColor1 || "#0e2038";
  const bgColor2 = slideCopy.bgColor2 || "#1d3f6e";
  const bgImage =
    isMobile && slideCopy.mobileBgImage?.trim()
      ? slideCopy.mobileBgImage.trim()
      : (slideCopy.bgImage || "").trim();
  const bgVideoUrl = (slideCopy.bgVideoUrl || "").trim();
  const bgVideoYouTube = getYouTubeEmbedUrl(bgVideoUrl);
  const bgOverlay =
    slideCopy.bgOverlay !== undefined && slideCopy.bgOverlay !== ""
      ? Number(slideCopy.bgOverlay)
      : bgType === "color"
        ? 0
        : 45;
  const textColor = slideCopy.textColor || "#FFFFFF";
  const isLightBg =
    textColor.toLowerCase() === "#142d4e" || textColor.toLowerCase() === "#111111";

  const showRightMedia = slideCopy.showRightMedia !== false;
  const customImage = (slideCopy.customImage || "").trim();
  const mobileImage = (slideCopy.mobileImage || "").trim();
  const rightImageSrc =
    (isMobile && mobileImage) ||
    customImage ||
    slide.heroImage ||
    slide.listingImage ||
    slide.images?.[0];

  const imgScale = Number(slideCopy.imgScale ?? 100) / 100;
  const imgFlipX = slideCopy.imgFlipX ? -1 : 1;
  const imgFlipY = slideCopy.imgFlipY ? -1 : 1;
  const imgRotate = Number(slideCopy.imgRotate ?? 0);
  const imgOffsetX = Number(slideCopy.imgOffsetX ?? 0);
  const imgOffsetY = Number(slideCopy.imgOffsetY ?? 0);
  const imgTransform = `translate(${imgOffsetX}px, ${imgOffsetY}px) rotate(${imgRotate}deg) scale(${imgScale * imgFlipX}, ${imgScale * imgFlipY})`;

  const sectionStyle = {
    color: textColor,
    background:
      bgType === "color"
        ? `linear-gradient(112deg, ${bgColor1} 0%, ${bgColor2} 100%)`
        : bgColor1,
  };

  const copy = {
    eyebrow:
      slideCopy.eyebrow ||
      heroConfig.defaultEyebrow ||
      "CLEAN SKINCARE · CRUELTY-FREE · MADE IN INDIA",
    headlineLine1:
      slideCopy.headlineLine1 !== undefined && slideCopy.headlineLine1 !== ""
        ? slideCopy.headlineLine1
        : slide.name.replace(/^Rebikon\s+/i, ""),
    headlineLine2: slideCopy.headlineLine2 || "",
    sub: slideCopy.sub || slide.shortDescription || slide.benefit,
    primaryLabel: slideCopy.primaryLabel || "Shop now",
  };
  const rawShortName = slide.name
    .replace(/^Rebikon\s+/i, "")
    .replace(/^Hyaluronic Acid\s+/i, "")
    .replace(/^Ultra Soft\s+/i, "")
    .split(/\s*[|\-–]\s*/)[0]
    .trim();
  const shortName =
    rawShortName.length > 22 ? `${rawShortName.slice(0, 20).trim()}…` : rawShortName;

  const slideReviews = reviews.filter((r) => r.product === slide.slug);
  const displayReviewCount = slideReviews.length || ratingStats.count;
  const displayAvg = slideReviews.length
    ? (
        slideReviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) /
        slideReviews.length
      ).toFixed(1)
    : ratingStats.avg;

  function go(next) {
    setIndex((next + visibleProducts.length) % visibleProducts.length);
  }

  function handleBuyNow() {
    startBuyNow(slide, 1);
    navigate("/checkout?mode=buynow");
  }

  return (
    <section
      className="hero-slider"
      style={sectionStyle}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured banner"
    >
      {/* Full-bleed Background Image or Background Video */}
      {bgType === "image" && bgImage && (
        <img
          src={bgImage}
          alt=""
          className="hero-bg-media"
          aria-hidden="true"
        />
      )}
      {bgType === "video" && bgVideoUrl && (
        bgVideoYouTube ? (
          <iframe
            className="hero-bg-media hero-bg-iframe"
            src={`${bgVideoYouTube}&controls=0&modestbranding=1`}
            title="Hero background video"
            allow="autoplay; encrypted-media"
            aria-hidden="true"
          />
        ) : (
          <video
            className="hero-bg-media"
            src={bgVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
          />
        )
      )}

      {bgOverlay > 0 && (
        <div
          className="hero-bg-overlay"
          style={{ background: `rgba(10, 20, 35, ${Math.min(0.85, Math.max(0, bgOverlay / 100))})` }}
          aria-hidden="true"
        />
      )}

      {bgType === "color" && <div className="hero-glow" aria-hidden="true" />}

      <div className="container hero-container">
        <div
          className="hero-grid"
          key={slide.slug}
          style={!showRightMedia ? { gridTemplateColumns: "1fr", maxWidth: 680 } : undefined}
        >
          <div className="hero-copy rise-in" style={{ color: textColor }}>
            <p className="hero-eyebrow" style={{ color: textColor, opacity: 0.8 }}>
              {copy.eyebrow}
            </p>

            <h1 className="hero-title" style={{ color: textColor }}>
              {copy.headlineLine1}
              {copy.headlineLine2 && (
                <>
                  <br />
                  {copy.headlineLine2}
                </>
              )}
            </h1>

            <p className="hero-sub" style={{ color: textColor, opacity: 0.88 }}>
              {copy.sub}
            </p>

            <div className="hero-actions">
              <Link
                to={safeIndex === 0 ? "/products" : `/products/${slide.slug}`}
                className="hero-pill hero-pill-primary"
                style={
                  isLightBg
                    ? { background: "#142D4E", color: "#FFFFFF", borderColor: "#142D4E" }
                    : undefined
                }
              >
                {copy.primaryLabel}
              </Link>
              <button
                type="button"
                className="hero-pill hero-pill-outline"
                onClick={handleBuyNow}
                style={{
                  color: textColor,
                  borderColor: isLightBg ? "rgba(20,45,78,0.45)" : "rgba(255,255,255,0.45)",
                }}
              >
                Buy now · {formatINR(slide.price)}
              </button>
            </div>

            <div className="hero-trust-row" style={{ color: textColor, opacity: 0.9 }}>
              {heroConfig.showRating !== false &&
                (heroConfig.ratingText?.trim() ? (
                  <span className="hero-rating">
                    <span className="hero-star" style={{ color: textColor }} aria-hidden="true">
                      ★
                    </span>
                    <span>{heroConfig.ratingText.trim()}</span>
                  </span>
                ) : (
                  displayReviewCount > 0 && (
                    <span className="hero-rating">
                      <span className="hero-star" style={{ color: textColor }} aria-hidden="true">
                        ★
                      </span>
                      <strong style={{ color: textColor }}>{displayAvg}</strong>
                      <span>
                        {shortName}, {displayReviewCount} reviews
                      </span>
                    </span>
                  )
                ))}
              {heroConfig.showHappyCustomers !== false && heroConfig.happyCustomersText?.trim() && (
                <span className="hero-customers">
                  {heroConfig.happyCustomersText}
                </span>
              )}
            </div>
          </div>

          {showRightMedia && (
            <div className="hero-image-box rise-in">
              {bgType === "color" && <div className="hero-product-halo" aria-hidden="true" />}
              {videoUrl ? (
                youtubeEmbed ? (
                  <iframe
                    className="hero-video"
                    src={youtubeEmbed}
                    title={slide.name}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    className="hero-video"
                    src={videoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                  />
                )
              ) : (
                rightImageSrc && (
                  <img
                    src={rightImageSrc}
                    alt={slide.name}
                    style={{
                      background: "transparent",
                      borderRadius: customImage ? 0 : undefined,
                      transform: imgTransform,
                      transformOrigin: "center center",
                      transition: "transform 0.25s ease",
                    }}
                  />
                )
              )}
            </div>
          )}
        </div>
      </div>

      {visibleProducts.length > 1 && (
        <>
          <button
            type="button"
            className="hero-arrow prev"
            onClick={() => go(safeIndex - 1)}
            aria-label="Previous slide"
          >
            ‹
          </button>
          <button
            type="button"
            className="hero-arrow next"
            onClick={() => go(safeIndex + 1)}
            aria-label="Next slide"
          >
            ›
          </button>
          {heroConfig.showDots !== false && (
            <div className="hero-dots" role="tablist" aria-label="Slide indicators">
              {visibleProducts.map((item, i) => (
                <button
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={i === safeIndex}
                  aria-label={`Slide ${i + 1}: ${item.name}`}
                  className={`hero-dot${i === safeIndex ? " active" : ""}`}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
