"use client";

import Image from "next/image";
import type { Marketplace } from "@/data/products";
import { trackMarketplaceClick } from "@/lib/analytics";

const logos: Record<
  Marketplace["id"],
  { src: string; width: number; height: number; className: string }
> = {
  amazon: {
    src: "/marketplaces/amazon-icon.png",
    width: 40,
    height: 40,
    className: "h-9 w-9",
  },
  flipkart: {
    src: "/marketplaces/flipkart.png",
    width: 40,
    height: 40,
    className: "h-9 w-9",
  },
  meesho: {
    src: "/marketplaces/meesho.png",
    width: 40,
    height: 40,
    className: "h-9 w-9 rounded-md",
  },
};

export function MarketplaceButtons({
  marketplaces,
  productId,
  productName,
  price,
}: {
  marketplaces: Marketplace[];
  productId: string;
  productName: string;
  price: number;
}) {
  return (
    <div className="rounded-sm border border-line bg-surface p-4 sm:p-5">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-mute">
        Available on
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        Choose your preferred marketplace to buy this product.
      </p>
      <ul className="mt-4 flex flex-wrap gap-4">
        {marketplaces.map((m) => {
          const logo = logos[m.id];
          return (
            <li key={m.id}>
              <a
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Buy on ${m.label}`}
                className="inline-flex items-center justify-center transition hover:opacity-80"
                onClick={() =>
                  trackMarketplaceClick({
                    itemId: productId,
                    itemName: productName,
                    marketplace: m.id,
                    destination: m.url,
                    price,
                  })
                }
              >
                <Image
                  src={logo.src}
                  alt={`Buy ${productName} on ${m.label}`}
                  width={logo.width}
                  height={logo.height}
                  className={`object-contain ${logo.className}`}
                />
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
