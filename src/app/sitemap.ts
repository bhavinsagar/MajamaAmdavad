import type { MetadataRoute } from "next";
import { products } from "@/data/products";
import { SITE_CONTENT_LASTMOD, absoluteUrl } from "@/lib/site";

/**
 * Only indexable public routes. lastmod uses a maintained content revision
 * date — bump SITE_CONTENT_LASTMOD in src/lib/site.ts when catalog/copy changes.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(`${SITE_CONTENT_LASTMOD}T00:00:00.000Z`);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified, changeFrequency: "weekly", priority: 1 },
    {
      url: absoluteUrl("/products"),
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/about"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/contact"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const productRoutes: MetadataRoute.Sitemap = products
    .filter((p) => !p.comingSoon)
    .map((p) => ({
      url: absoluteUrl(`/products/${p.slug}`),
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }));

  return [...staticRoutes, ...productRoutes];
}
