import ContactForms from "../components/ContactForms.jsx";
import { WhatsAppIcon } from "../components/Icons.jsx";
import { siteConfig } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

function ContactFacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#1877F2" />
      <path
        fill="#FFFFFF"
        d="M13.5 19v-6.2h2.08l.31-2.42H13.5V8.83c0-.7.19-1.18 1.2-1.18h1.28V5.48c-.22-.03-.98-.1-1.87-.1-1.85 0-3.11 1.13-3.11 3.2v1.8H8.9v2.42H11V19h2.5z"
      />
    </svg>
  );
}

function ContactInstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <defs>
        <radialGradient id="igGradContact" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igGradContact)" />
      <rect x="5.5" y="5.5" width="13" height="13" rx="3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
      <circle cx="16.2" cy="7.8" r="1" fill="#FFFFFF" />
    </svg>
  );
}

function ContactYouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#FF0000"
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
      />
      <path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export default function ContactPage() {
  const settings = useSiteSettings();
  const cp = settings.contactPage || {};
  const ft = settings.footer || {};
  const email = cp.email?.trim() || ft.email?.trim() || siteConfig.email || "";
  const phone = cp.phone?.trim() || ft.phone?.trim() || siteConfig.phone || "";
  const address = cp.address?.trim() || ft.address?.trim() || "";
  const hours = cp.hours?.trim() || "Mon–Sat, 10:00 AM – 6:00 PM IST";
  const fbUrl = cp.facebookUrl?.trim() || ft.facebook?.trim() || "";
  const instaUrl = cp.instagramUrl?.trim() || ft.instagram?.trim() || ft.instagramUrl?.trim() || siteConfig.instagram || "";
  const instaHandle = cp.instagramHandle?.trim() || "@majamaamdavad";
  const ytUrl = cp.youtubeUrl?.trim() || ft.youtube?.trim() || "";
  const whatsappUrl = cp.whatsappUrl?.trim() || ft.whatsapp?.trim() || ft.whatsappUrl?.trim() || siteConfig.whatsapp || "";

  return (
    <>
      {cp.showHero !== false && (
        <section className="page-hero">
          <div className="container">
            <p className="eyebrow">{cp.eyebrow || "Contact"}</p>
            <h1 className="page-title">{cp.title || "Get In Touch"}</h1>
            <p className="page-subtitle">
              {cp.subtitle ||
                "Product questions, order support, or bulk inquiries — send us a message and we'll help you next."}
            </p>
          </div>
        </section>
      )}

      <section className="section">
        <div
          className="container contact-grid"
          style={cp.showForm === false ? { gridTemplateColumns: "1fr" } : undefined}
        >
          {cp.showForm !== false && <ContactForms />}

          <aside style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            {cp.showInfo !== false && (
              <div>
                <h2 className="panel-title">Contact Info</h2>
                <ul style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
                  {email && (
                    <li>
                      <span style={{ color: "var(--mute)" }}>Email · </span>
                      <a href={`mailto:${email}`} className="text-link">
                        {email}
                      </a>
                    </li>
                  )}
                  {phone && (
                    <li>
                      <span style={{ color: "var(--mute)" }}>Phone · </span>
                      {phone}
                    </li>
                  )}
                  {address && (
                    <li>
                      <span style={{ color: "var(--mute)" }}>Address · </span>
                      {address}
                    </li>
                  )}
                  {hours && (
                    <li>
                      <span style={{ color: "var(--mute)" }}>Hours · </span>
                      {hours}
                    </li>
                  )}
                </ul>
              </div>
            )}

            {cp.showSocial !== false && (
              <div>
                <h2 className="panel-title">Social</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {fbUrl && fbUrl !== "#" && (
                    <a
                      href={fbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                    >
                      <span className="icon-box">
                        <ContactFacebookIcon />
                      </span>
                      <span>{cp.facebookHandle?.trim() || "Facebook"}</span>
                    </a>
                  )}
                  {instaUrl && instaUrl !== "#" && (
                    <a
                      href={instaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                    >
                      <span className="icon-box">
                        <ContactInstagramIcon />
                      </span>
                      <span>{instaHandle}</span>
                    </a>
                  )}
                  {ytUrl && ytUrl !== "#" && (
                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                    >
                      <span className="icon-box">
                        <ContactYouTubeIcon />
                      </span>
                      <span>{cp.youtubeHandle?.trim() || "YouTube"}</span>
                    </a>
                  )}
                  {whatsappUrl && phone && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                    >
                      <span className="icon-box" style={{ color: "#25D366" }}>
                        <WhatsAppIcon size={18} />
                      </span>
                      <span>{phone}</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {cp.showBulkBox !== false && (
              <div className="panel" style={{ background: "var(--surface)" }}>
                <p className="eyebrow">{cp.bulkEyebrow || "Bulk Orders"}</p>
                <p className="form-note" style={{ marginTop: 10, fontSize: 14, color: "var(--ink-soft)" }}>
                  {cp.bulkText ||
                    "Looking for wholesale or bulk supply? Use the Bulk Order Inquiry tab and share quantity and city for a faster quote."}
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}

