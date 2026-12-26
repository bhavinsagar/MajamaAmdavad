import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { MarketplaceButtons } from "@/components/MarketplaceButtons";
import { NotifyForm } from "@/components/NotifyForm";
import { ProductBottle } from "@/components/ProductBottle";
import { ProductCard } from "@/components/ProductCard";
import { ProductFaqs } from "@/components/ProductFaqs";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductViewTracker } from "@/components/ProductViewTracker";
import { ReviewsCarousel } from "@/components/ReviewsCarousel";
import {
  getProduct,
  getProductReviews,
  products,
} from "@/data/products";
import {
  breadcrumbJsonLd,
  buildMetadata,
  productJsonLd,
  productSeo,
} from "@/lib/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) {
    return {
      title: "Product not found",
      robots: { index: false, follow: true },
    };
  }

  return buildMetadata(productSeo(product));
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const related = products.filter((p) => p.slug !== product.slug).slice(0, 3);
  const productReviews = getProductReviews(product.slug);
  const discount =
    product.originalPrice > 0
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100,
        )
      : 0;

  const shortLabel = product.name.replace("Rebikon ", "").toUpperCase().slice(0, 10);
  const hasImages = Boolean(product.images?.length);
  const itemId = product.sku ?? product.slug;
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: product.name, path: `/products/${product.slug}` },
  ];

  return (
    <>
      <JsonLd data={productJsonLd(product)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <ProductViewTracker id={itemId} name={product.name} price={product.price} />

      {/* Hero / buy box */}
      <section className="mx-auto max-w-6xl px-5 pb-12 pt-28 sm:px-8 sm:pb-20 sm:pt-32">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            { label: product.name.replace(/^Rebikon\s+/i, "") },
          ]}
        />
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 xl:gap-16">
          {hasImages ? (
            <ProductGallery images={product.images!} name={product.name} />
          ) : (
            <div className="relative aspect-[4/5] overflow-hidden border border-line bg-white">
              <div className="absolute inset-0 flex items-center justify-center">
                <ProductBottle label={shortLabel} size="lg" float />
              </div>
              {product.comingSoon && (
                <span className="absolute left-5 top-5 bg-ink px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white">
                  Coming Soon
                </span>
              )}
            </div>
          )}

          <div className="lg:pt-1">
            <p className="text-xs uppercase tracking-[0.2em] text-mute">Rebikon</p>
            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-mute sm:text-base">{product.tagline}</p>

            {product.volume && (
              <p className="mt-2 text-xs uppercase tracking-[0.14em] text-mute">
                {product.volume}
                {product.sku ? ` · SKU ${product.sku}` : ""}
              </p>
            )}

            {!product.comingSoon ? (
              <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-line py-4">
                <span className="text-3xl font-medium text-ink">₹{product.price}</span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="text-mute line-through">
                      MRP ₹{product.originalPrice}
                    </span>
                    <span className="bg-ink px-2 py-0.5 text-xs font-medium text-white">
                      {discount}% OFF
                    </span>
                  </>
                )}
                <span className="w-full text-sm font-medium text-emerald-700 sm:w-auto sm:ml-auto">
                  In Stock
                </span>
              </div>
            ) : (
              <p className="mt-6 text-ink">Launching soon — join the waitlist.</p>
            )}

            {(product.shortDescription || product.description) && (
              <p className="mt-5 text-sm leading-relaxed text-ink-soft">
                {product.shortDescription ?? product.description}
              </p>
            )}

            {product.highlights && product.highlights.length > 0 && (
              <ul className="mt-5 space-y-2.5">
                {product.highlights.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-ink-soft">
                    <span className="mt-0.5 shrink-0 text-ink">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-7">
              {product.comingSoon ? (
                <NotifyForm />
              ) : (
                <>
                  {product.marketplaces && product.marketplaces.length > 0 ? (
                    <MarketplaceButtons
                      marketplaces={product.marketplaces}
                      productId={itemId}
                      productName={product.name}
                      price={product.price}
                    />
                  ) : product.buyUrl && product.buyUrl !== "#" ? (
                    <a
                      href={product.buyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex bg-ink px-8 py-3.5 text-sm font-medium text-white transition hover:bg-ink-soft"
                    >
                      Buy Now →
                    </a>
                  ) : null}
                </>
              )}
            </div>

            {(product.slug === "facewash" ||
              product.slug === "sunscreen" ||
              product.slug === "scrub" ||
              product.slug === "moisturiser") && (
              <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-line pt-5 sm:grid-cols-4 sm:gap-x-4">
                {(product.slug === "facewash"
                  ? ["Cruelty Free", "All Skin Types", "Paraben Free", "Made in India"]
                  : product.slug === "sunscreen"
                    ? ["SPF 50+", "PA+++", "Water Resistant", "Non-Greasy"]
                    : product.slug === "scrub"
                      ? ["Gentle Exfoliation", "Cream Based", "Cruelty Free", "Made in India"]
                      : ["Hydrates", "Nourishes", "All Skin Types", "Made in India"]
                ).map((label) => (
                  <li
                    key={label}
                    className="text-center text-[10px] uppercase tracking-[0.14em] text-mute sm:text-[11px]"
                  >
                    {label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Key benefits */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.22em] text-mute">
              Why you&apos;ll love it
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
              Key Benefits
            </h2>
          </div>
          <ul className="mt-12 divide-y divide-line border-y border-line">
            {product.benefits.map((b, i) => (
              <li
                key={b}
                className="group grid gap-4 py-6 transition-colors duration-300 hover:bg-surface sm:grid-cols-[4.5rem_1fr] sm:items-start sm:gap-8 sm:px-4 sm:py-7"
              >
                <span className="font-display text-3xl leading-none text-ink/20 transition-colors duration-300 group-hover:text-ink sm:text-4xl">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="pt-1 text-base leading-relaxed text-ink-soft transition-colors duration-300 group-hover:text-ink sm:text-lg">
                  {b}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Ingredients */}
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-xs uppercase tracking-[0.22em] text-mute">
                What&apos;s inside
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
                Key Ingredients
              </h2>
              <p className="mt-3 text-sm text-mute sm:text-base">
                Thoughtfully chosen actives — each one with a clear job for your skin.
              </p>
            </div>
          </div>

          <ul
            className={`mt-12 grid gap-5 ${
              product.ingredients.length <= 3
                ? "sm:grid-cols-2 lg:grid-cols-3"
                : "sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {product.ingredients.map((ing, i) => (
              <li
                key={ing.name}
                className="group relative flex h-full flex-col overflow-hidden bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)]"
              >
                <div className="h-1 w-full origin-left scale-x-[0.28] bg-ink transition-transform duration-500 ease-out group-hover:scale-x-100" />
                <div className="flex flex-1 flex-col border border-t-0 border-line p-6 transition duration-300 group-hover:border-ink/40 sm:p-7">
                  <span className="text-[11px] uppercase tracking-[0.2em] text-mute transition-colors duration-300 group-hover:text-ink">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-4 font-display text-2xl leading-snug text-ink break-words sm:text-[1.65rem]">
                    {ing.name}
                  </h3>
                  <p className="mt-2 text-sm font-medium tracking-wide text-ink">
                    {ing.why}
                  </p>
                  {ing.detail && (
                    <p className="mt-4 flex-1 text-sm leading-relaxed text-mute transition-colors duration-300 group-hover:text-ink-soft">
                      {ing.detail}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How to use — ritual path */}
      <section className="relative overflow-hidden border-t border-line bg-ink text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(255,255,255,0.08),transparent_50%)]" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.22em] text-white/40">
              Your ritual
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl md:text-5xl">
              How to Use
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/55 sm:text-base">
              A graceful four-step routine simple, calm, and made for everyday skin.
            </p>
          </div>

          <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-5">
            {/* Connecting path — desktop only */}
            <div
              className="pointer-events-none absolute left-[12%] right-[12%] top-[2.25rem] hidden h-px bg-gradient-to-r from-transparent via-white/25 to-transparent lg:block"
              aria-hidden
            />

            {product.howToUse.map((step, i) => {
              const [title, ...rest] = step.split(" — ");
              const detail = rest.join(" — ");
              return (
                <li
                  key={step}
                  className="group relative flex h-full flex-col border border-white/15 bg-white/[0.03] p-6 transition duration-500 hover:border-white/40 hover:bg-white/[0.06] sm:p-7"
                >
                  <span
                    className="pointer-events-none absolute -right-1 -top-4 font-display text-7xl leading-none text-white/[0.06] transition duration-500 group-hover:text-white/[0.12] sm:text-8xl"
                    aria-hidden
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-xs tracking-[0.14em] text-white transition duration-500 group-hover:border-white group-hover:bg-white group-hover:text-ink">
                    {String(i + 1).padStart(2, "0")}
                  </div>

                  <h3 className="relative z-10 mt-6 font-display text-2xl leading-snug text-white sm:text-[1.7rem]">
                    {detail ? title : `Step ${i + 1}`}
                  </h3>
                  <p className="relative z-10 mt-3 text-sm leading-relaxed text-white/55 transition-colors duration-500 group-hover:text-white/75">
                    {detail || step}
                  </p>

                  {i < product.howToUse.length - 1 && (
                    <span className="mt-6 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 lg:mt-auto lg:pt-8">
                      Next
                      <span aria-hidden>→</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Full description + specs */}
      <section className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-display text-3xl font-medium text-ink">
              Product Description
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-ink-soft sm:text-base">
              {product.description}
            </p>
          </div>

          {product.specs && product.specs.length > 0 && (
            <div>
              <h2 className="font-display text-3xl font-medium text-ink">
                Specifications
              </h2>
              <dl className="mt-5 divide-y divide-line border border-line bg-white">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-[0.9fr_1.1fr] gap-3 px-4 py-3 text-sm"
                  >
                    <dt className="text-mute">{spec.label}</dt>
                    <dd className="font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </section>

      {/* Reviews — product-specific + auto scroll */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <p className="text-xs uppercase tracking-[0.22em] text-mute">Reviews</p>
        <h2 className="mt-3 font-display text-3xl text-ink">
          What Our Customers Say
        </h2>
        <ReviewsCarousel items={productReviews} mode="product" />
      </section>

      {/* FAQs */}
      <ProductFaqs faqs={product.faqs} />

      {/* Related */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <h2 className="font-display text-3xl text-ink">You May Also Like</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {related.map((p) => (
            <ProductCard
              key={p.slug}
              product={p}
              listName="you_may_also_like"
            />
          ))}
        </div>
      </section>
    </>
  );
}
