import { Link } from "react-router-dom";
import { siteConfig } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

export const DEFAULT_TERMS_SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By browsing or placing an order on the Majama Ahmedabad website, you agree to these Terms & Conditions.",
  },
  {
    title: "2. Orders & Pricing",
    body: "All prices are listed in Indian Rupees (INR). Final order totals and shipping charges are calculated and confirmed by the server at checkout. Free delivery applies on all orders.",
  },
  {
    title: "3. Payment Options",
    body: "We support Cash on Delivery (COD) so you can pay when your order arrives at your doorstep.",
  },
  {
    title: "4. Shipping & Delivery",
    body: "Confirmed orders are typically dispatched within 1–2 business days and delivered within 3–5 business days across India.",
  },
  {
    title: "5. Bulk Inquiries",
    body: "Bulk order inquiries are for quotation purposes only. Wholesale terms and pricing are confirmed separately.",
  },
  {
    title: "6. Contact Information",
    body: `Questions about these Terms? Email ${siteConfig.email}, WhatsApp ${siteConfig.phone}, or visit our Contact page.`,
  },
];

export default function TermsPage() {
  const settings = useSiteSettings();
  const tp = settings.termsPage || {};
  const sections =
    Array.isArray(tp.sections) && tp.sections.length > 0
      ? tp.sections
      : DEFAULT_TERMS_SECTIONS;

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">{tp.eyebrow || "Legal"}</p>
          <h1 className="page-title">{tp.title || "Terms & Conditions"}</h1>
          <p className="page-subtitle">
            {tp.subtitle || "Last Updated: December 26, 2026"}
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
            Related: <Link to="/privacy" className="text-link">Privacy Policy</Link> ·{" "}
            <Link to="/contact" className="text-link">Contact</Link>
          </p>
        </div>
      </section>
    </>
  );
}

