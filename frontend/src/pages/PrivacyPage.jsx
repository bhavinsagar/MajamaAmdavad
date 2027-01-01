import { Link } from "react-router-dom";
import { siteConfig } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

export const DEFAULT_PRIVACY_SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you place an order, submit a contact form, or send a bulk inquiry, we collect the details you provide — such as your name, email address, mobile number, shipping address, and order notes.",
  },
  {
    title: "2. How We Use Your Information",
    body: "We use your information to process and deliver orders, confirm Cash on Delivery or online payments, respond to support or bulk inquiries, and improve our products. We never sell your personal data.",
  },
  {
    title: "3. Payment Information",
    body: "Majama Ahmedabad never stores raw credit/debit card numbers or CVV codes on our servers. Only payment method status and transaction reference IDs are recorded to verify and track your order.",
  },
  {
    title: "4. Website Analytics & Privacy",
    body: "To improve store performance and understand which products interest our visitors, we collect anonymous page-visit and shopping-funnel analytics (pages viewed, device type, browser, and traffic source). IP addresses are one-way cryptographic hashed before storage, automated bots are filtered out, and no raw IP addresses or personal identities are exposed in analytics.",
  },
  {
    title: "5. Local Storage",
    body: "Your shopping cart and anonymous session ID are stored in your browser's local storage so your selected items remain available while browsing.",
  },
  {
    title: "6. Data Security",
    body: "Order and inquiry records are stored in MongoDB with server-side validation for prices, quantities, and totals. Visitor analytics dashboards are strictly restricted to authenticated store administrators.",
  },
  {
    title: "7. Contact Us",
    body: `For privacy questions, email ${siteConfig.email}, WhatsApp ${siteConfig.phone}, or use our Contact page.`,
  },
];

export default function PrivacyPage() {
  const settings = useSiteSettings();
  const pp = settings.privacyPage || {};
  const sections =
    Array.isArray(pp.sections) && pp.sections.length > 0
      ? pp.sections
      : DEFAULT_PRIVACY_SECTIONS;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">{pp.eyebrow || "Legal"}</p>
          <h1 className="page-title">{pp.title || "Privacy Policy"}</h1>
          <p className="page-subtitle">
            {pp.subtitle || "Last Updated: December 26, 2026"}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container legal-container">
          {sections.map((section) => (
            <div key={section.title} className="legal-block">
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </div>
          ))}
          <p className="form-note" style={{ borderTop: "1px solid var(--line)", paddingTop: 20 }}>
            Related: <Link to="/terms" className="text-link">Terms &amp; Conditions</Link> ·{" "}
            <Link to="/contact" className="text-link">Contact</Link>
          </p>
        </div>
      </section>
    </>
  );
}

