import { useState } from "react";
import { Link } from "react-router-dom";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { EmailIcon, InstagramIcon, WhatsAppIcon } from "./Icons.jsx";

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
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
            { url: f.instagram, label: "Instagram", icon: <InstagramIcon /> },
            { url: f.youtube, label: "YouTube", icon: <YouTubeIcon /> },
            { url: f.whatsapp, label: "WhatsApp", icon: <WhatsAppIcon /> },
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

