import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/data/products";
import { buildMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(staticPageSeo["/terms"]);

const sections = [
  {
    title: "1. Acceptance of Terms",
    body: "By accessing or using the Rebikon website, you agree to these Terms & Conditions. If you do not agree, please do not use the site.",
  },
  {
    title: "2. Use of Website",
    body: "You agree to use this website only for lawful purposes and in a way that does not infringe the rights of others or restrict anyone else’s use of the site. This site is informational and does not include user accounts, wishlists, newsletter signups, or on-site checkout.",
  },
  {
    title: "3. Product Information & Pricing",
    body: "Product details, prices, and offers shown on this website are for information only. The final price, taxes, availability, and purchase terms are those displayed on Amazon, Flipkart, or Meesho at the time of checkout.",
  },
  {
    title: "4. Third-Party Purchase Disclaimer",
    body: "Rebikon redirects shoppers to Amazon, Flipkart, or Meesho to complete purchases. Orders, payment, shipping, returns, cancellations, and refunds are governed by that marketplace’s own policies — not Rebikon’s website terms. For order issues, contact the marketplace support first. You can also reach us via the Contact page if you need help finding the right listing.",
  },
  {
    title: "5. Contact & Bulk Inquiries",
    body: "General and bulk-order inquiries submitted through our Contact page or WhatsApp are for communication only. Submitting a form does not create a contract of sale. Any wholesale or bulk arrangement is confirmed separately in writing.",
  },
  {
    title: "6. Intellectual Property",
    body: "The Rebikon name, logo, product names, copy, images, and site design are owned by Rebikon or its licensors. You may not copy or reuse them without written permission.",
  },
  {
    title: "7. Limitation of Liability",
    body: "To the fullest extent permitted by law, Rebikon is not liable for indirect, incidental, or consequential damages arising from use of this website or third-party purchase experiences on Amazon, Flipkart, or Meesho.",
  },
  {
    title: "8. Governing Law",
    body: "These terms are governed by the laws of India. Disputes shall be subject to the exclusive jurisdiction of the courts in India.",
  },
  {
    title: "9. Contact Information",
    body: `Questions about these Terms? Email ${site.email}, WhatsApp ${site.phone}, or use our Contact page.`,
  },
];

export default function TermsPage() {
  return (
    <>
      <section className="border-b border-line bg-white pt-28 sm:pt-32">
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <p className="text-xs uppercase tracking-[0.22em] text-mute">Legal</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            Terms & Conditions
          </h1>
          <p className="mt-4 text-sm text-mute">Last Updated: September 28, 2026</p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl space-y-10 px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-sm leading-relaxed text-mute">
          These terms cover use of the Rebikon website. Shopping and payment are
          handled on Amazon, Flipkart, or Meesho under each platform’s own rules.
        </p>
        {sections.map((s) => (
          <div key={s.title}>
            <h2 className="font-display text-2xl text-ink">{s.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{s.body}</p>
          </div>
        ))}
        <p className="border-t border-line pt-8 text-sm text-mute">
          Related:{" "}
          <Link href="/privacy" className="text-ink underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          {" · "}
          <Link href="/contact" className="text-ink underline-offset-4 hover:underline">
            Contact
          </Link>
        </p>
      </section>
    </>
  );
}
