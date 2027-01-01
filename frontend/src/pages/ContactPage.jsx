import ContactForms from "../components/ContactForms.jsx";
import { InstagramIcon, WhatsAppIcon } from "../components/Icons.jsx";
import { siteConfig } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

export default function ContactPage() {
  const settings = useSiteSettings();
  const cp = settings.contactPage || {};
  const ft = settings.footer || {};
  const email = cp.email?.trim() || ft.email?.trim() || siteConfig.email || "";
  const phone = cp.phone?.trim() || ft.phone?.trim() || siteConfig.phone || "";
  const address = cp.address?.trim() || ft.address?.trim() || "";
  const hours = cp.hours?.trim() || "Mon–Sat, 10:00 AM – 6:00 PM IST";
  const instaUrl = cp.instagramUrl?.trim() || ft.instagramUrl?.trim() || siteConfig.instagram;
  const instaHandle = cp.instagramHandle?.trim() || "@majamaamdavad";
  const whatsappUrl = cp.whatsappUrl?.trim() || ft.whatsappUrl?.trim() || siteConfig.whatsapp;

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
                  {instaUrl && (
                    <a
                      href={instaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                    >
                      <span className="icon-box">
                        <InstagramIcon />
                      </span>
                      <span>{instaHandle}</span>
                    </a>
                  )}
                  {whatsappUrl && phone && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                    >
                      <span className="icon-box">
                        <WhatsAppIcon />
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

