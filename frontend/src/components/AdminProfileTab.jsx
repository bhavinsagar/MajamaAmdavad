import { useEffect, useState } from "react";

export default function AdminProfileTab({ token, onNotice }) {
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryPhone, setRecoveryPhone] = useState("");
  const [username, setUsername] = useState("admin");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
        setRecoveryEmail(d.recoveryEmail || "");
        setRecoveryPhone(d.recoveryPhone || "");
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

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    const digits = recoveryPhone.replace(/\D/g, "").slice(-10);
    if (!recoveryEmail.includes("@")) {
      setError("Please enter a valid recovery email address.");
      return;
    }
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Token": token,
        },
        body: JSON.stringify({
          recoveryEmail: recoveryEmail.trim().toLowerCase(),
          recoveryPhone: digits,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not save profile.");
      setRecoveryEmail(data.recoveryEmail || recoveryEmail);
      setRecoveryPhone(data.recoveryPhone || digits);
      onNotice?.(data.message || "Admin recovery email & mobile saved!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: 620, display: "grid", gap: 18 }}>
      <div className="admin-panel-card" style={{ borderLeft: "5px solid #800020" }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 18, color: "#142D4E" }}>
          Admin Profile &amp; 2-Step OTP Recovery
        </h2>
        <p className="muted" style={{ margin: "0 0 16px", fontSize: 13 }}>
          Forgot Password OTPs are sent <strong>only</strong> to this fixed Email &amp; Mobile Number. Only a logged-in Admin can change them here.
        </p>

        {loading ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div className="skeleton-shimmer" style={{ height: 42 }} />
            <div className="skeleton-shimmer" style={{ height: 42 }} />
            <div className="skeleton-shimmer" style={{ height: 42 }} />
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
            <div className="field">
              <label>Admin Username</label>
              <input className="input" value={username} disabled style={{ background: "#f8fafc" }} />
            </div>
            <div className="field">
              <label htmlFor="admin-rec-email">Fixed Recovery Email ID *</label>
              <input
                id="admin-rec-email"
                type="email"
                className="input"
                required
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="your-admin-email@gmail.com"
              />
            </div>
            <div className="field">
              <label htmlFor="admin-rec-phone">Fixed Recovery Mobile Number (10 digits) *</label>
              <input
                id="admin-rec-phone"
                type="tel"
                className="input"
                required
                maxLength={10}
                inputMode="numeric"
                value={recoveryPhone}
                onChange={(e) => setRecoveryPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="9876543210"
              />
            </div>

            {error && <div className="form-error">{error}</div>}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ borderRadius: 10, justifySelf: "start" }}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Recovery Details"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
