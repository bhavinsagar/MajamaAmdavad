import { useEffect, useState } from "react";
import { saveSiteSettings, useSiteSettings } from "../hooks/useSiteSettings.js";
import { DEFAULT_PRIVACY_SECTIONS } from "../pages/PrivacyPage.jsx";
import { DEFAULT_TERMS_SECTIONS } from "../pages/TermsPage.jsx";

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

export default function AdminProfileTab({ token, onNotice }) {
  const siteSettings = useSiteSettings();
  const [brandNameDraft, setBrandNameDraft] = useState(() => siteSettings.brandName || "Majama Ahmedabad");
  const [logoUrlDraft, setLogoUrlDraft] = useState(() => siteSettings.logoUrl || "");
  const [brandOtpChannel, setBrandOtpChannel] = useState("email");
  const [brandOtpSent, setBrandOtpSent] = useState(false);
  const [brandOtpInput, setBrandOtpInput] = useState("");
  const [brandOtpToken, setBrandOtpToken] = useState("");
  const [brandOtpBusy, setBrandOtpBusy] = useState(false);
  const [brandOtpMsg, setBrandOtpMsg] = useState("");
  const [profileSection, setProfileSection] = useState("account");
  const [aboutDraft, setAboutDraft] = useState(() => siteSettings.aboutPage || {});
  const [contactDraft, setContactDraft] = useState(() => siteSettings.contactPage || {});
  const [privacyDraft, setPrivacyDraft] = useState(() => ({
    title: siteSettings.privacyPage?.title || "Privacy Policy",
    subtitle: siteSettings.privacyPage?.subtitle || "Last Updated: December 26, 2026",
    sections: Array.isArray(siteSettings.privacyPage?.sections)
      ? siteSettings.privacyPage.sections
      : DEFAULT_PRIVACY_SECTIONS,
  }));
  const [termsDraft, setTermsDraft] = useState(() => ({
    title: siteSettings.termsPage?.title || "Terms & Conditions",
    subtitle: siteSettings.termsPage?.subtitle || "Last Updated: December 26, 2026",
    sections: Array.isArray(siteSettings.termsPage?.sections)
      ? siteSettings.termsPage.sections
      : DEFAULT_TERMS_SECTIONS,
  }));
  const [pageSaveStatus, setPageSaveStatus] = useState("");
  const [pageSaveError, setPageSaveError] = useState("");
  const [brandOtpError, setBrandOtpError] = useState("");

  const brandOrLogoChanged =
    (brandNameDraft || "Majama Ahmedabad") !== (siteSettings.brandName || "Majama Ahmedabad") ||
    (logoUrlDraft || "") !== (siteSettings.logoUrl || "");
  const [username, setUsername] = useState("admin");
  const [newUsername, setNewUsername] = useState("admin");
  const [userBusy, setUserBusy] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryPhone, setRecoveryPhone] = useState("");

  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);

  const [newPhone, setNewPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch("/api/admin/profile", {
      headers: { "X-Admin-Token": token },
    })
      .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
      .then(({ ok, d }) => {
        if (!mounted) return;
        if (!ok) throw new Error(d.detail || "Could not load profile.");
        setUsername(d.username || "admin");
        setNewUsername(d.username || "admin");
        setRecoveryEmail(d.recoveryEmail || "");
        setRecoveryPhone(d.recoveryPhone || "");
        setNewEmail(d.recoveryEmail || "");
        setNewPhone(d.recoveryPhone || "");
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  async function handleSaveUsername(e) {
    e.preventDefault();
    setError("");
    const cleaned = newUsername.trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleaned)) {
      setError("Username must be 3–32 characters (letters, numbers, _ . - only).");
      return;
    }
    setUserBusy(true);
    try {
      const res = await fetch("/api/admin/profile/username", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({ username: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not update username.");
      setUsername(data.username || cleaned);
      setNewUsername(data.username || cleaned);
      onNotice?.(data.message || `Admin username updated to '${cleaned}'!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUserBusy(false);
    }
  }

  async function handleRequestOtp(channel) {
    setError("");
    const target = channel === "email" ? newEmail.trim() : newPhone.trim();
    if (channel === "email") setEmailBusy(true);
    else setPhoneBusy(true);
    try {
      const res = await fetch("/api/admin/profile/request-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({ channel, target }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not send OTP.");
      if (channel === "email") {
        setEmailOtpSent(true);
        setEmailOtp("");
      } else {
        setPhoneOtpSent(true);
        setPhoneOtp("");
      }
      onNotice?.(data.message || "OTP sent!");
    } catch (err) {
      setError(err.message);
    } finally {
      if (channel === "email") setEmailBusy(false);
      else setPhoneBusy(false);
    }
  }

  async function handleVerifyAndSave(channel) {
    setError("");
    const otp = (channel === "email" ? emailOtp : phoneOtp).trim();
    if (otp.length !== 6) {
      setError("Please enter the 6-digit OTP.");
      return;
    }
    if (channel === "email") setEmailBusy(true);
    else setPhoneBusy(true);
    try {
      const res = await fetch("/api/admin/profile/verify-save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({ channel, otp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Invalid OTP.");
      if (channel === "email") {
        setRecoveryEmail(data.recoveryEmail || newEmail);
        setEmailOtpSent(false);
        setEmailOtp("");
      } else {
        setRecoveryPhone(data.recoveryPhone || newPhone);
        setPhoneOtpSent(false);
        setPhoneOtp("");
      }
      onNotice?.(data.message || "Updated & verified!");
    } catch (err) {
      setError(err.message);
    } finally {
      if (channel === "email") setEmailBusy(false);
      else setPhoneBusy(false);
    }
  }

  async function handleSaveUsername(e) {
    e.preventDefault();
    setError("");
    const cleaned = newUsername.trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleaned)) {
      setError("Username must be 3–32 characters (letters, numbers, _ . - only).");
      return;
    }
    setUserBusy(true);
    try {
      const res = await fetch("/api/admin/profile/username", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({ username: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not update username.");
      setUsername(data.username || cleaned);
      setNewUsername(data.username || cleaned);
      onNotice?.(data.message || `Admin username updated to '${cleaned}'!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUserBusy(false);
    }
  }

  async function handleRequestBrandOtp() {
    setBrandOtpError("");
    setBrandOtpMsg("");
    setBrandOtpBusy(true);
    try {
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
      setBrandOtpMsg(data.message || "OTP verified! Now click Save Brand & Logo.");
    } catch (err) {
      setBrandOtpError(err.message);
    } finally {
      setBrandOtpBusy(false);
    }
  }

  function handleSaveBrandLogo() {
    if (brandOrLogoChanged && !brandOtpToken) {
      setBrandOtpError("OTP verification is required before saving Brand Name or Logo.");
      return;
    }
    saveSiteSettings(
      { ...siteSettings, brandName: brandNameDraft.trim() || "Majama Ahmedabad", logoUrl: logoUrlDraft.trim() },
      { brandOtpToken },
    );
    setBrandOtpToken("");
    setBrandOtpSent(false);
    setBrandOtpInput("");
    setBrandOtpMsg("");
    setBrandOtpError("");
    onNotice?.("Brand Name & Store Logo updated live!");
  }

  const PROFILE_SECTIONS = [
    { id: "account", label: "🔐 Account & OTP", hint: "Username, Email & Mobile" },
    { id: "brand", label: "🏷️ Brand & Logo", hint: "Store Name & Logo" },
    { id: "about_contact", label: "📄 About & Contact", hint: "Story, Mission & Info" },
    { id: "legal", label: "⚖️ Privacy & Terms", hint: "Privacy Policy & Terms" },
  ];

  return (
    <div className="editor-split-layout">
      <aside className="editor-sidebar" aria-label="Profile sections">
        {PROFILE_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            className={`editor-nav-btn${profileSection === sec.id ? " active" : ""}`}
            onClick={() => setProfileSection(sec.id)}
          >
            <strong>{sec.label}</strong>
            <span>{sec.hint}</span>
          </button>
        ))}
      </aside>

      <div className="editor-content-col">
      {profileSection === "account" && (
      <div
        className="admin-panel-card"
        style={{
          background: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #e2e8f0",
          borderTop: "5px solid #800020",
          padding: 24,
          boxShadow: "0 6px 20px rgba(20, 45, 78, 0.06)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#142D4E" }}>
            Admin Profile &amp; OTP Recovery
          </h2>
          <span style={{ background: "#fdf2f4", color: "#800020", border: "1px solid #800020", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999 }}>
            🔒 2-Step Protected
          </span>
        </div>
        <p className="muted" style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.5 }}>
          Forgot Password OTPs are sent <strong>strictly</strong> to your fixed Email or fixed Mobile. Changing either here requires OTP verification first.
        </p>

        {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}

        {loading ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div className="skeleton-shimmer" style={{ height: 42 }} />
            <div className="skeleton-shimmer" style={{ height: 90 }} />
            <div className="skeleton-shimmer" style={{ height: 90 }} />
          </div>
        ) : (
          <div style={{ display: "grid", gap: 18 }}>
            {/* Editable Admin Username */}
            <form
              onSubmit={handleSaveUsername}
              style={{
                padding: 14,
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                background: "#f8fafc",
                display: "grid",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                <strong style={{ color: "#142D4E", fontSize: 14 }}>👤 Admin Username</strong>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#142D4E" }}>
                  Current: {username}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  className="input"
                  style={{ flex: "1 1 220px" }}
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Enter new admin username"
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={userBusy}
                >
                  {userBusy ? "Saving..." : "Save Username"}
                </button>
              </div>
            </form>

            {/* Fixed Email with OTP Verification */}
            <div style={{ padding: 14, borderRadius: 12, border: "1px solid #e2e8f0", background: "#f8fafc", display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                <strong style={{ color: "#142D4E", fontSize: 14 }}>📧 Fixed Recovery Email ID</strong>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#800020" }}>
                  Current: {recoveryEmail || "Not set"}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  type="email"
                  className="input"
                  style={{ flex: "1 1 220px" }}
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Enter new recovery email"
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={emailBusy}
                  onClick={() => handleRequestOtp("email")}
                >
                  {emailBusy ? "Sending..." : "Send Email OTP →"}
                </button>
              </div>
              {emailOtpSent && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                  <input
                    className="input"
                    style={{ flex: "1 1 160px" }}
                    maxLength={6}
                    inputMode="numeric"
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit Email OTP"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={emailBusy}
                    onClick={() => handleVerifyAndSave("email")}
                  >
                    {emailBusy ? "Verifying..." : "Verify & Save Email ✓"}
                  </button>
                </div>
              )}
            </div>

            {/* Fixed Mobile with OTP Verification */}
            <div style={{ padding: 14, borderRadius: 12, border: "1px solid #e2e8f0", background: "#f8fafc", display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                <strong style={{ color: "#142D4E", fontSize: 14 }}>📱 Fixed Recovery Mobile Number</strong>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#800020" }}>
                  Current: {recoveryPhone ? `+91 ${recoveryPhone}` : "Not set"}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  type="tel"
                  className="input"
                  style={{ flex: "1 1 220px" }}
                  maxLength={10}
                  inputMode="numeric"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="Enter new 10-digit mobile"
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={phoneBusy}
                  onClick={() => handleRequestOtp("phone")}
                >
                  {phoneBusy ? "Sending..." : "Send Mobile OTP →"}
                </button>
              </div>
              {phoneOtpSent && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
                  <input
                    className="input"
                    style={{ flex: "1 1 160px" }}
                    maxLength={6}
                    inputMode="numeric"
                    value={phoneOtp}
                    onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit SMS OTP"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={phoneBusy}
                    onClick={() => handleVerifyAndSave("phone")}
                  >
                    {phoneBusy ? "Verifying..." : "Verify & Save Mobile ✓"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Store Brand Name & Logo (OTP Protected) */}
      {profileSection === "brand" && (
      <div
        className="admin-panel-card"
        style={{
          background: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #e2e8f0",
          borderTop: "5px solid #142D4E",
          padding: 24,
          boxShadow: "0 6px 20px rgba(20, 45, 78, 0.06)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#142D4E" }}>
            Store Brand Name &amp; Logo
          </h2>
          <span style={{ background: "#eef2f7", color: "#142D4E", border: "1px solid #142D4E", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999 }}>
            Live Storefront
          </span>
        </div>
        <p className="muted" style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.5 }}>
          Customize your store name and logo across the website. Changing either requires 6-digit OTP verification.
        </p>

        <div style={{ display: "grid", gap: 14 }}>
          <div className="field">
            <label htmlFor="prof-brand">Brand Name</label>
            <input
              id="prof-brand"
              className="input"
              value={brandNameDraft}
              onChange={(e) => setBrandNameDraft(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Store Logo</label>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14, marginBottom: 10 }}>
              <div
                style={{
                  padding: "8px 14px",
                  borderRadius: 10,
                  border: "1.5px solid #cbd5e1",
                  background: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 110,
                  height: 68,
                }}
              >
                <img
                  src={logoUrlDraft || "/logo.png"}
                  alt={brandNameDraft || "Logo Preview"}
                  style={{ maxHeight: 54, maxWidth: 160, objectFit: "contain" }}
                />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <label className="btn btn-outline btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      try {
                        const dataUrl = await compressLogoFile(file);
                        setLogoUrlDraft(dataUrl);
                      } catch {
                        // ignore invalid file
                      }
                    }}
                  />
                </label>
                {logoUrlDraft && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setLogoUrlDraft("")}
                  >
                    Reset Default
                  </button>
                )}
              </div>
            </div>
            <input
              className="input"
              placeholder="/logo.png or https://..."
              value={logoUrlDraft}
              onChange={(e) => setLogoUrlDraft(e.target.value)}
            />
          </div>

          {brandOrLogoChanged && (
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                border: "1.5px solid #800020",
                background: "#fdf2f4",
                display: "grid",
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 13.5, color: "#800020" }}>
                🔒 OTP Verification Required to Save Brand Name / Logo
              </strong>
              {brandOtpToken ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                  <span style={{ color: "#142D4E", fontSize: 13, fontWeight: 700 }}>
                    ✓ {brandOtpMsg || "OTP Verified!"}
                  </span>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveBrandLogo}>
                    Save Brand &amp; Logo ✓
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <button
                      type="button"
                      onClick={() => { setBrandOtpChannel("email"); setBrandOtpError(""); }}
                      style={{
                        padding: "7px 12px",
                        borderRadius: 999,
                        border: brandOtpChannel === "email" ? "2px solid #800020" : "1px solid #cbd5e1",
                        background: brandOtpChannel === "email" ? "#800020" : "#FFFFFF",
                        color: brandOtpChannel === "email" ? "#FFFFFF" : "#142D4E",
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      📧 Email OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => { setBrandOtpChannel("phone"); setBrandOtpError(""); }}
                      style={{
                        padding: "7px 12px",
                        borderRadius: 999,
                        border: brandOtpChannel === "phone" ? "2px solid #800020" : "1px solid #cbd5e1",
                        background: brandOtpChannel === "phone" ? "#800020" : "#FFFFFF",
                        color: brandOtpChannel === "phone" ? "#FFFFFF" : "#142D4E",
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      📱 Mobile OTP
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={brandOtpBusy}
                      onClick={handleRequestBrandOtp}
                    >
                      {brandOtpBusy ? "Sending..." : "Send OTP →"}
                    </button>
                  </div>
                  {brandOtpMsg && (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#142D4E" }}>{brandOtpMsg}</div>
                  )}
                  {brandOtpSent && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <input
                        className="input"
                        style={{ flex: "1 1 160px" }}
                        maxLength={6}
                        inputMode="numeric"
                        value={brandOtpInput}
                        onChange={(e) => setBrandOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={brandOtpBusy}
                        onClick={handleVerifyBrandOtp}
                      >
                        {brandOtpBusy ? "Verifying..." : "Verify OTP ✓"}
                      </button>
                    </div>
                  )}
                </>
              )}
              {brandOtpError && <div className="form-error">{brandOtpError}</div>}
            </div>
          )}
        </div>
      </div>
      )}

      {/* About & Contact Page Editor */}
      {profileSection === "about_contact" && (
      <div
        className="admin-panel-card"
        style={{
          background: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #e2e8f0",
          borderTop: "5px solid #800020",
          padding: 24,
          boxShadow: "0 6px 20px rgba(20, 45, 78, 0.06)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#142D4E" }}>
            About &amp; Contact Pages Editor
          </h2>
          <div style={{ display: "flex", gap: 8 }}>
            <a href="/about" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              About ↗
            </a>
            <a href="/contact" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              Contact ↗
            </a>
          </div>
        </div>
        <p className="muted" style={{ margin: "0 0 18px", fontSize: 13 }}>
          Edit your website&apos;s About Us story, Mission, and Contact page details directly from Profile.
        </p>

        <div style={{ display: "grid", gap: 14 }}>
          <strong style={{ fontSize: 13.5, color: "#800020" }}>1. About Page (Full Editor)</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { key: "showHero", label: "Header" },
              { key: "showStory", label: "Story & Quote" },
              { key: "showMission", label: "Mission Banner" },
              { key: "showValues", label: "Our Values" },
              { key: "showFounder", label: "Meet Story & Stats" },
              { key: "showCta", label: "Bottom CTA" },
            ].map((item) => {
              const on = aboutDraft[item.key] !== false;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`btn btn-sm ${on ? "btn-primary" : "btn-outline"}`}
                  onClick={() =>
                    setAboutDraft((p) => ({ ...p, [item.key]: !on }))
                  }
                >
                  {item.label}: {on ? "Visible ✓" : "Hidden"}
                </button>
              );
            })}
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>About Eyebrow</label>
              <input
                className="input"
                placeholder="About Majama Amdavad"
                value={aboutDraft.eyebrow || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, eyebrow: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>About Main Heading</label>
              <input
                className="input"
                placeholder="More Than Products. It's a Promise."
                value={aboutDraft.title || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
          </div>
          <div className="field">
            <label>About Subtitle</label>
            <input
              className="input"
              placeholder="Simple, honest, everyday essentials made for real homes and real routines."
              value={aboutDraft.subtitle || ""}
              onChange={(e) => setAboutDraft((p) => ({ ...p, subtitle: e.target.value }))}
            />
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Story Paragraph 1</label>
              <textarea
                className="textarea"
                rows={3}
                value={aboutDraft.storyP1 || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, storyP1: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Story Paragraph 2</label>
              <textarea
                className="textarea"
                rows={3}
                value={aboutDraft.storyP2 || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, storyP2: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Promise Quote</label>
              <input
                className="input"
                placeholder="“A few products that actually work — that's all you need.”"
                value={aboutDraft.quote || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, quote: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Quote Footer Label</label>
              <input
                className="input"
                placeholder="The Majama Amdavad Promise"
                value={aboutDraft.quoteAuthor || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, quoteAuthor: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Mission Eyebrow</label>
              <input
                className="input"
                placeholder="Our Mission"
                value={aboutDraft.missionEyebrow || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, missionEyebrow: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Mission Heading</label>
              <input
                className="input"
                placeholder="Quality That Keeps Its Word"
                value={aboutDraft.missionTitle || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, missionTitle: e.target.value }))}
              />
            </div>
          </div>
          <div className="field">
            <label>Mission Copy</label>
            <textarea
              className="textarea"
              rows={2}
              value={aboutDraft.missionCopy || ""}
              onChange={(e) => setAboutDraft((p) => ({ ...p, missionCopy: e.target.value }))}
            />
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label>Values Heading</label>
              <input
                className="input"
                placeholder="Our Values"
                value={aboutDraft.valuesTitle || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, valuesTitle: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Meet Story Heading</label>
              <input
                className="input"
                placeholder="Meet Majama Amdavad"
                value={aboutDraft.founderTitle || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, founderTitle: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Location Badge</label>
              <input
                className="input"
                placeholder="Ahmedabad, Gujarat"
                value={aboutDraft.founderLocation || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, founderLocation: e.target.value }))}
              />
            </div>
          </div>
          <div className="field">
            <label>Meet Story Photo (Optional Upload or URL)</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input
                className="input"
                style={{ flex: 1, minWidth: 200 }}
                placeholder="/about/founder.jpg or https://..."
                value={
                  (aboutDraft.founderImage || "").startsWith("data:image/")
                    ? "Uploaded Photo (Ready ✓)"
                    : aboutDraft.founderImage || ""
                }
                readOnly={(aboutDraft.founderImage || "").startsWith("data:image/")}
                onChange={(e) => setAboutDraft((p) => ({ ...p, founderImage: e.target.value }))}
              />
              <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      const dataUrl = await compressLogoFile(file, 720);
                      setAboutDraft((p) => ({ ...p, founderImage: dataUrl }));
                    } catch {
                      // ignore
                    }
                  }}
                />
              </label>
              {aboutDraft.founderImage && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setAboutDraft((p) => ({ ...p, founderImage: "" }))}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Meet Story Paragraph 1</label>
              <textarea
                className="textarea"
                rows={2}
                value={aboutDraft.founderP1 || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, founderP1: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Meet Story Paragraph 2</label>
              <textarea
                className="textarea"
                rows={2}
                value={aboutDraft.founderP2 || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, founderP2: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label>Stat 1 (e.g. Started / In Ahmedabad)</label>
              <input
                className="input"
                placeholder="In Ahmedabad"
                value={aboutDraft.stat1Value || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, stat1Value: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Stat 2 (e.g. Based In / Gujarat, India)</label>
              <input
                className="input"
                placeholder="Gujarat, India"
                value={aboutDraft.stat2Value || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, stat2Value: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Stat 3 (e.g. Approach / Simple)</label>
              <input
                className="input"
                placeholder="Simple and honest"
                value={aboutDraft.stat3Value || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, stat3Value: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label>Bottom CTA Heading</label>
              <input
                className="input"
                placeholder="Ready to Shop Quality Essentials?"
                value={aboutDraft.ctaTitle || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, ctaTitle: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Bottom CTA Subtitle</label>
              <input
                className="input"
                placeholder="Discover curated products..."
                value={aboutDraft.ctaSubtitle || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, ctaSubtitle: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Bottom CTA Button Text</label>
              <input
                className="input"
                placeholder="Explore Our Products →"
                value={aboutDraft.ctaBtnText || ""}
                onChange={(e) => setAboutDraft((p) => ({ ...p, ctaBtnText: e.target.value }))}
              />
            </div>
          </div>

          <hr style={{ border: "none", borderTop: "1px solid #e5ebf3", margin: "6px 0" }} />

          <strong style={{ fontSize: 13.5, color: "#800020" }}>2. Contact Page</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { key: "showHero", label: "Header" },
              { key: "showForm", label: "Inquiry Form" },
              { key: "showInfo", label: "Contact Info" },
              { key: "showSocial", label: "Social Links" },
              { key: "showBulkBox", label: "Bulk Orders Box" },
            ].map((item) => {
              const on = contactDraft[item.key] !== false;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`btn btn-sm ${on ? "btn-primary" : "btn-outline"}`}
                  onClick={() =>
                    setContactDraft((p) => ({ ...p, [item.key]: !on }))
                  }
                >
                  {item.label}: {on ? "Visible ✓" : "Hidden"}
                </button>
              );
            })}
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Contact Eyebrow</label>
              <input
                className="input"
                placeholder="Contact"
                value={contactDraft.eyebrow || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, eyebrow: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Contact Heading</label>
              <input
                className="input"
                placeholder="Get In Touch"
                value={contactDraft.title || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
          </div>
          <div className="field">
            <label>Contact Subtitle</label>
            <input
              className="input"
              placeholder="Product questions, order support, or bulk inquiries — send us a message and we'll help you next."
              value={contactDraft.subtitle || ""}
              onChange={(e) => setContactDraft((p) => ({ ...p, subtitle: e.target.value }))}
            />
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Contact Email</label>
              <input
                className="input"
                placeholder="support@majamaamdavad.in"
                value={contactDraft.email || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Contact Phone / WhatsApp</label>
              <input
                className="input"
                placeholder="+91 7984020623"
                value={contactDraft.phone || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Address (Shown in Contact Info)</label>
              <input
                className="input"
                placeholder="Ahmedabad, Gujarat"
                value={contactDraft.address || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Support Hours</label>
              <input
                className="input"
                placeholder="Mon–Sat, 10:00 AM – 6:00 PM IST"
                value={contactDraft.hours || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, hours: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Form Heading</label>
              <input
                className="input"
                placeholder="How can we help?"
                value={contactDraft.formTitle || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, formTitle: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Form Subtitle</label>
              <input
                className="input"
                placeholder="Questions about products, orders, or bulk inquiries."
                value={contactDraft.formSubtitle || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, formSubtitle: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label>Facebook URL</label>
              <input
                className="input"
                placeholder="https://facebook.com/..."
                value={contactDraft.facebookUrl || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, facebookUrl: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Instagram URL</label>
              <input
                className="input"
                placeholder="https://instagram.com/..."
                value={contactDraft.instagramUrl || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, instagramUrl: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>YouTube URL</label>
              <input
                className="input"
                placeholder="https://youtube.com/@..."
                value={contactDraft.youtubeUrl || ""}
                onChange={(e) => setContactDraft((p) => ({ ...p, youtubeUrl: e.target.value }))}
              />
            </div>
          </div>

          {pageSaveError && <div className="form-error">{pageSaveError}</div>}
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {pageSaveStatus && (
              <span style={{ fontSize: 13, fontWeight: 700, color: "#15803d" }}>
                ✓ {pageSaveStatus}
              </span>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setPageSaveError("");
                setPageSaveStatus("");
                try {
                  saveSiteSettings({
                    ...siteSettings,
                    aboutPage: aboutDraft,
                    contactPage: contactDraft,
                  });
                  setPageSaveStatus("About & Contact saved!");
                  onNotice?.("About & Contact page details saved!");
                } catch (err) {
                  setPageSaveError(err.message || "Could not save About & Contact.");
                }
              }}
            >
              Save About &amp; Contact ✓
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Privacy Policy & Terms of Service Editor */}
      {profileSection === "legal" && (
      <div
        className="admin-panel-card"
        style={{
          background: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #e2e8f0",
          borderTop: "5px solid #142D4E",
          padding: 24,
          boxShadow: "0 6px 20px rgba(20, 45, 78, 0.06)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#142D4E" }}>
            Privacy Policy &amp; Terms of Service Editor
          </h2>
          <div style={{ display: "flex", gap: 8 }}>
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              Privacy ↗
            </a>
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
              Terms ↗
            </a>
          </div>
        </div>
        <p className="muted" style={{ margin: "0 0 18px", fontSize: 13 }}>
          Edit your store&apos;s Privacy Policy and Terms &amp; Conditions pages directly from Profile.
        </p>

        <div style={{ display: "grid", gap: 14 }}>
          <strong style={{ fontSize: 13.5, color: "#800020" }}>1. Privacy Policy</strong>
          <div className="form-grid-2">
            <div className="field">
              <label>Page Title</label>
              <input
                className="input"
                value={privacyDraft.title}
                onChange={(e) => setPrivacyDraft((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Subtitle (Last Updated)</label>
              <input
                className="input"
                value={privacyDraft.subtitle}
                onChange={(e) => setPrivacyDraft((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>
          </div>
          {privacyDraft.sections.map((sec, idx) => (
            <div
              key={`priv-${idx}`}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: 12,
                background: "#f8fafc",
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  className="input"
                  placeholder="Section Heading"
                  value={sec.title}
                  onChange={(e) =>
                    setPrivacyDraft((p) => ({
                      ...p,
                      sections: p.sections.map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s,
                      ),
                    }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ color: "#800020", borderColor: "#800020" }}
                  onClick={() =>
                    setPrivacyDraft((p) => ({
                      ...p,
                      sections: p.sections.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  ✕
                </button>
              </div>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Section details..."
                value={sec.body}
                onChange={(e) =>
                  setPrivacyDraft((p) => ({
                    ...p,
                    sections: p.sections.map((s, i) =>
                      i === idx ? { ...s, body: e.target.value } : s,
                    ),
                  }))
                }
              />
            </div>
          ))}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ width: "fit-content" }}
            onClick={() =>
              setPrivacyDraft((p) => ({
                ...p,
                sections: [...p.sections, { title: "New Section", body: "" }],
              }))
            }
          >
            + Add Privacy Section
          </button>

          <hr style={{ border: "none", borderTop: "1px solid #e5ebf3", margin: "6px 0" }} />

          <strong style={{ fontSize: 13.5, color: "#800020" }}>2. Terms &amp; Conditions</strong>
          <div className="form-grid-2">
            <div className="field">
              <label>Page Title</label>
              <input
                className="input"
                value={termsDraft.title}
                onChange={(e) => setTermsDraft((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Subtitle (Last Updated)</label>
              <input
                className="input"
                value={termsDraft.subtitle}
                onChange={(e) => setTermsDraft((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>
          </div>
          {termsDraft.sections.map((sec, idx) => (
            <div
              key={`term-${idx}`}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: 12,
                background: "#f8fafc",
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  className="input"
                  placeholder="Section Heading"
                  value={sec.title}
                  onChange={(e) =>
                    setTermsDraft((p) => ({
                      ...p,
                      sections: p.sections.map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s,
                      ),
                    }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ color: "#800020", borderColor: "#800020" }}
                  onClick={() =>
                    setTermsDraft((p) => ({
                      ...p,
                      sections: p.sections.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  ✕
                </button>
              </div>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Section details..."
                value={sec.body}
                onChange={(e) =>
                  setTermsDraft((p) => ({
                    ...p,
                    sections: p.sections.map((s, i) =>
                      i === idx ? { ...s, body: e.target.value } : s,
                    ),
                  }))
                }
              />
            </div>
          ))}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ width: "fit-content" }}
            onClick={() =>
              setTermsDraft((p) => ({
                ...p,
                sections: [...p.sections, { title: "New Term", body: "" }],
              }))
            }
          >
            + Add Terms Section
          </button>

          {pageSaveError && <div className="form-error">{pageSaveError}</div>}
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {pageSaveStatus && (
              <span style={{ fontSize: 13, fontWeight: 700, color: "#15803d" }}>
                ✓ {pageSaveStatus}
              </span>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setPageSaveError("");
                setPageSaveStatus("");
                try {
                  saveSiteSettings({
                    ...siteSettings,
                    privacyPage: privacyDraft,
                    termsPage: termsDraft,
                  });
                  setPageSaveStatus("Privacy Policy & Terms saved!");
                  onNotice?.("Privacy Policy & Terms of Service saved!");
                } catch (err) {
                  setPageSaveError(err.message || "Could not save Privacy & Terms.");
                }
              }}
            >
              Save Privacy &amp; Terms ✓
            </button>
          </div>
        </div>
      </div>
      )}
      </div>
    </div>
  );
}
