import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { ProductListTracker } from "@/components/ProductListTracker";
import { products } from "@/data/products";
import { buildMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(staticPageSeo["/products"]);

export default function ProductsPage() {
  return (
    <>
      <ProductListTracker
        listName="shop_all_products"
        items={products.map((p) => ({
          id: p.sku ?? p.slug,
          name: p.name,
          price: p.price,
        }))}
      />
      <section className="border-b border-line bg-white pt-28 sm:pt-32">
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <p className="text-xs uppercase tracking-[0.22em] text-mute">Shop</p>
          <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl md:text-6xl">
            Our Products
          </h1>
          <p className="mt-5 max-w-xl text-base text-mute sm:text-lg">
            Simple, effective skincare for your everyday routine — face wash,
            apricot scrub, sunscreen, and moisturising cream.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.slug}
              product={product}
              listName="shop_all_products"
            />
          ))}
        </div>
      </section>
    </>
  );
}
