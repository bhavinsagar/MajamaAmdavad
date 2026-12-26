import type { Metadata } from "next";
import Link from "next/link";
import { HeroSlider } from "@/components/HeroSlider";
import { ProductCard } from "@/components/ProductCard";
import { ProductListTracker } from "@/components/ProductListTracker";
import { ReviewsCarousel } from "@/components/ReviewsCarousel";
import { Sparkle } from "@/components/Sparkle";
import { ingredients, products, testimonials } from "@/data/products";
import { buildMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(staticPageSeo["/"]);

const trust = [
  { label: "Natural Ingredients", icon: LeafIcon },
  { label: "No Parabens / Sulfates", icon: ShieldIcon },
  { label: "Cruelty-Free", icon: HeartIcon },
  { label: "Made in India", icon: MapIcon },
];

const routine = [
  { step: "01", title: "Cleanse", detail: "Start with the Facewash" },
  { step: "02", title: "Exfoliate", detail: "Use the Scrub 2–3x a week" },
  { step: "03", title: "Protect", detail: "Apply Sunscreen daily" },
  { step: "04", title: "Hydrate", detail: "Finish with Moisturising Cream" },
];

export default function HomePage() {
  return (
    <>
      <HeroSlider />

      <section className="border-b border-line bg-white">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-10 sm:grid-cols-4 sm:px-8 sm:py-12">
          {trust.map((item) => (
            <li key={item.label} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-ink text-ink">
                <item.icon />
              </span>
              <span className="text-sm text-ink-soft">{item.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-mute">Shop now</p>
            <h2 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
              Our Bestsellers
            </h2>
            <p className="mt-2 text-sm text-mute">
              Face Wash live now — limited offer at ₹249
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-medium text-ink underline-offset-4 hover:underline"
          >
            View all products →
          </Link>
        </div>
        <ProductListTracker
          listName="homepage_products"
          items={products.map((p) => ({
            id: p.sku ?? p.slug,
            name: p.name,
            price: p.price,
          }))}
        />
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.slug}
              product={product}
              listName="homepage_products"
            />
          ))}
        </div>
      </section>

      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-white/40">Our story</p>
            <h2 className="mt-3 font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Why We Started This
            </h2>
          </div>
          <div>
            <p className="text-lg leading-relaxed text-white/70 sm:text-xl">
              It began with a simple idea skincare shouldn&apos;t be
              complicated. We create honest formulas with ingredients you can
              actually pronounce, made for real skin, real routines, and real
              people.
            </p>
            <Link
              href="/about"
              className="mt-8 inline-flex border border-white/30 px-6 py-3 text-sm font-medium transition hover:border-white hover:bg-white/5"
            >
              Read Our Story →
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <p className="text-xs uppercase tracking-[0.22em] text-mute">Routine</p>
        <h2 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          Build Your Routine
        </h2>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {routine.map((item) => (
            <li key={item.step} className="border-t border-ink pt-6">
              <p className="text-xs tracking-[0.2em] text-mute">{item.step}</p>
              <h3 className="mt-3 font-display text-2xl text-ink">{item.title}</h3>
              <p className="mt-2 text-sm text-mute">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <p className="text-xs uppercase tracking-[0.22em] text-mute">Reviews</p>
          <h2 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
            Loved by Our Customers
          </h2>
          <ReviewsCarousel items={testimonials} mode="home" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <p className="text-xs uppercase tracking-[0.22em] text-mute">Formulas</p>
        <h2 className="mt-3 max-w-lg font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
          What&apos;s Inside Matters
        </h2>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {ingredients.map((item) => (
            <div key={item.name}>
              <div className="mb-4 flex h-10 w-10 items-center justify-center bg-ink text-white">
                <Sparkle className="h-4 w-4" />
              </div>
              <h3 className="font-display text-2xl text-ink">{item.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-mute">
                Simple skincare
              </p>
              <h2 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
                Ready for honest, everyday care?
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-mute">
                Explore Face Wash, Sunscreen, and more - clean formulas made in
                India, built for real routines.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="inline-flex bg-ink px-7 py-3.5 text-sm font-medium text-white transition hover:bg-ink-soft"
                >
                  Shop Products →
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex border border-ink/20 px-6 py-3.5 text-sm font-medium text-ink transition hover:border-ink hover:bg-white"
                >
                  Contact Us
                </Link>
              </div>
            </div>

            <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {[
                {
                  title: "Made in India",
                  detail: "Proudly crafted for everyday Indian skin.",
                },
                {
                  title: "Shop where you trust",
                  detail: "Available on Amazon, Flipkart & Meesho.",
                },
                {
                  title: "We’re here to help",
                  detail: "Reach us anytime for product or bulk questions.",
                },
              ].map((item) => (
                <li
                  key={item.title}
                  className="border border-line bg-white px-5 py-4"
                >
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="mt-1.5 text-sm text-mute">{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M5 19C5 11 11 5 19 5C19 13 13 19 5 19Z" />
      <path d="M5 19C5 19 9 15 12 12" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 3L20 7V12C20 16.5 16.5 20.2 12 21C7.5 20.2 4 16.5 4 12V7L12 3Z" />
      <path d="M9 12L11 14L15 10" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 20S4 14.5 4 9.5C4 7 6 5 8.5 5C10.1 5 11.4 5.8 12 7C12.6 5.8 13.9 5 15.5 5C18 5 20 7 20 9.5C20 14.5 12 20 12 20Z" />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 21C12 21 5 14.5 5 9.5C5 5.9 8 3 12 3C16 3 19 5.9 19 9.5C19 14.5 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}
