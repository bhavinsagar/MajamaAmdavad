import Image from "next/image";
import Link from "next/link";
import { products, site } from "@/data/products";
import { TrackedMailto, TrackedWhatsApp } from "@/components/TrackedLink";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const legalLinks = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
];

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink text-white">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" aria-label="Rebikon home">
              <Image
                src="/logo.png"
                alt="Rebikon"
                width={140}
                height={36}
                className="h-7 w-auto"
              />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/55">
              Clean formulas. Real results. Made for everyday skin.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/40">
              Quick links
            </p>
            <ul className="mt-3 space-y-2">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/65 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs font-medium uppercase tracking-[0.2em] text-white/40">
              Shop
            </p>
            <ul className="mt-3 space-y-2">
              {products.map((product) => (
                <li key={product.slug}>
                  <Link
                    href={`/products/${product.slug}`}
                    className="text-sm text-white/65 transition hover:text-white"
                  >
                    {product.name.replace(/^Rebikon\s+/i, "")}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/40">
              Contact
            </p>
            <ul className="mt-3 space-y-2 text-sm text-white/65">
              <li>
                <TrackedMailto
                  email={site.email}
                  className="transition hover:text-white"
                >
                  {site.email}
                </TrackedMailto>
              </li>
              <li>
                <TrackedWhatsApp
                  href={site.whatsapp}
                  placement="footer_phone"
                  className="transition hover:text-white"
                >
                  {site.phone}
                </TrackedWhatsApp>
              </li>
            </ul>
          </div>

          {/* Connect */}
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/40">
              Connect
            </p>
            <div className="mt-3 flex items-center gap-2.5">
              <SocialLink href={site.instagram} label="Instagram" external>
                <InstagramIcon />
              </SocialLink>
              <TrackedWhatsApp
                href={site.whatsapp}
                placement="footer_icon"
                ariaLabel="WhatsApp"
                className="flex h-9 w-9 items-center justify-center border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white"
              >
                <WhatsAppIcon />
              </TrackedWhatsApp>
              <TrackedMailto
                email={site.email}
                className="flex h-9 w-9 items-center justify-center border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white"
              >
                <span className="sr-only">Email</span>
                <EmailIcon />
              </TrackedMailto>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar — Made in India sits here so footer stays compact */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-xs text-white/40">
              © {new Date().getFullYear()} Rebikon. All rights reserved.
            </p>
            <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden />
            <div className="inline-flex items-center gap-2 text-xs text-white/55">
              <IndiaFlag />
              <span className="font-medium tracking-wide text-white/70">
                Made in India
              </span>
            </div>
          </div>

          <ul className="flex flex-wrap gap-5">
            {legalLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-xs text-white/40 transition hover:text-white/70"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

function SocialLink({
  href,
  label,
  children,
  external,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="flex h-9 w-9 items-center justify-center border border-white/15 text-white/75 transition hover:border-white/40 hover:bg-white/5 hover:text-white"
    >
      {children}
    </a>
  );
}

function IndiaFlag() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-3.5 w-5 shrink-0 rounded-[1px] shadow-sm"
      aria-hidden
    >
      <rect width="24" height="16" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.67" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.7" />
      <circle cx="12" cy="8" r="0.45" fill="#000080" />
    </svg>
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

function EmailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4 7l8 6 8-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
