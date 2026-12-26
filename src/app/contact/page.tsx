import type { Metadata } from "next";
import { ContactForms } from "@/components/ContactForms";
import { TrackedMailto, TrackedWhatsApp } from "@/components/TrackedLink";
import { site } from "@/data/products";
import { buildMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(staticPageSeo["/contact"]);

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-line bg-white pt-28 sm:pt-32">
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <p className="text-xs uppercase tracking-[0.22em] text-mute">Contact</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl md:text-6xl">
            Get In Touch
          </h1>
          <p className="mt-5 max-w-xl text-mute">
            Product questions, support, or bulk orders choose the form that fits
            and we&apos;ll help you next.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.25fr_0.75fr]">
        <ContactForms />

        <aside className="space-y-8 lg:pt-2">
          <div>
            <h2 className="font-display text-2xl text-ink">Contact Info</h2>
            <ul className="mt-5 space-y-3 text-sm text-ink-soft">
              <li>
                <span className="text-mute">Email · </span>
                <TrackedMailto email={site.email} className="hover:underline">
                  {site.email}
                </TrackedMailto>
              </li>
              <li>
                <span className="text-mute">Phone · </span>
                {site.phone}
              </li>
              <li>
                <span className="text-mute">Hours · </span>
                Mon–Sat, 10:00 AM – 6:00 PM IST
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-2xl text-ink">Social</h2>
            <ul className="mt-5 space-y-4">
              <li>
                <a
                  href={site.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram @rebikoncare"
                  className="group flex items-center gap-3 text-sm text-ink-soft transition hover:text-ink"
                >
                  <span className="flex h-10 w-10 items-center justify-center border border-line text-ink transition group-hover:border-ink">
                    <InstagramIcon />
                  </span>
                  <span>@rebikoncare</span>
                </a>
              </li>
              <li>
                <TrackedWhatsApp
                  href={site.whatsapp}
                  placement="contact_page"
                  ariaLabel={`WhatsApp ${site.phone}`}
                  className="group flex items-center gap-3 text-sm text-ink-soft transition hover:text-ink"
                >
                  <span className="flex h-10 w-10 items-center justify-center border border-line text-ink transition group-hover:border-ink">
                    <WhatsAppIcon />
                  </span>
                  <span>{site.phone}</span>
                </TrackedWhatsApp>
              </li>
            </ul>
          </div>

          <div className="border border-line bg-surface p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-mute">
              Bulk orders
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Looking for wholesale or salon supply? Use the{" "}
              <span className="font-medium text-ink">Bulk Order Inquiry</span>{" "}
              form and share quantity + city for a faster quote.
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.84c0 1.97.52 3.88 1.5 5.56L2 22l4.76-1.55a9.9 9.9 0 0 0 5.28 1.52h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2Zm5.77 13.93c-.24.68-1.4 1.24-1.93 1.32-.5.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.78-4.17-4.93-4.36-.14-.2-1.18-1.57-1.18-3 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.17 0 .41-.06.64.49.24.57.82 1.99.89 2.13.07.14.12.31.02.5-.1.2-.15.32-.3.49-.14.17-.3.38-.43.51-.14.14-.29.29-.12.56.17.28.74 1.22 1.59 1.97 1.09.97 2.01 1.27 2.3 1.41.28.14.45.12.61-.07.17-.2.72-.84.91-1.13.19-.28.38-.24.64-.14.26.1 1.66.78 1.95.92.28.14.47.21.54.33.07.12.07.68-.17 1.36Z" />
    </svg>
  );
}
