import { useEffect, useState } from "react";
import { brandAlert, brandConfirm } from "../utils/brandDialog.js";
import VideoClipStudioModal from "./VideoClipStudioModal.jsx";
import {
  guessTrustIcon,
  resolveTrustIconComponent,
  TRUST_ICON_OPTIONS,
} from "./Icons.jsx";
import { api } from "../api.js";
import {
  readSiteSettings,
  resetSiteSettings,
  saveSiteSettings,
} from "../hooks/useSiteSettings.js";

function compressLogoFile(file, maxWidth = 420) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read logo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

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

function SectionCard({ title, subtitle, enabled, onToggle, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const showBody = enabled !== false && !collapsed;

  return (
    <div className="panel" style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: showBody ? 16 : 0,
          paddingBottom: showBody ? 12 : 0,
          borderBottom: showBody ? "1px solid var(--line)" : "none",
        }}
      >
        <div
          style={{ cursor: enabled === false ? "default" : "pointer", flex: 1, minWidth: 200 }}
          onClick={() => {
            if (enabled !== false) setCollapsed((c) => !c);
          }}
        >
          <h3 className="panel-title" style={{ marginBottom: 4, fontSize: 17 }}>
            {title}
          </h3>
          {subtitle && (
            <p className="form-note" style={{ margin: 0 }}>
              {subtitle}
            </p>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {enabled !== false && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: "5px 10px", fontSize: 11.5 }}
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? "Expand section" : "Collapse section"}
            >
              {collapsed ? "▸ Open" : "▾ Collapse"}
            </button>
          )}
          {typeof onToggle === "function" && (
            <button
              type="button"
              onClick={onToggle}
              className={`btn btn-sm ${enabled ? "btn-primary" : "btn-outline"}`}
              style={{ minWidth: 114 }}
            >
              {enabled ? "Visible ✓" : "Hidden (Removed)"}
            </button>
          )}
        </div>
      </div>

      {showBody && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {children}
        </div>
      )}
    </div>
  );
}

const EDITOR_GROUPS = [
  { id: "topbar", label: "1. Top Bars", hint: "Top strip, banner, ticker" },
  { id: "hero", label: "2. Hero & Trust", hint: "Banner & badges" },
  { id: "specials", label: "3. Home Specials", hint: "Today, Week, Month, New" },
  { id: "story", label: "4. Story & Routine", hint: "About & steps" },
  { id: "reviews", label: "5. Formulas & CTA", hint: "Ingredients & CTA banner" },
  { id: "shop", label: "6. Our Products Page", hint: "Header, filter, sort & pages" },
  { id: "product", label: "7. Product Page", hint: "Single product headings" },
  { id: "checkout", label: "8. Checkout Page", hint: "Form, COD, Online & Delivery" },
  { id: "footer", label: "9. Footer", hint: "Address, phone & social" },
];

export default function SiteEditorTab({ products = [], onNotice }) {
  const [draft, setDraft] = useState(() => readSiteSettings());
  const [savedBrandSnapshot, setSavedBrandSnapshot] = useState(() => {
    const s = readSiteSettings();
    return { brandName: s.brandName || "Majama Ahmedabad", logoUrl: s.logoUrl || "" };
  });
  const [brandOtpChannel, setBrandOtpChannel] = useState("email");
  const [brandOtpSent, setBrandOtpSent] = useState(false);
  const [brandOtpInput, setBrandOtpInput] = useState("");
  const [brandOtpToken, setBrandOtpToken] = useState("");
  const [brandOtpBusy, setBrandOtpBusy] = useState(false);
  const [brandOtpMsg, setBrandOtpMsg] = useState("");
  const [brandOtpError, setBrandOtpError] = useState("");
  const [baseReviews, setBaseReviews] = useState([]);
  const [baseIngredients, setBaseIngredients] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [activeGroup, setActiveGroup] = useState("topbar");

  const brandOrLogoChanged =
    (draft.brandName || "Majama Ahmedabad") !== savedBrandSnapshot.brandName ||
    (draft.logoUrl || "") !== savedBrandSnapshot.logoUrl;

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.getReviews().catch(() => ({ reviews: [] })),
      api.getIngredients().catch(() => ({ ingredients: [] })),
    ]).then(([rRes, iRes]) => {
      if (!mounted) return;
      setBaseReviews(rRes.reviews || []);
      setBaseIngredients(iRes.ingredients || []);
    });
    return () => {
      mounted = false;
    };
  }, []);

  function updateSection(sectionKey, patch) {
    setDraft((prev) => ({
      ...prev,
      [sectionKey]: { ...(prev[sectionKey] || {}), ...patch },
    }));
    setDirty(true);
  }

  function toggleHeroProduct(slug) {
    setDraft((prev) => {
      const current = Array.isArray(prev.hero?.selectedSlugs)
        ? prev.hero.selectedSlugs
        : [];
      let next;
      if (current.includes(slug)) {
        next = current.filter((s) => s !== slug);
      } else {
        if (current.length >= 3) return prev;
        next = [...current, slug];
      }
      return {
        ...prev,
        hero: { ...(prev.hero || {}), selectedSlugs: next },
      };
    });
    setDirty(true);
  }

  function updateSlide(slug, patch) {
    setDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        slides: {
          ...(prev.hero?.slides || {}),
          [slug]: {
            enabled: true,
            videoUrl: "",
            eyebrow: "",
            headlineLine1: "",
            headlineLine2: "",
            sub: "",
            primaryLabel: "",
            ...(prev.hero?.slides?.[slug] || {}),
            ...patch,
          },
        },
      },
    }));
    setDirty(true);
  }

  async function handleRequestBrandOtp() {
    setBrandOtpError("");
    setBrandOtpMsg("");
    setBrandOtpBusy(true);
    try {
      const token = window.localStorage.getItem("rebikon_admin_token_v1") || "";
      const res = await fetch("/api/admin/brand-otp/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({ channel: brandOtpChannel }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not send OTP.");
      setBrandOtpSent(true);
      setBrandOtpMsg(data.message || "6-digit OTP sent!");
    } catch (err) {
      setBrandOtpError(err.message);
    } finally {
      setBrandOtpBusy(false);
    }
  }

  async function handleVerifyBrandOtp() {
    setBrandOtpError("");
    if (brandOtpInput.trim().length !== 6) {
      setBrandOtpError("Enter 6-digit OTP.");
      return;
    }
    setBrandOtpBusy(true);
    try {
      const token = window.localStorage.getItem("rebikon_admin_token_v1") || "";
      const res = await fetch("/api/admin/brand-otp/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({ otp: brandOtpInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Invalid OTP.");
      setBrandOtpToken(data.brandToken || "");
      setBrandOtpMsg(data.message || "OTP verified! Now click Save Changes.");
    } catch (err) {
      setBrandOtpError(err.message);
    } finally {
      setBrandOtpBusy(false);
    }
  }

  const [reelCatFilter, setReelCatFilter] = useState({});
  const [catUiMode, setCatUiMode] = useState("pills");
  const [studioTarget, setStudioTarget] = useState(null);

  function handleSave() {
    if (brandOrLogoChanged && !brandOtpToken) {
      setActiveGroup("topbar");
      setBrandOtpError("OTP verification is required to save Brand Name or Logo changes.");
      return;
    }
    const saved = saveSiteSettings(draft, { brandOtpToken });
    setDraft(saved);
    setSavedBrandSnapshot({
      brandName: saved.brandName || "Majama Ahmedabad",
      logoUrl: saved.logoUrl || "",
    });
    setBrandOtpToken("");
    setBrandOtpSent(false);
    setBrandOtpInput("");
    setBrandOtpMsg("");
    setBrandOtpError("");
    setDirty(false);
    onNotice?.(
      "Website settings saved! All changes are now synced live.",
    );
  }

  async function handleReset() {
    if (
      !(await brandConfirm(
        "Reset all banners, headings, reviews, and text back to default?",
        { title: "Reset Website Settings", confirmText: "Reset" },
      ))
    ) {
      return;
    }
    const fresh = resetSiteSettings();
    setDraft(fresh);
    setDirty(false);
    onNotice?.("Website settings reset to default.");
  }

  const announcementText = (draft.announcement?.items || []).join("\n");
  const activeReviews = Array.isArray(draft.customReviews)
    ? draft.customReviews
    : baseReviews;
  const activeIngredients = Array.isArray(draft.ingredientsSection?.items)
    ? draft.ingredientsSection.items
    : baseIngredients;

  function ensureReviewsEditable() {
    if (Array.isArray(draft.customReviews)) return draft.customReviews;
    return baseReviews.map((r) => ({
      name: r.name || "",
      city: r.city || "",
      rating: Number(r.rating) || 5,
      quote: r.quote || "",
      product: r.product || "",
    }));
  }

  function updateReview(idx, patch) {
    const list = ensureReviewsEditable().map((item, i) =>
      i === idx ? { ...item, ...patch } : item,
    );
    setDraft((prev) => ({ ...prev, customReviews: list }));
    setDirty(true);
  }

  function addReview() {
    const list = [
      {
        name: "Happy Customer",
        city: "Ahmedabad",
        rating: 5,
        quote: "Great quality and fast delivery!",
        product: products[0]?.slug || "",
      },
      ...ensureReviewsEditable(),
    ];
    setDraft((prev) => ({ ...prev, customReviews: list }));
    setDirty(true);
  }

  function removeReview(idx) {
    const list = ensureReviewsEditable().filter((_, i) => i !== idx);
    setDraft((prev) => ({ ...prev, customReviews: list }));
    setDirty(true);
  }

  function ensureIngredientsEditable() {
    if (Array.isArray(draft.ingredientsSection?.items)) {
      return draft.ingredientsSection.items;
    }
    return baseIngredients.map((item) => ({
      name: item.name || "",
      description: item.description || "",
    }));
  }

  function updateIngredient(idx, patch) {
    const list = ensureIngredientsEditable().map((item, i) =>
      i === idx ? { ...item, ...patch } : item,
    );
    updateSection("ingredientsSection", { items: list });
  }

  function addIngredient() {
    const list = [
      ...ensureIngredientsEditable(),
      { name: "New Ingredient", description: "Short description here." },
    ];
    updateSection("ingredientsSection", { items: list });
  }

  function removeIngredient(idx) {
    const list = ensureIngredientsEditable().filter((_, i) => i !== idx);
    updateSection("ingredientsSection", { items: list });
  }

  function toggleSpotlightSlug(sectionKey, slug, max = 3) {
    setDraft((prev) => {
      const cfg = prev[sectionKey] || {};
      const existingList = Array.isArray(cfg.productSlugs) && cfg.productSlugs.length > 0
        ? cfg.productSlugs
        : cfg.productSlug
          ? [cfg.productSlug]
          : [];
      let next;
      if (existingList.includes(slug)) {
        next = existingList.filter((s) => s !== slug);
      } else {
        if (existingList.length >= max) return prev;
        next = [...existingList, slug];
      }
      return {
        ...prev,
        [sectionKey]: {
          ...cfg,
          productSlugs: next,
          productSlug: next[0] || "",
        },
      };
    });
    setDirty(true);
  }

  function renderCategorizedProductPicker({
    filterKey,
    labelText,
    selectedSlugs,
    onToggle,
    maxCount = 0,
  }) {
    const getCat = (p) => draft.productCategories?.[p.slug] || p.category || "Uncategorized";
    const categories = Array.from(
      new Set([
        ...(Array.isArray(draft.categories) ? draft.categories : []),
        ...products.map(getCat),
      ]),
    ).filter(Boolean).sort();
    const selectedCat = reelCatFilter[filterKey] || "";
    const filtered = selectedCat
      ? products.filter((p) => getCat(p) === selectedCat)
      : products;

    const catToggle = (
      <div
        style={{
          display: "inline-flex",
          border: "1px solid var(--line)",
          borderRadius: 8,
          overflow: "hidden",
          background: "#FFFFFF",
        }}
      >
        <button
          type="button"
          onClick={() => setCatUiMode("pills")}
          style={{
            border: "none",
            padding: "4px 10px",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
            background: catUiMode === "pills" ? "#142D4E" : "#FFFFFF",
            color: catUiMode === "pills" ? "#FFFFFF" : "#142D4E",
          }}
        >
          Pills
        </button>
        <button
          type="button"
          onClick={() => setCatUiMode("dropdown")}
          style={{
            border: "none",
            padding: "4px 10px",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
            background: catUiMode === "dropdown" ? "#142D4E" : "#FFFFFF",
            color: catUiMode === "dropdown" ? "#FFFFFF" : "#142D4E",
          }}
        >
          Dropdown
        </button>
      </div>
    );

    return (
      <div className="field">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
            marginBottom: 8,
          }}
        >
          <label style={{ margin: 0 }}>{labelText}</label>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {catToggle}
            {catUiMode === "dropdown" && (
              <select
                className="input"
                style={{ maxWidth: 230, padding: "6px 10px", fontSize: 12.5 }}
                value={selectedCat}
                onChange={(e) =>
                  setReelCatFilter((prev) => ({
                    ...prev,
                    [filterKey]: e.target.value,
                  }))
                }
              >
                <option value="">All Categories ({products.length})</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} ({products.filter((p) => getCat(p) === cat).length})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Horizontal Category Pills (Shown only when Pills mode is active) */}
        {catUiMode === "pills" && (
          <div className="category-pills-bar" style={{ marginBottom: 10 }}>
            <button
              type="button"
              className={`category-pill${selectedCat === "" ? " active" : ""}`}
              style={{ padding: "5px 11px", fontSize: 12 }}
              onClick={() =>
                setReelCatFilter((prev) => ({ ...prev, [filterKey]: "" }))
              }
            >
              <span>All</span>
              <span className="category-pill-count">{products.length}</span>
            </button>
            {categories.map((cat) => {
              const count = products.filter((p) => getCat(p) === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`category-pill${selectedCat === cat ? " active" : ""}`}
                  style={{ padding: "5px 11px", fontSize: 12 }}
                  onClick={() =>
                    setReelCatFilter((prev) => ({ ...prev, [filterKey]: cat }))
                  }
                >
                  <span>{cat}</span>
                  <span className="category-pill-count">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
            gap: 10,
          }}
        >
          {filtered.map((p) => {
            const slotIdx = selectedSlugs.indexOf(p.slug);
            const checked = slotIdx !== -1;
            const disabled = Boolean(maxCount && !checked && selectedSlugs.length >= maxCount);
            const cover = p.listingImage || p.images?.[0] || "/logo.png";
            const skuText = p.sku || p.slug;
            return (
              <button
                key={p.slug}
                type="button"
                disabled={disabled}
                onClick={() => onToggle(p.slug)}
                style={{
                  textAlign: "left",
                  padding: 10,
                  borderRadius: 8,
                  border: checked ? "2px solid #142D4E" : "1px solid var(--line)",
                  background: checked ? "#eef2f7" : "#FFFFFF",
                  opacity: disabled ? 0.5 : 1,
                  cursor: disabled ? "not-allowed" : "pointer",
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                }}
              >
                <img
                  src={cover}
                  alt={p.name}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 6,
                    objectFit: "cover",
                    border: "1px solid var(--line)",
                    background: "var(--surface)",
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#142D4E",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {p.name}
                  </p>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--mute)" }}>
                    ₹{p.price} · SKU: {skuText}
                  </p>
                  {checked && (
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: 3,
                        fontSize: 10.5,
                        fontWeight: 800,
                        background: "#142D4E",
                        color: "#FFFFFF",
                        padding: "1px 8px",
                        borderRadius: 999,
                      }}
                    >
                      #{slotIdx + 1} ✓
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderSpotlightPicker(sectionKey, fallbackLabel) {
    const cfg = draft[sectionKey] || {};
    const selected =
      Array.isArray(cfg.productSlugs) && cfg.productSlugs.length > 0
        ? cfg.productSlugs
        : cfg.productSlug
          ? [cfg.productSlug]
          : [];

    return renderCategorizedProductPicker({
      filterKey: `spotlight-${sectionKey}`,
      labelText: `Select Products (Max 3) — ${selected.length} / 3 Selected${selected.length === 0 ? ` (${fallbackLabel})` : ""}`,
      selectedSlugs: selected,
      onToggle: (slug) => toggleSpotlightSlug(sectionKey, slug, 3),
      maxCount: 3,
    });
  }

  function toggleListSlug(sectionKey, slug) {
    setDraft((prev) => {
      const current = Array.isArray(prev[sectionKey]?.productSlugs)
        ? prev[sectionKey].productSlugs
        : [];
      if (!current.includes(slug) && sectionKey === "bestsellers" && current.length >= 8) {
        return prev;
      }
      const next = current.includes(slug)
        ? current.filter((s) => s !== slug)
        : [...current, slug];
      return {
        ...prev,
        [sectionKey]: { ...(prev[sectionKey] || {}), productSlugs: next },
      };
    });
    setDirty(true);
  }

  function updateReelList(sectionKey, listField, idx, patch) {
    setDraft((prev) => {
      const list = Array.isArray(prev[sectionKey]?.[listField])
        ? [...prev[sectionKey][listField]]
        : [];
      list[idx] = { ...(list[idx] || { videoUrl: "", productSlug: "", badge: "" }), ...patch };
      return {
        ...prev,
        [sectionKey]: { ...(prev[sectionKey] || {}), [listField]: list },
      };
    });
    setDirty(true);
  }

  function addReelItem(sectionKey, listField) {
    setDraft((prev) => {
      const list = Array.isArray(prev[sectionKey]?.[listField])
        ? [...prev[sectionKey][listField]]
        : [];
      if (list.length >= 5) return prev;
      list.push({ videoUrl: "", productSlug: "", badge: "" });
      return {
        ...prev,
        [sectionKey]: { ...(prev[sectionKey] || {}), [listField]: list },
      };
    });
    setDirty(true);
  }

  function removeReelItem(sectionKey, listField, idx) {
    setDraft((prev) => {
      const list = (Array.isArray(prev[sectionKey]?.[listField])
        ? prev[sectionKey][listField]
        : []
      ).filter((_, i) => i !== idx);
      return {
        ...prev,
        [sectionKey]: { ...(prev[sectionKey] || {}), [listField]: list },
      };
    });
    setDirty(true);
  }

  function renderReelEditor(sectionKey, listField, headingLabel, helperText) {
    const reels = Array.isArray(draft[sectionKey]?.[listField])
      ? draft[sectionKey][listField]
      : [];
    const getCat = (p) => draft.productCategories?.[p.slug] || p.category || "Uncategorized";
    const categories = Array.from(
      new Set([
        ...(Array.isArray(draft.categories) ? draft.categories : []),
        ...products.map(getCat),
      ]),
    ).filter(Boolean).sort();

    return (
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginBottom: 10,
            flexWrap: "wrap",
          }}
        >
          <div>
            <strong style={{ fontSize: 13.5, color: "#142D4E" }}>
              {headingLabel} ({reels.length} / 5)
            </strong>
            <p className="form-note" style={{ margin: "2px 0 0" }}>
              {helperText}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={reels.length >= 5}
            onClick={() => addReelItem(sectionKey, listField)}
          >
            + Add Video ({reels.length}/5)
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {reels.map((reel, idx) => {
            const filterKey = `${sectionKey}-${listField}-${idx}`;
            const selectedCat = reelCatFilter[filterKey] || "";
            const filteredProducts = selectedCat
              ? products.filter((p) => getCat(p) === selectedCat)
              : products;

            return (
              <div
                key={filterKey}
                style={{
                  border: "1px solid var(--line)",
                  borderRadius: 12,
                  padding: 14,
                  background: "var(--surface)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <strong style={{ fontSize: 13, color: "#142D4E" }}>
                    Video #{idx + 1}
                  </strong>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      className="input"
                      style={{ maxWidth: 120, padding: "6px 10px", fontSize: 12 }}
                      placeholder="Badge (e.g. 1.8k)"
                      value={reel.badge || ""}
                      onChange={(e) =>
                        updateReelList(sectionKey, listField, idx, { badge: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      style={{ color: "#800020", borderColor: "#800020" }}
                      onClick={() => removeReelItem(sectionKey, listField, idx)}
                    >
                      Remove ✕
                    </button>
                  </div>
                </div>

                {/* Video URL or Direct Upload */}
                <div className="field" style={{ margin: 0 }}>
                  <label>Video Link (YouTube / Shorts / .mp4) OR Upload Video</label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <input
                      className="input"
                      style={{ flex: 1, minWidth: 220 }}
                      placeholder="https://youtube.com/shorts/... or .mp4"
                      value={
                        reel.videoUrl?.startsWith("data:video/")
                          ? "Uploaded Video File (Ready ✓)"
                          : reel.videoUrl || ""
                      }
                      readOnly={reel.videoUrl?.startsWith("data:video/")}
                      onChange={(e) =>
                        updateReelList(sectionKey, listField, idx, { videoUrl: e.target.value })
                      }
                    />
                    <label
                      className="btn btn-sm btn-outline"
                      style={{ cursor: "pointer", whiteSpace: "nowrap" }}
                    >
                      Upload Video
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/*"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2.5 * 1024 * 1024) {
                            brandAlert("Video is larger than 2.5 MB. Use '✂️ Cut & Merge (5–8)' button next to Upload to trim & compress it!", "Video Too Large");
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = () => {
                            updateReelList(sectionKey, listField, idx, {
                              videoUrl: String(reader.result || ""),
                            });
                          };
                          reader.readAsDataURL(file);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      style={{ whiteSpace: "nowrap" }}
                      onClick={() => setStudioTarget({ sectionKey, listField, idx })}
                    >
                      ✂️ Cut &amp; Merge (5–8)
                    </button>
                    {reel.videoUrl && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        onClick={() => updateReelList(sectionKey, listField, idx, { videoUrl: "" })}
                      >
                        Clear Video
                      </button>
                    )}
                  </div>
                </div>

                {/* Linked Product: Category Filter -> Visual Product Picker */}
                <div className="field" style={{ margin: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      flexWrap: "wrap",
                      marginBottom: 8,
                    }}
                  >
                    <label style={{ margin: 0 }}>
                      Linked Product (Add to Cart) — Step 1: Select Category, Step 2: Click Product
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <div
                        style={{
                          display: "inline-flex",
                          border: "1px solid var(--line)",
                          borderRadius: 8,
                          overflow: "hidden",
                          background: "#FFFFFF",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setCatUiMode("pills")}
                          style={{
                            border: "none",
                            padding: "4px 10px",
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: "pointer",
                            background: catUiMode === "pills" ? "#142D4E" : "#FFFFFF",
                            color: catUiMode === "pills" ? "#FFFFFF" : "#142D4E",
                          }}
                        >
                          Pills
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatUiMode("dropdown")}
                          style={{
                            border: "none",
                            padding: "4px 10px",
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: "pointer",
                            background: catUiMode === "dropdown" ? "#142D4E" : "#FFFFFF",
                            color: catUiMode === "dropdown" ? "#FFFFFF" : "#142D4E",
                          }}
                        >
                          Dropdown
                        </button>
                      </div>
                      {catUiMode === "dropdown" && (
                        <select
                          className="input"
                          style={{ maxWidth: 230, padding: "6px 10px", fontSize: 12.5 }}
                          value={selectedCat}
                          onChange={(e) =>
                            setReelCatFilter((prev) => ({
                              ...prev,
                              [filterKey]: e.target.value,
                            }))
                          }
                        >
                          <option value="">All Categories ({products.length})</option>
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat} ({products.filter((p) => getCat(p) === cat).length})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Horizontal Category Pills (Shown only when Pills mode is active) */}
                  {catUiMode === "pills" && (
                    <div className="category-pills-bar" style={{ marginBottom: 10 }}>
                      <button
                        type="button"
                        className={`category-pill${selectedCat === "" ? " active" : ""}`}
                        style={{ padding: "5px 11px", fontSize: 12 }}
                        onClick={() =>
                          setReelCatFilter((prev) => ({ ...prev, [filterKey]: "" }))
                        }
                      >
                        <span>All</span>
                        <span className="category-pill-count">{products.length}</span>
                      </button>
                      {categories.map((cat) => {
                        const count = products.filter((p) => getCat(p) === cat).length;
                        return (
                          <button
                            key={cat}
                            type="button"
                            className={`category-pill${selectedCat === cat ? " active" : ""}`}
                            style={{ padding: "5px 11px", fontSize: 12 }}
                            onClick={() =>
                              setReelCatFilter((prev) => ({ ...prev, [filterKey]: cat }))
                            }
                          >
                            <span>{cat}</span>
                            <span className="category-pill-count">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(205px, 1fr))",
                      gap: 8,
                      maxHeight: 240,
                      overflowY: "auto",
                      padding: 2,
                    }}
                  >
                    {filteredProducts.map((p) => {
                      const isSelected = reel.productSlug === p.slug;
                      const img = p.listingImage || p.images?.[0] || "/logo.png";
                      const skuText = p.sku || p.slug;
                      return (
                        <button
                          key={p.slug}
                          type="button"
                          onClick={() =>
                            updateReelList(sectionKey, listField, idx, {
                              productSlug: isSelected ? "" : p.slug,
                            })
                          }
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: 8,
                            borderRadius: 10,
                            border: isSelected ? "2px solid #142D4E" : "1px solid var(--line)",
                            background: isSelected ? "#eef2f7" : "#FFFFFF",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <img
                            src={img}
                            alt={p.name}
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: 8,
                              objectFit: "cover",
                              border: "1px solid var(--line)",
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontSize: 12.5,
                                fontWeight: 700,
                                color: "#142D4E",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {p.name}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--mute)", marginTop: 2 }}>
                              ₹{p.price} · SKU: {skuText}
                            </div>
                            {isSelected && (
                              <span
                                style={{
                                  display: "inline-block",
                                  marginTop: 3,
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  background: "#142D4E",
                                  color: "#FFFFFF",
                                  padding: "1px 8px",
                                  borderRadius: 999,
                                }}
                              >
                                Selected ✓
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const trustItems = draft.trustBar?.items || [];
  const routineSteps = draft.routine?.steps || [];
  const ctaCards = draft.cta?.cards || [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Top Save Bar */}
      <div
        className="panel"
        style={{
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          position: "sticky",
          top: 12,
          zIndex: 20,
          background: "var(--white)",
          boxShadow: "0 6px 20px rgba(0,0,0,0.06)",
        }}
      >
        <div>
          <strong style={{ fontSize: 15, color: "#142D4E" }}>
            Website Content &amp; Banner Editor
          </strong>
          {dirty && (
            <span
              style={{
                marginLeft: 8,
                background: "#fdf2f4",
                color: "#800020",
                border: "1px solid #800020",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 999,
              }}
            >
              ● Unsaved changes
            </span>
          )}
          <p className="form-note" style={{ margin: "2px 0 0" }}>
            Select a section on the left, edit text or toggle <strong>Visible / Hidden</strong>, then click <strong>Save All Changes</strong>.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
          >
            Preview Site ↗
          </a>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleReset}
          >
            Reset Default
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={
              dirty
                ? { background: "#800020", borderColor: "#800020", color: "#FFFFFF" }
                : undefined
            }
            onClick={handleSave}
          >
            {dirty ? "Save All Changes ●" : "Save All Changes"}
          </button>
        </div>
      </div>

      {/* Sticky Left Sidebar + Active Group Content */}
      <div className="editor-split-layout">
        <nav className="editor-sidebar" aria-label="Website Editor sections">
          {EDITOR_GROUPS.map((group) => {
            const active = activeGroup === group.id;
            return (
              <button
                key={group.id}
                type="button"
                className={`editor-nav-btn${active ? " active" : ""}`}
                onClick={() => setActiveGroup(group.id)}
              >
                <strong>{group.label}</strong>
                <span>{group.hint}</span>
              </button>
            );
          })}
        </nav>

        <div className="editor-content-col">
      {activeGroup === "topbar" && (
        <>
      {/* Top Strip */}
      <SectionCard
        title="1. Top Highlight Strip"
        subtitle="Very top strip above header (e.g. 5000+ Happy Customers)."
        enabled={draft.topStrip?.enabled !== false}
        onToggle={() =>
          updateSection("topStrip", { enabled: !draft.topStrip?.enabled })
        }
      >
        <div className="field">
          <label htmlFor="se-topstrip">Top Strip Text</label>
          <input
            id="se-topstrip"
            className="input"
            value={draft.topStrip?.text || ""}
            onChange={(e) => updateSection("topStrip", { text: e.target.value })}
          />
        </div>
      </SectionCard>

      {/* Announcement Banner */}
      <SectionCard
        title="2. Announcement Banner"
        subtitle="Rotating bar above the logo header. Add 1 line per announcement."
        enabled={draft.announcement?.enabled !== false}
        onToggle={() =>
          updateSection("announcement", {
            enabled: !draft.announcement?.enabled,
          })
        }
      >
        <div className="field">
          <label htmlFor="se-announce">Announcement Messages (1 per line)</label>
          <textarea
            id="se-announce"
            className="textarea"
            rows={4}
            value={announcementText}
            onChange={(e) =>
              updateSection("announcement", {
                items: e.target.value.split("\n"),
              })
            }
          />
        </div>
      </SectionCard>

      {/* Ticker Banner */}
      <SectionCard
        title="3. Scrolling Ticker Bar"
        subtitle="Moving text strip right below the header."
        enabled={draft.ticker?.enabled !== false}
        onToggle={() =>
          updateSection("ticker", { enabled: !draft.ticker?.enabled })
        }
      >
        <div className="field">
          <label htmlFor="se-ticker">Ticker Text</label>
          <textarea
            id="se-ticker"
            className="textarea"
            rows={2}
            value={draft.ticker?.text || ""}
            onChange={(e) => updateSection("ticker", { text: e.target.value })}
          />
        </div>
      </SectionCard>
        </>
      )}

      {activeGroup === "hero" && (
        <>
      {/* Hero Slider */}
      <SectionCard
        title="4. Hero Banner Slider (Select up to 3 Products + Video)"
        subtitle="Only the selected 3 products will appear in the Hero Banner. Add a Video URL (MP4/WebM/YouTube) for any slide."
        enabled={draft.hero?.enabled !== false}
        onToggle={() =>
          updateSection("hero", { enabled: !draft.hero?.enabled })
        }
      >
        <div className="field">
          <label>
            Select Hero Slider Products ({(draft.hero?.selectedSlugs || []).length} / 3 selected — leave empty to auto-show first 3)
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {products.map((p) => {
              const selectedList = Array.isArray(draft.hero?.selectedSlugs)
                ? draft.hero.selectedSlugs
                : [];
              const checked = selectedList.includes(p.slug);
              const disabled = !checked && selectedList.length >= 3;
              return (
                <label
                  key={p.slug}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    border: "1px solid var(--line)",
                    borderRadius: 6,
                    background: checked ? "#eef2f7" : "var(--surface)",
                    opacity: disabled ? 0.55 : 1,
                    fontSize: 13,
                    cursor: disabled ? "not-allowed" : "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleHeroProduct(p.slug)}
                  />
                  {p.name}
                </label>
              );
            })}
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="se-hero-happy">Happy Customers Text</label>
            <input
              id="se-hero-happy"
              className="input"
              value={draft.hero?.happyCustomersText || ""}
              onChange={(e) =>
                updateSection("hero", { happyCustomersText: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="se-hero-eyebrow">Default Eyebrow (for new products)</label>
            <input
              id="se-hero-eyebrow"
              className="input"
              value={draft.hero?.defaultEyebrow || ""}
              onChange={(e) =>
                updateSection("hero", { defaultEyebrow: e.target.value })
              }
            />
          </div>
        </div>

        <div
          className="form-grid-2"
          style={{
            padding: 12,
            border: "1px solid var(--line)",
            borderRadius: 8,
            background: "var(--surface)",
            alignItems: "end",
          }}
        >
          <div className="field" style={{ margin: 0 }}>
            <label>Hero Star Rating Line (★ 4.8 Product, reviews)</label>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                className={`btn btn-sm ${draft.hero?.showRating !== false ? "btn-primary" : "btn-outline"}`}
                onClick={() =>
                  updateSection("hero", {
                    showRating: draft.hero?.showRating === false,
                  })
                }
              >
                {draft.hero?.showRating !== false ? "Visible ✓ (Show Rating)" : "Hidden (No Rating)"}
              </button>
              <span className="form-note" style={{ margin: 0 }}>
                Toggle to show or hide rating on hero banner.
              </span>
            </div>
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="se-hero-rating-text">Custom Rating Text (Optional)</label>
            <input
              id="se-hero-rating-text"
              className="input"
              placeholder="Leave empty for auto (4.8 Product, 75 reviews)"
              value={draft.hero?.ratingText || ""}
              disabled={draft.hero?.showRating === false}
              onChange={(e) =>
                updateSection("hero", { ratingText: e.target.value })
              }
            />
          </div>
        </div>

        {(Array.isArray(draft.hero?.selectedSlugs) &&
        draft.hero.selectedSlugs.length > 0
          ? draft.hero.selectedSlugs
              .map((slug) => products.find((p) => p.slug === slug))
              .filter(Boolean)
          : products.slice(0, 3)
        ).map((product) => {
          const slideCfg = draft.hero?.slides?.[product.slug] || {
            enabled: true,
          };
          const isVisible = slideCfg.enabled !== false;
          return (
            <div
              key={product.slug}
              style={{
                border: "1px solid var(--line)",
                padding: 14,
                borderRadius: 6,
                background: "var(--surface)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: isVisible ? 10 : 0,
                  gap: 10,
                }}
              >
                <strong style={{ fontSize: 14 }}>
                  Slide: {product.name} ({product.slug})
                </strong>
                <button
                  type="button"
                  className={`btn btn-sm ${isVisible ? "btn-primary" : "btn-outline"}`}
                  onClick={() =>
                    updateSlide(product.slug, { enabled: !isVisible })
                  }
                >
                  {isVisible ? "Show Slide ✓" : "Hidden"}
                </button>
              </div>
              {isVisible && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div className="field">
                    <label style={{ fontSize: 12 }}>
                      Video URL (Optional — direct .mp4/.webm link or YouTube link)
                    </label>
                    <input
                      className="input"
                      placeholder="https://example.com/product-video.mp4 or YouTube URL (leave empty for photo)"
                      value={slideCfg.videoUrl ?? ""}
                      onChange={(e) =>
                        updateSlide(product.slug, { videoUrl: e.target.value })
                      }
                    />
                  </div>
                  <input
                    className="input"
                    placeholder="Eyebrow (small uppercase line)"
                    value={slideCfg.eyebrow ?? ""}
                    onChange={(e) =>
                      updateSlide(product.slug, { eyebrow: e.target.value })
                    }
                  />
                  <div className="form-grid-2">
                    <input
                      className="input"
                      placeholder="Headline Line 1"
                      value={slideCfg.headlineLine1 ?? ""}
                      onChange={(e) =>
                        updateSlide(product.slug, {
                          headlineLine1: e.target.value,
                        })
                      }
                    />
                    <input
                      className="input"
                      placeholder="Headline Line 2"
                      value={slideCfg.headlineLine2 ?? ""}
                      onChange={(e) =>
                        updateSlide(product.slug, {
                          headlineLine2: e.target.value,
                        })
                      }
                    />
                  </div>
                  <textarea
                    className="textarea"
                    rows={2}
                    placeholder="Subtitle description"
                    value={slideCfg.sub ?? ""}
                    onChange={(e) =>
                      updateSlide(product.slug, { sub: e.target.value })
                    }
                  />
                  <input
                    className="input"
                    placeholder="Primary Button Label (e.g. Shop scrub)"
                    value={slideCfg.primaryLabel ?? ""}
                    onChange={(e) =>
                      updateSlide(product.slug, {
                        primaryLabel: e.target.value,
                      })
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
      </SectionCard>

      {/* Trust Bar */}
      <SectionCard
        title="5. Trust / Promise Badges"
        subtitle="Row of 4 badges right under the hero banner (Natural Ingredients, Cruelty-Free, etc.)."
        enabled={draft.trustBar?.enabled !== false}
        onToggle={() =>
          updateSection("trustBar", { enabled: !draft.trustBar?.enabled })
        }
      >
        {trustItems.map((item, idx) => {
          const PreviewIcon = resolveTrustIconComponent(item, idx);
          const selectedIcon = item.icon || "auto";
          return (
            <div
              key={idx}
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
                padding: 8,
                borderRadius: 10,
                border: "1px solid var(--line)",
                background: "#f8fafc",
              }}
            >
              <span
                title="Icon Preview"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  border: "1.5px solid #142D4E",
                  background: "#FFFFFF",
                  color: "#142D4E",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <PreviewIcon />
              </span>
              <input
                className="input"
                style={{ flex: "1 1 180px" }}
                placeholder="Type text (icon matches automatically!)"
                value={item.label || ""}
                onChange={(e) => {
                  const nextLabel = e.target.value;
                  const next = trustItems.map((it, i) => {
                    if (i !== idx) return it;
                    const autoUpdate = !it.icon || it.icon === "auto";
                    return {
                      ...it,
                      label: nextLabel,
                      ...(autoUpdate ? { icon: "auto" } : {}),
                    };
                  });
                  updateSection("trustBar", { items: next });
                }}
              />
              <select
                className="select"
                style={{ width: "auto", minWidth: 175, fontSize: 12.5 }}
                value={selectedIcon}
                onChange={(e) => {
                  const val = e.target.value;
                  const next = trustItems.map((it, i) =>
                    i === idx ? { ...it, icon: val } : it,
                  );
                  updateSection("trustBar", { items: next });
                }}
                aria-label="Select badge icon"
              >
                {TRUST_ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value === "auto"
                      ? `Auto (${guessTrustIcon(item.label)})`
                      : opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  updateSection("trustBar", {
                    items: trustItems.filter((_, i) => i !== idx),
                  })
                }
              >
                Remove
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="btn btn-outline btn-sm"
          style={{ width: "fit-content" }}
          onClick={() =>
            updateSection("trustBar", {
              items: [...trustItems, { label: "Fast Delivery", icon: "auto" }],
            })
          }
        >
          + Add Badge
        </button>
      </SectionCard>
        </>
      )}

      {activeGroup === "specials" && (
        <>
      {/* #Today's Special */}
      <SectionCard
        title="6. #Today's Special (Select up to 3 Products)"
        subtitle="Pick 1, 2, or 3 products to showcase with Quantity stepper & Order Now - Cash on Delivery button."
        enabled={draft.todaySpecial?.enabled !== false}
        onToggle={() =>
          updateSection("todaySpecial", {
            enabled: draft.todaySpecial?.enabled === false,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.todaySpecial?.title || ""}
              onChange={(e) =>
                updateSection("todaySpecial", { title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Order Button Text</label>
            <input
              className="input"
              value={draft.todaySpecial?.buttonText || ""}
              onChange={(e) =>
                updateSection("todaySpecial", { buttonText: e.target.value })
              }
            />
          </div>
        </div>
        {renderSpotlightPicker("todaySpecial", "Auto: 1st product")}
      </SectionCard>

      {/* Best Seller Grid */}
      <SectionCard
        title="7. Best Seller (Product Grid — Up to 8 Products)"
        subtitle="4-column Best Seller grid (2 rows of 4 = 8 products). Select up to 8 products below (or leave unchecked to show automatically)."
        enabled={draft.bestsellers?.enabled !== false}
        onToggle={() =>
          updateSection("bestsellers", {
            enabled: !draft.bestsellers?.enabled,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Section Heading</label>
            <input
              className="input"
              value={draft.bestsellers?.title || ""}
              onChange={(e) =>
                updateSection("bestsellers", { title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Bottom Link Text</label>
            <input
              className="input"
              value={draft.bestsellers?.linkText || ""}
              onChange={(e) =>
                updateSection("bestsellers", { linkText: e.target.value })
              }
            />
          </div>
        </div>
        <div className="field">
          <label>Optional Subtitle</label>
          <input
            className="input"
            value={draft.bestsellers?.subtitle || ""}
            onChange={(e) =>
              updateSection("bestsellers", { subtitle: e.target.value })
            }
          />
        </div>
        {renderCategorizedProductPicker({
          filterKey: "grid-bestsellers",
          labelText: `Choose Products (${(draft.bestsellers?.productSlugs || []).length} / 8 selected)`,
          selectedSlugs: Array.isArray(draft.bestsellers?.productSlugs)
            ? draft.bestsellers.productSlugs
            : [],
          onToggle: (slug) => toggleListSlug("bestsellers", slug),
          maxCount: 8,
        })}
      </SectionCard>

      {/* #This Week Special */}
      <SectionCard
        title="8. #This Week Special (Select up to 3 Products)"
        subtitle="Pick 1, 2, or 3 weekly special products."
        enabled={draft.weekSpecial?.enabled !== false}
        onToggle={() =>
          updateSection("weekSpecial", {
            enabled: draft.weekSpecial?.enabled === false,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.weekSpecial?.title || ""}
              onChange={(e) =>
                updateSection("weekSpecial", { title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Order Button Text</label>
            <input
              className="input"
              value={draft.weekSpecial?.buttonText || ""}
              onChange={(e) =>
                updateSection("weekSpecial", { buttonText: e.target.value })
              }
            />
          </div>
        </div>
        {renderSpotlightPicker("weekSpecial", "Auto: 2nd product")}
      </SectionCard>

      {/* #This Month's Special */}
      <SectionCard
        title="9. #This Month's Special (Select up to 3 Products)"
        subtitle="Pick 1, 2, or 3 monthly special products."
        enabled={draft.monthSpecial?.enabled !== false}
        onToggle={() =>
          updateSection("monthSpecial", {
            enabled: draft.monthSpecial?.enabled === false,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.monthSpecial?.title || ""}
              onChange={(e) =>
                updateSection("monthSpecial", { title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Order Button Text</label>
            <input
              className="input"
              value={draft.monthSpecial?.buttonText || ""}
              onChange={(e) =>
                updateSection("monthSpecial", { buttonText: e.target.value })
              }
            />
          </div>
        </div>
        {renderSpotlightPicker("monthSpecial", "Auto: 3rd product")}
      </SectionCard>

      {/* New Arrival Grid + 5 Video Reels */}
      <SectionCard
        title="10. New Arrival (Product Grid & 5 Video Reels)"
        subtitle="4-column New Arrival product grid plus up to 5 vertical product video reels below it."
        enabled={draft.newArrival?.enabled !== false}
        onToggle={() =>
          updateSection("newArrival", {
            enabled: draft.newArrival?.enabled === false,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Section Heading</label>
            <input
              className="input"
              value={draft.newArrival?.title || ""}
              onChange={(e) =>
                updateSection("newArrival", { title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Bottom Link Text</label>
            <input
              className="input"
              value={draft.newArrival?.linkText || ""}
              onChange={(e) =>
                updateSection("newArrival", { linkText: e.target.value })
              }
            />
          </div>
        </div>
        {renderCategorizedProductPicker({
          filterKey: "grid-newArrival",
          labelText: `Choose Products (${(draft.newArrival?.productSlugs || []).length} selected — leave empty for Auto)`,
          selectedSlugs: Array.isArray(draft.newArrival?.productSlugs)
            ? draft.newArrival.productSlugs
            : [],
          onToggle: (slug) => toggleListSlug("newArrival", slug),
        })}

        <div
          style={{
            marginTop: 14,
            paddingTop: 14,
            borderTop: "1px solid var(--line)",
          }}
        >
          {renderReelEditor(
            "newArrival",
            "videoReels",
            "New Arrival Video Reels",
            "Add up to 5 vertical videos (YouTube Shorts / .mp4 URL or upload) with a linked product & Add to Cart button.",
          )}
        </div>
      </SectionCard>

      {/* Bottom Video Reels Section (End of Homepage) */}
      <SectionCard
        title="11. Bottom Video Reels (5 Videos — Page End)"
        subtitle="Shows 5 vertical video cards with Add to Cart buttons right at the bottom of your website (above Footer)."
        enabled={draft.bottomVideos?.enabled === true}
        onToggle={() =>
          updateSection("bottomVideos", {
            enabled: draft.bottomVideos?.enabled !== true,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Optional Heading</label>
            <input
              className="input"
              placeholder="e.g. Watch & Shop"
              value={draft.bottomVideos?.title || ""}
              onChange={(e) =>
                updateSection("bottomVideos", { title: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Optional Eyebrow</label>
            <input
              className="input"
              placeholder="e.g. Customer Reels"
              value={draft.bottomVideos?.eyebrow || ""}
              onChange={(e) =>
                updateSection("bottomVideos", { eyebrow: e.target.value })
              }
            />
          </div>
        </div>
        {renderReelEditor(
          "bottomVideos",
          "reels",
          "Bottom Page Video Reels",
          "Add up to 5 vertical videos shown at the bottom of the homepage above Footer.",
        )}
      </SectionCard>

      {/* Specials (Extra) */}
      <SectionCard
        title="Nowdays Special Section (Optional Extra)"
        subtitle="Hidden by default now that Today / Week / Month spotlights are active."
        enabled={draft.specials?.enabled === true}
        onToggle={() =>
          updateSection("specials", { enabled: !draft.specials?.enabled })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Eyebrow</label>
            <input
              className="input"
              value={draft.specials?.eyebrow || ""}
              onChange={(e) => updateSection("specials", { eyebrow: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Section Title</label>
            <input
              className="input"
              value={draft.specials?.title || ""}
              onChange={(e) => updateSection("specials", { title: e.target.value })}
            />
          </div>
        </div>
        <div className="field">
          <label>Subtitle</label>
          <input
            className="input"
            value={draft.specials?.subtitle || ""}
            onChange={(e) => updateSection("specials", { subtitle: e.target.value })}
          />
        </div>
        <div className="field">
          <label>Right Link Text</label>
          <input
            className="input"
            value={draft.specials?.linkText || ""}
            onChange={(e) => updateSection("specials", { linkText: e.target.value })}
          />
        </div>
      </SectionCard>
        </>
      )}

      {activeGroup === "story" && (
        <>
      {/* Our Story */}
      <SectionCard
        title="8. Our Story Banner (Black Section)"
        subtitle="Dark 'Why We Started This' section."
        enabled={draft.story?.enabled !== false}
        onToggle={() =>
          updateSection("story", { enabled: !draft.story?.enabled })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Eyebrow</label>
            <input
              className="input"
              value={draft.story?.eyebrow || ""}
              onChange={(e) => updateSection("story", { eyebrow: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.story?.title || ""}
              onChange={(e) => updateSection("story", { title: e.target.value })}
            />
          </div>
        </div>
        <div className="field">
          <label>Story Paragraph</label>
          <textarea
            className="textarea"
            rows={3}
            value={draft.story?.copy || ""}
            onChange={(e) => updateSection("story", { copy: e.target.value })}
          />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Button Text</label>
            <input
              className="input"
              value={draft.story?.buttonText || ""}
              onChange={(e) =>
                updateSection("story", { buttonText: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Button Link</label>
            <input
              className="input"
              value={draft.story?.buttonLink || ""}
              onChange={(e) =>
                updateSection("story", { buttonLink: e.target.value })
              }
            />
          </div>
        </div>
      </SectionCard>

      {/* Build Your Routine */}
      <SectionCard
        title="9. Build Your Routine Section"
        subtitle="4 numbered steps (Cleanse, Exfoliate, Protect, Hydrate)."
        enabled={draft.routine?.enabled !== false}
        onToggle={() =>
          updateSection("routine", { enabled: !draft.routine?.enabled })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Eyebrow</label>
            <input
              className="input"
              value={draft.routine?.eyebrow || ""}
              onChange={(e) =>
                updateSection("routine", { eyebrow: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.routine?.title || ""}
              onChange={(e) =>
                updateSection("routine", { title: e.target.value })
              }
            />
          </div>
        </div>
        {routineSteps.map((st, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "70px 1fr 1.4fr auto",
              gap: 8,
              alignItems: "center",
            }}
          >
            <input
              className="input"
              value={st.step || ""}
              placeholder="01"
              onChange={(e) => {
                const next = routineSteps.map((item, i) =>
                  i === idx ? { ...item, step: e.target.value } : item,
                );
                updateSection("routine", { steps: next });
              }}
            />
            <input
              className="input"
              value={st.title || ""}
              placeholder="Step Title"
              onChange={(e) => {
                const next = routineSteps.map((item, i) =>
                  i === idx ? { ...item, title: e.target.value } : item,
                );
                updateSection("routine", { steps: next });
              }}
            />
            <input
              className="input"
              value={st.detail || ""}
              placeholder="Step Detail"
              onChange={(e) => {
                const next = routineSteps.map((item, i) =>
                  i === idx ? { ...item, detail: e.target.value } : item,
                );
                updateSection("routine", { steps: next });
              }}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                updateSection("routine", {
                  steps: routineSteps.filter((_, i) => i !== idx),
                })
              }
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-outline btn-sm"
          style={{ width: "fit-content" }}
          onClick={() =>
            updateSection("routine", {
              steps: [
                ...routineSteps,
                {
                  step: String(routineSteps.length + 1).padStart(2, "0"),
                  title: "New Step",
                  detail: "Step description",
                },
              ],
            })
          }
        >
          + Add Step
        </button>
      </SectionCard>
        </>
      )}

      {activeGroup === "reviews" && (
        <>
      <div className="panel" style={{ padding: 14, borderLeft: "4px solid #800020", background: "#f6f8fb" }}>
        <p className="form-note" style={{ margin: 0, color: "#142D4E", fontWeight: 600 }}>
          ⭐ All Rating &amp; Review controls (ON/OFF, Approvals, Rating Page Text &amp; Review Cards) have moved to the top <strong>⭐ Ratings</strong> tab.
        </p>
      </div>

      {/* Ingredients / Formulas */}
      <SectionCard
        title="11. Formulas / Ingredients (What's Inside Matters)"
        subtitle="Edit heading, hide section, or add/edit/delete ingredient cards."
        enabled={draft.ingredientsSection?.enabled !== false}
        onToggle={() =>
          updateSection("ingredientsSection", {
            enabled: !draft.ingredientsSection?.enabled,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Eyebrow</label>
            <input
              className="input"
              value={draft.ingredientsSection?.eyebrow || ""}
              onChange={(e) =>
                updateSection("ingredientsSection", { eyebrow: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.ingredientsSection?.title || ""}
              onChange={(e) =>
                updateSection("ingredientsSection", { title: e.target.value })
              }
            />
          </div>
        </div>
        {activeIngredients.map((ing, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 2fr auto",
              gap: 8,
              alignItems: "center",
            }}
          >
            <input
              className="input"
              placeholder="Ingredient Name"
              value={ing.name || ""}
              onChange={(e) => updateIngredient(idx, { name: e.target.value })}
            />
            <input
              className="input"
              placeholder="Short description"
              value={ing.description || ""}
              onChange={(e) =>
                updateIngredient(idx, { description: e.target.value })
              }
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => removeIngredient(idx)}
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-outline btn-sm"
          style={{ width: "fit-content" }}
          onClick={addIngredient}
        >
          + Add Ingredient
        </button>
      </SectionCard>

      {/* Bottom CTA */}
      <SectionCard
        title="12. Bottom CTA / Help Section (Above Footer)"
        subtitle="Edit heading, buttons, and right-side highlight cards."
        enabled={draft.cta?.enabled !== false}
        onToggle={() => updateSection("cta", { enabled: !draft.cta?.enabled })}
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Eyebrow</label>
            <input
              className="input"
              value={draft.cta?.eyebrow || ""}
              onChange={(e) => updateSection("cta", { eyebrow: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Heading</label>
            <input
              className="input"
              value={draft.cta?.title || ""}
              onChange={(e) => updateSection("cta", { title: e.target.value })}
            />
          </div>
        </div>
        <div className="field">
          <label>Subtitle</label>
          <textarea
            className="textarea"
            rows={2}
            value={draft.cta?.subtitle || ""}
            onChange={(e) => updateSection("cta", { subtitle: e.target.value })}
          />
        </div>
        <div className="form-grid-2">
          <input
            className="input"
            placeholder="Primary Button Text"
            value={draft.cta?.primaryBtnText || ""}
            onChange={(e) =>
              updateSection("cta", { primaryBtnText: e.target.value })
            }
          />
          <input
            className="input"
            placeholder="Secondary Button Text"
            value={draft.cta?.secondaryBtnText || ""}
            onChange={(e) =>
              updateSection("cta", { secondaryBtnText: e.target.value })
            }
          />
        </div>
        <strong style={{ fontSize: 13 }}>Right Side Info Cards</strong>
        {ctaCards.map((card, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1.6fr auto",
              gap: 8,
            }}
          >
            <input
              className="input"
              placeholder="Card Title"
              value={card.title || ""}
              onChange={(e) => {
                const next = ctaCards.map((c, i) =>
                  i === idx ? { ...c, title: e.target.value } : c,
                );
                updateSection("cta", { cards: next });
              }}
            />
            <input
              className="input"
              placeholder="Card Text"
              value={card.text || ""}
              onChange={(e) => {
                const next = ctaCards.map((c, i) =>
                  i === idx ? { ...c, text: e.target.value } : c,
                );
                updateSection("cta", { cards: next });
              }}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                updateSection("cta", {
                  cards: ctaCards.filter((_, i) => i !== idx),
                })
              }
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-outline btn-sm"
          style={{ width: "fit-content" }}
          onClick={() =>
            updateSection("cta", {
              cards: [...ctaCards, { title: "New Info", text: "Details here." }],
            })
          }
        >
          + Add Info Card
        </button>
      </SectionCard>
        </>
      )}

      {activeGroup === "shop" && (
        <>
      <SectionCard
        title="Our Products Page — Header, Categories, Filter, Sort & Pages"
        subtitle="Customize everything shown on the /products (Our Products) page."
        enabled={draft.productsPage?.enabled !== false}
        onToggle={() =>
          updateSection("productsPage", {
            enabled: draft.productsPage?.enabled === false,
          })
        }
      >
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="se-pp-eyebrow">Eyebrow (Small Top Text)</label>
            <input
              id="se-pp-eyebrow"
              className="input"
              placeholder="Shop"
              value={draft.productsPage?.eyebrow ?? ""}
              onChange={(e) =>
                updateSection("productsPage", { eyebrow: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="se-pp-title">Page Heading</label>
            <input
              id="se-pp-title"
              className="input"
              placeholder="Our Products"
              value={draft.productsPage?.title ?? ""}
              onChange={(e) =>
                updateSection("productsPage", { title: e.target.value })
              }
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="se-pp-sub">Subtitle</label>
          <input
            id="se-pp-sub"
            className="input"
            placeholder="Simple, effective essentials for your everyday routine — browse by category."
            value={draft.productsPage?.subtitle ?? ""}
            onChange={(e) =>
              updateSection("productsPage", { subtitle: e.target.value })
            }
          />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="se-pp-catstyle">Category Pills Style</label>
            <select
              id="se-pp-catstyle"
              className="select"
              value={draft.productsPage?.categoryBarStyle || "scroll"}
              onChange={(e) =>
                updateSection("productsPage", { categoryBarStyle: e.target.value })
              }
            >
              <option value="scroll">Horizontal Scroll (1 Clean Row)</option>
              <option value="wrap">Multi-Row Wrap (All Visible)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="se-pp-perpage">Products Per Page (Pagination)</label>
            <select
              id="se-pp-perpage"
              className="select"
              value={String(draft.productsPage?.perPage ?? 12)}
              onChange={(e) =>
                updateSection("productsPage", { perPage: Number(e.target.value) })
              }
            >
              <option value="8">8 Products / Page</option>
              <option value="12">12 Products / Page</option>
              <option value="16">16 Products / Page</option>
              <option value="24">24 Products / Page</option>
              <option value="0">Show All (No Pagination)</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.productsPage?.showCategories !== false}
              onChange={(e) =>
                updateSection("productsPage", { showCategories: e.target.checked })
              }
            />
            Show Category Pills Bar
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.productsPage?.showToolbar !== false}
              onChange={(e) =>
                updateSection("productsPage", { showToolbar: e.target.checked })
              }
            />
            Show Filter (Availability, Price) &amp; Sort Bar
          </label>
          <a
            href="/products"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
            style={{ marginLeft: "auto" }}
          >
            Preview Our Products Page ↗
          </a>
        </div>
      </SectionCard>
        </>
      )}

      {activeGroup === "product" && (
        <>
      {/* Product Detail Page Default Headings */}
      <SectionCard
        title="Product Detail Page Headings (All Products Default)"
        subtitle="Default section names and Hide/Show toggles for ALL products. Empty sections also auto-hide automatically!"
      >
        <div
          className="field"
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 10,
            border: "1px solid #cbd5e1",
            background: "#f8fafc",
          }}
        >
          <label htmlFor="se-highlight-style" style={{ fontWeight: 700, color: "#142D4E" }}>
            Product Highlights Marker Style (✓ / • / 1, 2, 3)
          </label>
          <select
            id="se-highlight-style"
            className="select"
            value={draft.productPageLabels?.highlightStyle || "check"}
            onChange={(e) =>
              updateSection("productPageLabels", { highlightStyle: e.target.value })
            }
          >
            <option value="check">✓ Checkmark (✓ Point 1, ✓ Point 2)</option>
            <option value="bullet">• Bullet Point (• Point 1, • Point 2)</option>
            <option value="number">1. 2. 3. Numbered List (1. Point 1, 2. Point 2)</option>
            <option value="star">★ Star (★ Point 1, ★ Point 2)</option>
            <option value="arrow">→ Arrow (→ Point 1, → Point 2)</option>
            <option value="none">None (Plain Text Without Symbol)</option>
          </select>
        </div>
        {[
          {
            label: "Why You'll Love It / Key Benefits",
            hideKey: "hideBenefits",
            eyeHideKey: "hideBenefitsEyebrow",
            titleHideKey: "hideBenefitsTitle",
            eyeKey: "benefitsEyebrow",
            titleKey: "benefitsTitle",
            eyeLabel: "Benefits Eyebrow",
            titleLabel: "Benefits Heading",
          },
          {
            label: "What's Inside / Key Ingredients",
            hideKey: "hideIngredients",
            eyeHideKey: "hideIngredientsEyebrow",
            titleHideKey: "hideIngredientsTitle",
            eyeKey: "ingredientsEyebrow",
            titleKey: "ingredientsTitle",
            eyeLabel: "Ingredients Eyebrow",
            titleLabel: "Ingredients Heading",
          },
          {
            label: "Your Ritual / How to Use",
            hideKey: "hideHowToUse",
            eyeHideKey: "hideHowToUseEyebrow",
            titleHideKey: "hideHowToUseTitle",
            eyeKey: "howToUseEyebrow",
            titleKey: "howToUseTitle",
            eyeLabel: "How to Use Eyebrow",
            titleLabel: "How to Use Heading",
          },
          {
            label: "Product Description / Specifications",
            hideKey: "hideDescription",
            eyeHideKey: "hideDescriptionTitle",
            titleHideKey: "hideSpecsTitle",
            eyeKey: "descriptionTitle",
            titleKey: "specsTitle",
            eyeLabel: "Description Heading",
            titleLabel: "Specifications Heading",
          },
          {
            label: "Reviews / What Our Customers Say",
            hideKey: "hideReviews",
            eyeHideKey: "hideReviewsEyebrow",
            titleHideKey: "hideReviewsTitle",
            eyeKey: "reviewsEyebrow",
            titleKey: "reviewsTitle",
            eyeLabel: "Reviews Eyebrow",
            titleLabel: "Reviews Heading",
          },
        ].map((row) => {
          const isHidden = Boolean(draft.productPageLabels?.[row.hideKey]);
          const eyeHidden = Boolean(draft.productPageLabels?.[row.eyeHideKey]);
          const titleHidden = Boolean(draft.productPageLabels?.[row.titleHideKey]);
          return (
            <div
              key={row.hideKey}
              style={{
                border: "1px solid var(--line)",
                borderRadius: 6,
                padding: 12,
                background: isHidden ? "#f9fafb" : "#FFFFFF",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <strong
                  style={{
                    fontSize: 13,
                    color: isHidden ? "var(--mute)" : "var(--ink)",
                    textDecoration: isHidden ? "line-through" : "none",
                  }}
                >
                  {row.label}
                </strong>
                <button
                  type="button"
                  className={`btn btn-sm ${isHidden ? "btn-outline" : "btn-primary"}`}
                  style={{ minWidth: 112 }}
                  onClick={() =>
                    updateSection("productPageLabels", {
                      [row.hideKey]: !isHidden,
                    })
                  }
                >
                  {isHidden ? "Section Off" : "Section On ✓"}
                </button>
              </div>
              {!isHidden && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                    <div className="field" style={{ flex: 1, minWidth: 0 }}>
                      <label>{row.eyeLabel}</label>
                      <input
                        className="input"
                        disabled={eyeHidden}
                        style={{ opacity: eyeHidden ? 0.5 : 1 }}
                        value={draft.productPageLabels?.[row.eyeKey] || ""}
                        onChange={(e) =>
                          updateSection("productPageLabels", {
                            [row.eyeKey]: e.target.value,
                          })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${eyeHidden ? "btn-outline" : "btn-primary"}`}
                      style={{ minWidth: 84, flexShrink: 0 }}
                      onClick={() =>
                        updateSection("productPageLabels", {
                          [row.eyeHideKey]: !eyeHidden,
                        })
                      }
                    >
                      {eyeHidden ? "Hidden" : "Show ✓"}
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                    <div className="field" style={{ flex: 1, minWidth: 0 }}>
                      <label>{row.titleLabel}</label>
                      <input
                        className="input"
                        disabled={titleHidden}
                        style={{ opacity: titleHidden ? 0.5 : 1 }}
                        value={draft.productPageLabels?.[row.titleKey] || ""}
                        onChange={(e) =>
                          updateSection("productPageLabels", {
                            [row.titleKey]: e.target.value,
                          })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${titleHidden ? "btn-outline" : "btn-primary"}`}
                      style={{ minWidth: 84, flexShrink: 0 }}
                      onClick={() =>
                        updateSection("productPageLabels", {
                          [row.titleHideKey]: !titleHidden,
                        })
                      }
                    >
                      {titleHidden ? "Hidden" : "Show ✓"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </SectionCard>
        </>
      )}

      {activeGroup === "checkout" && (
        <>
      {/* Checkout Page Editor */}
      <SectionCard
        title="Checkout Page Editor (Contact, Address & Payment)"
        subtitle="Edit headings, placeholders, Email optional/required/hide, Landmark, Notes, COD & Online Payment options."
      >
        <div className="form-grid-2">
          <div className="field">
            <label>Page Eyebrow</label>
            <input
              className="input"
              value={draft.checkoutPage?.eyebrow || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { eyebrow: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Page Title</label>
            <input
              className="input"
              value={draft.checkoutPage?.title || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { title: e.target.value })
              }
            />
          </div>
        </div>
        <div className="field">
          <label>Page Subtitle</label>
          <input
            className="input"
            value={draft.checkoutPage?.subtitle || ""}
            onChange={(e) =>
              updateSection("checkoutPage", { subtitle: e.target.value })
            }
          />
        </div>

        <strong style={{ fontSize: 13, marginTop: 6 }}>1. Contact Details</strong>
        <div className="field">
          <label>Section Heading</label>
          <input
            className="input"
            value={draft.checkoutPage?.contactHeading || ""}
            onChange={(e) =>
              updateSection("checkoutPage", { contactHeading: e.target.value })
            }
          />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Full Name Label</label>
            <input
              className="input"
              value={draft.checkoutPage?.fullNameLabel || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { fullNameLabel: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Full Name Placeholder</label>
            <input
              className="input"
              value={draft.checkoutPage?.fullNamePlaceholder || ""}
              onChange={(e) =>
                updateSection("checkoutPage", {
                  fullNamePlaceholder: e.target.value,
                })
              }
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 13 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.checkoutPage?.showEmail !== false}
              onChange={(e) =>
                updateSection("checkoutPage", { showEmail: e.target.checked })
              }
            />
            Show Email Field
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={Boolean(draft.checkoutPage?.emailRequired)}
              onChange={(e) =>
                updateSection("checkoutPage", { emailRequired: e.target.checked })
              }
            />
            Make Email Required
          </label>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Email Label</label>
            <input
              className="input"
              value={draft.checkoutPage?.emailLabel || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { emailLabel: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Email Placeholder</label>
            <input
              className="input"
              value={draft.checkoutPage?.emailPlaceholder || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { emailPlaceholder: e.target.value })
              }
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Mobile Label</label>
            <input
              className="input"
              value={draft.checkoutPage?.phoneLabel || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { phoneLabel: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Mobile Placeholder</label>
            <input
              className="input"
              value={draft.checkoutPage?.phonePlaceholder || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { phonePlaceholder: e.target.value })
              }
            />
          </div>
        </div>

        <strong style={{ fontSize: 13, marginTop: 6 }}>2. Shipping Address</strong>
        <div className="field">
          <label>Section Heading</label>
          <input
            className="input"
            value={draft.checkoutPage?.addressHeading || ""}
            onChange={(e) =>
              updateSection("checkoutPage", { addressHeading: e.target.value })
            }
          />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Address Label</label>
            <input
              className="input"
              value={draft.checkoutPage?.streetLabel || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { streetLabel: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Address Placeholder</label>
            <input
              className="input"
              value={draft.checkoutPage?.streetPlaceholder || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { streetPlaceholder: e.target.value })
              }
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 13 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.checkoutPage?.showLandmark !== false}
              onChange={(e) =>
                updateSection("checkoutPage", { showLandmark: e.target.checked })
              }
            />
            Show Landmark Field
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.checkoutPage?.showNotes !== false}
              onChange={(e) =>
                updateSection("checkoutPage", { showNotes: e.target.checked })
              }
            />
            Show Delivery Notes Field
          </label>
        </div>
        <div className="field">
          <label>Allowed States in Dropdown (1 state per line — default: Gujarat only)</label>
          <textarea
            className="textarea"
            rows={3}
            placeholder={"Gujarat\nMaharashtra\nRajasthan"}
            value={(Array.isArray(draft.checkoutPage?.allowedStates) &&
            draft.checkoutPage.allowedStates.length > 0
              ? draft.checkoutPage.allowedStates
              : ["Gujarat"]
            ).join("\n")}
            onChange={(e) =>
              updateSection("checkoutPage", {
                allowedStates: e.target.value.split("\n"),
              })
            }
          />
          <p className="form-note" style={{ margin: "4px 0 0" }}>
            Add another state on a new line whenever you want to enable delivery there.
          </p>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>PIN Code Label</label>
            <input
              className="input"
              value={draft.checkoutPage?.pincodeLabel || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { pincodeLabel: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>PIN Code Placeholder</label>
            <input
              className="input"
              value={draft.checkoutPage?.pincodePlaceholder || ""}
              onChange={(e) =>
                updateSection("checkoutPage", {
                  pincodePlaceholder: e.target.value,
                })
              }
            />
          </div>
        </div>

        <strong style={{ fontSize: 13, marginTop: 6 }}>3. Payment Methods</strong>
        <div className="form-grid-2">
          <div className="field">
            <label>Payment Heading</label>
            <input
              className="input"
              value={draft.checkoutPage?.paymentHeading || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { paymentHeading: e.target.value })
              }
            />
          </div>
          <div className="field" style={{ justifyContent: "flex-end" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={draft.checkoutPage?.showDemoBadge !== false}
                onChange={(e) =>
                  updateSection("checkoutPage", { showDemoBadge: e.target.checked })
                }
              />
              Show &ldquo;Test / Demo Mode&rdquo; badge
            </label>
          </div>
        </div>

        <div style={{ border: "1px solid var(--line)", borderRadius: 6, padding: 12, background: "var(--surface)", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 13 }}>Cash on Delivery (COD)</strong>
            <button
              type="button"
              className={`btn btn-sm ${draft.checkoutPage?.codEnabled !== false ? "btn-primary" : "btn-outline"}`}
              onClick={() =>
                updateSection("checkoutPage", {
                  codEnabled: draft.checkoutPage?.codEnabled === false,
                })
              }
            >
              {draft.checkoutPage?.codEnabled !== false ? "Enabled ✓" : "Hidden"}
            </button>
          </div>
          <div className="form-grid-2">
            <input
              className="input"
              placeholder="COD Title"
              value={draft.checkoutPage?.codTitle || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { codTitle: e.target.value })
              }
            />
            <input
              className="input"
              placeholder="Fee text (e.g. ₹0 Fee)"
              value={draft.checkoutPage?.codFeeText || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { codFeeText: e.target.value })
              }
            />
          </div>
          <input
            className="input"
            placeholder="COD Description"
            value={draft.checkoutPage?.codDesc || ""}
            onChange={(e) =>
              updateSection("checkoutPage", { codDesc: e.target.value })
            }
          />
        </div>

        <div style={{ border: "1px solid var(--line)", borderRadius: 6, padding: 12, background: "var(--surface)", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 13 }}>Online Payment (UPI / Card / Net Banking)</strong>
            <button
              type="button"
              className={`btn btn-sm ${draft.checkoutPage?.onlineEnabled !== false ? "btn-primary" : "btn-outline"}`}
              onClick={() =>
                updateSection("checkoutPage", {
                  onlineEnabled: draft.checkoutPage?.onlineEnabled === false,
                })
              }
            >
              {draft.checkoutPage?.onlineEnabled !== false ? "Enabled ✓" : "Hidden"}
            </button>
          </div>
          <div className="form-grid-2">
            <input
              className="input"
              placeholder="Online Payment Title"
              value={draft.checkoutPage?.onlineTitle || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { onlineTitle: e.target.value })
              }
            />
            <input
              className="input"
              placeholder="Right Badge (e.g. Instant Confirmation)"
              value={draft.checkoutPage?.onlineBadgeText || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { onlineBadgeText: e.target.value })
              }
            />
          </div>
          <input
            className="input"
            placeholder="Online Payment Description"
            value={draft.checkoutPage?.onlineDesc || ""}
            onChange={(e) =>
              updateSection("checkoutPage", { onlineDesc: e.target.value })
            }
          />
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label>Order Summary Title</label>
            <input
              className="input"
              value={draft.checkoutPage?.summaryHeading || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { summaryHeading: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>COD Button Text</label>
            <input
              className="input"
              value={draft.checkoutPage?.codButtonPrefix || ""}
              onChange={(e) =>
                updateSection("checkoutPage", { codButtonPrefix: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Online Pay Button Text</label>
            <input
              className="input"
              value={draft.checkoutPage?.onlineButtonPrefix || ""}
              onChange={(e) =>
                updateSection("checkoutPage", {
                  onlineButtonPrefix: e.target.value,
                })
              }
            />
          </div>
        </div>

        <strong style={{ fontSize: 13, marginTop: 6 }}>
          Top Trust Banner &amp; Countdown Timer (Checkout Page)
        </strong>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 13 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.checkoutPage?.showTopTrustBox !== false}
              onChange={(e) =>
                updateSection("checkoutPage", { showTopTrustBox: e.target.checked })
              }
            />
            Show Top Highlight Banner
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={draft.checkoutPage?.showCountdownTimer !== false}
              onChange={(e) =>
                updateSection("checkoutPage", { showCountdownTimer: e.target.checked })
              }
            />
            Show Countdown Timer Box
          </label>
        </div>
        <div className="field">
          <label>Top Highlight Banner Text</label>
          <input
            className="input"
            value={
              draft.checkoutPage?.topBannerText ??
              "એક વખત Order કરો સાહેબ ,અમારી સર્વિસ ના ચાહક બની જશો. 💯"
            }
            onChange={(e) =>
              updateSection("checkoutPage", { topBannerText: e.target.value })
            }
          />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Top Subtext (under highlight)</label>
            <input
              className="input"
              value={
                draft.checkoutPage?.topBannerSubtext ??
                "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏"
              }
              onChange={(e) =>
                updateSection("checkoutPage", { topBannerSubtext: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Trust Line Above Order Button</label>
            <input
              className="input"
              value={
                draft.checkoutPage?.buttonTrustText ??
                "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏"
              }
              onChange={(e) =>
                updateSection("checkoutPage", { buttonTrustText: e.target.value })
              }
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Countdown Timer Title</label>
            <input
              className="input"
              value={draft.checkoutPage?.countdownTitle ?? "Hurry! sale ends in"}
              onChange={(e) =>
                updateSection("checkoutPage", { countdownTitle: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Countdown Minutes</label>
            <input
              type="number"
              min="1"
              max="120"
              className="input"
              value={draft.checkoutPage?.countdownMinutes ?? 10}
              onChange={(e) =>
                updateSection("checkoutPage", {
                  countdownMinutes: Number(e.target.value) || 10,
                })
              }
            />
          </div>
        </div>

        <strong style={{ fontSize: 13, marginTop: 6 }}>Order Confirmed / Success Page</strong>
        <div className="form-grid-2">
          <div className="field">
            <label>Estimated Delivery Text (leave empty to hide)</label>
            <input
              className="input"
              placeholder="3–5 business days"
              value={draft.checkoutPage?.estimatedDeliveryText ?? "3–5 business days"}
              onChange={(e) =>
                updateSection("checkoutPage", {
                  estimatedDeliveryText: e.target.value,
                })
              }
            />
          </div>
          <div className="field">
            <label>COD Thank You Message (with Logo)</label>
            <input
              className="input"
              placeholder="Thank you for choosing our Majama Amdavad!"
              value={
                draft.checkoutPage?.codThankYouText ??
                "Thank you for choosing our Majama Amdavad!"
              }
              onChange={(e) =>
                updateSection("checkoutPage", {
                  codThankYouText: e.target.value,
                })
              }
            />
          </div>
          <div className="field">
            <label>COD Delivery Instruction Subtext (Use {"{amount}"} for order total)</label>
            <input
              className="input"
              placeholder="Please keep {amount} ready (Cash / UPI) at the time of delivery."
              value={
                draft.checkoutPage?.codThankYouSubtext ??
                "Please keep {amount} ready (Cash / UPI) at the time of delivery."
              }
              onChange={(e) =>
                updateSection("checkoutPage", {
                  codThankYouSubtext: e.target.value,
                })
              }
            />
          </div>
        </div>
      </SectionCard>
        </>
      )}

      {activeGroup === "footer" && (
        <>
      {/* Footer */}
      <SectionCard
        title="13. Footer Settings"
        subtitle="Edit footer tagline, email, phone, social links, and copyright text."
        enabled={draft.footer?.enabled !== false}
        onToggle={() =>
          updateSection("footer", { enabled: !draft.footer?.enabled })
        }
      >
        <div className="field">
          <label>Footer Tagline</label>
          <input
            className="input"
            value={draft.footer?.tagline || ""}
            onChange={(e) => updateSection("footer", { tagline: e.target.value })}
          />
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Shop Address Heading</label>
            <input
              className="input"
              placeholder="Our Shop Address"
              value={draft.footer?.addressTitle || ""}
              onChange={(e) =>
                updateSection("footer", { addressTitle: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Shop Address (multi-line)</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Shop No..., Landmark, City - Pincode"
              value={draft.footer?.address || ""}
              onChange={(e) =>
                updateSection("footer", { address: e.target.value })
              }
            />
          </div>
        </div>
        <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 10px" }}>
          Leave any social link blank to disable its redirect. Paste your own account URL below to connect that icon.
        </p>
        <div className="form-grid-2">
          <div className="field">
            <label>Facebook Link (Optional)</label>
            <input
              className="input"
              placeholder="https://facebook.com/yourpage"
              value={draft.footer?.facebook || ""}
              onChange={(e) =>
                updateSection("footer", { facebook: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>YouTube Link (Optional)</label>
            <input
              className="input"
              placeholder="https://youtube.com/@yourchannel"
              value={draft.footer?.youtube || ""}
              onChange={(e) =>
                updateSection("footer", { youtube: e.target.value })
              }
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Email</label>
            <input
              className="input"
              placeholder="your@email.com"
              value={draft.footer?.email || ""}
              onChange={(e) => updateSection("footer", { email: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Phone Number</label>
            <input
              className="input"
              value={draft.footer?.phone || ""}
              onChange={(e) => updateSection("footer", { phone: e.target.value })}
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>WhatsApp Link</label>
            <input
              className="input"
              placeholder="https://wa.me/91XXXXXXXXXX"
              value={draft.footer?.whatsapp || ""}
              onChange={(e) =>
                updateSection("footer", { whatsapp: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Instagram Link</label>
            <input
              className="input"
              placeholder="https://instagram.com/yourhandle"
              value={draft.footer?.instagram || ""}
              onChange={(e) =>
                updateSection("footer", { instagram: e.target.value })
              }
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Copyright Text</label>
            <input
              className="input"
              value={draft.footer?.copyrightText || ""}
              onChange={(e) =>
                updateSection("footer", { copyrightText: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Made in India Text</label>
            <input
              className="input"
              value={draft.footer?.madeInIndiaText || ""}
              onChange={(e) =>
                updateSection("footer", { madeInIndiaText: e.target.value })
              }
            />
          </div>
        </div>
        <div className="form-grid-2">
          <div className="field">
            <label>Subscribe Placeholder Text</label>
            <input
              className="input"
              placeholder="Enter email for product catalog & offers..."
              value={draft.footer?.subscribePlaceholder || ""}
              onChange={(e) =>
                updateSection("footer", { subscribePlaceholder: e.target.value })
              }
            />
          </div>
          <div className="field">
            <label>Subscribe Button Text</label>
            <input
              className="input"
              placeholder="Subscribe →"
              value={draft.footer?.subscribeButtonText || ""}
              onChange={(e) =>
                updateSection("footer", { subscribeButtonText: e.target.value })
              }
            />
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 6 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={draft.footer?.showSubscribe !== false}
              onChange={(e) =>
                updateSection("footer", { showSubscribe: e.target.checked })
              }
            />
            Show Subscribe Email Box in Footer
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={draft.footer?.showBottomLinks !== false}
              onChange={(e) =>
                updateSection("footer", { showBottomLinks: e.target.checked })
              }
            />
            Show Policy Links (Privacy / Terms / Contact)
          </label>
        </div>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={draft.footer?.showMadeInIndia !== false}
            onChange={(e) =>
              updateSection("footer", { showMadeInIndia: e.target.checked })
            }
          />
          Show India Flag &amp; &ldquo;Made in India&rdquo; badge
        </label>
      </SectionCard>
        </>
      )}

      {/* Bottom Save */}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button type="button" className="btn btn-outline" onClick={handleReset}>
          Reset Default
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          Save All Changes
        </button>
      </div>
        </div>
      </div>

      <VideoClipStudioModal
        open={Boolean(studioTarget)}
        onClose={() => setStudioTarget(null)}
        onApplyVideo={(dataUrl) => {
          if (!studioTarget) return;
          updateReelList(studioTarget.sectionKey, studioTarget.listField, studioTarget.idx, {
            videoUrl: dataUrl,
          });
        }}
      />
    </div>
  );
}
