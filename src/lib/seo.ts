import type { Metadata } from "next";
import type { Product } from "@/data/products";
import { absoluteUrl, siteConfig } from "@/lib/site";

export type PageSeo = {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
  noIndex?: boolean;
};

/** Keyword-to-page map (topics, not invented volumes). */
export const keywordPageMap = [
  {
    path: "/",
    topics: [
      "Rebikon skincare India",
      "everyday skincare routine",
      "buy Rebikon products",
    ],
  },
  {
    path: "/products",
    topics: [
      "Rebikon products",
      "shop face wash scrub sunscreen moisturiser",
    ],
  },
  {
    path: "/products/facewash",
    topics: [
      "hyaluronic acid face wash",
      "hydrating face wash",
      "face wash with vitamin E",
      "Rebikon face wash",
    ],
  },
  {
    path: "/products/scrub",
    topics: [
      "apricot scrub",
      "apricot face scrub",
      "exfoliating face scrub",
      "Rebikon apricot scrub",
    ],
  },
  {
    path: "/products/sunscreen",
    topics: [
      "SPF 50+ PA+++ sunscreen",
      "sunscreen lotion",
      "daily sunscreen India",
      "Rebikon sunscreen",
    ],
  },
  {
    path: "/products/moisturiser",
    topics: [
      "ultra soft moisturising cream",
      "daily moisturiser",
      "winter skincare cream",
      "Rebikon moisturiser",
    ],
  },
  {
    path: "/about",
    topics: ["about Rebikon", "Rebikon brand story", "Made in India skincare"],
  },
  {
    path: "/contact",
    topics: ["contact Rebikon", "bulk order Rebikon", "Rebikon WhatsApp"],
  },
] as const;

export const staticPageSeo: Record<string, PageSeo> = {
  "/": {
    path: "/",
    title: "Rebikon | Everyday Skincare for India",
    description:
      "Shop Rebikon Hyaluronic Acid Face Wash, Apricot Scrub, SPF 50+ sunscreen, and Ultra Soft Moisturising Cream. Clean formulas for everyday skin. Buy on Amazon, Flipkart, and Meesho.",
    image: "/products/facewash/hero-leaf.jpg",
  },
  "/products": {
    path: "/products",
    title: "Shop Rebikon Skincare Products",
    description:
      "Browse Rebikon face wash, apricot scrub, daily sunscreen, and moisturising cream. See sizes, ingredients, prices, and marketplace buy links.",
    image: "/products/facewash/listing.png",
  },
  "/about": {
    path: "/about",
    title: "About Rebikon — Honest Everyday Skincare",
    description:
      "Rebikon started to make skincare simple, honest, and effective. Learn our mission, values, and Made in India approach.",
  },
  "/contact": {
    path: "/contact",
    title: "Contact Rebikon — Product Help & Bulk Orders",
    description:
      "Questions about Rebikon products or marketplace orders? Send a general inquiry or bulk order request. WhatsApp and email support for customers in India.",
  },
  "/privacy": {
    path: "/privacy",
    title: "Privacy Policy",
    description:
      "How Rebikon collects, uses, and protects personal information when you contact us or browse rebikon.com.",
  },
  "/terms": {
    path: "/terms",
    title: "Terms & Conditions",
    description:
      "Terms for using the Rebikon website. Purchases are completed on Amazon, Flipkart, Meesho, or other linked marketplaces.",
  },
};

export function productSeo(product: Product): PageSeo {
  const path = `/products/${product.slug}`;
  const image =
    product.listingImage ?? product.images?.[0] ?? siteConfig.defaultOgImage;

  const bySlug: Record<string, Pick<PageSeo, "title" | "description">> = {
    facewash: {
      title: "Hyaluronic Acid Face Wash | Rebikon",
      description:
        "Rebikon Hyaluronic Acid Face Wash with Vitamin E and Glycerin (100 ml). Hydrating daily cleanser for all skin types. Price and buy links for India.",
    },
    scrub: {
      title: "Apricot Scrub 100 g | Rebikon",
      description:
        "Rebikon Apricot Scrub gently exfoliates, smoothens, and refreshes skin. Cream-based scrub with apricot seed powder. Size, how to use, and buy links.",
    },
    sunscreen: {
      title: "Daily SPF 50+ PA+++ Sunscreen | Rebikon",
      description:
        "Rebikon Daily Sunscreen with SPF 50+ and PA+++. Water-resistant, non-greasy everyday protection. Check price and marketplace availability in India.",
    },
    moisturiser: {
      title: "Ultra Soft Moisturising Cream | Rebikon",
      description:
        "Rebikon Ultra Soft Moisturising Cream with Aloe Vera, Coconut Oil, and Vitamin E (100 g). Daily moisturiser for soft, comfortable skin.",
    },
  };

  const custom = bySlug[product.slug];
  return {
    path,
    title: custom?.title ?? `${product.name} | Rebikon`,
    description:
      custom?.description ??
      (product.shortDescription ?? product.description).slice(0, 155),
    image,
  };
}

export function buildMetadata({
  title,
  description,
  path,
  image,
  type = "website",
  noIndex = false,
}: PageSeo): Metadata {
  const url = absoluteUrl(path);
  const ogImage = absoluteUrl(image || siteConfig.defaultOgImage);

  // Use absolute titles so the root layout template does not append "| Rebikon" twice.
  return {
    title: { absolute: title.includes("Rebikon") ? title : `${title} | Rebikon` },
    description,
    alternates: {
      canonical: url,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type,
      images: [
        {
          url: ogImage,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    url: siteConfig.url,
    email: siteConfig.email,
    telephone: siteConfig.phoneE164,
    logo: absoluteUrl(siteConfig.logoPath),
    sameAs: [siteConfig.instagram],
    areaServed: {
      "@type": "Country",
      name: "India",
    },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: siteConfig.url,
    publisher: { "@id": `${siteConfig.url}/#organization` },
    inLanguage: "en-IN",
  };
}

/**
 * Product JSON-LD for catalog pages.
 * Purchases complete on external marketplaces — Offer.url points to those
 * buy links when available. No AggregateRating/Review markup (testimonials
 * on-site are not verified as eligible Google review markup).
 * Merchant Center free listings on this domain are not suitable while the
 * site only deep-links to other retailers.
 */
export function productJsonLd(product: Product) {
  const pageUrl = absoluteUrl(`/products/${product.slug}`);
  const images = [
    product.listingImage,
    ...(product.images ?? []),
  ]
    .filter(Boolean)
    .map((src) => absoluteUrl(src as string));

  const marketplaceOffers =
    product.marketplaces
      ?.filter((m) => Boolean(m.url))
      .map((m) => ({
        "@type": "Offer" as const,
        url: m.url,
        priceCurrency: siteConfig.currency,
        price: product.price.toFixed(2),
        availability: product.comingSoon
          ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: {
          "@type": "Organization" as const,
          name: m.label,
        },
      })) ?? [];

  const offers =
    marketplaceOffers.length > 0
      ? marketplaceOffers
      : product.buyUrl && product.buyUrl !== "#"
        ? [
            {
              "@type": "Offer" as const,
              url: product.buyUrl,
              priceCurrency: siteConfig.currency,
              price: product.price.toFixed(2),
              availability: product.comingSoon
                ? "https://schema.org/PreOrder"
                : "https://schema.org/InStock",
              itemCondition: "https://schema.org/NewCondition",
              seller: {
                "@type": "Organization" as const,
                name: siteConfig.name,
              },
            },
          ]
        : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    name: product.name,
    description: product.shortDescription ?? product.description,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: siteConfig.name,
    },
    image: images.length > 0 ? images : undefined,
    url: pageUrl,
    ...(offers ? { offers } : {}),
  };
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
