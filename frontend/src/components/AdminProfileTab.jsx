import { useEffect, useState } from "react";

export default function AdminProfileTab({ token, onNotice }) {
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

  return () => {
      mounted = false;
    };
  }, [token]);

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

  return (
    <div style={{ maxWidth: 660, display: "grid", gap: 18 }}>
      <div className="admin-panel-card" style={{ borderLeft: "5px solid #800020" }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 18, color: "#142D4E" }}>
          Admin Profile &amp; Fixed OTP Recovery
        </h2>
        <p className="muted" style={{ margin: "0 0 16px", fontSize: 13 }}>
          Forgot Password OTPs are sent <strong>strictly</strong> to your fixed Email (via Email) or fixed Mobile (via SMS). Changing either here requires OTP verification first.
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
    </div>
  );
}
