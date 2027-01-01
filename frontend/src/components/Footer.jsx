import { useState } from "react";
import { Link } from "react-router-dom";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { EmailIcon, WhatsAppIcon } from "./Icons.jsx";

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        fill="#FFFFFF"
        d="M13.5 19v-6.2h2.08l.31-2.42H13.5V8.83c0-.7.19-1.18 1.2-1.18h1.28V5.48c-.22-.03-.98-.1-1.87-.1-1.85 0-3.11 1.13-3.11 3.2v1.8H8.9v2.42H11V19h2.5z"
      />
    </svg>
  );
}

function InstagramBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <defs>
        <radialGradient id="igGradFooter" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igGradFooter)" />
      <rect x="5.5" y="5.5" width="13" height="13" rx="3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
      <circle cx="16.2" cy="7.8" r="1" fill="#FFFFFF" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path
        fill="#FF0000"
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
      />
      <path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export default function Footer() {
  const settings = useSiteSettings();
  const f = settings.footer || {};
  const [subEmail, setSubEmail] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const [subStatus, setSubStatus] = useState("");
  if (f.enabled === false) return null;

  async function handleSubscribe(e) {
    e.preventDefault();
    if (!subEmail.trim()) return;
    setSubBusy(true);
    setSubStatus("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: subEmail.trim(), source: "Footer" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Could not subscribe.");
      setSubStatus(data.message || "Subscribed! Check your email for product offers.");
      setSubEmail("");
    } catch (err) {
      setSubStatus(err.message);
    } finally {
      setSubBusy(false);
    }
  }

  const brandName = settings.brandName || "Majama Ahmedabad";

  return (
    <footer className="site-footer footer-centered">
      <div className="container footer-centered-inner">
        <Link to="/" className="footer-centered-logo-link" aria-label={`${brandName} home`}>
          <img src={settings.logoUrl || "/logo.png"} alt={brandName} className="footer-centered-logo" />
        </Link>

        <h3 className="footer-address-heading">
          {f.addressTitle || "Our Shop Address"}
        </h3>

        {f.address?.trim() ? (
          <p className="footer-address-text">{f.address}</p>
        ) : (
          f.tagline?.trim() && <p className="footer-address-text">{f.tagline}</p>
        )}

        {f.phone && (
          <p className="footer-phone-row">
            <a
              href={f.whatsapp || `tel:${f.phone.replace(/\s+/g, "")}`}
              target={f.whatsapp ? "_blank" : undefined}
              rel={f.whatsapp ? "noopener noreferrer" : undefined}
            >
              <span aria-hidden="true">✆</span> : {f.phone}
            </a>
          </p>
        )}

        {f.email?.trim() && (
          <p className="footer-phone-row" style={{ marginTop: 0 }}>
            <a href={`mailto:${f.email.trim()}`}>
              <span aria-hidden="true">✉</span> : {f.email.trim()}
            </a>
          </p>
        )}

        <div className="footer-centered-socials">
          {[
            { url: f.facebook, label: "Facebook", icon: <FacebookIcon /> },
            { url: f.instagram, label: "Instagram", icon: <InstagramBrandIcon /> },
            { url: f.youtube, label: "YouTube", icon: <YouTubeIcon /> },
            { url: f.whatsapp, label: "WhatsApp", icon: <span style={{ color: "#25D366", display: "inline-flex" }}><WhatsAppIcon size={24} /></span> },
            {
              url: f.email?.trim() ? `mailto:${f.email.trim()}` : "",
              label: "Email",
              icon: <EmailIcon />,
              isMail: true,
            },
          ].map(({ url, label, icon, isMail }) => {
            const cleanUrl = (url || "").trim();
            const hasLink = Boolean(cleanUrl && cleanUrl !== "#");
            if (!hasLink) {
              if (label === "WhatsApp" || label === "Email") return null;
              return (
                <span
                  key={label}
                  className="footer-social-blue"
                  aria-label={label}
                  style={{ cursor: "default" }}
                >
                  {icon}
                </span>
              );
            }
            return (
              <a
                key={label}
                href={cleanUrl}
                target={isMail ? undefined : "_blank"}
                rel={isMail ? undefined : "noopener noreferrer"}
                className="footer-social-blue"
                aria-label={label}
              >
                {icon}
              </a>
            );
          })}
        </div>

        <div className="footer-centered-bottom">
          {f.showSubscribe !== false && (
            <form
              onSubmit={handleSubscribe}
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 8,
                maxWidth: 440,
                margin: "0 auto 16px",
              }}
            >
              <input
                type="email"
                required
                placeholder={f.subscribePlaceholder || "Enter email for product catalog & offers..."}
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                style={{
                  flex: "1 1 220px",
                  padding: "9px 12px",
                  borderRadius: 999,
                  border: "1.5px solid #142D4E",
                  fontSize: 13,
                  color: "#142D4E",
                  background: "#FFFFFF",
                }}
              />
              <button
                type="submit"
                disabled={subBusy}
                style={{
                  padding: "9px 18px",
                  borderRadius: 999,
                  border: "none",
                  background: "#800020",
                  color: "#FFFFFF",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {subBusy ? "Sending..." : f.subscribeButtonText || "Subscribe →"}
              </button>
              {subStatus && (
                <p style={{ width: "100%", margin: "4px 0 0", fontSize: 12, fontWeight: 700, color: "#142D4E" }}>
                  {subStatus}
                </p>
              )}
            </form>
          )}
          <p className="footer-copy-line">
            {f.copyrightText || `© ${new Date().getFullYear()} | ${brandName} |`}
          </p>
          {f.showBottomLinks !== false && (
            <p className="footer-policy-line">
              <span>·</span>
              <Link to="/privacy">Privacy policy</Link>
              <span>·</span>
              <Link to="/terms">Terms of service</Link>
              <span>·</span>
              <Link to="/contact">Contact us</Link>
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}

