import ContactForms from "../components/ContactForms.jsx";
import { InstagramIcon, WhatsAppIcon } from "../components/Icons.jsx";
import { siteConfig } from "../data/siteConfig.js";

export default function ContactPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Contact</p>
          <h1 className="page-title">Get In Touch</h1>
          <p className="page-subtitle">
            Product questions, order support, or bulk inquiries — send us a
            message and we&apos;ll help you next.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-grid">
          <ContactForms />

          <aside style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            <div>
              <h2 className="panel-title">Contact Info</h2>
              <ul style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
                <li>
                  <span style={{ color: "var(--mute)" }}>Email · </span>
                  <a href={`mailto:${siteConfig.email}`} className="text-link">
                    {siteConfig.email}
                  </a>
                </li>
                <li>
                  <span style={{ color: "var(--mute)" }}>Phone · </span>
                  {siteConfig.phone}
                </li>
                <li>
                  <span style={{ color: "var(--mute)" }}>Hours · </span>
                  Mon–Sat, 10:00 AM – 6:00 PM IST
                </li>
              </ul>
            </div>

            <div>
              <h2 className="panel-title">Social</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {siteConfig.instagram && (
                  <a
                    href={siteConfig.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                  >
                    <span className="icon-box">
                      <InstagramIcon />
                    </span>
                    <span>@majamaamdavad</span>
                  </a>
                )}
                <a
                  href={siteConfig.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14 }}
                >
                  <span className="icon-box">
                    <WhatsAppIcon />
                  </span>
                  <span>{siteConfig.phone}</span>
                </a>
              </div>
            </div>

            <div className="panel" style={{ background: "var(--surface)" }}>
              <p className="eyebrow">Bulk Orders</p>
              <p className="form-note" style={{ marginTop: 10, fontSize: 14, color: "var(--ink-soft)" }}>
                Looking for wholesale or salon supply? Use the{" "}
                <strong>Bulk Order Inquiry</strong> tab and share quantity and city
                for a faster quote.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

