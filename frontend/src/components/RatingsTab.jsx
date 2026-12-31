import { useEffect, useState } from "react";
import { api } from "../api.js";
import { saveSiteSettings, useSiteSettings } from "../hooks/useSiteSettings.js";
import { brandConfirm } from "../utils/brandDialog.js";

function compressReviewPhoto(file, maxSize = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w >= h) {
            h = Math.round((h * maxSize) / w);
            w = maxSize;
          } else {
            w = Math.round((w * maxSize) / h);
            h = maxSize;
          }
        }
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function RatingsTab({ products = [], onNotice, onError }) {
  const settings = useSiteSettings();
  const [baseReviews, setBaseReviews] = useState([]);
  const [selectedReviewIdxs, setSelectedReviewIdxs] = useState([]);

  useEffect(() => {
    api
      .getReviews()
      .then((res) => setBaseReviews(res.reviews || []))
      .catch(() => {});
  }, []);

  const isOn = settings.ratingSystemEnabled === true;
  const rp = settings.reviewPage || {};
  const rs = settings.reviewsSection || {
    enabled: true,
    eyebrow: "Reviews",
    title: "Loved by Our Customers",
  };
  const submitted = Array.isArray(settings.submittedReviews)
    ? settings.submittedReviews
    : [];
  const pendingCount = submitted.filter((r) => !r.approved).length;
  const approvedCount = submitted.filter((r) => r.approved).length;

  const activeReviews = Array.isArray(settings.customReviews)
    ? settings.customReviews
    : baseReviews;

  function persist(patch, msg) {
    try {
      saveSiteSettings({ ...settings, ...patch });
      if (msg) onNotice?.(msg);
    } catch (err) {
      onError?.(err.message);
    }
  }

  function updateReviewPage(patch) {
    persist({ reviewPage: { ...rp, ...patch } });
  }

  function updateReviewsSection(patch) {
    persist({ reviewsSection: { ...rs, ...patch } });
  }

  function updateSubmitted(id, patch) {
    const next = submitted.map((r) => (r.id === id ? { ...r, ...patch } : r));
    persist({ submittedReviews: next });
  }

  async function removeSubmitted(id) {
    if (!(await brandConfirm("Delete this customer review?", { title: "Delete Review", confirmText: "Delete" }))) return;
    persist(
      { submittedReviews: submitted.filter((r) => r.id !== id) },
      "Deleted customer review.",
    );
  }

  function ensureReviewsEditable() {
    if (Array.isArray(settings.customReviews)) return settings.customReviews;
    return baseReviews.map((r) => ({
      name: r.name || "",
      city: r.city || "",
      rating: Number(r.rating) || 5,
      quote: r.quote || "",
      productSlug: r.productSlug || "",
      customerPhoto: r.customerPhoto || "",
      photos: Array.isArray(r.photos) ? r.photos : [],
      visible: r.visible !== false,
    }));
  }

  function updateReview(idx, patch) {
    const list = ensureReviewsEditable().map((r, i) =>
      i === idx ? { ...r, ...patch } : r,
    );
    persist({ customReviews: list });
  }

  function addReview() {
    const list = [
      {
        name: "Happy Customer",
        city: "Ahmedabad",
        rating: 5,
        quote: "Great quality product and fast delivery!",
        productSlug: "",
        customerPhoto: "",
        photos: [],
        visible: true,
      },
      ...ensureReviewsEditable(),
    ];
    persist({ customReviews: list }, "Added new review card.");
  }

  async function removeReview(idx) {
    if (!(await brandConfirm("Delete this review card?", { title: "Delete Review Card", confirmText: "Delete" }))) return;
    const list = ensureReviewsEditable().filter((_, i) => i !== idx);
    setSelectedReviewIdxs([]);
    persist({ customReviews: list }, "Deleted review card.");
  }

  function toggleReviewSelect(idx) {
    setSelectedReviewIdxs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
  }

  function toggleSelectAllReviews() {
    if (selectedReviewIdxs.length === activeReviews.length && activeReviews.length > 0) {
      setSelectedReviewIdxs([]);
    } else {
      setSelectedReviewIdxs(activeReviews.map((_, i) => i));
    }
  }

  function bulkSetReviewVisibility(visible) {
    if (selectedReviewIdxs.length === 0) return;
    const sel = new Set(selectedReviewIdxs);
    const list = ensureReviewsEditable().map((r, i) =>
      sel.has(i) ? { ...r, visible } : r,
    );
    persist(
      { customReviews: list },
      `${visible ? "Turned ON" : "Turned OFF"} ${sel.size} selected review(s).`,
    );
  }

  async function bulkDeleteReviews() {
    if (selectedReviewIdxs.length === 0) return;
    const ok = await brandConfirm(
      `Delete ${selectedReviewIdxs.length} selected review card(s)?`,
      { title: "Bulk Delete Reviews", confirmText: `Delete (${selectedReviewIdxs.length})` },
    );
    if (!ok) return;
    const sel = new Set(selectedReviewIdxs);
    const list = ensureReviewsEditable().filter((_, i) => !sel.has(i));
    setSelectedReviewIdxs([]);
    persist({ customReviews: list }, `Deleted ${sel.size} selected review(s).`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* 1. Master ON / OFF Switch Card */}
      <div
        className="panel"
        style={{
          borderTop: isOn ? "4px solid #142D4E" : "4px solid #800020",
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div>
            <h2 className="panel-title" style={{ marginBottom: 4 }}>
              ⭐ Customer Rating System
            </h2>
            <p className="form-note" style={{ margin: 0, fontSize: 13.5 }}>
              {isOn
                ? "ON — Customers can rate delivered orders via Track Orders, WhatsApp link & review.html."
                : "OFF — Rating buttons, WhatsApp rating links & review.html are currently hidden."}
            </p>
          </div>

          <button
            type="button"
            className="btn"
            style={{
              minWidth: 185,
              padding: "12px 20px",
              fontSize: 14,
              fontWeight: 800,
              borderRadius: 999,
              background: isOn ? "#142D4E" : "#800020",
              borderColor: isOn ? "#142D4E" : "#800020",
              color: "#FFFFFF",
            }}
            onClick={() =>
              persist(
                { ratingSystemEnabled: !isOn },
                !isOn
                  ? "Customer Rating System is now ON!"
                  : "Customer Rating System is now OFF (hidden everywhere).",
              )
            }
          >
            {isOn ? "● ON (Click to Turn OFF)" : "○ OFF (Click to Turn ON)"}
          </button>
        </div>

        {/* Sub-toggles */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 10,
            paddingTop: 12,
            borderTop: "1px solid var(--line)",
            opacity: isOn ? 1 : 0.55,
          }}
        >
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid var(--line)",
              background: "#f6f8fb",
              fontSize: 13,
              fontWeight: 600,
              color: "#142D4E",
              cursor: isOn ? "pointer" : "not-allowed",
            }}
          >
            <input
              type="checkbox"
              disabled={!isOn}
              checked={rp.showOnTracking !== false}
              onChange={(e) =>
                updateReviewPage({ showOnTracking: e.target.checked })
              }
            />
            Show “⭐ Rate” on Track Orders
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid var(--line)",
              background: "#f6f8fb",
              fontSize: 13,
              fontWeight: 600,
              color: "#142D4E",
              cursor: isOn ? "pointer" : "not-allowed",
            }}
          >
            <input
              type="checkbox"
              disabled={!isOn}
              checked={rp.showInDelivery !== false}
              onChange={(e) =>
                updateReviewPage({ showInDelivery: e.target.checked })
              }
            />
            Show WhatsApp Link in Delivery App
          </label>

          <a
            href="/review.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
            style={{ justifyContent: "center" }}
          >
            Open Rating Page ↗
          </a>
        </div>
      </div>

      {/* 2. Customer Order Ratings Moderation Queue */}
      <div className="panel">
        <div style={{ marginBottom: 14 }}>
          <h3 className="panel-title" style={{ marginBottom: 4 }}>
            Customer Order Ratings ({approvedCount} Shown · {pendingCount} Pending)
          </h3>
          <p className="form-note" style={{ margin: 0 }}>
            Only reviews you click <strong>Show on Site</strong> will appear on the website.
          </p>
        </div>

        {submitted.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>
            <h3>No customer ratings yet</h3>
            <p>
              Turn Rating ON above, then share a rating link from any Delivered order.
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {submitted.map((r) => {
              const rPhotos = Array.isArray(r.photos)
                ? r.photos.filter(Boolean)
                : [];
              return (
                <div
                  key={r.id}
                  style={{
                    border: r.approved
                      ? "1.5px solid #142D4E"
                      : "1px solid var(--line)",
                    borderLeft: r.approved
                      ? "4px solid #142D4E"
                      : "4px solid #800020",
                    borderRadius: 12,
                    padding: 14,
                    background: r.approved ? "#FFFFFF" : "#fdf2f4",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      {r.customerPhoto ? (
                        <img
                          src={r.customerPhoto}
                          alt={r.name}
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 999,
                            objectFit: "cover",
                            border: "1.5px solid #142D4E",
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 999,
                            background: "#142D4E",
                            color: "#FFFFFF",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                          }}
                        >
                          {String(r.name || "C").charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <strong style={{ fontSize: 14, color: "#142D4E" }}>
                          {r.name} ({r.city}) · {"★".repeat(Number(r.rating) || 5)}
                        </strong>
                        <div style={{ fontSize: 12, color: "var(--mute)" }}>
                          Order: <strong>{r.orderNumber}</strong> · {r.productName || r.productSlug}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${r.approved ? "btn-primary" : "btn-outline"}`}
                        style={{ padding: "5px 11px", fontSize: 12 }}
                        onClick={() => updateSubmitted(r.id, { approved: !r.approved })}
                      >
                        {r.approved ? "✓ Shown on Site" : "Show on Site"}
                      </button>
                      {r.approved && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: "5px 11px", fontSize: 12 }}
                          onClick={() =>
                            updateSubmitted(r.id, { showOnHome: r.showOnHome === false })
                          }
                        >
                          {r.showOnHome === false ? "Home: Off" : "Home: On ✓"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{
                          padding: "5px 11px",
                          fontSize: 12,
                          color: "#800020",
                          borderColor: "#800020",
                        }}
                        onClick={() => removeSubmitted(r.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: 13.5, color: "#142D4E" }}>
                    “{r.quote}”
                  </p>

                  {rPhotos.length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {rPhotos.map((src, i) => (
                        <img
                          key={i}
                          src={src}
                          alt=""
                          style={{
                            width: 72,
                            height: 72,
                            objectFit: "cover",
                            borderRadius: 10,
                            border: "1px solid var(--line)",
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Rating Page Text Editor (/review.html) */}
      <div className="panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <h3 className="panel-title" style={{ marginBottom: 4 }}>
            Rating Page Text Editor (review.html)
          </h3>
          <p className="form-note" style={{ margin: 0 }}>
            Edit every heading, button text, and Thank You / Already Rated message shown to customers.
          </p>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Top Header Title</label>
            <input
              className="input"
              value={rp.headerTitle ?? "Rate & Review"}
              onChange={(e) => updateReviewPage({ headerTitle: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Top Header Subtitle</label>
            <input
              className="input"
              value={rp.headerSubtitle ?? "Verified Customer Feedback"}
              onChange={(e) => updateReviewPage({ headerSubtitle: e.target.value })}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Card Title</label>
            <input
              className="input"
              value={rp.cardTitle ?? "⭐ Rate Your Delivered Order"}
              onChange={(e) => updateReviewPage({ cardTitle: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Find Order Button Text</label>
            <input
              className="input"
              value={rp.findButtonText ?? "Find My Order →"}
              onChange={(e) => updateReviewPage({ findButtonText: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label>Card Subtitle / Instructions</label>
          <input
            className="input"
            value={
              rp.cardSubtitle ??
              "Enter your Order Number and Mobile Number to leave a 1-time rating with photos."
            }
            onChange={(e) => updateReviewPage({ cardSubtitle: e.target.value })}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Submit Rating Button Text</label>
            <input
              className="input"
              value={rp.submitButtonText ?? "Submit Rating ★"}
              onChange={(e) => updateReviewPage({ submitButtonText: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Back Button Text</label>
            <input
              className="input"
              value={rp.backButtonText ?? "← Back to Store"}
              onChange={(e) => updateReviewPage({ backButtonText: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label>Thank You / Already Rated Message</label>
          <textarea
            className="textarea"
            rows={2}
            value={
              rp.alreadyRatedText ??
              "✓ Thank you! You already rated this product. It will appear on the website after Admin approval."
            }
            onChange={(e) => updateReviewPage({ alreadyRatedText: e.target.value })}
          />
        </div>
      </div>

      {/* 4. Manual Review Cards (Loved by Our Customers) */}
      <div className="panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
            paddingBottom: 12,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div>
            <h3 className="panel-title" style={{ marginBottom: 4 }}>
              Website Reviews Section (Manual Cards &amp; Photos)
            </h3>
            <p className="form-note" style={{ margin: 0 }}>
              Edit heading, hide/show section, or manage customer review cards with photos.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${rs.enabled !== false ? "btn-primary" : "btn-outline"}`}
            onClick={() => updateReviewsSection({ enabled: rs.enabled === false })}
          >
            {rs.enabled !== false ? "Section Visible ✓" : "Section Hidden"}
          </button>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Eyebrow</label>
            <input
              className="input"
              value={rs.eyebrow || ""}
              onChange={(e) => updateReviewsSection({ eyebrow: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={rs.title || ""}
              onChange={(e) => updateReviewsSection({ title: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 14, color: "#142D4E" }}>
              Review Cards ({activeReviews.length})
            </strong>
            {activeReviews.length > 0 && (
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, color: "#142D4E", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={selectedReviewIdxs.length === activeReviews.length && activeReviews.length > 0}
                  onChange={toggleSelectAllReviews}
                />
                Select All ({selectedReviewIdxs.length})
              </label>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {selectedReviewIdxs.length > 0 && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => bulkSetReviewVisibility(true)}
                >
                  Turn ON ({selectedReviewIdxs.length})
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => bulkSetReviewVisibility(false)}
                >
                  Turn OFF ({selectedReviewIdxs.length})
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: "#800020", color: "#FFFFFF", borderColor: "#800020" }}
                  onClick={bulkDeleteReviews}
                >
                  Delete Selected ({selectedReviewIdxs.length})
                </button>
              </>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={addReview}>
              + Add Review
            </button>
          </div>
        </div>

        {activeReviews.map((review, idx) => (
          <div
            key={idx}
            style={{
              border: selectedReviewIdxs.includes(idx) ? "2px solid #800020" : "1px solid var(--line)",
              padding: 12,
              borderRadius: 10,
              background: selectedReviewIdxs.includes(idx) ? "#fdf2f4" : "#f8fafc",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr 90px auto", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={selectedReviewIdxs.includes(idx)}
                onChange={() => toggleReviewSelect(idx)}
                aria-label={`Select review ${idx + 1}`}
                style={{ width: 17, height: 17, cursor: "pointer" }}
              />
              <input
                className="input"
                placeholder="Customer Name"
                value={review.name || ""}
                onChange={(e) => updateReview(idx, { name: e.target.value })}
              />
              <input
                className="input"
                placeholder="City"
                value={review.city || ""}
                onChange={(e) => updateReview(idx, { city: e.target.value })}
              />
              <select
                className="select"
                value={review.rating || 5}
                onChange={(e) => updateReview(idx, { rating: Number(e.target.value) })}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} ★
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ color: "#800020", borderColor: "#800020" }}
                onClick={() => removeReview(idx)}
              >
                Delete
              </button>
            </div>

            <textarea
              className="textarea"
              rows={2}
              placeholder="Review text"
              value={review.quote || ""}
              onChange={(e) => updateReview(idx, { quote: e.target.value })}
            />

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, color: "#142D4E", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={review.visible !== false}
                  onChange={(e) => updateReview(idx, { visible: e.target.checked })}
                />
                Show on Website
              </label>

              <select
                className="select"
                style={{ width: "auto", minWidth: 160, padding: "5px 8px", fontSize: 12 }}
                value={review.productSlug || ""}
                onChange={(e) => updateReview(idx, { productSlug: e.target.value })}
              >
                <option value="">Home Page Only</option>
                {(products || []).map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name.slice(0, 28)}
                  </option>
                ))}
              </select>

              <label className="btn btn-outline btn-sm" style={{ padding: "4px 10px", fontSize: 11.5, cursor: "pointer" }}>
                {review.customerPhoto ? "✓ Change Customer Photo" : "+ Customer Photo"}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    try {
                      const dataUrl = await compressReviewPhoto(f, 220, 0.72);
                      updateReview(idx, { customerPhoto: dataUrl });
                    } catch {
                      // Ignore
                    }
                  }}
                />
              </label>

              <label className="btn btn-outline btn-sm" style={{ padding: "4px 10px", fontSize: 11.5, cursor: "pointer" }}>
                + Product Photo
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    try {
                      const dataUrl = await compressReviewPhoto(f, 480, 0.7);
                      const cur = Array.isArray(review.photos) ? review.photos : [];
                      updateReview(idx, { photos: [...cur.slice(0, 2), dataUrl] });
                    } catch {
                      // Ignore
                    }
                  }}
                />
              </label>

              {review.customerPhoto && (
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <img
                    src={review.customerPhoto}
                    alt=""
                    style={{ width: 32, height: 32, borderRadius: 999, objectFit: "cover", border: "1.5px solid #142D4E" }}
                  />
                  <button
                    type="button"
                    onClick={() => updateReview(idx, { customerPhoto: "" })}
                    style={{ border: "none", background: "none", color: "#800020", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
                  >
                    ×
                  </button>
                </div>
              )}

              {(Array.isArray(review.photos) ? review.photos : []).map((src, pIdx) => (
                <div key={pIdx} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                  <img
                    src={src}
                    alt=""
                    style={{ width: 34, height: 34, borderRadius: 6, objectFit: "cover", border: "1px solid var(--line)" }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateReview(idx, {
                        photos: review.photos.filter((_, i) => i !== pIdx),
                      })
                    }
                    style={{ border: "none", background: "none", color: "#800020", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
