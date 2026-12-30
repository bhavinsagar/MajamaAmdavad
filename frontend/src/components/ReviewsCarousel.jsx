import { useEffect, useState } from "react";

function getPerPage(width) {
  if (width >= 1024) return 4;
  if (width >= 768) return 2;
  return 1;
}

function ReviewCard({ review, onOpenPhoto }) {
  const photos = Array.isArray(review.photos)
    ? review.photos.filter(Boolean)
    : review.photo
      ? [review.photo]
      : [];
  const avatar = review.customerPhoto || review.avatar || "";
  const rating = Math.max(1, Math.min(5, Number(review.rating) || 5));

  return (
    <blockquote
      className="review-card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 10,
        padding: photos.length > 0 ? 0 : undefined,
        overflow: "hidden",
      }}
    >
      {photos.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <button
            type="button"
            onClick={() => onOpenPhoto?.(photos[0])}
            aria-label="View customer review photo"
            style={{
              width: "100%",
              height: 190,
              padding: 0,
              border: "none",
              borderBottom: "1px solid var(--line)",
              background: "#f8fafc",
              cursor: "pointer",
              display: "block",
              overflow: "hidden",
            }}
          >
            <img
              src={photos[0]}
              alt={`Review by ${review.name}`}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </button>
          {photos.length > 1 && (
            <div style={{ display: "flex", gap: 6, padding: "0 16px" }}>
              {photos.slice(1, 3).map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onOpenPhoto?.(src)}
                  aria-label="View more review photo"
                  style={{
                    width: 48,
                    height: 48,
                    padding: 0,
                    borderRadius: 8,
                    overflow: "hidden",
                    border: "1px solid var(--line)",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  <img
                    src={src}
                    alt={`Review by ${review.name}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          flex: 1,
          padding: photos.length > 0 ? "12px 18px 18px" : 0,
        }}
      >
        <p className="review-stars" aria-label={`${rating} out of 5 stars`} style={{ margin: 0 }}>
          {"★".repeat(rating)}
          <span className="dim">{"★".repeat(5 - rating)}</span>
        </p>
        <p className="review-quote" style={{ margin: 0, flex: 1 }}>“{review.quote}”</p>
        <footer
          className="review-author"
          style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 2 }}
        >
          {avatar ? (
            <img
              src={avatar}
              alt={review.name}
              onClick={() => onOpenPhoto?.(avatar)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                objectFit: "cover",
                border: "1.5px solid #142D4E",
                flexShrink: 0,
                cursor: "pointer",
              }}
            />
          ) : (
            <span
              aria-hidden="true"
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: "#142D4E",
                color: "#FFFFFF",
                fontSize: 12,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {String(review.name || "C").trim().charAt(0).toUpperCase()}
            </span>
          )}
          <span>
            {review.name}
            {review.city ? ` · ${review.city}` : ""}
          </span>
        </footer>
      </div>
    </blockquote>
  );
}

function PhotoLightbox({ src, onClose }) {
  if (!src) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.82)",
        zIndex: 120,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 18,
      }}
    >
      <img
        src={src}
        alt="Customer review"
        style={{ maxWidth: "92vw", maxHeight: "86vh", borderRadius: 12, boxShadow: "0 16px 48px rgba(0,0,0,0.45)" }}
      />
    </div>
  );
}

export default function ReviewsCarousel({ items = [], mode = "home" }) {
  const [lightboxSrc, setLightboxSrc] = useState("");

  if (!items.length) {
    return (
      <p className="form-note" style={{ marginTop: 20 }}>
        Reviews for this product will appear here soon.
      </p>
    );
  }

  if (mode === "product") {
    const loop = items.length > 1 ? [...items, ...items] : items;
    return (
      <>
        <div className="marquee-wrapper" style={{ marginTop: 32 }}>
          <div className="marquee-track">
            {loop.map((review, i) => (
              <ReviewCard
                key={`${review.name}-${i}`}
                review={review}
                onOpenPhoto={setLightboxSrc}
              />
            ))}
          </div>
        </div>
        <PhotoLightbox src={lightboxSrc} onClose={() => setLightboxSrc("")} />
      </>
    );
  }

  return (
    <>
      <HomeReviews items={items} onOpenPhoto={setLightboxSrc} />
      <PhotoLightbox src={lightboxSrc} onClose={() => setLightboxSrc("")} />
    </>
  );
}

function HomeReviews({ items, onOpenPhoto }) {
  const [perPage, setPerPage] = useState(4);
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);

  const pageCount = Math.max(1, Math.ceil(items.length / perPage));

  useEffect(() => {
    function sync() {
      const next = getPerPage(window.innerWidth);
      setPerPage(next);
      setPage((p) => Math.min(p, Math.max(0, Math.ceil(items.length / next) - 1)));
    }
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [items.length]);

  useEffect(() => {
    if (paused || pageCount <= 1) return undefined;
    const timer = window.setInterval(() => {
      setPage((current) => (current + 1) % pageCount);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, pageCount]);

  const start = page * perPage;
  const visible = items.slice(start, start + perPage);

  return (
    <div
      style={{ marginTop: 32 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="reviews-grid rise-in" key={`${page}-${perPage}`}>
        {visible.map((review, i) => (
          <ReviewCard
            key={`${review.name}-${i}`}
            review={review}
            onOpenPhoto={onOpenPhoto}
          />
        ))}
      </div>

      {pageCount > 1 && (
        <div className="review-dots" role="tablist" aria-label="Review pages">
          {Array.from({ length: pageCount }).map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === page}
              aria-label={`Reviews page ${i + 1}`}
              className={`review-dot${i === page ? " active" : ""}`}
              onClick={() => setPage(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

