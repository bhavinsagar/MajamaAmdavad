import { useState } from "react";
import { formatINR } from "../data/siteConfig.js";
import { readSiteSettings, saveSiteSettings } from "../hooks/useSiteSettings.js";

function compressMediaImage(file, { preservePng = false, maxSize = 1400, quality = 0.82 } = {}) {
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
        const isPng = preservePng && file.type === "image/png";
        if (!isPng) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(
          isPng
            ? canvas.toDataURL("image/png")
            : canvas.toDataURL("image/jpeg", quality),
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function HeaderProductsTab({ products = [], onNotice }) {
  const [settings, setSettings] = useState(() => readSiteSettings());
  const [uploadingKey, setUploadingKey] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [previewDevice, setPreviewDevice] = useState("desktop");

  const hero = settings.hero || { enabled: true, selectedSlugs: [], slides: {} };
  const selectedSlugs = Array.isArray(hero.selectedSlugs)
    ? hero.selectedSlugs.filter((slug) => products.some((p) => p.slug === slug))
    : [];

  const activeSlugs =
    selectedSlugs.length > 0
      ? selectedSlugs
      : products.slice(0, 3).map((p) => p.slug);

  function updateHero(patch) {
    setSettings((prev) => ({
      ...prev,
      hero: { ...(prev.hero || {}), ...patch },
    }));
  }

  function toggleProduct(slug) {
    const current =
      selectedSlugs.length > 0 ? [...selectedSlugs] : [...activeSlugs];
    let next;
    if (current.includes(slug)) {
      next = current.filter((s) => s !== slug);
    } else {
      if (current.length >= 3) return;
      next = [...current, slug];
    }
    updateHero({ selectedSlugs: next });
  }

  function moveSlide(index, dir) {
    const current = [...activeSlugs];
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    updateHero({ selectedSlugs: current });
  }

  function updateSlide(slug, patch) {
    setSettings((prev) => ({
      ...prev,
      hero: {
        ...(prev.hero || {}),
        slides: {
          ...(prev.hero?.slides || {}),
          [slug]: {
            enabled: true,
            bgType: "color",
            bgColor1: "#0e2038",
            bgColor2: "#1d3f6e",
            bgImage: "",
            bgVideoUrl: "",
            bgOverlay: 0,
            textColor: "#FFFFFF",
            showRightMedia: true,
            customImage: "",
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
  }

  async function handleUploadBgImage(slug, e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploadingKey(`bg-${slug}`);
    try {
      const dataUrl = await compressMediaImage(file, { maxSize: 1280, quality: 0.72 });
      updateSlide(slug, { bgType: "image", bgImage: dataUrl, bgOverlay: 40 });
    } catch (err) {
      setUploadError(err.message || "Could not upload banner image.");
    } finally {
      setUploadingKey("");
    }
  }

  async function handleUploadCustomPng(slug, e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploadingKey(`png-${slug}`);
    try {
      const dataUrl = await compressMediaImage(file, {
        preservePng: true,
        maxSize: 750,
        quality: 0.82,
      });
      updateSlide(slug, { customImage: dataUrl, showRightMedia: true, videoUrl: "" });
    } catch (err) {
      setUploadError(err.message || "Could not upload PNG image.");
    } finally {
      setUploadingKey("");
    }
  }

  async function handleUploadMobileBgImage(slug, e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploadingKey(`mbg-${slug}`);
    try {
      const dataUrl = await compressMediaImage(file, { maxSize: 900, quality: 0.74 });
      updateSlide(slug, { bgType: "image", mobileBgImage: dataUrl });
    } catch (err) {
      setUploadError(err.message || "Could not upload mobile banner image.");
    } finally {
      setUploadingKey("");
    }
  }

  async function handleUploadMobileImage(slug, e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploadingKey(`mpng-${slug}`);
    try {
      const dataUrl = await compressMediaImage(file, {
        preservePng: true,
        maxSize: 750,
        quality: 0.82,
      });
      updateSlide(slug, { mobileImage: dataUrl, showRightMedia: true });
    } catch (err) {
      setUploadError(err.message || "Could not upload mobile product image.");
    } finally {
      setUploadingKey("");
    }
  }

  function handleSave() {
    setUploadError("");
    const nextSettings = {
      ...settings,
      hero: {
        ...(settings.hero || {}),
        selectedSlugs: activeSlugs.slice(0, 3),
      },
    };
    try {
      const saved = saveSiteSettings(nextSettings);
      setSettings(saved);
      onNotice?.(
        "Header / Hero 3 products, backgrounds, PNGs & videos saved! Homepage banner is now updated.",
      );
    } catch (err) {
      setUploadError(err.message || "Could not save settings.");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Top Action Bar */}
      <div
        className="panel"
        style={{
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <strong style={{ fontSize: 16 }}>
            Header / Hero Slider — 3 Products, Background &amp; PNG Editor
          </strong>
          <p className="form-note" style={{ margin: "2px 0 0" }}>
            Choose 3 products, customize <strong>Background Color / Banner Image / Video</strong>, and upload transparent <strong>PNG product cutouts</strong>!
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn btn-sm ${hero.enabled !== false ? "btn-outline" : "btn-primary"}`}
            onClick={() => updateHero({ enabled: hero.enabled === false })}
          >
            {hero.enabled !== false ? "Hero Banner: Visible ✓" : "Hero Banner: Hidden"}
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-sm"
          >
            Preview Site ↗
          </a>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
            Save Header Products
          </button>
        </div>
      </div>

      {uploadError && <div className="form-error">{uploadError}</div>}

      {/* Hero Rating, Happy Customers & Dots Bar (ON/OFF + Edit inside Header Tab) */}
      <div className="panel" style={{ padding: 18 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <div>
            <h2 className="panel-title" style={{ margin: 0 }}>
              Hero Rating, Happy Customers &amp; Dots
            </h2>
            <p className="form-note" style={{ margin: "2px 0 0" }}>
              Turn ON/OFF or edit the star rating, customer count, and slider dots below the Hero buttons.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className={`btn btn-sm ${hero.showRating !== false ? "btn-primary" : "btn-outline"}`}
              onClick={() => updateHero({ showRating: hero.showRating === false })}
            >
              {hero.showRating !== false ? "Rating: ON ✓" : "Rating: OFF"}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${hero.showHappyCustomers !== false ? "btn-primary" : "btn-outline"}`}
              onClick={() =>
                updateHero({ showHappyCustomers: hero.showHappyCustomers === false })
              }
            >
              {hero.showHappyCustomers !== false
                ? "Happy Customers: ON ✓"
                : "Happy Customers: OFF"}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${hero.showDots !== false ? "btn-primary" : "btn-outline"}`}
              onClick={() => updateHero({ showDots: hero.showDots === false })}
            >
              {hero.showDots !== false ? "Slider Dots: ON ✓" : "Slider Dots: OFF"}
            </button>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="hp-rating-text">Custom Rating Text (Optional)</label>
            <input
              id="hp-rating-text"
              className="input"
              placeholder="Leave empty for auto (4.8 Product, 75 reviews)"
              value={hero.ratingText || ""}
              disabled={hero.showRating === false}
              onChange={(e) => updateHero({ ratingText: e.target.value })}
            />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="hp-happy-text">Happy Customers Text</label>
            <input
              id="hp-happy-text"
              className="input"
              placeholder="e.g. 5000+ happy customers"
              value={hero.happyCustomersText || ""}
              disabled={hero.showHappyCustomers === false}
              onChange={(e) => updateHero({ happyCustomersText: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Step 1: Visual Product Picker */}
      <div className="panel" style={{ padding: 20 }}>
        <h2 className="panel-title" style={{ marginBottom: 6 }}>
          Step 1: Choose 3 Products ({activeSlugs.length} / 3 Selected)
        </h2>
        <p className="form-note" style={{ marginBottom: 16 }}>
          Click a product card to select or remove it (maximum 3 products).
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 14,
          }}
        >
          {products.map((product) => {
            const slotIdx = activeSlugs.indexOf(product.slug);
            const checked = slotIdx !== -1;
            const disabled = !checked && activeSlugs.length >= 3;
            const cover = product.listingImage || product.images?.[0] || "";

            return (
              <button
                key={product.slug}
                type="button"
                disabled={disabled}
                onClick={() => toggleProduct(product.slug)}
                style={{
                  textAlign: "left",
                  padding: 12,
                  border: checked ? "2px solid #142D4E" : "1px solid var(--line)",
                  borderRadius: 8,
                  background: checked ? "#eef2f7" : "var(--white)",
                  cursor: disabled ? "not-allowed" : "pointer",
                  opacity: disabled ? 0.5 : 1,
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 6,
                    overflow: "hidden",
                    background: "var(--surface)",
                    border: "1px solid var(--line)",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    color: "var(--mute)",
                  }}
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={product.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    "No Img"
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: 13,
                      margin: 0,
                      color: "var(--ink)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {product.name}
                  </p>
                  <p style={{ fontSize: 12, color: "var(--mute)", margin: "2px 0 0" }}>
                    {formatINR(product.price)}
                  </p>
                  {checked && (
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#FFFFFF",
                        background: "#142D4E",
                        padding: "2px 8px",
                        borderRadius: 999,
                      }}
                    >
                      Slide {slotIdx + 1} ✓
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Background, Custom PNG, Video & Text Editor */}
      <div className="panel" style={{ padding: 20 }}>
        <h2 className="panel-title" style={{ marginBottom: 6 }}>
          Step 2: Customize Background, PNG Image, Video &amp; Text
        </h2>
        <p className="form-note" style={{ marginBottom: 16 }}>
          Each slide can have its own <strong>Background Color</strong>, <strong>Uploaded Banner Image</strong>, or <strong>Looping Background Video</strong>, plus a transparent <strong>PNG Product Cutout</strong>!
        </p>

        {activeSlugs.length === 0 ? (
          <p className="form-note">Select at least 1 product above.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {activeSlugs.map((slug, idx) => {
              const product = products.find((p) => p.slug === slug);
              if (!product) return null;
              const slideCfg = hero.slides?.[slug] || {};
              const bgType = slideCfg.bgType || "color";
              const bgColor1 = slideCfg.bgColor1 || "#0e2038";
              const bgColor2 = slideCfg.bgColor2 || "#1d3f6e";
              const textColor = slideCfg.textColor || "#FFFFFF";
              const bgOverlay =
                slideCfg.bgOverlay !== undefined ? Number(slideCfg.bgOverlay) : 40;
              const showRightMedia = slideCfg.showRightMedia !== false;
              const customImage = slideCfg.customImage || "";
              const previewBgImg =
                customImage || product.listingImage || product.images?.[0] || "";

              return (
                <div
                  key={slug}
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    padding: 16,
                    background: "var(--surface)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  {/* Slide Header */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <strong style={{ fontSize: 15, color: "#142D4E" }}>
                      Slide {idx + 1}: {product.name} ({formatINR(product.price)})
                    </strong>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={idx === 0}
                        onClick={() => moveSlide(idx, -1)}
                      >
                        ↑ Up
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={idx === activeSlugs.length - 1}
                        onClick={() => moveSlide(idx, 1)}
                      >
                        ↓ Down
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => toggleProduct(slug)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  {/* Full Live Hero Preview (Desktop / Mobile Toggle) */}
                  <div
                    style={{
                      position: "relative",
                      borderRadius: previewDevice === "mobile" ? 22 : 10,
                      overflow: "hidden",
                      minHeight: previewDevice === "mobile" ? 420 : 300,
                      maxWidth: previewDevice === "mobile" ? 375 : "100%",
                      width: "100%",
                      margin: previewDevice === "mobile" ? "0 auto" : undefined,
                      padding: previewDevice === "mobile" ? "44px 20px 24px" : "32px 36px",
                      display: "grid",
                      gridTemplateColumns:
                        previewDevice === "mobile" || !showRightMedia
                          ? "1fr"
                          : "minmax(0, 1.1fr) minmax(0, 0.9fr)",
                      alignItems: "center",
                      gap: previewDevice === "mobile" ? 16 : 24,
                      background:
                        bgType === "color"
                          ? `linear-gradient(112deg, ${bgColor1} 0%, ${bgColor2} 100%)`
                          : bgColor1,
                      color: textColor,
                      border:
                        previewDevice === "mobile"
                          ? "4px solid #142D4E"
                          : "1px solid rgba(20, 45, 78, 0.14)",
                      boxShadow: "0 8px 24px rgba(20, 45, 78, 0.08)",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: 10,
                        left: 12,
                        right: 12,
                        zIndex: 3,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          background: "rgba(0, 0, 0, 0.55)",
                          color: "#FFFFFF",
                          fontSize: 10,
                          fontWeight: 700,
                          letterSpacing: "0.08em",
                          padding: "3px 9px",
                          borderRadius: 999,
                        }}
                      >
                        ● LIVE PREVIEW ({previewDevice === "mobile" ? "MOBILE" : "DESKTOP"})
                      </span>
                      <div
                        style={{
                          display: "inline-flex",
                          background: "rgba(255,255,255,0.92)",
                          borderRadius: 999,
                          padding: 2,
                          gap: 2,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewDevice("desktop")}
                          style={{
                            border: "none",
                            borderRadius: 999,
                            padding: "3px 10px",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            background: previewDevice === "desktop" ? "#142D4E" : "transparent",
                            color: previewDevice === "desktop" ? "#FFFFFF" : "#142D4E",
                          }}
                        >
                          Desktop
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewDevice("mobile")}
                          style={{
                            border: "none",
                            borderRadius: 999,
                            padding: "3px 10px",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            background: previewDevice === "mobile" ? "#142D4E" : "transparent",
                            color: previewDevice === "mobile" ? "#FFFFFF" : "#142D4E",
                          }}
                        >
                          Mobile
                        </button>
                      </div>
                    </div>

                    {bgType === "image" &&
                      (previewDevice === "mobile"
                        ? slideCfg.mobileBgImage || slideCfg.bgImage
                        : slideCfg.bgImage) && (
                        <img
                          src={
                            previewDevice === "mobile"
                              ? slideCfg.mobileBgImage || slideCfg.bgImage
                              : slideCfg.bgImage
                          }
                          alt=""
                          style={{
                            position: "absolute",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            zIndex: 0,
                          }}
                        />
                      )}
                    {bgType === "video" &&
                      slideCfg.bgVideoUrl &&
                      !/youtu\.?be/.test(slideCfg.bgVideoUrl) && (
                        <video
                          src={slideCfg.bgVideoUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          style={{
                            position: "absolute",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            zIndex: 0,
                          }}
                        />
                      )}
                    {bgType !== "color" && bgOverlay > 0 && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: `rgba(10, 20, 35, ${bgOverlay / 100})`,
                          zIndex: 1,
                        }}
                      />
                    )}

                    {/* Preview Left Copy */}
                    <div style={{ position: "relative", zIndex: 2, paddingTop: 12 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 10,
                          letterSpacing: "0.14em",
                          textTransform: "uppercase",
                          opacity: 0.78,
                        }}
                      >
                        {slideCfg.eyebrow ||
                          hero.defaultEyebrow ||
                          "CLEAN SKINCARE · MADE IN INDIA"}
                      </p>
                      <h3
                        style={{
                          margin: "10px 0 0",
                          fontFamily: "var(--font-display)",
                          fontSize: "clamp(26px, 3vw, 40px)",
                          fontWeight: 500,
                          lineHeight: 1.08,
                          color: textColor,
                        }}
                      >
                        {slideCfg.headlineLine1 || product.name}
                        {slideCfg.headlineLine2 && (
                          <>
                            <br />
                            {slideCfg.headlineLine2}
                          </>
                        )}
                      </h3>
                      <p
                        style={{
                          margin: "10px 0 0",
                          fontSize: 12.5,
                          lineHeight: 1.5,
                          opacity: 0.86,
                          maxWidth: 380,
                        }}
                      >
                        {slideCfg.sub || product.shortDescription || product.benefit}
                      </p>
                      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                        <span
                          style={{
                            padding: "7px 16px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 600,
                            background:
                              textColor.toLowerCase() === "#142d4e" ||
                              textColor.toLowerCase() === "#111111"
                                ? "#142D4E"
                                : "#FFFFFF",
                            color:
                              textColor.toLowerCase() === "#142d4e" ||
                              textColor.toLowerCase() === "#111111"
                                ? "#FFFFFF"
                                : "#142D4E",
                          }}
                        >
                          {slideCfg.primaryLabel || "Shop now"}
                        </span>
                        <span
                          style={{
                            padding: "7px 16px",
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 500,
                            border: `1px solid ${textColor}`,
                            opacity: 0.9,
                          }}
                        >
                          Buy now · {formatINR(product.price)}
                        </span>
                      </div>
                    </div>

                    {/* Preview Right Image / Video */}
                    {showRightMedia && (
                      <div
                        style={{
                          position: "relative",
                          zIndex: 2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          minHeight: 220,
                        }}
                      >
                        {slideCfg.videoUrl ? (
                          <div
                            style={{
                              width: "100%",
                              maxWidth: 260,
                              aspectRatio: "16 / 10",
                              borderRadius: 8,
                              background: "#000000",
                              color: "#FFFFFF",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            ▶ Video Slide Set
                          </div>
                        ) : (
                          (previewDevice === "mobile"
                            ? slideCfg.mobileImage || previewBgImg
                            : previewBgImg) && (
                            <img
                              src={
                                previewDevice === "mobile"
                                  ? slideCfg.mobileImage || previewBgImg
                                  : previewBgImg
                              }
                              alt=""
                              style={{
                                maxHeight: previewDevice === "mobile" ? 200 : 220,
                                maxWidth: "100%",
                                width: "auto",
                                objectFit: "contain",
                                transform: `translate(${Math.round((slideCfg.imgOffsetX ?? 0) * 0.55)}px, ${Math.round((slideCfg.imgOffsetY ?? 0) * 0.55)}px) rotate(${slideCfg.imgRotate ?? 0}deg) scale(${((slideCfg.imgScale ?? 100) / 100) * (slideCfg.imgFlipX ? -1 : 1)}, ${((slideCfg.imgScale ?? 100) / 100) * (slideCfg.imgFlipY ? -1 : 1)})`,
                                transformOrigin: "center center",
                                transition: "transform 0.15s ease",
                              }}
                            />
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* Background Controls */}
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid var(--line)",
                      borderRadius: 8,
                      padding: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <strong style={{ fontSize: 13, color: "#142D4E" }}>
                      Background Style (Color / Banner Image / Video)
                    </strong>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {[
                        { id: "color", label: "🎨 Color / Gradient" },
                        { id: "image", label: "🖼 Banner Image" },
                        { id: "video", label: "🎬 Background Video" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`btn btn-sm ${bgType === opt.id ? "btn-primary" : "btn-outline"}`}
                          onClick={() => updateSlide(slug, { bgType: opt.id })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {bgType === "color" && (
                      <div className="form-grid-3">
                        <div className="field">
                          <label style={{ fontSize: 12 }}>Background Color 1</label>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              type="color"
                              value={bgColor1}
                              onChange={(e) => updateSlide(slug, { bgColor1: e.target.value })}
                              style={{ width: 42, height: 34, border: "1px solid var(--line)", borderRadius: 4, cursor: "pointer" }}
                            />
                            <input
                              className="input"
                              style={{ fontSize: 12, padding: "6px 8px" }}
                              value={bgColor1}
                              onChange={(e) => updateSlide(slug, { bgColor1: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="field">
                          <label style={{ fontSize: 12 }}>Background Color 2</label>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              type="color"
                              value={bgColor2}
                              onChange={(e) => updateSlide(slug, { bgColor2: e.target.value })}
                              style={{ width: 42, height: 34, border: "1px solid var(--line)", borderRadius: 4, cursor: "pointer" }}
                            />
                            <input
                              className="input"
                              style={{ fontSize: 12, padding: "6px 8px" }}
                              value={bgColor2}
                              onChange={(e) => updateSlide(slug, { bgColor2: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="field">
                          <label style={{ fontSize: 12 }}>Text Color</label>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              type="color"
                              value={textColor}
                              onChange={(e) => updateSlide(slug, { textColor: e.target.value })}
                              style={{ width: 42, height: 34, border: "1px solid var(--line)", borderRadius: 4, cursor: "pointer" }}
                            />
                            <select
                              className="select"
                              style={{ fontSize: 12, padding: "6px 8px" }}
                              value={textColor}
                              onChange={(e) => updateSlide(slug, { textColor: e.target.value })}
                            >
                              <option value="#FFFFFF">White Text</option>
                              <option value="#142D4E">Navy Text</option>
                              <option value="#111111">Black Text</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {bgType === "image" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                          <label className="btn btn-primary btn-sm" style={{ cursor: "pointer" }}>
                            {uploadingKey === `bg-${slug}` ? "Uploading..." : "📤 Upload Banner Image (JPG / PNG)"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/*"
                              onChange={(e) => handleUploadBgImage(slug, e)}
                              style={{ display: "none" }}
                            />
                          </label>
                          {slideCfg.bgImage && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => updateSlide(slug, { bgImage: "" })}
                            >
                              Remove Banner
                            </button>
                          )}
                        </div>
                        <input
                          className="input"
                          style={{ fontSize: 12 }}
                          placeholder="Or paste background banner image URL (https://...)"
                          value={
                            (slideCfg.bgImage || "").startsWith("data:image/")
                              ? "Uploaded Background Banner (Ready ✓)"
                              : slideCfg.bgImage || ""
                          }
                          readOnly={(slideCfg.bgImage || "").startsWith("data:image/")}
                          onChange={(e) => updateSlide(slug, { bgImage: e.target.value })}
                        />

                        {/* Separate Mobile Banner Background Image */}
                        <div
                          style={{
                            borderTop: "1px dashed var(--line)",
                            paddingTop: 8,
                            marginTop: 4,
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                          }}
                        >
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                            <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                              {uploadingKey === `mbg-${slug}` ? "Uploading..." : "📱 Upload Mobile Banner (Optional)"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/*"
                                onChange={(e) => handleUploadMobileBgImage(slug, e)}
                                style={{ display: "none" }}
                              />
                            </label>
                            {slideCfg.mobileBgImage && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => updateSlide(slug, { mobileBgImage: "" })}
                              >
                                Clear Mobile Banner
                              </button>
                            )}
                          </div>
                          <input
                            className="input"
                            style={{ fontSize: 12 }}
                            placeholder="Optional Mobile Banner URL (uses Desktop banner if empty)"
                            value={
                              (slideCfg.mobileBgImage || "").startsWith("data:image/")
                                ? "Uploaded Mobile Banner (Ready ✓)"
                                : slideCfg.mobileBgImage || ""
                            }
                            readOnly={(slideCfg.mobileBgImage || "").startsWith("data:image/")}
                            onChange={(e) => updateSlide(slug, { mobileBgImage: e.target.value })}
                          />
                        </div>
                        <div className="form-grid-2">
                          <div className="field">
                            <label style={{ fontSize: 12 }}>Dark Overlay ({bgOverlay}%)</label>
                            <input
                              type="range"
                              min="0"
                              max="85"
                              value={bgOverlay}
                              onChange={(e) => updateSlide(slug, { bgOverlay: Number(e.target.value) })}
                            />
                          </div>
                          <div className="field">
                            <label style={{ fontSize: 12 }}>Text Color</label>
                            <select
                              className="select"
                              style={{ fontSize: 12, padding: "6px 8px" }}
                              value={textColor}
                              onChange={(e) => updateSlide(slug, { textColor: e.target.value })}
                            >
                              <option value="#FFFFFF">White Text</option>
                              <option value="#142D4E">Navy Text</option>
                              <option value="#111111">Black Text</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {bgType === "video" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <input
                          className="input"
                          placeholder="Full-bleed Background Video URL (.mp4 / .webm or YouTube link)"
                          value={slideCfg.bgVideoUrl ?? ""}
                          onChange={(e) => updateSlide(slug, { bgVideoUrl: e.target.value })}
                        />
                        <div className="form-grid-2">
                          <div className="field">
                            <label style={{ fontSize: 12 }}>Dark Overlay ({bgOverlay}%)</label>
                            <input
                              type="range"
                              min="0"
                              max="85"
                              value={bgOverlay}
                              onChange={(e) => updateSlide(slug, { bgOverlay: Number(e.target.value) })}
                            />
                          </div>
                          <div className="field">
                            <label style={{ fontSize: 12 }}>Text Color</label>
                            <select
                              className="select"
                              style={{ fontSize: 12, padding: "6px 8px" }}
                              value={textColor}
                              onChange={(e) => updateSlide(slug, { textColor: e.target.value })}
                            >
                              <option value="#FFFFFF">White Text</option>
                              <option value="#142D4E">Navy Text</option>
                              <option value="#111111">Black Text</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Side Custom PNG Product Image / Video */}
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid var(--line)",
                      borderRadius: 8,
                      padding: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 13, color: "#142D4E" }}>
                        Product Image (Transparent PNG) / Right-Side Video
                      </strong>
                      <button
                        type="button"
                        className={`btn btn-sm ${showRightMedia ? "btn-primary" : "btn-outline"}`}
                        onClick={() => updateSlide(slug, { showRightMedia: !showRightMedia })}
                      >
                        {showRightMedia ? "Show Product ✓" : "Hidden"}
                      </button>
                    </div>

                    {showRightMedia && (
                      <>
                        {/* Active Main Image Preview + Quick Pick (Respects Desktop vs Mobile Mode!) */}
                        {(() => {
                          const isMobMode = previewDevice === "mobile";
                          const activeFieldImg = isMobMode
                            ? slideCfg.mobileImage || ""
                            : customImage;
                          const shownPreview = isMobMode
                            ? slideCfg.mobileImage || previewBgImg
                            : previewBgImg;
                          return (
                            <>
                              <div
                                style={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 12,
                                  alignItems: "center",
                                  padding: 10,
                                  borderRadius: 6,
                                  background: "var(--surface)",
                                  border: "1px solid var(--line)",
                                }}
                              >
                                <div
                                  style={{
                                    width: 72,
                                    height: 72,
                                    borderRadius: 6,
                                    overflow: "hidden",
                                    border: "2px solid #142D4E",
                                    background: "#FFFFFF",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 10,
                                    color: "var(--mute)",
                                    flexShrink: 0,
                                  }}
                                >
                                  {shownPreview ? (
                                    <img
                                      src={shownPreview}
                                      alt={product.name}
                                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                                    />
                                  ) : (
                                    "No Img"
                                  )}
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0, flex: 1 }}>
                                  <strong style={{ fontSize: 12, color: "#142D4E" }}>
                                    {isMobMode
                                      ? activeFieldImg
                                        ? "📱 Mobile Hero Image: Custom Mobile Photo ✓ (Desktop unchanged)"
                                        : "📱 Mobile Hero Image: Using Desktop Photo (Upload below to set separate Mobile photo)"
                                      : activeFieldImg
                                        ? "🖥️ Desktop Hero Image: Custom Uploaded Photo ✓"
                                        : "🖥️ Desktop Hero Image: Default Product Photo"}
                                  </strong>
                                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                                    <label className="btn btn-primary btn-sm" style={{ cursor: "pointer" }}>
                                      {uploadingKey === (isMobMode ? `mpng-${slug}` : `png-${slug}`)
                                        ? "Uploading..."
                                        : isMobMode
                                          ? "📱 Upload Mobile Photo (PNG / JPG)"
                                          : "🖥️ Upload Desktop Photo (PNG / JPG)"}
                                      <input
                                        type="file"
                                        accept="image/png,image/webp,image/jpeg,image/*"
                                        onChange={(e) =>
                                          isMobMode
                                            ? handleUploadMobileImage(slug, e)
                                            : handleUploadCustomPng(slug, e)
                                        }
                                        style={{ display: "none" }}
                                      />
                                    </label>
                                    {activeFieldImg && (
                                      <button
                                        type="button"
                                        className="btn btn-outline btn-sm"
                                        onClick={() =>
                                          updateSlide(
                                            slug,
                                            isMobMode ? { mobileImage: "" } : { customImage: "" },
                                          )
                                        }
                                      >
                                        {isMobMode ? "Use Desktop Photo" : "Reset to Default Photo"}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Pick from Product's Existing Gallery Photos */}
                              {Array.isArray(product.images) && product.images.length > 0 && (
                                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                  <span className="form-note" style={{ margin: 0 }}>
                                    {isMobMode
                                      ? "Or click any photo below for MOBILE only (Desktop photo will NOT change):"
                                      : "Or click any photo from this product to show as DESKTOP Hero image:"}
                                  </span>
                                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                    {product.images.map((imgUrl, i) => {
                                      const isPicked = isMobMode
                                        ? slideCfg.mobileImage === imgUrl
                                        : customImage === imgUrl || (!customImage && i === 0);
                                      return (
                                        <button
                                          key={i}
                                          type="button"
                                          onClick={() =>
                                            updateSlide(
                                              slug,
                                              isMobMode
                                                ? {
                                                    mobileImage: imgUrl,
                                                    showRightMedia: true,
                                                  }
                                                : {
                                                    customImage: imgUrl,
                                                    showRightMedia: true,
                                                    videoUrl: "",
                                                  },
                                            )
                                          }
                                          style={{
                                            width: 56,
                                            height: 56,
                                            padding: 2,
                                            borderRadius: 6,
                                            border: isPicked ? "2px solid #142D4E" : "1px solid var(--line)",
                                            background: "#FFFFFF",
                                            cursor: "pointer",
                                            overflow: "hidden",
                                          }}
                                          title={`Use photo #${i + 1}`}
                                        >
                                          <img
                                            src={imgUrl}
                                            alt={`Option ${i + 1}`}
                                            style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 4 }}
                                          />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}

                        {/* Separate Mobile Product Image (Optional) */}
                        <div
                          style={{
                            border: "1px dashed var(--line)",
                            borderRadius: 8,
                            padding: 10,
                            background: "var(--surface)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <strong style={{ fontSize: 12, color: "#142D4E" }}>
                              📱 Mobile Product Image (Optional — uses Desktop image if empty)
                            </strong>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                                {uploadingKey === `mpng-${slug}` ? "Uploading..." : "Upload Mobile Image"}
                                <input
                                  type="file"
                                  accept="image/png,image/webp,image/jpeg,image/*"
                                  onChange={(e) => handleUploadMobileImage(slug, e)}
                                  style={{ display: "none" }}
                                />
                              </label>
                              {slideCfg.mobileImage && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => updateSlide(slug, { mobileImage: "" })}
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                            {slideCfg.mobileImage && (
                              <img
                                src={slideCfg.mobileImage}
                                alt="Mobile Preview"
                                style={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: 6,
                                  objectFit: "contain",
                                  background: "#FFFFFF",
                                  border: "1px solid var(--line)",
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <input
                              className="input"
                              style={{ fontSize: 12 }}
                              placeholder="Or paste mobile image URL (https://...)"
                              value={
                                (slideCfg.mobileImage || "").startsWith("data:image/")
                                  ? "Uploaded Mobile Image (Ready ✓)"
                                  : slideCfg.mobileImage || ""
                              }
                              readOnly={(slideCfg.mobileImage || "").startsWith("data:image/")}
                              onChange={(e) => updateSlide(slug, { mobileImage: e.target.value })}
                            />
                          </div>
                        </div>

                        {/* Photo Resize, Flip, Rotate & Move Controls */}
                        <div
                          style={{
                            border: "1px solid var(--line)",
                            borderRadius: 6,
                            padding: 12,
                            background: "var(--surface)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                            <strong style={{ fontSize: 12, color: "#142D4E" }}>
                              Adjust Photo (Size, Flip, Rotate &amp; Position)
                            </strong>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: "4px 10px", fontSize: 11 }}
                              onClick={() =>
                                updateSlide(slug, {
                                  imgScale: 100,
                                  imgFlipX: false,
                                  imgFlipY: false,
                                  imgRotate: 0,
                                  imgOffsetX: 0,
                                  imgOffsetY: 0,
                                })
                              }
                            >
                              Reset Position
                            </button>
                          </div>

                          <div className="form-grid-2">
                            <div className="field">
                              <label style={{ fontSize: 12 }}>
                                Photo Size ({slideCfg.imgScale ?? 100}%)
                              </label>
                              <input
                                type="range"
                                min="50"
                                max="180"
                                value={slideCfg.imgScale ?? 100}
                                onChange={(e) =>
                                  updateSlide(slug, { imgScale: Number(e.target.value) })
                                }
                              />
                            </div>
                            <div className="field">
                              <label style={{ fontSize: 12 }}>
                                Rotate ({slideCfg.imgRotate ?? 0}°)
                              </label>
                              <input
                                type="range"
                                min="-45"
                                max="45"
                                value={slideCfg.imgRotate ?? 0}
                                onChange={(e) =>
                                  updateSlide(slug, { imgRotate: Number(e.target.value) })
                                }
                              />
                            </div>
                          </div>

                          <div className="form-grid-2">
                            <div className="field">
                              <label style={{ fontSize: 12 }}>
                                Move Left / Right ({slideCfg.imgOffsetX ?? 0}px)
                              </label>
                              <input
                                type="range"
                                min="-120"
                                max="120"
                                value={slideCfg.imgOffsetX ?? 0}
                                onChange={(e) =>
                                  updateSlide(slug, { imgOffsetX: Number(e.target.value) })
                                }
                              />
                            </div>
                            <div className="field">
                              <label style={{ fontSize: 12 }}>
                                Move Up / Down ({slideCfg.imgOffsetY ?? 0}px)
                              </label>
                              <input
                                type="range"
                                min="-80"
                                max="80"
                                value={slideCfg.imgOffsetY ?? 0}
                                onChange={(e) =>
                                  updateSlide(slug, { imgOffsetY: Number(e.target.value) })
                                }
                              />
                            </div>
                          </div>

                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${slideCfg.imgFlipX ? "btn-primary" : "btn-outline"}`}
                              onClick={() =>
                                updateSlide(slug, { imgFlipX: !slideCfg.imgFlipX })
                              }
                            >
                              ⇄ Flip Left-Right {slideCfg.imgFlipX ? "✓" : ""}
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${slideCfg.imgFlipY ? "btn-primary" : "btn-outline"}`}
                              onClick={() =>
                                updateSlide(slug, { imgFlipY: !slideCfg.imgFlipY })
                              }
                            >
                              ⇅ Flip Top-Bottom {slideCfg.imgFlipY ? "✓" : ""}
                            </button>
                          </div>
                        </div>

                        <input
                          className="input"
                          style={{ fontSize: 12 }}
                          placeholder="Or right-side Product Video URL (.mp4 / .webm / YouTube — optional)"
                          value={slideCfg.videoUrl ?? ""}
                          onChange={(e) => updateSlide(slug, { videoUrl: e.target.value })}
                        />
                      </>
                    )}
                  </div>

                  {/* Text Fields */}
                  <div className="form-grid-2">
                    <div className="field">
                      <label>Headline Line 1</label>
                      <input
                        className="input"
                        placeholder="Care only"
                        value={slideCfg.headlineLine1 ?? ""}
                        onChange={(e) =>
                          updateSlide(slug, { headlineLine1: e.target.value })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Headline Line 2</label>
                      <input
                        className="input"
                        placeholder="what is pure."
                        value={slideCfg.headlineLine2 ?? ""}
                        onChange={(e) =>
                          updateSlide(slug, { headlineLine2: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label>Eyebrow Line</label>
                      <input
                        className="input"
                        placeholder="PARABEN-FREE · MADE IN INDIA"
                        value={slideCfg.eyebrow ?? ""}
                        onChange={(e) =>
                          updateSlide(slug, { eyebrow: e.target.value })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Button Text</label>
                      <input
                        className="input"
                        placeholder="Shop now"
                        value={slideCfg.primaryLabel ?? ""}
                        onChange={(e) =>
                          updateSlide(slug, { primaryLabel: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>Short Description</label>
                    <textarea
                      className="textarea"
                      rows={2}
                      placeholder="Product highlight shown in banner"
                      value={slideCfg.sub ?? ""}
                      onChange={(e) => updateSlide(slug, { sub: e.target.value })}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          Save Header Products
        </button>
      </div>
    </div>
  );
}
