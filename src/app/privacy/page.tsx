import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/data/products";
import { buildMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(staticPageSeo["/privacy"]);

const sections = [
  {
    title: "1. Information We Collect",
    body: `We may collect personal details you choose to share when you contact us — for example your name, email, phone number, and message content through our Contact page forms (general inquiry or bulk order inquiry) or when you message us on WhatsApp. We do not run a newsletter signup, user accounts, or on-site checkout, so we do not collect login credentials, payment card details, or saved order history on this website. We may also collect basic technical data (such as browser type or pages visited) through cookies or analytics if enabled.`,
  },
  {
    title: "2. How We Use Your Information",
    body: "We use your information to respond to your inquiries, handle bulk-order requests, improve our website, and meet legal or operational requirements. We do not sell your personal data.",
  },
  {
    title: "3. Cookies & Tracking",
    body: "Our site may use cookies or similar technologies (for example Google Analytics 4, when configured) to understand traffic, landing pages, and product interest. Analytics events do not include contact-form message bodies or other sensitive personal details. You can control cookies through your browser settings.",
  },
  {
    title: "4. Third-Party Platforms",
    body: "Product purchases are completed on third-party marketplaces such as Amazon, Flipkart, or Meesho. Those platforms have their own privacy policies, and Rebikon is not responsible for data they collect when you shop there. Messaging apps (such as WhatsApp) and email providers also process data under their own terms when you contact us that way.",
  },
  {
    title: "5. Data Security",
    body: "We take reasonable administrative and technical measures to protect information we hold. No method of transmission over the internet is fully secure.",
  },
  {
    title: "6. Your Rights",
    body: "You may request access, correction, or deletion of personal information we hold about you by contacting us. We will respond within a reasonable timeframe as required by applicable law.",
  },
  {
    title: "7. Children's Privacy",
    body: "Our website and products are not directed to children under 13. We do not knowingly collect personal information from children.",
  },
  {
    title: "8. Changes to This Policy",
    body: "We may update this Privacy Policy from time to time. The “Last Updated” date at the top of this page will reflect the latest revision.",
  },
  {
    title: "9. Contact Us",
    body: `For privacy concerns, email ${site.email}, WhatsApp ${site.phone}, or use our Contact page.`,
  },
];

export default function PrivacyPage() {
  return (
    <>
      <section className="border-b border-line bg-white pt-28 sm:pt-32">
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <p className="text-xs uppercase tracking-[0.22em] text-mute">Legal</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-4 text-sm text-mute">Last Updated: September 28, 2026</p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl space-y-10 px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-sm leading-relaxed text-mute">
          This policy explains how Rebikon handles information on rebikon.com.
          Purchases happen on Amazon, Flipkart, or Meesho — not through a cart on
          this website. This page covers browsing, contact forms, and related
          communications only.
        </p>
        {sections.map((s) => (
          <div key={s.title}>
            <h2 className="font-display text-2xl text-ink">{s.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{s.body}</p>
          </div>
        ))}
        <p className="border-t border-line pt-8 text-sm text-mute">
          Related:{" "}
          <Link href="/terms" className="text-ink underline-offset-4 hover:underline">
            Terms & Conditions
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
