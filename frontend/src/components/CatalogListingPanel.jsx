import { useState } from "react";
import { api } from "../api.js";
import { formatINR } from "../data/siteConfig.js";
import { saveSiteSettings, useSiteSettings } from "../hooks/useSiteSettings.js";

function compressVariantImage(file, maxSize = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function makeShortSlug(text) {
  const cleaned = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 48).replace(/-$/g, "") || `product-${Math.random().toString(36).slice(2, 6)}`;
}

const DEFAULT_COLORS = [
  { color: "Brown", hex: "#6b3e2e" },
  { color: "Pink", hex: "#d9468f" },
  { color: "Grey", hex: "#6b7280" },
  { color: "Green", hex: "#65a30d" },
  { color: "Blue", hex: "#1d4ed8" },
  { color: "Maroon", hex: "#800020" },
  { color: "Navy", hex: "#142D4E" },
  { color: "Black", hex: "#111827" },
];

function createEmptyVariant(index, base = {}) {
  const preset = DEFAULT_COLORS[index % DEFAULT_COLORS.length];
  return {
    id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    color: preset.color,
    colorHex: preset.hex,
    size: base.size || "Standard",
    price: base.price || "",
    originalPrice: base.originalPrice || "",
    stock: base.stock || "50",
    sku: "",
    images: [],
  };
}

export default function CatalogListingPanel({
  token,
  categories = [],
  onProductsCreated,
  onNotice,
  onError,
}) {
  const siteSettings = useSiteSettings();
  const [common, setCommon] = useState({
    baseName: "",
    category: "",
    tagline: "",
    benefit: "",
    description: "",
    aboutItems: "",
    benefitsText: "",
    howToUseText: "",
    badgesText: "",
  });
  const [variants, setVariants] = useState(() => [
    createEmptyVariant(0),
    createEmptyVariant(1),
  ]);
  const [displayMode, setDisplayMode] = useState("grouped");
  const [activeIdx, setActiveIdx] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [variantPhotoUrlInput, setVariantPhotoUrlInput] = useState("");
  const [activeSectionTab, setActiveSectionTab] = useState("benefits");
  const [sectionOverride, setSectionOverride] = useState({
    hideBenefits: false,
    hideBenefitsEyebrow: false,
    hideBenefitsTitle: false,
    benefitsEyebrow: "",
    benefitsTitle: "",
    hideIngredients: false,
    hideIngredientsEyebrow: false,
    hideIngredientsTitle: false,
    ingredientsEyebrow: "",
    ingredientsTitle: "",
    hideHowToUse: false,
    hideHowToUseEyebrow: false,
    hideHowToUseTitle: false,
    howToUseEyebrow: "",
    howToUseTitle: "",
    hideDescription: false,
    hideDescriptionTitle: false,
    hideSpecsTitle: false,
    descriptionTitle: "",
    specsTitle: "",
    hideReviews: false,
    hideReviewsEyebrow: false,
    hideReviewsTitle: false,
    reviewsEyebrow: "",
    reviewsTitle: "",
  });

  function resetSectionOverride() {
    setSectionOverride({
      hideBenefits: false,
      hideBenefitsEyebrow: false,
      hideBenefitsTitle: false,
      benefitsEyebrow: "",
      benefitsTitle: "",
      hideIngredients: false,
      hideIngredientsEyebrow: false,
      hideIngredientsTitle: false,
      ingredientsEyebrow: "",
      ingredientsTitle: "",
      hideHowToUse: false,
      hideHowToUseEyebrow: false,
      hideHowToUseTitle: false,
      howToUseEyebrow: "",
      howToUseTitle: "",
      hideDescription: false,
      hideDescriptionTitle: false,
      hideSpecsTitle: false,
      descriptionTitle: "",
      specsTitle: "",
      hideReviews: false,
      hideReviewsEyebrow: false,
      hideReviewsTitle: false,
      reviewsEyebrow: "",
      reviewsTitle: "",
    });
  }

  function makeVariantCover(imgIdx) {
    if (!current || imgIdx <= 0) return;
    const list = [...(current.images || [])];
    const [picked] = list.splice(imgIdx, 1);
    list.unshift(picked);
    updateVariant(safeIdx, { images: list });
  }

  function addVariantPhotoUrl() {
    const u = variantPhotoUrlInput.trim();
    if (!u || !current) return;
    if ((current.images || []).length >= 10) {
      onError?.("Maximum 10 photos per variant.");
      return;
    }
    updateVariant(safeIdx, { images: [...(current.images || []), u] });
    setVariantPhotoUrlInput("");
  }

  const safeIdx = Math.min(activeIdx, Math.max(0, variants.length - 1));
  const current = variants[safeIdx];

  function updateVariant(idx, patch) {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  }

  function addVariant() {
    if (variants.length >= 12) return;
    const nextIdx = variants.length;
    setVariants((prev) => [
      ...prev,
      createEmptyVariant(nextIdx, {
        size: current?.size || "Standard",
        price: current?.price || "",
        originalPrice: current?.originalPrice || "",
        stock: current?.stock || "50",
      }),
    ]);
    setActiveIdx(nextIdx);
  }

  function removeVariant(idx) {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  }

  function copyPricingToAll() {
    if (!current) return;
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        size: current.size,
        price: current.price,
        originalPrice: current.originalPrice,
        stock: current.stock,
      })),
    );
    onNotice?.("Copied Size, Price, MRP & Stock to all variants!");
  }

  async function handleUploadVariantImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length || !current) return;
    const remaining = 10 - (current.images?.length || 0);
    if (remaining <= 0) {
      onError?.("Maximum 10 photos per variant.");
      return;
    }
    setUploading(true);
    onError?.("");
    try {
      const uploaded = [];
      for (const file of files.slice(0, remaining)) {
        uploaded.push(await compressVariantImage(file));
      }
      updateVariant(safeIdx, { images: [...(current.images || []), ...uploaded] });
    } catch (err) {
      onError?.(err.message || "Could not upload images.");
    } finally {
      setUploading(false);
    }
  }

  function removeVariantImage(imgIdx) {
    if (!current) return;
    updateVariant(safeIdx, {
      images: (current.images || []).filter((_, i) => i !== imgIdx),
    });
  }

  async function handlePublishCatalog(e) {
    e.preventDefault();
    onError?.("");

    if (!common.baseName.trim()) {
      onError?.("Please enter the Base Product Name.");
      return;
    }
    if (!common.benefit.trim()) {
      onError?.("Please enter a Short Benefit.");
      return;
    }
    for (let i = 0; i < variants.length; i += 1) {
      if (!variants[i].price || Number(variants[i].price) <= 0) {
        setActiveIdx(i);
        onError?.(`Please enter a valid Price for Product ${i + 1}.`);
        return;
      }
    }

    const splitLines = (text) =>
      text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

    setSaving(true);
    try {
      const createdProducts = [];
      const groupVariants = [];

      for (let i = 0; i < variants.length; i += 1) {
        const v = variants[i];
        const variantLabel = [v.color?.trim(), v.size?.trim()]
          .filter(Boolean)
          .join(" · ");
        const fullName = variantLabel
          ? `${common.baseName.trim()} - ${v.color?.trim() || v.size?.trim()}`
          : `${common.baseName.trim()} (${i + 1})`;

        const payload = {
          slug: makeShortSlug(fullName),
          name: fullName,
          price: Number(v.price),
          originalPrice: v.originalPrice ? Number(v.originalPrice) : undefined,
          volume: (v.size || "").trim() || "Standard",
          sku: (v.sku || "").trim(),
          stock: Number(v.stock) || 0,
          tagline: common.tagline.trim(),
          benefit: common.benefit.trim(),
          shortDescription: common.benefit.trim(),
          description: common.description.trim(),
          images: v.images || [],
          highlights: splitLines(common.aboutItems),
          benefits: splitLines(common.benefitsText),
          howToUse: splitLines(common.howToUseText),
          badges: common.badgesText
            .split(",")
            .map((b) => b.trim())
            .filter(Boolean),
        };

        const res = await api.adminCreateProduct(token, payload);
        createdProducts.push(res.product);
        groupVariants.push({
          slug: res.product.slug,
          color: (v.color || "").trim(),
          colorHex: v.colorHex || "#142D4E",
          size: (v.size || "").trim() || "Standard",
          image: v.images?.[0] || "",
          price: Number(v.price) || 0,
        });
      }

      // Link category + catalog variant group in siteSettings
      const nextCategories = { ...(siteSettings.productCategories || {}) };
      if (common.category) {
        createdProducts.forEach((p) => {
          nextCategories[p.slug] = common.category;
        });
      }

      const existingGroups = Array.isArray(siteSettings.catalogGroups)
        ? siteSettings.catalogGroups
        : [];
      const nextGroups =
        displayMode === "grouped"
          ? [
              ...existingGroups,
              {
                id: `cat-${Date.now()}`,
                name: common.baseName.trim(),
                displayMode: "grouped",
                variants: groupVariants,
              },
            ]
          : existingGroups;

      const nextOverrides = { ...(siteSettings.productPageOverrides || {}) };
      const cleanedOv = {};
      Object.entries(sectionOverride).forEach(([k, v]) => {
        if (typeof v === "boolean" && v) cleanedOv[k] = true;
        else if (typeof v === "string" && v.trim()) cleanedOv[k] = v.trim();
      });
      // If user left optional sections blank in Bulk Catalog Listing, auto-hide them
      // so default backend placeholders (like skincare "Apply evenly...") never appear.
      if (!common.benefitsText.trim()) cleanedOv.hideBenefits = true;
      if (!common.howToUseText.trim()) cleanedOv.hideHowToUse = true;
      if (!common.description.trim()) cleanedOv.hideDescription = true;
      if (Object.keys(cleanedOv).length > 0) {
        createdProducts.forEach((p) => {
          nextOverrides[p.slug] = cleanedOv;
        });
      }

      saveSiteSettings({
        ...siteSettings,
        productCategories: nextCategories,
        catalogGroups: nextGroups,
        productPageOverrides: nextOverrides,
      });

      onProductsCreated?.(createdProducts);
      onNotice?.(
        `Published catalog with ${createdProducts.length} variants! Colors & sizes are now linked on the Product Page.`,
      );
      setCommon({
        baseName: "",
        category: "",
        tagline: "",
        benefit: "",
        description: "",
        aboutItems: "",
        benefitsText: "",
        howToUseText: "",
        badgesText: "",
      });
      resetSectionOverride();
      setVariants([createEmptyVariant(0), createEmptyVariant(1)]);
      setActiveIdx(0);
    } catch (err) {
      onError?.(err.message || "Could not publish catalog.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handlePublishCatalog} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Display Mode: Ek Jode (Grouped Amazon/Flipkart) vs Alag Alag (Separate Cards) */}
      <div
        style={{
          border: "1px solid var(--line)",
          borderRadius: 10,
          padding: 12,
          background: "#FFFFFF",
        }}
      >
        <strong style={{ fontSize: 13, color: "#142D4E", display: "block", marginBottom: 8 }}>
          Website Display Option — Alag Alag Rakhva Che ke Ek Jode?
        </strong>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button
            type="button"
            onClick={() => setDisplayMode("grouped")}
            style={{
              textAlign: "left",
              padding: "10px 12px",
              borderRadius: 8,
              border: displayMode === "grouped" ? "2px solid #142D4E" : "1px solid var(--line)",
              background: displayMode === "grouped" ? "#eef2f7" : "#FFFFFF",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: "#142D4E" }}>
              Ek Jode (Grouped — Amazon / Flipkart Style)
            </div>
            <div style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 2 }}>
              Shop ma 1 card dekhashe; Product Page par color photo thumbnails sathe switch thase.
            </div>
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode("separate")}
            style={{
              textAlign: "left",
              padding: "10px 12px",
              borderRadius: 8,
              border: displayMode === "separate" ? "2px solid #142D4E" : "1px solid var(--line)",
              background: displayMode === "separate" ? "#eef2f7" : "#FFFFFF",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: "#142D4E" }}>
              Alag Alag (Separate Products)
            </div>
            <div style={{ fontSize: 11.5, color: "var(--mute)", marginTop: 2 }}>
              Darek color / size Website par alag-alag product card tarike dekhashe.
            </div>
          </button>
        </div>
      </div>

      {/* Meesho-Style Horizontal Product Variant Strip */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <strong style={{ fontSize: 13, color: "#142D4E" }}>
            Catalog Variants ({variants.length} Products — Different Colors / Sizes)
          </strong>
          <span className="form-note" style={{ margin: 0 }}>
            Click a product to edit its photo, color, size &amp; price
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            overflowX: "auto",
            padding: "4px 2px 10px",
            alignItems: "stretch",
          }}
        >
          {variants.map((v, idx) => {
            const active = idx === safeIdx;
            const thumb = v.images?.[0] || "";
            return (
              <div
                key={v.id}
                onClick={() => setActiveIdx(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setActiveIdx(idx);
                }}
                style={{
                  minWidth: 132,
                  padding: 8,
                  borderRadius: 8,
                  border: active ? "2px solid #142D4E" : "1px solid var(--line)",
                  background: active ? "#eef2f7" : "#FFFFFF",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  position: "relative",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 6,
                    overflow: "hidden",
                    border: "1px solid var(--line)",
                    background: "var(--surface)",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 9,
                    color: "var(--mute)",
                  }}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt=""
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 999,
                        background: v.colorHex || "#142D4E",
                        display: "block",
                      }}
                    />
                  )}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#142D4E",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Product {idx + 1}
                  </p>
                  <p
                    style={{
                      margin: "2px 0 0",
                      fontSize: 11,
                      color: "var(--mute)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {v.color || "Color"} · {v.price ? formatINR(v.price) : "₹?"}
                  </p>
                </div>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeVariant(idx);
                    }}
                    title="Remove this variant"
                    style={{
                      position: "absolute",
                      top: -6,
                      right: -6,
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      border: "1px solid #fecaca",
                      background: "#fef2f2",
                      color: "#b91c1c",
                      fontSize: 10,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 0,
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}

          {variants.length < 12 && (
            <button
              type="button"
              onClick={addVariant}
              style={{
                minWidth: 124,
                padding: "10px 14px",
                borderRadius: 8,
                border: "1px dashed #142D4E",
                background: "#f6f8fb",
                color: "#142D4E",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              + Add Product
            </button>
          )}
        </div>
      </div>

      {/* Active Variant Editor Card */}
      {current && (
        <div
          style={{
            border: "1px solid #142D4E",
            borderRadius: 8,
            padding: 14,
            background: "#f6f8fb",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <strong style={{ fontSize: 14, color: "#142D4E" }}>
              Editing Product {safeIdx + 1} ({current.color || "Variant"})
            </strong>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ fontSize: 11, padding: "4px 10px" }}
              onClick={copyPricingToAll}
            >
              Copy Price/Size/Stock to All
            </button>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label style={{ fontSize: 12 }}>Color Name</label>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input
                  type="color"
                  value={current.colorHex || "#142D4E"}
                  onChange={(e) => updateVariant(safeIdx, { colorHex: e.target.value })}
                  style={{ width: 38, height: 34, border: "1px solid var(--line)", borderRadius: 4, cursor: "pointer", flexShrink: 0 }}
                />
                <input
                  className="input"
                  placeholder="Brown / Pink / Black"
                  value={current.color}
                  onChange={(e) => updateVariant(safeIdx, { color: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label style={{ fontSize: 12 }}>Size / Weight / Capacity</label>
              <input
                className="input"
                placeholder="Standard / XL / 60 kg / 100 g"
                value={current.size}
                onChange={(e) => updateVariant(safeIdx, { size: e.target.value })}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label style={{ fontSize: 12 }}>Price (₹) *</label>
              <input
                type="number"
                min="1"
                className="input"
                required
                value={current.price}
                onChange={(e) => updateVariant(safeIdx, { price: e.target.value })}
              />
            </div>
            <div className="field">
              <label style={{ fontSize: 12 }}>MRP (₹)</label>
              <input
                type="number"
                min="1"
                className="input"
                value={current.originalPrice}
                onChange={(e) => updateVariant(safeIdx, { originalPrice: e.target.value })}
              />
            </div>
            <div className="field">
              <label style={{ fontSize: 12 }}>Stock</label>
              <input
                type="number"
                min="0"
                className="input"
                value={current.stock}
                onChange={(e) => updateVariant(safeIdx, { stock: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label style={{ fontSize: 12 }}>SKU (Optional)</label>
            <input
              className="input"
              placeholder={`SWING-${(current.color || "VAR").toUpperCase().slice(0, 3)}-${safeIdx + 1}`}
              value={current.sku}
              onChange={(e) => updateVariant(safeIdx, { sku: e.target.value })}
            />
          </div>

          {/* Upload Photos for THIS Color/Variant */}
          <div className="field">
            <label style={{ fontSize: 12 }}>
              Photos for Product {safeIdx + 1} ({(current.images || []).length} / 10)
            </label>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <label className="btn btn-primary btn-sm" style={{ cursor: uploading ? "wait" : "pointer" }}>
                {uploading ? "Uploading..." : "📤 Upload Photo (JPG / PNG)"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  multiple
                  disabled={uploading}
                  onChange={handleUploadVariantImages}
                  style={{ display: "none" }}
                />
              </label>
              {(current.images || []).map((imgUrl, i) => (
                <div
                  key={i}
                  style={{
                    position: "relative",
                    width: 52,
                    height: 52,
                    borderRadius: 6,
                    overflow: "hidden",
                    border: "1px solid var(--line)",
                    background: "#FFFFFF",
                  }}
                >
                  <img
                    src={imgUrl}
                    alt=""
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    onClick={() => makeVariantCover(i)}
                    title={i === 0 ? "Cover photo" : "Click to make Cover photo"}
                  />
                  {i === 0 && (
                    <span
                      style={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        right: 0,
                        background: "rgba(20,45,78,0.88)",
                        color: "#FFFFFF",
                        fontSize: 8,
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeVariantImage(i)}
                    style={{
                      position: "absolute",
                      top: 2,
                      right: 2,
                      width: 16,
                      height: 16,
                      borderRadius: 999,
                      border: "none",
                      background: "rgba(185,28,28,0.9)",
                      color: "#FFFFFF",
                      fontSize: 9,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            {(current.images || []).length < 10 && (
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <input
                  className="input"
                  style={{ fontSize: 12, padding: "6px 10px" }}
                  placeholder="Or paste https:// image URL and click Add"
                  value={variantPhotoUrlInput}
                  onChange={(e) => setVariantPhotoUrlInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={addVariantPhotoUrl}
                >
                  + Add
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Shared Common Details (Fill Once for All Variants!) */}
      <div
        style={{
          border: "1px solid var(--line)",
          borderRadius: 8,
          padding: 14,
          background: "#FFFFFF",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <strong style={{ fontSize: 13, color: "#142D4E" }}>
          Common Details (Applied to all {variants.length} products)
        </strong>

        <div className="field">
          <label>Base Product Name *</label>
          <input
            className="input"
            required
            placeholder="Hanging Hammock Swing Chair"
            value={common.baseName}
            onChange={(e) => setCommon((p) => ({ ...p, baseName: e.target.value }))}
          />
          <p className="form-note" style={{ margin: "4px 0 0" }}>
            Saves as: <strong>{common.baseName || "Product"} - {current?.color || "Color"}</strong>
          </p>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Category</label>
            <select
              className="select"
              value={common.category}
              onChange={(e) => setCommon((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="">Select Category (Optional)</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Tagline (Optional)</label>
            <input
              className="input"
              placeholder="Indoor & Outdoor · Soft Cushion"
              value={common.tagline}
              onChange={(e) => setCommon((p) => ({ ...p, tagline: e.target.value }))}
            />
          </div>
        </div>

        <div className="field">
          <label>Short Benefit *</label>
          <input
            className="input"
            required
            placeholder="Comfortable swing chair suitable for adults & kids"
            value={common.benefit}
            onChange={(e) => setCommon((p) => ({ ...p, benefit: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>About this item (1 bullet point per line, Optional)</label>
          <textarea
            className="textarea"
            rows={2}
            placeholder={"Enriched with Vitamin C & Hyaluronic Acid\nSuitable for all skin types\nLightweight, non-sticky formula"}
            value={common.aboutItems}
            onChange={(e) => setCommon((p) => ({ ...p, aboutItems: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>Key Benefits (1 per line, Optional)</label>
          <textarea
            className="textarea"
            rows={2}
            placeholder={"Brightens dull skin\nDeep hydration for 24 hours"}
            value={common.benefitsText}
            onChange={(e) => setCommon((p) => ({ ...p, benefitsText: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>How to Use (1 step per line, Optional)</label>
          <textarea
            className="textarea"
            rows={2}
            placeholder={"Step 1 — Open carefully\nStep 2 — Use daily as needed"}
            value={common.howToUseText}
            onChange={(e) => setCommon((p) => ({ ...p, howToUseText: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>Badges (comma-separated, Optional)</label>
          <input
            className="input"
            placeholder="Made in India, Cruelty Free"
            value={common.badgesText}
            onChange={(e) => setCommon((p) => ({ ...p, badgesText: e.target.value }))}
          />
        </div>

        <div className="field">
          <label>Full Description (Optional)</label>
          <textarea
            className="textarea"
            rows={2}
            value={common.description}
            onChange={(e) => setCommon((p) => ({ ...p, description: e.target.value }))}
          />
        </div>

        {/* Compact Collapsible Section Names & Show/Hide (Applied to ALL variants!) */}
        <details
          style={{
            border: "1px solid var(--line)",
            borderRadius: 8,
            background: "var(--surface)",
            overflow: "hidden",
          }}
        >
          <summary
            style={{
              padding: "11px 14px",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
              color: "#142D4E",
              listStyle: "none",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              userSelect: "none",
            }}
          >
            <span>⚙ Section Names &amp; Hide/Show (Optional)</span>
            <span className="form-note" style={{ margin: 0, fontWeight: 500 }}>
              Click to expand ▾
            </span>
          </summary>

          <div
            style={{
              padding: "0 12px 12px",
              borderTop: "1px solid var(--line)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <p className="form-note" style={{ margin: "10px 0 0" }}>
              Applied to all {variants.length} products in this catalog. Empty sections hide automatically.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {[
                { id: "benefits", short: "Benefits" },
                { id: "ingredients", short: "Ingredients" },
                { id: "howto", short: "How to Use" },
                { id: "desc", short: "Description" },
                { id: "reviews", short: "Reviews" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`btn btn-sm ${activeSectionTab === t.id ? "btn-primary" : "btn-outline"}`}
                  style={{ padding: "5px 10px", fontSize: 11 }}
                  onClick={() => setActiveSectionTab(t.id)}
                >
                  {t.short}
                </button>
              ))}
            </div>

            {[
              {
                id: "benefits",
                label: "Key Benefits",
                hideKey: "hideBenefits",
                eyeHideKey: "hideBenefitsEyebrow",
                titleHideKey: "hideBenefitsTitle",
                eyeKey: "benefitsEyebrow",
                titleKey: "benefitsTitle",
                eyePh: "Why You'll Love It",
                titlePh: "Key Benefits",
              },
              {
                id: "ingredients",
                label: "Key Ingredients",
                hideKey: "hideIngredients",
                eyeHideKey: "hideIngredientsEyebrow",
                titleHideKey: "hideIngredientsTitle",
                eyeKey: "ingredientsEyebrow",
                titleKey: "ingredientsTitle",
                eyePh: "What's Inside",
                titlePh: "Key Ingredients",
              },
              {
                id: "howto",
                label: "How to Use",
                hideKey: "hideHowToUse",
                eyeHideKey: "hideHowToUseEyebrow",
                titleHideKey: "hideHowToUseTitle",
                eyeKey: "howToUseEyebrow",
                titleKey: "howToUseTitle",
                eyePh: "Your Ritual",
                titlePh: "How to Use",
              },
              {
                id: "desc",
                label: "Product Description / Specs",
                hideKey: "hideDescription",
                eyeHideKey: "hideDescriptionTitle",
                titleHideKey: "hideSpecsTitle",
                eyeKey: "descriptionTitle",
                titleKey: "specsTitle",
                eyePh: "Product Description",
                titlePh: "Specifications",
              },
              {
                id: "reviews",
                label: "Reviews",
                hideKey: "hideReviews",
                eyeHideKey: "hideReviewsEyebrow",
                titleHideKey: "hideReviewsTitle",
                eyeKey: "reviewsEyebrow",
                titleKey: "reviewsTitle",
                eyePh: "Reviews",
                titlePh: "What Our Customers Say",
              },
            ]
              .filter((row) => row.id === activeSectionTab)
              .map((row) => {
                const isHidden = Boolean(sectionOverride[row.hideKey]);
                const eyeHidden = Boolean(sectionOverride[row.eyeHideKey]);
                const titleHidden = Boolean(sectionOverride[row.titleHideKey]);
                return (
                  <div
                    key={row.hideKey}
                    style={{
                      border: "1px solid var(--line)",
                      borderRadius: 6,
                      padding: 10,
                      background: isHidden ? "#f9fafb" : "#FFFFFF",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <strong
                        style={{
                          fontSize: 12,
                          color: isHidden ? "var(--mute)" : "var(--ink)",
                          textDecoration: isHidden ? "line-through" : "none",
                        }}
                      >
                        {row.label}
                      </strong>
                      <button
                        type="button"
                        className={`btn btn-sm ${isHidden ? "btn-outline" : "btn-primary"}`}
                        style={{ padding: "4px 10px", fontSize: 11, minWidth: 96 }}
                        onClick={() =>
                          setSectionOverride((prev) => ({
                            ...prev,
                            [row.hideKey]: !prev[row.hideKey],
                          }))
                        }
                      >
                        {isHidden ? "Section Off" : "Section On ✓"}
                      </button>
                    </div>

                    {!isHidden && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            className="input"
                            style={{
                              padding: "6px 10px",
                              fontSize: 12,
                              flex: 1,
                              minWidth: 0,
                              opacity: eyeHidden ? 0.5 : 1,
                            }}
                            placeholder={row.eyePh}
                            disabled={eyeHidden}
                            value={sectionOverride[row.eyeKey]}
                            onChange={(e) =>
                              setSectionOverride((prev) => ({
                                ...prev,
                                [row.eyeKey]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className={`btn btn-sm ${eyeHidden ? "btn-outline" : "btn-primary"}`}
                            style={{ padding: "6px 10px", fontSize: 11, minWidth: 74, flexShrink: 0 }}
                            onClick={() =>
                              setSectionOverride((prev) => ({
                                ...prev,
                                [row.eyeHideKey]: !prev[row.eyeHideKey],
                              }))
                            }
                          >
                            {eyeHidden ? "Hidden" : "Show ✓"}
                          </button>
                        </div>

                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <input
                            className="input"
                            style={{
                              padding: "6px 10px",
                              fontSize: 12,
                              flex: 1,
                              minWidth: 0,
                              opacity: titleHidden ? 0.5 : 1,
                            }}
                            placeholder={row.titlePh}
                            disabled={titleHidden}
                            value={sectionOverride[row.titleKey]}
                            onChange={(e) =>
                              setSectionOverride((prev) => ({
                                ...prev,
                                [row.titleKey]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className={`btn btn-sm ${titleHidden ? "btn-outline" : "btn-primary"}`}
                            style={{ padding: "6px 10px", fontSize: 11, minWidth: 74, flexShrink: 0 }}
                            onClick={() =>
                              setSectionOverride((prev) => ({
                                ...prev,
                                [row.titleHideKey]: !prev[row.titleHideKey],
                              }))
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
          </div>
        </details>
      </div>

      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving
          ? `Saving ${variants.length} Products...`
          : `Publish Catalog (${variants.length} Color / Size Variants)`}
      </button>
    </form>
  );
}
