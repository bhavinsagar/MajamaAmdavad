export function HeroSkeleton() {
  return (
    <section
      className="hero-slider"
      style={{
        minHeight: 460,
        background: "linear-gradient(112deg, #0e2038 0%, #142D4E 60%, #1d3f6e 100%)",
        padding: "calc(var(--top-offset) + 44px) 0 56px",
      }}
      aria-hidden="true"
    >
      <div className="container hero-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="skeleton-line" style={{ width: "42%", height: 14, opacity: 0.25 }} />
          <div className="skeleton-line" style={{ width: "85%", height: 42, opacity: 0.25 }} />
          <div className="skeleton-line" style={{ width: "70%", height: 18, opacity: 0.2 }} />
          <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
            <div className="skeleton-line" style={{ width: 130, height: 44, borderRadius: 999, opacity: 0.25 }} />
            <div className="skeleton-line" style={{ width: 150, height: 44, borderRadius: 999, opacity: 0.2 }} />
          </div>
        </div>
        <div className="skeleton-box" style={{ aspectRatio: "1 / 1", maxWidth: 420, width: "100%", margin: "0 auto", borderRadius: 16, opacity: 0.18 }} />
      </div>
    </section>
  );
}

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="products-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="product-card skeleton-card">
          <div className="skeleton-shimmer skeleton-card-img" />
          <div className="skeleton-card-body">
            <div className="skeleton-shimmer skeleton-line" style={{ width: "86%", height: 15 }} />
            <div className="skeleton-shimmer skeleton-line" style={{ width: "62%", height: 15 }} />
            <div className="skeleton-shimmer skeleton-line" style={{ width: "44%", height: 18, marginTop: 6 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SpotlightSkeleton() {
  return (
    <div className="skeleton-spotlight" aria-busy="true" aria-label="Loading featured product">
      <div className="skeleton-shimmer skeleton-spotlight-media" />
      <div className="skeleton-spotlight-body">
        <div className="skeleton-shimmer skeleton-line" style={{ width: "35%", height: 14 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "80%", height: 24 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "45%", height: 22 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "100%", height: 44, borderRadius: 10, marginTop: 8 }} />
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="pdp-grid" aria-busy="true" aria-label="Loading product details">
      <div className="skeleton-pdp-gallery">
        <div className="skeleton-shimmer skeleton-pdp-main" />
        <div className="skeleton-pdp-thumbs">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer skeleton-pdp-thumb" />
          ))}
        </div>
      </div>
      <div className="skeleton-pdp-info">
        <div className="skeleton-shimmer skeleton-line" style={{ width: "32%", height: 13 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "88%", height: 28 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "55%", height: 15 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "48%", height: 32, marginTop: 8 }} />
        <div className="skeleton-pdp-btn-row">
          <div className="skeleton-shimmer skeleton-line" style={{ height: 46, borderRadius: 10 }} />
          <div className="skeleton-shimmer skeleton-line" style={{ height: 46, borderRadius: 10 }} />
        </div>
        <div className="skeleton-shimmer skeleton-line" style={{ width: "100%", height: 14, marginTop: 12 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "92%", height: 14 }} />
        <div className="skeleton-shimmer skeleton-line" style={{ width: "78%", height: 14 }} />
      </div>
    </div>
  );
}

export function OrderSkeleton() {
  return (
    <div className="panel" style={{ display: "grid", gap: 14 }} aria-busy="true" aria-label="Loading order details">
      <div className="skeleton-shimmer skeleton-line" style={{ width: "42%", height: 22 }} />
      <div className="skeleton-shimmer skeleton-line" style={{ width: "68%", height: 15 }} />
      <div className="skeleton-shimmer skeleton-line" style={{ width: "100%", height: 74, borderRadius: 10 }} />
      <div className="skeleton-shimmer skeleton-line" style={{ width: "55%", height: 15 }} />
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div style={{ display: "grid", gap: 18 }} aria-busy="true" aria-label="Loading admin dashboard">
      <div className="admin-kpi-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="admin-kpi-card" style={{ background: "#FFFFFF", border: "1px solid #e2e8f0" }}>
            <div className="skeleton-shimmer skeleton-line" style={{ width: "55%", height: 12 }} />
            <div className="skeleton-shimmer skeleton-line" style={{ width: "38%", height: 28, margin: "6px 0" }} />
            <div className="skeleton-shimmer skeleton-line" style={{ width: "70%", height: 11 }} />
          </div>
        ))}
      </div>
      <div className="admin-panel-card" style={{ display: "grid", gap: 12 }}>
        <div className="skeleton-shimmer skeleton-line" style={{ width: "45%", height: 18 }} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-shimmer skeleton-line" style={{ width: "100%", height: 78, borderRadius: 12 }} />
        ))}
      </div>
    </div>
  );
}
