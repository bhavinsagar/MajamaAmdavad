"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";
import { trackSelectItem } from "@/lib/analytics";
import { ProductBottle } from "./ProductBottle";

export function ProductCard({
  product,
  listName = "product_list",
}: {
  product: Product;
  listName?: string;
}) {
  const discount =
    product.originalPrice > 0
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100,
        )
      : 0;

  const shortName = product.name.replace("Rebikon ", "").toUpperCase();
  const cover = product.listingImage ?? product.images?.[0];
  const studio = Boolean(product.listingImage);
  const title = product.name.replace(/^Rebikon\s+/i, "");
  const itemId = product.sku ?? product.slug;

  function onSelect() {
    trackSelectItem({
      id: itemId,
      name: product.name,
      price: product.price,
      listName,
    });
  }

  return (
    <article className="group flex h-full flex-col border border-line bg-white transition duration-500 hover:border-ink hover:shadow-[0_20px_50px_rgba(0,0,0,0.07)]">
      <Link
        href={`/products/${product.slug}`}
        onClick={onSelect}
        className={`relative block aspect-[4/5] overflow-hidden ${
          studio ? "bg-[#141414]" : "bg-surface"
        }`}
      >
        {cover ? (
          <Image
            src={cover}
            alt={`${product.name}${product.volume ? ` ${product.volume}` : ""} product photo`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={
              studio
                ? "object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                : "object-contain p-6 transition duration-700 ease-out group-hover:scale-[1.04]"
            }
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center transition duration-700 ease-out group-hover:scale-[1.03]">
            <ProductBottle label={shortName.slice(0, 10)} size="md" />
          </div>
        )}

        {product.comingSoon ? (
          <span className="absolute left-4 top-4 bg-white px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
            Coming Soon
          </span>
        ) : (
          discount > 0 && (
            <span className="absolute left-4 top-4 bg-white px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink">
              {discount}% Off
            </span>
          )
        )}
      </Link>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5">
        {product.volume && (
          <p className="text-[10px] uppercase tracking-[0.2em] text-mute">
            {product.volume}
          </p>
        )}
        <h3
          className={`font-display text-[1.7rem] font-medium leading-tight tracking-tight text-ink ${
            product.volume ? "mt-2" : ""
          }`}
        >
          <Link
            href={`/products/${product.slug}`}
            onClick={onSelect}
            className="hover:underline"
          >
            {title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-mute">
          {product.benefit}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
          {product.comingSoon ? (
            <p className="text-sm font-medium text-ink">Notify me</p>
          ) : (
            <p className="text-sm">
              <span className="text-lg font-medium tracking-tight text-ink">
                ₹{product.price}
              </span>
              {product.originalPrice > product.price && (
                <span className="ml-2 text-mute line-through">
                  ₹{product.originalPrice}
                </span>
              )}
            </p>
          )}
          <Link
            href={`/products/${product.slug}`}
            onClick={onSelect}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-ink"
          >
            View
            <span
              aria-hidden
              className="transition duration-300 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
