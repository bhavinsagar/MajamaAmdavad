"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getProduct } from "@/data/products";
import { ProductBottle } from "./ProductBottle";

const facewash = getProduct("facewash")!;
const sunscreen = getProduct("sunscreen")!;
const scrub = getProduct("scrub")!;
const moisturiser = getProduct("moisturiser")!;

type Slide =
  | {
      id: string;
      kind: "shop";
      headline: string;
      sub: string;
      cta: string;
      href: string;
      image: string;
      price: number;
      originalPrice: number;
    }
  | {
      id: string;
      kind: "bottle";
      headline: string;
      sub: string;
      cta: string;
      href: string;
      bottle: string;
    };

const slides: Slide[] = [
  {
    id: "facewash",
    kind: "shop",
    headline: "Hyaluronic Acid Face Wash",
    sub: "Hydrating daily cleanser with Vitamin E & Glycerin for clean, soft, refreshed skin.",
    cta: "Order Face Wash →",
    href: "/products/facewash",
    image: "/products/facewash/hero-leaf.jpg",
    price: facewash.price,
    originalPrice: facewash.originalPrice,
  },
  {
    id: "sunscreen",
    kind: "shop",
    headline: "Daily SPF 50+ Sunscreen",
    sub: "Water resistant, non-greasy protection for everyday skin with PA+++ broad spectrum coverage.",
    cta: "Order Sunscreen →",
    href: "/products/sunscreen",
    image: "/products/sunscreen/hero-leaf.jpg",
    price: sunscreen.price,
    originalPrice: sunscreen.originalPrice,
  },
  {
    id: "scrub",
    kind: "shop",
    headline: "Apricot Scrub",
    sub: "Cream based scrub with Apricot Seed Powder that gently exfoliates, smoothens and refreshes skin.",
    cta: "Order Scrub →",
    href: "/products/scrub",
    image: "/products/scrub/hero-leaf.jpg",
    price: scrub.price,
    originalPrice: scrub.originalPrice,
  },
  {
    id: "moisturiser",
    kind: "shop",
    headline: "Ultra Soft Moisturising Cream",
    sub: "With Aloe Vera, Coconut Oil and Vitamin E for soft, smooth and comfortable skin.",
    cta: "Order Moisturiser →",
    href: "/products/moisturiser",
    image: "/products/moisturiser/hero-leaf.jpg",
    price: moisturiser.price,
    originalPrice: moisturiser.originalPrice,
  },
];

export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((next: number) => {
    setIndex((next + slides.length) % slides.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused]);

  const slide = slides[index];

  return (
    <section
      className="relative min-h-[100svh] overflow-hidden bg-ink text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Product highlights"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_35%,rgba(255,255,255,0.08),transparent_55%)]" />

      <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-5 pb-24 pt-28 sm:px-8 sm:pb-28 lg:justify-center lg:px-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div key={slide.id} className="animate-rise">
            {slide.kind === "shop" && slide.originalPrice > slide.price && (
              <span className="inline-block bg-white px-2.5 py-1 text-[11px] font-semibold tracking-wide text-ink">
                {Math.round(
                  ((slide.originalPrice - slide.price) / slide.originalPrice) * 100,
                )}
                % OFF
              </span>
            )}

            <h1
              className={`max-w-xl font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-6xl ${
                slide.kind === "shop" ? "mt-4" : ""
              }`}
            >
              {slide.headline}
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/65 sm:text-lg">
              {slide.sub}
            </p>

            {slide.kind === "shop" ? (
              <>
                <div className="mt-6 flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl font-medium text-white">
                    ₹{slide.price}
                  </span>
                  {slide.originalPrice > slide.price && (
                    <span className="text-white/45 line-through">
                      ₹{slide.originalPrice}
                    </span>
                  )}
                </div>
                <div className="mt-8">
                  <Link
                    href={slide.href}
                    className="inline-flex items-center bg-white px-7 py-3.5 text-sm font-medium text-ink transition hover:bg-white/90"
                  >
                    {slide.cta}
                  </Link>
                </div>
              </>
            ) : (
              <div className="mt-9">
                <Link
                  href={slide.href}
                  className="inline-flex items-center bg-white px-7 py-3.5 text-sm font-medium text-ink transition hover:bg-white/90"
                >
                  {slide.cta}
                </Link>
              </div>
            )}
          </div>

          <div className="relative mx-auto flex aspect-square w-full max-w-lg items-center justify-center lg:max-w-none">
            {slide.kind === "shop" ? (
              <div className="relative z-10 aspect-square w-full max-w-lg animate-rise overflow-hidden lg:max-w-none">
                <Image
                  src={slide.image}
                  alt={slide.headline}
                  fill
                  priority={slide.id === "facewash"}
                  sizes="(max-width: 1024px) 90vw, 560px"
                  className="object-contain"
                />
              </div>
            ) : (
              <>
                <div className="absolute inset-[14%] rounded-full border border-white/10" />
                <div className="absolute inset-[24%] rounded-full border border-white/5" />
                <ProductBottle
                  key={slide.bottle}
                  label={slide.bottle}
                  size="lg"
                  float
                  className="animate-rise"
                />
              </>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => go(index - 1)}
        className="absolute left-3 top-1/2 z-20 -translate-y-1/2 p-2 text-white/45 transition hover:text-white sm:left-5 md:left-6"
        aria-label="Previous slide"
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        className="absolute right-3 top-1/2 z-20 -translate-y-1/2 p-2 text-white/45 transition hover:text-white sm:right-5 md:right-6"
        aria-label="Next slide"
      >
        <ChevronRight />
      </button>

      <div
        className="absolute inset-x-0 bottom-8 z-10 flex justify-center gap-2 sm:bottom-10"
        role="tablist"
        aria-label="Slide indicators"
      >
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-8 bg-white" : "w-1.5 bg-white/35 hover:bg-white/60"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

function ChevronLeft() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-7 w-7 sm:h-8 sm:w-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden
    >
      <path d="M15 5L8 12L15 19" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-7 w-7 sm:h-8 sm:w-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      aria-hidden
    >
      <path d="M9 5L16 12L9 19" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
