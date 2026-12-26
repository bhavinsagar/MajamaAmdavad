/**
 * Canonical site settings used for metadata, sitemap, robots, and JSON-LD.
 *
 * Production currently serves on https://www.rebikon.com (apex 308 → www).
 * Keep NEXT_PUBLIC_SITE_URL aligned with the host Google should index.
 * Prefer switching to https://rebikon.com only after redirects are flipped
 * so apex is the permanent canonical host.
 */
export const SITE_CONTENT_LASTMOD = "2026-11-05";

const fallbackUrl = "https://www.rebikon.com";

function normalizeSiteUrl(value: string | undefined): string {
  const raw = (value || fallbackUrl).trim().replace(/\/$/, "");
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") {
      return fallbackUrl;
    }
    return url.origin;
  } catch {
    return fallbackUrl;
  }
}

export const siteConfig = {
  name: "Rebikon",
  legalName: "Rebikon",
  tagline: "Skin Care, Reimagined.",
  description:
    "Rebikon makes everyday skincare for India — Hyaluronic Acid Face Wash, Apricot Scrub, SPF 50+ sunscreen, and Ultra Soft Moisturising Cream. Shop on Amazon, Flipkart, and Meesho.",
  email: "care@rebikon.com",
  phone: "+91 73592 66824",
  phoneE164: "+917359266824",
  whatsapp: "https://wa.me/917359266824?text=Hi%20Rebikon!",
  instagram: "https://www.instagram.com/rebikoncare/",
  url: normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  locale: "en_IN",
  country: "IN",
  currency: "INR",
  /** Shared OG / brand image when a page has no product photo. */
  defaultOgImage: "/android-chrome-512x512.png",
  logoPath: "/logo.png",
};

export function absoluteUrl(path = "/"): string {
  if (!path || path === "/") return siteConfig.url;
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
